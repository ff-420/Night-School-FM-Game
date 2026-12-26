
/* ---------- The score: Satie, Gymnopédie No. 1 (1888, public domain), checked against the Mutopia edition ----------
   Each bar: [bass note, left-hand chord on beat 2, chord name, right-hand melody "note:beats/finger"].
   Bars 1-39 are the first time through, 40-47 the second ending. B1 and A1 are lifted an octave: a 61-key board stops at C2. */
const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const toMidi=s=>{const p=/^([A-G]#?)(\d)$/.exec(s);return NN.indexOf(p[1])+12*(+p[2]+1)};
const nm=m=>NN[m%12], nmo=m=>NN[m%12]+(Math.floor(m/12)-1);
const BARS=[null,
['G2','B3 D4 F#4','Gmaj7',''],['D2','A3 C#4 F#4','Dmaj7',''],['G2','B3 D4 F#4','Gmaj7',''],['D2','A3 C#4 F#4','Dmaj7',''],
['G2','B3 D4 F#4','Gmaj7','r:1 F#5:1/3 A5:1/5'],['D2','A3 C#4 F#4','Dmaj7','G5:1/4 F#5:1/3 C#5:1/2'],['G2','B3 D4 F#4','Gmaj7','B4:1/1 C#5:1/2 D5:1/3'],['D2','A3 C#4 F#4','Dmaj7','A4:3/1'],
['G2','B3 D4 F#4','Gmaj7','F#4:12/2'],['D2','A3 C#4 F#4','Dmaj7',''],['G2','B3 D4 F#4','Gmaj7',''],['D2','A3 C#4 F#4','Dmaj7',''],
['G2','B3 D4 F#4','Gmaj7','r:1 F#5:1/3 A5:1/5'],['D2','A3 C#4 F#4','Dmaj7','G5:1/4 F#5:1/3 C#5:1/2'],['G2','B3 D4 F#4','Gmaj7','B4:1/1 C#5:1/2 D5:1/3'],['D2','A3 C#4 F#4','Dmaj7','A4:3/1'],
['F#2','A3 C#4 F#4','F#m','C#5:3/2'],['B2','B3 D4 F#4','Bm','F#5:3/5'],['E2','G3 B3','Em','E4:9/1'],['E2','B3 D4 G4','Em7',''],['D2','F3 A3 D4','Dm',''],
['A2','A3 C4 E4','Am','A4:1/1 B4:1/2 C5:1/3'],['D2','G3 B3 E4','Em/D','E5:1/5 D5:1/4 B4:1/2'],['D2','D3 G3 B3 E4','Em7/D','D5:1/4 C5:1/3 B4:1/2'],['D2','C3 E3 A3 D4','Am/D','D5:5/4'],['D2','C3 F#3 A3 D4','D7','r:2 D5:1/1'],
['D2','A3 C4 F4','Dm7','E5:1/2 F5:1/3 G5:1/4'],['D2','A3 C4 E4','Am/D','A5:1/5 C5:1/1 D5:1/2'],['D2','D3 G3 B3 E4','Em7/D','E5:1/3 D5:1/2 B4:1/1'],['D2','C3 E3 A3 D4','Am/D','D5:5/3'],['D2','C3 F#3 A3 D4','D7','r:2 D5:1/2'],
['E2','B3 E4 G4','Em','G5:3/5'],['F#2','A3 C#4 F#4','F#m','F#5:3/4'],['B2','B3 D4 F#4','Bm','B4:1/2 A4:1/1 B4:1/2'],['E2','C#4 E4 A4','A/E','C#5:1/3 D5:1/4 E5:1/5'],['E2','A3 C#4 F#4 A4','F#m7/E','C#5:1/3 D5:1/4 E5:1/5'],
['E2','*6','Em7','F#4:3/4'],['A2','*A','Am7',''],['D2','*D','D',''],
['E2','B3 E4 G4','Em','G5:3/5'],['E2','A3 D4 F4 A4','Dm/E','F5:3/4'],['E2','A3 C4 F4','Fmaj7/E','B4:1/1 C5:1/2 F5:1/5'],['E2','C4 E4 A4','Am/E','E5:1/4 D5:1/3 C5:1/2'],['E2','A3 C4 F4 A4','Fmaj7/E','E5:1/4 D5:1/3 C5:1/2'],
['E2','*6','Em7','F4:3/4'],['A2','*A','Am7',''],['D2','*d','Dm','']];
const FL={2:[2,1],3:[4,2,1],4:[5,3,2,1]};
/* Steps = moments where something is struck. order: printed bar numbers; hands: 'L','R','LR'; part: 'bass'|'chord' narrows the left hand */
function build(order,hands,part){
  const ev=[];
  order.forEach((b,i)=>{const t=i*3,[bs,ch,,mel]=BARS[b],add=(t2,n,d,h,f)=>ev.push({t:t+t2,m:toMidi(n),d,h,f,bar:b,ix:i});
    const L=hands.includes('L'),R=hands.includes('R');
    if(L){
      if(part!=='chord')add(0,bs,3,'L',5);
      if(part!=='bass'){
        if(ch==='*6'){add(1,'B2',1,'L',2);add(2,'E3',1,'L',1)}
        else if(ch==='*A')add(0,'G3',3,'L',1);
        else if(ch[0]==='*'){add(0,'A2',3,'L',2);add(0,'D3',3,'L',1)}
        else ch.split(' ').forEach((n,k,a)=>add(1,n,2,'L',FL[a.length][k]));
      }}
    if(R){let p=0;
      if(mel)mel.split(' ').forEach(x=>{const [n,q]=x.split(':'),[d,f]=q.split('/');if(n!=='r')add(p,n,+d,'R',+f);p+=+d});
      if(ch==='*6')[['A3',1],['D4',2]].forEach(x=>add(1,x[0],1,'R',x[1])),[['B3',1],['D4',2],['G4',5]].forEach(x=>add(2,x[0],1,'R',x[1]));
      if(ch==='*A')['C4','E4','A4','C5'].forEach((n,k)=>add(0,n,3,'R',[1,2,4,5][k]));
      if(ch==='*D'||ch==='*d')['D4',ch==='*D'?'F#4':'F4','A4','D5'].forEach((n,k)=>add(0,n,3,'R',[1,2,3,5][k]));
    }});
  const by=new Map();
  ev.forEach(e=>{const k=e.t;by.has(k)||by.set(k,{t:k,bar:e.bar,ix:e.ix,notes:[]});const s=by.get(k),o=s.notes.find(n=>n.m===e.m);
    if(o){o.d=Math.max(o.d,e.d)}else s.notes.push(e)});
  return [...by.values()].sort((a,b)=>a.t-b.t).map(s=>(s.notes.sort((a,b)=>a.m-b.m),s));
}
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const WHOLE=[...range(1,39),...range(1,31),...range(40,47)];

/* ---------- The ear: finds which piano notes are sounding, and which were just struck ---------- */
class Ear{
  constructor(sr){this.sr=sr;this.N=16384;this.W=Math.min(this.N,Math.round(sr*.25));const N=this.N;
    this.re=new Float32Array(N);this.im=new Float32Array(N);this.mag=new Float32Array(N/2);
    /* lopsided window: long enough to tell neighbouring keys apart, but weighted towards the newest sound so it reacts sooner */
    const up=Math.round(this.W*.72),dn=this.W-up;this.win=Float32Array.from({length:this.W},(_,i)=>i<up?.5-.5*Math.cos(Math.PI*i/up):.5+.5*Math.cos(Math.PI*(i-up)/dn));
    /* background noise is measured separately in these frequency bands */
    this.bands=[[60,400],[400,1000],[1000,2200],[2200,5500]].map(([a,b])=>{const lo=Math.round(a*N/sr),hi=Math.round(b*N/sr),st=Math.max(1,Math.floor((hi-lo)/100));return{f:b,lo,hi,st,v:new Float32Array(Math.floor((hi-lo-1)/st)+1)}});
    this.cs=Float32Array.from({length:N/2},(_,i)=>Math.cos(2*Math.PI*i/N));this.sn=Float32Array.from({length:N/2},(_,i)=>-Math.sin(2*Math.PI*i/N));
    this.rev=new Uint32Array(N);for(let i=0,b=Math.log2(N);i<N;i++)this.rev[i]=(this.rev[i>>1]>>1)|((i&1)<<(b-1));
    this.reset()}
  reset(){this.hist=[];this.last={};this.pk=0;this.start={};this.on=-1e9;this.pt=0;this.seen={};this.gate=.00015}
  fft(){const {re,im,N,cs,sn}=this;
    for(let s=2;s<=N;s<<=1){const h=s>>1,q=N/s;for(let i=0;i<N;i+=s)for(let j=0,k=0;j<h;j++,k+=q){
      const a=i+j,b=a+h,x=re[b]*cs[k]-im[b]*sn[k],y=re[b]*sn[k]+im[b]*cs[k];re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y}}}
  /* amplitude of the spectral peak nearest f, or 0 if no true peak lies within ~38 cents */
  amp(f){const {mag,N,sr}=this,c=f*N/sr;if(c>N/2-4)return 0;const lo=Math.max(1,Math.floor(c*.978-.5)),hi=Math.ceil(c*1.022+.5);let best=0;
    for(let k=lo;k<=hi;k++){const v=mag[k];if(v>best&&v>=mag[k-1]&&v>=mag[k+1]){
      const d=.5*(mag[k-1]-mag[k+1])/(mag[k-1]-2*v+mag[k+1]||1);if(Math.abs(k+d-c)<=Math.max(c*.0225,.9))best=v}}
    return best}
  frame(buf,t){
    const {re,im,N,W,win,rev,mag}=this,off=buf.length-W;im.fill(0);
    let e=0;const x=new Float32Array(N);for(let i=0;i<W;i++){const v=buf[off+i];x[i]=v*win[i];if(i>W-2048)e+=v*v}
    const rms=Math.sqrt(e/2048);for(let i=0;i<N;i++)re[i]=x[rev[i]];
    this.fft();let mx=0;const k5=Math.floor(5000*N/this.sr);
    for(let k=0;k<N/2;k++){mag[k]=Math.hypot(re[k],im[k])*4/W;if(k>8&&k<k5&&mag[k]>mx)mx=mag[k]}
    /* noise between the tones -> a peak must stand clearly above it. Works the same for a quiet or a loud microphone */
    const nf=this.bands.map(b=>{for(let k=b.lo,i=0;i<b.v.length;k+=b.st,i++)b.v[i]=mag[k];b.v.sort();return 6*b.v[Math.floor(b.v.length*.2)]});
    const thr=Math.max(this.gate*.35,mx*.022),th=f=>Math.max(thr,f<400?nf[0]:f<1000?nf[1]:f<2200?nf[2]:nf[3]),P={},lev={};
    for(let m=36;m<=96;m++){const f=440*2**((m-69)/12),a=[0];for(let h=1;h<=6;h++){const F=f*h*Math.sqrt(1+.0003*h*h),v=this.amp(F);a.push(v>th(F)?v:0)}
      P[m]=a;const n=a.reduce((s,v)=>s+(v>0),0);
      const ok=m>=52?a[1]>0:(a[1]||a[2])&&n>=3&&(a[1]||a[3]||a[5]);
      lev[m]=ok?(m>=52?a[1]:Math.hypot(a[1],a[2],a[3],a[4])):0}
    /* pick notes strongest-first, removing each one's overtones from what is left */
    const R={};for(const m in P)R[m]=P[m].slice();const notes=[];let top=0;
    const sal=m=>{const a=R[m];if(!lev[m]||(m>=52?!(a[1]>0):a.filter(v=>v>0).length<3))return 0;let s=0;for(let h=1;h<=6;h++)s+=Math.sqrt(a[h])*[0,1,.8,.65,.5,.4,.3][h];return s};
    for(let q=0;q<7&&mx>this.gate;q++){let b=0,bs=0;for(let m=36;m<=96;m++){const s=sal(m);if(s>bs){bs=s;b=m}}
      if(!b||bs<top*.36)break;top=top||bs;notes.push(b);
      for(let m=36;m<=96;m++)for(let h=1;h<=6;h++){if(!R[m][h])continue;const r=2**((m-b)/12)*h,n=Math.round(r);if(n>=1&&n<=10&&Math.abs(r/n-1)<.02)R[m][h]*=n===1?0:.22}}
    /* a key going down is a sudden burst of high-frequency energy: find it to within ~6 ms */
    const B=256,nb=44,env=[];for(let b=0;b<nb;b++){let q=0;const o=buf.length-(nb-b)*B;for(let i=1;i<B;i++){const d=buf[o+i]-buf[o+i-1];q+=d*d}env.push(q/B)}
    const ms=B/this.sr*1000,fresh=Math.min(nb-15,Math.ceil((t-this.pt)/ms)+1);this.pt=t;const fl=(this.gate*.12)**2;
    for(let b=nb-fresh;b<nb;b++){let q=0,pk=0;for(let i=b-14;i<b-2;i++){q+=env[i];pk=Math.max(pk,env[i])}q/=12;const at=t-(nb-b)*ms;
      if(env[b]>q*1.7+fl&&env[b]>pk*1.15&&at-this.on>45)this.on=at}
    /* a soft low note can hide under a ringing chord: a strong note appearing from nothing also counts as an attack */
    this.pk=Math.max(mx,(this.pk||0)*.9995);const real=mx>this.pk*.04; /* ignore flickers far below the player's normal loudness */
    const over=(m,l)=>[12,19,24,28,31].some(d=>l[m-d]>0);
    if(t-this.on>330&&mx>this.gate&&real)for(const m of notes){const o=this.hist.filter(h=>t-h.t>=60&&t-h.t<=330&&h.t>this.on+230);
      if(this.seen[m]>=1&&o.length>5&&lev[m]>mx*.5&&!over(m,o[0].lev)&&lev[m]>3*Math.min(...o.map(h=>h.lev[m]||thr*.5))){this.on=t-110;break}}
    /* struck = right after such a burst, this note's own energy jumped compared with a moment ago */
    const lo=[];for(let m=36;m<52;m++)lo[m]=[P[m][1],P[m][2]];
    const H=this.hist,struck=[],old=H.filter(h=>t-h.t<=330&&t-h.t>=30);
    for(let m=36;m<=96;m++){if(!lev[m])continue;let mn=lev[m];if(old.length)for(const h of old)mn=Math.min(mn,h.lev[m]||thr*.5);else mn=thr*.5;
      let up=lev[m]>mn*1.5;
      if(!up&&m<52)for(const h of [0,1])if(lo[m][h]>thr*1.5){let q=lo[m][h];for(const p of old)q=Math.min(q,p.lo[m][h]||thr*.5);if(lo[m][h]>q*1.5)up=true}
      if(t-this.on<330&&up&&real&&lev[m]>this.gate*.5&&rms>this.gate*.5){struck.push(m);if(!(t-(this.last[m]||-1e9)<110))this.start[m]=this.on;this.last[m]=t}}
    /* up[m]: which overtones 1-6 of this note have just grown (bit h-1) */
    const up={};for(let m=36;m<=96;m++){let u=0;if(old.length)for(let h=1;h<=6;h++){const v=P[m][h];if(!(v>0))continue;let q=v;for(const p of old)q=Math.min(q,p.P[m][h]||thr*.5);if(v>q*1.5)u|=1<<(h-1)}up[m]=u}
    H.push({t,lev,lo,P});while(H.length&&t-H[0].t>400)H.shift();
    for(const m of notes)this.seen[m]=(this.seen[m]||0)+1;for(const m in this.seen)if(!notes.includes(+m))delete this.seen[m];
    const steady=notes.filter(m=>this.seen[m]>=3);
    return {t,rms,notes:steady,struck,start:this.start,on:this.on,lev,loud:mx,P,up}
  }
}
/* Has the player struck the wanted notes since `since`? Returns {ok, got, missing, wrong}. `ring` = notes still sounding from before. */
class Judge{
  constructor(want,since,ring=[]){this.want=want;this.since=since;this.ring=ring;this.got={};this.bad={};this.first=0;this.full=0}
  ghost(m){return [...this.want,...this.ring].some(w=>{if(w===m)return true;const r=2**((m-w)/12),n=Math.round(r);return n>1&&Math.abs(r/n-1)<.02})}
  /* low key whose tone sits at 1.5x or 2.5x a wanted low note: built only from that note's overtones */
  half(m){return m<55&&[...this.want,...this.ring].some(w=>{const r=2*2**((m-w)/12),n=Math.round(r);return w<48&&(n===3||n===5)&&Math.abs(r/n-1)<.02})}
  /* the key an octave below was struck instead: its odd overtones have just appeared, and the wanted note cannot make those */
  under(m,f){const x=m-12;if(x<36||this.want.includes(x)||!f.P)return false;
    const a=f.P[x],u=f.up[x],y=f.lev[m]||0;if(!(f.start[x]>=this.since))return false;
    /* ignore odd overtones that another wanted or ringing note explains */
    const own=h=>![...this.want,...this.ring].some(w=>{if(w===x)return false;const r=h*2**((x-w)/12),n=Math.round(r);return n>=1&&n<=8&&Math.abs(r/n-1)<.02});
    const rg=this.ring.includes(x);
    return (x>=50&&(u&1)&&own(1)&&a[1]>y*(rg?.6:.2))||(x<62&&(u&4)&&own(3)&&a[3]>y*(rg?.4:.12)&&((u&16)||(u&1)))}
  feed(f){const {want}=this;
    for(const m of want){
      if(this.first&&f.t-this.first>40&&this.under(m,f)){const x=m-12;this.bad[x]=(this.bad[x]||0)+1.5;delete this.got[m]}
      /* only the octave above is sounding, with nothing of the wanted note itself */
      const x=m+12;if(f.P&&!this.got[m]&&!want.includes(x)&&!this.ring.includes(x)&&f.notes.includes(x)&&f.start[x]>=this.since&&f.t-f.start[x]>130&&f.lev[x]>f.loud*.3
        &&!want.some(w=>w<m&&w!==m)&&(m>=52?!(f.P[m][1]>f.lev[x]*.04):!f.P[m][3]&&!f.P[m][5])){this.bad[x]=(this.bad[x]||0)+1;this.first=this.first||f.start[x]}}
    for(const m of want)if(f.struck.includes(m)&&f.start[m]>=this.since&&(m>=48||want.length>2||f.notes.includes(m))){this.got[m]=this.got[m]||f.start[m];this.first=this.first||f.start[m]}
    for(const m of f.notes){if(want.includes(m))continue;
      if(m<62&&want.includes(m+12)&&f.P&&!this.under(m+12,f))continue; /* phantom octave below a chord note */
      const fresh=(f.struck.includes(m)&&f.start[m]>=this.since)||this.bad[m];
      /* overtone of something wanted or still ringing? then it is not a wrong key */
      const ghost=this.ghost(m)||this.half(m);
      if(fresh&&!ghost&&f.lev[m]>f.loud*.12){this.bad[m]=(this.bad[m]||0)+1;this.first=this.first||f.t}}
    /* a neighbouring key ringing louder than the wanted one means the neighbour was pressed */
    if(this.first&&f.t-this.first>90)for(const m of want)for(const n of [m-1,m+1])
      if(!this.ghost(n)&&f.lev[n]>1.3*(f.lev[m]||0)&&f.lev[n]>f.loud*.06&&((f.struck.includes(n)&&f.start[n]>=this.since)||this.bad[n])){delete this.got[m];this.bad[n]=(this.bad[n]||0)+1.5}
    /* the previous, neighbouring key is ringing on (or was hit again) and drowns the wanted one: not convincing */
    for(const m of want)for(const n of [m-2,m-1,m+1,m+2])if(this.got[m]&&m>=52&&this.ring.includes(n)&&!want.includes(n)&&f.lev[n]>3*(f.lev[m]||0))delete this.got[m];
    const top=Math.max(...want.map(m=>f.lev[m]||0));
    const solid=want.every(m=>!this.got[m]||f.lev[m]>top*.1);
    const got=want.filter(m=>this.got[m]),missing=want.filter(m=>!this.got[m]),wrong=Object.keys(this.bad).filter(m=>this.bad[m]>=5).map(Number);
    /* low strings are faint on small speakers: a fresh attack plus the right overtones is enough */
    const soft=missing.length>0&&missing.every(m=>m<52&&f.lev[m]>top*.1&&(m>=48||f.notes.includes(m)))&&f.on>=this.since&&f.t-f.on>190&&(!f.up||missing.every(m=>{const u=f.up[m];return this.got[m]||((u&1)+(u>>1&1)+(u>>2&1)+(u>>3&1)+(u>>4&1)+(u>>5&1)>=2&&(u&21))||(this.sf=this.sf===f.on?f.on:0)}));if(soft)this.sf=f.on;if(soft&&!this.first)this.first=f.on;
    const near=missing.length===1&&want.length>=3&&f.lev[missing[0]]>top*.12&&f.t-this.first>200&&(this.nr||(f.up&&(f.up[missing[0]]&(missing[0]<52?63:3))));if(near)this.nr=1;
    const all=!missing.length||near||soft;if(all&&!this.full)this.full=f.t;if(!all)this.full=0;
    return {ok:all&&solid&&!wrong.length&&!Object.values(this.bad).some(v=>v>=3)&&f.t-this.full>=60,got,missing,wrong,first:this.first}}
}

/* Name a chord from the notes sounding (for free play) */
const SHAPES={'0,4,7':'','0,3,7':'m','0,4,7,11':'maj7','0,3,7,10':'m7','0,4,7,10':'7','0,3,6':'dim','0,4,8':'aug','0,5,7':'sus4','0,2,7':'sus2','0,3,6,10':'m7b5','0,4,7,9':'6','0,2,4,7':'add9','0,2,3,7,10':'m9'};
function chordName(ms){const pc=[...new Set(ms.map(m=>m%12))];if(pc.length<3)return '';const b=Math.min(...ms)%12;
  for(const r of [b,...pc.filter(p=>p!==b)]){const k=pc.map(p=>(p-r+12)%12).sort((a,b)=>a-b).join();if(k in SHAPES)return NN[r]+SHAPES[k]+(r!==b?'/'+NN[b]:'')}return ''}
/* Follows a player through the steps at their own pace. If a faint low bass note is missed but the next step is clearly heard, it trusts the player. */
const GAP=170; /* ms after a hit before the next step may start: keeps rolled chords from spilling over */
class Follower{
  constructor(steps,t,i=0){this.s=steps;this.i=i;this.ring=[];this.q=[];this.arm(t);this.ahead(t)}
  want(i=this.i){return this.s[i].notes.map(n=>n.m)}
  arm(t,extra=[]){this.since=t;const w=this.want(),nx=this.i+1<this.s.length&&w.some(m=>m<48)?this.want(this.i+1):null;
    this.j=new Judge(w,t,[...this.ring,...extra,...(nx||[]).filter(m=>!w.includes(m))]);
    this.a=nx&&!nx.every(m=>w.includes(m))?new Judge(nx,t,[...this.ring,...w]):null}
  /* listens up to a bar ahead: if a step was missed but two later steps in a row are heard cleanly, the player has moved on, so catch up */
  ahead(t){this.bs=[];for(let k=this.i+1;k<=this.i+3&&k+1<this.s.length;k++)this.bs.push(this.look1(k,t))}
  look1(k,t){const ring=[...this.ring];for(let q=this.i;q<k;q++)ring.push(...this.want(q));return{k,c:null,b:new Judge(this.want(k),t,ring)}}
  look(f){for(let n=0;n<this.bs.length;n++){const o=this.bs[n],r=(o.c||o.b).feed(f);
      /* must be a new keystroke, not overtones of the step being waited for */
      if(r.ok&&!o.c&&r.first<Math.max(0,...Object.values(this.j.got))+250){this.bs[n]=this.look1(o.k,f.t);continue}
      if(r.ok){if(o.c){this.cf=r.first;return o.k+1}
        /* most of this chord was heard and the next step is right: one faint inner note is not worth stopping for */
        const g=this.want().length;if(o.k===this.i+1&&g>2&&Object.keys(this.j.got).length>=g*.6&&!Object.values(this.j.bad).some(v=>v>=3)){this.cf=r.first;return o.k}
        o.c=new Judge(this.want(o.k+1),r.first+250,[...o.b.ring,...o.b.want])}
      else if(r.wrong.length)this.bs[n]=this.look1(o.k,f.t)}
    return 0}
  next(first){this.ring=[...this.ring.slice(-9),...this.want()];this.i++;if(this.i<this.s.length){this.arm(first+GAP);this.ahead(first+GAP)}}
  feed(f){if(this.i>=this.s.length)return null;
    if(this.q.length){this.q.shift();const i=this.i;this.next(this.cf);return{type:'hit',i,at:null,inferred:true}}
    const w=this.want(),r=this.j.feed(f),la=!r.ok&&this.look(f);
    if(la){const i=this.i;this.q=Array(la-i).fill(0);this.next(this.cf);return{type:'hit',i,at:null,inferred:true}}
    if(r.ok){const i=this.i,a=this.a;
      /* heard the bass only as the chord above it arrived? keep what the chord has already collected */
      const odd=a?a.want.filter(m=>{const x=2**((m-w[0])/12);return Math.abs(x/Math.round(x)-1)>.02}):[];
      const over=a&&w.length===1&&odd.length&&odd.every(m=>a.got[m]>=r.first-60&&f.notes.includes(m));
      this.next(r.first);if(over){a.ring=this.j.ring;a.bad={};this.j=a}return{type:'hit',i,at:r.first}}
    if(this.a){const q=this.a.feed(f);if(q.ok&&r.missing.every(m=>m<52)){const i=this.i;this.next(q.first-80-GAP+70);return{type:'hit',i,at:null,inferred:true}}}
    if(r.wrong.length){this.arm(Math.max(r.first,f.t-60)+70,r.wrong);return{type:'wrong',i:this.i,heard:r.wrong,want:w,got:r.got}}
    return null}
}
