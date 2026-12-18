'use strict';
// The exchange socket and local collector may both see a trade. Use the same
// identity in both places so retries, reloads and redundant feeds are harmless.
const occurrence=new Map(),pendingPrints=[];
let writeBusy=false,writeError=false,recordState={},marketWatch=null;
function tradeID(k,ms,px,v,buy,id){
 if(id!=null)return String(id);
 const key=[k,Math.round(ms*1000),px,v,buy].join('|');
 const n=(occurrence.get(key)||0)+1;occurrence.set(key,n);
 if(occurrence.size>30000)occurrence.delete(occurrence.keys().next().value);
 return String(n);
}
function identity(t){return [Math.round(t[0]*1000),t[4],t[1],t[2],t[3]].join('|')}
function stitch(saved,live){
 const seen=new Set(saved.map(identity));
 return saved.concat(live.filter(t=>!seen.has(identity(t)))).sort((a,b)=>a[0]-b[0]);
}
async function sendLocal(path,obj){
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj),signal:AbortSignal.timeout(16000)});
 if(!r.ok)throw Error('Recording failed');recordState=await r.json();
}
function watchTrades(all){
 marketWatch={keys:all.filter(k=>'DBOH'.includes(k[0])),depth:panes.map(p=>p.cfg.key).filter(k=>'DBOH'.includes(k[0]))};
 sendLocal('/watch',marketWatch).catch(()=>{recordState={}});
}
async function flushTape(){
 if(writeBusy||!pendingPrints.length)return;
 writeBusy=true;
 const batch=pendingPrints.slice(0,1500);
 try{await sendLocal('/record',batch);pendingPrints.splice(0,batch.length);writeError=false}
 catch{if(!writeError)toast('Local save failed. Keeping trades in memory and retrying.');writeError=true}
 finally{writeBusy=false}
 if(!writeError&&pendingPrints.length>500)setTimeout(flushTape,0);
}
setInterval(flushTape,450);
setInterval(()=>{if(marketWatch)sendLocal('/watch',marketWatch).catch(()=>{recordState={}})},30000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushTape()});
window.addEventListener('pagehide',()=>{
 if(pendingPrints.length)navigator.sendBeacon('/record',new Blob([JSON.stringify(pendingPrints.slice(0,450))],{type:'application/json'}));
});
function storageLabel(k){
 if(writeError)return 'Save failed · retrying';
 const st=recordState[k];
 return st==='Connected'?'Recording':st||'Connecting';
}
function coverageTable(p){
 const all=getFlowBars(p),g=p.geom;
 const bars=g&&all===g.rows?all.slice(g.start,g.end):all.slice(-6);
 if(!bars.length)return '';
 const label=b=>b.priceOnly?'OHLC only':b.estimate?b.estimate+'m estimate':b.edge||b.partial?'Partial':p.past?.mode==='binance'?'Aggregated':b.recovered?'Restored':'Trades';
 const volume=v=>v==null?'—':flowVolume(v);
 return '<details open><summary>Visible candle coverage</summary><div style="overflow:auto;max-height:162px"><table><thead><tr><th>Time</th><th>Levels</th><th>Feed vol</th><th>Source</th></tr></thead><tbody>'+
  bars.slice().reverse().map(b=>'<tr><td>'+date(b.time,'day')+' '+date(b.time,'time')+'</td><td>'+volume(b.total)+'</td><td>'+volume(b.exchangeVolume)+'</td><td>'+label(b)+'</td></tr>').join('')+
  '</tbody></table></div><p>Levels sum the displayed cells. Feed vol comes from the chart candle. A mismatch can indicate a gap, a partial window or an updating candle. Seconds and ticks have no independent volume total here.</p></details>';
}
function historyDialog(){
 const p=active,k=p.cfg.key;
 if(!'DBHO'.includes(k[0]))return toast('Select an exchange symbol for footprint history.');
 const old=p.past,when=old?.mode==='recovered'?old.through-60000:Date.now(),local=new Date(when-new Date(when).getTimezoneOffset()*60000);
 show('Footprint history','<p><b>'+esc(labelFor(k))+' · '+venue(k)+'</b> &nbsp; '+storageLabel(k)+'</p>'+
 '<p id="savedSpan">Checking recordings…</p>'+(isFlow(p)?coverageTable(p):'')+
 '<div class="row wrap">'+button('Latest saved','pastLatest','primary')+(old?(old.mode==='recovered'?'':button('Older','pastOlder'))+button('Return to live','pastExit'):'')+'</div>'+
 '<hr>'+field('pastWhen','Show trades through this minute · PC local time',local.toISOString().slice(0,16),'datetime-local')+
 '<div class="row wrap">'+button('Saved trades','pastPick')+(k[0]==='B'?button('Binance aggregates','pastBinance'):'')+button('1m estimate','pastEstimate')+'</div>'+
 ('DO'.includes(k[0])?'<div id="recoverSummary"></div><div class="row wrap">'+button('Recover data','repairHistory')+button('Review recovery','reviewHistory')+'</div><p>Checks the previous 24 hours of minute prices and the latest public trades. Restored trades use second timestamps. Only executions can fill missing seconds or ticks. Review combines saved trades and available price history.</p>':'')+
 '<p>Aldo joins up to six consecutive saved pages to reduce split candles. Use Older to page back. The recorder saves trades while the server runs. Disconnections can leave gaps. Depth is sampled about every five seconds on active charts.</p>'+
 '<p>Minute estimates use the volume and direction of each minute at its closing price. They open on a 5m or longer chart.'+(k[0]==='B'?' Binance aggregates group exchange fills at a price and are loaded separately.':'')+'</p>'+
 '<p id="pastNotice"></p>');
 if('DO'.includes(k[0]))recoveryData(k).then(()=>{
  const target=$('#recoverSummary'),data=dataFor(k).recovery;
  if(!target||p!==active||k!==p.cfg.key||!data)return;
  target.textContent=data.recovered.toLocaleString()+' restored executions · '+data.rows.length.toLocaleString()+' archived minute candles loaded';
 });
 request('/recorded'+params(k,1)+'&end=1').then(res=>{
  const el=$('#savedSpan');if(!el||p!==active)return;
  el.textContent=res.first?'Saved from '+date(res.first/1000)+' to '+date(res.last/1000)+' · '+state.zone:'Waiting for saved trades.';
 }).catch(()=>{if($('#savedSpan'))$('#savedSpan').textContent='Local recorder unavailable.'});
}
async function openPast(mode){
 const p=active,k=p.cfg.key,prior=p.past;
 let end=Date.now()+1000;
 if(mode==='older'&&prior){mode=prior.mode;end=Math.floor(prior.rows[0][0])}
 else if(mode!=='latest'){end=new Date(val('pastWhen')).getTime()+60000}
 if(!Number.isFinite(end)||end<=0)return toast('Choose a valid date.');
 if(mode==='latest')mode='saved';
 const el=modal.open?$('#pastNotice'):null;if(el)el.textContent='Loading history…';
 try{
  const reviewing=mode==='recovered';
  const path=mode==='saved'||reviewing?'/recorded':mode==='binance'?'/backfill':'/bars';
  const token=p.pastToken=Symbol();
  const r=await request(path+params(k,1)+'&end='+(mode==='minutes'?Math.floor(end/1000)-1:end));
  if((mode==='saved'||reviewing)&&r.rows.length){
   for(let n=1;n<6;n++){
    if(p!==active||k!==p.cfg.key||p.pastToken!==token||el&&(!modal.open||!el.isConnected))return;
    const cursor=Math.floor(r.rows[0][0]);
    if(cursor<=Math.floor(r.first)||reviewing&&cursor<=end-86400000)break;
    if(el)el.textContent='Reading '+r.rows.length.toLocaleString()+' executions…';
    const next=await request('/recorded'+params(k,1)+'&end='+cursor);
    if(!next.rows.length||Math.floor(next.rows[0][0])>=cursor)break;
    r.rows=next.rows.concat(r.rows);r.books=(r.books||[]).concat(next.books||[]);
   }
  }
  if(reviewing){
   const from=end-86400000,archive=await request('/recovered'+params(k,1)+'&end='+Math.floor(end/1000));
   r.candles=archive.rows.filter(b=>b[0]>=from/1000);
   r.rows=r.rows.filter(row=>row[0]>=from);
  }
  if(p.pastToken!==token)return;
  if(p!==active||k!==p.cfg.key||el&&(!modal.open||!el.isConnected))return;
  const rows=mode==='minutes'?estimateMinutes(r.rows):r.rows.filter(validPrint);
  if(!rows.length&&(!reviewing||!r.candles.length))throw Error();
  if(active.replay)endReplay();
  if(!isFlow(p)){switchFlow(p,false);if(!isFlow(p))return}
  if(mode==='minutes'&&p.cfg.sec<=60)configure({sec:300});
  defaults(p).source='Trades';
  p.past={rows,candles:mode==='minutes'?r.rows:r.candles,through:end,books:r.books||[],mode,label:reviewing?'Recovery':mode==='minutes'?'1m estimate':mode==='binance'?'Binance aggregates':'Saved trades'};
  p.flowCache=null;resetView(p);closeBox();sidePanel('tape',false);updateFlowControls();
 }catch{const msg='No data for this window. Try a different date or source.';if(el)el.textContent=msg;else toast(msg)}
}
function exitPast(){
 const p=active;p.pastToken=null;p.past=null;p.flowCache=null;resetView(p);closeBox();prepareFlow(p);updateFlowControls();
 if(side==='tape')sidePanel('tape',false);
}
function historyTape(p){
 const h=p.past,g=p.geom,bars=getFlowBars(p);
 if(!bars.length)return '<p>No executions at this interval. Try an earlier end date or a longer interval for candle history.</p>';
 const bar=g&&p.mouse&&p.mouse.x<g.right?(bars[g.closest(p.mouse.x)]||bars.at(-1)):bars[(g?.end||bars.length)-1]||bars.at(-1);
 if(bar.priceOnly||bar.estimate)return '<h3>'+date(bar.time)+'</h3><p>'+(bar.priceOnly?'Price candle only. No recorded executions.':'Estimated levels from lower-interval candles. No executions in this bucket.')+'</p>';
 const t=Math.min(p.cfg.sec<0?bar.prints.at(-1)[0]+1:closeTime(bar.time,p.cfg.sec)*1000,h.rows.at(-1)[0]+1),book=h.books.find(b=>b[0]<t&&b[0]>=t-15000);
 let out='<div class="flowHead"><span>'+h.label+'</span><span>'+date(bar.time,'time')+'</span></div><small>'+date(bar.time)+' · '+intervalLabel(p.cfg.sec)+' · '+bar.prints.length+' rows</small>'+
 '<div class="row between"><span class="down">Sell '+flowVolume(bar.sell)+'</span><b class="'+tone(bar.delta)+'">Δ '+flowVolume(bar.delta,true)+'</b><span class="up">Buy '+flowVolume(bar.buy)+'</span></div>';
 const line=(a,b,c,cls)=>'<div class="bookrow"><span>'+a+'</span><span class="'+cls+'">'+b+'</span><span>'+c+'</span></div>';
 if(book){
  out+='<div class="flowHead">Saved depth · '+date(book[0]/1000,'time')+'</div>';
  for(const [side,rows] of [['Ask',book[2].slice().reverse()],['Bid',book[1]]])out+=rows.map(([px,v])=>line(side,fmt(px),flowVolume(v),side==='Bid'?'up':'down')).join('');
 }else out+='<p>No depth snapshot near this bar’s close.</p>';
 out+='<div class="flowHead">'+(h.mode==='minutes'?'Estimated minute volumes':'Time &amp; sales · last 100')+'</div>';
 return out+bar.prints.slice(-100).reverse().map(([ms,px,v,b])=>line(date(ms/1000,'time'),fmt(px),flowVolume(v),b?'up':'down')).join('');
}
function initJournal(){
 Object.assign(actions,{repairHistory:recoverAtDate,reviewHistory:()=>openPast('recovered'),flowHistory:historyDialog,pastLatest:()=>openPast('latest'),pastPick:()=>openPast('saved'),pastBinance:()=>openPast('binance'),pastEstimate:()=>openPast('minutes'),pastOlder:()=>openPast('older'),pastExit:exitPast});
}

function closeIndicator(p,s){
 focusPane(p);
 const list=p.cfg.studies;
 if(!list.includes(s))return;
 const dependent=s.uid?list.filter(x=>x.source===s.uid):[];
 const remove=()=>{
  for(const study of dependent)study.source='';
  list.splice(list.indexOf(s),1);
  p.seriesSignature=null;queue(p);save();
  if(side==='tree')sidePanel('tree',false);
 };
 if(!dependent.length)return remove();
 show('Remove '+catalog[s.id]+'?', '<p>'+dependent.map(x=>esc(catalog[x.id])).join(', ')+' will switch to Close as the source.</p><button id="detach" class="primary">Remove and use Close</button>');
 $('#detach').onclick=()=>{remove();closeBox()};
}
function toggleStudyVisibility(p,s){
 if(!s)return;
 if(!s.off&&s.uid&&p.cfg.studies.some(x=>x.source===s.uid))return toast('Change dependent sources first.');
 s.off=!s.off;save();queue(p);if(side==='tree')sidePanel(side,false);
}
function studyButtons(p,controls){
 const panel=p.cv.parentElement.querySelector('.studyControls');
 while(panel.childElementCount>controls.length)panel.lastChild.remove();
 controls.forEach(({x,y,s},i)=>{
  let el=panel.children[i];
  if(!el){
   el=document.createElement('div');el.className='legendTools';
   el.innerHTML='<button title="Hide indicator">'+icon('eye')+'</button><button title="Indicator settings">'+icon('settings')+'</button><button>×</button>';
   panel.append(el);
  }
  const [eye,settings,remove]=el.children,name=s.id==='Formula'?s.title:catalog[s.id]+' '+s.n;
  remove.title='Remove '+name;remove.setAttribute('aria-label',remove.title);
  eye.setAttribute('aria-label','Hide '+name);settings.setAttribute('aria-label','Settings for '+name);
  const left=Math.min(x,Math.max(0,(p.geom?.right||p.cv.clientWidth)-70));
  el.style.left=left+'px';el.style.top=(y-10)+'px';
  el.classList.toggle('near',!!p.mouse&&Math.abs(p.mouse.y-y)<11&&p.mouse.x<left+70);
  eye.onclick=e=>{e.stopPropagation();focusPane(p);toggleStudyVisibility(p,s)};
  settings.onclick=e=>{e.stopPropagation();focusPane(p);editStudy(p.cfg.studies.indexOf(s))};
  remove.onclick=e=>{e.stopPropagation();closeIndicator(p,s)};
 });
}
function chartGrid(){
 const grid=$('#charts'),n=panes.length;
 const cols=innerWidth<700?1:state.columns?Math.min(n,state.columns):n===1?1:n<=4?2:n<=6?3:4,rows=Math.ceil(n/cols);
 const sizes=state.gridSizes??={},key=n+'x'+cols;
 const tracks=sizes[key]??=[Array(cols).fill(1),Array(rows).fill(1)];
 grid.querySelectorAll('.divider,.moveChart').forEach(e=>e.remove());
 function resize(){
  for(const dir of [0,1]){
   const weights=tracks[dir],dimension=dir?'gridTemplateRows':'gridTemplateColumns';
   grid.style[dimension]=weights.map(x=>'minmax('+(dir&&innerWidth<700?240:0)+'px,'+x+'fr)').join(' ');
   let acc=0;
   grid.querySelectorAll('.divider.d'+dir).forEach((node,i)=>{
    acc+=weights[i];node.style[dir?'top':'left']=(acc/weights.length*100)+'%';
   });
  }
 }
 for(const dir of [0,1]){
  const w=tracks[dir];
  if(dir&&innerWidth<700)continue;
  for(let i=0;i<w.length-1;i++){
   const node=document.createElement('div');node.className='divider d'+dir;grid.append(node);
   node.title='Drag to resize · double-click to equalize';
   node.onpointerdown=e=>{
    node.setPointerCapture(e.pointerId);
    const start=dir?e.clientY:e.clientX,orig=w[i],sum=w[i]+w[i+1],size=dir?grid.clientHeight:grid.clientWidth;
    const min=Math.min(sum*.34,(dir?150:185)*w.length/size);
    node.onpointermove=ev=>{
     w[i]=clamp(orig+((dir?ev.clientY:ev.clientX)-start)*w.length/size,min,sum-min);
     w[i+1]=sum-w[i];resize();
    };
    node.onlostpointercapture=()=>{node.onpointermove=null;save()};
   };
   node.ondblclick=()=>{w.fill(1);resize();save()};
  }
 }
 resize();
 if(n>1)panes.forEach((p,i)=>{
  const el=document.createElement('button');el.className='moveChart';el.textContent='⠿';el.title='Drag to swap chart positions';
  p.cv.parentElement.append(el);
  el.onpointerdown=e=>{
   el.setPointerCapture(e.pointerId);
   const target=ev=>document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.pane');
   el.onpointermove=ev=>panes.forEach(q=>q.cv.parentElement.classList.toggle('dropTarget',q.cv.parentElement===target(ev)&&q!==p));
   el.onpointerup=ev=>{
    panes.forEach(q=>q.cv.parentElement.classList.remove('dropTarget'));
    const j=panes.findIndex(q=>q.cv.parentElement===target(ev));
    if(j<0||i===j)return;
    [panes[i],panes[j]]=[panes[j],panes[i]];
    state.panes=panes.map(q=>q.cfg);
    for(const q of panes)grid.append(q.cv.parentElement);
    focusPane(p);chartGrid();save();
   };
   el.onlostpointercapture=()=>{el.onpointermove=null;panes.forEach(q=>q.cv.parentElement.classList.remove('dropTarget'))};
  };
 });
}

// Selection uses the same time and price transforms as the painted objects.
const undoLists={};
let cutBuffer=null;
function findDrawing(p,pos){
 const g=p.geom;
 if(!g||!g.tx||pos.y<(g.top||0)||state.hidden||pos.x>g.right||pos.y>g.base)return;
 const {x,y}=pos;
 const near=(a,b,c,d)=>{
  const dx=c-a,dy=d-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);
  return Math.hypot(x-a-t*dx,y-b-t*dy)<=7;
 };
 return drawingList(p).findLast(o=>{
  if(o.hidden)return false;
  const {a,b,tool}=o,u=g.tx(a[0]),v=g.y(a[1]),q=g.tx(b[0]),r=g.y(b[1]);
  const inside=(i,j)=>x>=Math.min(u,q)-6&&x<=Math.max(u,q)+6&&y>=Math.min(i,j)-6&&y<=Math.max(i,j)+6;
  if(['frvp','regression','avwap'].includes(tool))return Math.abs(x-u)<=7||tool!=='avwap'&&Math.abs(x-q)<=7;
  if(tool==='hray')return x>=u-6&&Math.abs(y-v)<=7;
  if(tool==='extended'&&q!==u)return near(0,v-u*(r-v)/(q-u),g.right,v+(g.right-u)*(r-v)/(q-u));
  if(tool==='horizontal')return Math.abs(y-v)<=7;
  if(tool==='vertical')return Math.abs(x-u)<=7;
  if(tool==='note'||tool==='stamp')return Math.abs(y-v)<=15&&x>=u-6&&x<=u+Math.max(30,String(o.note).length*9);
  if(tool==='box'||tool==='measure')return inside(v,r);
  if(tool==='long'||tool==='short')return inside(r,g.y(2*a[1]-b[1]));
  if(tool==='fib')return [0,.236,.382,.5,.618,.786,1].some(t=>{const z=g.y(b[1]+t*(a[1]-b[1]));return near(u,z,q,z)});
  if(tool==='brush')return o.path.some(([t,z],i)=>{const prev=o.path[Math.max(0,i-1)];return near(g.tx(prev[0]),g.y(prev[1]),g.tx(t),g.y(z))});
  if(tool==='ray'&&q!==u){const end=q>u?g.right:0;return near(u,v,end,v+(end-u)*(r-v)/(q-u))}
  return near(u,v,q,r);
 });
}
function selectObject(p,obj){
 p.selected=obj||null;
 const el=p.cv.parentElement.querySelector('.drawingEdit');
 el.hidden=!obj||state.hidden;
 if(obj){
  el.querySelector('span').textContent=toolkit[obj.tool]||obj.tool;
  el.querySelectorAll('button').forEach(b=>b.disabled=!!state.lock);
 }
 queue(p);
}
function remember(k){
 const h=undoLists[k]??=[];h.push((state.drawings[k]||[]).slice());if(h.length>80)h.shift();
 redo[k]=[];
}
function changedDrawings(k){
 for(const p of panes)if(p.cfg.key===k)selectObject(p,null);
 save();if(side==='tree')sidePanel('tree',false);
}
function undoDrawing(forward){
 if(state.lock)return toast('Unlock drawings first.');
 const k=active.cfg.key,src=forward?redo:undoLists,dst=forward?undoLists:redo;
 if(!src[k]?.length){
  if(!forward&&state.drawings[k]?.length){
   (dst[k]??=[]).push(state.drawings[k].slice());state.drawings[k].pop();changedDrawings(k);
  }
  return;
 }
 (dst[k]??=[]).push((state.drawings[k]||[]).slice());
 state.drawings[k]=src[k].pop();changedDrawings(k);
}
function removeObject(cut=false,obj=active.selected){
 const k=active.cfg.key,items=state.drawings[k]||[],i=items.indexOf(obj);
 if(state.lock)return toast('Unlock drawings first.');
 if(i<0)return;
 if(cut)cutBuffer=structuredClone(obj);
 remember(k);items.splice(i,1);changedDrawings(k);
 toast(cut?'Cut drawing · Ctrl+V to paste':'Drawing removed · Ctrl+Z to undo');
}
function pasteObject(){
 if(!cutBuffer)return;
 if(state.lock||state.hidden)return toast('Show and unlock drawings first.');
 const obj=structuredClone(cutBuffer);
 saveDrawing(active,obj);selectObject(active,obj);
}
function drawingMenu(){
 if(state.lock)return toast('Unlock drawings first.');
 if(active.selected)return removeObject();
 const count=drawingList(active).length,n=active.cfg.studies.length;
 show('Remove objects','<p>'+esc(labelFor(active.cfg.key))+' · Click one drawing on the chart to remove just that object.</p>'+
 button('Remove drawings ('+count+')','clear','choice')+button('Remove indicators ('+n+')','clearOnlyStudies','choice')+
 button('Remove drawings and indicators','clearAllObjects','choice'));
}
function initDrawingEdit(){
 Object.assign(actions,{
  deleteObject:()=>removeObject(),cutObject:()=>removeObject(true),pasteObject,
  undo:()=>undoDrawing(false),redo:()=>undoDrawing(true),trash:drawingMenu,
  clear:()=>{const k=active.cfg.key;if(state.lock)return;remember(k);const visible=new Set(drawingList(active));state.drawings[k]=(state.drawings[k]||[]).filter(x=>!visible.has(x));changedDrawings(k);closeBox()},
  clearOnlyStudies:()=>{setStudies([]);closeBox()},clearAllObjects:()=>{if(!state.lock){actions.clear();setStudies([])}}
 });
 document.addEventListener('keydown',e=>{
  if(!active||modal.open||e.target.matches('input,select,textarea,[contenteditable]'))return;
  if(e.key==='Escape')selectObject(active,null);
  const mod=e.ctrlKey||e.metaKey;
  if(e.altKey&&e.key==='Enter'){e.preventDefault();maximizePane(active);return}
  if(state.hidden)return;
  if(mod&&e.key.toLowerCase()==='v'&&cutBuffer){e.preventDefault();pasteObject();return}
  if(!active.selected||state.lock)return;
  const cut=mod&&e.key.toLowerCase()==='x';
  if(cut||['Delete','Backspace'].includes(e.key)){e.preventDefault();removeObject(cut)}
 });
}
function maximizePane(p){
 if(panes.length<2)return;
 const grid=$('#charts'),single=!grid.classList.contains('solo');
 grid.classList.toggle('solo',single);
 for(const q of panes){
  q.cv.parentElement.classList.toggle('maximized',single&&q===p);
  q.cv.parentElement.querySelector('.maximizePane').title=single?'Restore layout · Alt+Enter':'Maximize chart · Alt+Enter';
  queue(q);
 }
 focusPane(p);
}

// A drawing's folder path controls its position in the local object tree.
function folderPath(value){
 return String(value||'').split('/').map(s=>s.trim().slice(0,42)).filter(Boolean).slice(0,6).join('/');
}
function drawingTree(p){
 const list=drawingList(p),root={items:[],children:new Map()};
 list.forEach((o,i)=>{
  let node=root;
  for(const name of (o.folder||'').split('/').filter(Boolean)){
   if(!node.children.has(name))node.children.set(name,{items:[],children:new Map()});
   node=node.children.get(name);
  }
  node.items.push(i);
 });
 function render(node,path){
  const folders=Array.from(node.children,([name,child])=>{
   const group=path?path+'/'+name:name;
   const members=list.filter(o=>o.folder===group||o.folder?.startsWith(group+'/'));
   const hidden=members.every(o=>o.hidden);
   return '<details open class="treeFolder"><summary>'+esc(name)+' · '+members.length+
    '<button data-folder="'+esc(group)+'">'+(hidden?'Show':'Hide')+'</button></summary>'+render(child,group)+'</details>';
  }).join('');
  return folders+node.items.map(i=>{
   const o=list[i];
   return '<div class="row treeLeaf"><button data-object="'+i+'" title="Edit drawing and group">'+esc(o.note||toolkit[o.tool]||o.tool)+' · '+fmt(o.a[1])+'</button>'+
    '<button data-toggle-object="'+i+'" title="Toggle visibility">'+(o.hidden?'Show':'Hide')+'</button>'+
    '<button data-dropdraw="'+i+'" title="Remove drawing">×</button></div>';
  }).join('');
 }
 return render(root,'')||'<p>No drawings yet.</p>';
}
function toggleObjectGroup(d){
 const p=active,key=p.cfg.key,list=drawingList(p);
 if(state.lock)return toast('Unlock drawings first.');
 const members=new Set(d.folder?list.filter(o=>o.folder===d.folder||o.folder?.startsWith(d.folder+'/')):[list[+d.toggleObject]]);
 const hide=Array.from(members).some(o=>!o.hidden);
 remember(key);state.drawings[key]=state.drawings[key].map(o=>members.has(o)?{...o,hidden:hide}:o);changedDrawings(key);
}
function inspectBar(p){
 if(p!==active||side!=='tree')return;
 const host=$('#inspector'),g=p.geom;
 if(!host)return;
 if(!g?.rows?.length){host.textContent='Waiting for bars…';return}
 const i=p.mouse&&p.mouse.x<g.right?g.closest(p.mouse.x):g.end-1,r=g.rows[i];
 if(!r)return;
 let fields,stamp;
 if(isFlow(p)){
  stamp=r.time;
  fields=[['Open',r.o],['High',r.h],['Low',r.l],['Close',r.c],['Feed volume',r.exchangeVolume],['Level volume',r.total],['Buy',r.buy],['Sell',r.sell],['Delta',r.delta],['CVD',r.cvd]];
 }else{
  stamp=r[0];fields=['Open','High','Low','Close','Volume'].map((n,j)=>[n,r[j+1]]);
  p.cfg.studies.filter(s=>!s.off).forEach((s,j)=>{
   if(s.id==='VOL')return;
   p.series?.[j]?.forEach((line,n)=>fields.push([(s.title||s.id)+(n?' '+(n+1):''),line[i]]));
  });
 }
 const source=!isFlow(p)?'':r.priceOnly?' · OHLC only':r.estimate?' · Estimated':r.partial||r.edge?' · Partial':' · Trades';
 const html='<small>'+date(stamp,'day')+' '+date(stamp,'time')+source+'</small>'+fields.map(([name,v])=>'<div class="row between"><span class="muted">'+esc(name)+'</span>'+ (Number.isFinite(v)?fmt(v):'—')+'</div>').join('');
 if(host.dataset.last!==html){host.innerHTML=html;host.dataset.last=html}
}
