/* ---------- Sound: everything you hear, synthesised with Web Audio (no samples, no network) ----------
   Piano notes and drums are computed once into buffers and then replayed, so a note costs four audio nodes.
   Signal path:  piano / drums / ui -> mix -> highpass -> compressor -> soft ceiling (0.72) -> volume -> out
                 reverb sends -> generated impulse -> mix;   tick -> volume (skips the compressor so it stays purely high-frequency) */
class Sound{
  constructor(ctx){
    this.ctx=ctx;this.live=typeof ctx.startRendering!=='function';this.sr=ctx.sampleRate;
    this.voices=new Set();this.cache=new Map();this.player=null;this.vol=1;this.uiEnd=0;
    const g=v=>{const n=ctx.createGain();n.gain.value=v;return n};this._g=g;
    this.out=g(1);this.out.connect(ctx.destination);
    const cur=new Float32Array(4097),knee=.5,top=.72;
    for(let i=0;i<4097;i++){const x=i/2048-1,a=Math.abs(x);cur[i]=Math.sign(x)*(a<knee?a:knee+(top-knee)*Math.tanh((a-knee)/(top-knee)))}
    const shape=ctx.createWaveShaper();shape.curve=cur;shape.connect(this.out);
    const c=this.comp=ctx.createDynamicsCompressor();c.threshold.value=-15;c.knee.value=14;c.ratio.value=3;c.attack.value=.006;c.release.value=.22;c.connect(shape);
    const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=24;hp.Q.value=-3;hp.connect(c);
    this.mix=g(1);this.mix.connect(hp);
    this.verb=g(1);const cv=ctx.createConvolver();cv.buffer=this._impulse(2.1);this.verb.connect(cv);const wet=g(.5);cv.connect(wet);wet.connect(this.mix);
    /* two handheld-style pulse waves, with the harmonics rolled off so they stay soft */
    const pulse=(duty,n)=>{const re=new Float32Array(n+1),im=new Float32Array(n+1);for(let k=1;k<=n;k++)im[k]=Math.sin(Math.PI*k*duty)*2/(Math.PI*k)*Math.exp(-k/9);return ctx.createPeriodicWave(re,im)};
    this.wave={sq:pulse(.5,15),pu:pulse(.25,15),
      sub:ctx.createPeriodicWave(new Float32Array(5),new Float32Array([0,1,.22,.1,.03])),
      organ:ctx.createPeriodicWave(new Float32Array(9),new Float32Array([0,1,.55,.12,.3,0,.08,0,.06]))};
  }

  /* ---------- buffers ---------- */
  static rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  _buf(...chans){const b=this.ctx.createBuffer(chans.length,chans[0].length,this.sr);chans.forEach((d,i)=>b.getChannelData(i).set(d));return b}
  /* in-place biquad for building buffers */
  _filt(x,type,f,q=.707){const w=2*Math.PI*Math.min(f,this.sr*.47)/this.sr,c=Math.cos(w),al=Math.sin(w)/2/q,a0=1+al;
    const [b0,b1,b2]=type==='lp'?[(1-c)/2,1-c,(1-c)/2]:type==='hp'?[(1+c)/2,-1-c,(1+c)/2]:[al,0,-al];let x1=0,x2=0,y1=0,y2=0;
    for(let i=0;i<x.length;i++){const v=x[i],y=(b0*v+b1*x1+b2*x2+2*c*y1-(1-al)*y2)/a0;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}return x}
  _impulse(sec){const n=Math.round(sec*this.sr),pre=Math.round(.014*this.sr);
    return this._buf(...[11,29].map(seed=>{const r=Sound.rng(seed),x=new Float64Array(n);let lp=0;
      for(let i=pre;i<n;i++){const t=(i-pre)/this.sr,k=.12+.5*Math.exp(-t*3.2);lp+=k*((r()*2-1)-lp);x[i]=lp*Math.exp(-t*3.4)*Math.min(1,t/.012)*Math.min(1,(n-i)/(.2*this.sr))}
      return this._filt(x,'hp',170)}))}
  /* One felt-piano note. Each partial is a fast-decaying and a slow-decaying string pair, a hair apart in pitch. */
  _note(m){
    const hit=this.cache.get(m);if(hit)return hit;
    const sr=this.sr,f0=440*2**((m-69)/12),rnd=Sound.rng(m*977+5),B=1.1e-4*2**((m-48)/14),tau=3.6*2**((48-m)/20);
    const len=Math.min(9.5,tau*4.6),n=Math.round(len*sr),x=new Float64Array(n),tone=3000+22*(m-48);
    const top=Math.min(26,Math.floor(Math.min(11000,sr*.42)/f0));
    for(let k=1;k<=Math.max(1,top);k++){
      const f=f0*k*Math.sqrt((1+B*k*k)/(1+B));if(f>sr*.42)break;
      let a=k**-.85*Math.exp(-(f-f0)/tone)*(.35+.65*Math.abs(Math.sin(Math.PI*k/7.3)))*(.85+.3*rnd());
      if(k===1)a*=m<52?1.15-.02*(52-m):1.25;if(a<1.5e-3)continue;
      const tk=tau/(1+.2*(k-1)+(f/4200)**2);
      for(const [amp,t,cents] of [[a*.62,tk*.33,-.12],[a*.38,tk,.18]]){
        const w=2*Math.PI*f*2**(cents/1200)/sr,r=Math.exp(-1/(t*sr)),c=2*r*Math.cos(w),d=r*r,ph=k*2.4;
        let y1=amp*Math.sin(ph-w)/r,y2=amp*Math.sin(ph-2*w)/r/r;const end=Math.min(n,Math.ceil(t*sr*Math.log(amp/6e-5)));
        for(let i=0;i<end;i++){const y=c*y1-d*y2;y2=y1;y1=y;x[i]+=y}}}
    /* hammer: a felt thump plus a little key noise */
    const hn=Math.round(.09*sr),h=new Float64Array(hn);for(let i=0;i<hn;i++)h[i]=(rnd()*2-1)*Math.exp(-i/sr/.013);
    this._filt(this._filt(h,'lp',700+f0*.8),'hp',90);let e=0;const ne=Math.min(n,Math.round(.25*sr));for(let i=0;i<ne;i++)e+=x[i]*x[i];
    const nr=.2/Math.sqrt(e/ne);let hp=0;for(const v of h)hp=Math.max(hp,Math.abs(v));
    const at=Math.round(sr*(m<48?.006:m<72?.0045:.003)),fo=Math.round(n*.18);
    for(let i=0;i<n;i++){let v=x[i]*nr;if(i<at)v*=.5-.5*Math.cos(Math.PI*i/at);if(i<hn)v+=h[i]/hp*.075*Math.min(1,i/60)*(1-i/hn);if(i>n-fo){const q=(n-i)/fo;v*=q*q*(3-2*q)}x[i]=v}
    const o={buf:this._buf(x),len};this.cache.set(m,o);return o}
  _drums(){
    if(this.kit)return this.kit;const sr=this.sr,R=Sound.rng(4242),mk=(s,f)=>{const n=Math.round(s*sr),x=new Float64Array(n);for(let i=0;i<n;i++)x[i]=f(i/sr,i);return x};
    const noise=(s,e)=>mk(s,t=>(R()*2-1)*e(t)),fin=(x,pk)=>{let p=0;const n=x.length,f=Math.round(.006*sr);for(let i=0;i<n;i++){if(n-i<f)x[i]*=(n-i)/f;p=Math.max(p,Math.abs(x[i]))}for(let i=0;i<n;i++)x[i]*=pk/p;return x};
    const add=(a,b,g=1)=>{for(let i=0;i<Math.min(a.length,b.length);i++)a[i]+=b[i]*g;return a};
    let ph=0;const kick=mk(.3,t=>{ph+=2*Math.PI*(50+135*Math.exp(-t/.018)+40*Math.exp(-t/.06))/sr;return Math.tanh(1.5*Math.sin(ph))*Math.exp(-t/.095)*Math.min(1,t/.0008)});
    add(kick,this._filt(noise(.02,t=>Math.exp(-t/.003)),'bp',2600,.8),.35);
    const snare=mk(.2,t=>(Math.sin(2*Math.PI*(196*t+1.1*(1-Math.exp(-t/.012))))*.6*Math.exp(-t/.045)+Math.sin(2*Math.PI*331*t)*.25*Math.exp(-t/.03))*Math.min(1,t/.0006));
    add(snare,this._filt(this._filt(noise(.2,t=>Math.exp(-t/.05)),'hp',1500),'lp',8500),.75);
    const clap=this._filt(noise(.22,t=>{let e=0;for(const d of [0,.009,.019])if(t>=d)e+=Math.exp(-(t-d)/.0032);return e*.8+(t>.026?Math.exp(-(t-.026)/.05):0)}),'bp',1750,.9);this._filt(clap,'hp',800);
    const rim=mk(.06,t=>(Math.sin(2*Math.PI*1720*t)+.7*Math.sin(2*Math.PI*1130*t)+.3*(R()*2-1))*Math.exp(-t/.009)*Math.min(1,t/.0004));
    const metal=(s,d)=>{const fs=[3140,4270,5230,6110,7390,8610],x=mk(s,t=>{let v=0;for(const f of fs)v+=(f*t%1<.5?1:-1);return(v/6+(R()*2-1)*.8)*Math.exp(-t/d)*Math.min(1,t/.0005)});return this._filt(this._filt(x,'hp',7200),'hp',7200)};
    const crackle=new Float64Array(sr*4|0);for(let i=0;i<34;i++){const p=R()*(crackle.length-400)|0,a=.12+R()*R()*.9,w=8+R()*30;for(let k=0;k<300;k++)crackle[p+k]+=a*(R()*2-1)*Math.exp(-k/w)}
    for(let i=0;i<crackle.length;i++)crackle[i]=crackle[i]*.5+(R()*2-1)*.07;
    const B=x=>this._buf(x);
    return this.kit={kick:B(fin(kick,.95)),snare:B(fin(snare,.8)),clap:B(fin(clap,.8)),rim:B(fin(rim,.7)),hat:B(fin(metal(.06,.014),.6)),open:B(fin(metal(.24,.075),.6)),hiss:B(crackle)}}
  _tickBuf(acc){
    /* noise built from sines that all lie above 7.6 kHz, under a smooth 13 ms envelope */
    const k='tick'+acc;if(this.cache.has(k))return this.cache.get(k);
    const sr=this.sr,n=Math.round(.013*sr),x=new Float64Array(n),R=Sound.rng(acc?7:8),lo=acc?7600:8800,hi=Math.min(acc?12000:14000,sr*.45);let p=0;
    for(let k=0;k<40;k++){const f=lo+(hi-lo)*(k+R())/40,ph=R()*7;for(let i=0;i<n;i++)x[i]+=Math.sin(2*Math.PI*f*i/sr+ph)}
    for(let i=0;i<n;i++){const t=i/n,u=t<.18?t/.18:(1-t)/.82;x[i]*=(u*u*(3-2*u))**2;p=Math.max(p,Math.abs(x[i]))}
    for(let i=0;i<n;i++)x[i]*=(acc?.22:.13)/p;const b=this._buf(x);this.cache.set(k,b);return b}

  /* ---------- voices ---------- */
  /* remember a sounding thing until it ends, then unplug it */
  _track(src,nodes,at,end,o={}){const v={src,nodes,at,end,...o};this.voices.add(v);
    src.onended=()=>{this.voices.delete(v);src.disconnect();for(const n of nodes)n.disconnect()};return v}
  /* let go of a voice at time t with time constant tau */
  _damp(v,t,tau){const end=t+tau*9;if(end>=v.end)return;t=Math.max(t,v.at);v.g.cancelScheduledValues(t);v.g.setTargetAtTime(0,t,tau);v.end=Math.max(end,v.at+.001);v.src.stop(v.end)}
  /* build notes ahead of time, one per idle gap, so that the first strike never has to wait */
  warm(ms){const l=[...new Set(ms)].filter(m=>!this.cache.has(m)),go=()=>{if(l.length){this._note(l.shift());if(l.length)setTimeout(go,12)}};setTimeout(go,12)}
  piano(m,at=this.ctx.currentTime,dur=1,vel=.7){this._piano(m,at,dur,vel)}
  _piano(m,at,dur,vel,{to=this.mix,rel=m<50?.16:.11,send=.3,group=null,cut=0}={}){
    m=Math.round(Math.max(21,Math.min(108,m)));vel=Math.max(.02,Math.min(1,vel));const {ctx}=this;at=Math.max(at,ctx.currentTime);
    const N=this._note(m),f0=440*2**((m-69)/12);
    /* the same key struck again takes over its own string; a very full keyboard drops the oldest note */
    let n=0,old=null;for(const v of this.voices)if(v.m){if(v.m===m&&v.group===group&&v.at<at&&v.end>at)this._damp(v,at,.03);if(v.end>at&&v.at<=at){n++;if(!old||v.at<old.at)old=v}}
    if(n>=48)this._damp(old,at,.03);
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=this._g(0),p=ctx.createStereoPanner();
    s.buffer=N.buf;f.type='lowpass';f.Q.value=-4;f.frequency.value=cut||Math.min(this.sr*.45,f0*1.25+260+6800*vel**1.8);
    p.pan.value=Math.max(-.32,Math.min(.32,(m-62)/75));g.gain.setValueAtTime(.95*vel**1.4,at);
    s.connect(f);f.connect(g);g.connect(p);p.connect(to);const nodes=[f,g,p];
    if(send){const w=this._g(send);p.connect(w);w.connect(this.verb);nodes.push(w)}
    s.start(at);const v=this._track(s,nodes,at,at+N.len,{m,g:g.gain,group});this._damp(v,at+Math.max(.03,dur),rel);return v}
  _shot(buf,at,gain,{to=this.mix,send=0,group=null,rate=1,pan=0}={}){const {ctx}=this,s=ctx.createBufferSource(),g=this._g(gain),p=ctx.createStereoPanner();
    s.buffer=buf;s.playbackRate.value=rate;p.pan.value=pan;s.connect(g);g.connect(p);p.connect(to);const nodes=[g,p];if(send){const w=this._g(send);p.connect(w);w.connect(this.verb);nodes.push(w)}
    s.start(at);return this._track(s,nodes,at,at+buf.duration/rate,{g:g.gain,group})}
  _osc(wave,f,at,dur,gain,{to=this.mix,a=.004,r=.03,glide=0,cut=0,send=0,sus=1,group=null,ui=false}={}){const {ctx}=this,o=ctx.createOscillator(),g=this._g(0),nodes=[g];
    o.setPeriodicWave(this.wave[wave]);o.frequency.setValueAtTime(glide||f,at);if(glide)o.frequency.exponentialRampToValueAtTime(f,at+Math.min(.05,dur*.6));
    let x=o;if(cut){const q=ctx.createBiquadFilter();q.type='lowpass';q.frequency.value=cut;q.Q.value=0;o.connect(q);x=q;nodes.push(q)}
    x.connect(g);g.connect(to);if(send){const w=this._g(send);g.connect(w);w.connect(this.verb);nodes.push(w)}
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain,at+a);if(sus<1)g.gain.setTargetAtTime(gain*sus,at+a,dur*.35);g.gain.setTargetAtTime(0,at+Math.max(a,dur),r);
    const end=at+Math.max(a,dur)+r*8;o.start(at);o.stop(end);return this._track(o,nodes,at,end,{g:g.gain,group,ui})}

  /* ---------- interface blips ---------- */
  ui(name){const t=this.ctx.currentTime+.005,z=(w,m,d,l,v=.1,o={})=>{const x=this._osc(w,440*2**((m-69)/12),t+d,l,v,{a:.002,r:.016,ui:true,sus:.35,...o});this.uiEnd=Math.max(this.uiEnd,x.end)};
    if(this.ctx.state==='suspended'&&this.live)this.ctx.resume();
    const S={move:()=>z('sq',81,0,.018,.09),
      type:()=>z('pu',88,0,.007,.06,{r:.005}),
      ok:()=>{z('pu',76,0,.035);z('pu',83,.05,.06)},
      back:()=>{z('pu',79,0,.03,.08);z('pu',72,.045,.05,.08)},
      hit:()=>{z('sq',86,0,.03,.08);z('sq',90,.03,.05,.07,{send:.15})},
      wrong:()=>{z('sq',53,0,.07,.12,{glide:196});z('sq',52,.09,.09,.1)},
      coin:()=>{z('pu',85,0,.03,.09);z('pu',92,.045,.16,.09,{sus:.2,send:.15})},
      star:()=>[78,81,85,88,93].forEach((m,i)=>z('pu',m,i*.045,i>3?.2:.05,.08,{send:.25})),
      fanfare:()=>{[[74,0,.08],[74,.12,.05],[78,.2,.08],[81,.32,.08],[79,.44,.08],[83,.56,.08],[86,.7,.5]].forEach(([m,d,l])=>z('pu',m,d,l,.09,{send:.2}));
        [[62,0,.18],[67,.44,.2],[66,.7,.5],[69,.7,.5],[50,.7,.5]].forEach(([m,d,l])=>z('sq',m,d,l,.055))}};
    if(S[name])S[name]()}
  tick(at=this.ctx.currentTime,accent=false){const s=this.ctx.createBufferSource();s.buffer=this._tickBuf(!!accent);s.connect(this.out);s.onended=()=>s.disconnect();s.start(Math.max(at,this.ctx.currentTime))}

  /* ---------- state ---------- */
  /* true while piano, playback or loops can be heard; blips and ticks do not count (see uiBusy) */
  get busy(){if(!this.vol)return false;if(this.player)return true;const t=this.ctx.currentTime;
    for(const v of this.voices)if(!v.ui&&v.at<=t+.05&&v.end+.3>t)return true;return t<(this.quiet||0)}
  get uiBusy(){return this.ctx.currentTime<this.uiEnd+.05}
  setVolume(v){this.vol=Math.max(0,Math.min(1,+v||0));this.out.gain.cancelScheduledValues(0);this.out.gain.setTargetAtTime(this.vol,this.ctx.currentTime,.015)}
  stopAll(){if(this.player)this.player.stop();const t=this.ctx.currentTime;let any=false;
    for(const v of [...this.voices]){any=any||!v.ui;if(v.at>t){v.src.stop(t);v.end=t;continue}v.g.cancelScheduledValues(t);v.g.setTargetAtTime(0,t,.02);v.end=Math.min(v.end,t+.18);v.src.stop(v.end)}
    this.uiEnd=0;if(any)this.quiet=t+.5}

  /* ---------- sequencing ---------- */
  /* A song is {spb seconds per beat, bpb beats per bar, end in beats (or Infinity), bar(i)->[{t seconds, f(at)}], open(at), group}.
     Live playback and offline rendering (_render) run exactly the same events. */
  _group(){const {ctx}=this,out=this._g(1);out.connect(this.mix);return{out,nodes:[out]}}
  _render(song,at=0,from=0,bars=Infinity){const o=at-from*song.spb,e=Math.min(song.end,bars*song.bpb);if(song.open)song.open(at,at+(e-from)*song.spb);
    for(let b=Math.floor(from/song.bpb);b*song.bpb<e;b++)for(const v of song.bar(b).sort((x,y)=>x.t-y.t))if(v.t>=from*song.spb-.03)v.f(Math.max(0,o+v.t))}
  _run(song,{from=0,onBeat,onEnd}={}){
    if(this.player)this.player.stop();const {ctx}=this;if(ctx.state==='suspended')ctx.resume();
    if(song.warm)song.warm();
    const t0=ctx.currentTime+.1,o=t0-from*song.spb,bl=song.spb*song.bpb,G=song.group;let b=Math.floor(from/song.bpb),q=[],nb=Math.ceil(from-1e-9)||0,done=false,last=from,timer=0;
    if(song.open&&song.end>0)song.open(t0,song.end===Infinity?0:o+song.end*song.spb);
    /* what the ear hears now, allowing for the output delay of the device */
    const raw=()=>Math.min(song.end,(ctx.currentTime-(ctx.outputLatency||ctx.baseLatency||0)-o)/song.spb),pos=()=>Math.max(from,raw());
    const close=ms=>setTimeout(()=>{for(const n of G.nodes)n.disconnect()},ms);
    const pump=()=>{const now=ctx.currentTime,hz=now+(typeof document!=='undefined'&&document.hidden?1.4:.12);
      while(b*song.bpb<song.end&&o+b*bl-.05<hz){q.push(...song.bar(b).filter(v=>v.t>=from*song.spb-.03));q.sort((x,y)=>x.t-y.t);b++}
      while(q.length&&o+q[0].t<hz){const v=q.shift(),at=o+v.t;if(at>now-.03)v.f(Math.max(at,now))}
      const p=raw();while(!done&&nb<=p&&nb<song.end){const x=nb++;if(onBeat)onBeat(x)}
      if(!done&&p>=song.end-1e-6){done=true;last=song.end;clearInterval(timer);if(this.player===H)this.player=null;
        let e=now;for(const v of this.voices)if(v.group===G)e=Math.max(e,v.end);close((e-now)*1000+2500);if(onEnd)onEnd()}};
    const H={beat:()=>done?last:pos(),stop:()=>{if(done)return;last=pos();done=true;clearInterval(timer);if(this.player===H)this.player=null;const t=ctx.currentTime;
      G.out.gain.cancelScheduledValues(t);G.out.gain.setTargetAtTime(0,t,.018);
      for(const v of this.voices)if(v.group===G){v.end=Math.min(v.end,t+.16);v.src.stop(v.at>t+.16?t:v.end)}
      this.quiet=t+.5;close(400)}};
    this.player=H;pump();if(!done)timer=setInterval(pump,25);return H}
  play(steps,opt={}){return this._run(this._song(steps,opt),opt)}
  loop(chords,opt={}){return this._run(this._loopSong(chords,opt),opt)}

  /* metre = opt.beats, else steps.beats, else 3. Last beat = end of the bar holding the last step, unless opt.length (beats) says otherwise */
  _song(steps,{bpm=72,style='plain',length=0,beats=0}={}){const spb=60/bpm,M=beats||steps.beats||3,end=length||(steps.length?(Math.floor(steps[steps.length-1].t/M+1e-6)+1)*M:0),G=this._group();
    const bars=[];for(const s of steps){const b=Math.floor(s.t/M+1e-6);(bars[b]=bars[b]||[]).push(s)}
    const S={spb,bpm,bpb:M,end,group:G,warm:()=>this.warm(steps.flatMap(s=>s.notes.map(n=>n.m)))};
    return style==='garage'?this._garage(S,bars):this._plain(S,bars,steps)}
  /* who is who in a step: melody = top right-hand note, bass = the low left-hand note that opens a bar, rest = harmony */
  _roles(s,M){const R=s.notes.filter(n=>n.h==='R'),mel=R.length?R.reduce((a,b)=>b.m>a.m?b:a):null,L=s.notes.filter(n=>n.h!=='R');
    const bass=s.t%M<.01&&L.length&&(L[0].m<48||L.length===1&&L[0].m<56)?L[0]:null;return{mel,bass,mid:s.notes.filter(n=>n!==mel&&n!==bass)}}
  _plain(S,bars,steps){const {spb,end,group,bpb}=S,to=group.out,solo=!steps.some(s=>s.notes.some(n=>n.h==='R')),up=solo?1.3:1;
    return{...S,bar:b=>(bars[b]||[]).flatMap(s=>{const R=Sound.rng(Math.round(s.t*8)*31+7),j=w=>(R()*2-1)*w,{mel,bass,mid}=this._roles(s,bpb),at=s.t*spb,out=[];
      const put=(n,dt,v)=>out.push({t:at+dt,f:x=>this._piano(n.m,x,Math.min(n.d*spb*1.02,(end-s.t+.8)*spb),v,{to,group,send:.36,rel:n.m<50?.24:.17})});
      /* the melody leans into higher notes and into the middle of each four-bar phrase, and lands a touch after the bass */
      const arch=Math.sin(Math.PI*(s.t/(4*bpb)%1))*.05;
      if(bass)put(bass,j(.004),(.4+j(.02))*up);
      mid.forEach((n,i)=>put(n,.004+i*.007+j(.003),(.3+j(.02)+(i===mid.length-1?.02:0))*up));
      if(mel)put(mel,.007+j(.006),Math.min(.85,.6+arch+(mel.m-69)*.007+j(.025)));
      return out})}}

  /* ---------- garage ---------- */
  /* shared beat: a bar is `n` sixteenths; odd sixteenths arrive late (swing) */
  _band(G,six,level=.72){const K=this._drums(),{ctx}=this,D=this._g(level),duck=this._g(1),lp=ctx.createBiquadFilter(),dl=ctx.createDelay(1),fb=this._g(.32),dlp=ctx.createBiquadFilter(),wet=this._g(.3);
    D.connect(G.out);duck.connect(G.out);lp.type='lowpass';lp.frequency.value=1500;lp.Q.value=1;lp.connect(duck);
    dl.delayTime.value=six*3;dlp.type='bandpass';dlp.frequency.value=1500;dlp.Q.value=.5;dl.connect(dlp);dlp.connect(fb);fb.connect(dl);dlp.connect(wet);wet.connect(duck);
    G.nodes.push(D,duck,lp,dl,fb,dlp,wet);
    const at=p=>(p+(p%2===1?.22:0))*six,o={to:D,group:G};
    return{lp,duck,echo:dl,at,
      open:(a,end)=>{const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=this._g(0);s.buffer=K.hiss;s.loop=true;f.type='highpass';f.frequency.value=1800;s.connect(f);f.connect(g);g.connect(G.out);
        g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.09,a+.3);s.start(a);const v=this._track(s,[f,g],a,1e9,{g:g.gain,group:G});
        if(end){g.gain.setValueAtTime(.09,Math.max(a+.3,end-.2));g.gain.linearRampToValueAtTime(0,end+.2);v.end=end+.25;s.stop(v.end)}},
      kick:(p,v)=>({t:at(p),f:x=>{this._shot(K.kick,x,.6*v,o);const g=duck.gain;g.setValueAtTime(1,x);g.linearRampToValueAtTime(1-.62*v,x+.012);g.linearRampToValueAtTime(1,x+Math.min(.2,six*2.1))}}),
      snare:(p,v=1)=>({t:at(p),f:x=>{this._shot(K.snare,x,.34*v,{...o,send:.12});this._shot(K.clap,x,.3*v,{...o,send:.2})}}),
      rim:(p,v)=>({t:at(p),f:x=>this._shot(K.rim,x,.3*v,{...o,send:.12,pan:.22,rate:p%3?1:1.12})}),
      hat:(p,v)=>({t:at(p),f:x=>this._shot(K.hat,x,.3*v,{...o,pan:-.18,rate:p%4===2?1:1.06})}),
      open_:(p,v)=>({t:at(p),f:x=>this._shot(K.open,x,.2*v,{...o,pan:-.18})}),
      sub:(p,l,m,v,slide)=>({t:at(p),f:x=>{const f=440*2**((m-69)/12);this._osc('sub',f,x,l*six,.25*v,{to:duck,a:.007,r:.018,glide:slide?f*2**(slide/12):0,cut:420,group:G})}})}}
  /* fold any note into the range a small speaker and a headphone both manage: G1 to F#2 */
  _low(m){while(m>42)m-=12;while(m<31)m+=12;return m}
  /* The beat runs on sixteenths of a fast pulse, in a cycle of two groove bars; a bar of music covers a slice of that cycle.
     Slow music is felt at double time: a three-beat bar of Satie carries six fast beats, with claps on 2, 4 and 6, kicks that dodge
     them and the bass answering in the gaps. Music that is already quick (or 4/4 above 85) keeps its own tempo. */
  static GROOVE={
    3:{n:48,kick:[[0,1],[10,.9],[17,.7],[24,1],[31,.6],[38,.9]],rim:[[7,.7],[14,.4],[15,.6],[22,.5],[27,.45],[33,.7],[41,.5],[47,.6]],fill:[[42,.5],[45,.75],[46,.9],[47,.7]],open:[14,46],
      sub:[[0,4.2,0,1],[7,1.5,0,.8],[11,2.6,0,.95],[18,1.7,12,.6],[21,2.2,0,.85],[24,3.2,0,1],[29,1.6,0,.8],[33,1.4,12,.6],[34,3,0,.95],[40,2.4,0,.85],[45,1.6,0,.8,1]],
      stab:[[3,.4],[6,.5],[13,.52],[15,.38],[18,.5],[21,.44],[27,.4],[30,.5],[35,.5],[38,.42],[43,.52],[46,.4]]},
    4:{n:32,kick:[[0,1],[10,.95],[16,1],[23,.6],[26,.9]],rim:[[7,.7],[14,.5],[19,.45],[25,.6],[31,.6]],fill:[[23,.6],[29,.6],[30,.8],[31,.9]],open:[30],
      sub:[[0,3.4,0,1],[6,1.5,0,.8],[9,1.2,12,.6],[11,3,0,.95],[16,2.6,0,1],[19,1.5,12,.6],[23,2,0,.85],[26,1.8,0,.95],[29,2,0,.85,1]],
      stab:[[3,.4],[6,.52],[11,.5],[14,.42],[18,.5],[21,.42],[24,.48],[29,.5]]}};
  _garage(S,bars){const {spb,bpm,bpb,end,group}=S,V=Sound.GROOVE[bpb%3?4:3],per=bpm<(bpb%3?86:110)?8:4,six=spb/per,n=Math.round(bpb*per),A=this._band(group,six),to=group.out,E=Math.ceil(end/bpb-1e-6),last=E-1;
    /* the bass line: the lowest left-hand note as each bar opens, then any new low note inside the bar */
    const roots=[];let r=0;for(let b=0;b<E;b++){const l=roots[b]=[[0,r]];let first=true;
      for(const s of bars[b]||[]){const L=s.notes.filter(x=>x.h!=='R');if(L.length&&(first||L[0].m<48)){r=L[0].m;l.push([first?0:Math.round((s.t-b*bpb)*per),r]);first=false}}}
    const rootAt=(b,p)=>{let v=0;for(const [q,m] of roots[b]||[])if(q<=p)v=m;return v};
    return{...S,open:A.open,bar:b=>{const T=b*bpb*spb,o=b*n%V.n,fill=Math.floor(b*n/V.n)%4===3,ev=[],push=e=>ev.push({t:T+e.t,f:e.f});
      /* p = sixteenth inside this bar, c = sixteenth inside the groove cycle */
      const each=(list,f)=>{for(let k=0;k<n;k+=V.n)for(const x of list){const p=(x[0]-o+V.n)%V.n+k;if(p<n)f(p,x)}},late=c=>fill&&c>=V.n/2;
      each(V.kick,(p,[c,v])=>{if(!(late(c)&&c===V.kick[V.kick.length-1][0]))push(A.kick(p,v))});
      each(V.rim,(p,[c,v])=>{if(!late(c)||V.n===48)push(A.rim(p,v))});if(fill)each(V.fill,(p,[,v])=>push(A.rim(p,v)));
      for(let p=0;p<n;p++){const c=(o+p)%V.n;if(c%8===4)push(A.snare(p,c%16===12?.92:1));
        if(c%4===2)push(V.open.includes(c)?A.open_(p,.9):A.hat(p,1));else if(c%2?(c*5+(c>=V.n/2))%4!==1:c%8===0)push(A.hat(p,c%2?.42:.3))}
      each(V.sub,(p,[c,l,u,v,g])=>{const x=rootAt(b,p);if(!x)return;const m=this._low(x),y=b<last&&rootAt(b+1,0),d=y?m-this._low(y):0;push(A.sub(p,l,m+u,v,c%(V.n/2)===0?-2:g?Math.max(-5,Math.min(5,d)):0))});
      push({t:0,f:x=>A.lp.frequency.setTargetAtTime(1250+750*(.5-.5*Math.cos(Math.PI*b/4)),x,.3)});
      /* the written notes at their written times (off-sixteenths swing with the hats); chords are clipped short, then echoed between the drums */
      const chords=[];
      for(const s of bars[b]||[]){const {mel,bass,mid}=this._roles(s,bpb),p=Math.round((s.t-b*bpb)*per*1000)/1000,t=A.at(p);
        if(bass)push({t,f:x=>this._piano(bass.m,x,.9*spb,.36,{to:A.duck,group,send:.12,cut:900})});
        if(mel)push({t,f:x=>{const v=this._piano(mel.m,x,Math.min(mel.d*spb*1.02,(end-s.t+.6)*spb),Math.min(.92,.76+(mel.m-69)*.006),{to,group,send:.3});const e=this._g(.35);v.nodes[2].connect(e);e.connect(A.echo);v.nodes.push(e)}});
        if(mid.length)chords.push([p,mid.map(n=>n.m)])}
      chords.forEach(([p0,ms],i)=>{const p1=i+1<chords.length?chords[i+1][0]:n,stab=(p,l,v)=>push({t:A.at(p),f:x=>ms.forEach(m=>{this._piano(m,x,l*six,v,{to:A.lp,group,rel:.03,send:.16,cut:4200})})});
        stab(p0,b===last&&p1===n?n-p0:3,.62);if(b!==last&&ms.length>1)each(V.stab,(p,[,v])=>{if(p>p0+2&&p<p1)stab(p,1.5,v)})});
      return ev}}}
  /* endless 4/4 garage under your own chords */
  _loopSong(chords,{bpm=130}={}){const cs=(chords||[]).filter(c=>c&&c.length).slice(0,4),spb=60/bpm,six=spb/4,group=this._group(),A=this._band(group,six);
    return{spb,bpb:4,end:cs.length?Infinity:0,group,open:A.open,bar:b=>{const T=b*4*spb,odd=b%2,fill=b%8===7,ev=[],push=e=>ev.push({t:T+e.t,f:e.f}),c=[...cs[b%cs.length]].sort((x,y)=>x-y),m=this._low(c[0]),nx=this._low(Math.min(...cs[(b+1)%cs.length]));
      (odd?[[0,1],[7,.6],[10,.9]]:[[0,1],[10,.95]]).forEach(k=>push(A.kick(...k)));push(A.snare(4));push(A.snare(12));
      (fill?[[7,.6],[13,.6],[14,.8],[15,.9]]:odd?[[3,.45],[9,.6],[15,.6]]:[[7,.7],[14,.5]]).forEach(k=>push(A.rim(...k)));
      for(let p=0;p<16;p++){if(p%4===2){if(p===14&&odd)push(A.open_(p,.9));else push(A.hat(p,1))}else if(p%2?(p*5+b)%4!==1:p===8)push(A.hat(p,.42))}
      (odd?[[0,2.6,0,1],[3,1.5,12,.6],[7,2,0,.85],[10,1.8,0,.95],[13,2,0,.85,Math.max(-5,Math.min(5,m-nx))]]:[[0,3.4,0,1],[6,1.5,0,.8],[9,1.2,12,.6],[11,3,0,.95]]).forEach(([p,l,u,v,g])=>push(A.sub(p,l,m+u,v,p===0?-2:g||0)));
      push({t:0,f:x=>A.lp.frequency.setTargetAtTime(1500+900*(.5-.5*Math.cos(Math.PI*b/4)),x,.3)});
      (odd?[[2,2,.55],[5,1.4,.42],[8,1.6,.5],[13,2.2,.55]]:[[0,2.4,.55],[3,1.4,.45],[6,2,.55],[11,1.6,.48],[14,1.4,.42]]).forEach(([p,l,v])=>push({t:A.at(p),f:x=>c.forEach(n=>{
        this._piano(n,x,l*six,v,{to:A.lp,group,rel:.04,send:.2,cut:4200});this._osc('organ',440*2**((n-69)/12),x,l*six,.05*v/Math.sqrt(c.length/3),{to:A.lp,group,a:.004,r:.03,sus:.5})})}));
      return ev}}}
}
if(typeof window!=='undefined')window.Sound=Sound;
