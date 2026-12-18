const vm=require('node:vm');
const assert=require('node:assert/strict');
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path');
const root=__dirname;
const code=fs.readFileSync(path.join(root,'analysis.js'),'utf8');
const {study,aggregate,catalog,backtest,priceBars}=vm.runInNewContext(code+'\n;({study,aggregate,catalog,backtest,priceBars})');
const bars=values=>values.map((x,i)=>[60*i,x,x+1,x-1,x,10]);
const up=bars(Array.from({length:100},(_,i)=>i+1));
const eq=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' != '+y);
eq(study(up,'RSI',14)[0].at(-1),100);
eq(study(up,'SMA',10)[0].at(-1),95.5);
eq(study(up,'EMA',10)[0].at(-1),95.5);
eq(study(up,'ATR',14)[0].at(-1),2);
eq(study(up,'VWAP',20)[0].at(-1),50.5);
eq(study(up,'LIN',20)[0].at(-1),100);
assert.equal(JSON.stringify(aggregate(up,300)[0]),'[0,1,6,0,5,50]');
assert.equal(priceBars(up,'Range',3).length,50);
assert.equal(priceBars(up,'Heikin Ashi')[2][1],1.5);
const sample=bars([4,3,2,1,2,5,6,7,4,1,2,3]);
const test=backtest(sample,'SMA',2,3,0,100);
assert.equal(test.history.length,1);
assert.equal(test.history[0].p,6);
assert.equal(test.history[0].price,1);
eq(test.equity,100/6);
for(const interval of [1,60]){
 const archive=path.join(root,'history','BTCUSD-'+interval+'.gz');
 if(!fs.existsSync(archive)){console.log('Skipped optional '+interval+'m archive fixture');continue;}
 const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(archive))).rows;
 assert(data.length>=20000);
 let gaps=0;
 for(let i=0;i<data.length;i++){
  const [t,o,h,l,c,v]=data[i];assert(h>=Math.max(o,c)&&l<=Math.min(o,c)&&v>=0);
  if(i){assert(t>data[i-1][0]);if(t-data[i-1][0]!==60*interval)gaps++}
 }
 console.log(interval+'m',data.length,'bars,',gaps,'time gaps');
 for(const id of Object.keys(catalog)){
  const series=study(data.slice(-500),id,20);
  for(const line of series){assert.equal(line.length,500);assert(line.every(x=>x===null||Number.isFinite(x)),id)}
 }
}
console.log('Passed. Tools in catalog',Object.keys(catalog).length);
