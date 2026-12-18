'use strict';
const green='#089981',red='#f23645',purple='#9061de';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function steps(raw){
 const exp=10**Math.floor(Math.log10(raw||1)),x=raw/exp;
 return (x<=1?1:x<=2?2:x<=2.5?2.5:x<=5?5:10)*exp;
}
function draw(p){
 const cv=p.cv;if(!cv?.isConnected)return;
 const controls=[];
 const W=cv.clientWidth,H=cv.clientHeight,d=devicePixelRatio||1;
 if(!W||!H)return;
 if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
 const ctx=cv.getContext('2d'),bg=state.dark?'#131722':'#ffffff',ink=state.dark?'#d1d4dc':'#131722',grid=state.dark?'#30333f':'#e7e7e7',muted=ink;
 cv.parentElement.classList.toggle('flow-pane',isFlow(p));
 ctx.setTransform(d,0,0,d,0,0);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 if(isFlow(p)){renderFlow(p,ctx,W,H);return}
 quoteBox(p);cv.parentElement.querySelector('.brand').hidden=W<410;
 let data=p.rows||[],total=p.replay||data.length;
 const cfg=p.cfg,compact=W<620||H<415;
 if(!data.length){p.geom=null;studyButtons(p,[]);cv.nextElementSibling.textContent=p.error||'Loading history…';return}
 let rows=data.slice(0,total);
 try{rows=priceBars(rows,cfg.style,cfg.size)}catch(e){p.geom=null;cv.nextElementSibling.textContent=e.message;return}
 if(!rows.length){p.geom=null;cv.nextElementSibling.textContent='No complete bars. Reduce the brick size.';return}
 cv.nextElementSibling.textContent=p.warning||'';
 const text=(s,x,y,c=muted,size=12,align='left',bold=400)=>{
  ctx.textBaseline='middle';ctx.font=bold+' '+size+'px "Segoe UI",Arial,sans-serif';ctx.textAlign=align;ctx.fillStyle=c;ctx.fillText(s,x,y);return ctx.measureText(s).width;
 };
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 function line(x,y,a,b,c,width=1,dash=[]){
  ctx.beginPath();ctx.setLineDash(dash);ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke();ctx.setLineDash([]);
 }
 function tag(s,x,y,color,fg='#081411',width=0){
  ctx.font='600 11px Segoe UI,Arial';let w=width||ctx.measureText(s).width+14;
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y-10,w,20,3);ctx.fill();text(s,x+w/2,y,fg,11,'center',600);
 }
 const right=W-(compact?66:80),bottom=H-28;
 const count=Math.min(rows.length,Math.max(10,Math.round(cfg.count||right/6.3)));
 p.offset=clamp(p.offset||0,0,rows.length-count);
 const end=rows.length-p.offset,start=end-count,visible=rows.slice(start,end);
 let indicators=cfg.studies.filter(x=>!x.off),subs=indicators.filter(x=>oscillators[x.id]);
 const subH=subs.length?Math.min(bottom*(cfg.subSize||(compact?.19:.203)),bottom*.65/subs.length):0,base=bottom-subH*subs.length;
 const step=right/(count+Math.max(2,Math.round(count*.075))),space=(p.space||0)*right,x=i=>(i-start+.55)*step-space;
 const closest=u=>clamp(Math.round((u+space)/step+start-.55),0,rows.length-1);
 let top=Math.max(...visible.map(b=>b[2])),low=Math.min(...visible.map(b=>b[3]));
 // Reuse studies during pan and crosshair movement. Refresh on edits, ticks or replay.
 const signature=JSON.stringify([total,rows.at(-1),rows[0][0],cfg.style,cfg.size,indicators]);
 if(p.seriesSignature!==signature||p.seriesRows!==data||p.revision!==p.seriesRev){
  const maps=new Map();
  p.series=indicators.map(s=>{
   const source=maps.get(s.source);
   let result=s.id==='Formula'?compileStudy(s.code,rows).plots:s.source&&!source?[]:study(rows,s.id,s.n,source);
   maps.set(s.uid,result[0]);return result;
  });
  p.seriesSignature=signature;p.seriesRows=data;p.seriesRev=p.revision;
 }
 const arrays=p.series;
 indicators.forEach((s,j)=>{
  if(!oscillators[s.id]&&!special.includes(s.id))for(const series of arrays[j])for(let i=start;i<end;i++){let v=series[i];if(Number.isFinite(v)){low=Math.min(low,v);top=Math.max(top,v)}}
 });
 let comp;
 if(p.other?.length){
  const m=new Map(p.other.map(b=>[b[0],b[4]]));let factor;
  comp=rows.map(([t,,,,c],i)=>{let v=m.get(t);if(i<start||!v)return null;factor??=c/v;return v*factor});
  for(const v of comp.slice(start,end))if(v!=null){top=Math.max(top,v);low=Math.min(low,v)}
 }
 const log=cfg.log&&low>0,tr=v=>log?Math.log(v):v,inv=v=>log?Math.exp(v):v;
 const span=(tr(top)-tr(low))||Math.abs(tr(top))*.005||1;
 const pad=compact?.28:Math.max(.12,95/base), mid=tr(low)+span*.5+(p.shift||0)*span*(1.12+pad)*(p.zoom||1);
 const upper=mid+span*(.5+pad)*(p.zoom||1),lower=mid-span*(indicators.some(s=>s.id==='VOL')?.68:.60)*(p.zoom||1);
 const screen=y=>cfg.inverted?base-y:y;
 const y=v=>screen(base*(upper-tr(v))/(upper-lower)),price=v=>inv(upper-(upper-lower)*screen(v)/base);
 const baseline=visible[0][4];
 const priceLabel=v=>cfg.scale==='Percent'&&baseline?signed((v/baseline-1)*100)+'%':cfg.scale==='Indexed'&&baseline?num(100*v/baseline,2):fmt(v);
 const stamp=u=>rows[closest(u)][0],tx=t=>{
  let a=0,b=rows.length-1;while(a<b){let m=(a+b)>>1;if(rows[m][0]<t)a=m+1;else b=m}return x(a);
 };
 p.geom={right,base,bottom,subH,step,price,stamp,tx,y,closest,count,rows,start,end};
 const hit=p.mouse&&p.mouse.x<right&&p.mouse.y<bottom?p.mouse:null;
 const idx=hit?closest(hit.x):end-1,bar=rows[idx],last=rows.at(-1);
 const floorPrice=Math.min(price(0),price(base)),ceilPrice=Math.max(price(0),price(base));
 const dy=steps((ceilPrice-floorPrice)/Math.max(2,base/52));
 for(let v=Math.ceil(floorPrice/dy)*dy,k=0;v<=ceilPrice&&k<100;v+=dy,k++){
  if(log&&v<=0)continue;
  let yy=Math.round(y(v))+.5;if(yy<10||yy>base-8)continue;
  if(state.grid)line(0,yy,right,yy,grid,1,[1,2]);text(priceLabel(v),right+6,yy);
 }
 const dt=Math.max(1,(visible.at(-1)[0]-visible[0][0])/(count-1));
 const jump=Math.max(1,Math.ceil(96/step)),skip=[1,2,3,4,6,8,12,16,24,32,48,72,96,120,180,240,360,720,1440,2880,5760].find(k=>k>=jump)||jump;
 for(let i=start+(skip-start%skip)%skip;i<end;i+=skip){
  let xx=Math.floor(x(i))+.5;if(xx<22)continue;
  if(state.grid)line(xx,0,xx,bottom,grid,1,[1,2]);
  const t=rows[i][0],day=dt>=86400||i>=skip&&date(t,'day')!==date(rows[i-skip][0],'day');
  text(date(t,monthsOf(cfg.sec)?'month':day?'day':cfg.sec<60?'time':'hour'),xx,bottom+14,day?ink:muted,11,'center',day?550:400);
 }
 line(right+.5,0,right+.5,bottom,grid);line(0,bottom+.5,W,bottom+.5,grid);
 function trace(a,Y,color,width=1.5,style=''){
  ctx.beginPath();let first=true;
  for(let i=start;i<end;i++){
   if(!Number.isFinite(a[i])||!Number.isFinite(Y(a[i]))){first=true;continue}
   if(first)ctx.moveTo(x(i),Y(a[i]));
   else{if(style==='Step line')ctx.lineTo(x(i),Y(a[i-1]));ctx.lineTo(x(i),Y(a[i]))}
   first=false;
  }
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke();
  if(style==='Area'){
   let g=ctx.createLinearGradient(0,0,0,base);g.addColorStop(0,color+'55');g.addColorStop(1,color+'00');ctx.lineTo(x(end-1),base);ctx.lineTo(x(start),base);ctx.fillStyle=g;ctx.fill();
  }
 }
 const maxvol=Math.max(...visible.map(b=>b[5]),1),vol=indicators.some(s=>s.id==='VOL');
 ctx.save();ctx.beginPath();ctx.rect(0,0,right,base);ctx.clip();
 const bw=Math.max(1,Math.round(step*.73));
 for(let i=start;i<end;i++){
  const [,o,h,l,c,v]=rows[i],color=c>=o?(cfg.rising||green):(cfg.falling||red),xx=Math.floor(x(i))+.5;
  if(vol)rect(Math.round(xx-bw/2),base,bw,-v/maxvol*base*.116,color+'66');
  const w=cfg.style==='Volume candles'?Math.max(1,step*(.25+.7*Math.sqrt(v/maxvol))):bw;
  if(['Line','Area','Step line','High-low','Line with markers','Columns','Baseline','HLC area','Kagi','Point & figure','Session volume profile','Time price opportunity'].includes(cfg.style))continue;
  if(cfg.wicks!==false||['High-low','Bars'].includes(cfg.style))line(xx,y(h),xx,y(l),color,step>12?1.35:1);
  if(cfg.style==='Bars'){line(xx-w/2,y(o),xx,y(o),color);line(xx,y(c),xx+w/2,y(c),color);continue}
  const topY=Math.min(y(c),y(o)),height=Math.max(1,Math.abs(y(c)-y(o)));
  if(cfg.style==='Hollow'&&c>=o&&w>2){rect(xx-w/2,topY,w,height,bg);ctx.strokeStyle=color;ctx.strokeRect(xx-w/2,topY,w,height)}
  else rect(Math.round(xx-w/2),topY,w,height,color);
 }
 if(['Line','Area','Step line'].includes(cfg.style))trace(rows.map(r=>r[4]),y,'#49d6b4',1.8,cfg.style);
 drawExtra(p,ctx,rows,x,y,line,rect,trace,text,start,end,bw,base,step);
 if(comp)trace(comp,y,'#60b5ff');
 indicators.forEach((s,j)=>{
  if(oscillators[s.id]||s.id==='VOL')return;
  if(s.id==='HP'){
   if((top-low)/1000>200)return;
   for(let i=Math.floor(low/1000)*1000;i<=top+1000;i+=1000)[0,375,800].forEach((n,k)=>{
    const col=['#efbe63',green,purple][k],yy=y(i+n);line(0,yy,right,yy,col+'99',1,[4,4]);text(fmt(i+n),right-8,yy-9,col,11,'right');
   });
  }else if(['VP','TPO'].includes(s.id)){
   const bins=Array.from({length:36},()=>[0,0]),bin=v=>clamp(Math.floor((v-low)/(top-low||1)*36),0,35);
   for(const [,o,h,l,c,v] of visible){let a=bin(l),b=bin(h);for(let z=a;z<=b;z++)bins[z][+(c<o)]+=s.id==='TPO'?1:v/(1+b-a)}
   const max=Math.max(1,...bins.map(sum));
   bins.forEach(([a,b],i)=>{const k=.16*right/max,yy=y(low+(top-low)*i/36),height=y(low+(top-low)*(i+1)/36)-yy+1;
    rect(right,yy,-a*k,height,green+'72');rect(right-a*k,yy,-b*k,height,red+'72');if(a+b===max)line(0,yy,right,yy,s.color,1,[5,4])});
  }else if(s.id==='FIB'||s.id==='SWING'){
   const pts=swingPivots(rows);
   if(s.id==='FIB'&&pts.length>=2){
    const [a,b]=pts.slice(-2);
    for(const level of [0,.236,.382,.5,.618,.786,1]){
     const price=b.v+(a.v-b.v)*level,yy=y(price);
     line(x(a.i),yy,right,yy,s.color,1,[4,3]);text(level+'  '+fmt(price),right-5,yy-8,s.color,11,'right');
    }
    line(x(a.i),y(a.v),x(b.i),y(b.v),s.color,1.4);
   }else if(s.id==='SWING'){
    for(const [u,v,label] of swingPatterns(pts)){
     const pt=pts[v];if(pt.i<start||pt.i>=end)continue;
     for(let j=u;j<v;j++)line(x(pts[j].i),y(pts[j].v),x(pts[j+1].i),y(pts[j+1].v),s.color,2);
     text(label,x(pt.i),y(pt.v)-pt.side*12,s.color,11,'center',600);
    }
   }
  }else if(s.id==='PAT'||s.id==='FR'){
   for(let i=Math.max(start,2);i<end;i++){
    const [,o,h,l,c]=rows[i],[,a,b,e,f]=rows[i-1];
    if(s.id==='PAT'){
     if(h<b&&l>e)text('I',x(i),y(h)-9,s.color,10,'center');
     if((c-o)*(f-a)<0&&Math.max(o,c)>=Math.max(a,f)&&Math.min(o,c)<=Math.min(a,f))text('E',x(i),y(l)+10,s.color,10,'center');
    }else if(i+2<rows.length){
     let all=rows.slice(i-2,i+3);if(h===Math.max(...all.map(r=>r[2])))text('▼',x(i),y(h)-9,red,10,'center');if(l===Math.min(...all.map(r=>r[3])))text('▲',x(i),y(l)+9,green,10,'center');
    }
   }
  }else arrays[j].forEach((a,k)=>trace(a,y,s.id==='Formula'&&k?['#2962ff','#ef8c23','#9c6ade','#00897b','#f23645','#6b7280'][k]:s.color,k?1.35:1.55));
 });
 for(let a of state.alerts)if(!a.done&&a.key===cfg.key&&a.metric==='Price'){line(0,y(a.value),right,y(a.value),'#f5b75e',1,[4,4]);text('Alert '+fmt(a.value),right-10,y(a.value)-10,'#f5b75e',11,'right')}
 optionOverlay(p,ctx,y,right,base);
 paintObjects(p,ctx,bg,ink,muted,rect,line,text,tag);
 ctx.restore();
 if(vol&&!compact&&last[5])tag(short(last[5]),right,base-12,last[4]>=last[1]?green:red,'white',W-right);
 const current=last[4],color=current>=last[1]?green:red,yy=y(current);
 if(yy>0&&yy<base){
  if(cfg.priceLine!==false)line(0,yy,right,yy,color+'b5',1,[1,2]);paintPrice(ctx,p,current,last[0],right,yy,W-right,base,color,priceLabel(current));
 }
 let z=0;
 indicators.forEach((s,j)=>{
  if(!oscillators[s.id]||!arrays[j].length)return;
  const a=arrays[j],t=base+z*subH,b=t+subH;z++;
  const bound=['RSI','STO','MFI'].includes(s.id),all=a.flatMap(r=>r.slice(start,end)).filter(Number.isFinite);
  let min=bound?0:all.length?Math.min(...all):0,max=bound?100:all.length?Math.max(...all):1;
  const Y=v=>t+subH*(.92-.84*(v-min)/(max-min||1));
  line(0,Math.round(t)+.5,W,Math.round(t)+.5,grid);
  if(bound)rect(0,Y(70),right,Y(30)-Y(70),s.color+'0e');
  if(subH>55)for(let r of bound?[70,50,30]:[min+(max-min)*.25,min+(max-min)*.75]){
   line(0,Y(r),right,Y(r),state.dark?'#474d63':'#d2c9e0',1,[4,5]);if(a[0].at(-1)==null||Math.abs(Y(r)-Y(a[0].at(-1)))>16)text(r.toFixed(2),right+9,Y(r));
  }
  ctx.save();ctx.beginPath();ctx.rect(0,t,right,subH);ctx.clip();
  a.forEach((r,k)=>{if(k===2){for(let i=start;i<end;i++)if(r[i]!=null)rect(x(i)-bw/2,Y(0),bw,Y(r[i])-Y(0),r[i]>0?green:red)}else trace(r,Y,k?'#ffac5c':s.color,1.55)});
  if(subH>28){let label=s.id+(s.id==='MACD'?' 12 26 9':' '+s.n);let w=text(label,15,t+16,ink,12);let num=text(short(a[0][idx]),24+w,t+16,s.color,12);controls.push({s,x:Math.min(right-25,30+w+num),y:t+16})}
  ctx.restore();
  if(a[0].at(-1)!=null&&subH>24)tag(short(a[0].at(-1)),right,clamp(Y(a[0].at(-1)),t+10,b-10),s.color,undefined,W-right);
 });
 ctx.save();ctx.beginPath();ctx.rect(0,0,right,base);ctx.clip();
 const k=cfg.key,q=quotes[k],logo=labelFor(k).replace(/USDT?$/,'');
 const title=(compact?labelFor(k):q?.name||labelFor(k))+' · '+intervalLabel(cfg.sec)+(W<365&&k[0]!=='H'?'':' · '+venue(k));
 ctx.fillStyle=logo==='BTC'?'#f7931a':logo==='ETH'?'#657ce8':'#363c4e';ctx.beginPath();ctx.arc(18,16,9,0,2*Math.PI);ctx.fill();
 text(logo==='BTC'?'₿':logo[0],18,16.5,'white',13,'center',700);
 let xx=31+text(title,31,16,ink,compact?12:15,'left',500);
 const fresh=isFresh(k)&&!p.replay&&!p.archived&&(!cfg.compare||isFresh(cfg.compare));
 const label=p.replay?'Replay':p.archived?'Offline history':cfg.compare&&!fresh?'Mixed feeds':statusFor(k);
 const tone=fresh?green:state.dark?'#f6be57':'#a46007';
 ctx.fillStyle=tone+'18';ctx.beginPath();ctx.roundRect(xx+9,7,18,18,9);ctx.fill();
 ctx.fillStyle=tone;ctx.beginPath();ctx.arc(xx+18,16,3.4,0,2*Math.PI);ctx.fill();
 if(xx+30<right-30)text(label,xx+31,16,tone,11);
 if(W>=375&&H>285){
  xx=9;const c=bar[4]>=bar[1]?green:red;
  for(let i=0;i<4;i++){if(xx>right-70)break;xx+=text('OHLC'[i],xx,37,muted,12)+1;xx+=text(fmt(bar[i+1]),xx,37,c,12)+7}
  if(xx<right-115){let prev=rows[idx-1]?.[4]??bar[1];text(signedPrice(bar[4]-prev)+' ('+signed(100*(bar[4]/prev-1))+'%)',xx,37,bar[4]>=prev?green:red,12)}
 }
 let ty=cv.parentElement.querySelector('.quoteRow').hidden?59:100;
 p.legend=[];p.legendBtn=null;
 for(let j=0;j<indicators.length&&ty<base*.46&&W>=250&&!cfg.legendHidden;j++){
  const s=indicators[j];if(oscillators[s.id])continue;
  const name=s.id==='Formula'?s.title.slice(0,26):s.id==='VOL'?'Vol':s.id+(special.includes(s.id)||s.id==='VWAP'?'':' '+s.n);
  const legendVal=arrays[j][0]?.[idx];
  const legendText=legendVal==null?'':s.id==='VOL'?short(legendVal):fmt(legendVal);
  ctx.font='12px "Segoe UI",Arial';rect(6,ty-9,20+ctx.measureText(name+legendText).width,18,bg+'de');
  let w=text(name,9,ty,ink,12);p.legend.push({y:ty,s});
  const v=arrays[j][0]?.[idx];if(v!=null)text(s.id==='VOL'?short(v):fmt(v),16+w,ty,s.id==='VOL'?(bar[4]>=bar[1]?green:red):s.color,12);
  controls.push({s,x:Math.min(right-25,23+w+ctx.measureText(legendText).width),y:ty});ty+=21;
 }
 if(W>=250&&indicators.length&&ty<base-14){
  p.legendBtn=ty+4;
  const center=ty+4,slope=cfg.legendHidden?-1:1;
  ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(9,center-10,28,20,4);ctx.fill();ctx.lineWidth=1;ctx.strokeStyle=state.dark?'#40434c':'#e4e4e4';ctx.stroke();
  line(19,center+slope*1.5,23,center-slope*1.5,ink,1.3);line(23,center-slope*1.5,27,center+slope*1.5,ink,1.3);
  ty+=26;
 }
 if(cfg.compare)text(labelFor(cfg.compare)+' · '+(cfg.spread?'difference':'rebased'),15,ty,'#60b5ff',12);
 ctx.restore();
 studyButtons(p,controls);
 if(hit&&!p.dragging&&state.crosshair!==false){
  let u=x(idx),v=hit.y;line(u,0,u,bottom,'#818b9c',1,[4,4]);line(0,v,right,v,'#818b9c',1,[4,4]);
  if(v<base&&Math.abs(v-yy)>26)tag(priceLabel(price(v)),right,v,'#343f51','white',W-right);
  tag(date(bar[0],'full'),clamp(u-65,0,right-130),bottom+14,'#343f51','white',130);
 }
}
function events(p){
 const cv=p.cv;let drag=null,origin=null,pinch=null;
 const touches=new Map();
 function point(e){let r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
 function pan(pos){
  drag={x:pos.x,y:pos.y,shift:p.shift||0,offset:p.offset||0,space:p.space||0,step:p.geom.step};p.dragging=true;
 }
 function zoomAt(x,n,old=p.geom.count,offset=p.offset){
  const g=p.geom,flow=isFlow(p),now=clamp(Math.round(n),flow?1:Math.min(10,g.rows.length),flow?300:Math.max(10,g.rows.length));
  const anchor=clamp(x/g.right+(p.space||0),0,1);
  p.offset=Math.max(0,offset+Math.round((old-now)*(1-anchor)));p.cfg.count=now;
 }
 function coord(pos){
  const g=p.geom;let v=g.price(clamp(pos.y,g.top||0,g.base));
  if(state.magnet){const bar=g.rows[g.closest(pos.x)];v=(Array.isArray(bar)?bar.slice(1,5):[bar.o,bar.h,bar.l,bar.c]).sort((a,b)=>Math.abs(a-v)-Math.abs(b-v))[0]}
  return [g.stamp(pos.x),v];
 }
 cv.onpointerdown=e=>{
  if(e.button!==0)return;focusPane(p);if(e.altKey&&panes.length>1){maximizePane(p);return}if(!p.geom)return;
  const pos=point(e);cv.setPointerCapture(e.pointerId);
  if(e.pointerType==='touch'){
   touches.set(e.pointerId,pos);
   if(touches.size===2){
    const [a,b]=[...touches.values()];
    pinch={distance:Math.hypot(a.x-b.x,a.y-b.y)||1,old:p.geom.count,offset:p.offset};
    drag=null;p.draft=null;p.dragging=true;return;
   }
  }
  if(p.pickBar&&p.replay){
   p.pickBar=false;$('[data-act=pickBar]')?.classList.remove('active');replayAt(p,p.geom.stamp(pos.x));return;
  }
  if(p.draft&&p.draft.awaiting){
   const obj=p.draft;obj.b=coord(pos);delete obj.awaiting;p.draft=null;
   saveDrawing(p,obj);if(!state.stay)selectObject(p,obj);return;
  }
  if(pos.x<p.geom.right&&pos.y>=(p.geom.top||0)&&pos.y<p.geom.base&&(tool==='zoomBox'||tool==='cursor'&&e.shiftKey)){
   const a=coord(pos),zoom=tool==='zoomBox';origin=null;
   drag={selection:zoom?'zoom':'measure',from:pos};p.draft={tool:zoom?'box':'measure',a,b:a,col:'#2962ff'};
   p.dragging=true;queue(p);return;
  }
  const selected=tool==='cursor'?findDrawing(p,pos):null;
  if(p.selected||selected)selectObject(p,selected);
  if(selected){
   if(state.lock){toast('Unlock drawings to edit.');return}
   const g=p.geom;
   const endpoint=['note','brush','stamp','vertical','horizontal','avwap','hray'].includes(selected.tool)?null:['a','b'].find(name=>Math.hypot(g.tx(selected[name][0])-pos.x,g.y(selected[name][1])-pos.y)<10);
   drag={object:selected,endpoint,duplicate:e.ctrlKey||e.metaKey,origin:pos,stamp:p.geom.stamp(pos.x),value:p.geom.price(pos.y)};
   return;
  }
  if(pos.y>=cv.clientHeight-(isFlow(p)?24:28)){drag={time:true,x:pos.x,count:p.geom.count,offset:p.offset};return}
  if(p.geom.subH&&Math.abs(pos.y-p.geom.base)<6){drag={sub:true,y:pos.y,size:p.geom.subH};return}
  if(pos.x>=p.geom.right){drag={axis:true,y:pos.y,zoom:p.zoom||1};return}
  if(isFlow(p)&&pos.y<p.geom.top){flowSettings();return}
  if(tool==='cursor'&&pos.y<=27&&pos.x<220){symbolBox();return}
  if(tool==='cursor'&&p.legendBtn&&Math.abs(pos.y-p.legendBtn)<11&&pos.x<40){p.cfg.legendHidden=!p.cfg.legendHidden;save();queue(p);return}
  const legend=p.legend?.find(l=>Math.abs(l.y-pos.y)<9);
  if(tool==='cursor'&&pos.x<105&&legend){editStudy(p.cfg.studies.indexOf(legend.s));return}
  if(tool==='cursor'||pos.y>p.geom.base){pan(pos);return}
  const a=coord(pos);
  if(tool==='note'){askNote(p,a);return}
  if(tool==='hray'||tool==='avwap'){
   const obj={tool,a,b:a,col:state.color};saveDrawing(p,obj);if(!state.stay)selectObject(p,obj);return;
  }
  if(tool==='stamp'){saveDrawing(p,{tool,a,b:a,col:state.color,note:armedStamp});return}
  origin=pos;p.draft={a,b:a,tool,col:state.color,path:[a]};
 };
 cv.onpointermove=e=>{
  if(!p.geom)return;let pos=point(e);p.mouse=pos;
  if(touches.has(e.pointerId))touches.set(e.pointerId,pos);
  if(pinch&&touches.size>=2){
   const [a,b]=[...touches.values()];
   zoomAt((a.x+b.x)/2,pinch.old*pinch.distance/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),pinch.old,pinch.offset);
   queue(p);return;
  }
  syncCursor(p,pos.x<p.geom.right?p.geom.stamp(pos.x):null);
  cv.style.cursor=drag?.time||pos.y>=cv.clientHeight-(isFlow(p)?24:28)?'ew-resize':pos.x>=p.geom.right||p.geom.subH&&Math.abs(pos.y-p.geom.base)<6?'ns-resize':drag?'grabbing':'crosshair';
  if(drag?.object){
   if(Math.hypot(pos.x-drag.origin.x,pos.y-drag.origin.y)>4||drag.moved){
    const list=state.drawings[p.cfg.key];let i=list.indexOf(p.selected);
    if(i<0)return;
    if(!drag.moved){remember(p.cfg.key);drag.moved=true;if(drag.duplicate){i=list.length;drag.endpoint=null}}
    const dt=p.geom.stamp(pos.x)-drag.stamp,dy=p.geom.price(pos.y)-drag.value;
    const shift=([t,v])=>[t+dt,v+dy],o=drag.object;
    p.selected=list[i]=drag.endpoint?{...o,[drag.endpoint]:coord(pos)}:{...o,a:shift(o.a),b:shift(o.b),path:o.path?.map(shift)};
    panes.forEach(queue);
   }
  }
  else if(drag?.axis)p.zoom=clamp(drag.zoom*Math.exp((pos.y-drag.y)/180),.05,12);
  else if(drag?.time)zoomAt(p.geom.right,drag.count*Math.exp((pos.x-drag.x)/200),drag.count,drag.offset);
  else if(drag?.sub)p.cfg.subSize=clamp((drag.size+drag.y-pos.y)/p.geom.bottom,.06,.65);
  else if(drag&&!drag.selection){
   const d=pos.x-drag.x-drag.space*p.geom.right+drag.offset*drag.step;
   p.offset=Math.max(0,Math.round(d/drag.step));p.space=clamp((p.offset*drag.step-d)/p.geom.right,-drag.step/(2*p.geom.right),.7);
   if(Math.abs(pos.y-drag.y)>3)p.shift=clamp(drag.shift+(p.cfg.inverted&&!isFlow(p)?-1:1)*(pos.y-drag.y)/Math.max(p.geom.base-(isFlow(p)?68:0),10),-5,5);
  }
  if(p.draft){p.draft.b=coord(pos);if(tool==='brush')p.draft.path.push(p.draft.b)}
  queue(p);
 };
 cv.onpointerup=e=>{
  touches.delete(e.pointerId);
  if(pinch){pinch=null;p.dragging=false;afterRange(p);save();queue(p);return}
  if(drag?.selection){
   const {selection,from}=drag,done=p.draft;drag=null;p.draft=null;p.dragging=false;
   if(done&&selection==='zoom'&&p.geom&&Math.abs(point(e).x-from.x)>3)zoomSelection(p,from,point(e));
   queue(p);return;
  }
  if(p.draft&&origin&&!['vertical','horizontal','brush'].includes(p.draft.tool)&&Math.hypot(point(e).x-origin.x,point(e).y-origin.y)<4){
   p.draft.awaiting=true;origin=null;queue(p);return;
  }
  if(drag&&!drag.object)afterRange(p);if(drag?.time||drag?.sub||drag?.moved)save();drag=null;p.dragging=false;queue(p);
  if(p.draft){p.draft.b=coord(point(e));const obj=p.draft;p.draft=null;saveDrawing(p,obj);if(!state.stay)selectObject(p,obj)}
 };
 cv.onpointercancel=e=>{touches.delete(e.pointerId);pinch=null;if(drag?.moved)save();drag=null;p.dragging=false;p.draft=null;queue(p)};
 cv.onpointerleave=e=>{if(e.relatedTarget?.classList?.contains('scalePlus'))return;p.mouse=null;syncCursor(p,null);queue(p)};
 cv.ondblclick=e=>{
  if(p.selected&&!state.lock){styleObject();return}
  if(p.geom&&point(e).y>=cv.clientHeight-(isFlow(p)?24:28)){p.cfg.count=null;p.offset=0;p.space=0;queue(p);afterRange(p);save();return}
  if(p.geom&&point(e).x>=p.geom.right){p.zoom=1;p.shift=0;queue(p);return}
  delete p.cfg.subSize;resetView(p);
 };
 cv.onwheel=e=>{e.preventDefault();if(!p.geom)return;focusPane(p);
  const pos=point(e),g=p.geom,old=g.count;
  if(pos.x>=g.right)p.zoom=clamp((p.zoom||1)*(e.deltaY>0?1.15:.87),.05,12);
  else if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){
   const shift=p.offset*g.step-(p.space||0)*g.right-e.deltaX;
   p.offset=Math.max(0,Math.round(shift/g.step));p.space=clamp((p.offset*g.step-shift)/g.right,-.5*g.step/g.right,.7);
  }
  else if(e.shiftKey)p.offset+=e.deltaY>0?Math.ceil(old/8):-Math.ceil(old/8);
  else zoomAt(pos.x,isFlow(p)?old+(e.deltaY>0?1:-1):old*(e.deltaY>0?1.2:.833));
  queue(p);afterRange(p);save();
 };
}

function syncCursor(source,time){
 if(!state.sync?.crosshair||panes.length<2)return;
 for(const q of panes){
  const t=q===source?null:time;
  if(q.cursorTime!==t){q.cursorTime=t;queue(q)}
 }
}
function paintSyncCursor(p){
 const g=p.geom,t=p.cursorTime;
 if(!state.sync?.crosshair||t==null||!g||p.mouse||!p.cv.isConnected)return;
 const stamp=i=>g.rows[i]?.time??g.rows[i]?.[0];
 let l=g.start,r=g.end;
 while(l<r){const m=(l+r)>>1;if(stamp(m)<=t)l=m+1;else r=m}
 const i=l-1;
 if(i<g.start||p.cfg.sec>0&&t>=closeTime(stamp(i),p.cfg.sec))return;
 const x=isFlow(p)?g.right-(g.end-i-.5)*g.step-(p.space||0)*g.right:g.tx(stamp(i));
 const ctx=p.cv.getContext('2d');
 ctx.save();ctx.setLineDash([4,4]);ctx.strokeStyle='#808999';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(x,isFlow(p)?49:0);ctx.lineTo(x,g.bottom);ctx.stroke();ctx.restore();
}

function paintObjects(p,ctx,bg,ink,muted,rect,stroke,text,tag){
 const cfg=p.cfg,{right,base,price,closest,y,tx}=p.geom;
 for(const obj of [...(state.hidden?[]:drawingList(p)),p.draft].filter(o=>o&&!o.hidden)){
  const line=(x1,y1,x2,y2,c,width,dash)=>stroke(x1,y1,x2,y2,c,obj.width||width,obj.pattern==='Dashed'?[8,4]:obj.pattern==='Dotted'?[2,3]:dash);
  const {tool,a,b,col}=obj,u=tx(a[0]),v=y(a[1]),u2=tx(b[0]),v2=y(b[1]);
  if(p.selected===obj){
   for(const [px,py] of (['hray','avwap'].includes(tool)?[[u,v]]:[[u,v],[u2,v2]])){
    ctx.beginPath();ctx.arc(px,py,5,0,Math.PI*2);ctx.fillStyle=bg;ctx.fill();ctx.strokeStyle='#2962ff';ctx.lineWidth=2;ctx.stroke();
   }
  }
  if(['frvp','avwap','regression'].includes(tool)){drawRangeStudy(p,obj,ctx,line,rect,text);continue}
  if(tool==='hray'){line(u,v,right,v,col,1.4);text(fmt(a[1]),right-6,v-10,col,11,'right');continue}
  if(tool==='extended'&&u!==u2){const slope=(v2-v)/(u2-u);line(0,v-u*slope,right,v+(right-u)*slope,col,1.6);continue}
  if(tool==='long'||tool==='short'){
   const m=Math.abs(a[1]-b[1]),target=a[1]+(tool==='long'?1:-1)*m,stop=2*a[1]-target;
   rect(u,v,u2-u,y(target)-v,green+'44');rect(u,v,u2-u,y(stop)-v,red+'44');line(u,v,u2,v,ink,1,[3,3]);
   text('Target '+fmt(target),Math.min(u,u2)+4,y(target)-7,green);
   text('Stop '+fmt(stop),Math.min(u,u2)+4,y(stop)+7,red);
  }else if(tool==='horizontal'){line(0,v,right,v,col,1.3);text(fmt(a[1]),right-6,v-10,col,11,'right')}
  else if(tool==='vertical')line(u,0,u,base,col,1.4);
  else if(tool==='box'||tool==='measure'){
   rect(u,v,u2-u,v2-v,col+'22');ctx.strokeStyle=col;ctx.lineWidth=obj.width||1;ctx.setLineDash(obj.pattern==='Dashed'?[8,4]:obj.pattern==='Dotted'?[2,3]:[]);ctx.strokeRect(u,v,u2-u,v2-v);ctx.setLineDash([]);
   if(tool==='measure')tag(fmt(b[1]-a[1])+'  ('+((b[1]/a[1]-1)*100).toFixed(2)+'%) · '+Math.abs(closest(u)-closest(u2))+' bars',Math.min(u,u2),Math.max(12,Math.min(v,v2)-14),col);
  }else if(tool==='fib'){
   [0,.236,.382,.5,.618,.786,1].forEach((k,i)=>{let yy=y(b[1]+k*(a[1]-b[1])),c=[muted,red,'#f6bc54',green,'#4db2fc',purple,muted][i];line(u,yy,u2,yy,c);text(k+'   '+fmt(price(yy)),Math.min(u,u2)+4,yy-8,c)});
  }else if(tool==='note'||tool==='stamp')text(obj.note,u,v,col,tool==='stamp'?26:14,'left',600);
  else if(tool==='brush'){for(let i=1;i<obj.path.length;i++){let t=obj.path[i-1],r=obj.path[i];line(tx(t[0]),y(t[1]),tx(r[0]),y(r[1]),col,2)}}
  else{line(u,v,u2,v2,col,1.8);if(tool==='ray'&&u!==u2){let edge=u2>u?right:0;line(u2,v2,edge,v+(edge-u)*(v2-v)/(u2-u),col,1.8)}}
 }
}
