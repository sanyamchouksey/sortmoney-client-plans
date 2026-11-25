// The Vihaan plan's simulation API (/vihaan/api/v1/simulations). Market data only: no client figures, so it is public.
import {simulate,assetIds,modelVersion} from './simulate.mjs';
const endpoint='/vihaan/api/v1/simulations';
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','X-Content-Type-Options':'nosniff'};
const json=(body,status=200)=>Response.json(body,{status,headers});

export const simulationsApi = {
  async fetch(request,env){
    const path=new URL(request.url).pathname;
    if(!path.startsWith('/vihaan/api/')) return env.ASSETS.fetch(request);
    if(path!==endpoint) return json({error:'Unknown API endpoint'},404);
    if(request.method==='OPTIONS') return new Response(null,{status:204,headers});
    if(request.method==='GET') return json({version:modelVersion,assetOrder:assetIds,method:'POST',units:'weights and fees are decimal fractions; balances use the contribution currency',
      calibration:'2006–2025 complete INR calendar years; circular joint blocks. Debt and reserve 7%. Bitcoin 2014–2025 shocks scaled to 12% geometric return and 65% volatility; earlier shocks sampled independently.',
      example:{years:20,annual:100000,paths:1024,blockYears:2,basis:'history',seed:20261125,portfolios:[{id:'PlanB',weights:[0,.2,.1,.25,.25,.1,.05,.05],annualFee:.004352625},{id:'Nifty',weights:[1,0,0,0,0,0,0,0],annualFee:.0019}]}});
    if(request.method!=='POST') return json({error:'Use POST to simulate.'},405);
    if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return json({error:'Send application/json.'},415);
    const reader=request.body?.getReader();
    if(!reader) return json({error:'Missing JSON body.'},400);
    const decoder=new TextDecoder();let size=0,body='';
    for(;;){
      const {done,value}=await reader.read();if(done)break;
      size+=value.length;
      if(size>8192){await reader.cancel();return json({error:'Body exceeds 8 KiB.'},413);}
      body+=decoder.decode(value,{stream:true});
    }
    let input;
    try{input=JSON.parse(body+decoder.decode());}catch{return json({error:'Invalid JSON.'},400);}
    try{return json(simulate(input));}catch(e){if(e instanceof RangeError)return json({error:e.message},400);throw e;}
  }
};
