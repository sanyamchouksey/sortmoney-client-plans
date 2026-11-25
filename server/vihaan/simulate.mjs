// All returns and fees are fractions. Cash amounts keep the caller's unit.
import market from './market.json' with {type:'json'};

export const modelVersion = 'paired-blocks-v1';
export const assetIds = market.assets;
const mean = x => x.reduce((a,b) => a+b,0)/x.length;
const last = x => x[x.length-1];

function rng(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Preserve the shape and timing of the observed BTC shocks, while imposing the
// workbook's geometric return and simple-return volatility on the empirical marginal.
function bitcoinFactors() {
  const logs = market.history.filter(row => last(row) !== null).map(row => Math.log1p(last(row)));
  const center = mean(logs);
  const factors = scale => logs.map(x => 1.12*Math.exp((x-center)*scale));
  let lo=0, hi=1;
  for(let i=0;i<50;i++){
    const mid=(lo+hi)/2;
    const sample=factors(mid), average=mean(sample);
    const sd=Math.sqrt(mean(sample.map(x=>(x-average)**2)));
    if(sd<.65) lo=mid; else hi=mid;
  }
  return factors((lo+hi)/2);
}
const btc=bitcoinFactors();
const firstBtc=market.history.findIndex(row=>last(row)!==null);
const histLogMeans=assetIds.slice(0,6).map((_,i)=>mean(market.history.map(row=>Math.log1p(row[i]))));

export function validate(input) {
  function require(ok,msg){if(!ok) throw new RangeError(msg);}
  const range=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
  require(input && typeof input==='object' && !Array.isArray(input),'Expected a JSON object.');
  const {years=20,paths=1024,seed=20261125,blockYears=2,basis='history',initial=0,annual=100000,portfolios}=input;
  require(Number.isInteger(years)&&range(years,1,40),'years must be 1–40.');
  require(Number.isInteger(paths)&&range(paths,64,1024),'paths must be 64–1024.');
  require(Number.isInteger(seed)&&range(seed,0,4294967295),'seed must be an unsigned 32-bit integer.');
  require(Number.isInteger(blockYears)&&range(blockYears,1,5),'blockYears must be 1–5.');
  require(['history','planning'].includes(basis),'basis must be history or planning.');
  require(range(initial,0,1e12)&&range(annual,0,1e12)&&initial+annual>0,'Provide a positive initial or annual contribution (up to 1e12 each).');
  require(Array.isArray(portfolios)&&portfolios.length>=1&&portfolios.length<=4,'Supply 1–4 portfolios.');
  const ids=new Set();
  for(const p of portfolios){
    require(p && typeof p.id==='string' && /^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(p.id)&&!ids.has(p.id),'Portfolio IDs must be distinct, short alphanumeric labels.');
    ids.add(p.id);
    require(Array.isArray(p.weights)&&p.weights.length===8&&p.weights.every(x=>range(x,0,1))&&Math.abs(p.weights.reduce((s,x)=>s+x,0)-1)<1e-8,'Eight nonnegative fractional weights must sum to 1.');
    require(range(p.annualFee??0,0,.1),'annualFee must be 0–0.10.');
    require(p.reserveTransfers===undefined||(Array.isArray(p.reserveTransfers)&&p.reserveTransfers.length===years&&p.reserveTransfers.every(v=>range(v,0,1))),'reserveTransfers must have one fraction per year.');
  }
  return {years,paths,seed,blockYears,basis,initial,annual,portfolios};
}

function quantile(sorted,q) {
  const index=(sorted.length-1)*q, lo=Math.floor(index);
  return sorted[lo]+(sorted[Math.ceil(index)]-sorted[lo])*(index-lo);
}

export function simulate(input) {
  const {years,paths,seed,blockYears,basis,initial,annual,portfolios}=validate(input);
  const random=rng(seed);
  const marketYears=market.history.length;
  const sequences=new Uint16Array(years*paths);
  for(let path=0;path<paths;path++){
    let year=0;
    for(let t=0;t<years;t++){
      year=t%blockYears===0 ? Math.floor(random()*marketYears) : (year+1)%marketYears;
      const cryptoIndex=year<firstBtc?Math.floor(random()*btc.length):year-firstBtc;
      sequences[path*years+t]=year*btc.length+cryptoIndex;
    }
  }
  const terminal=[];
  const results=portfolios.map(p=>{
    const fee=p.annualFee??0;
    const reserve=p.reserveTransfers??new Array(years).fill(0);
    // Precompute every joint annual shock, shared across every subsequent trajectory.
    const factors=market.history.flatMap(row=>{
      let gross=0;
      for(let j=0;j<6;j++){
        const drift=basis==='planning'?Math.log1p(market.rates[j])-histLogMeans[j]:0;
        gross+=p.weights[j]*(1+row[j])*Math.exp(drift);
      }
      gross+=p.weights[6]*1.07;
      return btc.map(factor=>gross+p.weights[7]*factor-fee);
    });
    const balances=Array.from({length:years+1},()=>new Float64Array(paths));
    const samples=[],sampleReturns=[],cagrs=new Float64Array(paths),drawdowns=new Float64Array(paths);
    let annualSum=0,annualSq=0;
    for(let path=0;path<paths;path++){
      let core=initial+annual,cash=0,unit=1,peak=1,worst=0;
      balances[0][path]=core;
      if(path<4)sampleReturns.push([]);
      for(let t=0;t<years;t++){
        const before=core+cash;
        core*=factors[sequences[path*years+t]];
        cash*=1.07;
        const factor=(core+cash)/before;
        const ret=factor-1;
        if(path<4)sampleReturns[path].push(ret);
        annualSum+=ret; annualSq+=ret*ret;
        unit*=factor;peak=Math.max(peak,unit);worst=Math.min(worst,unit/peak-1);
        if(t+1<years) core+=annual;
        const transfer=core*reserve[t];core-=transfer;cash+=transfer;
        balances[t+1][path]=core+cash;
      }
      cagrs[path]=unit**(1/years)-1;drawdowns[path]=worst;
      if(path<4) samples.push(balances.map(row=>row[path]));
    }
    terminal.push(balances[years].slice());
    const p10=[],p50=[],p90=[];
    for(const row of balances){row.sort();p10.push(quantile(row,.1));p50.push(quantile(row,.5));p90.push(quantile(row,.9));}
    const average=annualSum/(years*paths);
    const volatility=Math.sqrt(Math.max(0,annualSq/(years*paths)-average**2));
    return {id:p.id,p10,p50,p90,samples,sampleReturns,medianCagr:quantile(cagrs.sort(),.5),volatility,
      sharpe:volatility>1e-7?(average-.07)/volatility:null,medianDrawdown:quantile(drawdowns.sort(),.5)};
  });
  // Last portfolio is the reference. Compare ending balances within each trial.
  for(let j=0;j<results.length;j++){
    let wins=0,ties=0;
    for(let i=0;i<paths;i++){
      const ref=last(terminal)[i],delta=terminal[j][i]-ref;
      if(Math.abs(delta)<=1e-10*Math.max(1,ref)) ties++; else if(delta>0) wins++;
    }
    results[j].beatReference=wins/paths;results[j].tieReference=ties/paths;
  }
  return {version:modelVersion,dataset:market.id,years,paths,seed,blockYears,basis,reference:last(portfolios).id,results};
}
