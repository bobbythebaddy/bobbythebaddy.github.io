// Draws the seven glasses, asks glasses.js for the sound, and keeps the two together.
(()=>{
const box=document.getElementById('glasses'),btn=box.querySelector('button'),au=box.querySelector('audio'),svg=box.querySelector('svg');
const order=['D','A','E','B','Cs','Fs','Gs'],hue=['#7fb2f0','#7fd9cf','#5fc79a','#e2f0ee','#f0b35c','#d9486e','#b79be0'],NS='http://www.w3.org/2000/svg';
const el=(n,a)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);svg.append(e);return e;};
const TOP=62,BOT=140,g={};
order.forEach((k,i)=>{const x=65+i*85,w=30-i*1.6;
 const water=el('rect',{x:x-w+3,width:2*w-6,y:BOT-14,height:14,fill:hue[i],'fill-opacity':.55,rx:3});
 el('path',{d:`M${x-w} ${TOP}L${x-w+2} ${BOT-8}Q${x-w+3} ${BOT} ${x} ${BOT}Q${x+w-3} ${BOT} ${x+w-2} ${BOT-8}L${x+w} ${TOP}M${x} ${BOT}v30M${x-18} 171h36`,fill:'none',stroke:'#fff','stroke-opacity':.55,'stroke-width':1.6,'stroke-linecap':'round'});
 const rim=el('ellipse',{cx:x,cy:TOP,rx:w,ry:6,fill:'none',stroke:'#fff','stroke-opacity':.5,'stroke-width':1.6});
 const tip=el('circle',{cx:x,cy:TOP,r:4,fill:'#f3e6c8',opacity:0});
 g[k]={x,w,water,rim,tip};});
let plan=null,url=null;
const draw=()=>{const t=au.currentTime;
 for(const k in g){const o=g[k],p=plan[k],h=Math.max(0,Math.min(1,(t-p.pour[0])/(p.pour[1]-p.pour[0]))),d=14+44*h;
  o.water.setAttribute('y',BOT-d);o.water.setAttribute('height',d);
  let on=0,an=0;for(const r of p.rubs)if(t>=r[0]&&t<r[0]+r[1]){on=Math.min(1,(t-r[0])/.9,(r[0]+r[1]-t)/.8);an=6.283*r[4]*(t-r[0]);}
  let tap=0;for(const q of p.taps)if(t>=q[0]&&t<q[0]+.6)tap=1-(t-q[0])/.6;
  o.rim.setAttribute('stroke-opacity',.5+.5*Math.max(on,tap));o.rim.setAttribute('stroke-width',1.6+2*Math.max(on,tap));
  o.tip.setAttribute('opacity',on);o.tip.setAttribute('cx',o.x+o.w*Math.cos(an));o.tip.setAttribute('cy',TOP+6*Math.sin(an));}
 if(!au.paused)requestAnimationFrame(draw);};
au.addEventListener('play',draw);au.addEventListener('seeked',draw);
btn.onclick=()=>{btn.disabled=true;btn.textContent='Getting the glasses down';
 const fail=()=>{btn.disabled=false;btn.textContent='That didn\u2019t work. Try again';};
 const w=new Worker('/glasses.js');w.onerror=fail;
 w.onmessage=e=>{const m=e.data;if(m.plan)plan=m.plan;if(m.done)btn.textContent=m.done+' of 7';
  if(m.wav){url=URL.createObjectURL(new Blob([m.wav],{type:'audio/wav'}));au.src=url;au.hidden=false;btn.hidden=true;w.terminate();au.play().catch(()=>{});}};
 w.postMessage(0);};
})();
