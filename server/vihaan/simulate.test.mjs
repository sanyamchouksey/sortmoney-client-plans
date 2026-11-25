import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {simulate,validate} from './simulate.mjs';
import {simulationsApi as worker} from './api.js';
import market from './market.mjs';

const plan={id:'B',weights:[0,.2,.1,.25,.25,.1,.05,.05],annualFee:.004352625};
const nifty={id:'Nifty',weights:[1,0,0,0,0,0,0,0],annualFee:.0019};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),[a,b].join(' != '));

test('Input years and measured asset returns agree with the report',()=>{
  const js=readFileSync(new URL('../../public/vihaan/assets/data.js',import.meta.url),'utf8');
  const data=JSON.parse(runInNewContext(js+';JSON.stringify(DATA)'));
  assert.equal(market.history.length,20);
  assert.deepEqual(market.history.map(row=>row.slice(0,7)),data.history.slice(0,20).map(row=>row.slice(0,7)));
  assert.equal(market.history.filter(row=>row[7]!==null).length,12);
});

test('Same market draws for every portfolio, repeatable seeds, valid bands',()=>{
  const input={portfolios:[plan,{...plan,id:'Copy'}],annual:1,paths:128};
  const out=simulate(input),[a,b]=out.results;
  assert.deepEqual(a.samples,b.samples);assert.deepEqual(a.p50,b.p50);
  assert.equal(a.beatReference,0);assert.equal(a.tieReference,1);
  assert.deepEqual(out,simulate(input));
  assert.notDeepEqual(a.samples,simulate({...input,seed:2}).results[0].samples);
  a.p50.forEach((m,i)=>assert.ok(a.p10[i]<=m && m<=a.p90[i]));
});

test('Fixed 7% fund reproduces the annuity due and has zero return risk',()=>{
  const safe={id:'Safe',weights:[0,0,0,0,0,0,1,0],reserveTransfers:Array(20).fill(.15)};
  const [s]=simulate({annual:1,paths:64,portfolios:[safe]}).results;
  close(s.p50.at(-1),1.07*(1.07**20-1)/.07);
  close(s.medianCagr,.07);close(s.medianDrawdown,0);assert.equal(s.sharpe,null);
});

test('One-year history replay uses only observed net Nifty returns; fee applies once',()=>{
  const [a,b]=simulate({annual:0,initial:1,years:1,paths:64,portfolios:[nifty,{...nifty,id:'Free',annualFee:0}]}).results;
  for(let i=0;i<b.samples.length;i++){const r=b.samples[i][1]-1;assert.ok(market.history.some(row=>Math.abs(row[0]-r)<1e-9));close(b.samples[i][1]-a.samples[i][1],.0019);}
});

test('Alternate assumptions, reserve timing, unsupported inputs',()=>{
  const input={portfolios:[plan,nifty],annual:1,paths:64};
  assert.notDeepEqual(simulate(input).results[0].samples,simulate({...input,basis:'planning'}).results[0].samples);
  const [p]=simulate({years:2,paths:64,annual:0,initial:1,portfolios:[{...plan,reserveTransfers:[1,0]}]}).results;
  p.samples.forEach(s=>close(s[2]/s[1],1.07));
  const edited=simulate({...input,basis:'planning',portfolios:[{...plan,rates:market.rates.map(r=>r+.02)},nifty]}).results[0];
  assert.ok(edited.medianCagr>simulate({...input,basis:'planning'}).results[0].medianCagr,'higher rates must raise growth');
  const held=simulate({...input,portfolios:[{...plan,rebalance:false},nifty]}).results[0], reset=simulate(input).results[0];
  assert.notDeepEqual(held.p50,reset.p50,'rebalancing switch must change the result');
  const one={...nifty,rebalance:false};assert.deepEqual(simulate({...input,portfolios:[one]}).results[0].p50,simulate({...input,portfolios:[nifty]}).results[0].p50,'a one-asset mix is the same either way');
  for(const extra of [{portfolios:[{...plan,rebalance:'yes'},nifty]},{portfolios:[{...plan,rates:[.1]},nifty]},{paths:100000},{portfolios:[]},{blockYears:0},{basis:'x'},{portfolios:[{...plan,weights:[1]}]},{initial:0,annual:0}])assert.throws(()=>validate({...input,...extra}),RangeError);
});
test('API discovery, validation and body limits',async()=>{
  const url='https://example.org/vihaan/api/v1/simulations';
  const call=(body)=>worker.fetch(new Request(url,{method:'POST',headers:{'Content-Type':'application/json'},body}));
  const meta=await (await worker.fetch(new Request(url))).json();
  assert.equal(meta.assetOrder.length,8);
  assert.equal((await call('x')).status,400);
  assert.equal((await call(' '.repeat(9000))).status,413);
  const r=await call(JSON.stringify({...meta.example,paths:64}));
  assert.equal(r.status,200);assert.equal((await r.json()).results.length,2);
});
