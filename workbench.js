'use strict';
// All amounts are per underlying unit, in quote currency. A saved snapshot
// retains its own premiums, independent of subsequent exchange marks.
function expiryPayoff(legs,spot){
 return legs.reduce((sum,l)=>sum+l.sign*l.qty*(Math.max(0,(spot-l.strike)*(l.side==='C'?1:-1))-l.premium),0);
}
function optionRisk(legs){
 const strikes=[...new Set([0,...legs.map(l=>l.strike)])].sort((a,b)=>a-b);
 const values=strikes.map(x=>expiryPayoff(legs,x)),roots=new Set();
 const slope=legs.reduce((a,l)=>a+(l.side==='C'?l.qty*l.sign:0),0);
 for(let i=0;i<strikes.length;i++){
  const y=values[i],x=strikes[i],z=values[i+1];
  if(Math.abs(y)<1e-8)roots.add(x);
  if(y*z<0)roots.add(x-y*(strikes[i+1]-x)/(z-y));
 }
 if(slope*values.at(-1)<0)roots.add(strikes.at(-1)-values.at(-1)/slope);
 return {min:slope<0?-Infinity:Math.min(...values),max:slope>0?Infinity:Math.max(...values),
  roots:[...roots].sort((a,b)=>a-b),debit:legs.reduce((a,l)=>a+l.qty*l.sign*l.premium,0)};
}
function strategyBuilder(contracts,coin,expiry,spot){
 const options=contracts.filter(q=>q.mark>0).sort((a,b)=>a.strike-b.strike);
 if(!options.length)return toast('No available marks for this expiry.');
 const nearest=(side,target)=>options.filter(q=>q.side===side).sort((a,b)=>Math.abs(a.strike-target)-Math.abs(b.strike-target))[0];
 const reference=spot||options[Math.floor(options.length/2)].strike;
 const saved=state.optionStrategies??=[];
 const snapshot=options[0].ts;
 let legs=[],shownCoin=coin,shownDate=expiry,asOf=snapshot,anchor=reference;
 function add(q,sign=1){
  if(!q||legs.length>=12)return;
  legs.push({side:q.side,strike:q.strike,qty:1,sign,premium:q.mark});
 }
 function preset(type){
  legs=[];shownCoin=coin;shownDate=expiry;anchor=reference;asOf=snapshot;
  const c=nearest('C',anchor),p=nearest('P',anchor);
  if(type==='Long put')add(p);
  else if(type==='Straddle'){
   const pair=options.filter(q=>q.side==='C'&&options.some(t=>t.side==='P'&&t.strike===q.strike)).sort((a,b)=>Math.abs(a.strike-anchor)-Math.abs(b.strike-anchor))[0];
   if(pair){add(pair);add(nearest('P',pair.strike))}
  }else if(type==='Call spread'){
   const upper=options.find(q=>q.side==='C'&&q.strike>c?.strike);
   if(upper){add(c);add(upper,-1)}
  }else add(c);
  if(!legs.length)toast('Required strikes unavailable for this preset.');
  render();
 }
 show('Options strategy builder','<div class="row wrap"><label>Preset'+select('optionPreset',['Long call','Long put','Straddle','Call spread'])+'</label><label>Saved models<select id="savedModel"></select></label>'+button('Back to chain','optionChain')+'</div>'+
 '<div id="modelHeader"></div><div id="strategyLegs"></div><div id="modelActions" class="row wrap">'+button('＋ Call','addCall')+button('＋ Put','addPut')+button('Reset','resetModel')+'</div>'+
 '<div id="payoffBox"></div><div class="row wrap">'+field('modelName','Save snapshot as',coin+' '+expiry)+button('Save model','saveModel','primary')+button('Export CSV','modelCsv')+'</div>'+
 '<p>At expiry, per underlying unit in USD. Opening marks are editable. This simulation excludes fees, contract multipliers, liquidity and margin. No orders are sent.</p>',true);
 const panel=$('#strategyLegs'),output=$('#payoffBox');
 const refreshLibrary=()=>{$('#savedModel').innerHTML='<option value="">Choose…</option>'+saved.map((item,i)=>'<option value="'+i+'">'+esc(item.name)+'</option>').join('')};
 const valid=()=>legs.length&&legs.every(l=>Number.isFinite(l.qty)&&l.qty>0&&l.qty<=1e8&&Number.isFinite(l.premium)&&l.premium>=0&&l.premium<=1e12);
 function render(){
  const same=shownDate===expiry&&shownCoin===coin;
  $('#modelHeader').innerHTML='<h3>'+esc(shownCoin)+' · '+new Date(optionExpiry(shownDate)).toISOString().slice(0,10)+' · Snapshot '+date(asOf/1000)+'</h3>';
  for(const b of ['addCall','addPut'])$('[data-act='+b+']').disabled=!same||legs.length>=12;
  panel.innerHTML=legs.map((l,i)=>{
   const strikes=same?options.filter(q=>q.side===l.side).map(q=>q.strike):[];
   if(!strikes.includes(l.strike))strikes.push(l.strike);
   return '<div class="modelLeg"><label>'+(l.side==='C'?'Call':'Put')+select('legSign'+i,['Buy','Sell'],l.sign>0?'Buy':'Sell')+'</label><label>Strike'+select('legStrike'+i,strikes,l.strike)+'</label>'+
    field('legUnits'+i,'Units',l.qty,'number')+field('legMark'+i,'Premium',l.premium,'number')+'<button title="Remove leg" data-leg="'+i+'">×</button></div>';
  }).join('');
  legs.forEach((l,i)=>{
   $('#legSign'+i).onchange=e=>{l.sign=e.target.selectedIndex?-1:1;plot()};
   $('#legStrike'+i).onchange=e=>{l.strike=+e.target.value;l.premium=nearest(l.side,l.strike).mark;$('#legMark'+i).value=l.premium;plot()};
   $('#legUnits'+i).oninput=e=>{l.qty=e.target.valueAsNumber;plot()};
   $('#legMark'+i).oninput=e=>{l.premium=e.target.valueAsNumber;plot()};
  });
  panel.querySelectorAll('[data-leg]').forEach(b=>b.onclick=()=>{legs.splice(+b.dataset.leg,1);render()});plot();
 }
 function plot(){
  if(!valid()){output.textContent='Add a leg and enter positive units and a non-negative premium.';return}
  const risk=optionRisk(legs),prices=legs.map(l=>l.strike),lo=Math.max(0,Math.min(anchor,...prices)*.93),hi=Math.max(anchor,...prices)*1.07;
  const nodes=[lo,...new Set(prices),hi].sort((a,b)=>a-b),values=nodes.map(x=>expiryPayoff(legs,x));
  const bot=Math.min(0,...values),top=Math.max(0,...values);
  const x=v=>46+590*(v-lo)/(hi-lo),y=v=>18+138*(top-v)/(top-bot||1);
  const path=nodes.map((v,i)=>(i?'L':'M')+x(v)+','+y(values[i])).join(' ');
  const metric=(key,v)=>'<div><small>'+key+'</small><b>'+v+'</b></div>';
  output.innerHTML='<div class="payoffStats">'+metric(risk.debit>=0?'Net debit':'Net credit',fmt(Math.abs(risk.debit)))+
   metric('Best P&L',isFinite(risk.max)?fmt(risk.max):'Unbounded')+metric('Worst P&L',isFinite(risk.min)?fmt(risk.min):'Unbounded')+metric('Break-even',risk.roots.map(v=>fmt(v)).join(', ')||'—')+'</div>'+
   '<svg class="payoffPlot" viewBox="0 0 680 190" role="img" aria-label="Payoff at expiry"><defs><clipPath id="profitRegion"><rect width="680" height="'+y(0)+'"/></clipPath></defs>'+
   '<path d="M46 '+y(0)+' H636 M'+x(anchor)+' 10 V162" stroke="currentColor" stroke-opacity=".4" stroke-dasharray="4 4"/>'+
   '<path d="'+path+'" stroke="'+red+'" stroke-width="3" fill="none"/><path d="'+path+'" stroke="'+green+'" stroke-width="3" fill="none" clip-path="url(#profitRegion)"/>'+
   [lo,anchor,hi].map(v=>'<text x="'+x(v)+'" y="181" text-anchor="middle" fill="currentColor" font-size="12">'+fmt(v)+'</text>').join('')+
   '<circle id="spotPoint" r="4" fill="#2962ff"/></svg><div id="spotScenario"></div><input id="spotSlider" aria-label="Expiry scenario price" type="range" min="'+lo+'" max="'+hi+'" value="'+anchor+'" step="any">';
  const input=$('#spotSlider');
  input.oninput=()=>{
   const px=+input.value,result=expiryPayoff(legs,px),marker=$('#spotPoint');
   marker.setAttribute('cx',x(px));marker.setAttribute('cy',y(result));
   $('#spotScenario').textContent='At '+fmt(px)+' USD · Expiry P&L '+signedPrice(result)+' USD';
  };input.oninput();
 }
 $('#optionPreset').onchange=e=>preset(e.target.value);
 $('#savedModel').onchange=e=>{
  const model=saved[e.target.value];if(!model)return;
  legs=structuredClone(model.legs);asOf=model.asOf;shownCoin=model.coin;shownDate=model.expiry;anchor=model.anchor;$('#modelName').value=model.name;render();
 };
 $('[data-act=addCall]').onclick=()=>{add(nearest('C',anchor));render()};
 $('[data-act=addPut]').onclick=()=>{add(nearest('P',anchor));render()};
 $('[data-act=resetModel]').onclick=()=>preset(val('optionPreset'));
 $('[data-act=saveModel]').onclick=()=>{
  const name=val('modelName').slice(0,65);if(!name||!valid())return toast('Use a valid name and legs.');
  if(saved.some(x=>x.name===name))return toast('Choose another name for this snapshot.');
  saved.push({name,asOf,coin:shownCoin,expiry:shownDate,anchor,legs:structuredClone(legs)});save();refreshLibrary();toast('Saved in this browser.');
 };
 $('[data-act=modelCsv]').onclick=()=>{
  if(valid())download('options-model.csv','underlying,expiry,option,strike,side,units,premium_usd\n'+legs.map(l=>[shownCoin,shownDate,l.side,l.strike,l.sign>0?'Buy':'Sell',l.qty,l.premium].join(',')).join('\n'));
 };
 refreshLibrary();preset('Long call');
}

function studyPoints(rows,from,to){
 const candles=[];
 let sumPV=0,sumV=0;
 for(let i=0;i<rows.length;i++){
  const r=rows[i],regular=Array.isArray(r),time=regular?r[0]:r.time;
  if(time<from)continue;
  if(time>to)break;
  const [o,h,l,c,v]=regular?r.slice(1,6):[r.o,r.h,r.l,r.c,r.total];
  if(regular){sumPV+=((h+l+c)/3)*v;sumV+=v}
  else if(!r.estimate&&!r.priceOnly){for(const [,price,size] of r.prints){sumPV+=price*size;sumV+=size}}
  candles.push({i,time,o,h,l,c,v,regular,raw:r,vwap:sumV?sumPV/sumV:null});
 }
 return candles;
}
function rangeBins(bars,count=32){
 const tradeOnly=!bars[0]?.regular;
 let lo=Infinity,hi=-Infinity;
 for(const b of bars){
  if(tradeOnly&&(b.raw.estimate||b.raw.priceOnly))continue;
  if(!(b.v>0))continue;
  hi=Math.max(hi,b.h);lo=Math.min(lo,b.l);
 }
 if(!Number.isFinite(lo))return null;
 if(hi===lo){const pad=Math.abs(hi)*.0001||1;hi+=pad;lo-=pad;count=1}
 const span=(hi-lo)/count,bin=p=>Math.min(count-1,Math.max(0,Math.floor((p-lo)/span)));
 const cells=Array.from({length:count},()=>[0,0]);
 for(const b of bars){
  if(tradeOnly){
   if(b.raw.estimate||b.raw.priceOnly)continue;
   for(const [,px,size,buy] of b.raw.prints)cells[bin(px)][+buy]+=size;
  }else{
   const start=bin(b.l),end=bin(b.h);
   for(let j=start;j<=end;j++)cells[j][+(b.c>=b.o)]+=b.v/(end-start+1);
  }
 }
 let poc=0,total=0;
 for(let j=0;j<count;j++){const volume=cells[j][0]+cells[j][1];total+=volume;if(volume>cells[poc][0]+cells[poc][1])poc=j}
 return {lo,hi,span,cells,poc,total};
}
function regressionBand(bars){
 const n=bars.length,mid=(n-1)/2,mean=bars.reduce((a,b)=>a+b.c,0)/n;
 let sum=0,den=0;
 bars.forEach((b,i)=>{sum+=(i-mid)*(b.c-mean);den+=(i-mid)**2});
 const slope=den?sum/den:0,first=mean-mid*slope;
 const deviation=Math.sqrt(bars.reduce((a,b,i)=>a+(b.c-first-i*slope)**2,0)/n);
 return {first,last:first+(n-1)*slope,deviation};
}
function drawRangeStudy(p,obj,ctx,line,rect,text){
 const g=p.geom,from=Math.min(obj.a[0],obj.b[0]),to=Math.max(obj.a[0],obj.b[0]),isAnchor=obj.tool==='avwap';
 const list=studyPoints(g.rows,from,isAnchor?Infinity:to);
 if(!list.length)return;
 const x=g.tx,y=g.y,left=x(list[0].time),right=x(list.at(-1).time),color=obj.col;
 if(right<0||left>g.right)return;
 for(const t of isAnchor?[left]:[left,right])line(t,g.top||0,t,g.base,color+'99',1,[3,4]);
 const label=(msg,yy)=>text(msg,Math.max(6,left+5),clamp(yy,(g.top||0)+14,g.base-12),color,11,'left',600);
 if(isAnchor){
  let prev;
  for(const b of list){
   if(b.vwap!=null&&prev)line(x(prev.time),y(prev.vwap),x(b.time),y(b.vwap),color,2);
   if(b.vwap!=null)prev=b;
  }
  if(prev)label('AVWAP '+fmt(prev.vwap)+(isFlow(p)?' · prints':' · HLC3'),y(prev.vwap)-12);
  else label('No observed volume',g.base/2);
 }else if(obj.tool==='regression'){
  const {first,last,deviation}=regressionBand(list);
  for(const k of [-2,0,2])line(left,y(first+k*deviation),right,y(last+k*deviation),color,k?1:1.8,k?[6,4]:[]);
  label('Regression ±2σ',y(first+2*deviation)-10);
 }else{
  const hist=rangeBins(list);
  if(!hist)return label('No observed volume',g.base/2);
  const {lo,hi,span,cells,poc}=hist,width=Math.min((right-left)*.62,220)/(cells[poc][0]+cells[poc][1]||1);
  cells.forEach(([sell,buy],i)=>{
   const yy=y(lo+i*span),delta=y(lo+(i+1)*span)-yy;
   rect(left,yy,buy*width,delta,green+'73');rect(left+buy*width,yy,sell*width,delta,red+'73');
  });
  const point=lo+span*(poc+.5);
  line(left,y(point),right,y(point),color,1.6);
  label('POC '+fmt(point)+(isFlow(p)?' · prints':' · estimate'),y(hi)-10);
 }
}
function zoomSelection(p,a,b){
 const g=p.geom,first=g.closest(a.x),last=g.closest(b.x),min=isFlow(p)?1:Math.min(10,g.rows.length);
 const count=Math.max(min,Math.abs(last-first)+1);
 p.previousRange={count:p.cfg.count,offset:p.offset,space:p.space,shift:p.shift,zoom:p.zoom};
 p.cfg.count=Math.min(isFlow(p)?300:50000,count);
 p.offset=Math.max(0,g.rows.length-1-Math.max(first,last));p.space=0;p.shift=0;p.zoom=1;
 pick('cursor');queue(p);afterRange(p);save();
}
function undoZoom(){
 const p=active,data=p.previousRange;
 if(!data)return resetView(p);
 p.cfg.count=data.count;p.offset=data.offset;p.space=data.space;p.shift=data.shift;p.zoom=data.zoom;
 delete p.previousRange;queue(p);afterRange(p);save();
}
