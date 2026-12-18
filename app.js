'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const icons={
 chart:'M3 3v18h18M7 14l4-5 4 3 6-8',screen:'M3 5h18M3 12h18M3 19h18M7 3v4m10 3v4M9 17v4',flask:'M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
 bell:'M5 10a7 7 0 1 1 14 0c0 6 2 6 2 8H3c0-2 2-2 2-8M10 21q2 2 4 0',
 settings:'M10 2h4l1 3 2 1 3-.5 2 4-2 2v2l2 2-2 4-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-4 2-2v-2l-2-2 2-4 3 .5 2-1z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 plusCircle:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M8 12h8m-4-4v8',down:'M6 9l6 6 6-6',
 candle:'M7 2v4m0 11v5M4 6h6v11H4zM17 2v7m0 10v3m-3-13h6v10h-6z',
 indicator:'M3 20V4M3 20h18M6 15l4-6 4 3 6-9M10 19v-4m5 4v-3m5 3V9',
 alarm:'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0M5 3 2 6M19 3l3 3M9 13h6m-3-3v6M5 21l1-2m13 2-1-2',
 replay:'M12 5 3 12l9 7zM21 5l-9 7 9 7z',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 camera:'M3 6h4l2-3h6l2 3h4q1 0 1 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 1-2M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',panel:'M3 4h18v16H3zM15 4v16',
 plus:'M5 12h14M12 5v14',dots:'M5 12h.2m6.8 0h.2m6.8 0h.2',close:'M6 6l12 12M6 18 18 6',
 cursor:'M12 2v7m0 6v7M2 12h7m6 0h7M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 trend:'M6 18 18 6M6.5 19A2 2 0 1 1 2.5 19 2 2 0 1 1 6.5 19M21.5 5A2 2 0 1 1 17.5 5 2 2 0 1 1 21.5 5',
 horizontal:'M2 12h8m4 0h8M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',vertical:'M12 2v8m0 4v8M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 ray:'M5 17 21 4m-6 0h6v6M6 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 fib:'M3 4h18M3 9h18M3 13h18M3 16h18M3 20h18M6 20 18 4',
 brush:'M9 15c4-6 11-15 13-13s-6 11-11 15M9 15q-5-2-5 3l-2 3q11 1 9-4z',
 box:'M4 7v10M7 4h10M7 20h10M20 7v10M3 3h4v4H3zM17 3h4v4h-4zM3 17h4v4H3zM17 17h4v4h-4z',
 note:'M5 7V4h14v3M12 4v16M8 20h8',measure:'M2 16 16 2l6 6L8 22zM6 12l3 3m0-6 2 2m1-5 3 3',
 undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',eye:'M2 12Q12-4 22 12 12 28 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 tape:'M3 4v16h18M7 7h7M7 11h14M7 15h10',play:'M6 4v16l14-8z',pause:'M8 5v14m8-14v14',next:'M5 5v14l11-7zM19 5v14',back:'M19 5v14L8 12zM5 5v14'
};
Object.assign(icons,{
 menu:'M4 6h16M4 12h16M4 18h16',square:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
 indicator:'M3 8l5-4 6 3 7-6M3 21v-7h5v7m1 0V11h5v10m1 0V9h5v12M2 21h19',
 quick:'M10 3a8 8 0 1 0 8 12l5 7M14 1 8 11h5l-2 7 7-11h-5z',
 settings:'M7 3h10l6 9-6 9H7l-6-9zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',bulb:'M9 17c0-3-4-4-4-9a7 7 0 1 1 14 0c0 5-4 6-4 9zM9 20h6m-5 2h4M9 9h6m-3-3v6',
 calendar:'M3 9V4h18v16H11M7 2v4m10-4v4M3 9h18M1 16h12m-4-4 4 4-4 4',
 list:'M4 2h16q2 0 2 2v16q0 2-2 2H4q-2 0-2-2V4q0-2 2-2M6 7h12M6 12h12M6 17h12',
 clock:'M12 5a8.5 8.5 0 1 1-8 5M12 8v6H7M2 7l5-5m10 0 5 5',
 layers:'M2 9l10-6 10 6-10 6zM2 14l10 6 10-6',
 star:'M12 1C10 9 10 10 1 12c9 2 9 3 11 11 2-8 2-9 11-11-9-2-9-3-11-11z',
 gauge:'M21 9a10 10 0 1 1-4-5M12 12l9-9M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 test:'M10 21a10 10 0 1 1 11-8M6 14l3-5 3 2 5-6m-5 15 5-6 5 6z',
 signal:'M3 3q18 0 18 18M3 9q12 0 12 12M3 15q6 0 6 6M3 21h.2',
 chat:'M2 4h14v12H6l-4 4zM19 8h3v14l-4-3h-8',apps:'M5 5h.1M12 5h.1M19 5h.1M5 12h.1M12 12h.1M19 12h.1M5 19h.1M12 19h.1M19 19h.1',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3h.2',
 cursor:'M12 1v8m0 6v8M1 12h8m6 0h8',
 pattern:'M3 19l3-15 12 13 3-13-18 15M8 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 position:'M5 5h17M2 13h14M6 20h16M3 3h3v4H3zM16 11h3v4h-3zM3 18h3v4H3zM10 8v3m0 4v3',
 smile:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 9h.1m7.9 0h.1M7 14q5 7 10 0',zoom:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6M6 10h8M10 6v8',
 magnet:'M4 21V10a8 8 0 1 1 16 0v11h-5V10a3 3 0 1 0-6 0v11zM4 16h5m6 0h5',
 stay:'M2 18 16 4l4 4L6 22H2zM12 8l4 4M16 17h6v6h-6zM18 17v-3h3v3',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
 edit:'M4 5h8M4 5v15h15v-7M9 15l1-4 9-9 3 3-9 9z',up:'M6 15l6-6 6 6'
});
function icon(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(n==='dots'||n==='apps'?3.6:1.4)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>'}
$$('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=(v,n)=>Number(v).toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n});
const fmt=v=>v==null||!Number.isFinite(+v)?'—':num(v,Math.abs(v)>=10||!+v?2:Math.abs(v)>=.1?4:Math.min(10,3-Math.floor(Math.log10(Math.abs(v)))));
const short=v=>v==null?'—':Math.abs(v)>=1e9?num(v/1e9,2)+'B':Math.abs(v)>=1e6?num(v/1e6,2)+'M':Math.abs(v)>=1e3?num(v/1e3,2)+'K':num(v,2);
const signed=v=>(v>0?'+':'')+num(v,2),tone=v=>v>=0?'up':'down';
const symbols='BTC ETH SOL XRP BNB DOGE ADA AVAX LINK SUI LTC DOT'.split(' ').map(s=>'D:'+s+'USD');
const globals={
 India:'^NSEI ^NSEBANK ^BSESN RELIANCE.NS TCS.NS INFY.NS HDFCBANK.NS SBIN.NS ICICIBANK.NS ITC.NS LT.NS BHARTIARTL.NS NIFTYBEES.NS RELIANCE.BO',
 Stocks:'AAPL TSLA NVDA MSFT AMZN GOOGL META NFLX AMD JPM BABA 7203.T 0700.HK SAP.DE SHEL.L',
 Indices:'^GSPC ^DJI ^IXIC ^NDX ^VIX ^FTSE ^N225 ^HSI ^GDAXI ^AXJO',
 ETFs:'SPY QQQ IWM VOO GLD TLT VTI DIA EEM SLV',
 Forex:'EURUSD=X USDINR=X GBPUSD=X JPY=X AUDUSD=X CAD=X CHF=X NZDUSD=X',
 Futures:'GC=F SI=F CL=F NG=F ES=F NQ=F YM=F HG=F ZC=F ZW=F',
 Bonds:'^IRX ^FVX ^TNX ^TYX ZB=F ZN=F'
};
const names={'^NSEI':'Nifty 50','^NSEBANK':'Bank Nifty','^BSESN':'Sensex','^GSPC':'S&P 500','^DJI':'Dow Jones','^IXIC':'Nasdaq Composite','GC=F':'Gold','CL=F':'Crude Oil','SI=F':'Silver','^TNX':'US 10-year yield'};
const quotes=Object.create(null),ticks={},files={},hist={},sockets={},lastTick={};
const studyPreset=()=>[{id:'EMA',n:20,color:'#f3b453',uid:'gold'},{id:'EMA',n:50,color:'#948afa',uid:'blue'},{id:'VOL',n:20,color:green,uid:'vol'},{id:'RSI',n:14,color:purple,uid:'rsi'}];
const newCfg=key=>({key,sec:3600,style:'Candles',studies:studyPreset().filter(s=>s.id==='VOL')});
let state=JSON.parse(localStorage.getItem('aldo1')||'null')||{panes:[newCfg(symbols[0])],lists:[{name:'Watchlist',keys:symbols.slice(0,9)}],list:0,layouts:[],drawings:{},alerts:[],color:'#64b5fc',grid:true,zone:'Asia/Kolkata'};
let panes=[],active,tool='cursor',sortKey='',reverse=false,replayTimer,toastTimer,lastFrame=0;
function save(){try{localStorage.setItem('aldo1',JSON.stringify(state))}catch{toast('Browser storage is full. Export your drawings or remove old layouts.')}}
function toast(t){let box=$('#toast');if($('dialog').open)$('#modal').append(box);else document.body.append(box);box.textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.textContent='',4000)}
function date(t,f='full'){
 const a=new Date((t+(state.zone==='UTC'?0:19800))*1000),h=a.toISOString().slice(11,19),day=a.getUTCDate()+' '+'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[a.getUTCMonth()];
 if(f==='month')return day.split(' ')[1]+' '+String(a.getUTCFullYear()).slice(2);
 return f==='hour'?h.slice(0,5):f==='day'?day:f==='time'?h:day+' '+a.getUTCFullYear()+' '+h.slice(0,5);
}
function intervalLabel(s){if(s<0)return -s+'T';if(monthsOf(s))return monthsOf(s)+'M';return s%604800===0?s/604800+'W':s%86400===0?s/86400+'D':s%3600===0?s/3600+'h':s%60===0?s/60+'m':s+'s'}
const labelFor=k=>k.slice(2),venue=k=>({D:'Delta India',O:'Delta Options',H:'xyz Perp',B:'Binance',Y:'Yahoo Finance',F:'Local CSV'}[k[0]]);
const list=()=>state.lists[state.list],freshAge=k=>(Date.now()-(lastTick[k]||0))/1000;
const isFresh=k=>freshAge(k)>=-2&&freshAge(k)<15&&sockets[k[0]==='O'?'D':k[0]]?.readyState===1;
const statusFor=k=>k[0]==='F'?'CSV':k[0]==='Y'?'May be delayed':isFresh(k)?'Live · '+Math.max(0,freshAge(k)).toFixed(1)+'s':lastTick[k]?'Stale':'Snapshot';
const pct=q=>q?.o?100*(q.p/q.o-1):0;
const btn=(act,title,i)=>'<button data-act="'+act+'" title="'+title+'" aria-label="'+title+'">'+icon(i||act)+'</button>';
const toolkit={cursor:'Crosshair / Pan',trend:'Trend line',ray:'Ray',horizontal:'Horizontal level',vertical:'Vertical line',fib:'Fibonacci retracement',box:'Rectangle',brush:'Brush',note:'Text',measure:'Measure',frvp:'Fixed range volume profile',avwap:'Anchored VWAP',regression:'Regression channel',hray:'Horizontal ray',extended:'Extended line'};

const books={},redo={},collapsed=new Set();
let side='',armedStamp='',lastPointer;
document.documentElement.classList.toggle('dark',!!state.dark);
function paintTools(){
 const items=['cursor','trend','fib','pattern','position','brush','note','smile','-','measure','zoom','-','magnet','stay','lock','eye','-','trash'];
 const titles={...toolkit,pattern:'Patterns and fractals',position:'Volume profile, anchored VWAP and positions',smile:'Icons',zoom:'Drag to zoom · right-click to undo',magnet:'Magnet mode',stay:'Stay in drawing mode',lock:'Lock drawings',eye:'Hide drawings',trash:'Remove objects'};
 $('#tools').innerHTML=items.map(k=>k==='-'?'<i></i>':btn(k,titles[k])).join('');
 for(let k of ['trend','brush','position','pattern','smile'])$('#tools [data-act='+k+']').classList.add('grouped');
}
function pick(t){
 if(active?.draft){active.draft=null;queue(active)}
 if(active?.selected)selectObject(active,null);
 tool=t;
 $$('#tools button').forEach(b=>{
 const k=b.dataset.act;
 b.classList.toggle('active',!!(k===tool||k==='eye'&&state.hidden||k==='magnet'&&state.magnet||k==='lock'&&state.lock||k==='stay'&&state.stay||k==='zoom'&&t==='zoomBox'||k==='trend'&&['horizontal','vertical','ray','regression','hray','extended'].includes(t)||k==='brush'&&t==='box'||k==='position'&&['long','short','avwap','frvp'].includes(t)||k==='smile'&&t==='stamp'));
 });
}
paintTools();
$('#tools [data-act=zoom]').oncontextmenu=e=>{e.preventDefault();undoZoom()};
function quoteBox(p){
 const el=p.cv.parentElement.querySelector('.quoteRow');if(!el)return;
 const book=books[p.cfg.key],show=!isFlow(p)&&book&&Date.now()-book.t<15000&&p.rows.length&&!p.replay&&!p.archived&&!p.cfg.spread&&p.cv.clientWidth>415&&p.cv.clientHeight>340;
 el.hidden=!show;
 if(show){
  const str='<button class="bid" title="Simulated sell at the displayed bid">'+fmt(book.bid)+'<span>SELL</span></button>'+num(book.ask-book.bid,book.ask<10?5:2)+'<button class="ask" title="Simulated buy at the displayed ask">'+fmt(book.ask)+'<span>BUY</span></button>';
  if(el.dataset.last!==str){el.innerHTML=str;el.dataset.last=str}
 }
}
function receiveBook(k,bid,ask,t){
 if(!(bid>0&&ask>=bid)||Date.now()-t>15000)return;
 books[k]={bid,ask,t};
 for(const p of panes)if(p.cfg.key===k)quoteBox(p);
}
function signedPrice(v){return (v>0?'+':'')+fmt(v)}
function refreshList(){
 $('#watch').innerHTML=esc(list().name)+icon('down');
 let keys=[...list().keys],sortValue=k=>sortKey==='Price'?quotes[k]?.p||0:sortKey==='Diff'?(quotes[k]?.p-quotes[k]?.o)||0:pct(quotes[k]);
 if(sortKey)keys.sort((a,b)=>(reverse?-1:1)*(sortKey==='Symbol'?a.localeCompare(b):sortValue(b)-sortValue(a)));
 const sections={};
 for(const k of keys){
  let name=({D:'Crypto',H:'Global perps',O:'Options',B:'Spot',F:'Local files'})[k[0]]||Object.keys(globals).find(g=>globals[g].split(' ').includes(labelFor(k)))||'Other';
  (sections[name]??=[]).push(k);
 }
 $('#list').innerHTML=Object.entries(sections).map(([title,items])=>'<button class="group" data-fold="'+title+'">'+icon(collapsed.has(title)?'up':'down')+title+'</button>'+(collapsed.has(title)?'':items.map(k=>{
   const q=quotes[k],v=pct(q),color=q?tone(v):'muted',s=esc(labelFor(k));
   return '<button class="ticker '+(active.cfg.key===k?'chosen':'')+(isFresh(k)?' streaming':k[0]==='Y'||lastTick[k]?' delayed':'')+'" data-key="'+esc(k)+'" title="'+esc(s+' · '+venue(k)+' · '+statusFor(k))+'"><i data-mark="'+esc(k)+'" title="Flag symbol" style="color:'+(flagColors[state.flags?.[k]]||'')+'">⚑</i><span class="ident">'+coin(k)+'<b>'+s+'</b></span><span>'+fmt(q?.p)+'</span><span class="'+color+'">'+(q?signedPrice(q.p-q.o):'—')+'</span><span class="'+color+'">'+(q?signed(v)+'%':'—')+'</span><em data-remove="'+esc(k)+'">×</em></button>';
 }).join(''))).join('')||'<p style="padding:12px">Use + to add a symbol.</p>';
}
function details(){
 const k=active.cfg.key,q=quotes[k],v=pct(q),cc=q?.currency||(k[0]==='H'?'USDC':k[0]==='B'?'USDT':k[0]==='F'?'':'USD');
 const title='<div class="row">'+coin(k)+'<h3>'+esc(labelFor(k))+'</h3><div class="grow"></div>'+btn('technical','Technical summary','grid')+btn('ideas','Add a note','edit')+btn('detailMenu','More','dots')+'</div>';
 const name=esc(q?.name||labelFor(k))+' · '+venue(k);
 const category=(q?.basis?'Mark price · ':'')+({D:'Crypto · Perpetual futures',B:'Crypto · Spot',H:'Hyperliquid · Perpetual contract',O:'Crypto · Options',Y:'Reference market · May be delayed',F:'Imported history'})[k[0]];
 const root=$('#details'),old=root.scrollTop;
 root.innerHTML=title+'<p>'+name+'</p><span class="muted">'+category+'</span>'+
 (q?'<div class="row move"><strong>'+fmt(q.p)+'</strong><small>'+esc(cc)+'</small><span class="'+tone(v)+'">'+signedPrice(q.p-q.o)+'</span><span class="'+tone(v)+'">'+signed(v)+'%</span></div>':'')+
 '<button id="status" data-act="feed"></button><div class="muted" style="margin-top:4px;font-size:12px">'+(q?.ts?'Last update at '+date(q.ts/1000,'time')+(state.zone==='UTC'?' UTC':' GMT+5:30')+(isFresh(k)?'':' · '+date(q.ts/1000,'day')):'Waiting for a quote')+'</div>'+
 (q?'<div class="stats"><span><small>Volume</small>'+short(q.v)+'</span><span><small>'+(q.turn!=null?'Turnover':'Bar change')+'</small>'+(q.turn!=null?'$'+short(q.turn):signed(v)+'%')+'</span></div>'+
 (q.h!=null?'<div class="range" style="--val:'+clamp(100*(q.p-q.l)/(q.h-q.l||1),0,100)+'%"></div><div class="row between">'+fmt(q.l)+'<small>'+('YF'.includes(k[0])?'Bar range':'24h range')+'</small>'+fmt(q.h)+'</div>':'')+
 '<div class="stats">'+(q.oi!=null?'<span><small>Open interest</small>$'+short(q.oi)+'</span>':'')+(q.mark?'<span><small>Mark price</small>'+fmt(q.mark)+'</span>':'')+'</div>':'');
 root.scrollTop=old;status();
}
function coin(key){
 const sym=labelFor(key).replace(/USDT?$/,''),logos={
 BTC:['#f7931a','<g transform="rotate(14 12 12)"><text x="12" y="18.7" font-size="18" text-anchor="middle" font-weight="bold" fill="white">₿</text></g>'],
 ETH:['#657ce8','<path fill="#fff" d="M12 2 6 12l6 3.4 6-3.4zM6 13.4 12 22l6-8.6-6 3.5z"/><path fill="#344aa4" d="M12 2v13.4l6-3.4zM12 22v-5l6-3.5z"/>'],
 SOL:['#080a11','<path stroke="#42e9bb" stroke-width="3" d="M6 7h13"/><path stroke="#8990fc" stroke-width="3" d="M5 12h13"/><path stroke="#bc6cf4" stroke-width="3" d="M6 17h13"/>'],
 XRP:['#303844','<path stroke="white" stroke-width="2" fill="none" d="M5 6q7 9 14 0M5 18q7-9 14 0"/>'],
 BNB:['#efb524','<path stroke="#fff" stroke-width="2.4" fill="none" d="m7 9 5-5 5 5m-10 6 5 5 5-5M4 12h2m5 0h2m5 0h2"/>'],
 DOGE:['#c6a646','<text x="5" y="18" fill="white" font-size="17" font-weight="700">Ð</text>'],
 ADA:['#2868ce',Array.from({length:12},(_,i)=>'<circle fill="white" cx="'+(12+Math.cos(i*1.047)*(i<6?4:8))+'" cy="'+(12+Math.sin(i*1.047)*(i<6?4:8))+'" r="'+(i<6?1.65:1)+'"/>').join('')],
 AVAX:['#ea4a50','<path fill="white" d="M4 18 12 4l2.5 5L10 18zm9 0 4-7 4 7z"/>'],
 LINK:['#3158db','<path stroke="white" stroke-width="3" fill="none" d="m12 5 6 3.5v7L12 19l-6-3.5v-7z"/>']
 };
 if(!logos[sym])return '<span class="coin" style="background:#36465e">'+esc(sym.replace('^','')[0])+'</span>';
 return '<svg class="coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="'+logos[sym][0]+'"/>'+logos[sym][1]+'</svg>';
}
function spark(vals,col){
 if(!vals?.length)return '<span></span>';
 const lo=Math.min(...vals),diff=Math.max(...vals)-lo||1;
 const path=vals.map((v,i)=>(i?'L':'M')+(i*60/(vals.length-1||1)).toFixed(1)+' '+(24-20*(v-lo)/diff).toFixed(1)).join('');
 return '<svg class="spark" viewBox="0 0 60 28" preserveAspectRatio="none"><path d="'+path+'V28H0Z" fill="'+col+'10"/><path d="'+path+'" fill="none" stroke="'+col+'" vector-effect="non-scaling-stroke" stroke-width="1.35" stroke-linejoin="round"/></svg>';
}
function updateSymbol(key){$('#symbol').textContent=labelFor(key)}
function updateHeader(){
 const {key,sec,log}=active.cfg;
 document.body.classList.toggle('viewing-flow',isFlow(active));
 updateSymbol(key);
 writeInterval(sec);
 if(side&&side!=='ideas'&&(side!=='tape'||$('#sidePanel').dataset.market!==key))sidePanel(side,false);
 updateFlowControls();
 $('[data-act=log]').classList.toggle('active',!!log);
 $('#depth').textContent=(active.rows?.length||0).toLocaleString('en-US')+' bars ＋';
 $('#badge').textContent=state.alerts.filter(a=>!a.done).length||'';
 document.title=labelFor(key)+' · Aldo Charts';
 status();refreshList();details();
}
function status(){
 let k=active.cfg.key;
 const s=active.replay?'Bar replay':active.archived?'Offline history':active.error&&!active.rows.length?'Unavailable':active.cfg.compare&&(!isFresh(active.cfg.compare)||!isFresh(k))?'Mixed feeds':statusFor(k);
 if($('#status')){$('#status').textContent=s;$('#status').className=s.startsWith('Live')?'live':''}
 $('#clock').textContent=date(Date.now()/1000,'time')+' '+(state.zone==='UTC'?'UTC':'UTC+5:30');
}
async function request(path){
 const res=await fetch(path,{signal:AbortSignal.timeout(14000)});
 if(!res.ok)throw Error('Data unavailable');return res.json();
}
const params=(k,u)=>'?src='+k[0]+'&s='+encodeURIComponent(labelFor(k))+'&u='+u;
const baseUnit=(k,s)=>(k[0]==='Y'?[10080,1440,60,30,15,5,1]:[10080,1440,720,360,240,120,60,30,15,5,3,1]).find(n=>!(s%(n*60))&&!(n===720&&'DO'.includes(k[0])))||1;
function normalize(rows,unit,sec){if(sec<0)return rows;if(monthsOf(sec))return calendarBars(rows,monthsOf(sec));return unit*60===sec?rows:aggregate(rows,sec,sec%604800===0?-259200:0)}
function updateQuote(k,data){
 const r=data.rows.at(-1);if(!r)return;
 quotes[k]={p:r[4],o:r[1],h:r[2],l:r[3],v:r[5],ts:data.ts||r[0]*1000,currency:data.currency,name:data.name||labelFor(k)};
}
async function markets(src){
 try{
  const tick=await request('/markets?src='+src);
  for(const [s,q] of Object.entries(tick)){
   let k=src+':'+s;q.snapshot=q.ts;if((lastTick[k]>q.ts||src==='H'&&lastTick[k])&&quotes[k]){q.p=quotes[k].p;q.ts=lastTick[k];q.basis=null}
   quotes[k]=q;
  }
 }catch{}
}
async function trends(){
 const keys=[...list().keys];
 for(const k of keys){
  if(hist[k]&&hist[k].stamp>Date.now()-600000)continue;
  try{
   let data=k[0]==='F'?files[k]:await request('/bars'+params(k,k[0]==='Y'?1440:60));
   hist[k]=data.rows.slice(-36).map(b=>b[4]);hist[k].stamp=Date.now();
   if('YF'.includes(k[0])&&!quotes[k])updateQuote(k,data);
  }catch{}
 }
 refreshList();details();
}
function merge(a,b){return [...new Map([...a,...b].map(r=>[r[0],r])).values()].sort((a,b)=>a[0]-b[0])}
function calculate(p){
 const {key,sec,compare,spread}=p.cfg;
 let rows=normalize(p.raw,p.unit,sec);
 if(compare&&spread&&p.other){
  const map=new Map(p.other.map(b=>[b[0],b]));
  rows=rows.filter(b=>map.has(b[0])).map(([t,o,h,l,c,v])=>{
   let b=map.get(t),a=o-b[1],z=c-b[4];return [t,a,Math.max(a,z),Math.min(a,z),z,v];
  });
 }
 p.rows=rows;p.candleVersion=(p.candleVersion||0)+1;queue(p);
}
function queue(p){
 if(!p.pending)p.pending=requestAnimationFrame(()=>{p.pending=null;draw(p);paintReplayOrders(p);paintSyncCursor(p);updateChartHandles(p);inspectBar(p)});
}
async function load(p,refresh=false){
 const token=p.token=Symbol(),{key:k,sec,compare}=p.cfg,unit=p.unit=monthsOf(sec)?1440:baseUnit(k,sec);
 if(!refresh&&isFlow(p))prepareFlow(p);
 if(!refresh){delete p.previousRange;p.offset=0;p.raw=[];p.rows=[];p.other=null;p.error=null;p.warning=null;p.archived=false;p.geom=null;queue(p)}
 try{
  if(k[0]==='F'){
   const data=files[k];if(!data)throw Error('Reimport this CSV to restore the chart.');
   if(monthsOf(sec)?data.unit>1440||1440%data.unit!==0:data.unit*60>sec||sec%(data.unit*60))throw Error('Select an interval compatible with the CSV.');
   p.unit=data.unit;p.raw=data.rows;calculate(p);updateHeader();return;
  }
  if(sec<60){
   bootstrapTrades(k);
   if(k[0]==='Y')throw Error('Seconds and ticks require a streaming instrument.');
   p.unit=sec/60;seedSeconds(p);
   p.error='Waiting for streaming trades…';calculate(p);updateHeader();return;
  }
  if(!refresh&&k[0]==='D'&&symbols.includes(k)&&[1,5,15,60,240,1440].includes(unit)&&(unit===60||k===symbols[0])){
   try{const data=await request('/archive'+params(k,unit));
    if(p.token!==token)return;p.raw=data.rows;p.archived=true;calculate(p);updateHeader();
   }catch{}
  }
  let res=await request('/bars'+params(k,unit));
  if(p.token!==token||p.replay)return;
  if(k[0]==='Y'||!quotes[k])updateQuote(k,res);
  if(compare){
   const u=monthsOf(sec)?1440:baseUnit(compare,sec),other=await request('/bars'+params(compare,u));
   if(p.token!==token||p.replay)return;
   p.other=normalize(other.rows,u,sec);
   if(!p.other.some(b=>res.rows.some(a=>a[0]===b[0])))throw Error('No shared timestamps. Remove comparison.');
  }
  if(p.raw.length&&res.rows[0][0]>p.raw.at(-1)[0]+unit*60)p.raw=[];
  p.raw=merge(p.raw,res.rows).slice(-50000);p.archived=false;p.error=null;
  const t=ticks[k]?.findLast(t=>t[0]===lastTick[k]),r=p.raw.at(-1);
  if(t&&t[0]/1000>=r[0]&&t[0]/1000<r[0]+unit*60&&freshAge(k)<15){
   r[4]=t[1];r[2]=Math.max(r[2],t[1]);r[3]=Math.min(r[3],t[1]);
  }
  calculate(p);
  if(!p.rows.length)p.error='No matching bars. Check the interval or comparison.';
 }catch(e){
  if(p.token!==token)return;
  if(!p.raw.length||compare&&!p.other){p.rows=[];p.error=e.message==='Data unavailable'?'No history available. Check the symbol, interval or network.':e.message;queue(p)}
  else if(!refresh)p.archived=true;
 }
 if(p===active)updateHeader();
}
async function deeper(p=active){
 if(p.replay||p.cfg.sec<60||'YF'.includes(p.cfg.key[0])||p.cfg.compare||!p.raw.length)return toast('Older bars require a single exchange chart at 1m or higher.');
 if(p.fetching)return;
 p.fetching=true;
 const token=p.token;
 try{
  for(let j=0;j<12&&p.raw.length<50000;j++){
   $('#depth').textContent='Loading…';
   let a=await request('/bars'+params(p.cfg.key,p.unit)+'&end='+(p.raw[0][0]-1));
   if(token!==p.token||p.replay)return;
   let before=p.raw.length;p.raw=merge(a.rows,p.raw).slice(-50000);calculate(p);
   if(before===p.raw.length||p.rows.length>=20000)break;
  }
 }catch{toast('No more history available from this feed.')}
 finally{p.fetching=false;updateHeader()}
}
function addTrade(p,[ms,price,volume]){
 let a=p.raw.at(-1),s=p.unit*60,t=barStart(ms,s);
 if(!a||ms/1000>=a[0]+s){
  if(a&&!isFlow(p)&&p.offset>0&&barStart(ms,p.cfg.sec)>barStart(a[0]*1000,p.cfg.sec))p.offset++;
  p.raw.push([t,price,price,price,price,volume]);if(p.raw.length>50000)p.raw.shift()}
 else if(ms/1000>=a[0]){a[2]=Math.max(a[2],price);a[3]=Math.min(a[3],price);a[4]=price;a[5]+=volume}
}
function trade(k,ms,price,volume,buy,id){
 if(!Number.isFinite(price)||!price||!Number.isFinite(ms)||ms<Date.now()-60000)return;
 if(id!=null){
  const ids=printIds[k]??=new Set();if(ids.has(String(id)))return;ids.add(String(id));
  if(ids.size>50000)ids.delete(ids.values().next().value);
 }
 const tick=[ms,price,volume,buy,tradeID(k,ms,price,volume,buy,id)],a=ticks[k]??=[];
 if(!validPrint(tick))return;
 if(dataFor(k).recentSaved?.has(identity(tick)))return;
 pendingPrints.push([k,...tick]);
 const late=a.length&&a.at(-1)[0]>ms;
 if(late){
  let l=0,r=a.length;while(l<r){const m=(l+r)>>1;if(a[m][0]<=ms)l=m+1;else r=m}
  a.splice(l,0,tick);
 }else a.push(tick);
 const cap=dataFor(k).started?maxFlowTrades:50000;
 if(a.length>cap){a.splice(0,Math.min(1000,a.length));dataFor(k).seed=[]}
 dataFor(k).version++;
 for(const p of panes)if(p.cfg.key===k&&(p.cfg.sec<0||late&&p.cfg.sec<60))tickRefresh(p);
 if(ms<(lastTick[k]||0)){for(const p of panes)if(p.cfg.key===k&&isFlow(p))queue(p);for(let p of panes)if(p.cfg.sec>=60&&p.cfg.key===k&&!p.replay&&!p.archived&&p.raw?.length){let r=p.raw.at(-1);if(ms/1000>=r[0]&&ms/1000<r[0]+p.unit*60){r[2]=Math.max(r[2],price);r[3]=Math.min(r[3],price);r[5]+=volume}}return}
 lastTick[k]=ms;
 const q=quotes[k];
 if(q){q.p=price;q.ts=ms;q.basis=null;if(q.h!=null){q.h=Math.max(q.h,price);q.l=Math.min(q.l,price)}}
 for(let p of panes){
  if(p.replay||p.archived||!p.raw||p.cfg.sec<0)continue;
  if(p.cfg.key===k&&(p.raw.length||p.cfg.sec<60)){
   addTrade(p,tick);calculate(p);
  }
  if(p.cfg.compare===k&&p.other?.length){
   let r=p.other.at(-1);if(ms/1000>=r[0]&&ms/1000<closeTime(r[0],p.cfg.sec)){r[4]=price;calculate(p)}
  }
 }
 if(isFresh(k))evaluateAlerts(k,price);
 if(active.cfg.key===k&&!active.replay&&!active.archived&&!lastFrame){lastFrame=requestAnimationFrame(()=>{lastFrame=0;status();updateFlowControls();const el=$('#details strong');if(el)el.textContent=fmt(quotes[k]?.p)})}
}
let socketTimer;
function subscribe(){
 clearTimeout(socketTimer);socketTimer=setTimeout(()=>{
 const all=[...new Set([...panes.flatMap(p=>[p.cfg.key,p.cfg.compare]),...list().keys,...state.alerts.filter(a=>!a.done).flatMap(a=>a.keys||[a.key])].filter(Boolean))];
 watchTrades(all);
 for(const src of ['D','B','H']){
  let names=all.filter(k=>src==='D'?'DO'.includes(k[0]):k[0]===src).map(labelFor).sort(),id=names.join(',');
  if(sockets[src]?.id===id)continue;
  if(sockets[src]){sockets[src].onclose=null;sockets[src].close();delete sockets[src]}
  if(!names.length)continue;
  const ws=sockets[src]=new WebSocket(src==='H'?'wss://api.hyperliquid.xyz/ws':src==='D'?'wss://public-socket.india.delta.exchange':'wss://data-stream.binance.vision/ws');ws.id=id;
  ws.onopen=()=>{ws.last=Date.now();
   for(const p of panes)if((isFlow(p)||p.cfg.sec<60)&&!p.past&&!p.replay&&names.includes(labelFor(p.cfg.key))&&dataFor(p.cfg.key).started)bootstrapTrades(p.cfg.key,true);
   if(src==='H'){for(const s of names)ws.send(JSON.stringify({method:'subscribe',subscription:{type:'trades',coin:'xyz:'+s}}));return}ws.send(JSON.stringify(src==='D'?{type:'subscribe',payload:{channels:[{name:'trades',symbols:names},{name:'ob_l1',symbols:names}]}}:{method:'SUBSCRIBE',params:names.flatMap(s=>[s.toLowerCase()+'@trade',s.toLowerCase()+'@bookTicker']),id:1}))};
  ws.onmessage=e=>{
   const m=JSON.parse(e.data);ws.last=Date.now();
   if(m.channel==='trades'&&Array.isArray(m.data))for(const t of m.data.slice().sort((a,b)=>a.time-b.time))trade('H:'+t.coin.slice(4),t.time,+t.px,+t.sz,t.side==='B',t.tid);
   if(m.type==='ob_l1')receiveBook((/^[CP]-/.test(m.sy)?'O:':'D:')+m.sy,+m.bp,+m.ap,m.ts/1000);
   if(src==='B'&&m.u&&m.b&&m.a)receiveBook('B:'+m.s,+m.b,+m.a,Date.now());
   if(m.type==='trades'&&['m','t'].includes(m.r))trade((/^[CP]-/.test(m.sy)?'O:':'D:')+m.sy,m.t/1000,+m.p,+m.s,m.r==='t');
   if(m.e==='trade')trade('B:'+m.s,m.T,+m.p,+m.q,!m.m,m.t);
  };
  ws.onclose=()=>{if(sockets[src]===ws){delete sockets[src];setTimeout(subscribe,4000)}};
 }
 },180);
}

const modal=$('dialog'),body=$('#modal');
function show(title,html,wide=false){
 if($('#modal #toast'))document.body.append($('#toast'));
 body.innerHTML='<div class="row between heading"><h2>'+esc(title)+'</h2>'+btn('close','Close')+'</div>'+html;
 modal.className=wide?'wide':'';if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function closeBox(){modal.close()}
modal.onclick=e=>{if(e.target===modal)closeBox()};
const button=(name,act,cl='')=>'<button class="'+cl+'" data-act="'+act+'">'+esc(name)+'</button>';
const field=(id,label,value,type='text')=>'<label>'+label+'<input id="'+id+'" type="'+type+'" value="'+esc(value)+'"></label>';
const select=(id,options,val)=>'<select id="'+id+'">'+options.map(v=>'<option '+(v===val?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
const val=id=>$('#'+id).value.trim();
function focusPane(p){
 if(active&&active!==p&&active.selected)selectObject(active,null);
 if(active?.replay&&p!==active)endReplay();
 if(active!==p&&active?.draft){active.draft=null;queue(active)}
 if(p!==active&&side==='ideas'){saveMemo();sidePanel('')}
 active=p;panes.forEach(q=>q.cv.parentElement.classList.toggle('focused',q===active&&panes.length>1));updateHeader();
}
const observer=new ResizeObserver(events=>events.forEach(e=>{const p=panes.find(x=>x.cv===e.target);if(p)queue(p)}));
function rebuild(){
 if(active?.replay)endReplay();
 observer.disconnect();$('#charts').classList.remove('solo');$('#charts').replaceChildren();
 const n=state.panes.length;
 $('#charts').style.gridTemplateColumns='repeat('+(innerWidth<700?1:n===1?1:n<=4?2:n<=6?3:4)+',minmax(0,1fr))';
 panes=state.panes.map(cfg=>{
  const div=document.createElement('div');div.className='pane';div.innerHTML='<canvas aria-label="'+esc(cfg.key)+' price chart"></canvas><div class="msg"></div>';$('#charts').append(div);
  const p={cfg,cv:div.firstChild,raw:[],rows:[],offset:0};setupPane(p);events(p);observer.observe(p.cv);return p;
 });
 chartGrid();focusPane(panes[0]);panes.forEach(p=>load(p));subscribe();save();
}
function resetView(p){delete p.previousRange;afterRange(p);p.space=0;p.shift=0;p.offset=0;p.cfg.count=null;p.zoom=1;p.mouse=null;queue(p);save()}
function configure(patch){
 if(patch.sec>0&&patch.sec<60&&(patch.key||active.cfg.key)[0]==='Y')return toast('Choose a streaming market for seconds.');
 if(patch.sec<0&&(!'DBOH'.includes((patch.key||active.cfg.key)[0])||patch.compare||active.cfg.compare&&!patch.key))return toast('Tick charts need a single streaming instrument.');
 if(patch.compare&&active.cfg.sec<0)return toast('Select a time interval to compare markets.');
 active.draft=null;active.previousRange=null;if(patch.key&&active.cfg.key!==patch.key)active.chain=null;
 if(active.selected)selectObject(active,null);
 if(active.replay)endReplay();
 if(isFlow(active)&&(patch.compare||patch.key&&'YF'.includes(patch.key[0]))){patch.style='Candles';patch.sec=patch.sec||active.cfg.returnView?.sec||3600;delete active.cfg.returnView}
 if(isFlow(active)&&patch.sec<=60)defaults(active).source='Trades';
 if(patch.key||patch.style)active.past=null;
 if(active.past?.mode==='minutes'&&patch.sec<=60)active.past=null;
 active.space=0;active.shift=0;active.zoom=1;Object.assign(active.cfg,patch,{count:null});load(active);if(patch.key||patch.sec)syncSelected();updateHeader();subscribe();save();closeBox();if(side)sidePanel(side,false);
}
function choose(k){
 if(!/^[DBOYFH]:[A-Z0-9^=.&_-]{1,48}$/.test(k))return toast('Check the ticker symbol.');
 configure({key:k,sec:k[0]==='F'?files[k]?.unit*60||60:k[0]==='Y'&&active.cfg.sec<60?3600:active.cfg.sec,compare:null,spread:false});
}
function symbolBox(mode='symbols'){
 let group='All';
 show(mode==='add'?'Add to watchlist':mode==='compare'?'Compare markets':'Find a symbol',
 '<div class="row searchline">'+icon('zoom')+'<input id="search" placeholder="Search by symbol or name" autocomplete="off"><button id="clearSearch">Clear</button>'+btn('close','Close')+'</div><div class="row wrap" id="groups"></div><div id="description"></div><div class="scroll" id="matches"></div>');
 const search=$('#search');
 function display(){
  const term=search.value.toUpperCase().trim(),src=({All:'A',Delta:'D',Spot:'B',Options:'O','Global perps':'H',CSV:'F'})[group]||'Y';
  $('#groups').innerHTML=['All','Stocks','ETFs','Futures','Forex','Delta','Spot','India','Global perps','Indices','Options','Bonds','CSV'].map(s=>'<button data-group="'+s+'" class="'+(s===group?'active':'')+'">'+s+'</button>').join('');
  $('#description').innerHTML=(mode==='compare'?'<div class="row">'+select('compareType',['Rebased overlay','Spread (close difference)'])+button('Remove','uncompare')+'</div>':'')+
    (src==='A'?'':'<p>'+(src==='Y'?'Reference only · Prices may be delayed. Enter any Yahoo Finance ticker, including .NS or .BO.':src==='H'?'Hyperliquid xyz perpetual contracts · Derivative prices can diverge from their underlying markets.':src==='F'?'Imported CSV files · This session only':venue(src+':')+' · Public trade stream when selected')+'</p>');
  let keys=src==='A'?[...new Set([...list().keys,...Object.values(globals).join(' ').split(' ').map(s=>'Y:'+s),...Object.keys(quotes),...Object.keys(files)])]:src==='Y'?globals[group].split(' ').map(s=>'Y:'+s):Object.keys(src==='F'?files:quotes).filter(k=>k[0]===src).sort((a,b)=>(quotes[b]?.turn||0)-(quotes[a]?.turn||0));
  keys=keys.filter(k=>(labelFor(k)+' '+(names[labelFor(k)]||quotes[k]?.name||'')).toUpperCase().includes(term));
  if(term&&src!=='F'&&/^[A-Z0-9^=.&_-]{1,48}$/.test(term)){
   let key=(src==='A'?'Y':src)+':'+term;
   if(keys.includes(key))keys=[key,...keys.filter(k=>k!==key)];else if(src==='Y'||!keys.length)keys.unshift(key);
  }
  $('#matches').innerHTML=keys.slice(0,120).map(k=>'<button class="choice" data-select="'+esc(k)+'">'+coin(k)+'<span><b>'+esc(labelFor(k))+'</b><small>'+esc(names[labelFor(k)]||quotes[k]?.name||venue(k))+'</small></span><small>'+esc(venue(k))+(k[0]==='Y'?' · May be delayed':'')+'</small></button>').join('')||'<p>No symbols found.</p>';
 }
 $('#groups').onclick=async e=>{
  if(!e.target.dataset.group)return;group=e.target.dataset.group;search.value='';display();
  if(['Spot','Options','Global perps'].includes(group)){let src=group==='Spot'?'B':group==='Options'?'O':'H';$('#matches').innerHTML='<p>Loading instruments…</p>';await markets(src);if($('#matches'))display()}
 };
 $('#matches').onclick=e=>{
  let k=e.target.closest('[data-select]')?.dataset.select;if(!k)return;
  if(mode==='add'){
   if(!list().keys.includes(k))list().keys.push(k);save();trends();subscribe();refreshList();closeBox();return;
  }
  if(mode==='compare'){
   if(k===active.cfg.key||active.cfg.sec<60||[k[0],active.cfg.key[0]].includes('F'))return toast('Choose a different online market and a 1m or longer interval.');
   configure({compare:k,spread:val('compareType').startsWith('Spread')});return;
  }
  choose(k);
 };
 $('#clearSearch').onclick=()=>{search.value='';display();search.focus()};
 if(mode==='symbols'){search.placeholder=labelFor(active.cfg.key)+' · Search by symbol or name'}
 if(!Object.keys(quotes).some(k=>k.startsWith('B:')))Promise.all(['B','H'].map(markets)).then(()=>{if(search.isConnected&&group==='All')display()});
 search.oninput=display;search.onkeydown=e=>{if(e.key==='Enter')$('#matches button')?.click()};display();search.focus();
}
function indicators(){
 show('Indicators',button('Templates','templates')+button('My scripts','scripts')+button('Options profile','optionChain')+'<input id="query" placeholder="Search indicators"><div id="installed"></div><div class="scroll" id="studies"></div>');
 const current=active.cfg.studies;
 function render(){
  $('#installed').innerHTML='<h3>On chart · '+current.length+'</h3><div class="row wrap">'+current.map((s,i)=>'<button style="color:'+s.color+'" data-edit="'+i+'" class="box">'+(s.id==='Formula'?esc(s.title):s.id+' '+(special.includes(s.id)?'':s.n))+(s.off?' (hidden)':'')+'</button>').join('')+'</div>';
  $('#studies').innerHTML=Object.entries(catalog).filter(([id,name])=>(id+' '+name).toLowerCase().includes(val('query').toLowerCase())).map(([id,n])=>'<button class="choice" data-study="'+id+'">'+icon('plus')+n+'<small>'+id+'</small></button>').join('');
 }
 $('#query').oninput=render;$('#installed').onclick=e=>{if(e.target.dataset.edit)editStudy(+e.target.dataset.edit)};
 $('#studies').onclick=e=>{const id=e.target.closest('[data-study]')?.dataset.study;if(id)editStudy(-1,id)};render();$('#query').focus();
}
function editStudy(index,id){
 if(active.cfg.studies[index]?.id==='Formula')return openLab(index);
 const a=active.cfg.studies,s=a[index]||{id,n:oscillators[id]?14:20,color:oscillators[id]?purple:'#54bafb',uid:crypto.randomUUID()};
 id=s.id;const usePeriod=![...special,'MACD','AO','VWAP','OBV','AD'].includes(id);
 let sources=['Close'],uids=[''];
 if(['EMA','SMA','RMA','WMA','DEMA','TEMA','HMA','BB','RSI','SD','ROC','MOM'].includes(id))a.slice(0,index<0?a.length:index).filter(x=>!x.off&&!special.includes(x.id)&&!oscillators[x.id]).forEach(x=>{sources.push(x.id+' '+x.n);uids.push(x.uid)});
 show(catalog[id],(usePeriod?field('period','Length (2–500)',s.n,'number'):'')+
 (sources.length>1?'<label>Source'+select('source',sources,sources[uids.indexOf(s.source)])+'</label>':'')+field('shade','Color',s.color,'color')+
 (id==='FIB'||id==='SWING'?'<p>Uses alternating highs and lows with three bars on each side. The latest swing may change. Pattern labels are candidates without breakout confirmation.</p>':'')+
 (id==='VP'||id==='TPO'?'<p>Visible range in 36 bins. Each candle contributes volume spread evenly over its range, or one count per price bin for TPO.</p>':'')+
 '<div class="row">'+button(index<0?'Add to chart':'Apply','applyStudy','primary')+(index>=0?button(s.off?'Show':'Hide','toggleStudy')+button('Remove','deleteStudy'):'')+'</div>');
 const done=()=>{save();queue(active);closeBox();if(side==='tree')sidePanel(side,false)};
 $('[data-act=applyStudy]').onclick=()=>{let n=usePeriod?+val('period'):s.n;if(!Number.isInteger(n)||n<2||n>500)return toast('Choose a whole number from 2 to 500.');
 Object.assign(s,{n,color:val('shade'),source:uids[$('#source')?.selectedIndex||0]});if(index<0)a.push(s);done()};
 if(index>=0){
  $('[data-act=deleteStudy]').onclick=()=>{closeBox();closeIndicator(active,s)};
  $('[data-act=toggleStudy]').onclick=()=>{if(!s.off&&s.uid&&a.some(x=>x.source===s.uid))return toast('Change dependent indicator sources first.');s.off=!s.off;done()};
 }
}
function saveDrawing(p,obj){assignScope(p,obj,state.newScope||'everywhere');remember(p.cfg.key);(state.drawings[p.cfg.key]??=[]).push(obj);if(!state.stay)pick('cursor');save();panes.forEach(queue);if(side==='tree')sidePanel('tree',false)}
function askNote(p,a){show('Text annotation',field('note','Label','')+button('Place text','place','primary'));$('[data-act=place]').onclick=()=>{if(val('note'))saveDrawing(p,{tool:'note',note:val('note'),a,b:a,col:state.color});closeBox()};$('#note').focus()}
function syncSelected(){
 const sync=state.sync||{};
 for(const p of panes){
  if(p===active||p.replay||p.past)continue;
  const c=p.cfg,base=active.cfg;
  if(sync.symbol&&'DBOH'.includes(base.key[0])){c.key=base.key;c.compare=null;c.spread=false}
  if(sync.interval&&!(base.sec<60&&('YF'.includes(c.key[0])||c.compare))){c.sec=base.sec;if(c.sec<=60&&isFlow(p))defaults(p).source='Trades'}
  if(sync.interval||sync.symbol){c.count=null;p.shift=0;p.space=0;p.zoom=1;load(p)}
 }
}
function layouts(){
 show('Chart layouts','<div class="row wrap">'+[1,2,3,4,5,6,7,8].map(n=>'<button class="box" data-layout="'+n+'">'+icon('grid')+n+'</button>').join('')+'</div><p>Click a pane to change its market, interval or indicators.</p><div class="row wrap">'+[0,1,2,3,4].map(n=>'<button class="'+((state.columns||0)===n?'active':'')+'" data-columns="'+n+'">'+(n?n+' wide':'Auto grid')+'</button>').join('')+'</div><h3>Sync in layout</h3><div class="row wrap">'+['symbol','interval','crosshair','range'].map(k=>'<button class="'+(state.sync?.[k]?'active':'')+'" data-sync="'+k+'">'+(state.sync?.[k]?'✓ ':'')+(k==='range'?'Date range':k[0].toUpperCase()+k.slice(1))+'</button>').join('')+'</div><p>Symbol sync uses streaming markets. Alt + Enter maximizes the active chart.</p>'+field('layoutName','Save current layout as','My layout')+button('Save layout','saveLayout','primary')+button('Import / export layout','archiveWorkspace')+state.layouts.map((l,i)=>'<div class="row"><button class="choice" data-restore="'+i+'">'+esc(l.name)+'<small>'+l.panes.length+' charts</small></button><button data-del-layout="'+i+'">×</button></div>').join(''));
}
function replay(){
 const p=active;
 if(p.past)return toast('Use Return to live before starting replay.');if(p.replay)return endReplay();if(p.rows.length<5)return toast('Load more candles to replay.');
 if(isFlow(p)||p.cfg.sec<60)p.replayTrades=snapshot(p.cfg.key).slice();
 p.replay=Math.max(2,p.rows.length-80);p.offset=0;p.space=0;p.mouse=null;
 if(isFlow(p)&&p.cfg.sec>=60){
  const bars=getFlowBars({...p,replay:null,flowCache:null}).filter(b=>!b.priceOnly);
  const start=bars[Math.max(0,bars.length-30)]?.time;
  if(start!=null)p.replay=Math.max(2,p.rows.findIndex(r=>r[0]>=start)+1);
 }
 const el=$('#transport');el.hidden=false;
 el.innerHTML=btn('back','Previous bar')+btn('play','Play or pause')+btn('next','Next bar')+'<input aria-label="Replay position" id="slider" type="range" min="2" max="'+p.rows.length+'" value="'+p.replay+'"><small id="asof"></small>'+select('speed',['0.5×','1×','2×','5×','10×'],'1×')+btn('exit','Exit replay','close')+'<div id="replayTools">'+button('Pick bar','pickBar')+button('Save point','savePoint')+button('Resume point','resumePoint')+button('Replay trading','practice','primary')+'</div>';
 $('#slider').oninput=e=>stepReplay(+e.target.value);$('#speed').onchange=()=>{if(replayTimer){pause();play()}};
 stepReplay(p.replay);status();
}
function stepReplay(n){
 if(!active.replay)return;
 active.offset=0;active.space=0;
 active.replay=clamp(n,2,active.rows.length);$('#slider').value=active.replay;$('#asof').textContent=date(active.rows[active.replay-1][0],'day')+' '+date(active.rows[active.replay-1][0],'time');queue(active);updateFlowControls();
 if(active.replay===active.rows.length)pause();
}
function pause(){clearInterval(replayTimer);replayTimer=0;if($('[data-act=play]'))$('[data-act=play]').innerHTML=icon('play')}
function play(){if(replayTimer)return pause();if(active.replay===active.rows.length)stepReplay(2);$('[data-act=play]').innerHTML=icon('pause');replayTimer=setInterval(()=>stepReplay(active.replay+1),1000/parseFloat(val('speed')))}
function endReplay(){pause();active.pickBar=false;$('#transport').hidden=true;active.replay=null;active.replayTrades=null;active.flowCache=null;load(active);status()}
function alertBox(){
 const k=active.cfg.key;
 if(!'DBOH'.includes(k[0]))return show('Streaming alerts','<p>Select an exchange stream. Alerts are unavailable for reference quotes and CSV files.</p>');
 show('New alert','<p>'+esc(labelFor(k))+' · New price alerts without a second condition run on the local server with the tab closed. Other alerts need this tab. Flow rules use observed trades in the forming bar, including any recent trade sample, never estimates. Conditions fire once. Technical rules require this chart to stay open at the same interval.</p>'+
 select('metric',['Price','RSI 14','EMA 20','Watchlist change %','Bar delta','Buy volume','Sell volume',...(isFlow(active)?['Buy imbalance','Sell imbalance','Stacked buy imbalance','Stacked sell imbalance']:[])])+'<div class="row wrap">'+select('operator',['Above','Below','Crosses'])+'</div>'+field('target','Threshold',quotes[k]?.p||0,'number')+
 '<label>Additional condition'+select('condition',['None','Price above EMA 20','Price below EMA 20','RSI 14 above 50','RSI 14 below 50'])+'</label>'+
 button('Create alert','makeAlert','primary')+button('Enable desktop notifications','enable'));
 $('#metric').onchange=()=>{
 const rule=val('metric').endsWith('imbalance');
 $('#operator').disabled=rule;$('#target').disabled=rule;
 if(rule){$('#operator').value='Above';$('#target').value=0;$('#target').title='Fires when at least one matching imbalance occurs, using the current row size and settings.';return}
 $('#target').value=val('metric').startsWith('RSI')?70:val('metric').startsWith('Watch')?3:['Bar delta','Buy volume','Sell volume'].includes(val('metric'))?100:quotes[k]?.p||0};
}
function makeAlert(){
 const metric=val('metric'),condition=val('condition'),key=active.cfg.key;
 if(!val('target')||!Number.isFinite(+val('target')))return toast('Enter a threshold.');
 const keys=metric.startsWith('Watch')?list().keys.filter(k=>'DBOH'.includes(k[0])):[key];
 if(!keys.length||keys.length>1&&condition!=='None')return toast('Use a streaming watchlist with no additional condition.');
 if((metric==='EMA 20'||metric==='RSI 14'||condition!=='None')&&(active.cfg.spread||active.cfg.sec<60))return toast('Choose a single market at 1m or longer for technical rules.');
 if(active.cfg.sec<0&&['Bar delta','Buy volume','Sell volume'].includes(metric)||active.cfg.sec<0&&metric.endsWith('imbalance'))return toast('Choose a time interval for flow alerts.');
 const flowRule=metric.endsWith('imbalance')?{...defaults(active),step:active.flowStep}:null;
 if(flowRule&&(!flowRule.step||active.past||flowRule.source!=='Trades'))return toast('Open a live Trades footprint before setting an imbalance rule.');
 const localId=metric==='Price'&&condition==='None'?crypto.randomUUID():null;
 state.alerts.push({localId,flowRule,key,keys:[...keys],metric,op:val('operator'),condition,value:+val('target'),sec:active.cfg.sec,prior:{}});
 save();reconcileAlerts();subscribe();updateHeader();closeBox();toast(localId?'Price alert saved · local server':'Alert saved · keep this tab open');
}
function evaluateAlerts(k,price){
 for(const a of state.alerts){
  if(a.localId||a.done||!a.keys.includes(k)||!isFresh(k))continue;
  const p=panes.find(p=>p.cfg.key===k&&!p.replay&&!p.archived&&!p.cfg.spread&&p.cfg.sec===a.sec);
  const tech=a.condition!=='None'||['EMA 20','RSI 14'].includes(a.metric);
  if(tech&&(!p||p.rows.length<20))continue;
  const rows=tech?p.rows.slice(-500):null;
  const rsi=tech?study(rows,'RSI',14)[0].at(-1):0,ma=tech?study(rows,'EMA',20)[0].at(-1):0;
  if(a.metric.startsWith('Watch')&&(!quotes[k]?.o||Date.now()-(quotes[k].snapshot||0)>90000))continue;
  const flowMetric=a.flowRule||['Bar delta','Buy volume','Sell volume'].includes(a.metric);
  let flowValue;
  if(flowMetric){
   const start=barStart(lastTick[k],a.sec)*1000;
   let b=0,s=0;for(const [ms,,size,buy] of snapshot(k))if(ms>=start&&ms<closeTime(start/1000,a.sec)*1000){if(buy)b+=size;else s+=size}
   flowValue=a.metric==='Bar delta'?b-s:a.metric==='Buy volume'?b:s;
   if(a.flowRule){
    const rule=a.flowRule,bar=groupPrints(snapshot(k).filter(t=>t[0]>=start&&t[0]<closeTime(start/1000,a.sec)*1000),a.sec).at(-1);
    if(!bar)continue;
    const levels=footprintLevels(bar,rule.step,rule.ratio/100,rule.area/100,rule.stack,rule.minimum||0);
    const side=a.metric.toLowerCase().includes('buy')?'up':'down';
    flowValue=levels.rows.filter(row=>row[side+(a.metric.startsWith('Stacked')?'Stack':'')]).length;
   }
   if(a.bar!==start){a.bar=start;a.prior={}}
  }
  const x=flowMetric?flowValue:a.metric==='Price'?price:a.metric==='EMA 20'?ma:a.metric==='RSI 14'?rsi:pct(quotes[k]);
  const prev=a.prior[k];a.prior[k]=x;
  if(a.op==='Above'?x<=a.value:a.op==='Below'?x>=a.value:prev==null||prev===a.value||(prev-a.value)*(x-a.value)>0)continue;
  if(a.condition!=='None'){
   let diff=a.condition.includes('RSI')?rsi-50:price-ma;
   if(a.condition.includes('above')?diff<=0:diff>=0)continue;
  }
  a.done=Date.now();a.fired=k;const msg=labelFor(k)+' · '+a.metric+' '+a.op+' '+a.value;toast(msg);
  if(window.Notification&&Notification.permission==='granted')try{new Notification('Aldo Charts',{body:msg})}catch{}
  save();updateHeader();
 }
}
function alerts(){
 show('Alerts',button('New alert','alert','primary')+'<p>Keep the recorder open for server alerts. Replay does not trigger rules. Technical alerts use the last 500 standard bars.</p>'+
 state.alerts.map((a,i)=>'<div class="box"><div class="row between">'+esc(a.keys.length>1?a.keys.length+' symbols':labelFor(a.key))+' · '+a.metric+' '+a.op+' '+a.value+'<button data-del-alert="'+i+'">×</button></div><small>'+esc(a.condition==='None'?'':a.condition+' · ')+(a.done?'Triggered on '+labelFor(a.fired)+' · '+date(a.done/1000):(a.localId?'Server':'Tab')+' · '+intervalLabel(a.sec))+'</small></div>').join(''));
}
function screener(){
 let matched=[];
 show('Market screener','<div class="row"><input id="filter" placeholder="Filter symbols">'+select('screenSource',['Delta India','Binance spot','Watchlist','Delta options','xyz perpetuals',...Object.keys(globals)])+select('screenSort',['Turnover','Top gainers','Top losers','Price','Volume'])+'</div><p>Snapshots · Select a row to open the chart and subscribe to trades. Stocks, funds, rates and other reference lists use daily bars and may be delayed. xyz perpetuals use mark snapshots until trades arrive.</p><div id="results" class="scroll"></div>',true);
 function render(){
  if(!$('#results')||!$('#flagFilter'))return;
  let src=['D','B','W','O','H'][$('#screenSource').selectedIndex],keys=!src?globals[val('screenSource')].split(' ').map(s=>'Y:'+s):src==='W'?list().keys.slice():Object.keys(quotes).filter(k=>k[0]===src);
  const metric=q=>[q.turn,pct(q),-pct(q),q.p,q.v][$('#screenSort').selectedIndex]||0;
  keys=keys.filter(k=>quotes[k]&&labelFor(k).includes(val('filter').toUpperCase())).sort((a,b)=>metric(quotes[b])-metric(quotes[a]));
  const flag=$('#flagFilter').selectedIndex-1;
  matched=keys=keys.filter(k=>flag<0||(state.flags?.[k]||0)===flag);
  if(val('viewMode')==='Heatmap'&&keys.length){
   $('#results').innerHTML='<div class="heatTiles">'+keys.map(k=>{
    const q=quotes[k],v=pct(q),c=v>0?'#067a66':v<0?'#bf3042':'#686d78';
    return '<button data-key="'+esc(k)+'" style="background:color-mix(in srgb,'+c+' '+Math.min(100,50+Math.abs(v)*10)+'%,#282c39)"><b>'+esc(labelFor(k))+'</b>'+fmt(q.p)+'<span>'+signed(v)+'%</span></button>'
   }).join('')+'</div>';return;
  }
  $('#results').innerHTML='<table><thead><tr><th>Symbol</th><th>Price</th><th>Change</th><th>High</th><th>Low</th><th>Volume</th><th>Turnover</th><th>Quote time</th></tr></thead><tbody>'+keys.map(k=>{let q=quotes[k];return '<tr data-key="'+esc(k)+'"><td>'+esc(labelFor(k))+'</td><td>'+fmt(q.p)+'</td><td class="'+tone(pct(q))+'">'+signed(pct(q))+'%</td><td>'+fmt(q.h)+'</td><td>'+fmt(q.l)+'</td><td>'+(q.v==null?'—':short(q.v))+'</td><td>'+(q.turn==null?'—':short(q.turn))+'</td><td>'+date(q.ts/1000)+'</td></tr>'}).join('')+'</tbody></table>'+(keys.length?'':'<p>No matching quotes available.</p>');
 }
 const host=$('#results');
 screenControls(render,()=>download('aldo-screener.csv','market,price,change_percent,high,low,volume,turnover,quote_epoch_ms\n'+matched.map(k=>{const q=quotes[k];return [k,q.p,pct(q),q.h,q.l,q.v,q.turn,q.ts].join(',')}).join('\n')));
 $('#screenSource').onchange=async()=>{
  const src=['D','B','W','O','H'][$('#screenSource').selectedIndex];matched=[];
  if(!src)return references(val('screenSource'));
  if(src!=='W'){host.textContent='Loading…';await markets(src)}
  if(host.isConnected&&modal.open)render();
 };
 $('#filter').oninput=$('#screenSort').onchange=render;render();
}

function tester(){
 const p=active,rows=p.rows.slice(0,p.replay||p.rows.length).map(row=>row.slice(0,6));
 const canRead='DBOH'.includes(p.cfg.key[0])&&!p.replay&&!p.cfg.compare&&!p.past;
 show('Strategy Tester','<p>'+esc(labelFor(p.cfg.key))+' · '+intervalLabel(p.cfg.sec)+' · '+rows.length.toLocaleString()+' standard bars · '+(rows.length?date(rows[0][0])+' – '+date(rows.at(-1)[0]):'')+'</p>'+
 '<div class="grid2"><label>History'+select('testSource',['Loaded candles',...(canRead?['Deep test · recorded trades']:[])])+'</label><label>Strategy'+select('strategy',['EMA crossover','SMA crossover','RSI 30 / 70','Ending reversal'])+'</label></div>'+
 '<div class="grid2">'+field('testFrom','From · PC local','','datetime-local')+field('testTo','Until · exclusive','','datetime-local')+'</div>'+
 '<p id="testHint">Optional dates restrict the calculation to the selected history. Indicators warm up within that range.</p>'+
 '<div class="grid2">'+field('fast','Fast period / ending',10,'number')+field('slow','Slow period',30,'number')+field('cost','Fee per side (%)',.059,'number')+field('capital','Initial capital',10000,'number')+'</div>'+
 button('Run backtest','run','primary')+'<div id="report"></div><p>Signals use closing bars. Orders fill at the next open using all available equity, without leverage. Results exclude open positions, spread, slippage, tax and funding. Drawdown uses closed trades only. Historical simulations cannot predict returns.</p>',true);
 const loaded=rows,out=$('#report'),run=$('[data-act=run]');
 let check=0;
 for(const input of body.querySelectorAll('input,select'))input.addEventListener('input',invalidate);
 function invalidate(){
  if(!out.isConnected)return;
  ++check;run.disabled=false;out.replaceChildren();
 }
 $('#testSource').onchange=()=>{
  $('#testHint').textContent=$('#testSource').selectedIndex?'Use up to 15 local pages (about 300,000 executions). Empty periods are skipped. No estimated trades. Gaps can affect fills and signals.':'Optional dates restrict the calculation to the selected history. Indicators warm up within that range.';
 };
 $('#strategy').onchange=()=>{$('#fast').value=[10,10,14,800][$('#strategy').selectedIndex];$('#slow').disabled=$('#strategy').selectedIndex>=2;$('#report').replaceChildren()};
 run.onclick=async()=>{
  const id=++check;
  const from=val('testFrom')?new Date(val('testFrom')).getTime():0,to=val('testTo')?new Date(val('testTo')).getTime():Date.now()+1;
  if(!(to>from))return toast('Choose an end after the start.');
  const src=val('testSource'),deep=$('#testSource').selectedIndex===1;
  let result;
  if(deep){
   run.disabled=true;
   try{result=await recordedTestRows(p.cfg.key,p.cfg.sec,from,to,out,()=>id===check)}
   catch{if(id===check)out.textContent='Could not read local recordings.';return}
   finally{if(id===check)run.disabled=false}
   if(!result||!out.isConnected||!modal.open||id!==check)return;
  }
  const rows=deep?result.rows:loaded.filter(r=>r[0]*1000>=from&&r[0]*1000<to);
  out.replaceChildren();
  const gaps=testGaps(rows,p.cfg.sec);
  const kind=val('strategy').split(' ')[0],fast=+val('fast'),slow=+val('slow'),fee=+val('cost'),capital=+val('capital');
  if(rows.length<10||p.cfg.spread||rows.some(b=>b[1]<=0))return toast('Load a single positive-price market with more bars.');
  if(!Number.isInteger(fast)||!Number.isInteger(slow)||!(capital>0)||fee<0||fee>10||!val('cost')||(kind==='Ending'?fast<0||fast>999:fast<2||fast>500||kind!=='RSI'&&(slow<=fast||slow>1000)))return toast('Check inputs. Slow period must exceed fast period.');
  if(kind==='Ending'&&(p.cfg.key!=='D:BTCUSD'||p.cfg.sec!==60))return toast('Use the BTCUSD 1m Delta chart for the ending study.');
  const {history:h,equity,dd,curve}=backtest(rows,kind,fast,slow,fee,capital),roi=100*(equity/capital-1),metrics=tradeMetrics(h);
  const summary=[['Market',p.cfg.key],['Interval',intervalLabel(p.cfg.sec)],['History',src],['Executions',result?.count??'—'],['Truncated',result?.truncated?'Yes':'No'],['Time gaps',gaps],['Strategy',val('strategy')],['Fast / ending',fast],['Slow',slow],['Fee per side (%)',fee],['Bars',rows.length],['First UTC',new Date(rows[0][0]*1000).toISOString()],['Last UTC',new Date(rows.at(-1)[0]*1000).toISOString()],['Initial capital',capital],['Closing equity',equity],['Net return (%)',roi],['Closed trades',h.length],['Closed drawdown (%)',dd*100],...metrics];
  $('#report').innerHTML='<p>'+rows.length.toLocaleString()+' bars · '+(deep?result.count.toLocaleString()+' recorded executions · ':'')+gaps+(gaps===1?' gap · ':' gaps · ')+date(rows[0][0])+' – '+date(rows.at(-1)[0])+(result?.truncated?' · Page limit reached, showing the most recent window.':'')+'</p><div class="row">'+['Net return','Closed trades','Win rate','Max drawdown'].map((k,i)=>'<div class="box">'+k+'<b>'+[signed(roi)+'%',h.length,h.length?num(100*h.filter(t=>t.pnl>0).length/h.length,1)+'%':'—',num(dd*100,2)+'%'][i]+'</b></div>').join('')+'</div>'+
   '<div class="row wrap">'+metrics.slice(0,3).map(([name,n])=>'<div class="box">'+name+'<b>'+(Number.isFinite(n)?num(n,2):n)+'</b></div>').join('')+button('Report XLSX','workbook')+'</div>'+
   (h.length?'<div class="row between">Closing equity · '+fmt(equity)+button('Trade CSV','tradesCSV')+'</div>'+spark(curve,roi>=0?green:red).replace('class="spark"','class="spark" style="height:85px"')+
   '<div class="scroll" style="max-height:160px"><table><thead><tr><th>Entry</th><th>Side</th><th>Entry price</th><th>Exit price</th><th>Favorable</th><th>Adverse</th><th>Net P&L</th></tr></thead><tbody>'+h.slice(-100).reverse().map(t=>'<tr><td>'+date(t.t)+'</td><td>'+(t.dir>0?'Long':'Short')+'</td><td>'+fmt(t.p)+'</td><td>'+fmt(t.price)+'</td><td>'+num(t.mfe,2)+'%</td><td>'+num(t.mae,2)+'%</td><td class="'+tone(t.pnl)+'">'+fmt(t.pnl)+'</td></tr>').join('')+'</tbody></table></div>':'<p>No closed trades in this history.</p>');
  $('[data-act=workbook]').onclick=()=>download('aldo-report.xlsx',reportBook(summary,h));
  if(h.length)$('[data-act=tradesCSV]').onclick=()=>download('trades.csv','entry_epoch,exit_epoch,side,entry,exit,pnl,equity,favorable_pct,adverse_pct\n'+h.map(t=>[t.t,t.end,t.dir,t.p,t.price,t.pnl,t.equity,t.mfe,t.mae].join(',')).join('\n'));
 };
}
function download(name,data){
 const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:'text/csv'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
$('#import').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';
 try{
  let rows=(await f.text()).trim().split(/\r?\n/).filter((s,i)=>i||!/^"?(time|date|epoch)/i.test(s)).map(s=>{
   const [t,...a]=s.replaceAll('"','').split(',');let stamp=isNaN(+t)?Date.parse(t)/1000:+t>1e11?+t/1000:+t;
   if(a.length<4||!t||a.slice(0,4).some(x=>!x.trim()))throw Error();
   const [o,h,l,c,v=0]=a.map(Number);if(![stamp,o,h,l,c,v].every(Number.isFinite)||l>Math.min(o,c)||h<Math.max(o,c)||v<0||stamp<=0||stamp>253402300799)throw Error();
   return [stamp,o,h,l,c,v];
  }).sort((a,b)=>a[0]-b[0]);
  if(rows.length<2||rows.length>50000)throw Error();
  const unit=Math.min(...rows.slice(1).map((r,i)=>r[0]-rows[i][0]))/60;if(unit<=0)throw Error();
  const key='F:'+(f.name.split('.')[0].toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,40)||'IMPORT');
  files[key]={unit,rows};updateQuote(key,files[key]);choose(key);
 }catch{toast('Invalid CSV. Use 2–50,000 unique timestamped OHLCV bars.')}
};
function watch(){
 show('Watchlists',state.lists.map((l,i)=>'<div class="row"><button class="choice" data-list="'+i+'">'+esc(l.name)+'<small>'+l.keys.length+' symbols</small></button>'+(state.lists.length>1?'<button data-drop="'+i+'">×</button>':'')+'</div>').join('')+field('listName','Watchlist name',list().name)+'<div class="row">'+button('Create list','createList','primary')+button('Rename current','rename')+'</div>');listTransfer();
}
function changeList(n){state.list=n;save();refreshList();subscribe();trends();closeBox()}
const actions={
 close:closeBox,home:()=>{closeBox();resetView(active)},symbols:()=>symbolBox(),compare:()=>symbolBox('compare'),uncompare:()=>configure({compare:null,spread:false}),add:()=>symbolBox('add'),
 watch,createList:()=>{if(val('listName')){state.lists.push({name:val('listName'),keys:[]});changeList(state.lists.length-1)}},
 rename:()=>{if(val('listName')){list().name=val('listName');changeList(state.list)}},
 templates:customTemplates,indicators,layouts,replay,alerts,alert:alertBox,makeAlert,screener,test:tester,
 enable:async()=>{if(window.Notification)toast('Notifications · '+await Notification.requestPermission());else toast('Notifications unavailable in this browser')},
 saveLayout:saveNamedLayout,
 interval:()=>show('Custom interval','<div class="row wrap">'+[1,5,10,15,30,60,180,300,900,1800,3600,7200,14400,43200,86400,604800].map(s=>'<button data-sec="'+s+'">'+intervalLabel(s)+'</button>').join('')+'</div><div class="row"><input id="length" value="7" type="number" min="1">'+select('unit',['Seconds','Minutes','Hours','Days','Weeks','Months'],'Minutes')+button('Apply','applySec','primary')+'</div><p>Seconds use recorded and incoming trades. Custom bars use UTC buckets and may start with a partial bar.</p>'),
 applySec:()=>{const n=+val('length'),i=$('#unit').selectedIndex;if(!Number.isInteger(n)||n<1||n>[59,1440,168,365,52,12][i])return toast('Check interval size.');configure({sec:i===5?monthCode(n):n*[1,60,3600,86400,604800][i]})},
 pickBar:()=>{pause();active.pickBar=!active.pickBar;$('[data-act=pickBar]').classList.toggle('active',active.pickBar);if(active.pickBar)toast('Click a visible bar to replay from there.')},
 savePoint:rememberPoint,resumePoint,practice:()=>replayTrade(),fromHere:()=>replayAt(active,active.contextTime),
 copyPrice:async()=>{try{await navigator.clipboard.writeText(String(lastPointer));toast('Price copied')}catch{toast('Clipboard unavailable')}},
 back:()=>stepReplay(active.replay-1),next:()=>stepReplay(active.replay+1),play,exit:endReplay,
 deep:()=>deeper(),full:async()=>{
  if(document.fullscreenElement){await document.exitFullscreen();return}
  if(document.body.classList.contains('focus')){document.body.classList.remove('focus');return}
  document.body.classList.add('focus');
  try{await document.documentElement.requestFullscreen()}catch{}
 },sidebar:()=>document.body.classList.toggle(innerWidth<=950?'show':'hide'),
 auto:()=>resetView(active),log:()=>{active.cfg.log=!active.cfg.log;save();queue(active);updateHeader()},
 zone:()=>{state.zone=state.zone==='UTC'?'Asia/Kolkata':'UTC';save();status();panes.forEach(queue)},
 settings:chartPreferences,preferences:applyPreferences,
 eye:()=>{state.hidden=!state.hidden;pick(tool);save();panes.forEach(queue)},

 export:()=>show('Chart data',button('Save chart image · PNG','png','choice')+button('Export OHLCV · CSV','csv','choice')+button('Import OHLCV · CSV','importFile','choice')+'<p>CSV columns in order · time, open, high, low, close, volume. Use Unix seconds, milliseconds or ISO dates. Imports stay in this tab. Exports use original bars up to the replay cursor.</p>'),
 png:()=>{active.mouse=null;draw(active);active.cv.toBlob(b=>download('aldo-chart.png',b));closeBox()},
 csv:()=>{download('aldo-bars.csv','time,open,high,low,close,volume\n'+active.rows.slice(0,active.replay||active.rows.length).map(r=>r.join(',')).join('\n'));closeBox()},
 importFile:()=>$('#import').click(),
 feed:()=>{let k=active.cfg.key;show('Market data','<h3>'+esc(labelFor(k))+' · '+venue(k)+'</h3><p>'+esc($('#status').textContent)+' · '+(lastTick[k]?'Last trade '+date(lastTick[k]/1000)+' '+date(lastTick[k]/1000,'time'):'No recent stream trade')+'</p><p>Live means a connected exchange socket with a trade timestamp within 15 seconds of your computer clock. The age is in seconds. Network latency, clock skew and missed messages are possible.</p><p>A blue dot on a watchlist row indicates fresh trades. Gray means snapshot or file. Amber means stale or potentially delayed. Select a symbol to see its status. Global reference prices may be delayed. Offline history and imported charts never count as live.</p>'+button('Refresh chart','retry','primary'))},
 retry:()=>{closeBox();subscribe();load(active)}
};
const ranges={'1D':1,'5D':5,'1M':30,'3M':90,'6M':180,'YTD':0,'1Y':365,'5Y':1825,'All':-1};
$('#ranges').innerHTML=Object.keys(ranges).map(k=>'<button data-range="'+k+'">'+k+'</button>').join('');
document.addEventListener('click',e=>{
 const b=e.target.closest('button,[data-remove],[data-key],[data-mark]');if(!b)return;
 const d=b.dataset,a=d.act;
 if($('#commands')?.contains(b))closeBox();
 if(isFlow(active)&&['indicators','presets'].includes(a))return flowSettings();
 if(isFlow(active)&&a==='compare')return toast('Switch to Candles to compare symbols.');
 if(a==='interval'&&b.closest('#bar'))return intervalMenu(b);

 if(a&&toolChoices[a])return pop(toolChoices[a],b);
 if(a&&Object.hasOwn(toolkit,a))return newTool(a);
 if(state.lock&&['trash','clear'].includes(a))return toast('Unlock drawings first.');
 if(a?.startsWith('sort')){reverse=sortKey===a.slice(4)?!reverse:false;sortKey=a.slice(4);refreshList();return}
 if(Object.hasOwn(actions,a))return actions[a](b);
 if(d.mark)return markSymbol(d.mark);
 if(d.key){choose(d.key);document.body.classList.remove('show');return}
 if(d.remove){list().keys=list().keys.filter(k=>k!==d.remove);save();subscribe();refreshList()}
 if(d.list)changeList(+d.list);
 if(d.drop){state.lists.splice(+d.drop,1);changeList(0)}
 if(d.sec)configure({sec:+d.sec});
 if(d.style){
  if(d.style===FLOW){if(isFlow(active))return flowSettings();return switchFlow(active,false)}
  if(isFlow(active)){active.past=null;delete active.cfg.returnView;active.flowCache=null}
  let size=+val('size');if(!(size>0))return toast('Enter a positive size');active.cfg.style=d.style;active.cfg.size=size;resetView(active);updateHeader();closeBox()}
 if(d.range&&isFlow(active)){
  const bars=getFlowBars(active);if(!bars.length)return;
  const days=ranges[d.range],last=bars.at(-1).time,from=days===0?Date.UTC(new Date(last*1000).getUTCFullYear(),0)/1000:days<0?0:last-days*86400;
  active.cfg.count=bars.filter(b=>b.time>=from).length;active.offset=0;
  if(from&&from<bars[0].time)toast('Showing all available footprint bars.');
  save();queue(active);afterRange(active);return;
 }
 if(d.range&&active.rows.length){
  let last=active.rows[(active.replay||active.rows.length)-1][0],days=ranges[d.range],target=days===0?Date.UTC(new Date(last*1000).getUTCFullYear(),0)/1000:days<0?0:last-days*86400;
  active.cfg.count=active.rows.slice(0,active.replay||active.rows.length).filter(r=>r[0]>=target).length;active.offset=0;
  if(target&&target<active.rows[0][0])toast('Showing all loaded history. Use the bars button for more.');
  queue(active);afterRange(active);save();
 }
 if(d.sync){
  const sync=state.sync??={};sync[d.sync]=!sync[d.sync];
  if(d.sync==='range'&&sync.range)linkDates(active);
  if(['interval','symbol'].includes(d.sync)&&sync[d.sync]){syncSelected();subscribe()}
  for(const q of panes){q.cursorTime=null;queue(q)}
  save();layouts();return;
 }
 if(d.columns!=null){state.columns=+d.columns;chartGrid();save();layouts();return}
 if(d.layout){const n=+d.layout;state.panes=Array.from({length:n},(_,i)=>state.panes[i]||{...newCfg(state.sync?.symbol?active.cfg.key:list().keys[i]||symbols[i]),sec:state.sync?.interval?active.cfg.sec:3600,studies:structuredClone(active.cfg.studies)});closeBox();rebuild()}
 if(d.restore){const layout=state.layouts[d.restore];state.workspaceId=layout.id??=crypto.randomUUID();state.columns=layout.columns;state.sync=layout.sync||{};state.panes=structuredClone(state.layouts[d.restore].panes);closeBox();rebuild()}
 if(d.delLayout){state.layouts.splice(+d.delLayout,1);save();layouts()}
 if(d.delAlert!=null){const [removed]=state.alerts.splice(+d.delAlert,1);if(removed.localId)(state.removedRules??=[]).push(removed.localId);save();reconcileAlerts();if(side)sidePanel(side,false);else alerts();subscribe();updateHeader();queue(active)}
});
document.onfullscreenchange=()=>document.body.classList.toggle('focus',!!document.fullscreenElement);
document.onkeydown=e=>{
 if(modal.open||e.target.matches('textarea,input,select'))return;
 if(e.key==='Escape'){active.pickBar=false;$('[data-act=pickBar]')?.classList.remove('active');pick('cursor');document.body.classList.remove('focus','show')}
 if(e.key==='/'){e.preventDefault();symbolBox()}
 else if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&/^[a-z]$/i.test(e.key)){e.preventDefault();symbolBox();$('#search').value=e.key.toUpperCase();$('#search').oninput()}
 if(e.ctrlKey&&e.key==='z'){e.preventDefault();actions.undo()}
 if(active.replay&&e.key===' '){e.preventDefault();play()}
 if(active.replay&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();pause();stepReplay(active.replay+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?10:1))}
};

const popup=$('#popup');
const toolChoices={
 trend:[['trend','Trend Line','Alt + T'],['ray','Ray'],['extended','Extended Line'],['hray','Horizontal Ray'],['regression','Regression Channel'],['horizontal','Horizontal Line','Alt + H'],['vertical','Vertical Line','Alt + V']],
 brush:[['brush','Brush'],['box','Rectangle']],
 position:[['frvp','Fixed Range Volume Profile'],['avwap','Anchored VWAP'],['long','Long Position'],['short','Short Position'],['measure','Price and Date Range']],
 pattern:[['patternOn','Engulfing and inside bars'],['fractals','Five-bar fractals']],
 smile:['↑','↓','★','✓','✗','⚑','●'].map(c=>['stamp',c])
};
function pop(items,el,x,y){
 popup.innerHTML=items.map(([id,title,tip])=>!id?'<hr>':'<button data-cmd="'+id+'">'+esc(title)+(tip?'<small>'+esc(tip)+'</small>':'')+'</button>').join('');
 popup.hidden=false;
 const box=el?.getBoundingClientRect();
 popup.style.left=clamp(x??(el.closest('#tools')?box.right+5:box.left),5,innerWidth-popup.offsetWidth-6)+'px';
 popup.style.top=clamp(y??(el.closest('#tools')?box.top:box.bottom+4),5,innerHeight-popup.offsetHeight-6)+'px';
}
function toggleTheme(){state.dark=!state.dark;document.documentElement.classList.toggle('dark',state.dark);save();panes.forEach(queue)}
function layers(){
 const a=active.cfg.studies,key=active.cfg.key;
 return '<h3>'+esc(labelFor(key))+' · '+intervalLabel(active.cfg.sec)+'</h3><div id="inspector" class="box"></div>'+
 (isFlow(active)?button('Footprint settings','footSettings','choice'):
 '<h3>Indicators</h3>'+a.map((s,i)=>'<div class="row treeLeaf"><button data-layer="'+i+'">'+esc(s.title||s.id)+' '+(special.includes(s.id)||s.id==='Formula'?'':s.n)+'</button><button data-study-eye="'+i+'">'+(s.off?'Show':'Hide')+'</button><button data-remove-study="'+i+'" title="Remove study">×</button></div>').join('')+button('Add indicator','indicators','choice'))+
 '<h3>Drawings</h3>'+drawingTree(active);
}
function sidePanel(kind,toggle=true){
 if(kind===side&&toggle)kind='';
 if(side==='ideas'&&$('#memo'))saveMemo();
 if(side==='tape')stopDepth();
 side=kind;
 document.body.classList.remove('hide');if(innerWidth<=860)document.body.classList.add('show');
 const panel=$('#sidePanel');panel.hidden=!kind;$('aside').classList.toggle('paneling',!!kind);
 $$('#rail button').forEach(b=>b.classList.toggle('active',b.dataset.act===(kind||'sidebar')));
 if(!kind)return;
 let content='',k=active.cfg.key;
 if(kind==='tree')content=layers();
 if(kind==='tape')content=depthView();
 if(kind==='alerts'||kind==='history'){
  content=button('Create alert','alert','primary')+state.alerts.map((a,i)=>{
   if(kind==='history'&&!a.done)return '';
   return '<div class="box"><div class="row between">'+esc(a.keys.length>1?a.keys.length+' symbols':labelFor(a.key))+'<button data-del-alert="'+i+'">×</button></div>'+esc(a.metric+' '+a.op+' '+a.value)+'<p>'+esc(a.condition==='None'?'':a.condition+' · ')+(a.done?'Triggered on '+esc(labelFor(a.fired))+' · '+date(a.done/1000):(a.localId?'Server':'Tab')+' · '+intervalLabel(a.sec))+'</p></div>';
  }).join('')+'<p>Server rules keep running with the page closed. Other rules require an awake tab.</p>';
 }
 if(kind==='ideas')content='<h3>'+esc(labelFor(k))+'</h3><textarea id="memo" data-memo="'+esc(k)+'" placeholder="Write a note…">'+esc(state.memos?.[k])+'</textarea><p>Saved in this browser for this symbol.</p>';
 if(kind==='technical'){
  const rows=active.rows.slice(0,active.replay||active.rows.length);
  content='<h3>'+esc(labelFor(k))+' · '+intervalLabel(active.cfg.sec)+'</h3>'+['RSI','MACD','ATR','STO','WILL','ADX','MFI','CCI','ROC','EMA','SMA','VWAP'].map(id=>{
   const n=['EMA','SMA'].includes(id)?20:14;
   return '<div class="box row between">'+id+(['MACD','VWAP'].includes(id)?'':' '+n)+'<b>'+fmt(study(rows,id,n)[0].at(-1))+'</b></div>';
  }).join('')+button('Refresh','refreshSide');
 }
 panel.innerHTML='<div class="row between"><h2>'+({alerts:'Alerts',history:'Alert log',technical:'Technicals',tree:'Object tree',tape:'Order flow',ideas:'Notes'})[kind]+'</h2>'+btn('backWatch','Watchlist','close')+'</div>'+content;
 if($('#memo'))$('#memo').oninput=saveMemo;
 panel.dataset.market=k;
 if(kind==='tape')startDepth();if(kind==='tree')inspectBar(active);
}
function saveMemo(){const m=$('#memo');(state.memos??={})[m.dataset.memo]=m.value;save()}
function panelVisible(){return innerWidth<=860?document.body.classList.contains('show'):!document.body.classList.contains('hide')}
function setupPane(p){
 const el=p.cv.parentElement;
 attachChartHandles(p,el);
 el.insertAdjacentHTML('beforeend','<div class="studyControls"></div><div class="quoteRow" hidden></div><div class="brand"><svg viewBox="0 0 36 32"><path fill="currentColor" d="M1 29 15 3h7L8 29Zm12 0 11-20 11 20h-8l-4-8-4 8Z"/></svg>Aldo</div><div class="paneNav">'+['−','+','‹','›','↺'].map((symbol,i)=>'<button data-nav="'+i+'" title="'+['Zoom out','Zoom in','Scroll left','Scroll right','Reset chart'][i]+'">'+symbol+'</button>').join('')+'</div>');
 el.insertAdjacentHTML('beforeend','<div class="drawingEdit" hidden><span></span>'+button('Style','objectStyle')+button('Cut','cutObject')+button('Delete','deleteObject')+'</div>');
 if(state.panes.length>1){
  const max=document.createElement('button');max.className='maximizePane';max.title='Maximize chart · Alt+Enter';max.innerHTML=icon('expand');
  max.onclick=()=>maximizePane(p);el.append(max);
 }
 el.querySelector('.quoteRow').onclick=e=>{focusPane(p);paper(e.target.closest('.bid')?'Sell':'Buy')};
 el.querySelector('.paneNav').onclick=e=>{
  if(!p.geom)return;
  focusPane(p);let n=+e.target.dataset.nav;
  if(n===4)return resetView(p);
  if(n<2)p.cfg.count=isFlow(p)?clamp((p.cfg.count||Math.max(2,Math.floor(p.geom.right/122)))+(n?-1:1),1,100):Math.max(12,Math.round(p.geom.count*(n?.8:1.25)));
  else p.offset+=n===2?10:-10;
  queue(p);afterRange(p);save();
 };
 p.cv.oncontextmenu=e=>{
  e.preventDefault();focusPane(p);if(!p.geom)return;
  const loc=e.clientY-p.cv.getBoundingClientRect().top;
  if(e.clientX-p.cv.getBoundingClientRect().left>=p.geom.right&&!isFlow(p))return pop([['resetScale','Reset price scale'],['stdScale','Regular'],['percentScale','Percent'],['indexScale','Indexed to 100'],['log','Logarithmic'],['invertScale','Invert scale'],['settings','Chart settings']],null,e.clientX,e.clientY);
  const obj=findDrawing(p,{x:e.clientX-p.cv.getBoundingClientRect().left,y:loc});
  selectObject(p,obj);
  if(obj)return pop([['objectStyle','Drawing settings'],['cutObject','Cut drawing','Ctrl + X'],['deleteObject','Remove drawing','Del']],null,e.clientX,e.clientY);
  lastPointer=p.geom.price(clamp(loc,p.geom.top||0,p.geom.base));
  p.contextTime=p.geom.stamp(e.clientX-p.cv.getBoundingClientRect().left);
  const extras=[...(p.previousRange?[['undoZoom','Undo zoom']]:[]),['copyPrice','Copy price '+fmt(lastPointer)],...(p.past?[]:[['fromHere','Replay from here']])];
  if(isFlow(p))return pop([...extras,...(cutBuffer?[['pasteObject','Paste drawing','Ctrl + V']]:[]),['atLevel','Draw horizontal line'],['auto','Reset chart view'],['pricedAlert','Add alert at '+fmt(lastPointer)],['footSettings','Footprint settings'],['tape','Order flow'],['flowCSV','Export levels']],null,e.clientX,e.clientY);
  pop([...extras,...(cutBuffer?[['pasteObject','Paste drawing','Ctrl + V']]:[]),['auto','Reset chart view'],['pricedAlert','Add alert at '+fmt(lastPointer)],['atLevel','Draw horizontal line'],['indicators','Indicators'],['tree','Object tree'],['settings','Settings']],null,e.clientX,e.clientY);
 };
}
function resizeBar(selector,fn){
 const node=$(selector);
 node.onpointerdown=e=>{node.setPointerCapture(e.pointerId);node.onpointermove=fn};
 node.onlostpointercapture=()=>{node.onpointermove=null;save()};
}
function dimensions(){
 document.documentElement.style.setProperty('--aside',clamp(state.width||300,280,Math.max(300,innerWidth*.55))+'px');
 document.documentElement.style.setProperty('--watchH',(state.split||50)+'%');
}
resizeBar('#split',e=>{state.width=clamp(innerWidth-e.clientX-45,280,innerWidth*.55);dimensions()});
resizeBar('#detailsplit',e=>{let rect=$('aside').getBoundingClientRect();state.split=clamp((e.clientY-rect.top)/rect.height*100,22,80);dimensions()});
dimensions();
window.addEventListener('resize',()=>{dimensions();$('#charts').style.gridTemplateColumns='repeat('+(innerWidth<700?1:panes.length===1?1:panes.length<=4?2:panes.length<=6?3:4)+',minmax(0,1fr))'});
function paper(direction='Buy'){
 if(active.replay)return replayTrade(direction);
 const k=active.cfg.key;
 show('Paper trading','<h3>'+esc(labelFor(k))+' · Simulation only</h3><p>Record a simulated fill at the latest bid or ask. No orders are sent. Fees, margin and slippage are excluded.</p>'+select('direction',['Buy','Sell'],direction)+field('qty','Quantity in units',1,'number')+'<div id="paperPrice"></div>'+button('Record simulated fill','simulate','primary')+'<h3>Simulated trades</h3><div class="scroll">'+((state.paper||[]).slice().reverse().map(t=>'<p>'+date(t.t)+' · '+esc(t.k)+' · '+t.side+' '+t.qty+' @ '+fmt(t.price)+'</p>').join('')||'No trades yet.')+'</div>');
 const price=()=>{const book=books[k];if(!book||Date.now()-book.t>=15000||!isFresh(k)||active.archived||active.replay||active.cfg.spread)return null;return val('direction')==='Buy'?book.ask:book.bid};
 const refresh=()=>{if(!$('#paperPrice'))return;const q=price();$('#paperPrice').textContent=q?'Indicative fill · '+fmt(q):'Waiting for a fresh bid, ask and trade.';$('[data-act=simulate]').disabled=!q};
 refresh();const timer=setInterval(()=>{if(!modal.open||!$('#paperPrice'))clearInterval(timer);else refresh()},300);
 $('#direction').onchange=refresh;
 $('[data-act=simulate]').onclick=()=>{let qty=+val('qty'),v=price();if(!v||!(qty>0&&Number.isFinite(qty)))return toast('Check quantity and stream freshness.');(state.paper??=[]).push({k,t:Date.now()/1000,price:v,qty,side:val('direction')});save();clearInterval(timer);paper(val('direction'))};
}
function newTool(t){
 if(state.lock&&t!=='cursor')return toast('Unlock drawings first.');
 pick(t);
}
function command(a,el){
 if(/^period-?\d+$/.test(a))return configure({sec:+a.slice(6)});
 if(/^sec\d+$/.test(a))return configure({sec:+a.slice(3)});
 if(['frvp','avwap','regression','hray','extended','trend','ray','horizontal','vertical','brush','box','long','short','measure','stamp'].includes(a)){
  if(a==='stamp')armedStamp=el.textContent;
  newTool(a);return;
 }
 if(actions[a])actions[a](el);
}
Object.assign(actions,{
 zoom:()=>{if(active.geom){pick(tool==='zoomBox'?'cursor':'zoomBox');if(tool==='zoomBox')toast('Drag across the bars to zoom. Right-click the magnifier to restore.')}},undoZoom,
 menu:el=>pop([['theme',state.dark?'Light color theme':'Dark color theme'],['layouts','Manage layouts'],['watch','Watchlists'],['scripts','Script editor'],['optionChain','Options volume profile'],['rateCurve','U.S. yield curve'],['archiveWorkspace','Transfer layout'],['export','Import or export data'],['feed','Market data'],['help','Keyboard shortcuts'],['settings','Settings']],el),
 theme:toggleTheme,
 technical:()=>sidePanel('technical'),tree:()=>sidePanel('tree'),history:()=>sidePanel('history'),ideas:()=>sidePanel('ideas'),alerts:()=>sidePanel('alerts'),
 refreshSide:()=>sidePanel(side,false),backWatch:()=>sidePanel(''),
 sidebar:()=>{if(side||!panelVisible())return sidePanel('');document.body.classList.remove('show');if(innerWidth>860)document.body.classList.add('hide');$('#rail [data-act=sidebar]').classList.remove('active')},
 enlarge:()=>$('aside').classList.toggle('expanded'),
 detailMenu:el=>pop([['alert','Create alert'],['feed','Market data'],['tape','Order flow'],['technical','Technical summary']],el),
 saveNow:()=>{save();toast('Chart layout saved in this browser')},
 paper:()=>paper(),publish:()=>show('Publish chart','<p>Save a copy to share yourself. This local workspace does not post online.</p>'+button('Save chart image','png','primary')+button('Export data','csv')),
 quick:()=>{show('Quick search','<input id="lookup" placeholder="Search tools and commands"><div class="scroll" id="commands"></div>');
 const filter=()=>{$('#commands').innerHTML=Object.entries({optionChain:'Options volume profile',rateCurve:'US yield curve',scripts:'Script editor',symbols:'Symbol search',interval:'Time interval',indicators:'Indicators',alert:'Add alert',layouts:'Layouts',style:'Chart type',settings:'Chart settings',test:'Strategy Tester',screener:'Market screener',paper:'Paper trading',deep:'Load historical bars',tape:'Order flow',toggleFoot:'Volume footprint',footSettings:'Footprint settings',export:'Save or import data',theme:'Switch light / dark mode',goto:'Go to date',help:'Keyboard shortcuts'}).filter(([,t])=>t.toLowerCase().includes(val('lookup').toLowerCase())).map(([id,title])=>button(title,id,'choice')).join('')};
 $('#lookup').oninput=filter;filter();$('#lookup').focus();$('#lookup').onkeydown=e=>{if(e.key==='Enter')$('#commands button')?.click()}},
 goto:()=>{show('Go to date',field('datePicker','Date in '+state.zone,'','date')+button('Go to','findDate','primary'));},
 findDate:()=>{const p=active,rows=isFlow(p)?getFlowBars(p).map(b=>[b.time]):p.geom?.rows;if(!rows?.length||!val('datePicker'))return;
 const stamp=Date.parse(val('datePicker'))/1000-(state.zone==='UTC'?0:19800),index=rows.findIndex(b=>b[0]>=stamp);
 if(index<0||stamp+86400<rows[0][0])return toast('Date outside loaded history. Load more bars or change interval.');
 p.offset=Math.max(0,rows.length-index-Math.floor(p.geom.count/2));queue(p);closeBox()},
 presets:el=>pop([['templates','Indicator templates'],['classic','Volume only'],['original','EMA 20/50, Volume and RSI'],['clearStudies','Remove indicators'],['indicators','Manage indicators']],el),
 classic:()=>setStudies([{id:'VOL',uid:'vol',color:green,n:20}]),original:()=>setStudies(studyPreset()),clearStudies:()=>setStudies([]),
 patternOn:()=>editStudy(-1,'PAT'),fractals:()=>editStudy(-1,'FR'),
 magnet:()=>{state.magnet=!state.magnet;pick(tool);save()},stay:()=>{state.stay=!state.stay;pick(tool);save()},
 lock:()=>{state.lock=!state.lock;pick('cursor');save()},

 atLevel:()=>{if(state.lock)return;const a=[active.geom.rows.at(-1).time??active.geom.rows.at(-1)[0],lastPointer];saveDrawing(active,{tool:'horizontal',a,b:a,col:state.color})},
 pricedAlert:()=>{alertBox();if($('#target'))$('#target').value=+lastPointer.toPrecision(8)},
 help:()=>show('Keyboard shortcuts','<p>/ &nbsp; Symbol search<br>Alt + T &nbsp; Trend line<br>Alt + H &nbsp; Horizontal line<br>Alt + V &nbsp; Vertical line<br>Alt + A &nbsp; Alert<br>Shift + drag &nbsp; Measure temporarily<br>Ctrl + drag &nbsp; Duplicate drawing<br>Magnifier &nbsp; Drag to zoom, right-click to undo<br>Click drawing → Delete or Backspace<br>Ctrl + X / V &nbsp; Cut / paste drawing<br>Alt + Enter &nbsp; Maximize or restore chart<br>Ctrl + Z / Y &nbsp; Undo / redo drawing<br>Space &nbsp; Play or pause replay<br>Esc &nbsp; Return to crosshair</p><p>Drag on the chart to pan. Drag the right scale to stretch prices. Scroll to zoom, double-click to reset. Right-click the chart to add alerts or levels. Drag the watchlist edges to resize.</p>'+button('Market data','feed')+button('Preferences','settings'))
});
function setStudies(studies){active.cfg.legendHidden=false;active.cfg.studies=studies;save();queue(active);if(side==='tree')sidePanel(side,false)}
document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target))popup.hidden=true});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.cmd){popup.hidden=true;command(d.cmd,b)}
 if(d.fold){if(collapsed.has(d.fold))collapsed.delete(d.fold);else collapsed.add(d.fold);refreshList()}
 if(d.layer)editStudy(+d.layer);
 if(d.object!=null){
  if(state.lock)return toast('Unlock drawings first.');
  selectObject(active,drawingList(active)[+d.object]);styleObject();
 }
 if(d.folder||d.toggleObject!=null)toggleObjectGroup(d);
 if(d.studyEye!=null)toggleStudyVisibility(active,active.cfg.studies[+d.studyEye]);
 if(d.removeStudy!=null)closeIndicator(active,active.cfg.studies[+d.removeStudy]);
 if(d.dropdraw!=null)removeObject(false,drawingList(active)[+d.dropdraw]);
});
document.addEventListener('keydown',e=>{
 if(modal.open||e.target.matches('textarea,input,select'))return;
 if(e.key==='Escape')popup.hidden=true;
 if(e.altKey){let a=({t:'trend',v:'vertical',h:'horizontal',a:'alert'})[e.key.toLowerCase()];if(a){e.preventDefault();command(a)}}
 if(e.ctrlKey&&e.key==='y'){e.preventDefault();actions.redo()}
});
$('#rail [data-act=sidebar]').classList.toggle('active',panelVisible());

async function start(){
 try{let ticker=await request('/archive?s=ALL');for(let [s,q] of Object.entries(ticker))quotes['D:'+s]=q}catch{}
 pick(tool);rebuild();
 await Promise.all(['D','B','O','H'].filter(src=>src==='D'||[...list().keys,...panes.map(p=>p.cfg.key)].some(k=>k[0]===src)).map(markets));
 refreshList();details();trends();
 setInterval(()=>{
  status();details();refreshList();for(let p of panes)if(!p.replay)queue(p);
  for(let w of Object.values(sockets))if(w.last&&Date.now()-w.last>65000)w.close();
 },1000);
 setInterval(()=>{
  for(const src of ['D','B','O','H'])if([...list().keys,...panes.map(p=>p.cfg.key)].some(k=>k[0]===src))markets(src);
  for(const p of panes)if(!p.replay&&p.cfg.sec>=60&&p.cfg.key[0]!=='F'&&!p.fetching)load(p,true);
  trends();
 },30000);
}
window.addEventListener('resize',()=>{if(panes.length)chartGrid()});
initFlow();initJournal();initDrawingEdit();initPro();initLab();
start();
