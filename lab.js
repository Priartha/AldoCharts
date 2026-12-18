'use strict';
// Restricted expression interpreter. No eval, JS imports, dynamic properties or network primitives.
function compileStudy(code,rows){
 if(code.length>4000)throw Error('Limit the script to 4,000 characters.');
 const env=new Map(),plots=[],many=v=>Array.isArray(v)?v:rows.map(()=>v);
 ['open','high','low','close','volume'].forEach((name,i)=>env.set(name,rows.map(r=>r[i+1])));
 env.set('hl2',rows.map(r=>(r[2]+r[3])/2));env.set('hlc3',rows.map(r=>(r[2]+r[3]+r[4])/3));
 const prec={or:1,and:2,'==':3,'!=':3,'>':4,'<':4,'>=':4,'<=':4,'+':5,'-':5,'*':6,'/':6};
 function binary(a,b,op){
  const fn={'+':(x,y)=>x+y,'-':(x,y)=>x-y,'*':(x,y)=>x*y,'/':(x,y)=>y?x/y:null,
   '>':(x,y)=>+(x>y),'<':(x,y)=>+(x<y),'>=':(x,y)=>+(x>=y),'<=':(x,y)=>+(x<=y),
   '==':(x,y)=>+(x===y),'!=':(x,y)=>+(x!==y),and:(x,y)=>+(!!x&&!!y),or:(x,y)=>+(!!x||!!y)}[op];
  if(typeof a==='number'&&typeof b==='number')return fn(a,b);
  return combine(many(a),many(b),fn);
 }
 let calls=0;
 function invoke(id,args){
  if(++calls>36)throw Error('Use up to 36 function calls.');
  const a=many(args[0]),b=many(args[1]),n=args[1];
  if(id==='plot'&&args.length===1){plots.push(a);return a}
  if(id==='math.abs'&&args.length===1)return a.map(x=>x==null?null:Math.abs(x));
  if(id==='ta.atr'&&args.length===1&&Number.isInteger(args[0])&&args[0]>0&&args[0]<=500)return study(rows,'ATR',args[0])[0];
  if(args.length!==2)throw Error('Check arguments for '+id);
  if(id==='ta.crossover'||id==='ta.crossunder'){
   const sign=id==='ta.crossover'?1:-1;
   return a.map((x,i)=>+(i>0&&[x,b[i],a[i-1],b[i-1]].every(Number.isFinite)&&(x-b[i])*sign>0&&(a[i-1]-b[i-1])*sign<=0));
  }
  if(id==='math.min'||id==='math.max')return combine(a,b,id==='math.min'?Math.min:Math.max);
  if(!(Number.isInteger(n)&&n>0&&n<=500))throw Error('Use a period from 1 to 500.');
  if(id==='ta.ema')return ema(a,n);
  if(id==='ta.sma')return average(a,n);
  if(id==='ta.rma')return rma(a,n);
  if(id==='ta.change')return change(a,n);
  if(id==='ta.rsi')return study(rows,'RSI',n,a)[0];
  if(id==='ta.highest'||id==='ta.lowest'){
   const high=id==='ta.highest',q=[];
   return a.map((x,i)=>{
    if(x==null){q.length=0;return null}
    while(q.length&&q[0]<=i-n)q.shift();
    while(q.length&&(high?x>=a[q.at(-1)]:x<=a[q.at(-1)]))q.pop();
    q.push(i);return i<n-1?null:a[q[0]];
   });
  }
  throw Error('Unsupported function '+id);
 }
 let lineNo=0,budget=0;
 for(const raw of code.split('\n')){
  lineNo++;
  const line=raw.split('//')[0].trim();
  if(!line||/^(indicator|strategy)\(.*\)$/.test(line))continue;
  try{
   const tokens=line.match(/(?:\d+\.?\d*|\.\d+)|[A-Za-z_][A-Za-z_0-9.]*|[<>!=]=|\S/g)||[];
   if((budget+=tokens.length)>350)throw Error('Expression limit reached.');
   let i=0;
   function take(t){if(tokens[i++]!==t)throw Error('Expected '+t)}
   function expression(min=0){
    const key=tokens[i++];let v;
    if(key==='('){v=expression();take(')')}
    else if(key==='-')v=binary(0,expression(7),'-');
    else if(key==='not')v=binary(expression(7),0,'==');
    else if(Number.isFinite(Number(key)))v=+key;
    else if(tokens[i]==='('){
     i++;const args=[];
     if(tokens[i]!==')'){args.push(expression());while(tokens[i]===','){i++;args.push(expression())}}
     take(')');v=invoke(key,args);
    }else if(env.has(key))v=env.get(key);
    else throw Error('Unknown name '+(key||'at end of expression'));
    if(tokens[i]==='['){
     i++;const n=Number(tokens[i++]);take(']');
     if(!Number.isInteger(n)||n<0||n>5000)throw Error('Invalid lookback.');
     const a=many(v);v=a.map((_,j)=>a[j-n]??null);
    }
    while(Object.hasOwn(prec,tokens[i])&&prec[tokens[i]]>=min){
     const op=tokens[i++];v=binary(v,expression(prec[op]+1),op);
    }
    return v;
   }
   const name=tokens[1]==='='?tokens[0]:null;
   if(name)i=2;
   const result=expression();
   if(i!==tokens.length)throw Error('Unexpected '+tokens[i]);
   if(name)env.set(name,result);
  }catch(err){throw Error('Line '+lineNo+' · '+err.message)}
 }
 if(!plots.length||plots.length>6)throw Error('Add one to six plot(series) lines.');
 return {plots,entry:env.has('entry')?many(env.get('entry')):null,exit:env.has('exit')?many(env.get('exit')):null};
}
function scriptStats(rows,entry,exit,fee){
 let eq=10000,peak=eq,dd=0,buy=0,wins=0,trades=0;
 for(let i=0;i<rows.length-1;i++){
  const fill=rows[i+1][1];
  if(!(fill>0))throw Error('Use positive price history.');
  if(!buy&&entry[i])buy=fill;
  else if(buy&&exit[i]){
   const diff=(fill/buy)*(1-fee/100)/(1+fee/100)-1;
   eq*=1+diff;trades++;if(diff>0)wins++;
   peak=Math.max(peak,eq);dd=Math.max(dd,1-eq/peak);buy=0;
  }
 }
 return {eq,dd,trades,wins};
}
const labExamples=[
 ['EMA cross','fast = ta.ema(close, 9)\nslow = ta.ema(close, 21)\nplot(fast)\nplot(slow)\nentry = ta.crossover(fast, slow)\nexit = ta.crossunder(fast, slow)'],
 ['Price channel','ceiling = ta.highest(high, 20)\nfloor = ta.lowest(low, 20)\nplot(ceiling)\nplot(floor)\nentry = close > ceiling[1]\nexit = close < floor[1]'],
 ['RSI reversal','score = ta.rsi(close, 14)\nplot(ta.sma(close, 20))\nentry = ta.crossover(score, 30)\nexit = ta.crossunder(score, 70)']
];
function openLab(index=-1){
 const original=active.cfg.studies[index],edit=original?.id==='Formula',lib=state.scripts??=[];
 const selected=edit?original:lib.at(-1);
 const code=selected?.code||labExamples[0][1],title=selected?.title||labExamples[0][0];
 show('Script editor','<div class="row">'+field('scriptTitle','Name',title)+'<label>Library<select id="scriptList"><option value="">Open…</option>'+
 [...labExamples,...lib.map(x=>[x.title,x.code])].map(([name],i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('')+'</select></label></div>'+
 '<textarea id="scriptText" spellcheck="false" aria-label="Script" maxlength="4000">'+esc(code)+'</textarea>'+
 '<div class="row wrap">'+button(edit?'Update chart':'Add to chart','applyCode','primary')+button('Save','saveCode')+button('Backtest','simulateCode')+button('Scan watchlist','scanCode')+button('Export','exportCode')+(edit?button('Remove','removeCode'):'')+'</div>'+
 '<div id="labOut"></div><details><summary>Supported syntax and assumptions</summary><p>Local expression language with a subset of Pine syntax. Use OHLCV names, hl2, hlc3, arithmetic, comparisons, and, or, not, historical offsets, assignments and plot(series). Supported ta functions include ema, sma, rma, rsi, atr, change, highest, lowest, crossover and crossunder. Use math.abs, math.min or math.max. Headers and comments are ignored. Use entry and exit for long-only simulations and watchlist signals.</p><p>Backtests use 10,000 starting equity, next-open fills and 0.05% per side. They omit open trades, slippage and funding. Scans use up to 1,000 recent source bars per symbol and can include incomplete bars. Results are historical or snapshot calculations.</p></details>',true);
 const out=$('#labOut'),editor=$('#scriptText'),name=$('#scriptTitle');
 $('#scriptList').onchange=e=>{
  if(!e.target.value)return;
  const [t,c]=[...labExamples,...lib.map(x=>[x.title,x.code])][+e.target.value];name.value=t;editor.value=c;out.replaceChildren();
 };
 editor.onkeydown=e=>{if(e.ctrlKey&&e.key==='Enter')$('[data-act=applyCode]').click()};
 const run=fn=>()=>{
  try{
   const p=active,rows=p.rows.slice(0,p.replay||p.rows.length);
   const result=compileStudy(editor.value,rows);
   const item={title:name.value.trim().slice(0,60)||'My script',code:editor.value};
   fn(p,rows,item,result);
  }catch(err){out.textContent=err.message}
 };
 $('[data-act=saveCode]').onclick=run((p,r,item)=>{
  const i=lib.findIndex(x=>x.title===item.title);if(i<0)lib.push(item);else lib[i]=item;
  save();out.textContent='Saved in this browser.';
 });
 $('[data-act=applyCode]').onclick=run((p,r,item)=>{
  const obj={...item,id:'Formula',uid:original?.uid||crypto.randomUUID(),n:1,color:'#2962ff'};
  if(edit)p.cfg.studies[index]=obj;else p.cfg.studies.push(obj);
  p.cfg.legendHidden=false;
  if(isFlow(p))switchFlow(p);
  queue(p);save();closeBox();
 });
 if(edit)$('[data-act=removeCode]').onclick=()=>{closeBox();closeIndicator(active,original)};
 $('[data-act=exportCode]').onclick=()=>download('aldo-study.txt',editor.value);
 $('[data-act=simulateCode]').onclick=run((p,rows,item,result)=>{
  if(!result.entry||!result.exit||p.cfg.spread||rows.length<3)throw Error('Use a single chart with entry and exit expressions.');
  const v=scriptStats(rows,result.entry,result.exit,.05);
  out.textContent=rows.length+' bars · '+v.trades+' closed trades · '+v.wins+' wins · '+fmt(v.eq)+' ending equity · '+(v.dd*100).toFixed(2)+'% maximum closed drawdown';
 });
 $('[data-act=scanCode]').onclick=run(async(p,rows,item,values)=>{
  const sec=p.cfg.sec;
  if(!values.entry||sec<60){out.textContent='Use an entry expression and a chart interval of one minute or longer.';return}
  out.replaceChildren();const keys=list().keys.slice();
  for(const key of keys){
   if(!out.isConnected||!modal.open)return;
   let result='Unavailable';
   try{
    const u=monthsOf(sec)?1440:baseUnit(key,sec);
    const raw=key[0]==='F'?files[key]:await request('/bars'+params(key,u));
    const bars=normalize(raw.rows,raw.unit||u,sec),v=compileStudy(item.code,bars).entry;
    if(v.length)result=(v.at(-1)?'Match':'No match')+' · '+date(bars.at(-1)[0]);
   }catch{}
   const line=document.createElement('button');line.className='choice';line.textContent=labelFor(key)+' · '+result;
   line.onclick=()=>choose(key);out.append(line);
  }
 });
}
function initLab(){
 $('#scriptDock').onclick=()=>openLab();
}

// Local spreadsheet export using inline strings and uncompressed ZIP records.
function reportZip(files){
 const encode=new TextEncoder(),entries=[],blocks=[];
 const header=(...parts)=>{
  const bytes=new Uint8Array(parts.reduce((n,[size])=>n+size,0));let i=0;
  for(const [size,n] of parts)for(let j=0;j<size;j++)bytes[i++]=(n>>>(8*j))&255;
  return bytes;
 };
 const table=Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=(n>>>1)^(n&1?0xedb88320:0);return n});
 let offset=0;
 for(const [path,content] of Object.entries(files)){
  const name=encode.encode(path),data=encode.encode(content);
  let crc=-1;for(const b of data)crc=(crc>>>8)^table[(crc^b)&255];
  const info=[[2,20],[2,0],[2,0],[2,0],[2,33],[4,~crc],[4,data.length],[4,data.length],[2,name.length],[2,0]];
  const head=header([4,0x04034b50],...info);
  blocks.push(head,name,data);
  entries.push(header([4,0x02014b50],[2,20],...info,[2,0],[2,0],[2,0],[4,0],[4,offset]),name);
  offset+=head.length+name.length+data.length;
 }
 const count=entries.length/2;
 return new Blob([...blocks,...entries,header([4,0x06054b50],[4,0],[2,count],[2,count],[4,entries.reduce((n,a)=>n+a.length,0)],[4,offset],[2,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function reportBook(summary,history){
 const ns='http://schemas.openxmlformats.org/',r=ns+'officeDocument/2006/relationships',s=ns+'spreadsheetml/2006/main';
 const xml=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
 const sheet=rows=>'<worksheet xmlns="'+s+'"><cols><col min="1" max="2" width="28" customWidth="1"/><col min="3" max="9" width="18" customWidth="1"/></cols><sheetData>'+
  rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((x,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" '+(Number.isFinite(x)?'t="n"><v>'+x+'</v>':'t="inlineStr"><is><t>'+xml(x)+'</t></is>')+'</c>').join('')+'</row>').join('')+'</sheetData></worksheet>';
 const rels=items=>'<Relationships xmlns="'+ns+'package/2006/relationships">'+items.map(([kind,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+r+'/'+kind+'" Target="'+path+'"/>').join('')+'</Relationships>';
 const iso=t=>new Date(t*1000).toISOString();
 return reportZip({
  '[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+['workbook','worksheets/sheet1','worksheets/sheet2'].map((name,i)=>'<Override PartName="/xl/'+name+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+(i?'worksheet':'sheet.main')+'+xml"/>').join('')+'</Types>',
  '_rels/.rels':rels([['officeDocument','xl/workbook.xml']]),
  'xl/workbook.xml':'<workbook xmlns="'+s+'" xmlns:r="'+r+'"><sheets><sheet name="Summary" sheetId="1" r:id="rId1"/><sheet name="Trades" sheetId="2" r:id="rId2"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':rels([['worksheet','worksheets/sheet1.xml'],['worksheet','worksheets/sheet2.xml']]),
  'xl/worksheets/sheet1.xml':sheet(summary),
  'xl/worksheets/sheet2.xml':sheet([['Entry UTC','Exit UTC','Side','Entry price','Exit price','Net P&L','Closing equity','Favorable (%)','Adverse (%)'],...history.map(t=>[iso(t.t),iso(t.end),t.dir>0?'Long':'Short',t.p,t.price,t.pnl,t.equity,t.mfe??'',t.mae??''])])
 });
}
function tradeMetrics(h){
 let gains=0,loss=0,wins=0,time=0;
 for(const t of h){
  if(t.pnl>0){gains+=t.pnl;wins++}else loss-=t.pnl;
  time+=t.end-t.t;
 }
 return [['Profit factor',loss?gains/loss:'—'],['Mean net P&L',h.length?(gains-loss)/h.length:'—'],['Mean hold (minutes)',h.length?time/60/h.length:'—'],['Gross wins',gains],['Gross losses',loss],['Win rate (%)',h.length?100*wins/h.length:'—']];
}
function customTemplates(){
 const items=state.templates??=[];
 show('Indicator templates',field('presetName','Template name','')+button('Save studies on chart','storeTemplate','primary')+
  '<p>Applying a template replaces the current chart’s studies and their settings.</p>'+
  items.map(({name,studies},i)=>'<div class="row"><button class="choice" data-use-template="'+i+'">'+esc(name)+'<small>'+studies.length+' studies</small></button><button data-erase-template="'+i+'" title="Remove template">×</button></div>').join(''));
 $('[data-act=storeTemplate]').onclick=()=>{
  const name=val('presetName').trim();if(!name||items.some(x=>x.name===name))return toast('Choose a new template name.');
  items.push({name,studies:structuredClone(active.cfg.studies)});save();customTemplates();
 };
 body.querySelectorAll('[data-use-template]').forEach(b=>b.onclick=()=>{setStudies(structuredClone(items[b.dataset.useTemplate].studies));closeBox()});
 body.querySelectorAll('[data-erase-template]').forEach(b=>b.onclick=()=>{items.splice(+b.dataset.eraseTemplate,1);save();customTemplates()});
}

const flagColors=['','#f23645','#ff9800','#e7bd00','#089981','#2962ff','#9c56e3','#ed68ab'];
const flagNames=['Unflagged','Red','Orange','Yellow','Green','Blue','Purple','Pink'];
function markSymbol(key){
 show('Flag '+labelFor(key),'<div class="row wrap">'+flagNames.map((name,i)=>'<button data-flag="'+i+'"><b style="color:'+flagColors[i]+'">⚑</b> '+name+'</button>').join('')+'</div>');
 body.querySelectorAll('[data-flag]').forEach(b=>b.onclick=()=>{
  (state.flags??={})[key]=+b.dataset.flag;save();refreshList();closeBox();
 });
}
function listTransfer(){
 body.insertAdjacentHTML('beforeend','<h3>Transfer watchlist</h3>'+button('Export watchlist','exportWatch')+
  '<label>Import a new list<input type="file" id="loadWatch" accept=".csv,.txt"></label><p>Use one market key per row, such as D:BTCUSD, B:ETHUSDT or Y:INFY.NS. The optional second column stores the flag number (0–7). Up to 300 markets per import. Local files are omitted.</p>');
 $('[data-act=exportWatch]').onclick=()=>download('aldo-watchlist.csv','market,flag\n'+list().keys.filter(k=>k[0]!=='F').map(k=>k+','+(state.flags?.[k]||0)).join('\n'));
 $('#loadWatch').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  if(file.size>65536)return toast('Choose a smaller watchlist.');
  const rows=(await file.text()).trim().toUpperCase().split(/\r?\n/).filter(x=>x!=='MARKET,FLAG').map(x=>x.trim().split(','));
  if(!rows.length||rows.length>300||rows.some(([key,n,...rest])=>!(/^[BDOHY]:[A-Z0-9^=.&_-]{1,48}$/).test(key)||rest.length||n!=null&&!/^[0-7]$/.test(n)))return toast('Check the market codes, flags and file length.');
  for(const [key,n] of rows)if(n!=null)(state.flags??={})[key]=+n;
  state.lists.push({name:file.name.slice(0,60),keys:[...new Set(rows.map(([k])=>k))]});changeList(state.lists.length-1);
 };
}
function screenControls(render,exportResults){
 const saved=state.screens??=[],host=$('#results');
 host.insertAdjacentHTML('beforebegin','<div class="row wrap screenTools">'+
  select('viewMode',['Table','Heatmap'])+select('flagFilter',['All flags',...flagNames])+
  select('screenRefresh',['Manual','10 seconds','1 minute'])+button('Refresh','reloadScreen')+button('CSV','saveScan')+
  '</div><div class="row wrap screenTools">'+select('savedScreens',['Saved screens',...saved.map(s=>s.name)])+
  '<input id="screenName" placeholder="Screen name">'+button('Save','saveScreen')+button('Remove','removeScreen')+'</div>');
 const inputs=['screenSource','filter','screenSort','viewMode','flagFilter','screenRefresh'];
 const selectSaved=$('#savedScreens');
 selectSaved.onchange=()=>{
  const item=saved[selectSaved.selectedIndex-1];if(!item)return;
  for(const id of inputs)$('#'+id).value=item[id];
  $('#screenName').value=item.name;$('#screenSource').onchange();schedule();
 };
 $('[data-act=saveScreen]').onclick=()=>{
  const name=val('screenName').trim();if(!name)return toast('Enter a screen name.');
  const item={name,...Object.fromEntries(inputs.map(id=>[id,val(id)]))},i=saved.findIndex(v=>v.name===name);
  if(i<0){saved.push(item);selectSaved.add(new Option(name))}else saved[i]=item;
  selectSaved.selectedIndex=saved.indexOf(item)+1;save();toast('Screen saved.');
 };
 $('[data-act=removeScreen]').onclick=()=>{
  const i=selectSaved.selectedIndex;if(!i)return;
  saved.splice(i-1,1);selectSaved.remove(i);selectSaved.selectedIndex=0;save();
 };
 $('[data-act=saveScan]').onclick=exportResults;
 $('#viewMode').onchange=$('#flagFilter').onchange=render;
 $('[data-act=reloadScreen]').onclick=()=>$('#screenSource').onchange();
 let timer;
 function schedule(){
  clearTimeout(timer);
  const delay=[0,10000,60000][$('#screenRefresh').selectedIndex];
  if(delay)timer=setTimeout(async()=>{
   if(!host.isConnected||!modal.open)return;
   await $('#screenSource').onchange();
   if(host.isConnected&&modal.open)schedule();
  },delay);
 }
 $('#screenRefresh').onchange=schedule;
}

// Read frozen, non-overlapping slices of the local recorder. A completed
// signal is filled by the first available execution in the following bar.
async function recordedTestRows(k,sec,from,to,host,current=()=>true){
 const pages=[];let end=to,count=0,truncated=false;
 for(let i=0;i<15;i++){
  if(!modal.open||!host.isConnected||!current())return null;
  const page=await request('/recorded'+params(k,1)+'&end='+end);
  if(!current()||!modal.open||!host.isConnected)return null;
  if(!page.rows.length)break;
  const cursor=Math.floor(page.rows[0][0]);
  if(cursor>=end)throw Error('The recorder did not advance.');
  const rows=page.rows.filter(t=>t[0]>=from&&t[0]<end&&validPrint(t));
  count+=rows.length;pages.push(rows);
  host.textContent='Reading saved executions · '+count.toLocaleString();
  end=cursor;
  if(end<=from||end<=Math.floor(page.first))break;
  if(i===14)truncated=true;
 }
 const trades=pages.reverse().flat();
 const rows=groupPrints(trades,sec).map(b=>[b.time,b.o,b.h,b.l,b.c,b.total,b.prints[0][0]/1000]);
 return {rows,count,truncated};
}
function testGaps(rows,sec){
 let count=0;
 if(sec>0)for(let i=1;i<rows.length;i++)if(rows[i][0]>closeTime(rows[i-1][0],sec)+.001)count++;
 return count;
}
