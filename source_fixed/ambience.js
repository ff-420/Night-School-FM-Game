/* ---------- AMB: room tone and little noises for the hang-out places. All synthesised with Web Audio (no samples, no network) ----------
   Only for hang-out mode: lessons listen to the real piano through the microphone, so call AMB.stop() before the mic is used.
   AMB.start(ctx, dest)      begin (twice is fine)            AMB.stop()   fade out in 0.3 s and let go of every node and timer
   AMB.place('studio'|'roof'|'pool')                          AMB.weather('clear'|'rain')
   AMB.act(id, on)           id is a spot id ('kettle') or an act name ('water'). Spot ids say more: act 'toast' covers sink, kettle and toaster.
                             True if the id is known, so AMB.act(spot, true) || AMB.act(actName, true) works. act(null, false) ends them all.
   AMB.hit(name, surface)    switchOn switchOff step door splash xp levelup pop;  hit('step', 'rug'|'wood'|'concrete'|'tile')
   AMB.volume(0..1)          AMB.duck(on)   lower everything while she speaks
   Place, weather, volume and duck are remembered while stopped. Acts and hits are ignored while stopped.
   Signal path:  layer (fade in, fade out) -> beds / fx -> duck -> volume -> lowpass -> stop fade -> dest.   Pool only: a send from fx and the bed to a reverb */
const AMB=(()=>{
const TAU=Math.PI*2,FADE=.3,CROSS=1.4,MAXSHOT=20,MAXACT=3,DUCK=.32,has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const rnd=(a,b)=>a+Math.random()*(b-a),any=a=>a[Math.floor(Math.random()*a.length)],unit=v=>Math.max(0,Math.min(1,+v||0));
let S=null,want={place:'studio',rain:false,vol:1,duck:false},store=new Map(),fading=new Set();

/* ---------- buffers: each is computed once per sample rate, the first time it is needed ---------- */
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* in-place biquad. ring=true treats x as an endless loop: one silent lap settles the filter, so the seam is as smooth as any other sample */
function filt(x,sr,type,f,q=.707,ring=false){const w=TAU*Math.min(f,sr*.47)/sr,c=Math.cos(w),al=Math.sin(w)/2/q,a0=1+al,[b0,b1,b2]=type==='lp'?[(1-c)/2,1-c,(1-c)/2]:type==='hp'?[(1+c)/2,-1-c,(1+c)/2]:[al,0,-al];
  let x1=0,x2=0,y1=0,y2=0;for(let lap=ring?0:1;lap<2;lap++)for(let i=0;i<x.length;i++){const v=x[i],y=(b0*v+b1*x1+b2*x2+2*c*y1-(1-al)*y2)/a0;x2=x1;x1=v;y2=y1;y1=y>1e-18||y<-1e-18?y:0;if(lap)x[i]=y}return x}
const white=(n,R)=>{const x=new Float64Array(n);for(let i=0;i<n;i++)x[i]=R()*2-1;return x};
function level(x,rms){let e=0,m=0;for(const v of x)m+=v;m/=x.length;for(let i=0;i<x.length;i++){x[i]-=m;e+=x[i]*x[i]}const k=rms/Math.sqrt(e/x.length||1);for(let i=0;i<x.length;i++)x[i]*=k;return x}
/* add a short grain to a loop, wrapping round the seam */
function grain(x,at,len,f){const n=x.length;for(let i=0;i<len;i++)x[(at+i)%n]+=f(i)}
/* a water bubble: a small sine that rises as it dies */
function drop(x,sr,at,f,a,q=.045){const d=q*f+9,len=Math.round(sr*4.5/d),k=Math.exp(-d/sr),n=x.length,on=.0012*sr;let ph=0,w=TAU*f/sr,dw=TAU*.12*d*f/sr/sr,e=a;for(let i=0,j=at%n;i<len;i++){ph+=w;w+=dw;e*=k;x[j]+=e*Math.sin(ph)*(i<on?i/on:len-i<60?(len-i)/60:1);if(++j===n)j=0}}
/* loops: [seconds, build(n, R, sr) -> one or two channels]. Levelled to RMS .1. The right channel is the left one, started elsewhere in the loop */
const two=f=>(n,R,sr)=>{const x=f(n,R,sr),k=Math.floor(n*.41),y=new Float64Array(n);y.set(x.subarray(k));y.set(x.subarray(0,k),n-k);return[x,y]};
const LOOP={
  pink:[7.3,two((n,R)=>{const x=white(n,R);let a=0,b=0,c=0;for(let lap=0;lap<2;lap++)for(let i=0;i<n;i++){const w=x[i];a=.997*a+.0299*w;b=.963*b+.0744*w;c=.57*c+.2592*w;if(lap)x[i]=a*2+b*2+c*1.6+w*.18}return x})],
  brown:[9.7,two((n,R,sr)=>filt(filt(white(n,R),sr,'lp',60,.5,true),sr,'hp',45,.6,true))],
  /* mains hum: whole cycles in one second */
  hum:[1,(n)=>{const x=new Float64Array(n);for(const [f,a] of [[50,.5],[100,1],[150,.4],[200,.35],[300,.16],[400,.06]])for(let i=0;i<n;i++)x[i]+=a*Math.sin(TAU*f*i/n+f);return[x]}],
  crackle:[11,(n,R,sr)=>{const x=new Float64Array(n);for(let k=0;k<150;k++){const a=.12+.7*R()**3,w=5+R()*16;grain(x,Math.floor(R()*n),160,i=>a*(R()*2-1)*Math.exp(-i/w))}return[filt(filt(x,sr,'lp',4200,.6,true),sr,'hp',350,.6,true)]}],
  /* water against tiles: slow sloshes, each trailing a few bubbles */
  lap:[13,two((n,R,sr)=>{const x=white(n,R),e=new Float64Array(n);for(let k=0;k<11;k++){const p=Math.floor((k+R()*.8)/11*n),L=Math.floor((.7+R()*.9)*sr),a=.4+R()*.6;grain(e,p,L,i=>a*Math.sin(Math.PI*(i/L)**.6)**2)}
    filt(filt(x,sr,'lp',900,.6,true),sr,'hp',180,.6,true);for(let i=0;i<n;i++)x[i]*=e[i]*.5+.015;for(let k=0;k<46;k++)drop(x,sr,Math.floor(R()*n),260+R()*620,.02+.06*R()*R());return x})],
  trickle:[5.3,(n,R,sr)=>{const x=white(n,R);filt(filt(x,sr,'lp',2600,.6,true),sr,'hp',700,.6,true);for(let i=0;i<n;i++)x[i]*=.05;for(let k=0;k<420;k++)drop(x,sr,Math.floor(R()*n),520+R()*1500,.02+.11*R()*R(),.05);return[x]}],
  boil:[6.1,two((n,R,sr)=>{const x=white(n,R);filt(filt(x,sr,'lp',520,.6,true),sr,'hp',90,.6,true);for(let i=0;i<n;i++)x[i]*=.35;for(let k=0;k<460;k++)drop(x,sr,Math.floor(R()*n),150+R()*560,.03+.13*R()*R(),.06);return x})],
  /* two breaths of purr: soft 25 Hz pulses, a little faster breathing out */
  purr:[5.2,(n,R,sr)=>{const x=white(n,R);filt(filt(x,sr,'lp',420,.7,true),sr,'hp',70,.7,true);let ph=0;for(let i=0;i<n;i++){const t=i/sr,b=t%2.6,out=b>1.25,u=out?(b-1.25)/1.35:b/1.25,e=Math.sin(Math.PI*Math.max(0,Math.min(1,(u-.04)/.92)))**.7*(out?1:.62);ph+=(out?26:23)/sr;const p=ph%1;x[i]*=e*(Math.min(1,p/.12)*Math.exp(-p*4.2)+.06)}return[x]}],
  /* a voice in another room: phrases of vowel-ish buzz, no words */
  murmur:[12,(n,R,sr)=>{const x=new Float64Array(n),y=new Float64Array(n);let t=.15;while(t<11.2){const f0=any2(R,[104,118,176,192]),end=Math.min(11.6,t+1.2+R()*1.9);while(t<end-.12){const L=.09+R()*.15,a=.4+R()*.6,f=f0*(.88+R()*.26),g=f*(.9+R()*.16),to=R()<.5?x:y,len=Math.floor(L*sr);let ph=0;
      grain(to,Math.floor(t*sr),len,i=>{const u=i/len;ph+=(f+(g-f)*u)/sr;const p=ph%1;return a*(p<.35?Math.sin(Math.PI*p/.35):-.32)*Math.sin(Math.PI*u)**1.3});t+=L*(.85+R()*.4)}t+=.25+R()*.8}
    filt(x,sr,'bp',420,1.1,true);filt(y,sr,'bp',680,1.3,true);for(let i=0;i<n;i++)x[i]+=y[i];return[filt(filt(x,sr,'lp',1100,.6,true),sr,'hp',140,.7,true)]}],
  fire:[9.1,(n,R,sr)=>{const x=white(n,R);filt(filt(x,sr,'lp',260,.6,true),sr,'hp',60,.6,true);for(let i=0;i<n;i++)x[i]*=.5+.2*Math.sin(TAU*3*i/n)+.15*Math.sin(TAU*7*i/n+1);const c=new Float64Array(n);for(let k=0;k<120;k++){const a=.08+.75*R()**4,w=10+R()*50;grain(c,Math.floor(R()*n),500,i=>a*(R()*2-1)*Math.exp(-i/w)*Math.min(1,i/8))}filt(filt(c,sr,'lp',2600,.7,true),sr,'hp',300,.7,true);for(let i=0;i<n;i++)x[i]+=c[i];return[x]}],
  roll:[4.7,(n,R,sr)=>{const x=white(n,R);filt(filt(x,sr,'lp',620,.8,true),sr,'hp',90,.7,true);for(let i=0;i<n;i++){const s=Math.sin(TAU*2*i/n);x[i]*=.35+.65*s*s}for(let k=0;k<9;k++){const p=Math.floor((k+R()*.3)/9*n),a=.12+R()*.12;grain(x,p,2400,i=>a*Math.sin(TAU*150*i/sr)*Math.exp(-i/420)*Math.min(1,i/40)*Math.min(1,(2400-i)/200))}return[x]}],
  /* drops on glass, and drops on everything else */
  panes:[8.3,two((n,R,sr)=>{const x=new Float64Array(n);for(let k=0;k<330;k++){const f=700+R()*1500,a=.08+.4*R()**2,w=(.0025+R()*.004)*sr;grain(x,Math.floor(R()*n),Math.round(w*7),i=>a*Math.sin(TAU*f*i/sr)*Math.exp(-i/w)*Math.min(1,i/20))}return filt(x,sr,'lp',2400,.6,true)})],
  patter:[6.7,two((n,R,sr)=>{const x=new Float64Array(n);for(let k=0;k<2400;k++){const a=.12+.5*R()**2,w=6+R()*30;grain(x,Math.floor(R()*n),220,i=>a*(R()*2-1)*Math.exp(-i/w))}return filt(filt(x,sr,'lp',3000,.6,true),sr,'hp',300,.6,true)})],
  /* a printer head sliding to and fro: whole passes, silent at each end */
  motor:[6,(n,R,sr)=>{const x=new Float64Array(n);let t=0;while(t<5.7){const L=Math.min(5.8-t,.25+R()*.7),f=150+R()*70,len=Math.floor(L*sr);let ph=0;grain(x,Math.floor(t*sr),len,i=>{const u=i/len,e=Math.min(1,u/.15,(1-u)/.15);ph+=f*(.6+.4*e)/sr;return e*(Math.sin(TAU*ph)+.35*Math.sin(TAU*2*ph)+.12*(R()*2-1))});t+=L+.02+R()*.05}return[filt(x,sr,'lp',700,.6,true)]}],
  /* what leaks out of her headphones: a tick and a thud, 120 to the minute, to match the bounce of the picture */
  bleed:[4,(n,R,sr)=>{const x=new Float64Array(n),b=sr/2;for(let k=0;k<8;k++){grain(x,Math.round(k*b),Math.round(.12*sr),i=>.9*Math.sin(TAU*(95*i/sr+1.1*(1-Math.exp(-i/sr/.02))))*Math.exp(-i/sr/.028)*Math.min(1,i/90));for(const [o,a] of [[.5,.5],[.25,.13],[.78,.18]])grain(x,Math.round((k+o)*b),Math.round(.05*sr),i=>a*(.8+.4*R())*(R()*2-1)*Math.exp(-i/sr/.009)*Math.min(1,i/30))}return[filt(filt(x,sr,'lp',3200,.6,true),sr,'hp',110,.6,true)]}]
};
function any2(R,a){return a[Math.floor(R()*a.length)]}
/* one-shots: [seconds, build(n, R, sr) -> samples, peak level when played]. Trimmed to start and end at zero */
const nz=(n,R,sr,lo,hi,env)=>{const x=white(n,R);filt(filt(x,sr,'lp',hi,.65),sr,'hp',lo,.65);for(let i=0;i<n;i++)x[i]*=env(i/sr);return x};
const tone=(n,sr,f,env,bend=0,bt=.03)=>{const x=new Float64Array(n);let ph=0;for(let i=0;i<n;i++){const t=i/sr;ph+=TAU*f*(1+bend*Math.exp(-t/bt))/sr;x[i]=Math.sin(ph)*env(t)}return x};
const dec=(tau,at=0,a=1,up=.002)=>t=>t<at?0:a*Math.min(1,(t-at)/up)*Math.exp(-(t-at)/tau),hump=(at,L,a=1,k=2)=>t=>t<at||t>at+L?0:a*Math.max(0,Math.sin(Math.PI*(t-at)/L))**k;
const peak=x=>{let p=0;for(const v of x)p=Math.max(p,Math.abs(v));return p||1},sum=(...l)=>{const x=l[0][0],o=new Float64Array(x.length);for(const [y,a] of l){const k=a/peak(y);for(let i=0;i<o.length;i++)o[i]+=y[i]*k}return o};
/* wood or metal complaining: stick-slip pulses through a few resonances */
const creak=(n,R,sr,lo,hi,res)=>{const x=new Float64Array(n);let ph=0;for(let i=0;i<n;i++){const u=i/n;ph+=(lo+(hi-lo)*Math.sin(Math.PI*u*.8)+(R()-.5)*30)/sr;if(ph>=1){ph-=1;x[i]=.6+R()*.4}}
  const o=new Float64Array(n);for(const [f,q,a] of res){const y=filt(Float64Array.from(x),sr,'bp',f,q);for(let i=0;i<n;i++)o[i]+=y[i]*a}for(let i=0;i<n;i++)o[i]*=Math.sin(Math.PI*i/n)**1.4;return filt(o,sr,'lp',2200)};
const water=(n,R,sr,k,from,to,lo,hi,a)=>{const x=new Float64Array(n);for(let j=0;j<k;j++)drop(x,sr,Math.floor((from+(to-from)*R()**1.6)*sr),lo+R()*(hi-lo),a*(.2+.8*R()));return x};
const SHOT={
  switchOn:[.09,(n,R,sr)=>sum([nz(n,R,sr,900,3200,dec(.004)),1],[nz(n,R,sr,500,2200,dec(.007,.022)),.6],[tone(n,sr,240,dec(.012,.022)),.35]),.075],
  switchOff:[.09,(n,R,sr)=>sum([nz(n,R,sr,600,2300,dec(.005)),1],[nz(n,R,sr,400,1500,dec(.007,.018)),.5],[tone(n,sr,185,dec(.014)),.4]),.07],
  rug:[.2,(n,R,sr)=>sum([tone(n,sr,92,dec(.03,0,1,.008),.4),1],[nz(n,R,sr,90,480,hump(0,.15)),.7]),.06],
  wood:[.2,(n,R,sr)=>sum([tone(n,sr,128,dec(.028,0,1,.003),.3),1],[tone(n,sr,335,dec(.014,.004)),.35],[nz(n,R,sr,250,1300,dec(.012,.003)),.5]),.078],
  concrete:[.18,(n,R,sr)=>sum([nz(n,R,sr,160,1100,dec(.018,0,1,.004)),1],[tone(n,sr,105,dec(.02,0,1,.004),.3),.7],[nz(n,R,sr,700,2200,hump(.03,.1)),.22]),.07],
  tile:[.16,(n,R,sr)=>sum([nz(n,R,sr,500,2300,dec(.007)),.8],[tone(n,sr,610,dec(.01)),.4],[tone(n,sr,140,dec(.02,0,1,.003),.3),.8]),.072],
  door:[1.1,(n,R,sr)=>sum([nz(n,R,sr,500,2400,dec(.008,.01)),.45],[nz(n,R,sr,500,1900,dec(.01,.09)),.3],[creak(n,R,sr,16,34,[[420,6,1],[760,8,.6]]),.16],[tone(n,sr,82,dec(.06,.72,1,.005)),1],[nz(n,R,sr,90,700,dec(.035,.72,1,.003)),.6],[nz(n,R,sr,700,2200,dec(.007,.79)),.25]),.09],
  splash:[1.5,(n,R,sr)=>sum([nz(n,R,sr,180,2400,t=>dec(.2,0,1,.012)(t)+.35*hump(.22,.7)(t)),1],[tone(n,sr,95,dec(.07,0,1,.008),.5,.05),.6],[water(n,R,sr,42,.08,1.1,240,1100,.5),.4]),.13],
  xp:[.5,(n,R,sr)=>sum([tone(n,sr,740,dec(.1,0,1,.005),-.06,.02),1],[tone(n,sr,1480,dec(.045,0,1,.004)),.22]),.055],
  levelup:[1.7,(n,R,sr)=>sum(...[[330,0],[440,.09],[587,.18],[880,.3]].map(([f,a],i)=>[tone(n,sr,f,dec(.34,a,1,.02)),.8-.12*i]),[nz(n,R,sr,900,2600,hump(0,1.1)),.05]),.065],
  pop:[.12,(n,R,sr)=>tone(n,sr,620,dec(.022,0,1,.003),-.55,.018),.07],
  /* things around the rooms */
  click:[.07,(n,R,sr)=>sum([nz(n,R,sr,700,2500,dec(.005)),1],[tone(n,sr,310,dec(.01)),.5]),.07],
  clunk:[.22,(n,R,sr)=>sum([tone(n,sr,118,dec(.035,0,1,.003),.3),1],[nz(n,R,sr,200,1500,dec(.014)),.6],[nz(n,R,sr,300,1100,dec(.012,.055)),.35]),.07],
  toast:[.4,(n,R,sr)=>sum([nz(n,R,sr,400,2300,dec(.01)),.9],[tone(n,sr,205,dec(.05),.25),.8],[tone(n,sr,517,dec(.09)),.22],[nz(n,R,sr,200,1000,dec(.02,.15)),.35]),.09],
  flick:[.16,(n,R,sr)=>sum([nz(n,R,sr,350,2000,hump(0,.07)),.7],[tone(n,sr,170,dec(.016,.05)),.7],[nz(n,R,sr,200,1100,dec(.012,.05)),.6]),.05],
  slide:[.5,(n,R,sr)=>sum([nz(n,R,sr,300,1500,hump(0,.36)),1],[tone(n,sr,125,dec(.03,.37)),.8]),.04],
  page:[.42,(n,R,sr)=>nz(n,R,sr,700,2900,t=>hump(0,.3,1,1.5)(t)*(.6+.4*Math.sin(t*95)**2)+.5*hump(.28,.12)(t)),.035],
  cloth:[.5,(n,R,sr)=>nz(n,R,sr,160,1200,t=>hump(0,.2)(t)+.6*hump(.18,.28)(t)),.055],
  cushion:[.6,(n,R,sr)=>sum([nz(n,R,sr,80,520,t=>hump(0,.16)(t)+.4*hump(.1,.45)(t)),1],[tone(n,sr,70,dec(.06,.02,1,.015)),.7]),.06],
  hanger:[.16,(n,R,sr)=>sum([tone(n,sr,1270,dec(.018)),.5],[tone(n,sr,1910,dec(.012,.02)),.3],[nz(n,R,sr,500,2300,dec(.008)),.7]),.03],
  hinge:[.8,(n,R,sr)=>creak(n,R,sr,22,58,[[480,7,1],[830,9,.7],[1400,9,.3]]),.035],
  rope:[1.1,(n,R,sr)=>creak(n,R,sr,14,38,[[340,6,1],[610,8,.7],[1020,8,.25]]),.03],
  mast:[1.7,(n,R,sr)=>sum([creak(n,R,sr,9,22,[[230,9,1],[415,12,.8],[905,14,.3]]),1],[tone(n,sr,196,dec(.4,.5,1,.05)),.12]),.034],
  knock:[.7,(n,R,sr)=>sum([tone(n,sr,148,dec(.16)),1],[tone(n,sr,261,dec(.11)),.5],[tone(n,sr,437,dec(.07)),.25],[nz(n,R,sr,200,1300,dec(.01)),.4]),.06],
  coo:[1.15,(n,R,sr)=>{const x=new Float64Array(n);let ph=0;for(let i=0;i<n;i++){const t=i/sr,e=hump(0,.28,.7)(t)+hump(.34,.72,1,1.2)(t);ph+=TAU*(292+46*Math.sin(Math.PI*Math.min(1,t/.9)))/sr;x[i]=(Math.sin(ph)+.12*Math.sin(2*ph))*e*(.72+.28*Math.sin(TAU*21*t))}return x},.035],
  wings:[.75,(n,R,sr)=>nz(n,R,sr,170,1300,t=>{let e=0;for(let k=0;k<9;k++)e+=(1-k*.09)*hump(k*.075,.07)(t);return e}),.055],
  seed:[.45,(n,R,sr)=>{const x=new Float64Array(n);for(let k=0;k<26;k++){const a=.2+R()*.8,w=10+R()*20;grain(x,Math.floor(R()**1.4*.36*sr),240,i=>a*(R()*2-1)*Math.exp(-i/w))}return filt(filt(x,sr,'lp',2600),sr,'hp',500)},.03],
  dab:[.09,(n,R,sr)=>sum([tone(n,sr,210,dec(.012)),1],[nz(n,R,sr,300,1500,dec(.006)),.5]),.045],
  drip:[.35,(n,R,sr)=>{const x=new Float64Array(n);drop(x,sr,0,760,1,.03);drop(x,sr,Math.floor(.05*sr),1040,.4,.035);return x},.03],
  glub:[.4,(n,R,sr)=>{const x=new Float64Array(n);drop(x,sr,0,170,1,.06);drop(x,sr,Math.floor(.11*sr),235,.6,.06);return x},.03],
  stroke:[1.1,(n,R,sr)=>sum([nz(n,R,sr,160,1300,t=>hump(0,.75,1,1.6)(t)+.3*hump(.5,.55)(t)),1],[water(n,R,sr,16,.2,.85,230,780,.5),.45]),.07],
  slosh:[1.6,(n,R,sr)=>sum([nz(n,R,sr,120,760,hump(0,1.5)),1],[water(n,R,sr,9,.3,1.3,210,560,.5),.4]),.04],
  squeak:[.3,(n,R,sr)=>filt(tone(n,sr,520,t=>hump(0,.28)(t)*(.7+.3*Math.sin(t*330)),.25,.12),sr,'lp',1500),.014],
  board:[.7,(n,R,sr)=>sum([tone(n,sr,86,t=>dec(.13)(t)*(.6+.4*Math.cos(TAU*13*t)),.2),1],[nz(n,R,sr,150,1000,dec(.014)),.5]),.08],
  puff:[.8,(n,R,sr)=>nz(n,R,sr,300,1500,hump(0,.7)),.016],
  punch:[.28,(n,R,sr)=>sum([tone(n,sr,74,dec(.05,0,1,.004),.6),1],[nz(n,R,sr,120,850,dec(.022)),.8]),.1],
  chain:[.5,(n,R,sr)=>{const x=new Float64Array(n);for(let k=0;k<9;k++){const f=1100+R()*900,a=.3+R()*.7;grain(x,Math.floor(R()*.38*sr),Math.round(.05*sr),i=>a*Math.sin(TAU*f*i/sr)*Math.exp(-i/sr/.009)*Math.min(1,i/50))}return x},.014],
  ball:[.25,(n,R,sr)=>sum([tone(n,sr,112,dec(.035,0,1,.003),.35),1],[tone(n,sr,420,dec(.02)),.2],[nz(n,R,sr,150,900,dec(.012)),.45]),.075],
  net:[.4,(n,R,sr)=>nz(n,R,sr,700,2600,hump(0,.3)),.03],
  ping:[.08,(n,R,sr)=>sum([tone(n,sr,1020,dec(.011)),1],[nz(n,R,sr,500,2400,dec(.004)),.5]),.07],
  glass:[.5,(n,R,sr)=>sum([tone(n,sr,1480,dec(.09)),.6],[tone(n,sr,2230,dec(.05)),.25],[nz(n,R,sr,600,2200,dec(.006)),.4]),.022],
  crunch:[.24,(n,R,sr)=>nz(n,R,sr,300,1900,t=>hump(0,.1)(t)*(.4+.6*Math.sin(t*410)**2)+.5*hump(.11,.1)(t)),.035],
  pass:[6.5,(n,R,sr)=>nz(n,R,sr,60,330,hump(0,6.5,1,2.4)),.022],
  /* single notes for her noodling. Order and gaps are random, so they never add up to a tune */
  key:[1.6,(n,R,sr)=>sum([tone(n,sr,262,dec(.36,0,1,.006)),1],[tone(n,sr,524,dec(.16,0,1,.005)),.22],[nz(n,R,sr,150,900,dec(.01)),.12]),.04],
  pluck:[1.8,(n,R,sr)=>{const x=new Float64Array(n),P=Math.round(sr/147),b=filt(white(P,R),sr,'lp',1500);for(let i=0;i<n;i++)x[i]=i<P?b[i]:.4975*(x[i-P]+x[i-P-1<0?0:i-P-1]);return filt(filt(x,sr,'hp',90),sr,'lp',1700)},.04]
};
function buffer(ctx,kind,name){const sr=ctx.sampleRate,k=kind+name+sr;let b=store.get(k);if(b)return b;let seed=7;for(const c of kind+name)seed=seed*31+c.charCodeAt(0)|0;const R=rng(seed);let ch;
  if(kind==='verb'){const n=Math.round(1.7*sr);ch=[0,1].map(()=>{const x=new Float64Array(n);let lp=0;for(let i=0;i<n;i++){const t=i/sr;lp+=(.1+.4*Math.exp(-t*3))*((R()*2-1)-lp);x[i]=lp*Math.exp(-t*4)*Math.min(1,t/.02)*Math.min(1,(n-i)/(.2*sr))}return filt(x,sr,'hp',160)})}
  else if(kind==='loop'){const n=Math.round(LOOP[name][0]*sr);ch=LOOP[name][1](n,R,sr).map(x=>level(x,.1))}
  else{const n=Math.round(SHOT[name][0]*sr),x=filt(SHOT[name][1](n,R,sr),sr,'hp',38,.6),a=Math.round(.0012*sr),z=Math.min(n>>1,Math.round(.03*sr)),p=peak(x);for(let i=0;i<n;i++)x[i]*=Math.min(1,i/a,(n-1-i)/z)/p;ch=[x]}
  b=ctx.createBuffer(ch.length,ch[0].length,sr);ch.forEach((x,i)=>b.getChannelData(i).set(x));store.set(k,b);return b}

/* ---------- layers: a group of nodes that fades in, fades out, and is then taken apart ---------- */
const gain=(ctx,v)=>{const g=ctx.createGain();g.gain.value=v;return g};
function layer(s,to,fade){const c=s.ctx,t=c.currentTime,a=gain(c,0),z=gain(c,1);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(1,t+fade);a.connect(z);z.connect(to);
  const L={s,in:a,z,src:new Set(),nodes:[a,z],timers:new Set(),dead:false,free:new Set()};s.layers.add(L);return L}
function after(L,sec,f){if(L.s.offline)return;const id=setTimeout(()=>{L.timers.delete(id);if(!L.dead)f()},sec*1000);L.timers.add(id)}
function fadeOut(L,sec){if(L.dead)return;L.dead=true;for(const id of L.timers)clearTimeout(id);L.timers.clear();const s=L.s,t=s.ctx.currentTime;L.z.gain.setValueAtTime(1,t);L.z.gain.linearRampToValueAtTime(0,t+sec);
  if(s.offline)return;const id=setTimeout(()=>{s.timers.delete(id);drop1(L)},sec*1000+80);s.timers.add(id)}
function drop1(L){L.dead=true;for(const id of L.timers)clearTimeout(id);L.timers.clear();for(const x of L.src){x.onended=null;try{x.stop()}catch(e){}x.disconnect()}L.src.clear();for(const f of [...L.free])f();L.free.clear();for(const n of L.nodes)n.disconnect();L.nodes=[];L.s.layers.delete(L)}
/* a looped buffer through optional filters. sway = [[Hz, depth], ...] rocks the level slowly */
function loop(L,name,g,{lp=0,hp=0,bp=0,q=.6,rate=1,sway=null,to=L.in,start=0}={}){const c=L.s.ctx,x=c.createBufferSource(),b=buffer(c,'loop',name);x.buffer=b;x.loop=true;x.playbackRate.value=rate;let o=x,f=null;
  for(const [type,hz] of [['highpass',hp],['bandpass',bp],['lowpass',lp]])if(hz){f=c.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=type==='bandpass'?q:-3;o.connect(f);o=f;L.nodes.push(f)}
  const v=gain(c,g);o.connect(v);v.connect(to);L.nodes.push(v);
  if(sway)for(const [hz,d] of sway){const w=c.createOscillator(),k=gain(c,g*d);w.frequency.value=hz*rnd(.9,1.1);w.connect(k);k.connect(v.gain);w.start();L.src.add(w);L.nodes.push(k)}
  x.start(start||c.currentTime,Math.random()*b.duration);L.src.add(x);return{src:x,g:v.gain,f:f&&f.frequency}}
/* end a loop early, inside a layer that lives on */
function endLoop(L,h,at){h.src.onended=()=>{L.src.delete(h.src);h.src.disconnect()};h.src.stop(at)}
/* one-shot. In a layer it fades with the layer; without one it goes straight to fx */
function shot(s,name,{L=null,in:wait=0,g=1,rate=1,pan=0,vary=.05,to=null}={}){if(L&&L.dead)return false;const c=s.ctx,t=c.currentTime+wait;if(s.shots.size>=MAXSHOT&&!s.offline)return false;
  const x=c.createBufferSource(),v=gain(c,SHOT[name][2]*g),nodes=[v];x.buffer=buffer(c,'shot',name);x.playbackRate.value=rate*rnd(1-vary,1+vary);x.connect(v);let o=v;if(pan&&c.createStereoPanner){o=c.createStereoPanner();o.pan.value=pan;v.connect(o);nodes.push(o)}
  o.connect(to||(L?L.in:s.fx));const own=L?L.src:s.src;own.add(x);s.shots.add(x);const done=()=>{s.shots.delete(x);if(L)L.free.delete(done);for(const n of nodes)n.disconnect()};if(L)L.free.add(done);
  x.onended=()=>{own.delete(x);x.disconnect();done()};x.start(t);return true}
/* do f again and again with random gaps (or a fixed one, which does not drift). Offline contexts get the whole run at once */
function every(L,a,b,f,first=rnd(a,b)){const s=L.s;if(s.offline){for(let t=first,k=0;t<s.offline;t+=rnd(a,b))f(t,k++);return}let k=0,due=s.ctx.currentTime+first;const go=()=>{const now=s.ctx.currentTime;if(s.ctx.state==='running'&&!(typeof document!=='undefined'&&document.hidden))f(0,k++);due=Math.max(due+rnd(a,b),now+.05);after(L,due-now,go)};after(L,first,go)}

/* ---------- beds ---------- */
const BED={
  studio(L){const s=L.s;loop(L,'hum',.016);loop(L,'crackle',.0062);loop(L,'brown',.05,{lp:300,sway:[[.05,.3]]});every(L,16,42,at=>shot(s,'pass',{L,in:at,pan:rnd(-.5,.5),vary:.15}))},
  roof(L){const s=L.s;const w=loop(L,'pink',.07,{bp:380,q:.7,sway:[[.07,.32],[.117,.22]]}),c=s.ctx,o=c.createOscillator(),k=gain(c,130);o.frequency.value=.083;o.connect(k);k.connect(w.f);o.start();L.src.add(o);L.nodes.push(k);
    loop(L,'brown',.07,{lp:420,sway:[[.041,.25]]});every(L,9,24,at=>shot(s,'pass',{L,in:at,g:1.3,pan:rnd(-.7,.7),vary:.2}));every(L,11,30,at=>shot(s,Math.random()<.6?'rope':'mast',{L,in:at,g:rnd(.5,1),pan:rnd(-.5,.5),vary:.12}))},
  pool(L){const s=L.s,c=s.ctx,inn=gain(c,.55),v=c.createConvolver(),out=gain(c,1);v.buffer=buffer(c,'verb','');inn.connect(v);v.connect(out);out.connect(L.in);s.fx.connect(inn);L.nodes.push(inn,v,out);L.free.add(()=>{try{s.fx.disconnect(inn)}catch(e){}});
    const wet=gain(c,1);wet.connect(L.in);wet.connect(inn);L.nodes.push(wet);loop(L,'lap',.07,{to:wet});loop(L,'hum',.012,{rate:.98});loop(L,'brown',.035,{lp:240});every(L,4,13,at=>shot(s,'drip',{L,in:at,to:wet,g:rnd(.3,.9),pan:rnd(-.7,.7),vary:.2}))}
};
const RAIN={
  studio(L){loop(L,'pink',.07,{lp:900,hp:150,sway:[[.06,.2]]});loop(L,'panes',.022)},
  roof(L){loop(L,'pink',.11,{lp:3200,hp:350,sway:[[.05,.2]]});loop(L,'patter',.045)},
  pool(L){loop(L,'pink',.085,{lp:520,hp:120,sway:[[.06,.2]]})}
};

/* ---------- things she does. A number returned means it is over after that many seconds ---------- */
const DOES={
  kettle(L){const s=L.s,t=s.ctx.currentTime;shot(s,'click',{L,g:.7});const a=loop(L,'pink',.004,{bp:320,q:.8}),b=loop(L,'boil',.0001);
    a.g.setValueAtTime(.004,t);a.g.exponentialRampToValueAtTime(.16,t+6.4);a.g.setTargetAtTime(0,t+7,.25);a.f.setValueAtTime(320,t);a.f.exponentialRampToValueAtTime(1050,t+6.4);
    b.g.setValueAtTime(.0001,t);b.g.setValueAtTime(.0008,t+3);b.g.exponentialRampToValueAtTime(.13,t+6.8);b.g.setTargetAtTime(0,t+7,.45);endLoop(L,a,t+9.4);endLoop(L,b,t+9.4);shot(s,'click',{L,in:7,g:1.1});return 9.6},
  toaster(L){const s=L.s;shot(s,'clunk',{L});const h=loop(L,'hum',.012,{rate:1}),t=s.ctx.currentTime;h.g.setValueAtTime(.012,t+6.5);h.g.linearRampToValueAtTime(0,t+6.52);endLoop(L,h,t+6.6);shot(s,'toast',{L,in:6.5});return 7.4},
  tap(L){const t=L.s.ctx.currentTime;shot(L.s,'dab',{L,g:.7});for(const h of [loop(L,'trickle',.09),loop(L,'pink',.07,{bp:1100,q:.7})]){h.g.setTargetAtTime(0,t+5,.12);endLoop(L,h,t+6.2)}shot(L.s,'dab',{L,in:5,g:.7});for(const d of [5.9,6.5,7.4])shot(L.s,'drip',{L,in:d,g:.6});return 8},
  watering(L){loop(L,'trickle',.12);loop(L,'pink',.025,{bp:1300,q:.7})},
  records(L){every(L,.32,1.25,at=>shot(L.s,'flick',{L,in:at,g:rnd(.5,1),vary:.14}),.3);every(L,3.5,7,at=>shot(L.s,'slide',{L,in:at}))},
  books(L){every(L,1.3,3,at=>shot(L.s,Math.random()<.5?'slide':'page',{L,in:at,g:rnd(.6,1),vary:.12}),.4)},
  read(L){every(L,4,9,at=>shot(L.s,'page',{L,in:at,g:rnd(.6,1),vary:.1}),2);shot(L.s,'cushion',{L,g:.8})},
  decks(L){loop(L,'bleed',.13);every(L,2.4,6,at=>shot(L.s,any(['click','dab','slide']),{L,in:at,g:.5,vary:.1}))},
  keyboard(L){const N=[.75,.8409,1,1.122,1.3348,1.4983,1.7818];let last=0;every(L,.34,1.3,at=>{let r=any(N);if(r===last)r=any(N);last=r;shot(L.s,'key',{L,in:at,rate:r,vary:0,g:rnd(.5,1)})},.5)},
  guitar(L){const N=[[1,1.3348,1.7818,2.2449],[.7492,1,1.3348,1.7818],[1,1.4983,2,2.2449]];every(L,1.9,3.8,at=>{const up=Math.random()<.4,c=any(N);(up?[...c].reverse():c).forEach((r,i)=>shot(L.s,'pluck',{L,in:at+i*.028,rate:r,vary:.002,g:rnd(.5,.8)}))},.5)},
  computer(L){loop(L,'pink',.016,{bp:480,q:.6});every(L,1.6,5,at=>{shot(L.s,'click',{L,in:at,g:.35,vary:.1})})},
  mic(L){shot(L.s,'punch',{L,in:.4,g:.4});shot(L.s,'punch',{L,in:.75,g:.35});shot(L.s,'hinge',{L,in:1.4,g:.5});return 2.6},
  printer(L){loop(L,'motor',.05);loop(L,'pink',.02,{bp:600,q:.6})},
  fridge(L){shot(L.s,'clunk',{L,g:.8});loop(L,'hum',.045,{rate:1});loop(L,'pink',.012,{lp:500});every(L,1.6,3.6,at=>shot(L.s,any(['glass','dab','dab']),{L,in:at,g:.6,vary:.12}),1.1)},
  coolbox(L){shot(L.s,'clunk',{L});every(L,.7,1.7,at=>shot(L.s,any(['glass','seed','dab']),{L,in:at,g:.8,vary:.15}),.6)},
  sofa(L){shot(L.s,'cushion',{L});return .8},
  telly(L){shot(L.s,'click',{L,g:.6});loop(L,'murmur',.1);loop(L,'pink',.012,{lp:900});return 0},
  radio(L){shot(L.s,'click',{L,g:.8});loop(L,'murmur',.09,{hp:320,rate:1.12});loop(L,'pink',.03,{bp:1300,q:.8,sway:[[.31,.35]]})},
  purr(L){loop(L,'purr',.1)},
  skate(L){loop(L,'roll',.13,{sway:[[.3,.25]]});every(L,2.2,4.4,at=>shot(L.s,'clunk',{L,in:at,g:.9,vary:.15}),1.2)},
  closet(L){shot(L.s,'hinge',{L});every(L,.45,1.4,at=>shot(L.s,Math.random()<.65?'hanger':'cloth',{L,in:at,g:rnd(.5,1),vary:.16}),.8)},
  lava(L){every(L,2.6,6.5,at=>shot(L.s,'glub',{L,in:at,g:rnd(.5,1),vary:.2}),1.2)},
  mast(L){shot(L.s,'knock',{L,in:.5,g:.7});shot(L.s,'mast',{L,in:1.1});every(L,3.5,7,at=>shot(L.s,'mast',{L,in:at,g:.8,vary:.15}))},
  tank(L){[.4,.72,2.3].forEach((d,i)=>shot(L.s,'knock',{L,in:d,g:.8-.1*i,vary:.03}));for(const d of [3.4,4.6])shot(L.s,'drip',{L,in:d});return 5.4},
  vent(L){loop(L,'pink',.05,{lp:480});loop(L,'hum',.015,{rate:1.06})},
  deckchair(L){shot(L.s,'cloth',{L});shot(L.s,'rope',{L,in:.25,g:1.1});return 1.8},
  washing(L){every(L,1.1,2.9,at=>{shot(L.s,'cloth',{L,in:at,vary:.15});if(Math.random()<.6)shot(L.s,'dab',{L,in:at+.45,g:.7,vary:.1})},.3)},
  feed(L){every(L,1.8,3.6,at=>shot(L.s,'seed',{L,in:at,vary:.12}),.4);every(L,2.2,5,at=>shot(L.s,'coo',{L,in:at,g:rnd(.6,1),pan:rnd(-.5,.5),vary:.1}),1.1)},
  shoo(L){for(const [d,p] of [[0,.1],[.18,-.3],[.42,.4],[.8,-.5]])shot(L.s,'wings',{L,in:d,pan:p,g:1-d*.6,vary:.14});return 1.8},
  telescope(L){every(L,.9,2.6,at=>{for(let i=0;i<3;i++)shot(L.s,'dab',{L,in:at+i*.085,g:.45,rate:1.5})},.5)},
  eat(L){every(L,.42,.75,at=>shot(L.s,'crunch',{L,in:at,g:rnd(.6,1),vary:.14}),.15)},
  door(L){shot(L.s,'door',{L});return 1.4},
  /* the pool ones keep the periods of the animations in pool3d.js */
  swim(L){every(L,1.5,1.5,at=>{shot(L.s,'stroke',{L,in:at,g:rnd(.8,1),pan:.3,vary:.1});shot(L.s,'stroke',{L,in:at+.75,g:rnd(.45,.65),pan:-.3,vary:.1})},.15)},
  tub(L){loop(L,'boil',.13,{sway:[[.11,.15]]});loop(L,'pink',.03,{bp:700,q:.6})},
  blender(L){const s=L.s,t=s.ctx.currentTime;shot(s,'glass',{L,in:.1});shot(s,'click',{L,in:.55,g:.8});for(const h of [loop(L,'hum',.045,{rate:2.4,hp:180}),loop(L,'pink',.05,{bp:950,q:.7})]){const v=h.g.value;h.g.setValueAtTime(0,t);h.g.setValueAtTime(0,t+.55);h.g.linearRampToValueAtTime(v,t+1)}every(L,.9,2.6,at=>shot(s,'dab',{L,in:at,g:.6,vary:.15}),1.4)},
  pullups(L){every(L,3,3,at=>{shot(L.s,'rope',{L,in:at,g:.8,vary:.1});shot(L.s,'puff',{L,in:at+.25,vary:.08})},.75)},
  bag(L){every(L,1.5,1.5,at=>{for(const [d,g] of [[0,.75],[.69,1]]){shot(L.s,'punch',{L,in:at+d,g,vary:.06});shot(L.s,'chain',{L,in:at+d+.07,g})}},.22)},
  hoop(L){every(L,3.6,3.6,at=>{shot(L.s,'dab',{L,in:at,g:.5});shot(L.s,'net',{L,in:at+.72,g:rnd(.6,1)});shot(L.s,'splash',{L,in:at+.95,g:.3,rate:1.35,vary:.08});shot(L.s,'ball',{L,in:at+2.3,g:.4})},1.3)},
  float(L){every(L,2.4,4.6,at=>shot(L.s,'slosh',{L,in:at,pan:rnd(-.4,.4),vary:.12}),.3);every(L,5,12,at=>shot(L.s,'squeak',{L,in:at,vary:.2}))},
  /* she sits on the end of the board, so it only bends and creaks */
  board(L){shot(L.s,'board',{L,in:.3,g:.5});every(L,3.5,7,at=>shot(L.s,'rope',{L,in:at,g:.8,rate:.8,vary:.1}),1.5);every(L,3,6.5,at=>shot(L.s,'slosh',{L,in:at,g:.7,vary:.12}),2.4)},
  shower(L){loop(L,'pink',.11,{lp:2600,hp:350});loop(L,'patter',.05)},
  fire(L){loop(L,'fire',.11)},
  pingpong(L){every(L,1.3,1.3,at=>{for(const [d,rate,g,pan] of [[0,.78,1,-.3],[.286,1,.7,0],[.546,.6,.7,.35],[.858,1,.7,0]])shot(L.s,'ping',{L,in:at+d,rate,g:g*rnd(.85,1),pan,vary:.02})},.2)},
  towels(L){every(L,1.1,2.4,at=>shot(L.s,'cloth',{L,in:at,g:.9,vary:.12}),.2)},
  lift(L){const s=L.s,t=s.ctx.currentTime;shot(s,'click',{L,in:.4});shot(s,'xp',{L,in:.55,g:.35,rate:.7,vary:0});const h=loop(L,'hum',.05,{rate:.9});h.g.setValueAtTime(0,t);h.g.setValueAtTime(0,t+.9);h.g.linearRampToValueAtTime(.05,t+1.8);h.g.setTargetAtTime(0,t+4,.25);endLoop(L,h,t+6);shot(s,'clunk',{L,in:4.2,g:.8});return 6.2},
  phone(L){shot(L.s,'clunk',{L,g:.7,rate:1.2});shot(L.s,'dab',{L,in:.3,g:.6});return .9},
  knit(L){every(L,.42,.7,at=>{shot(L.s,'dab',{L,in:at,g:.32,rate:1.9,vary:.12});if(Math.random()<.18)shot(L.s,'cloth',{L,in:at+.2,g:.35})},.3)}
};
/* a last sound when she finishes */
const ENDS={fridge:'clunk',coolbox:'clunk',closet:'clunk',telly:'click',radio:'click',skate:'clunk'};
/* spot ids and act names -> sounds. '' is known and silent */
const MAP={window:'',look:'',note:'',board:'',cert:'',photos:'',cabradio:'',brolly:'','sw-main':'','sw-fairy':'','sw-kitchen':'',watch:'',lamp:'',edge:'',poke:'',offer:'',hold:'',fern:'watering',planters:'watering',water:'watering',monstera:'watering',trail:'watering',cacti:'watering',phone:'phone',knit:'knit',nightbook:'read',lava:'lava',stare:'lava',books:'books',crates:'records',dig:'records',decks:'decks',roofdecks:'decks',mix:'decks',keyboard:'keyboard',play:'keyboard',guitar:'guitar',strum:'guitar',
  desk:'computer',mic:'mic',printer:'printer',fridge:'fridge',coolbox:'coolbox',sink:'tap',kettle:'kettle',toaster:'toaster',toast:'toaster',sofa:'sofa',sit:'sofa',tv:'telly',beanbag:'read',read:'read',cat:'purr',pet:'purr',skateboard:'skate',skate:'skate',closet:'closet',
  roofdoor:'door',door:'door',mast:'mast',check:'mast',tank:'tank',vent:'vent',deckchair:'deckchair',deckchair2:'deckchair',stargaze:'deckchair',radio:'radio',listen:'radio',washing:'washing',hang:'washing',loft:'feed',feed:'feed',pigeons:'shoo',shoo:'shoo',telescope:'telescope',scope:'telescope',eat:'eat',
  poolswim:'swim',pooltub:'tub',poollounge:'deckchair',poolbar:'blender',poolgym:'pullups',poolbag:'bag',poolhoop:'hoop',poolfloat:'float',pooldive:'board',poolshower:'shower',poolfire:'fire',poolpingpong:'pingpong',pooltowels:'towels',pooldoor:'lift',
  p_swim:'swim',p_tub:'tub',p_lounge:'deckchair',p_blend:'blender',p_pull:'pullups',p_bag:'bag',p_hoop:'hoop',p_float:'float',p_dive:'board',p_shower:'shower',p_fire:'fire',p_pong:'pingpong',p_towel:'towels',p_door:'lift'};
const HITS={switchOn:1,switchOff:1,door:1,splash:1,xp:1,levelup:1,pop:1},FLOOR={rug:1,wood:1,concrete:1,tile:1},SURFACE={studio:'wood',roof:'concrete',pool:'tile'};

/* ---------- the switchboard ---------- */
const room=()=>has(BED,want.place)?want.place:'studio';
function setBed(fade){const s=S,r=room();if(s.room!==r){if(s.bed)fadeOut(s.bed,fade);s.bed=layer(s,s.beds,fade);s.room=r;BED[r](s.bed)}
  const k=want.rain?r:'';if(s.wet!==k){if(s.rain)fadeOut(s.rain,fade);s.rain=null;s.wet=k;if(k){s.rain=layer(s,s.beds,fade);RAIN[k](s.rain)}}}
function endAct(k,quiet){const L=S.acts.get(k);if(!L)return;S.acts.delete(k);if(!L.dead){fadeOut(L,.35);if(!quiet&&ENDS[k])shot(S,ENDS[k],{g:.8})}}
const safe=(f,no)=>(...a)=>{try{return f(...a)}catch(e){if(typeof console!=='undefined')console.warn('ambience:',e);return no}};
const dismantle=s=>{fading.delete(s);clearTimeout(s.end);for(const id of s.timers)clearTimeout(id);s.timers.clear();for(const L of [...s.layers])drop1(L);for(const x of s.src){x.onended=null;try{x.stop()}catch(e){}x.disconnect()}s.src.clear();s.shots.clear();for(const n of s.nodes)n.disconnect();s.nodes=[]};
function stop(){const s=S;if(!s)return;S=null;const t=s.ctx.currentTime;s.z.gain.setValueAtTime(1,t);s.z.gain.linearRampToValueAtTime(0,t+FADE);for(const id of s.timers)clearTimeout(id);s.timers.clear();for(const L of s.layers){for(const id of L.timers)clearTimeout(id);L.timers.clear();L.dead=true}
  fading.add(s);s.end=setTimeout(()=>dismantle(s),FADE*1000+60)}
function start(ctx,dest){if(!ctx||typeof ctx.createGain!=='function'||ctx.state==='closed')return false;dest=dest||ctx.destination;if(S){if(S.ctx===ctx&&S.dest===dest)return true;stop()}
  const g=v=>gain(ctx,v),beds=g(1),fx=g(1),duck=g(want.duck?DUCK:1),vol=g(want.vol),lp=ctx.createBiquadFilter(),z=g(1);lp.type='lowpass';lp.frequency.value=6500;lp.Q.value=-3;beds.connect(duck);fx.connect(duck);duck.connect(vol);vol.connect(lp);lp.connect(z);z.connect(dest);
  S={ctx,dest,beds,fx,duck,vol,z,nodes:[beds,fx,duck,vol,lp,z],layers:new Set(),timers:new Set(),src:new Set(),shots:new Set(),acts:new Map(),bed:null,rain:null,room:'',wet:'',last:{},
    offline:typeof ctx.startRendering==='function'?ctx.length/ctx.sampleRate:0};setBed(1);warm(S);return true}
/* build the rest of the buffers one at a time in the background, so that nothing has to be computed when she sits down */
function warm(s){if(s.offline)return;const l=[...Object.keys(LOOP).map(n=>['loop',n]),...Object.keys(SHOT).map(n=>['shot',n])].filter(([k,n])=>!store.has(k+n+s.ctx.sampleRate));
  const go=()=>{const q=l.shift();if(!q)return;buffer(s.ctx,...q);const id=setTimeout(()=>{s.timers.delete(id);go()},90);s.timers.add(id)};const id=setTimeout(()=>{s.timers.delete(id);go()},1200);s.timers.add(id)}
function act(id,on){if(id==null||id==='all'){if(S&&!on)for(const k of [...S.acts.keys()])endAct(k);return false}if(!S||!has(MAP,id))return false;const k=MAP[id];if(!k)return true;
  if(!on){endAct(k);return true}if(S.acts.has(k))return true;while(S.acts.size>=MAXACT)endAct(S.acts.keys().next().value,true);
  const s=S,L=layer(s,s.fx,.12);s.acts.set(k,L);const len=DOES[k](L);if(len)after(L,len,()=>{if(s.acts.get(k)===L)s.acts.delete(k);fadeOut(L,.1)});return true}
function hit(name,surface){if(!S||typeof name!=='string')return false;if(name.startsWith('step:')){surface=name.slice(5);name='step'}let k=name;if(name==='step')k=has(FLOOR,surface)?surface:SURFACE[S.room];else if(!has(HITS,name))return false;
  const t=S.ctx.currentTime;if(!S.offline){if(S.ctx.state!=='running'||t-(S.last[k]??-1)<.04)return false;S.last[k]=t}return shot(S,k,name==='step'?{g:rnd(.75,1),vary:.09}:{vary:name==='xp'||name==='levelup'?0:.03})}
return{
  start:safe(start,false),stop:safe(stop),act:safe(act,false),hit:safe(hit,false),
  place:safe(id=>{want.place=id;if(!S)return;const was=S.room;if(room()!==was)for(const k of [...S.acts.keys()])endAct(k,true);setBed(CROSS)}),
  weather:safe(w=>{want.rain=w==='rain';if(S)setBed(CROSS)}),
  volume:safe(v=>{want.vol=unit(v);if(S)S.vol.gain.setTargetAtTime(want.vol,S.ctx.currentTime,.04)}),
  duck:safe(on=>{want.duck=!!on;if(S)S.duck.gain.setTargetAtTime(on?DUCK:1,S.ctx.currentTime,on?.07:.3)}),
  get on(){return !!S},
  /* for tests: what exists, and how much is alive (sessions still fading out included) */
  debug:{loops:Object.keys(LOOP),shots:Object.keys(SHOT),map:MAP,does:Object.keys(DOES),buffer,
    live(){const all=[...fading,...(S?[S]:[])];let layers=0,sources=0,timers=0,nodes=0;for(const s of all){layers+=s.layers.size;sources+=s.src.size;timers+=s.timers.size+(fading.has(s)?1:0);nodes+=s.nodes.length;for(const L of s.layers){sources+=L.src.size;timers+=L.timers.size;nodes+=L.nodes.length}}return{sessions:all.length,layers,sources,timers,nodes,shots:S?S.shots.size:0}}}
};
})();
