'use strict';
// Each print is [exchange milliseconds, execution price, quantity, aggressive buyer].
// Negative interval codes count executions. Codes above the 365-day custom
// limit identify calendar periods, whose length varies by month.
const monthsOf=sec=>sec>400*86400?sec/86400-400:0;
function monthStamp(ms,n,advance=0){
 const dt=new Date(ms),m=dt.getUTCFullYear()*12+dt.getUTCMonth();
 return Date.UTC(2000,Math.floor((m-24000)/n)*n+advance*n,1)/1000;
}
function closeTime(t,sec){
 return monthsOf(sec)?monthStamp(t*1000,monthsOf(sec),1):t+sec;
}
function calendarBars(rows,n){
 const out=[];
 for(const [ts,o,h,l,c,v] of rows){
  const t=monthStamp(ts*1000,n),b=out.at(-1);
  if(b&&b[0]===t){b[2]=Math.max(b[2],h);b[3]=Math.min(b[3],l);b[4]=c;b[5]+=v}
  else out.push([t,o,h,l,c,v]);
 }
 return out;
}
function barStart(ms,sec){
 if(monthsOf(sec))return monthStamp(ms,monthsOf(sec));
 const origin=sec%604800===0?-259200:0;
 return Math.floor((ms/1000-origin)/sec)*sec+origin;
}
function countdown(start,sec,now){
 if(sec<0)return '';const left=Math.ceil(closeTime(start,sec)-now);
 if(left<1||now<start)return '';
 const pad=v=>String(v).padStart(2,'0');
 return (left>=86400?Math.floor(left/86400)+'d ':'')+(left>=3600?pad(Math.floor(left/3600)%24)+':':'')+pad(Math.floor(left/60)%60)+':'+pad(left%60);
}
function validPrint(t){
 return Array.isArray(t)&&Number.isFinite(t[0])&&t[0]>0&&Number.isFinite(t[1])&&t[1]>0&&Number.isFinite(t[2])&&t[2]>0&&typeof t[3]==='boolean';
}
function groupPrints(input,sec,out=[],from=0){
 let bar=out.at(-1),day=bar?Math.floor(bar.prints.at(-1)[0]/86400000):null,cvd=bar?.cvd||0;
 for(let j=from;j<input.length;j++){
  const t=input[j];
  if(!validPrint(t))continue;
  const [ms,px,size,buy]=t,session=Math.floor(ms/86400000);
  const stamp=sec<0?(bar&&session===day&&bar.prints.length< -sec?bar.time:Math.max(ms/1000,(bar?.time||0)+.000001)):barStart(ms,sec);
  if(!bar||stamp!==bar.time){
   if(session!==day){cvd=0;day=session}
   bar={time:stamp,o:px,h:px,l:px,c:px,sell:0,buy:0,total:0,delta:0,min:0,max:0,cvd,prints:[]};out.push(bar);
  }
  if(typeof t[4]==='string'&&/^[RI]/.test(t[4]))bar.recovered=(bar.recovered||0)+1;
  bar.prints.push(t);bar.c=px;bar.h=Math.max(bar.h,px);bar.l=Math.min(bar.l,px);
  bar[buy?'buy':'sell']+=size;bar.total+=size;bar.delta=bar.buy-bar.sell;cvd+=buy?size:-size;bar.cvd=cvd;
  bar.min=Math.min(bar.min,bar.delta);bar.max=Math.max(bar.max,bar.delta);
 }
 return out;
}
// Reuse closed groups only when the previously processed sequence is intact.
function cachedGroups(d,input,sec){
 const cache=d.groupCache??=new Map(),prev=cache.get(sec);
 const append=prev&&prev.n>0&&prev.n<=input.length&&prev.first===input[0]&&prev.last===input[prev.n-1];
 const bars=append?groupPrints(input,sec,prev.bars,prev.n):groupPrints(input,sec);
 cache.delete(sec);cache.set(sec,{bars,n:input.length,first:input[0],last:input.at(-1)});
 if(cache.size>3)cache.delete(cache.keys().next().value);
 return bars;
}
const visibleLevels=new WeakMap();
function renderLevels(bar,step,f){
 if(bar.priceOnly)return null;
 const key=[step,f.ratio,f.area,f.stack,f.minimum,bar.prints.length].join('/');
 const cached=visibleLevels.get(bar.prints);
 if(cached?.key===key)return cached.result;
 const result=footprintLevels(bar,step,f.ratio/100,f.area/100,f.stack,f.minimum||0);
 visibleLevels.set(bar.prints,{key,result});
 return result;
}
function footprintLevels(bar,step,threshold=3,area=.70,stack=3,minimum=0){
 const bins=new Map();
 for(const [,p,v,buy] of bar.prints){
  const key=Math.floor(p/step+1e-8);
  let row=bins.get(key);
  if(!row){row={key,price:+(key*step).toPrecision(13),sell:0,buy:0,vol:0};bins.set(key,row)}
  row[buy?'buy':'sell']+=v;row.vol+=v;
 }
 const rows=[...bins.values()].sort((a,b)=>a.key-b.key);
 if(!rows.length)return null;
 let peak=0;
 for(let i=0;i<rows.length;i++){
  const r=rows[i],below=bins.get(r.key-1),above=bins.get(r.key+1);
  if(r.vol>rows[peak].vol)peak=i;
  r.delta=r.buy-r.sell;
  r.up=!!below&&r.buy>minimum&&r.buy>=threshold*below.sell;
  r.down=!!above&&r.sell>minimum&&r.sell>=threshold*above.buy;
  r.unfinished=(i===0||i===rows.length-1)&&r.buy>0&&r.sell>0;
 }
 for(const side of ['up','down']){
  let n=0;
  for(let i=0;i<rows.length;i++){
   if(i&&rows[i-1].key+1!==rows[i].key)n=0;
   n=rows[i][side]?n+1:0;
   if(n>=stack)for(let j=i-stack+1;j<=i;j++)rows[j][side+'Stack']=true;
  }
 }
 let lo=peak,hi=peak,acc=rows[peak].vol;
 while(acc+1e-9<bar.total*area&&(lo>0||hi<rows.length-1)){
  if((rows[hi+1]?.vol??-1)>(rows[lo-1]?.vol??-1))acc+=rows[++hi].vol;
  else acc+=rows[--lo].vol;
 }
 return {rows,poc:rows[peak],val:rows[lo],vah:rows[hi],areaVolume:acc};
}
function estimateMinutes(rows){
 let up=true,prev;
 const result=[];
 for(const [time,o,,,c,v] of rows){
  if(o!==c)up=c>o;else if(prev!=null&&prev!==c)up=c>prev;
  prev=c;if(v>0)result.push([time*1000,c,v,up]);
 }
 return result;
}
function mergePrints(seed,stream,precision){
 if(!seed.length)return stream;
 const earliest=stream.reduce((a,t)=>Math.min(a,t[0]),Infinity);
 const before=Math.floor(earliest/precision)*precision;
 return seed.filter(t=>validPrint(t)&&t[0]<before).concat(stream).sort((a,b)=>a[0]-b[0]);
}
function flowVolume(v,signed=false){
 const n=Math.abs(v),prefix=v<0?'−':signed&&v>0?'+':'';
 if(!n)return '0';
 if(n<100000&&Number.isInteger(n))return prefix+String(n);
 if(n>=1000000)return prefix+(n/1000000).toFixed(2)+'M';
 if(n>=10000)return prefix+(n/1000).toFixed(1)+'K';
 if(n<.0001)return prefix+n.toExponential(1);
 return prefix+Number(n.toPrecision(4));
}
const FLOW='Volume footprint',flowData={},printIds={},flowModes=['Buy × Sell','Delta','Total','Ladder'];
function isFlow(p){return p.cfg.style===FLOW}
function defaults(p){
 return p.cfg.flow??={view:'Buy × Sell',cells:'Cluster',step:0,ratio:300,area:70,stack:3,source:'Trades',summary:true};
}
function dataFor(k){return flowData[k]??={seed:[],version:0,requests:0}}
function snapshot(k){
 const d=dataFor(k);
 if(d.rev!==d.version){
  d.snapshot=mergePrints(d.seed,ticks[k]||[],'DO'.includes(k[0])?1000:1).slice(-maxFlowTrades);d.rev=d.version;
 }
 return d.snapshot;
}
const maxFlowTrades=120000;
function refreshTradePanes(k){
 for(const p of panes)if(p.cfg.key===k&&!p.replay&&!p.past&&(isFlow(p)||p.cfg.sec<60)){
  if(p.cfg.sec<60)seedSeconds(p);
  queue(p);
 }
}
async function bootstrapTrades(k,force=false){
 const d=dataFor(k);
 if(d.loading||d.started&&!force||!'DBHO'.includes(k[0]))return;
 d.loading=true;
 try{
  let stored=await request('/recorded'+params(k,1)).catch(()=>null);
  if(stored?.rows.length){
   d.recentSaved=new Set(stored.rows.slice(-2500).map(identity));
   ticks[k]=stitch(stored.rows,ticks[k]||[]).slice(-maxFlowTrades);
   const ids=printIds[k]??=new Set();
   if('BH'.includes(k[0]))for(const t of stored.rows)ids.add(String(t[4]));
   d.version++;d.started=true;d.seed=[];refreshTradePanes(k);
   // Walk backward by the exclusive millisecond cursor. A page boundary must
   // never replace the live tail or split prints sharing a timestamp.
   let cursor=Math.floor(stored.rows[0][0]);
   for(let page=1;page<6&&cursor>Math.floor(stored.first)&&ticks[k].length<maxFlowTrades;page++){
    if(!panes.some(p=>p.cfg.key===k&&(isFlow(p)||p.cfg.sec<60)))break;
    const next=await request('/recorded'+params(k,1)+'&end='+cursor);
    if(!next.rows?.length||Math.floor(next.rows[0][0])>=cursor)break;
    cursor=Math.floor(next.rows[0][0]);
    const live=ticks[k],first=live[0]?.[0]??Infinity;
    ticks[k]=(next.rows.at(-1)[0]<first?next.rows.concat(live):stitch(next.rows,live)).slice(-maxFlowTrades);
    d.version++;
   }
  }
  if(!stored?.rows.length){
   d.seed=await request('/prints'+params(k,1)).catch(()=>[]);d.version++;d.started=!!d.seed.length||d.started;
  }
 }catch{d.message='Partial recording history'}
 finally{d.loading=false;refreshTradePanes(k)}
}
function seedSeconds(p){
 p.raw=cachedGroups(dataFor(p.cfg.key),snapshot(p.cfg.key),p.cfg.sec).map(b=>[b.time,b.o,b.h,b.l,b.c,b.total]);
 calculate(p);
}
// Bucket source OHLC independently of the price chosen to estimate volume.
function minuteFootprints(rows,sec,unit=1){
 if(!rows?.length||sec<unit*60)return [];
 const accepted=[],bounds=new Map();
 for(const row of rows){
  const [t,o,h,l,c]=row,stamp=barStart(t*1000,sec);
  if(t+unit*60>closeTime(stamp,sec))continue;
  accepted.push(row);
  const b=bounds.get(stamp);
  if(b){b.h=Math.max(h,b.h);b.l=Math.min(l,b.l);b.c=c}
  else bounds.set(stamp,{o,h,l,c});
 }
 return groupPrints(estimateMinutes(accepted),sec).map(b=>Object.assign(b,bounds.get(b.time),{estimate:unit}));
}
// A candle and its execution breakdown have independent coverage. Never
// create synthetic trades to make up the difference from provider volume.
function alignFootprints(actual,estimated,reference,sec,allowPrice=true,now=Date.now()/1000){
 if(sec<60)return actual;
 const byTime=new Map();
 for(const b of estimated)byTime.set(b.time,{...b});
 for(const b of actual)byTime.set(b.time,{...b});
 for(const [time,o,h,l,c,v] of reference){
  let b=byTime.get(time);
  if(!b){
   if(!allowPrice)continue;
   b={time,prints:[],priceOnly:true,buy:null,sell:null,delta:null,total:null,cvd:null};
   byTime.set(time,b);
  }
  const openBar=closeTime(time,sec)>now;
  // The exchange can still be behind the latest print on the open candle.
  const newer=openBar&&!b.priceOnly&&!b.estimate&&b.prints.length;
  Object.assign(b,{o,h:newer?Math.max(h,b.h):h,l:newer?Math.min(l,b.l):l,c:newer?b.c:c,exchangeVolume:v});
  if(!b.priceOnly)b.partial=Math.abs(b.total-v)>Math.max(1e-8,v*1e-7);
 }
 const out=Array.from(byTime.values()).sort((a,b)=>a.time-b.time);
 let previous,cvd=0;
 for(const b of out){
  if(!previous||previous.priceOnly||previous.estimate!==b.estimate||
     Math.floor(previous.time/86400)!==Math.floor(b.time/86400)||closeTime(previous.time,sec)!==b.time)cvd=0;
  if(!b.priceOnly){cvd+=b.delta;b.cvd=cvd}
  previous=b;
 }
 return out;
}
function prefixBars(observed,rows,sec,unit){
 if(!rows?.length||sec<=unit*60)return observed;
 return alignFootprints(observed,minuteFootprints(rows,sec,unit),[],sec);
}
function earlierUnit(p){
 if(p.past||defaults(p).source!=='Trades'||defaults(p).prior===false)return 0;
 const s=p.cfg.sec;
 if(monthsOf(s))return 1440;
 if(s<=60)return 0;
 // Custom intervals must be divisible by the source interval.
 return [60,15,5,1].find(u=>s>=(u===60?604800:u===15?86400:u===5?14400:61)&&s%(u*60)===0)||1;
}
async function loadEarlier(p){
 const k=p.cfg.key,u=earlierUnit(p);
 if(!u||!'DBOH'.includes(k[0]))return;
 const d=dataFor(k),cache=d['before'+u]??={};
 if(cache.busy||Date.now()-(cache.stamp||0)<240000)return;
 cache.busy=true;
 try{cache.rows=(await request('/bars'+params(k,u))).rows}
 catch{cache.rows=[]}
 finally{cache.busy=false;cache.stamp=Date.now();panes.filter(q=>q.cfg.key===k&&isFlow(q)).forEach(queue)}
}
async function loadMinutes(p){
 const k=p.cfg.key,d=dataFor(k);
 if(d.busy||Date.now()-(d.fetched||0)<20000)return;
 d.busy=true;
 try{
  const res=await request('/bars'+params(k,1));d.minute=res.rows;d.fetched=Date.now();d.minuteError=false;
 }catch{d.minuteError=true}
 finally{d.busy=false;for(const q of panes)if(q.cfg.key===k&&isFlow(q))queue(q)}
}
function prepareFlow(p){
 const k=p.cfg.key;
 bootstrapTrades(k);loadEarlier(p);recoveryData(k);
 if(defaults(p).source==='1m estimate'&&p.cfg.sec>60)loadMinutes(p);
}
function getFlowBars(p){
 const {key:k,sec}=p.cfg,d=dataFor(k),estimated=!p.past&&defaults(p).source==='1m estimate'&&sec>60;
 const end=p.replay?(sec<0?Infinity:closeTime(p.rows[p.replay-1]?.[0],sec)*1000):Infinity;
 const revision=p.past?'past':estimated?d.fetched:d.version;
 const unit=earlierUnit(p),prior=d['before'+unit];
 const id=[k,sec,estimated,revision,end,p.replay,unit,prior?.stamp,defaults(p).prior,p.candleVersion,p.archived,d.recoveryVersion].join('|');
 if(p.flowCache?.id!==id||p.past!==p.flowCache.past){
  let actual=[],est=[],bars;
  if(p.past?.mode==='minutes')est=minuteFootprints(p.past.candles,sec);
  else if(estimated)est=minuteFootprints(d.minute,sec);
  else{
   const input=p.replayTrades||p.past?.rows||snapshot(k);
   actual=p.past||p.replay?groupPrints(end===Infinity?input:input.filter(t=>t[0]<end),sec):cachedGroups(d,input,sec);
   if(unit&&prior?.rows){
    if(prior.groupSec!==sec||prior.groupStamp!==prior.stamp){
     prior.groups=minuteFootprints(prior.rows,sec,unit);prior.groupSec=sec;prior.groupStamp=prior.stamp;
    }
    est=prior.groups;
   }
  }
  if(p.replay)est=est.filter(b=>b.time*1000<end);
  if(sec<60){
   bars=p.replay&&sec<0?actual.slice(0,p.replay):actual;
   if(p.past&&bars.length){bars[0].edge=true;bars.at(-1).edge=true}
  }
  else{
   const limit=p.replay||p.rows.length;
   let ref=p.archived?[]:p.rows.slice(Math.max(0,limit-2000),limit);
   const recovered=p.past?.mode==='recovered';
   if(p.past&&!recovered)ref=ref.filter(r=>closeTime(r[0],sec)*1000<=p.past.rows.at(-1)[0]);
   if(recovered)ref=ref.filter(r=>r[0]*1000>=p.past.through-86400000&&closeTime(r[0],sec)*1000<=Math.min(Date.now(),p.past.through));
   if((recovered||!p.past&&!estimated&&d.recovery?.rows?.length)&&defaults(p).prior!==false){
    const book=recovered?p.past:d;
    book.buckets??={};
    const candidates=book.buckets[sec]??=recoveryBuckets(recovered?p.past.candles:d.recovery.rows,sec);
    const eligible=t=>t*1000<end&&(!recovered||closeTime(t,sec)*1000<=p.past.through);
    const seen=new Set(est.map(b=>b.time));
    est=est.concat(candidates.levels.filter(b=>eligible(b.time)&&!seen.has(b.time)));
    const existing=new Set(ref.map(r=>r[0]));
    ref=ref.concat(candidates.price.filter(r=>eligible(r[0])&&!existing.has(r[0])));
   }
   bars=alignFootprints(actual,est,ref,sec,(!p.past||recovered)&&!estimated&&defaults(p).prior!==false);
   if(p.past&&bars.length){
    bars[0].edge=true;bars.at(-1).edge=true;
   }
  }
  const old=p.flowCache;
  if(old?.key===k&&old.sec===sec&&p.offset>0&&!p.dragging&&old.past===p.past&&!p.replay){
   const anchor=old.bars[old.bars.length-p.offset-1]?.time;
   if(anchor!=null){
    const index=bars.findLastIndex(b=>b.time<=anchor);
    if(index>=0)p.offset=bars.length-index-1;
   }
  }
  p.flowCache={id,bars,past:p.past,key:k,sec};
 }
 return p.flowCache.bars;
}
function timerFor(p,time){
 const {key,sec,style}=p.cfg;
 if(p.past||p.replay||(!isFlow(p)&&p.archived)||!isFresh(key)||['Renko','Range','Line break','Kagi','Point & figure'].includes(style)||p.cfg.spread||state.noClock)return '';
 return countdown(time,sec,Date.now()/1000);
}
function paintPrice(ctx,p,price,time,xx,y,width,limit,color,label=fmt(price)){
 const timer=timerFor(p,time),h=timer?35:20,top=clamp(y-h/2,1,limit-h-1);
 ctx.save();ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(xx,top,width,h,3);ctx.fill();
 ctx.fillStyle='white';ctx.textBaseline='middle';ctx.textAlign='center';
 ctx.font='600 12px Segoe UI,Arial';ctx.fillText(label,xx+width/2,top+10,width-4);
 if(timer){ctx.font='12px Segoe UI,Arial';ctx.fillText(timer,xx+width/2,top+25,width-5)}
 ctx.restore();
}
function updateFlowControls(){
 if(!active)return;
 const flow=isFlow(active);
 $('#historyBtn').hidden=!flow;$('#goLive').hidden=!active.past;
 $('#flowToggle').classList.toggle('active',flow);
 $('#flowToggle span').textContent=flow?'Candles':'Footprint';
 $('#flowToggle').setAttribute('aria-label',flow?'Candles':'Footprint');
 $('#flowToggle').title=flow?'Return to standard chart':'Volume footprint · recent trades';
 $('#flowTools').hidden=!flow;
 const c=active.cfg,rows=active.rows,bar=rows[(active.replay||rows.length)-1];
 const f=flow?getFlowBars(active).at(-1):null;
 const estimate=flow&&!active.past&&defaults(active).source==='1m estimate';
 const usePrice=estimate&&bar||!active.past&&!f;
 const time=usePrice?bar?.[0]:f?.time,value=usePrice?bar?.[4]:f?.c;
 const now=$('#priceClock'),timer=time?timerFor(active,time):'';
 const label=value==null?'':fmt(value)+(timer?'  ·  '+timer:'');if(now.textContent!==label)now.textContent=label;
 now.className=value>=(f?.o??bar?.[1])?'up':'down';
 now.title=timer?'Last price · time until candle close':'Last chart close · no live countdown';
}
function switchFlow(p){
 if(active.replay)endReplay();
 if(isFlow(p)){
  const back=p.cfg.returnView||{style:'Candles',sec:p.cfg.sec};
  delete p.cfg.returnView;configure({...back,sec:p.cfg.sec});return;
 }
 if(!'DBOH'.includes(p.cfg.key[0]))return toast('Choose an exchange stream to view executed trades.');
 if(p.cfg.compare)return toast('Remove the comparison to see order flow for a single market.');
 const f=defaults(p);f.source='Trades';
 p.cfg.returnView={style:p.cfg.style,sec:p.cfg.sec};
 configure({style:FLOW,sec:p.cfg.sec});
 prepareFlow(p);updateFlowControls();
}
function flowSettings(){
 const p=active,f=defaults(p);
 show('Volume footprint','<p>'+esc(labelFor(p.cfg.key))+' · '+intervalLabel(p.cfg.sec)+' · Trade sizes in '+('DO'.includes(p.cfg.key[0])?'contracts':'base units')+'</p>'+
 '<div class="grid2"><label>Source'+select('flowSource',['Trades','1m estimate'],f.source)+'</label><label>Values'+select('flowView',flowModes,f.view)+'</label>'+
 '<label>Cells'+select('flowCells',['Cluster','Profile'],f.cells)+'</label>'+field('rowSize','Price per row · 0 for auto',f.step,'number')+
 field('imbalance','Diagonal imbalance %',f.ratio,'number')+field('stack','Stacked levels',f.stack,'number')+field('minFlow','Minimum imbalance volume',f.minimum||0,'number')+field('buyColor','Buy cells',f.buyColor||green,'color')+field('sellColor','Sell cells',f.sellColor||red,'color')+field('area','Value area %',f.area,'number')+
 '<label>Value area lines'+select('vaLines',['Show','Hide'],f.vaLines===false?'Hide':'Show')+'</label><label>Point of control'+select('pocLines',['Show','Hide'],f.pocLines===false?'Hide':'Show')+'</label><label>Unfinished auctions'+select('auctions',['Show','Hide'],f.auctions===false?'Hide':'Show')+'</label><label>Earlier bars'+select('priorBars',['Show estimates','Trades only'],f.prior===false?'Trades only':'Show estimates')+'</label><label>Statistics'+select('flowSummary',['Show','Hide'],f.summary?'Show':'Hide')+'</label></div>'+
 '<p>Trades use observed executions. Candles use chart OHLC when available. PART marks partial or mismatched coverage. OHLC bars have no executions, so the breakdown is blank. The estimate assigns each minute’s entire volume to its close using candle direction. It requires a chart above 1m. EST cells are separate estimates for missing intervals. Choose Trades only to hide them.</p>'+
 '<div class="row wrap">'+button('Apply','flowApply','primary')+button('History','flowHistory')+button('Export levels','flowCSV')+button('How to read','flowHelp')+'</div>');
}
function applyFlow(){
 const p=active,f=defaults(p),step=+val('rowSize'),area=+val('area'),ratio=+val('imbalance'),stack=+val('stack'),source=val('flowSource');
 const minimum=+val('minFlow');if(!Number.isFinite(minimum)||minimum<0)return toast('Enter a non-negative minimum volume.');
 if(!Number.isFinite(step)||step<0||step>1e10||(step>0&&step<1e-10)||!(area>0&&area<=100&&ratio>=100&&ratio<=100000&&Number.isInteger(stack)&&stack>=2&&stack<=50))return toast('Check price step, area (1–100), imbalance (≥100) and stack (2–50).');
 if(source==='1m estimate'&&p.cfg.sec<=60)return toast('Select a 5m or longer chart before using minute estimates.');
 if(p.past&&source==='1m estimate')exitPast();
 Object.assign(f,{step,area,ratio,stack,source,minimum,buyColor:val('buyColor'),sellColor:val('sellColor'),pocLines:val('pocLines')==='Show',vaLines:val('vaLines')==='Show',auctions:val('auctions')==='Show',prior:val('priorBars')!=='Trades only',view:val('flowView'),cells:val('flowCells'),summary:val('flowSummary')==='Show'});
 p.offset=0;p.zoom=1;prepareFlow(p);save();queue(p);closeBox();
}
function flowCSV(){
 const p=active,f=defaults(p),step=p.flowStep;if(!step)return toast('Wait for a footprint bar.');
 const out=['source,bar_epoch,price_from,price_to_exclusive,sell,buy,delta,total,poc,value_area,buy_imbalance,sell_imbalance,bar_cvd,open,high,low,close,provider_volume,coverage'];
 for(const bar of getFlowBars(p)){
  const lv=footprintLevels(bar,step,f.ratio/100,f.area/100,f.stack,f.minimum||0);
  if(!lv){
   out.push(['OHLC only',bar.time,...Array(11).fill(''),bar.o,bar.h,bar.l,bar.c,bar.exchangeVolume??'','no executions'].join(','));
   continue;
  }
  for(const r of lv.rows)out.push([bar.estimate?bar.estimate+'m estimate':p.past?.label||f.source,bar.time,r.price,+(r.price+step).toPrecision(13),r.sell,r.buy,r.delta,r.vol,r===lv.poc,r.key>=lv.val.key&&r.key<=lv.vah.key,r.up,r.down,bar.cvd,bar.o,bar.h,bar.l,bar.c,bar.exchangeVolume??'',bar.partial||bar.edge?'partial':bar.estimate?'estimated':bar.recovered?'includes restored':'observed'].join(','));
 }
 download('aldo-footprint.csv',out.join('\n'));closeBox();
}

function renderFlow(p,ctx,W,H){
 const cfg=p.cfg,k=cfg.key,f=defaults(p),d=dataFor(k),bars=getFlowBars(p),estimated=f.source==='1m estimate'&&cfg.sec>60;
 const dark=state.dark,ink=dark?'#dfe3ec':'#222631',muted=dark?'#a2adc2':'#687080',grid=dark?'#303848':'#e8ebf0',paper=dark?'#131722':'#ffffff',pos=dark?'#4ce0bc':'#007c6c',neg=dark?'#ff8892':'#c63847',violet=dark?'#c3afff':'#7545cb',accent=dark?'#8ebaff':'#235cda';
 const small=W<530||H<365,axis=small?64:82,right=W-axis,top=small?49:68,summary=f.summary&&H>340?112:0,bottom=H-24-summary;
 const box=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
 const text=(v,x,y,col=ink,size=11,align='center',weight=450,width=1000)=>{
  ctx.font=weight+' '+size+'px Segoe UI,Arial';ctx.fillStyle=col;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(v),x,y,width);
 };
 const line=(x,y,u,v,col,w=1,dash=[])=>{ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.setLineDash([])};
 const frame=(x,y,w,h,col,n=1)=>{ctx.strokeStyle=col;ctx.lineWidth=n;ctx.strokeRect(x,y,w,h)};
 p.cv.nextElementSibling.textContent='';p.cv.parentElement.querySelector('.brand').hidden=true;p.cv.parentElement.querySelector('.quoteRow').hidden=true;
 if(p.legend?.length||p.cv.parentElement.querySelector('.studyControls')?.childElementCount)studyButtons(p,[]);
 p.legend=[];p.legendBtn=null;p.geom=null;
 const last=bars.at(-1),status=p.past?p.past.label:p.replay?'Replay':estimated?'1m estimate':statusFor(k);
 text(labelFor(k)+'  ·  '+intervalLabel(cfg.sec)+(W<300?'':'  ·  Volume footprint'),12,16,ink,small?12:15,'left',600,Math.max(72,W-(W<300?95:144)));
 text(W<300?status.split(' ·')[0]:status,W-(panes.length>1?34:12),16,estimated||!isFresh(k)?'#ce841d':pos,12,'right',600,W<300?60:120);
 if(!last||right<90||bottom<top+28){
  const message=p.past?.mode==='recovered'?'No matching executions or complete candles for this interval.':estimated?d.minuteError?'Minute history unavailable':'Loading minute history…':!('DBOH'.includes(k[0]))?'Select a streaming market':p.replay?'No executions at this replay time':'Waiting for the first trade…';
  text(message,W/2,H/2,muted,14,'center',500,W-22);return;
 }
 const desired=Math.min(300,cfg.count||Math.max(right<165?1:2,Math.floor(right/122))),count=Math.max(1,Math.min(bars.length,desired));
 p.offset=clamp(p.offset||0,0,bars.length-count);
 const end=bars.length-p.offset,start=end-count,visible=bars.slice(start,end);
 const pitch=right/Math.max(count,Math.min(desired,Math.max(1,Math.floor(right/122)))),origin=right-count*pitch-(p.space||0)*right;
 const x=i=>origin+(i-start+.5)*pitch,idx=u=>clamp(start+Math.floor((u-origin)/pitch),start,end-1);
 const a=Math.min(...visible.map(b=>b.l)),b=Math.max(...visible.map(b=>b.h)),range=b-a;
 const tick=k==='D:BTCUSD'?.5:k==='D:ETHUSD'?.05:Math.max(1e-10,10**(Math.floor(Math.log10(b))-5));
 const zoom=p.zoom||1,room=bottom-top,rowsWanted=Math.max(3,Math.floor(room/21)-2);
 const auto=Math.max(tick,steps((range||tick*5)*zoom/rowsWanted));
 const minSize=Math.max(1e-10,(range||tick)*zoom/Math.max(3,Math.floor(room/15)-4));
 const step=f.step?f.step*Math.max(1,Math.ceil(minSize/f.step)):auto;
 p.flowStep=step;
 const extent=Math.max(step*2,(range+step)*zoom/2+step),center=(a+b)/2+(p.shift||0)*extent*2;
 let lo=Math.floor((center-extent)/step),hi=Math.ceil((center+extent)/step);
 const height=room/(hi-lo+1),y=v=>top+(hi+1-v/step)*height,Y=n=>top+(hi-n+.5)*height;
 const compact=pitch<76||height<10;
 const levels=visible.map(bar=>renderLevels(bar,step,f));
 const price=v=>(hi+1-(v-top)/height)*step,hit=p.mouse&&p.mouse.x>=origin&&p.mouse.x<origin+pitch*count&&p.mouse.y>=top&&p.mouse.y<bottom?p.mouse:null;
 const tx=t=>{
  let a=0,b=bars.length;
  while(a<b){const m=(a+b)>>1;if(bars[m].time<=t)a=m+1;else b=m}
  const i=a-1;
  if(i<0)return x(0)-pitch;
  if(cfg.sec>0&&t>=closeTime(bars[i].time,cfg.sec))return x(i)+pitch;
  return x(i);
 };
 p.geom={right,top,y,tx,base:bottom,bottom,step:pitch,price,stamp:u=>bars[idx(u)].time,closest:idx,count,start,end,rows:bars};
 const label=p.past?p.past.label:estimated?'Minute estimate':('DO'.includes(k[0])?'Trades · contracts':'Trades · units');
 const rowPrice=n=>String(+(n*step).toPrecision(11));
 text(W<290?(p.past?.label||storageLabel(k))+' · '+rowPrice(1)+'/row':label+'  /  '+f.view+'  /  '+rowPrice(1)+' per row'+(W<590&&visible[0].estimate?'  /  EST = estimate':'')+(compact?'  /  Zoom in for numbers':f.step&&step>f.step?'  /  Grouped':'')+(p.offset?'  /  Scrolled':''),12,small?36:38,muted,12,'left',450,W-18);
 if(!small){
  text('Sell',12,55,neg,11,'left',600);text('Buy',46,55,pos,11,'left',600);
  if(f.pocLines!==false)text('POC',81,55,accent,11,'left',600);if(f.vaLines!==false)text('VA '+f.area+'%',125,55,violet,11,'left',600);
  text('Imbalance ≥ '+f.ratio+'%  ·  Stack '+f.stack,186,55,muted,11,'left');
  if(W>=590)text(visible[0].estimate?'EST · '+visible[0].estimate+'m estimates  /  '+storageLabel(k):p.past?date(visible[0].time,'day')+' – '+date(visible.at(-1).time,'day'):estimated?'Estimated volume at close':storageLabel(k)+' · partial bars',W-10,55,muted,11,'right');
 }
 line(0,top,right,top,grid);line(right,top,right,bottom,grid);
 const gap=Math.max(1,Math.ceil(17/height));
 for(let n=lo;n<=hi;n+=gap){
  const yy=Y(n);
  line(0,yy,right,yy,grid,1,[1,3]);text(rowPrice(n),right+axis/2,yy,muted,11,'center',450,axis-4);
 }
 const compareVolume=visible.some(b=>b.partial||b.priceOnly);
 const footLabels=compareVolume?['Levels','Sell','Buy','Delta','CVD','Feed vol']:['Volume','Sell','Buy','Delta','CVD'];
 const rowHeight=summary/footLabels.length;

 if(summary){
  box(0,bottom,W,summary,dark?'#171c29':'#f8f9fb');
  for(let j=0;j<footLabels.length;j++){
   line(0,bottom+j*rowHeight,W,bottom+j*rowHeight,grid);
   text(footLabels[j],right+axis/2,bottom+(j+.5)*rowHeight,muted,11,'center',550);
  }
 }
 const cvdAbs=Math.max(1,...visible.map(b=>Math.abs(b.cvd)));
 for(let i=start;i<end;i++){
  const bar=bars[i],cx=x(i),lv=levels[i-start],w=Math.min(pitch-16,190),cw=(w-8)/2;
  const col=bar.c>=bar.o?green:red,barMax=lv?.poc.vol||1;
  const peaks=lv?[Math.max(...lv.rows.map(r=>r.sell)),Math.max(...lv.rows.map(r=>r.buy))]:[0,0];
  line(cx-pitch/2,top,cx-pitch/2,H-24,grid);
  ctx.save();ctx.beginPath();ctx.rect(0,top,right,room);ctx.clip();
  if(bar.estimate){box(cx-pitch/2+1,top,pitch-2,room,dark?'#fac45c0b':'#d18c000c')}
  if(lv&&!compact){
   for(const r of lv.rows){
    const yy=Y(r.key),hh=Math.max(2,height-1.7),topY=yy-hh/2;
    if(yy<top-height||yy>bottom+height)continue;
    const density=r.vol/barMax;
    if(f.view==='Buy × Sell'||f.view==='Ladder'){
     for(const buy of [false,true]){
      const vol=buy?r.buy:r.sell,frac=vol/barMax,barWidth=f.cells==='Profile'?cw*frac:cw;
      const edge=buy?cx+4:cx-4-barWidth,shade=buy?f.buyColor||green:f.sellColor||red;
      if(f.view!=='Ladder'||vol>(buy?r.sell:r.buy)){
       const level=Math.min(3,Math.floor(4*vol/(peaks[+buy]||1)));
       box(edge,topY,barWidth,hh,shade+['0e','24','48','70'][level]);
      }
      const value=flowVolume(vol);
      text(value,cx+(buy?1:-1)*(cw/2+4),yy,vol?ink:muted,Math.min(12,height-2),'center',vol?550:400,cw-2);
     }
    }else{
     const size=f.cells==='Profile'?w*density:w;
     const shade=f.view==='Total'?accent:r.delta>=0?green:red;
     box(cx-w/2,topY,size,hh,shade+Math.round(18+density*115).toString(16).padStart(2,'0'));
     text(f.view==='Total'?flowVolume(r.vol):flowVolume(r.delta,true),cx,yy,ink,Math.min(12,height-2),'center',600,w-3);
    }
    if(f.pocLines!==false&&r===lv.poc)frame(cx-w/2,topY,w,hh,accent,1.55);
    if(r.up)box(cx+w/2,topY,3,hh,green);
    if(r.down)box(cx-w/2-3,topY,3,hh,red);
    if(f.auctions!==false&&r.unfinished)line(cx-w/2,topY+(r===lv.rows[0]?hh:0),cx+w/2,topY+(r===lv.rows[0]?hh:0),'#e69a19',1.6,[3,2]);
    if(r.upStack||r.downStack){
     let until=right;
     for(let j=i+1;j<end;j++){
      const next=levels[j-start]?.rows;if(!next)continue;
      if(next[0].key<=r.key&&next.at(-1).key>=r.key){until=x(j)-w/2-4;break}
     }
     if(until>cx+w/2+4)line(cx+w/2+3,yy,until,yy,r.upStack?green:red,1,[4,4]);
    }
   }
   if(f.vaLines!==false){
   const valueX=cx-w/2-4;
   line(valueX,Y(lv.vah.key)-height/2,valueX,Y(lv.val.key)+height/2,violet,1.4);
   for(const yy of [Y(lv.vah.key)-height/2,Y(lv.val.key)+height/2])line(valueX,yy,valueX+6,yy,violet,1.4);
   }
  }
  const wickX=!compact&&['Delta','Total'].includes(f.view)?cx+w/2-2:cx;
  const body=!lv?Math.max(2,Math.min(18,pitch*.4)):compact?Math.max(1,Math.min(16,pitch*.62)):4;
  line(wickX,y(bar.l),wickX,y(bar.h),col,1.3);box(wickX-body/2,Math.min(y(bar.o),y(bar.c)),body,Math.max(2,Math.abs(y(bar.o)-y(bar.c))),col);
  if(lv&&compact&&pitch>9){
   for(const r of lv.rows){
    const v=r.delta/barMax,ww=Math.abs(v)*pitch*.41;
    box(cx+(v<0?-ww:0),Y(r.key)-height*.43,ww,height*.86,(v<0?red:green)+'99');
   }
   if(f.pocLines!==false)line(cx-body/2,Y(lv.poc.key),cx+body/2,Y(lv.poc.key),accent,2);
  }
  ctx.restore();
  if(summary&&pitch>=35){
   const arr=[bar.total,bar.sell,bar.buy,bar.delta,bar.cvd];if(compareVolume)arr.push(bar.exchangeVolume);
   arr.forEach((v,j)=>{
    const yy=bottom+(j+.5)*rowHeight;
    if(v==null){text('—',cx,yy,muted,11);return}
    if(j===3||j===4)box(cx-pitch/2+1,yy-rowHeight/2+1,pitch-2,rowHeight-2,(v>=0?green:red)+Math.round(9+Math.abs(v)/(j===3?bar.total:cvdAbs)*55).toString(16).padStart(2,'0'));
    text(flowVolume(v,j>2),cx,yy,j===0||j===5?ink:j===1?neg:j===2?pos:v>=0?pos:neg,11,'center',j===3?650:500,pitch-3);
   });
  }
  const quality=bar.priceOnly?'OHLC':bar.estimate?'EST':bar.partial||bar.edge?'PART':bar.recovered?'REST':'';
  if(pitch>=44&&quality)text(quality,cx,top+9,'#b57811',10,'center',650);
  if(cfg.sec>0&&i>start&&closeTime(bars[i-1].time,cfg.sec)<bar.time){
   line(cx-pitch/2,top,cx-pitch/2,bottom,'#dc9630',1.5,[4,4]);
   if(pitch>72)text('Gap',cx-pitch/2,top+10,'#b57811',10);
  }
  if((i-start)%Math.max(1,Math.ceil(72/pitch))===0){
   const stamp=cfg.sec<0?bar.prints[0][0]/1000:bar.time;
   let label=date(stamp,monthsOf(cfg.sec)?'month':cfg.sec<60?'time':cfg.sec>=86400?'day':'hour');
   if(cfg.sec>=60&&cfg.sec<86400&&pitch>=92&&(cfg.sec>=3600||i===start||date(stamp,'day')!==date(bars[i-1].time,'day')))label=date(stamp,'day')+'  '+label;
   if(cfg.sec<0&&pitch>=90)label+='.'+String(Math.floor(bar.prints[0][0])%1000).padStart(3,'0');
   text(label,cx,H-12,bar.estimate?(dark?'#f9bd56':'#946000'):muted,11,'center',500,Math.max(65,pitch-2));
  }
 }
 ctx.save();ctx.beginPath();ctx.rect(0,top,right,room);ctx.clip();
 const labelText=(str,x,y,color=ink,size=12,align='left',weight=450)=>text(str,x,y,color,size,align,weight);
 const badge=(str,x,y,color)=>{box(x-4,y-9,Math.min(230,str.length*7+8),18,color);text(str,x,y,paper,11,'left',600,220)};
 paintObjects(p,ctx,paper,ink,muted,box,line,labelText,badge);
 ctx.restore();
 const raw=estimated&&!p.past?p.rows[(p.replay||p.rows.length)-1]:null;
 const priceNow=raw?.[4]??last.c,barTime=raw?.[0]??last.time,currentY=clamp(y(priceNow),top+18,bottom-18),color=priceNow>=(raw?.[1]??last.o)?green:red;
 if(y(priceNow)>=top&&y(priceNow)<bottom)line(x(end-1)+Math.min(96,pitch*.46),y(priceNow),right,y(priceNow),color,1,[2,2]);
 if(Math.abs(currentY-y(priceNow))<1||!p.offset&&!p.shift)paintPrice(ctx,p,priceNow,barTime,right,currentY,axis,bottom,color);
 if(hit&&!p.dragging&&!p.selected&&!p.draft&&tool==='cursor'&&bottom-top>=181){
  const i=idx(hit.x),lv=levels[i-start],bar=bars[i],n=Math.floor(price(hit.y)/step),r=lv?.rows.find(r=>r.key===n);
  if(state.crosshair!==false){
   line(x(i),top,x(i),bottom,muted,1,[4,4]);line(0,hit.y,right,hit.y,muted,1,[4,4]);
   box(right,hit.y-10,axis,20,'#343f51');text(fmt(price(hit.y)),right+axis/2,hit.y,'white',11,'center',550,axis-4);
   const tagX=clamp(x(i)-60,0,Math.max(0,right-120));
   box(tagX,H-24,120,24,'#343f51');text(date(bar.time,'day')+' '+date(bar.time,'time'),tagX+60,H-12,'white',11);
  }
  if(!lv){
   text('OHLC only · no trade breakdown',right/2,top+27,muted,11,'center',600,right-6);return;
  }
  if(r)frame(x(i)-pitch/2+3,Y(n)-height/2,pitch-6,height,ink);
  const lines=['O '+fmt(bar.o)+'   H '+fmt(bar.h),'L '+fmt(bar.l)+'   C '+fmt(bar.c),r?rowPrice(n)+' – <'+rowPrice(n+1):'No prints at this level',
   r?'Sell '+flowVolume(r.sell)+'   Buy '+flowVolume(r.buy)+'   Δ '+flowVolume(r.delta,true):'Bar delta  '+flowVolume(bar.delta,true),
   'POC  '+rowPrice(lv.poc.key)+'   ·   '+flowVolume(lv.poc.vol),
   'VAL  '+rowPrice(lv.val.key)+'   VAH  '+rowPrice(lv.vah.key),
   'Min Δ '+flowVolume(bar.min,true)+'   Max Δ '+flowVolume(bar.max,true),
   bar.estimate?'EST · '+bar.estimate+'m volume at close':bar.prints.length+' trades'+(bar.recovered?' · '+bar.recovered+' restored':'')+(bar.partial||bar.edge?' · partial':''),
   'Shown '+flowVolume(bar.total)+(bar.exchangeVolume!=null?'  /  Feed '+flowVolume(bar.exchangeVolume):' · observed')];
  const width=Math.min(225,right-4),left=clamp(hit.x+width+15>right?hit.x-width-12:hit.x+12,1,right-width),t=clamp(hit.y-86,top,bottom-180);
  box(left,t,width,178,paper+'f7');frame(left,t,width,178,grid);
  lines.forEach((s,j)=>text(s,left+9,t+14+j*18,j===3?accent:ink,11,'left',j<2?650:450,width-16));
 }
}

let depthSocket,orderBook,bookRetry,flowTimer;
function stopDepth(){
 clearTimeout(bookRetry);clearInterval(flowTimer);orderBook=null;
 if(depthSocket){depthSocket.onclose=null;depthSocket.close();depthSocket=null}
}
function depthView(){
 const k=active.cfg.key;
 if(!'DBOH'.includes(k[0]))return '<p>This market has no live order book. Choose an exchange stream.</p>';
 return '<div class="row between"><b>'+esc(labelFor(k))+'</b><small>'+venue(k)+'</small></div><div class="row wrap">'+button(isFlow(active)?'Candles':'Footprint','toggleFoot','primary')+button('Settings','footSettings')+button('History','flowHistory')+(active.past?(active.past.mode==='recovered'?'':button('Older','pastOlder'))+button('Return to live','pastExit'):'')+'</div><div id="orderData"></div>';
}
function startDepth(){
 stopDepth();const k=active.cfg.key,s=labelFor(k);
 if(!$('#orderData')||side!=='tape'||!'DBOH'.includes(k[0]))return;
 if(active.past){flowTimer=setInterval(updateDepth,200);updateDepth();return}
 bootstrapTrades(k);
 const url=k[0]==='B'?'wss://data-stream.binance.vision/ws':k[0]==='H'?'wss://api.hyperliquid.xyz/ws':'wss://public-socket.india.delta.exchange';
 const ws=depthSocket=new WebSocket(url);
 ws.onopen=()=>ws.send(JSON.stringify(k[0]==='B'?{method:'SUBSCRIBE',params:[s.toLowerCase()+'@depth10@100ms'],id:2}:k[0]==='H'?{method:'subscribe',subscription:{type:'l2Book',coin:'xyz:'+s}}:{type:'subscribe',payload:{channels:[{name:'ob_l2',symbols:[s]}]}}));
 ws.onmessage=event=>{
  if(depthSocket!==ws)return;
  const m=JSON.parse(event.data);let bids,asks,at=Date.now();
  if(m.type==='ob_l2'&&m.sy===s){bids=m.b;asks=m.a;at=m.ts/1000}
  if(m.channel==='l2Book'){[bids,asks]=m.data.levels;at=m.data.time}
  if(m.bids&&m.asks){bids=m.bids;asks=m.asks}
  const clean=rows=>rows.map(r=>[+(r.px??r[0]),+(r.sz??r[1])]).filter(([px,q])=>px>0&&q>0);
  if(!bids?.length||!asks?.length)return;
  const bid=clean(bids).sort((a,b)=>b[0]-a[0]).slice(0,10),ask=clean(asks).sort((a,b)=>a[0]-b[0]).slice(0,10);
  if(bid.length&&ask.length&&ask[0][0]>=bid[0][0])orderBook={k,at,bid,ask};
 };
 ws.onclose=()=>{if(ws===depthSocket){orderBook=null;bookRetry=setTimeout(startDepth,4000)}};
 flowTimer=setInterval(updateDepth,250);updateDepth();
}
function updateDepth(){
 const target=$('#orderData'),p=active,k=p.cfg.key;
 if(!target||side!=='tape')return;
 if(p.past){target.innerHTML=historyTape(p);return}
 const levels=orderBook?.k===k?orderBook:null;
 const stream=snapshot(k),latest=stream.at(-1),now=Date.now(),sec=p.cfg.sec;
 const time=barStart(now,sec),tail=cachedGroups(dataFor(k),stream,sec).at(-1),bar=sec<0||tail?.time===time?tail:null;
 const buy=bar?.buy||0,sell=bar?.sell||0,total=buy+sell,delta=buy-sell;
 let html='<div class="flowHead"><span>'+intervalLabel(sec)+' executions</span><span>'+statusFor(k)+'</span></div>'+
 '<div class="row between"><span class="down">Sell '+flowVolume(sell)+'</span><b class="'+tone(delta)+'">Δ '+flowVolume(delta,true)+'</b><span class="up">Buy '+flowVolume(buy)+'</span></div>'+
 '<div class="balance" style="--sell:'+(total?100*sell/total:50)+'%"></div><small>'+ (bar?.prints.length||0)+' prints · '+('DO'.includes(k[0])?'contracts':'base units')+' · '+storageLabel(k)+'</small>';
 html+='<div class="flowHead"><span>Order book</span><small>Resting size</small></div>';
 if(!levels||!Number.isFinite(levels.at)||now-levels.at>10000)html+='<p>'+(levels?'Stale depth · updates paused':'Waiting for depth…')+'</p>';
 else{
  const {bid,ask}=levels,volume=xs=>xs.reduce((acc,r)=>acc+r[1],0),b=volume(bid),a=volume(ask),max=Math.max(...bid.concat(ask).map(r=>r[1]));
  const row=([px,v],i,arr,isAsk)=>'<div class="bookrow '+(isAsk?'offer':'demand')+'" style="--size:'+(100*v/max)+'%"><span class="'+(isAsk?'down':'up')+'">'+fmt(px)+'</span><span>'+flowVolume(v)+'</span><span>'+flowVolume(volume(arr.slice(0,i+1)))+'</span></div>';
  html+='<div class="bookrow muted"><span>Price</span><span>Size</span><span>Sum</span></div>'+ask.map((r,i)=>row(r,i,ask,true)).reverse().join('')+
  '<div class="spread">Spread &nbsp; '+fmt(ask[0][0]-bid[0][0])+'</div>'+bid.map((r,i)=>row(r,i,bid,false)).join('')+
  '<div class="row between"><small>Bid '+(100*b/(a+b)).toFixed(1)+'%</small><small>Ask '+(100*a/(a+b)).toFixed(1)+'%</small></div>';
 }
 html+='<div class="flowHead"><span>Time &amp; sales</span><small>Executed size</small></div>'+
 stream.slice(-35).reverse().map(([ms,px,v,buy])=>'<div class="bookrow"><span>'+date(ms/1000,'time')+'</span><span class="'+(buy?'up':'down')+'">'+fmt(px)+'</span><span>'+flowVolume(v)+'</span></div>').join('');
 if(!latest)html+='<p>Waiting for trades…</p>';
 target.innerHTML=html;
}
function initFlow(){
 Object.assign(actions,{
  toggleFoot:()=>switchFlow(active),footSettings:()=>{if(!isFlow(active))switchFlow(active);if(isFlow(active))flowSettings()},
  flowApply:applyFlow,flowCSV,priceClock:()=>{state.noClock=!state.noClock;panes.forEach(queue);updateFlowControls();save()},
  flowHelp:()=>show('Reading a footprint','<p>Red cells show aggressive sells. Green cells show aggressive buys. Delta is buy volume minus sell volume. The center candle follows chart OHLC when available. PART indicates incomplete coverage or a volume mismatch. OHLC has prices only, EST uses estimated levels. A dotted orange separator marks a missing time interval. Hover to inspect a level and the bar’s minimum and maximum delta.</p><p>Blue outlines mark the highest-volume row (POC). The violet bracket covers the selected share of volume around it. Amber dashes mark an extreme price row with trades on both sides.</p><p>A green marker compares buying to selling one row below. Red compares selling to buying one row above. Stacks extend as dotted lines. Empty price gaps break a stack.</p><p>CVD accumulates the loaded sample from midnight UTC or the first available bar, whichever is later. It may change as old trades leave the sample. History opens saved executions and depth. During ordinary bar replay the side panel follows the current market.</p>'+button('Back to settings','footSettings')),
  tape:()=>sidePanel('tape')
 });
 setInterval(()=>{
  if(!active)return;updateFlowControls();
  for(const p of panes)if(isFlow(p)&&!p.replay&&!p.past){if(defaults(p).source==='1m estimate')loadMinutes(p);else loadEarlier(p)}
 },1000);
}

// Recovered exchange bars provide price bounds, never synthetic seconds.
function recoveryBuckets(rows,sec){
 if(sec<60||!rows?.length)return {price:[],levels:[]};
 const price=[],complete=new Set();
 let n=0;
 for(const [ts,o,h,l,c,v] of rows){
  const stamp=barStart(ts*1000,sec);
  let last=price.at(-1);
  if(last?.[0]!==stamp){
   price.push([stamp,o,h,l,c,v]);n=1;
  }else{last[2]=Math.max(last[2],h);last[3]=Math.min(last[3],l);last[4]=c;last[5]+=v;n++}
  if(n*60===closeTime(stamp,sec)-stamp)complete.add(stamp);
 }
 return {price:price.filter(b=>complete.has(b[0])),levels:sec>60?minuteFootprints(rows,sec).filter(b=>complete.has(b.time)):[]};
}
async function recoveryData(key,force=false){
 if(!'DO'.includes(key[0]))return;
 const d=dataFor(key);
 if(d.recoveryBusy||!force&&d.recovery)return;
 d.recoveryBusy=true;
 try{
  d.recovery=await request('/recovered'+params(key,1));
  d.recoveryVersion=(d.recoveryVersion||0)+1;d.buckets={};
  for(const p of panes)if(p.cfg.key===key&&isFlow(p))queue(p);
 }catch{d.recoveryError=true}finally{d.recoveryBusy=false}
}
async function tryRecovery(key,end){
 const result=await fetch('/recover',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,end}),signal:AbortSignal.timeout(27000)});
 if(!result.ok)throw Error('Public history unavailable');
 const report=await result.json();
 await recoveryData(key,true);
 if(report.added)await bootstrapTrades(key,true);
 return report;
}
async function recoverAtDate(){
 const p=active,host=$('#pastNotice'),key=p.cfg.key,button=$('[data-act=repairHistory]');
 const end=Math.floor(new Date(val('pastWhen')).getTime()/1000)+59;
 if(!Number.isFinite(end)||end<1577836800){host.textContent='Select a valid date.';return}
 button.disabled=true;host.textContent='Checking Delta India trades and candle volumes…';
 try{
  const report=await tryRecovery(key,end);
  host.textContent=report.added+' executions restored · '+report.minutes+' closed minute candles checked. '+(report.earliest?'Public trades start at '+date(report.earliest/1000,'day')+' '+date(report.earliest/1000,'time')+'. ':'')+'Use Review recovery to inspect the selected window.';
 }catch{host.textContent='Recovery unavailable for that date. Check your connection and try again.'}
 finally{button.disabled=false}
}
