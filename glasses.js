// Seven glasses, for Marianne Kirchgessner. No samples: each glass is a ringing rim,
// a finger is friction that travels round it, a tap is a kick, water lowers the pitch.
onmessage=()=>{
const SR=44100,LEN=122,N=SR*LEN,L=new Float32Array(N),R=new Float32Array(N);
let seed=1769;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const G={A:440,E:660,B:495,Fs:742.5,Cs:556.875,Gs:835.3125,D:293.3333};
const RATIO=[1,2.32,4.25],S=[1.1,2.6,6],GN=[1,.45,.22];
// pour: from, to, how much higher the empty glass is; taps: when, how hard; rubs: when, how long, pressure, speed, turns a second
const P={
A:{pour:[1.2,5.2,1.24],taps:[[.5,.7],[1.7,.6],[2.6,.65],[3.5,.6],[4.4,.6],[5.5,.8]],rubs:[[7,8,.8,.17,.3]]},
E:{pour:[8.6,11.4,1.2],taps:[[8.2,.55],[9.2,.5],[10.1,.5],[11,.5],[11.7,.65]],rubs:[[13,6.5,.75,.15,.36]]},
B:{pour:[14.6,17.2,1.22],taps:[[14.2,.55],[15.2,.5],[16.1,.5],[17.4,.65]],rubs:[[18.5,6,.8,.16,.3]]},
Fs:{pour:[20,22.2,1.17],taps:[[19.6,.5],[20.6,.45],[21.5,.45],[22.5,.6]],rubs:[[23.6,5.5,.75,.13,.4]]},
Cs:{pour:[25,27,1.2],taps:[[24.6,.5],[25.6,.45],[26.4,.45],[27.3,.6]],rubs:[[28.4,5,.8,.15,.33]]},
Gs:{pour:[29.7,31.4,1.15],taps:[[29.3,.45],[30.3,.4],[31.7,.55]],rubs:[[32.6,4.5,.7,.11,.43]]},
D:{pour:[34.2,38.6,1.3],taps:[[33.8,.7],[34.9,.6],[35.9,.6],[36.9,.6],[37.9,.6],[39,.9]],rubs:[]}};
for(const g in P)for(const r of P[g].rubs)r[3]*=.6; // tuning is quieter than playing
const T0=43,song=[['A',0,5.2,.8,.17],['B',4,4.4,.8,.16],['E',7.5,6,.75,.15],['A',8.2,6,.75,.12],['Fs',13,4.2,.8,.15],['E',16.5,3.8,.75,.13],['Cs',19.5,5.5,.8,.16],['A',20.3,5.5,.75,.11],
['D',26,8.6,1,.24],['A',27.3,7,.8,.15],['Fs',30,5,.8,.19],['Gs',34.4,6,.85,.21],['D',35.4,8,1,.25],['E',36,4,.7,.12],['Fs',39.8,4.2,.8,.17],['Cs',43.4,4.4,.8,.18],['A',44,4,.75,.13],['B',47,6.4,.85,.22],['D',47.8,8,1,.24],['Fs',49,6,.75,.16],['E',54.6,4.2,.75,.14],['A',57.8,9,.85,.15],['E',59,7.6,.75,.1],['D',58.4,8.4,1,.17]];
for(const [g,t,d,p,v] of song)P[g].rubs.push([T0+t,d,p,v,{D:.22,A:.29,B:.31,Cs:.33,E:.36,Fs:.39,Gs:.43}[g]]);
P.A.taps.push([T0+70,.45]);P.D.taps.push([T0+71.6,.4]);P.E.taps.push([T0+73.6,.28]);
postMessage({plan:P});
const PAN={D:-.5,A:-.15,B:.1,Cs:.3,E:-.35,Fs:.45,Gs:.6},a=70,K=Math.sqrt(2*a)*Math.exp(.5),dt=1/SR;
let done=0;
for(const g in G){
 const o=P[g],f0=G[g],F6=()=>new Float64Array(6),q=F6(),v=F6(),w=F6(),damp=F6(),c=F6(),lc=F6(),rc=F6();
 const split=1+(.12+.2*rnd())/f0;let th=rnd()*6.28,noise=0,rub=null,fp=0,press=0,vb=0;
 const taps=o.taps.map(t=>[Math.round(t[0]*SR),t[1]]),pl=Math.cos((PAN[g]+1)*Math.PI/4),pr=Math.sin((PAN[g]+1)*Math.PI/4);
 for(let m=0;m<3;m++){const n=m+2;lc[2*m]=Math.cos(n*-.28);lc[2*m+1]=Math.sin(n*-.28);rc[2*m]=Math.cos(n*.28);rc[2*m+1]=Math.sin(n*.28);}
 for(let i=0;i<N;i++){
  const t=i/SR;
  if(i%32===0){
   const [p0,p1,e]=o.pour,h=Math.max(0,Math.min(1,(t-p0)/(p1-p0))),full=e*e-1,d=.45+.55*h,lo=.45**4;
   const r=Math.sqrt((1+full)/(1+full*(d**4-lo)/(1-lo)));
   rub=null;for(const u of o.rubs)if(t>=u[0]&&t<u[0]+u[1])rub=u;
   if(rub){const k=t-rub[0],z=rub[0]+rub[1]-t,e1=Math.min(1,k/.9),e2=Math.min(1,z/.8);
    press=26*rub[2]*e1*e1*e2;vb=rub[3]*(.38+.72*Math.sin(Math.PI*(k/rub[1])**.8)**.9)*(1+.05*Math.sin(5.1*t+f0));th+=6.283*rub[4]*32/SR;}else press=0;
   for(let m=0;m<3;m++){const n=m+2,F=f0*r*RATIO[m];w[2*m]=2*Math.sin(Math.PI*F/SR);w[2*m+1]=2*Math.sin(Math.PI*F*split/SR);
    const s=S[m]*(f0/500)**.5+(rub?1.2*(m+1):0);damp[2*m]=damp[2*m+1]=Math.exp(-2*s*dt);
    c[2*m]=Math.sin(n*th)*GN[m];c[2*m+1]=-Math.cos(n*th)*GN[m];}
  }
  let F=0;
  if(press>0){let vt=0;for(let j=0;j<6;j++)vt+=c[j]*v[j];
   noise=.8*noise+.2*(rnd()*2-1);const dv=vb*(1+.12*noise)-vt;F=press*K*dv*Math.exp(-a*dv*dv);}
  for(const tp of taps)if(tp[0]===i){const an=rnd()*6.28;for(let m=0;m<3;m++){const n=m+2,k=tp[1]*.36*[1,.6,.32][m];v[2*m]+=k*Math.cos(n*an);v[2*m+1]+=k*Math.sin(n*an);}}
  let l=0,r=0;
  for(let j=0;j<6;j++){v[j]=(v[j]-w[j]*q[j]+F*c[j]*dt)*damp[j];q[j]+=w[j]*v[j];l+=lc[j]*v[j];r+=rc[j]*v[j];}
  fp+=.25*(F-fp);const ff=fp*.0005;
  L[i]+=(l+ff)*pl*1.4;R[i]+=(r+ff)*pr*1.4;
 }
 // the pouring: small bubbles, each a short note that rises a little
 const [p0,p1]=o.pour;let t=p0;
 while(t<p1){t+=-Math.log(1-rnd())*.013;const f=700+2600*rnd()**1.7,am=.085*rnd()**2*Math.max(0,Math.min(1,(t-p0)*4,(p1-t)*4+.05)),dd=.004+.018*rnd(),s=Math.floor(t*SR);let ph=0;
  for(let i=0;i<dd*6*SR&&s+i<N;i++){const y=i/SR;ph+=6.283*f*(1+y*9)/SR;const z=am*Math.sin(ph)*Math.exp(-y/dd)*Math.min(1,i/20);L[s+i]+=z*pl;R[s+i]+=z*pr;}}
 postMessage({done:++done});
}
// a room for them to ring in
const D=[1433,1789,2137,2503,2887,3251,3643,4099],B=D.map(d=>new Float32Array(d)),lp=new Float64Array(8),gg=D.map(d=>10**(-3*d/SR/3.1)),y=new Float64Array(8);
let mx=0;
for(let i=0;i<N;i++){let s=0;for(let k=0;k<8;k++){const z=B[k][i%D[k]];lp[k]+=.45*(z-lp[k]);y[k]=lp[k]*gg[k];s+=y[k];}
 for(let k=0;k<8;k++)B[k][i%D[k]]=y[k]-s/4+(k%2?R[i]:L[i])*.35;
 const fade=Math.min(1,(LEN-i/SR)/4);
 L[i]=(L[i]*.75+(y[0]+y[2]-y[4]+y[6])*.42)*fade;R[i]=(R[i]*.75+(y[1]-y[3]+y[5]+y[7])*.42)*fade;mx=Math.max(mx,Math.abs(L[i]),Math.abs(R[i]));}
const wav=new DataView(new ArrayBuffer(44+N*4)),str=(p,s)=>{for(let i=0;i<4;i++)wav.setUint8(p+i,s.charCodeAt(i));},u32=(p,x)=>wav.setUint32(p,x,true),u16=(p,x)=>wav.setUint16(p,x,true);
str(0,'RIFF');u32(4,36+N*4);str(8,'WAVE');str(12,'fmt ');u32(16,16);u16(20,1);u16(22,2);u32(24,SR);u32(28,SR*4);u16(32,4);u16(34,16);str(36,'data');u32(40,N*4);
for(let i=0;i<N;i++){wav.setInt16(44+i*4,Math.round(L[i]/mx*27000),true);wav.setInt16(46+i*4,Math.round(R[i]/mx*27000),true);}
postMessage({wav:wav.buffer},[wav.buffer]);
};
