'use strict';
// Market interval controls. Use seconds for fixed durations, a negative
// trade count for ticks, and a UTC month code for calendar buckets.
const monthCode=n=>(400+n)*86400;
const periods=[
 ['Ticks',[-1,-10,-100,-1000],'trade'],['Seconds',[1,5,10,15,30,45],'second'],
 ['Minutes',[60,120,180,300,600,900,1800,2700],'minute'],
 ['Hours',[3600,7200,10800,14400,21600,28800,43200],'hour'],
 ['Days',[86400,172800,259200,604800,1209600],'day'],
 ['Months',[1,3,6,12].map(monthCode),'month']
];
function intervalText(sec){
 let n=1,unit;
 if(sec<0){n=-sec;unit='tick'}
 else if(monthsOf(sec)){n=monthsOf(sec);unit='month'}
 else{
  const [step,label]=[[604800,'week'],[86400,'day'],[3600,'hour'],[60,'minute'],[1,'second']].find(([size])=>sec%size===0);
  n=sec/step;unit=label;
 }
 return n+' '+unit+(n===1?'':'s');
}
function writeInterval(sec){
 const fav=state.favorites??=[60,300,900,3600,14400,86400];
 const visible=[...new Set([...fav,sec])].sort((a,b)=>a-b);
 $('#intervals').innerHTML=visible.map(v=>'<button class="'+(v===sec?'current':'pin')+'" title="'+intervalText(v)+'" '+(v===sec?'data-act="interval"':'data-sec="'+v+'"')+'>'+intervalLabel(v)+'</button>').join('');
 const bar=$('#intervals'),activeButton=bar.querySelector('.current');if(activeButton)bar.scrollLeft=Math.max(0,activeButton.offsetLeft-bar.offsetLeft-bar.clientWidth/2);
}
function intervalMenu(el){
 const current=active.cfg.sec,all=periods.flatMap(g=>g[1]),extra=[...new Set([...state.favorites,current])].filter(n=>!all.includes(n));
 const groups=extra.length?[...periods,['Custom',extra]]:periods;
 const list=groups.map(([name,items])=>'<details open><summary>'+name+'</summary>'+items.map(n=>'<div class="periodRow '+(current===n?'chosen':'')+'"><button data-cmd="period'+n+'">'+intervalText(n)+'<small>'+intervalLabel(n)+'</small></button><button class="fav '+(state.favorites.includes(n)?'pinned':'')+'" title="Favorite '+intervalLabel(n)+'" data-fav="'+n+'">'+(state.favorites.includes(n)?'★':'☆')+'</button></div>').join('')+'</details>').join('');
 pop([['interval','Add custom interval…']],el);
 popup.innerHTML='<div class="intervalMenu">'+list+'<button data-cmd="interval">＋ Add custom interval…</button></div>';
 popup.style.top='42px';popup.style.left=clamp(el.getBoundingClientRect().left-8,4,innerWidth-263)+'px';
 const cur=popup.querySelector('.chosen');if(cur)popup.scrollTop=Math.max(0,cur.offsetTop-popup.clientHeight*.42);
 popup.querySelectorAll('[data-fav]').forEach(star=>star.onclick=ev=>{
  ev.stopPropagation();
  const n=+star.dataset.fav;
  if(state.favorites.includes(n))state.favorites=state.favorites.filter(t=>t!==n);else state.favorites.push(n);
  const pinned=state.favorites.includes(n);
  star.textContent=pinned?'★':'☆';star.classList.toggle('pinned',pinned);writeInterval(current);save();
 });
}
function parsePeriod(input){
 const match=/^(\d+)([sthdwm]?)$/i.exec(input.trim());
 if(!match)return null;
 const n=+match[1],u=match[2].toUpperCase();
 if(!n)return null;
 if(u==='T')return [1,10,100,1000].includes(n)?-n:null;
 if(u==='M')return n<=12?monthCode(n):null;
 const factor=({'':60,S:1,H:3600,D:86400,W:604800})[u];
 return n<=({'':1440,S:59,H:168,D:365,W:52})[u]?n*factor:null;
}
function typedPeriod(initial){
 show('Change interval',field('intervalInput','Interval',initial)+'<p id="parsed"></p><p>15 = 15 minutes · 15S = 15 seconds · 4H · 1D · 1W · 1M · 100T</p>'+button('Apply','typedApply','primary'));
 const ip=$('#intervalInput');
 ip.oninput=()=>{const sec=parsePeriod(ip.value);$('#parsed').textContent=sec?intervalText(sec):'Invalid interval'};
 ip.oninput();ip.focus();ip.setSelectionRange(ip.value.length,ip.value.length);
 ip.onkeydown=e=>{if(e.key==='Enter')actions.typedApply()};
}
function chartScope(p){
 p.cfg.chartId??=crypto.randomUUID();
 state.workspaceId??=crypto.randomUUID();
 return {pane:p.cfg.chartId,layout:state.workspaceId,everywhere:''};
}
function drawingList(p){
 const refs=chartScope(p);
 return (state.drawings[p.cfg.key]||[]).filter(o=>!o.owner||refs[o.scope]===o.owner);
}
function assignScope(p,obj,scope){
 const refs=chartScope(p);
 obj.scope=scope;obj.owner=refs[scope];return obj;
}
function styleObject(){
 const p=active,obj=p.selected;
 if(!obj||state.lock)return;
 show('Drawing settings','<div class="grid2">'+field('dColor','Line color',obj.col||state.color,'color')+
 field('dWidth','Width in pixels',obj.width||2,'number')+
 '<label>Line style'+select('dPattern',['Solid','Dashed','Dotted'],obj.pattern||'Solid')+'</label>'+
 '<label>Synchronize'+select('dSync',['This chart','This layout','All layouts'],({pane:'This chart',layout:'This layout'})[obj.scope]||'All layouts')+'</label></div>'+
 field('dFolder','Object tree group · use / for subgroups',obj.folder||'')+
 (obj.tool==='note'?field('dLabel','Text',obj.note):'')+
 '<p>Drawings sync across matching symbols. Your choice also sets the scope for new drawings.</p>'+button('Apply','objectApply','primary'));
}
function editObject(){
 const p=active,obj=p.selected,items=state.drawings[p.cfg.key],i=items.indexOf(obj),width=+val('dWidth');
 if(i<0||state.lock)return;
 if(width<1||width>8||!Number.isFinite(width))return toast('Choose a width from 1 to 8.');
 remember(p.cfg.key);
 state.newScope=['pane','layout','everywhere'][$('#dSync').selectedIndex];
 const next=assignScope(p,{...obj,width,folder:folderPath(val('dFolder')),col:val('dColor'),pattern:val('dPattern')},state.newScope);
 if($('#dLabel'))next.note=val('dLabel');
 items[i]=next;changedDrawings(p.cfg.key);selectObject(p,next);closeBox();
}
function linkDates(p){
 if(!state.sync?.range||panes.length<2||!p.geom||p!==active)return;
 const g=p.geom,stamp=r=>r?.time??r?.[0],first=stamp(g.rows[g.start]),last=stamp(g.rows[g.end-1]);
 if(first==null||last==null)return;
 const end=p.cfg.sec<0?last+.000001:closeTime(last,p.cfg.sec);
 for(const q of panes){
  if(q===p||!q.geom||q.replay)continue;
  const rows=q.geom.rows;
  let i=rows.findIndex(r=>stamp(r)>=first),j=rows.findLastIndex(r=>stamp(r)<end);
  if(i<0||j<i)continue;
  q.offset=rows.length-j-1;q.cfg.count=j-i+1;q.space=0;queue(q);
 }
}
function afterRange(p){
 if(!state.sync?.range)return;
 cancelAnimationFrame(p.linkFrame);p.linkFrame=requestAnimationFrame(()=>linkDates(p));
}
async function priceRules(add=[],remove=[]){
 const r=await fetch('/rules',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({add,remove}),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('Alert service unavailable');
 return r.json();
}
let checkingRules=false;
async function reconcileAlerts(){
 if(checkingRules)return;
 const tracked=state.alerts.filter(a=>a.localId&&!a.done);
 const deleted=state.removedRules||[];
 if(!tracked.length&&!deleted.length)return;
 checkingRules=true;
 try{
  const rules=await priceRules(tracked.map(a=>[a.localId,a.key,a.op,a.value]),deleted);
  state.removedRules=(state.removedRules||[]).filter(id=>!deleted.includes(id));
  let changed=deleted.length>0;
  for(const a of tracked){
   const match=rules[a.localId];
   if(!match)continue;
   if(!match[0])continue;
   a.done=match[0];a.fired=a.key;a.trigger=match[1];changed=true;
   const msg=labelFor(a.key)+' · '+a.op+' '+fmt(a.value)+' at '+fmt(a.trigger);
   toast(msg);if(window.Notification?.permission==='granted')try{new Notification('Aldo price alert',{body:msg})}catch{}
  }
  if(changed){save();if(active)updateHeader();if(['alerts','history'].includes(side))sidePanel(side,false)}
 }catch{if(!window.ruleWarning){toast('Local price alert recorder unavailable. Retrying…');window.ruleWarning=true}}
 finally{checkingRules=false}
}
function tickRefresh(p){
 if(p.ticking||p.replay)return;
 p.ticking=requestAnimationFrame(()=>{
  p.ticking=0;if(p.cfg.sec<60&&!p.replay&&p.cv.isConnected)seedSeconds(p);
 });
}
function initPro(){
 Object.assign(actions,{style:styleMenu,optionChain,rateCurve,
  stdScale:()=>axisMode('Regular'),percentScale:()=>axisMode('Percent'),indexScale:()=>axisMode('Indexed'),
  invertScale:()=>{active.cfg.inverted=!active.cfg.inverted;save();queue(active)},resetScale:()=>{active.zoom=1;active.shift=0;queue(active)},
  typedApply:()=>{const sec=parsePeriod(val('intervalInput'));if(sec)configure({sec});else toast('Choose a valid interval.')},
  objectStyle:styleObject,objectApply:editObject,
  chartMenu:()=>actions.style(),scripts:()=>openLab(),archiveWorkspace:workspaceDialog
 });
 document.addEventListener('keydown',e=>{
  if(modal.open||e.target.matches('input,textarea,select,[contenteditable]')||e.ctrlKey||e.metaKey||e.altKey||!active)return;
  if(/^\d$/.test(e.key)){e.preventDefault();typedPeriod(e.key);return}
  const g=active.geom;
  if(!g)return;
  if(active.replay&&e.key.startsWith('Arrow'))return;
  if(['ArrowLeft','ArrowRight','Home','End','+','=','-'].includes(e.key)){
   e.preventDefault();const p=active;
   if(e.key==='Home'){p.space=0;p.offset=Math.max(0,g.rows.length-g.count)}
   else if(e.key==='End'){p.offset=0;p.space=0}
   else if(e.key.startsWith('Arrow'))p.offset+=(e.key==='ArrowLeft'?1:-1)*(e.shiftKey?10:1);
   else p.cfg.count=clamp(Math.round(g.count*(e.key==='-'?1.3:.78)),isFlow(p)?1:10,isFlow(p)?300:Math.max(10,g.rows.length));
   queue(p);afterRange(p);save();
  }
 });
 setInterval(reconcileAlerts,2500);reconcileAlerts();
}
function workspaceDialog(){
 show('Transfer chart layout','<p>Save the open charts, studies, drawings and watchlist in a portable JSON file. Importing adds a named layout and a watchlist. Your current layout remains available.</p>'+
 button('Download layout','getBackup','primary')+'<label>Open a saved Aldo layout<input id="restoreFile" type="file" accept=".json"></label><p id="restoreMsg"></p>');
 $('[data-act=getBackup]').onclick=()=>{
  const charts=panes.map(p=>({settings:p.cfg,drawings:drawingList(p)}));
  if(charts.some(c=>c.settings.key[0]==='F'))return toast('Replace temporary CSV charts with market symbols before transfer.');
  const payload={format:'Aldo/1',charts,watch:list().keys.filter(k=>k[0]!=='F'),columns:state.columns,sync:state.sync};
  download('aldo-layout.json',new Blob([JSON.stringify(payload)],{type:'application/json'}));
 };
 $('#restoreFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
   if(file.size>3000000)throw Error();
   const data=JSON.parse(await file.text()),validKey=k=>typeof k==='string'&&/^[DBOHY]:[A-Z0-9^=.&_-]{1,48}$/.test(k);
   if(data.format!=='Aldo/1'||!Array.isArray(data.charts)||!data.charts.length||data.charts.length>8)throw Error();
   const imported={},configs=[],color=x=>/^#[0-9a-f]{6}$/i.test(x)?x:'#2962ff';
   for(const {settings:q,drawings} of data.charts){
    if(!validKey(q.key)||!Number.isInteger(q.sec)||!(q.sec>0&&q.sec<=365*86400||[-1,-10,-100,-1000].includes(q.sec)||monthsOf(q.sec)>=1&&monthsOf(q.sec)<=12&&Number.isInteger(monthsOf(q.sec))))throw Error();
    const cfg=newCfg(q.key);cfg.sec=q.sec;cfg.chartId=crypto.randomUUID();
    if(chartTypes.includes(q.style))cfg.style=q.style;
    if(q.key[0]==='Y'&&(q.sec<60||q.style===FLOW))throw Error();
    cfg.size=Number.isFinite(q.size)&&q.size>0?q.size:1;cfg.log=!!q.log;
    cfg.scale=['Percent','Indexed'].includes(q.scale)?q.scale:'Regular';
    cfg.inverted=!!q.inverted;cfg.wicks=q.wicks!==false;cfg.priceLine=q.priceLine!==false;
    if(q.rising)cfg.rising=color(q.rising);if(q.falling)cfg.falling=color(q.falling);
    if(Number.isFinite(q.count))cfg.count=clamp(Math.round(q.count),1,50000);
    if(q.compare&&validKey(q.compare)&&cfg.sec>=60&&cfg.style!==FLOW){cfg.compare=q.compare;cfg.spread=!!q.spread}
    if(q.flow){
     const src=q.flow;
     cfg.flow={view:flowModes.includes(src.view)?src.view:flowModes[0],cells:src.cells==='Profile'?'Profile':'Cluster',source:'Trades',step:(+src.step>=1e-10?Math.min(+src.step,1e10):0),area:clamp(+src.area||70,1,100),stack:clamp(+src.stack||3,2,50),ratio:clamp(+src.ratio||300,100,100000),summary:src.summary!==false,pocLines:src.pocLines!==false,vaLines:src.vaLines!==false,auctions:src.auctions!==false,prior:src.prior!==false,minimum:clamp(+src.minimum||0,0,1e15),buyColor:color(src.buyColor||green),sellColor:color(src.sellColor||red)};
    }
    cfg.studies=q.studies.slice(0,75).map(s=>{
     if(typeof s.id!=='string'||!Object.hasOwn(catalog,s.id)&&s.id!=='Formula')throw Error();
     const saved={id:s.id,n:clamp(Math.round(+s.n||20),2,500),color:color(s.color),off:!!s.off,uid:String(s.uid),source:String(s.source||'')};
     if(s.id==='Formula'){saved.code=String(s.code).slice(0,4000);saved.title=String(s.title).slice(0,60);compileStudy(saved.code,[])}
     return saved;
    });
    for(const o of drawings){
     if(![...Object.keys(toolkit),'ray','long','short','stamp'].includes(o.tool))continue;
     function point(pt){if(!Array.isArray(pt)||!Number.isFinite(pt[0])||!Number.isFinite(pt[1]))throw Error();return pt.slice(0,2)}
     const item={tool:o.tool,a:point(o.a),b:point(o.b),note:String(o.note||'').slice(0,500),col:color(o.col),scope:'pane',owner:cfg.chartId,width:clamp(+o.width||2,1,8)};
     item.folder=folderPath(o.folder);item.hidden=!!o.hidden;
     if(['Solid','Dashed','Dotted'].includes(o.pattern))item.pattern=o.pattern;
     if(o.tool==='brush')item.path=o.path.map(point);
     (imported[q.key]??=[]).push(item);
    }
    configs.push(cfg);
   }
   const watch=data.watch.filter(validKey).slice(0,300),name=file.name.slice(0,55);
   const next=structuredClone(state);
   for(const [k,items] of Object.entries(imported))(next.drawings[k]??=[]).push(...items);
   const sync=Object.fromEntries(['range','symbol','interval','crosshair'].map(key=>[key,!!data.sync?.[key]]));
   next.layouts.push({name,panes:configs,id:crypto.randomUUID(),sync,columns:[1,2,3,4].includes(data.columns)?data.columns:0});if(watch.length)next.lists.push({name,keys:watch});
   localStorage.setItem('aldo1',JSON.stringify(next));state=next;layouts();
  }catch{if($('#restoreMsg'))$('#restoreMsg').textContent='Could not import. Check the file format, instruments and available browser storage.'}
 };
}
const chartTypes=['Bars','Candles','Hollow','Volume candles','Line','Line with markers','Step line','Area','HLC area','Baseline','Columns','High-low','Volume footprint','Heikin Ashi','Range','Renko','Line break','Kagi','Point & figure','Session volume profile','Time price opportunity'];
function styleMenu(){
 const cfg=active.cfg;
 show('Chart type','<div class="typeList">'+chartTypes.map((s,i)=>'<button class="choice '+(cfg.style===s?'active':'')+'" data-style="'+s+'">'+icon(['trend','candle','candle','candle','trend','trend','grid','indicator','indicator','horizontal','indicator','measure','tape','candle','box','layers','layers'][i]||'candle')+' '+s+'</button>').join('')+'</div>'+
 field('size','Range, brick, Kagi reversal or P&F box size',cfg.size||+(Math.abs(active.rows.at(-1)?.[4]||100)*.002).toPrecision(2),'number')+
 '<p>Kagi and three-box Point & figure use source closes. Line break uses three lines. Profiles group bars by UTC day, or month on daily charts. Backtests use original candles.</p>');
}
function drawExtra(p,ctx,rows,x,y,line,rect,trace,text,start,end,bw,base,step){
 const type=p.cfg.style,price=rows.map(r=>r[4]);
 if(type==='Kagi'){
  let strong=rows[0][6]>0,shoulder=Infinity,waist=-Infinity;
  for(let i=0;i<end;i++){
   const [,open,,,close,,sign]=rows[i],point=sign>0?shoulder:waist,flip=strong!==(sign>0)&&(close-point)*sign>0;
   const leg=(a,b)=>line(x(i),y(a),x(i),y(b),strong?green:red,strong?3:1.5);
   if(i>=start){
    if(i)line(x(i-1),y(open),x(i),y(open),strong?green:red,strong?3:1.5);
    leg(open,flip?point:close);
   }
   if(flip){strong=!strong;if(i>=start)leg(point,close)}
   if(sign>0)shoulder=close;else waist=close;
  }
 }
 if(type==='Point & figure'){
  for(let i=start;i<end;i++){
   const [,o,,,c,,dir]=rows[i],unit=p.cfg.size;
   const height=Math.abs(y(o)-y(o+unit*dir)),r=Math.min(step*.36,height*.4);
   if(!(r>=1.6)){line(x(i),y(o)-dir,x(i),y(c)+dir,dir>0?green:red,Math.max(1,bw*.55));continue}
   for(let n=0;n<=Math.round(Math.abs(c-o)/unit);n++){
    const xx=x(i),yy=y(o+unit*dir*n);
    if(dir===1){line(xx-r,yy-r,xx+r,yy+r,green,1.5);line(xx-r,yy+r,xx+r,yy-r,green,1.5)}
    else{ctx.beginPath();ctx.arc(xx,yy,r,0,2*Math.PI);ctx.lineWidth=1.5;ctx.strokeStyle=red;ctx.stroke()}
   }
  }
 }
 if(type==='Session volume profile'||type==='Time price opportunity'){
  const tpo=type==='Time price opportunity';
  const session=stamp=>p.cfg.sec>=86400?new Date(stamp*1000).toISOString().slice(0,7):Math.floor(stamp/86400);
  let first=start;
  while(first>0&&session(rows[first-1][0])===session(rows[first][0]))first--;
  while(first<end){
   const key=session(rows[first][0]);let last=first,hi=-Infinity,lo=Infinity;
   while(last<rows.length&&session(rows[last][0])===key){hi=Math.max(hi,rows[last][2]);lo=Math.min(lo,rows[last][3]);last++}
   const left=x(first)-step*.45,width=(last-first)*step*.92;
   const count=clamp(Math.floor(Math.abs(y(hi)-y(lo))/12),1,48),span=(hi-lo||1)/count,bin=v=>clamp(Math.floor((v-lo)/span),0,count-1);
   const bins=Array.from({length:count},()=>[0,0,'']);
   for(let i=first;i<last;i++){
    const [,o,h,l,c,v]=rows[i],a=bin(l),b=bin(h);
    for(let j=a;j<=b;j++){
     bins[j][+(c<o)]+=tpo?1:v/(b-a+1);
     if(tpo&&bins[j][2].length<80)bins[j][2]+='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'[(i-first)%52];
    }
   }
   const max=Math.max(...bins.map(([a,b])=>a+b))||1;
   bins.forEach(([a,b,letters],i)=>{
    if(!(a+b))return;
    const top=y(lo+span*i),h=y(lo+span*(i+1))-top,k=width/max;
    rect(left,top,k*a,h,green+'68');rect(left+k*a,top,k*b,h,red+'68');
    if(a+b===max)line(left,top+h/2,left+width,top+h/2,'#2962ff',1.5);
    if(tpo&&Math.abs(h)>10&&k>=8)text(letters,left+1,top+h/2,state.dark?'#eee':'#222',10);
   });
   line(left,y(lo),left,y(hi),'#858995',1);
   first=last;
  }
 }
 if(type==='Line with markers'){
  trace(price,y,'#2962ff',2);
  if(step>=5)for(let i=start;i<end;i++){
   ctx.beginPath();ctx.arc(x(i),y(price[i]),Math.min(3,step*.25),0,Math.PI*2);ctx.fillStyle='#2962ff';ctx.fill();
  }
 }
 if(type==='HLC area'){
  const h=rows.map(r=>r[2]),l=rows.map(r=>r[3]);
  for(const [v,col] of [[h,green],[l,red]]){
   ctx.beginPath();for(let i=start;i<end;i++)ctx.lineTo(x(i),y(v[i]));
   for(let i=end-1;i>=start;i--)ctx.lineTo(x(i),y(price[i]));
   ctx.closePath();ctx.fillStyle=col+'27';ctx.fill();trace(v,y,col,1);
  }
  trace(price,y,'#2962ff',1.7);
 }
 if(type==='Baseline'){
  const mid=Math.floor(base/2);
  for(const positive of [true,false]){
   ctx.save();ctx.beginPath();ctx.rect(0,positive?0:mid,p.geom.right,base/2);ctx.clip();
   const col=positive?green:red;
   trace(price,y,col,2);
   ctx.lineTo(x(end-1),mid);ctx.lineTo(x(start),mid);ctx.fillStyle=col+'21';ctx.fill();ctx.restore();
  }
  line(0,mid,p.geom.right,mid,'#858995',1,[4,4]);
 }
 if(type==='High-low'||type==='Columns'){
  for(let i=start;i<end;i++){
   const [,o,h,l,c]=rows[i],col=c>=(price[i-1]??o)?green:red,xx=x(i);
   if(type==='Columns'){rect(xx-bw/2,y(c),bw,Math.max(1,base-y(c)),col+'bf');continue}
   rect(xx-bw/2,y(h),bw,Math.max(1,y(l)-y(h)),'#2962ff32');
   line(xx,y(h),xx,y(l),'#2962ff');
   if(step>58){text(fmt(h),xx,y(h)-9,'#2962ff',11,'center');text(fmt(l),xx,y(l)+9,'#2962ff',11,'center')}
  }
 }
}

// The options chain and rates are provider snapshots. No order endpoints.
function optionExpiry(code){
 return Date.UTC(2000+Number(code.slice(-2)),Number(code.slice(2,4))-1,Number(code.slice(0,2)));
}
async function optionChain(){
 show('Options volume profile','<div id="optionsBody">Loading Delta India options…</div>',true);
 const root=$('#optionsBody'),p=active;
 let result;
 try{result=await request('/markets?src=O')}catch{root.textContent='Option snapshot unavailable. Try again later.';return}
 if(!root.isConnected)return;
 const contracts=[];
 for(const [symbol,q] of Object.entries(result)){
  const m=/^([CP])-([A-Z0-9]+)-(\d+(?:\.\d+)?)-(\d{6})$/.exec(symbol);
  if(!m)continue;
  quotes['O:'+symbol]=q;contracts.push({...q,id:'O:'+symbol,side:m[1],coin:m[2],strike:+m[3],expiry:m[4]});
 }
 if(!contracts.length){root.textContent='No contracts returned.';return}
 const coins=[...new Set(contracts.map(r=>r.coin))].sort(),symbol=labelFor(p.cfg.key).replace(/USD[T]?$/,'');
 root.innerHTML='<div class="row wrap"><label>Underlying'+select('chainCoin',coins,coins.includes(symbol)?symbol:coins.includes('BTC')?'BTC':coins[0])+'</label><label>Expiry<select id="chainExpiry"></select></label>'+
 '<label>Display'+select('chainMetric',['Contracts','Open interest USD'])+'</label>'+button('Strategy builder','buildStrategy','primary')+button('Refresh','reloadChain')+'</div><div id="chainRows"></div>';
 function expiries(){
  const dates=[...new Set(contracts.filter(x=>x.coin===val('chainCoin')).map(x=>x.expiry))].sort((a,b)=>optionExpiry(a)-optionExpiry(b));
  $('#chainExpiry').innerHTML=dates.map(v=>'<option value="'+v+'">'+new Date(optionExpiry(v)).toISOString().slice(0,10)+'</option>').join('');
  render();
 }
 function render(){
  const coin=val('chainCoin'),expiry=val('chainExpiry'),key='D:'+coin+'USD',data=contracts.filter(x=>x.coin===coin&&x.expiry===expiry),metric=$('#chainMetric').selectedIndex?'oi':'v';
  const map=new Map();
  for(const q of data){if(!map.has(q.strike))map.set(q.strike,{strike:q.strike});map.get(q.strike)[q.side]=q}
  const rows=[...map.values()].sort((a,b)=>a.strike-b.strike),size=q=>q?.[metric]||0;
  const peak=side=>Math.max(...rows.map(x=>size(x[side]))),call=peak('C'),put=peak('P'),scale=Math.max(1,call,put);
  const px=quotes[key]?.p,atm=px?rows.filter(x=>x.C?.mark>0&&x.P?.mark>0).sort((a,b)=>Math.abs(a.strike-px)-Math.abs(b.strike-px))[0]:null;
  const premium=atm?atm.C.mark+atm.P.mark:0;
  const cell=(q,left)=>q?'<td class="optionCell" data-key="'+esc(q.id)+'"><div style="width:'+100*size(q)/scale+'%;'+(left?'right:0;background:#2962ff33':'left:0;background:#f2364533')+'"></div><span>'+short(size(q))+'</span></td>':'<td>—</td>';
  $('#chainRows').innerHTML='<p>Delta India · Snapshot '+date(data[0].ts/1000)+' · '+rows.length+' strikes · Choose a colored cell to chart that contract.</p>'+
   (atm?'<div class="marketRecap">Nearest strike <b>'+fmt(atm.strike)+'</b> · Combined call and put marks <b>'+fmt(premium)+'</b> · Strike ± premium <b>'+fmt(atm.strike-premium)+' – '+fmt(atm.strike+premium)+'</b></div><p>The range is a snapshot of the straddle cost around the closest paired strike to the perpetual price. It does not assign probabilities.</p>':'')+
   '<div class="scroll"><table class="chain"><thead><tr><th>Call mark</th><th>Calls</th><th>Strike</th><th>Puts</th><th>Put mark</th></tr></thead><tbody>'+
   rows.map(row=>'<tr class="'+(row===atm?'atm':'')+'"><td>'+fmt(row.C?.mark)+'</td>'+cell(row.C,true)+'<td><b>'+fmt(row.strike)+'</b></td>'+cell(row.P,false)+'<td>'+fmt(row.P?.mark)+'</td></tr>').join('')+'</tbody></table></div>'+
   (key===p.cfg.key&&!isFlow(p)&&metric==='v'?button('Overlay volume on chart','overlayChain','primary')+' '+button('Clear overlay','clearChain'):'<p>Open '+esc(key)+' in standard chart mode to overlay contract volume.</p>');
  $('[data-act=buildStrategy]').onclick=()=>strategyBuilder(data,coin,expiry,px);
  const add=$('[data-act=overlayChain]');
  if(add){
   add.onclick=()=>{p.chain={key,expiry,at:data[0].ts,rows:rows.map(r=>[r.strike,size(r.C),size(r.P)]),scale};queue(p);closeBox()};
   $('[data-act=clearChain]').onclick=()=>{p.chain=null;queue(p);closeBox()};
  }
 }
 $('#chainCoin').onchange=expiries;$('#chainExpiry').onchange=$('#chainMetric').onchange=render;
 $('[data-act=reloadChain]').onclick=optionChain;expiries();
}
function optionOverlay(p,ctx,y,right,base){
 const data=p.chain;if(!data||data.key!==p.cfg.key)return;
 const w=Math.min(180,right*.28);
 ctx.save();
 for(const [price,call,put] of data.rows){
  const pos=y(price);if(pos<23||pos>base-10)continue;
  ctx.fillStyle='#2962ffa1';ctx.fillRect(right,pos-5,-w*call/data.scale,5);
  ctx.fillStyle='#f23645a1';ctx.fillRect(right,pos+1,-w*put/data.scale,5);
 }
 ctx.textAlign='right';ctx.fillStyle=state.dark?'#b4c9ff':'#245bd8';ctx.font='11px Segoe UI';
 ctx.fillText('Option volume · '+data.expiry+' · '+date(data.at/1000,'time'),right-5,base-10,right-5);ctx.restore();
}
async function rateCurve(){
 show('U.S. yield curve','<div id="ratesBody">Loading reference data…</div>',true);
 const el=$('#ratesBody');
 const series=await Promise.all(['IRX','FVX','TNX','TYX'].map(async(s,i)=>{
  try{const k='Y:^'+s,res=await request('/bars'+params(k,1440));
   return {key:k,label:['13 weeks','5 years','10 years','30 years'][i],rows:res.rows};
  }catch{return null}
 }));
 if(!el.isConnected)return;
 const data=series.filter(Boolean);
 if(data.length<2){el.textContent='Insufficient rate history from the reference feed.';return}
 const end=Math.min(...data.map(d=>d.rows.at(-1)[0]));
 el.innerHTML='<div class="row wrap">'+field('yieldDate','Compare with',new Date((end-30*86400)*1000).toISOString().slice(0,10),'date')+
 '<span class="muted">Yahoo Finance · daily reference closes</span></div><div id="rateChart"></div>';
 function render(){
  const t=Date.parse(val('yieldDate'))/1000+86399,values=data.map(x=>({...x,a:x.rows.findLast(r=>r[0]<=end),b:x.rows.findLast(r=>r[0]<=t)}));
  const nums=values.flatMap(v=>[v.a?.[4],v.b?.[4]]).filter(Number.isFinite),lo=Math.min(...nums)-.06,hi=Math.max(...nums)+.06;
  const x=i=>66+i*535/(data.length-1),y=r=>190-(r-lo)*162/(hi-lo);
  let svg='<svg viewBox="0 0 660 235" role="img" aria-label="US yield curve by maturity" class="rateSvg">';
  for(let i=0;i<5;i++){const v=lo+(hi-lo)*i/4;svg+='<path stroke="var(--line)" d="M55 '+y(v)+' H646"/><text x="5" y="'+(y(v)+4)+'">'+v.toFixed(2)+'%</text>'}
  for(const [field,col] of [['b','#9296a5'],['a','#2962ff']]){
   const points=values.flatMap((v,i)=>v[field]?[[x(i),y(v[field][4])]]:[]);
   svg+='<polyline stroke="'+col+'" stroke-width="2.4" points="'+points.join(' ')+'" fill="none"/>'+points.map(pt=>'<circle cx="'+pt[0]+'" cy="'+pt[1]+'" r="4" fill="'+col+'"/>').join('');
  }
  svg+=values.map((v,i)=>'<text text-anchor="middle" x="'+x(i)+'" y="218">'+v.label+'</text>').join('')+'</svg>';
  $('#rateChart').innerHTML=svg+'<table><thead><tr><th>Maturity</th><th style="color:#2962ff">Latest common date</th><th>Comparison</th><th>Change · bp</th></tr></thead><tbody>'+
   values.map(v=>'<tr data-key="'+v.key+'"><td>'+v.label+' · '+labelFor(v.key)+'</td>'+[v.a,v.b].map(r=>'<td>'+(r?r[4].toFixed(3)+'% · '+new Date(r[0]*1000).toISOString().slice(0,10):'—')+'</td>').join('')+'<td>'+(v.a&&v.b?signed((v.a[4]-v.b[4])*100):'—')+'</td></tr>').join('')+'</tbody></table><p>Selected maturities are equally spaced. Each column uses the latest available close at or before its cutoff. The short bill and longer yield indices can use different conventions.</p>';
 }
 $('#yieldDate').onchange=render;render();
}
async function references(group){
 const host=$('#results'),src=group;
 const keys=globals[group].split(' ').map(s=>'Y:'+s);
 host.textContent='Loading daily reference closes…';
 for(let index=0;index<keys.length;index+=3){
  if(!host.isConnected||!modal.open||val('screenSource')!==src)return;
  await Promise.all(keys.slice(index,index+3).map(async k=>{
   try{
    const r=await request('/bars'+params(k,1440)),last=r.rows.at(-1),prev=r.rows.at(-2);
    quotes[k]={p:last[4],o:prev?.[4]??last[1],h:last[2],l:last[3],ts:last[0]*1000,name:r.name||labelFor(k),v:last[5]};
   }catch{}
  }));
  if(host.isConnected&&val('screenSource')===src)$('#filter').oninput();
 }
}

function axisMode(mode){
 active.cfg.scale=mode;active.cfg.log=false;save();queue(active);updateHeader();
}
function saveNamedLayout(){
 const name=val('layoutName');if(!name)return;
 const id=crypto.randomUUID(),copy=structuredClone(state.panes);
 const links=structuredClone(state.sync||{});
 for(const [i,p] of panes.entries()){
  const uid=crypto.randomUUID();copy[i].chartId=uid;
  const local=drawingList(p).filter(d=>d.scope==='pane');
  if(local.length)state.drawings[p.cfg.key].push(...local.map(d=>({...d,owner:uid})));
 }
 for(const items of Object.values(state.drawings)){
  const linked=items.filter(o=>o.scope==='layout'&&o.owner===state.workspaceId);
  items.push(...linked.map(o=>({...o,owner:id})));
 }
 state.layouts.push({name,panes:copy,id,columns:state.columns,sync:links});
 save();closeBox();toast('Layout saved');
}
function chartPreferences(){
 const cfg=active.cfg;
 const pick=(key,label,v)=>'<label>'+label+select(key,['Visible','Hidden'],v===false?'Hidden':'Visible')+'</label>';
 show('Chart settings','<div class="grid2"><label>Theme'+select('themeSet',['Light','Dark'],state.dark?'Dark':'Light')+'</label>'+
 '<label>Time zone'+select('timezone',['Asia/Kolkata','UTC'],state.zone)+'</label>'+
 pick('grid','Chart grid',state.grid)+pick('crossMode','Crosshair',state.crosshair)+
 field('color','Drawing color',state.color,'color')+pick('lastClock','Bar countdown',!state.noClock)+'</div>'+
 (isFlow(active)?'<p>Use Footprint settings for volume rows, colors, profile and imbalances.</p>'+button('Footprint settings','footSettings'):
 '<h3>Active chart</h3><div class="grid2"><label>Price scale'+select('modeScale',['Regular','Percent','Indexed','Logarithmic'],cfg.log?'Logarithmic':cfg.scale||'Regular')+'</label>'+
 '<label>Direction'+select('directionScale',['Normal','Inverted'],cfg.inverted?'Inverted':'Normal')+'</label>'+
 field('upTint','Up candles',cfg.rising||green,'color')+field('dnTint','Down candles',cfg.falling||red,'color')+pick('showLine','Last price line',cfg.priceLine)+pick('showWicks','Candle wicks',cfg.wicks)+'</div>')+
 '<div class="row wrap">'+button('Apply','preferences','primary')+button('Cancel','close')+'</div>');
}
function applyPreferences(){
 const cfg=active.cfg;
 if($('#modeScale')){
  cfg.scale=val('modeScale');cfg.log=cfg.scale==='Logarithmic';if(cfg.log)cfg.scale='Regular';
  cfg.inverted=val('directionScale')==='Inverted';cfg.rising=val('upTint');cfg.falling=val('dnTint');
  cfg.wicks=val('showWicks')==='Visible';cfg.priceLine=val('showLine')==='Visible';
 }
 state.dark=val('themeSet')==='Dark';document.documentElement.classList.toggle('dark',state.dark);
 state.color=val('color');state.zone=val('timezone');state.grid=val('grid')==='Visible';state.crosshair=val('crossMode')==='Visible';state.noClock=val('lastClock')==='Hidden';
 save();panes.forEach(queue);updateHeader();closeBox();
}

// Replay transactions belong to one historical session. Rewinding hides
// later fills until playback reaches them again.
function positionAt(fills,until=Infinity){
 let units=0,avg=0,realized=0;
 for(const t of fills){
  if(t.t>until)continue;
  const add=t.side==='Buy'?t.qty:-t.qty;
  if(!units||units*add>0)avg=(avg*Math.abs(units)+t.price*t.qty)/(Math.abs(units)+t.qty);
  else{
   realized+=(t.price-avg)*Math.sign(units)*Math.min(Math.abs(units),t.qty);
   if(t.qty>Math.abs(units))avg=t.price;
  }
  units+=add;
  if(Math.abs(units)<1e-12){units=0;avg=0}
 }
 return {units,avg,realized};
}
function replayKey(p){return p.cfg.key+'@'+p.cfg.sec}
function replaySession(p){
 return (state.practice??={})[replayKey(p)]??={fills:[]};
}
function replayAt(p,time){
 if(!p.rows.length||p.past)return;
 const i=p.rows.findLastIndex(r=>r[0]<=time);
 if(i<1)return toast('Load earlier history to replay from that point.');
 if(!p.replay)replay();
 if(p.replay){pause();p.offset=0;p.space=0;stepReplay(i+1)}
}
function replayTrade(direction='Buy'){
 const p=active;if(!p.replay)return;
 pause();
 if(p.cfg.spread)return toast('Choose a single instrument for replay practice.');
 const session=replaySession(p),row=p.rows[p.replay-1],stamp=row[0],price=row[4];
 const fills=session.fills.filter(t=>t.t<=stamp),pos=positionAt(fills),openPL=pos.units*(price-pos.avg);
 show('Replay trading','<h3>'+esc(labelFor(p.cfg.key))+' · '+date(stamp)+' · '+fmt(price)+'</h3>'+
  '<p>Practice only. Orders fill at the displayed source candle’s close. Quantities use one unit per price point. Fees, spread, slippage, leverage and contract multipliers are excluded.</p>'+
  '<div class="row wrap">'+['Position','Average','Open P&L','Closed P&L'].map((s,i)=>'<div class="box">'+s+'<b>'+fmt([pos.units,pos.avg,openPL,pos.realized][i])+'</b></div>').join('')+'</div>'+
  '<div class="row">'+select('practiceDirection',['Buy','Sell'],direction)+field('practiceSize','Units',1,'number')+'</div>'+
  '<div class="row wrap">'+button('Simulate fill','practiceFill','primary')+(pos.units?button('Close position','practiceFlat'):'')+button('Export CSV','practiceCsv')+'</div>'+
  (fills.length<session.fills.length?'<p>Later trades are hidden. Adding a fill here starts a new branch. Export your earlier session first to keep it.</p>':'')+
  '<div class="scroll">'+fills.slice().reverse().map(t=>'<p>'+date(t.t)+' · '+t.side+' '+t.qty+' @ '+fmt(t.price)+'</p>').join('')+'</div>',true);
 function add(side,qty){
  if(!Number.isFinite(qty)||qty<=0||price<=0)return toast('Use a positive quantity and price.');
  if(fills.length<session.fills.length&&!confirm('Replace later replay fills with this new branch?'))return;
  session.fills=[...fills,{t:stamp,price,qty,side}];save();queue(p);replayTrade(side);
 }
 $('[data-act=practiceFill]').onclick=()=>add(val('practiceDirection'),+val('practiceSize'));
 if(pos.units)$('[data-act=practiceFlat]').onclick=()=>add(pos.units>0?'Sell':'Buy',Math.abs(pos.units));
 $('[data-act=practiceCsv]').onclick=()=>download('aldo-replay.csv','epoch,side,units,price\n'+session.fills.map(t=>[t.t,t.side,t.qty,t.price].join(',')).join('\n'));
}
function paintReplayOrders(p){
 if(!p.replay||!p.geom)return;
 const g=p.geom,ctx=p.cv.getContext('2d'),last=p.rows[p.replay-1]?.[0];
 const fills=replaySession(p).fills.filter(t=>t.t<=last);
 if(!fills.length)return;
 ctx.save();ctx.beginPath();ctx.rect(0,g.top||0,g.right,g.base-(g.top||0));ctx.clip();
 ctx.font='bold 13px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const fill of fills){
  const x=g.tx(fill.t),y=g.y(fill.price),buy=fill.side==='Buy';
  ctx.fillStyle=buy?'#2962ff':'#e2495b';ctx.fillText(buy?'▲':'▼',x,y+(buy?12:-12));
 }
 const pos=positionAt(fills);
 if(pos.units){
  ctx.strokeStyle='#2962ff';ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(0,g.y(pos.avg));ctx.lineTo(g.right,g.y(pos.avg));ctx.stroke();
 }
 ctx.restore();
}
function resumePoint(){
 const p=active,s=replaySession(p);
 if(!s.cursor)return toast('No saved point for this market and interval.');
 if(s.cursor<p.rows[0][0]||s.cursor>p.rows.at(-1)[0])return toast('That point is outside the loaded history.');
 replayAt(p,s.cursor);
}
function rememberPoint(){
 const p=active;if(!p.replay)return;
 replaySession(p).cursor=p.rows[p.replay-1][0];save();toast('Saved replay position for '+labelFor(p.cfg.key));
}
function updateChartHandles(p){
 const el=p.cv.parentElement,g=p.geom;
 if(!el)return;
 const live=el.querySelector('.latestBar');
 if(live)live.hidden=!g||!(p.offset>0||p.space>.01);
 const plus=el.querySelector('.scalePlus'),mouse=p.mouse;
 if(!plus)return;
 plus.hidden=!g||!mouse||p.dragging||tool!=='cursor'||mouse.y<(g.top||0)+10||mouse.y>g.base-10||mouse.x>g.right+5;
 if(!plus.hidden){
  plus.style.left=(g.right-20)+'px';plus.style.top=(mouse.y-9)+'px';
  plus.dataset.price=g.price(mouse.y);
 }
}
function attachChartHandles(p,el){
 el.insertAdjacentHTML('beforeend','<button class="latestBar" hidden title="Scroll to latest bar" aria-label="Scroll to latest bar">»</button><button class="scalePlus" hidden title="Price actions" aria-label="Price actions">+</button>');
 const live=el.querySelector('.latestBar'),plus=el.querySelector('.scalePlus');
 live.onclick=()=>{focusPane(p);p.space=0;p.offset=0;p.shift=0;queue(p);afterRange(p)};
 plus.onpointerleave=()=>{p.mouse=null;queue(p)};
 plus.onclick=()=>{
  focusPane(p);lastPointer=+plus.dataset.price;
  pop([['pricedAlert','Add alert at '+fmt(lastPointer)],['atLevel','Draw horizontal line'],['copyPrice','Copy price '+fmt(lastPointer)]],plus);
 };
}
