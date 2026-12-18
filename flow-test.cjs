const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const code=fs.readFileSync(path.join(__dirname,'flow.js'),'utf8');
const {countdown,mergePrints,groupPrints,footprintLevels,estimateMinutes,prefixBars}=vm.runInNewContext(code+'\n;({countdown,mergePrints,groupPrints,footprintLevels,estimateMinutes,prefixBars})');
assert.equal(countdown(120,60,120),'01:00');
assert.equal(countdown(120,60,179.8),'00:01');
assert.equal(countdown(120,60,180),'');
assert.equal(countdown(120,3600,120),'01:00:00');
assert.equal(countdown(120,60,119),'');
const t=Date.UTC(2026,11,18);
const trades=[[t-10,100,77,true],[t,100,1,false],[t+1500,101,3,true],[t+2000,101,1,false],[t+3000,102,10,true],[t+4500,102,2,false],[t+5000,103,6,true],[t+60000,104,10,false]];
const bars=groupPrints(trades,60);
assert.equal(bars.length,3);
const b=bars[1];
assert.equal(b.sell,4);assert.equal(b.buy,19);assert.equal(b.total,23);
assert.equal(b.min,-1);assert.equal(b.max,15);assert.equal(b.delta,15);assert.equal(b.cvd,15);
assert.equal(bars[2].cvd,5);assert.equal(bars[2].time,t/1000+60);
const l=footprintLevels(b,1);
assert.equal(l.poc.price,102);assert.equal(l.val.price,102);assert.equal(l.vah.price,103);
assert.equal(l.rows.filter(r=>r.upStack).length,3);
assert.equal(l.rows.filter(r=>r.down).length,0);
assert.equal(l.rows.reduce((s,r)=>s+r.vol,0),b.total);
assert.equal(mergePrints(trades.slice(0,4),trades.slice(2),1000).length,trades.length);
assert.equal(estimateMinutes([[20,3,5,1,2,5],[80,2,2,2,2,20]])[1][3],false);
for(const size of [.0001,.01,.5,1,5,25,100]){
 const data=Array.from({length:2000},(_,i)=>[t+i*500,46000+(i%37)*.5,1+i%25,i%3===0]);
 for(const b of groupPrints(data,15)){
  const v=footprintLevels(b,size);
  assert.equal(v.rows.reduce((s,r)=>s+r.delta,0),b.delta);
  assert.equal(v.rows.reduce((s,r)=>s+r.vol,0),b.total);
  assert(v.areaVolume>=.7*b.total);assert(v.val.key<=v.poc.key&&v.vah.key>=v.poc.key);
 }
}
console.log('Passed countdown, merging, rollover, side totals, UTC CVD, POC, value area and imbalance checks.');
const {stitch}=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'journal.js'),'utf8')+'\n;({stitch})',{document:{addEventListener(){}},window:{addEventListener(){}},setInterval(){}});
const executions=trades.map((r,i)=>[...r,String(i)]);
const combined=stitch(executions.slice(0,5),executions.slice(3).reverse());
assert.equal(JSON.stringify(combined),JSON.stringify(executions));
for(const sec of [1,5,10,15,30,60,180,300,900,1800,3600,7200,14400,43200,86400,604800,420]){
 const candles=groupPrints(combined,sec);
 assert.equal(candles.reduce((a,b)=>a+b.total,0),110);
 assert.equal(candles.reduce((a,b)=>a+b.delta,0),96-14);
}
const sample=groupPrints([[t,10,2,true]],300);
const prefixed=prefixBars(sample,[[t/1000-60,10,10,10,10,3],[t/1000,10,10,10,10,25]],300,1);
assert.equal(prefixed.length,2);assert.equal(prefixed[0].estimate,1);
assert.equal(prefixed[1].cvd,2);assert.equal(prefixed[1].total,2);
console.log('Passed matching live and saved trades, 17 intervals and estimate separation.');

const helpers=vm.runInNewContext(code+'\n;({alignFootprints,minuteFootprints,cachedGroups,barStart,closeTime,getFlowBars,dataFor,renderLevels})',{ticks:{},stitch});
const {alignFootprints,minuteFootprints,cachedGroups,barStart,closeTime,getFlowBars,dataFor,renderLevels}=helpers;
const base=t/1000;
const minuteRows=[[base,100,135,90,109,25],[base+60,109,116,82,101,32],[base+300,103,125,100,118,41],[base+600,118,143,104,119,45]];
const estimates=minuteFootprints(minuteRows,300);
assert.deepEqual([estimates[0].o,estimates[0].h,estimates[0].l,estimates[0].c,estimates[0].total],[100,135,82,101,57]);
const data=groupPrints([[t,110,1,true],[t+600001,119,45,false]],300);
const ref=[[base,100,135,82,101,57],[base+300,103,125,100,118,41],[base+600,118,143,104,119,45],[base+900,120,130,100,121,66]];
const joined=alignFootprints(data,estimates,ref,300,true,base+1500);
assert.equal(joined.length,4);
assert.deepEqual(Array.from(joined,b=>b.total),[1,41,45,null]);
assert.equal(joined[0].h,135);assert.equal(joined[0].c,101);assert.equal(joined[0].partial,true);
assert.equal(joined[1].estimate,1);assert.equal(joined[2].cvd,-45);
assert.equal(joined[3].priceOnly,true);assert.equal(renderLevels(joined[3],1,{}),null);
assert.equal(alignFootprints(data,[],ref,300,false).length,2);
assert.equal(alignFootprints(data,[],ref,300,true,base+200)[0].c,110);
assert.equal(barStart(Date.UTC(2026,11,20,23,59),604800),Date.UTC(2026,11,14)/1000);
const tape=Array.from({length:1300},(_,i)=>[t-90000+i*331,43000+i%11,1+i%8,i%2===0,String(i)]);
for(const sec of [1,5,15,45,60,300,900,3600,14400,86400,604800,401*86400,-10]){
 const d={},live=tape.slice(0,500);
 cachedGroups(d,live,sec);live.push(...tape.slice(500));
 const incremental=cachedGroups(d,live,sec);
 assert.equal(JSON.stringify(incremental),JSON.stringify(groupPrints(tape,sec)));
 live.splice(200,0,[live[199][0]+1,1,5,true,'late']);
 assert.equal(JSON.stringify(cachedGroups(d,live,sec)),JSON.stringify(groupPrints(live,sec)));
}
const pane={cfg:{key:'D:BTCUSD',sec:300,flow:{source:'Trades'}},rows:ref,past:{mode:'saved',rows:[[t+1,105,3,true],[t+600002,120,4,false]]}};
assert.equal(getFlowBars(pane).at(-1).h,120);
pane.cfg.sec=15;
assert.deepEqual(Array.from(getFlowBars(pane),b=>b.time),[base,base+600]);
console.log('Passed provider OHLC, missing and partial coverage, preserved highs/lows, no lookahead and incremental trade buckets.');
