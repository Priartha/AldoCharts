'use strict';
const overlays = {
 EMA:'Exponential moving average', SMA:'Simple moving average', WMA:'Weighted moving average', RMA:'Wilder moving average',
 DEMA:'Double exponential average', TEMA:'Triple exponential average', HMA:'Hull moving average',
 BB:'Bollinger bands', KC:'Keltner channels', DC:'Donchian channels', VWAP:'Session VWAP (UTC)', VWMA:'Volume-weighted average',
 MID:'Rolling midpoint', ENV:'Moving average envelopes (2%)', LIN:'Linear regression', HIGH:'Rolling high', LOW:'Rolling low',
 HP:'Historical price levels · 000 / 375 / 800', VP:'Visible volume profile · estimate', TPO:'Time price opportunity · by bar',
 FIB:'Auto Fibonacci retracement', SWING:'Auto chart patterns · double tops, bottoms and shoulders',
 PAT:'Engulfing & inside bar patterns', FR:'Five-bar fractals', VOL:'Volume', ST:'Supertrend (3× ATR)'
};
const oscillators = {
 RSI:'Relative strength index', MACD:'MACD (12, 26, 9)', ATR:'Average true range', STO:'Stochastic %K', WILL:'Williams %R', CCI:'Commodity channel index',
 OBV:'On-balance volume', ROC:'Rate of change', MOM:'Momentum', SD:'Standard deviation', MFI:'Money flow index', CMF:'Chaikin money flow',
 TRIX:'Triple EMA rate of change', AO:'Awesome oscillator', AD:'Accumulation / distribution', ADX:'Average directional index'
};
const catalog={...overlays,...oscillators}, special=['VOL','VP','TPO','PAT','FR','HP','FIB','SWING'];
const sum=a=>a.reduce((x,y)=>x+y,0);
function rolling(a,n,fn){
 return a.map((v,i)=>i<n-1||a[i+1-n]==null?null:fn(a.slice(i+1-n,i+1)));
}
function average(a,n=20,alpha=0){
 let total=0,y=null,count=0;
 return a.map((x,i)=>{
  if(x==null){total=count=0;y=null;return null}
  total+=x; count++;
  if(count>n) total-=a[i-n];
  if(count<n)return null;
  y=alpha&&y!=null?alpha*x+(1-alpha)*y:total/n;
  return y;
 });
}
const ema=(a,n)=>average(a,n,2/(n+1)), rma=(a,n)=>average(a,n,1/n);
const wma=(a,n)=>rolling(a,n,b=>sum(b.map((x,i)=>x*(i+1)))*2/n/(n+1));
const combine=(a,b,fn=(x,y)=>x-y)=>a.map((x,i)=>x==null||b[i]==null?null:fn(x,b[i]));
const change=(a,n=1,pct=false)=>a.map((x,i)=>i<n||a[i-n]==null||x==null?null:pct?100*(x/a[i-n]-1):x-a[i-n]);
const ratio=(a,b)=>combine(a,b,(x,y)=>x+y===0?50:100*x/(x+y));
function study(rows,id,n,source){
 const c=source||rows.map(b=>b[4]), h=rows.map(b=>b[2]),l=rows.map(b=>b[3]),v=rows.map(b=>b[5]);
 const typical=rows.map((b,i)=>(h[i]+l[i]+b[4])/3);
 const hi=()=>rolling(h,n,a=>Math.max(...a)),lo=()=>rolling(l,n,a=>Math.min(...a));
 const tr=()=>h.map((x,i)=>Math.max(x-l[i],Math.abs(x-(c[i-1]??x)),Math.abs(l[i]-(c[i-1]??l[i]))));
 const flow=()=>c.map((x,i)=>v[i]*(2*x-l[i]-h[i])/(h[i]-l[i]||1));
 const deviation=()=>{let m=average(c,n);return combine(average(c.map(x=>x*x),n),m,(x,y)=>Math.sqrt(Math.max(0,x-y*y)))};
 const bands=(m,d,k)=>[m,combine(m,d,(x,y)=>x+y*k),combine(m,d,(x,y)=>x-y*k)];
 switch(id){
 case 'VOL':return [v];
 case 'EMA':return [ema(c,n)];
 case 'SMA':return [average(c,n)];
 case 'RMA':return [rma(c,n)];
 case 'WMA':return [wma(c,n)];
 case 'HMA':return [wma(combine(wma(c,Math.floor(n/2)),wma(c,n),(x,y)=>2*x-y),Math.round(Math.sqrt(n)))];
 case 'DEMA':case 'TEMA':{let a=ema(c,n),b=ema(a,n);return [id==='DEMA'?combine(a,b,(x,y)=>2*x-y):combine(combine(a,b),ema(b,n),(x,y)=>3*x+y)]}
 case 'BB':return bands(average(c,n),deviation(),2);
 case 'KC':return bands(ema(c,n),rma(tr(),n),2);
 case 'ENV':{let m=average(c,n);return bands(m,m,.02)}
 case 'DC':case 'HIGH':case 'LOW':case 'MID':{let a=hi(),b=lo(),m=combine(a,b,(x,y)=>(x+y)/2);return id==='DC'?[m,a,b]:[id==='HIGH'?a:id==='LOW'?b:m]}
 case 'LIN':return [rolling(c,n,a=>sum(a.map((x,i)=>x*(6*i-2*n+4)))/(n*(n+1)))];
 case 'VWAP':{let t=-1,x=0,y=0;return [typical.map((p,i)=>{let d=Math.floor(rows[i][0]/86400);if(t!==d){t=d;x=y=0}x+=p*v[i];y+=v[i];return y?x/y:null})]}
 case 'VWMA':return [combine(average(c.map((x,i)=>x*v[i]),n),average(v,n),(x,y)=>y?x/y:null)];
 case 'RSI':{let d=change(c);return [ratio(rma(d.map(x=>x==null?null:Math.max(0,x)),n),rma(d.map(x=>x==null?null:Math.max(0,-x)),n))]}
 case 'MACD':{let a=combine(ema(c,12),ema(c,26)),b=ema(a,9);return [a,b,combine(a,b)]}
 case 'ATR':return [rma(tr(),n)];
 case 'ADX':{let up=change(h),dn=change(l).map(x=>-x),p=rma(up.map((x,i)=>x>dn[i]&&x>0?x:0),n),m=rma(dn.map((x,i)=>x>up[i]&&x>0?x:0),n);return [rma(combine(p,m,(x,y)=>100*Math.abs(x-y)/(x+y||1)),n)]}
 case 'ST':{let a=rma(tr(),n),top,bot,bull=true;return [c.map((x,i)=>{if(a[i]==null)return null;
 let mid=(h[i]+l[i])/2,u=mid+3*a[i],d=mid-3*a[i];top=top==null||c[i-1]>top?u:Math.min(top,u);bot=bot==null||c[i-1]<bot?d:Math.max(bot,d);
 if(x>top)bull=true;else if(x<bot)bull=false;return bull?bot:top})]}
 case 'STO':case 'WILL':{let a=hi(),b=lo();return [c.map((x,i)=>a[i]==null?null:100*(x-b[i])/(a[i]-b[i]||1)-(id==='WILL'?100:0))]}
 case 'CCI':return [rolling(typical,n,a=>{let m=sum(a)/n;return (a.at(-1)-m)/(.015*sum(a.map(x=>Math.abs(x-m)))/n||1)})];
 case 'AD':case 'OBV':{let acc=0;return [(id==='AD'?flow():v.map((x,i)=>i?Math.sign(c[i]-c[i-1])*x:0)).map(x=>acc+=x)]}
 case 'ROC':case 'MOM':return [change(c,n,id==='ROC')];
 case 'SD':return [deviation()];
 case 'MFI':{let a=typical.map((x,i)=>i?Math.sign(x-typical[i-1])*x*v[i]:0);return [ratio(average(a.map(x=>Math.max(0,x)),n),average(a.map(x=>Math.max(0,-x)),n))]}
 case 'CMF':return [combine(average(flow(),n),average(v,n),(x,y)=>x/(y||1))];
 case 'TRIX':return [change(ema(ema(ema(c,n),n),n),1,true)];
 case 'AO':{let a=h.map((x,i)=>(x+l[i])/2);return [combine(average(a,5),average(a,34))]}
 default:return [];
 }
}
function aggregate(rows,sec,offset=0){
 const out=[];
 for(const [t,o,h,l,c,v] of rows){
  const k=Math.floor((t-offset)/sec)*sec+offset, a=out.at(-1);
  if(a&&a[0]===k){a[2]=Math.max(a[2],h);a[3]=Math.min(a[3],l);a[4]=c;a[5]+=v}
  else out.push([k,o,h,l,c,v]);
 }
 return out;
}
// Reversal charts are computed from closed prices in the loaded bar series.
function reversalColumns(rows,size,boxes){
 if(!(size>0)||!Number.isFinite(size))throw Error('Choose a positive reversal or box size.');
 const out=[];let edge=rows[0]?.[1],dir=0,vol=0;
 for(const [t,,,,price,v] of rows){
  vol+=v;
  const move=price-edge,sign=Math.sign(move),units=Math.floor(Math.abs(move)/size+1e-9);
  if(!sign||dir!==sign&&units<(boxes&&dir?3:1)||boxes&&!units)continue;
  if(boxes&&units>50000)throw Error('Increase the box size.');
  const next=boxes?edge+sign*size*units:price;
  if(dir!==sign){
   const open=boxes?edge+sign*size:edge;
   out.push([t,open,Math.max(open,next),Math.min(open,next),next,vol,sign]);dir=sign;
  }else{
   const last=out.at(-1);
   last[2]=Math.max(last[2],next);last[3]=Math.min(last[3],next);last[4]=next;last[5]+=vol;
  }
  edge=next;vol=0;
 }
 if(out.length)out.at(-1)[5]+=vol;
 return out;
}
function swingPivots(rows,radius=3){
 const pts=[];
 for(let i=radius;i<rows.length-radius;i++){
  const row=rows[i];let hi=true,lo=true;
  for(let j=i-radius;j<=i+radius;j++)if(i!==j){
   if(rows[j][2]>=row[2])hi=false;
   if(rows[j][3]<=row[3])lo=false;
  }
  if(hi===lo)continue;
  const side=hi?1:-1,v=hi?row[2]:row[3],last=pts.at(-1);
  if(last?.side===side){
   if(side*(v-last.v)<=0)continue;
   pts.pop();
  }
  pts.push({i,v,side});
 }
 return pts;
}
function swingPatterns(pts){
 const labels=[];
 for(let i=2;i<pts.length;i++){
  const a=pts[i-2],b=pts[i-1],c=pts[i],extent=Math.abs(a.v-b.v);
  if(extent&&Math.abs(c.v-a.v)<=extent*.12)labels.push([i-2,i,c.side>0?'Double top':'Double bottom']);
  if(i<4)continue;
  const left=pts[i-4],neck=pts[i-3],depth=Math.abs(a.v-neck.v);
  if(depth&&Math.abs(neck.v-b.v)<depth*.25&&Math.abs(left.v-c.v)<depth*.2&&
    (a.v-left.v)*a.side>depth*.15&&(a.v-c.v)*a.side>depth*.15)
   labels.push([i-4,i,c.side>0?'H&S':'Inverse H&S']);
 }
 return labels;
}
function priceBars(rows,style,size){
 if(style==='Kagi'||style==='Point & figure')return reversalColumns(rows,size,style==='Point & figure');
 if(style==='Heikin Ashi'){
  let prev;
  return rows.map(([t,o,h,l,c,v])=>{let x=prev?(prev[1]+prev[4])/2:(o+c)/2;return prev=[t,x,Math.max(h,x),Math.min(l,x),(o+h+l+c)/4,v]});
 }
 if(style==='Line break'){
  const bars=[];let first=rows[0]?.[1],qty=0;
  for(const [time,,,,close,vol] of rows){
   qty+=vol;const last=bars.at(-1),recent=bars.slice(-3);
   if(!last&&close===first)continue;
   if(last&&close<=Math.max(...recent.map(b=>b[2]))&&close>=Math.min(...recent.map(b=>b[3])))continue;
   const open=last?(close>last[4]?last[2]:last[3]):first;
   bars.push([time,open,Math.max(close,open),Math.min(close,open),close,qty]);qty=0;
  }
  return bars;
 }
 if(style!=='Range'&&style!=='Renko')return rows;
 let out=[],bar,base=rows[0]?.[1],vol=0;
 for(const [t,o,h,l,c,v] of rows){
  if(style==='Range'){
   if(!bar){bar=[t,o,h,l,c,v];out.push(bar)}
   else {bar[2]=Math.max(bar[2],h);bar[3]=Math.min(bar[3],l);bar[4]=c;bar[5]+=v}
   if(bar[2]-bar[3]>=size)bar=null;
  }else{
   vol+=v;
   const count=Math.floor(Math.abs(c-base)/size);
   if(count+out.length>50000)throw Error('Increase the Renko brick size');
   for(let i=0;i<count;i++){let end=base+Math.sign(c-base)*size;out.push([t,base,Math.max(base,end),Math.min(base,end),end,vol/count]);base=end}
   if(count)vol=0;
  }
 }
 return out;
}
// Signals are observed at close. Orders execute on the next bar's open.
function backtest(rows,kind,fast,slow,fee,capital){
 const c=rows.map(b=>b[4]), a=kind==='RSI'?study(rows,'RSI',fast)[0]:kind==='SMA'?average(c,fast):ema(c,fast);
 const b=kind==='SMA'?average(c,slow):ema(c,slow);
 let equity=capital,peak=capital,dd=0,open=null,history=[],curve=[capital],touches={};
 for(let i=1;i<rows.length-1;i++){
  let dir=0,exit=false;
  const [,p]=rows[i+1],t=rows[i+1][6]??rows[i+1][0];
  if(kind==='Ending'){
   if(i<5||rows[i][0]-rows[i-5][0]!==300)continue;
   const last=c.slice(i-5,i),level=Math.ceil((rows[i][3]-fast)/1000)*1000+fast;
   if(level<=rows[i][2]&&rows[i][0]-(touches[level]||0)>=600){
    dir=level<Math.min(...last)&&Math.max(...last)-level>=75?1:level>Math.max(...last)&&level-Math.min(...last)>=75?-1:0;
    if(dir)touches[level]=rows[i][0];
   }
   exit=open&&i-open.i>=5;
  }else if(kind==='RSI'){dir=a[i]!=null&&a[i]<30?1:0;exit=a[i]>70}
  else if(b[i-1]!=null){dir=a[i]>b[i]&&a[i-1]<=b[i-1]?1:0;exit=a[i]<b[i]&&a[i-1]>=b[i-1]}
  if(open&&exit){
   const pnl=equity*((p/open.p-1)*open.dir-fee/100*(1+p/open.p));
   equity+=pnl;history.push({...open,...excursions(rows,open,i,p),end:t,price:p,pnl,equity});open=null;
   peak=Math.max(peak,equity);dd=Math.max(dd,1-equity/peak);curve.push(equity);
   if(equity<=0)break;
  }else if(!open&&dir)open={i,t,p,dir};
 }
 return {history,equity,dd,curve};
}
function excursions(rows,open,i,price){
 let best=price,worst=price;
 for(let j=open.i+1;j<=i;j++){
  const [,o,h,l]=rows[j];
  if(open.dir>0){best=Math.max(best,h);worst=Math.min(worst,l)}
  else{best=Math.min(best,l);worst=Math.max(worst,h)}
 }
 return {mfe:Math.max(0,(best/open.p-1)*open.dir*100),mae:Math.min(0,(worst/open.p-1)*open.dir*100)};
}
