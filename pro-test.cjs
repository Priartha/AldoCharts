const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const source=['flow.js','analysis.js','pro.js','lab.js'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join('\n');
const {compileStudy,scriptStats,monthCode,parsePeriod,groupPrints,calendarBars,closeTime,priceBars,labExamples}=vm.runInNewContext(source+'\n;({compileStudy,scriptStats,monthCode,parsePeriod,groupPrints,calendarBars,closeTime,priceBars,labExamples})');
const ts=Date.UTC(2024,1,1)/1000;
const bars=Array.from({length:90},(_,i)=>[ts+i*86400,100+i,101+i,99+i,100+i,1]);
const months=calendarBars(bars,1);
assert.equal(months.length,3);assert.equal(months[0][5],29);assert.equal(months[1][5],31);
assert.equal(closeTime(ts,monthCode(1)),Date.UTC(2024,2,1)/1000);
assert.equal(parsePeriod('1M'),monthCode(1));assert.equal(parsePeriod('15'),900);assert.equal(parsePeriod('15S'),15);assert.equal(parsePeriod('10T'),-10);
const t=bars.map(([s,,,,p])=>[s*1000,p,1,true]);
assert.equal(groupPrints(t,monthCode(1))[0].total,29);
const ticks=t.map((it,i)=>[ts*1000+Math.floor(i/4),it[1],2,i%2===0]);
for(const n of [1,10,100,1000]){
 const a=groupPrints(ticks,-n);
 assert.equal(a.length,Math.ceil(90/n));
 assert(a.every((b,i)=>!i||b.time>a[i-1].time));assert.equal(a.reduce((v,b)=>b.total+v,0),180);
}
assert.equal(groupPrints(t,-100).length,90);
for(const [,code] of labExamples)assert.equal(compileStudy(code,bars).plots.length>0,true);
const r=compileStudy('basis = ta.sma(close, 3)\nplot(basis)\nentry = close > basis\nexit = close > 105',bars);
assert.equal(r.plots[0][2],101);assert.equal(r.entry[2],1);assert.equal(r.exit[5],0);
assert.equal(compileStudy('plot(close[1]+2)',bars).plots[0][1],102);
assert.throws(()=>compileStudy('plot(window.alert(close))',bars));
assert.throws(()=>compileStudy('plot(close[-1])',bars));
const sim=scriptStats(bars,[true],[false,true],0);assert.equal(sim.trades,1);assert.equal(sim.eq,10000*102/101);
assert.equal(priceBars(bars,'Line break').length,89);
console.log('Passed calendar and tick intervals, line breaks, restricted formulas, offsets and scripted next-open fills.');

const extras=vm.runInNewContext(source+'\n;({swingPivots,swingPatterns,tradeMetrics,chartTypes})');
assert.equal(new Set(extras.chartTypes).size,21);
const input=[100,102,105,104,103,102,104,105].map((v,i)=>[ts+i*60,v,v,v,v,2]);
const pf=priceBars(input,'Point & figure',1),kagi=priceBars(input,'Kagi',2);
assert.deepEqual(Array.from(pf,b=>b[4]),[105,102,105]);
assert.deepEqual(Array.from(kagi,b=>b[4]),[105,102,105]);
assert.equal(pf.reduce((n,b)=>n+b[5],0),input.length*2);
assert.throws(()=>priceBars(input,'Kagi',0));
const pts=extras.swingPivots([1,2,3,5,4,3,2,1,2,3,4,5,4,3,2].map(v=>[ts,v,v,v,v,1]));
assert.equal(extras.swingPatterns(pts)[0][2],'Double top');
assert.equal(extras.tradeMetrics([{pnl:10,end:60,t:0},{pnl:-5,end:180,t:120}])[0][1],2);
console.log('Passed reversal columns, pivot candidates, trade metrics and chart menu.');

const {positionAt}=vm.runInNewContext(source+'\n;({positionAt})');
const fills=[{t:1,price:100,qty:2,side:'Buy'},{t:2,price:110,qty:1,side:'Sell'},{t:3,price:90,qty:2,side:'Sell'},{t:4,price:80,qty:1,side:'Buy'}];
assert.equal(positionAt(fills,1).units,2);
assert.equal(positionAt(fills,2).realized,10);
assert.equal(positionAt(fills,3).avg,90);
assert.equal(positionAt(fills,3).units,-1);
assert.equal(positionAt(fills).units,0);
assert.equal(positionAt(fills).realized,10);
console.log('Passed replay trade accounting, direction reversals and rewinding.');

const {excursions,folderPath,testGaps}=vm.runInNewContext(source+'\n'+fs.readFileSync(path.join(__dirname,'journal.js'),'utf8')+'\n;({excursions,folderPath,testGaps})',{setInterval(){},document:{addEventListener(){}},window:{addEventListener(){}}});
assert.equal(folderPath('  Support /  / London / Entries  '),'Support/London/Entries');
const marked=[[1,100,101,99,100],[2,100,120,95,104],[3,110,190,80,110]];
const trade=excursions(marked,{i:0,dir:1,p:100},1,110);
assert(Math.abs(trade.mfe-20)<1e-6);assert(Math.abs(trade.mae+5)<1e-6);
assert.equal(testGaps([[60],[120],[240]],60),1);
console.log('Passed drawing paths, history gaps and excursion bounds.');
