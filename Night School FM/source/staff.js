/* ---------- Notation: static grand staff + scrolling score strip. Lengths are in staff spaces (sp) unless noted. ---------- */
const {drawStaff,Strip}=(()=>{
const FONT='"Arial Rounded MT Bold","Nunito","Trebuchet MS",Verdana,sans-serif';
const THEME={
  paper:{bg:'#fff8e6',ink:'#1d2b3a',line:'#76808a',R:'#e2482d',L:'#2f74d0',gold:'#f5b81f',edge:'#1d2b3a',cur:'#ffd54a',range:'#ffeeb8',dim:'rgba(255,248,230,.62)',miss:'#8b8f96',x:'#d0281a',good:'#23a559',heard:'#8b46c9',head:'#e2482d',tag:'#1d2b3a',tagInk:'#fff8e6',soft:'#5b6672'},
  board:{bg:'#2a5a46',ink:'#f6f4e8',line:'#a9c4b6',R:'#ff9c86',L:'#9cc8ff',gold:'#ffd04a',edge:'#14332a',cur:'#4f8a63',range:'#356b54',dim:'rgba(42,90,70,.62)',miss:'#b4c9be',x:'#ffb09f',good:'#7bf0a0',heard:'#e3b8ff',head:'#ffd04a',tag:'#f6f4e8',tagInk:'#2a5a46',soft:'#cfe0d6'}};
const LET=[0,0,1,1,2,3,3,4,4,5,5,6],SHP=[0,1,0,1,0,0,1,0,1,0,1,0],NAME=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
/* key signature: a count of sharps (+) or flats (-). true = 2 sharps (D major, the Satie), false = none. Flat keys spell black keys as flats. */
const kn=ks=>ks===true?2:Math.max(-7,Math.min(7,+ks||0)),FLET=[0,1,1,2,2,3,4,4,5,5,6,6],SHARPS=[3,0,4,1,5,2,6],FLATS=[6,2,5,1,4,0,3];
const dia=(m,ks)=>(Math.floor(m/12)-1)*7+(kn(ks)<0?FLET:LET)[m%12];   // diatonic number, C0 = 0
const alt=(m,ks)=>kn(ks)<0?-SHP[m%12]:SHP[m%12];              // 1 sharp, -1 flat, 0 natural
const BASE={T:30,B:18};                                    // bottom lines: E4, G2
const keyAcc=(d,ks)=>{const n=kn(ks);return n>0&&SHARPS.slice(0,n).includes(d%7)?1:n<0&&FLATS.slice(0,-n).includes(d%7)?-1:0};
/* size the backing store for the screen's pixel ratio; returns CSS size */
function fit(cv){
  const r=window.devicePixelRatio||1,o=cv._fit;
  let w=cv.clientWidth||(o?o.w:cv.width),h=cv.clientHeight||(o?o.h:cv.height);
  if(!o||o.w!==w||o.h!==h||o.r!==r){
    cv.width=Math.round(w*r);cv.height=Math.round(h*r);
    if(cv.clientWidth&&Math.abs(cv.clientWidth-w)>1)cv.style.width=w+'px';     // no CSS size given: pin it
    if(cv.clientHeight&&Math.abs(cv.clientHeight-h)>1)cv.style.height=h+'px';
    cv._fit={w,h,r}}
  const c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);c.lineCap='round';c.lineJoin='round';return {c,w,h}}
/* ---------- glyphs ---------- */
const TREBLE=[[.0,.5,.05],[-.42,.3,.12],[-.5,-.22,.2],[-.08,-.68,.3],[.55,-.66,.36],[.98,-.08,.36],[.78,.62,.26],[.12,.98,.16],[-.68,.82,.24],[-1.2,.2,.36],[-1.2,-.65,.42],[-.72,-1.5,.42],[.02,-2.25,.38],[.52,-3,.32],[.56,-3.8,.22],[.3,-4.3,.12],[-.03,-3.95,.18],[-.16,-3.2,.2],[-.02,-2.1,.18],[.22,-.5,.17],[.44,.95,.17],[.52,1.75,.18],[.28,2.35,.2],[-.2,2.5,.17],[-.55,2.2,.1]];
const BASS=[[-.95,.05,.1],[-.88,-.5,.14],[-.45,-.92,.2],[.15,-.98,.28],[.7,-.62,.44],[.88,.02,.5],[.68,.85,.42],[.1,1.6,.28],[-1,2.3,.05]];
/* a brush stroke of changing width along a smooth curve through the points */
function brush(P){const L=[],R=[],n=P.length,at=i=>P[Math.max(0,Math.min(n-1,i))];
  const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  const S=[];for(let i=0;i<n-1;i++)for(let k=0;k<8;k++)S.push([0,1,2].map(j=>cr(at(i-1)[j],at(i)[j],at(i+1)[j],at(i+2)[j],k/8)));S.push(P[n-1]);
  S.forEach((p,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*p[2]/2,ny=(b[0]-a[0])/l*p[2]/2;L.push([p[0]+nx,p[1]+ny]);R.unshift([p[0]-nx,p[1]-ny])});
  const quads=[];for(let i=0;i<L.length-1;i++)quads.push([L[i],L[i+1],R[R.length-2-i],R[R.length-1-i]]);return quads}
const TQ=brush(TREBLE),BQ=brush(BASS);
function clef(c,kind,x,yRef,s,ink){
  c.fillStyle=c.strokeStyle=ink;c.lineWidth=Math.max(.6,s*.07);
  const dot=(a,b,r)=>{c.beginPath();c.arc(x+a*s,yRef+b*s,r*s,0,7);c.fill()};
  /* quads drawn one by one, so the self-crossing outline never leaves holes */
  for(const q of kind==='T'?TQ:BQ){c.beginPath();q.forEach((p,i)=>c[i?'lineTo':'moveTo'](x+p[0]*s,yRef+p[1]*s));c.closePath();c.fill();c.stroke()}
  if(kind==='T')dot(-.36,2.08,.3);else{dot(-.68,.02,.31);dot(1.5,-.5,.21);dot(1.5,.5,.21)}}
function accidental(c,a,x,y,s,col){          // a: 1 sharp, -1 flat, 0 natural; x = centre
  c.strokeStyle=col;const l=(w,...p)=>{c.lineWidth=Math.max(1,w*s);c.beginPath();c.moveTo(x+p[0]*s,y+p[1]*s);for(let i=2;i<p.length;i+=2)c.lineTo(x+p[i]*s,y+p[i+1]*s);c.stroke()};
  if(a<0){l(.15,-.3,-1.75,-.3,.55);c.lineWidth=Math.max(1,.24*s);c.beginPath();c.moveTo(x-.3*s,y-.18*s);c.bezierCurveTo(x+.25*s,y-.75*s,x+.75*s,y-.05*s,x-.3*s,y+.58*s);c.stroke();return}
  c.lineCap='butt';
  if(a){l(.15,-.2,-1.2,-.2,1.35);l(.15,.2,-1.35,.2,1.2);l(.32,-.48,-.3,.48,-.58);l(.32,-.48,.58,.48,.3)}
  else{l(.15,-.27,-1.35,-.27,.62);l(.15,.27,-.62,.27,1.35);l(.32,-.33,-.3,.33,-.5);l(.32,-.33,.5,.33,.3)}
  c.lineCap='round'}
function rest(c,x,y,s,col,whole,d=1){        // y = middle line
  c.fillStyle=c.strokeStyle=col;
  if(!whole&&d===2){c.fillRect(x-.7*s,y-.55*s,1.4*s,.55*s);return}
  if(!whole&&d<1){const n=d<.5?2:1;c.lineWidth=Math.max(1.2,.17*s);c.beginPath();c.moveTo(x+.45*s,y-.75*s);c.lineTo(x-.05*s-(n-1)*.15*s,y+(n>1?1.5:.95)*s);c.stroke();
    for(let i=0;i<n;i++){const bx=x-(.38+i*.2)*s,by=y+(-.55+i*.85)*s;c.beginPath();c.arc(bx,by,.24*s,0,7);c.fill();c.beginPath();c.moveTo(bx,by+.2*s);c.quadraticCurveTo(bx+.55*s,by+.25*s,x+(.45-i*.24)*s,y+(-.75+i*.85)*s);c.stroke()}return}
  if(whole){c.fillRect(x-.7*s,y-s,1.4*s,.55*s);return}
  c.lineJoin='miter';c.beginPath();[[-.3,-1.45],[.42,-.5],[.05,.02],[.5,.72],[-.05,.62],[-.12,.95],[.2,1.5],[-.42,1.0],[-.3,.42],[.05,.36],[-.42,-.28],[-.02,-.78]].forEach((p,i)=>c[i?'lineTo':'moveTo'](x+p[0]*s,y+p[1]*s));c.closePath();c.fill();c.lineJoin='round'}
const HW=.68;                                // half width of a note head
function head(c,x,y,s,{fill,edge,bg,open,miss,x:xc,big}){
  const k=big?1.14:1,rx=HW*s*k,ry=.5*s*k,o=Math.max(1,.13*s),el=(a,b,r)=>{c.beginPath();c.ellipse(x,y,a,b,r,0,7)};
  if(miss){el(rx,ry,-.32);c.fillStyle=bg;c.fill();c.strokeStyle=edge;c.lineWidth=o;c.stroke();
    const q=.27*s;c.strokeStyle=xc;c.lineWidth=Math.max(1.4,.2*s);c.beginPath();c.moveTo(x-q,y-q);c.lineTo(x+q,y+q);c.moveTo(x+q,y-q);c.lineTo(x-q,y+q);c.stroke();return}
  el(rx+o*.5,ry+o*.5,-.32);c.fillStyle=edge;c.fill();el(rx-o*.5,ry-o*.5,-.32);c.fillStyle=fill;c.fill();
  if(open){el(rx*.62,ry*.42,-.6);c.fillStyle=bg;c.fill();c.strokeStyle=edge;c.lineWidth=o*.6;c.stroke()}}
function ledgers(c,x,d,b,yb,s,col){          // d diatonic, b staff base, yb bottom line y
  c.strokeStyle=col;c.lineWidth=Math.max(1,.15*s);c.lineCap='butt';
  const l=k=>{const y=yb-(k-b)*s/2;c.beginPath();c.moveTo(x-1.12*s,y);c.lineTo(x+1.12*s,y);c.stroke()};
  for(let k=b-2;k>=d;k-=2)l(k);for(let k=b+10;k<=d;k+=2)l(k);c.lineCap='round'}
function lines(c,x0,x1,yb,s,col){c.strokeStyle=col;c.lineWidth=Math.max(1,.12*s);c.lineCap='butt';for(let i=0;i<5;i++){c.beginPath();c.moveTo(x0,yb-i*s);c.lineTo(x1,yb-i*s);c.stroke()}c.lineCap='round'}
const text=(c,t,x,y,px,col,al='center',w=800)=>{c.font=w+' '+px+'px '+FONT;c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y+px*.05)};
const keysig=(c,x,yb,st,s,ink,ks)=>{const n=kn(ks);(n>0?[38,35,39,36,33,37,34]:[34,37,33,36,32,35,31]).slice(0,Math.abs(n)).forEach((d,i)=>accidental(c,Math.sign(n),x+i*1.15*s,yb-(d-(st==='T'?0:14)-BASE[st])*s/2,s,ink))};
const ksW=ks=>1.4*Math.abs(kn(ks));                         // room the signature takes, in spaces
/* second-apart heads go to the other side; returns x offsets (in sp) for ascending diatonic numbers */
const offsets=(ds,up)=>{const o=ds.map(()=>0),n=ds.length;
  if(up){for(let i=1;i<n;i++)if(ds[i]-ds[i-1]<=1&&!o[i-1])o[i]=1.24}
  else for(let i=n-2;i>=0;i--)if(ds[i+1]-ds[i]<=1&&!o[i+1])o[i]=-1.24;return o};
/* accidentals closer than a sixth are staggered to the left; list of {d}, gets .col */
const stagger=a=>{const last=[];[...a].sort((p,q)=>q.d-p.d).forEach(p=>{let k=0;while(last[k]!==undefined&&last[k]-p.d<5)k++;last[k]=p.d;p.col=k});return a};

/* ---------- static staff ---------- */
function drawStaff(cv,midis,opts={}){
  const {c,w,h}=fit(cv),o=opts,kind=o.clef||'both',P=THEME.paper,ink=o.ink||P.ink,bg=o.bg,col={L:P.L,R:P.R,...(o.colors||{})},mark=o.mark||{};
  c.clearRect(0,0,w,h);if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
  let N=(midis||[]).map(n=>typeof n==='number'?{m:n}:{...n}).sort((a,b)=>a.m-b.m);
  const Lc=N.filter(n=>n.h==='L'),lowL=Lc.filter((n,i)=>!(i===0&&Lc.length>1&&Lc[1].m-n.m>12)),lt=lowL.length&&lowL[0].m>=57;
  N.forEach(n=>{n.d=dia(n.m,o.keySig);
    n.st=kind==='treble'?'T':kind==='bass'?'B':n.h==='R'?'T':n.h==='L'?(lt&&lowL.includes(n)?'T':'B'):
      n.m>=60||(n.m>=57&&!N.some(q=>q.m>=48&&q.m<57))?'T':'B'});
  /* vertical room: at least 2.2 spaces round the staves, more if notes need it */
  const has=st=>kind==='both'||(st==='T')===(kind==='treble'),top=has('T')?'T':'B',bot=has('B')?'B':'T',gap=5;
  let ab=top==='T'?2:1.2,be=bot==='T'?2:1.2;
  N.forEach(n=>{if(n.st===top)ab=Math.max(ab,(n.d-BASE[top]-8)/2+.9);if(n.st===bot)be=Math.max(be,(BASE[bot]-n.d)/2+.9)});
  const tall=ab+be+4+(kind==='both'?4+gap:0),kw=4+ksW(o.keySig)*3/2.8,need=kw+4.4+(o.label?3:0),s=Math.min(h/tall,w/need);
  const y0=(h-tall*s)/2+(ab+4)*s,Y={T:y0,B:kind==='both'?y0+(gap+4)*s:y0},x0=.35*s,x1=w-.35*s;
  const nx=Math.max((kw+1.7)*s,(x1+kw*s)/2-(o.label?1.1*s:0));
  for(const st of ['T','B'])if(has(st)){lines(c,x0,x1,Y[st],s,o.line||ink);clef(c,st,x0+1.7*s,Y[st]-(st==='T'?1:3)*s,s,ink);if(o.keySig)keysig(c,x0+4.35*s,Y[st],st,s,ink,o.keySig)}
  c.strokeStyle=ink;c.lineWidth=Math.max(2,.3*s);c.beginPath();c.moveTo(x0,Y[bot]);c.lineTo(x0,Y[top]-4*s);c.stroke();
  const labs=[];
  for(const st of ['T','B']){const G=N.filter(n=>n.st===st),off=offsets(G.map(n=>n.d),true),acc=[];
    G.forEach((n,i)=>{n.y=Y[st]-(n.d-BASE[st])*s/2;n.x=nx+off[i]*s;ledgers(c,n.x,n.d,BASE[st],Y[st],s,ink);
      if(alt(n.m,o.keySig)!==keyAcc(n.d,o.keySig))acc.push({d:n.d,y:n.y,a:alt(n.m,o.keySig)})});
    stagger(acc).forEach(a=>accidental(c,a.a,nx-(1.5+a.col*1.1)*s,a.y,s,ink));
    G.forEach(n=>{const k=mark[n.m],f=k==='good'?P.good:k==='bad'?P.x:n.h?col[n.h]:col.note||(st==='T'?col.R:col.L);
      head(c,n.x,n.y,s,{fill:f,edge:ink});
      if(k){c.strokeStyle='#fff';c.lineWidth=Math.max(1.3,.18*s);c.beginPath();const q=.26*s;if(k==='good'){c.moveTo(n.x-q,n.y);c.lineTo(n.x-q*.2,n.y+q*.8);c.lineTo(n.x+q*1.1,n.y-q*.8)}else{c.moveTo(n.x-q,n.y-q);c.lineTo(n.x+q,n.y+q);c.moveTo(n.x+q,n.y-q);c.lineTo(n.x-q,n.y+q)}c.stroke()}
      labs.push({t:kn(o.keySig)<0&&SHP[n.m%12]?'CDEFGAB'[n.d%7]+'♭':NAME[n.m%12].replace('#','♯'),y:n.y,f})})}
  if(o.label&&labs.length){const px=Math.max(11,1.25*s);labs.sort((a,b)=>b.y-a.y);for(let i=1;i<labs.length;i++)labs[i].y=Math.min(labs[i].y,labs[i-1].y-px*.98);
    const lx=nx+(N.some(n=>n.x>nx)?2.9:1.75)*s;labs.forEach(l=>{c.font='800 '+px+'px '+FONT;c.textAlign='left';c.textBaseline='middle';if(bg){c.strokeStyle=bg;c.lineWidth=px*.35;c.strokeText(l.t,lx,l.y+px*.05)}text(c,l.t,lx,l.y,px,l.f,'left')})}
}

/* longest single note value that may start `at` beats into a bar; whatever is left over is tied on */
const VALUES=[4,3,2,1.5,1,.75,.5,.25];
const value=(at,d)=>{const f=at-Math.floor(at+1e-6),ok=VALUES.some(v=>Math.abs(v-d)<1e-6);
  if(f>1e-6){if(ok&&(f+d<=1+1e-6||(Math.abs(f-.5)<1e-6&&d<=1)))return d;return Math.min(d,1-f)}
  return ok?d:VALUES.find(v=>v<=d+1e-6)||d};
/* ---------- scrolling strip ---------- */
const PRE=.44;                               // bar line sits this many beats before beat 1
class Strip{
  constructor(canvas){this.cv=canvas;this.steps=[];this.bars=[];this.keySig=true;this.beats=3;this.gap=1;this.pre=PRE;this.resize()}
  resize(){const {w,h}=fit(this.cv);this.w=w;this.h=h;
    /* 20.4 spaces tall: 3.7 above treble (A5 + stem), 4, gap 5.2, 4, 3.5 below bass (D2 + stem); plus the name row */
    const row=Math.max(15,Math.min(26,h*.1)),s=Math.min((h-row-3)/20.4,w/38);this.s=s;this.row=Math.max(row,Math.min(26,s*2));
    const y0=Math.max(0,(h-this.row-20.4*s)/2);this.nameY=y0+this.row/2+1;
    this.Y={T:y0+this.row+7.7*s};this.Y.B=this.Y.T+9.2*s;
    this.beat=Math.max(5.7*s,Math.min(7.6*s,w/18),this.gap<.5?9.2*s:0);this.maskW=(6.5+ksW(this.keySig))*s;this.px=Math.max(w*.28,this.maskW+2.6*s)}
  /* o: keySig (true = D major, false = none, or a count: 1 = G major, -4 = F minor), beats per bar (default 3), split:'hand' keeps the left hand on the bass staff, flats:true spells black keys as flats when the signature is empty,
     names = chord name per bar. songSteps() hangs the same fields on the step list itself, so they are found even when o leaves them out. */
  setSteps(steps,o={}){this.steps=steps=steps||[];const v=k=>o[k]!==undefined?o[k]:steps[k];this.keySig=v('keySig')===undefined?true:v('keySig');if(v('flats')&&!this.keySig)this.keySig=-1e-6;this.beats=v('beats')||3;this.split=v('split');this.names=v('names');
    let g=1;for(let i=1;i<steps.length;i++)g=Math.min(g,steps[i].t-steps[i-1].t);for(const q of steps)g=Math.min(g,...q.notes.map(n=>n.d));this.gap=Math.max(.25,g);this.pre=Math.min(PRE,this.gap/2);
    this.layout(o);this.resize()}
  /* turn steps into engraved bars: {ix,bar,name,groups:[{st,i,t,d,notes,up,tie…}],rests} */
  layout(o){
    const S=this.steps,ks=this.keySig,M=this.beats,n=S.length?Math.max(...S.map(q=>q.ix))+1:0,B=[];
    const num=Array(n);S.forEach(q=>num[q.ix]=q.bar);
    for(let i=0;i<n;i++)if(num[i]===undefined){let k=i;while(k<n&&num[k]===undefined)k++;num[i]=k<n?num[k]-(k-i):num[i-1]+1}
    for(let i=0;i<n;i++){const d=typeof BARS!=='undefined'&&BARS[num[i]];B.push({ix:i,bar:num[i],name:this.names?this.names[num[i]-1]||'':d?d[2]:'',groups:[],rests:[]})}
    S.forEach((q,i)=>{const by={};
      q.notes.forEach(e=>{const k=e.h+e.d;(by[k]=by[k]||[]).push(e)});
      for(const k in by){const g=[...by[k]].sort((a,b)=>a.m-b.m),h=g[0].h;let d=g[0].d,t=q.t,first=true;
        const st=h==='R'||(g[0].m>=57&&this.split!=='hand')?'T':'B';let prev=null;
        while(d>1e-6){const ix=Math.floor(t/M+1e-6);if(ix>=n)break;const len=value(t-ix*M,Math.min(d,(ix+1)*M-t));
          const G={st,h,i,t,d:len,first,notes:g.map(e=>({m:e.m,d:dia(e.m,ks),f:e.f})),from:prev};
          if(prev)prev.to=G;B[ix].groups.push(G);prev=G;first=false;d-=len;t+=len}}});
    for(const b of B)for(const st of ['T','B']){
      const G=b.groups.filter(g=>g.st===st).sort((a,z)=>a.t-z.t||(a.h==='R'?-1:1)),t0=b.ix*M;
      /* voices */
      const over=(a,z)=>a!==z&&a.t<z.t+z.d-1e-6&&z.t<a.t+a.d-1e-6,multi=G.some(a=>G.some(z=>over(a,z)));
      for(const g of G){
        if(multi)g.up=st==='T'?(g.h==='R'&&!G.some(z=>z.h==='R'&&over(z,g)&&(z.t<g.t||(z.t===g.t&&z.notes[0].d>g.notes[0].d)))):!G.some(z=>over(z,g)&&(z.t>g.t||(z.t===g.t&&z.notes[0].d>g.notes[0].d)));
        else{const lo=g.notes[0].d-BASE[st]-4,hi=g.notes[g.notes.length-1].d-BASE[st]-4;g.up=Math.abs(lo)>Math.abs(hi)||(lo+hi)<0}
        g.multi=multi;g.off=offsets(g.notes.map(e=>e.d),g.up);g.dx=0}
      /* two voices a second apart at once: lower voice steps right */
      for(const a of G)for(const z of G)if(a.up&&!z.up&&a.t===z.t&&a.notes.some(p=>z.notes.some(q=>Math.abs(p.d-q.d)===1)))z.dx=1.3;
      /* accidentals: last one on the same line/space in this bar and staff rules, else the key signature */
      const seen={};for(let i=0;i<G.length;){let j=i;const acc=[],now={};while(j<G.length&&G[j].t===G[i].t)j++;
        for(const g of G.slice(i,j))for(const e of g.notes){if(g.from)continue;const a=alt(e.m,ks),cur=e.d in seen?seen[e.d]:keyAcc(e.d,ks);if(a!==cur&&!(e.d in now))acc.push({d:e.d,a,i:g.i});now[e.d]=a}
        Object.assign(seen,now);G[i].acc=stagger(acc);i=j}
      /* flagged notes of one hand inside one beat share a beam */
      const run={};for(const g of G)if(g.d<1){const k=g.h+Math.floor(g.t-t0+1e-6);(run[k]=run[k]||[]).push(g)}
      for(const k in run){const r=run[k];if(r.length<2||r.some((g,i)=>i&&g.t<r[i-1].t+r[i-1].d-1e-6))continue;
        if(!r[0].multi||r.some(g=>g.up!==r[0].up)){const ds=r.flatMap(g=>g.notes.map(e=>e.d-BASE[st]-4)),lo=Math.min(...ds),hi=Math.max(...ds),up=-lo>hi;r.forEach(g=>{g.up=up;g.off=offsets(g.notes.map(e=>e.d),up)})}
        r.forEach(g=>g.beam=r)}
      /* rests where no voice of this staff sounds */
      const free=k=>!G.some(g=>g.t<=t0+k+1e-6&&g.t+g.d>t0+k+1e-6);
      if(!G.length)b.rests.push({st,t:t0+(M-1)/2,whole:true});
      else for(let k=0;k<M;){if(!free(k)){k+=.25;continue}let e=k;while(e<M&&free(e))e+=.25;
        const L=e-k,d=M===4&&k%2===0&&L>=2?2:k%1===0&&L>=1?1:k%.5===0&&L>=.5?.5:.25;b.rests.push({st,t:t0+k,d});k+=d}
    }
    this.bars=B}
  draw(o={}){
    const {w,h}=fit(this.cv);if(w!==this.w||h!==this.h)this.resize();
    const c=this.cv.getContext('2d'),{s,Y,beat,px,maskW,steps,bars}=this,T=THEME[o.theme]||THEME.paper,M=this.beats,PRE=this.pre,pos=o.pos||0,status=o.status||[],cur=o.cur==null?-1:o.cur;
    const X=t=>px+(t-pos)*beat,yT=Y.T-4*s,yB=Y.B,colTop=yT-3.4*s,colH=yB+3.4*s-colTop;
    const rr=(x,y,a,b,r)=>{c.beginPath();c.roundRect(x,y,a,b,r)};
    c.fillStyle=T.bg;c.fillRect(0,0,w,h);
    c.save();c.beginPath();c.rect(maskW,0,w-maskW,h);c.clip();
    const R=o.range,ra=R&&X(R[0]-PRE),rb=R&&X(R[1]-PRE);
    if(R){c.fillStyle=T.range;c.fillRect(ra,0,rb-ra,h)}
    const cs=steps[cur];if(cs){const x=X(cs.t);rr(x-1.55*s,colTop,3.1*s,colH,.6*s);c.fillStyle=T.cur;c.fill()}
    /* playhead, behind the notes */
    c.strokeStyle=T.head;c.lineWidth=Math.max(2,.26*s);c.beginPath();c.moveTo(px,colTop);c.lineTo(px,colTop+colH);c.stroke();
    lines(c,maskW,w,Y.T,s,T.line);lines(c,maskW,w,Y.B,s,T.line);
    const vis=bars.filter(b=>X(b.ix*M+M)>maskW-beat&&X(b.ix*M-1)<w);
    const bl=(t,th)=>{const x=X(t-PRE);c.strokeStyle=T.ink;c.lineWidth=th;c.lineCap='butt';c.beginPath();c.moveTo(x,yT);c.lineTo(x,yB);c.stroke();c.lineCap='round'};
    for(const b of vis){if(b.ix)bl(b.ix*M,Math.max(1.5,.18*s));if(b.ix===bars.length-1){bl(b.ix*M+M,Math.max(3,.45*s));const x=X(b.ix*M+M-PRE)-.75*s;c.lineWidth=Math.max(1,.15*s);c.beginPath();c.moveTo(x,yT);c.lineTo(x,yB);c.stroke()}}
    for(const b of vis){
      for(const r of b.rests)rest(c,X(r.t),Y[r.st]-2*s,s,T.soft,r.whole,r.d);
      for(const g of b.groups)this.ties(c,g,X,T);
      for(const g of b.groups)this.group(c,g,X,T,status[g.i],g.i===cur&&g.first,g.i===cur&&g.first?T.cur:R&&g.t>=R[0]-PRE&&g.t<R[1]-PRE?T.range:T.bg)}
    /* what the player is sounding right now, at the playhead */
    const near=cs&&Math.abs(X(cs.t)-px)<2.4*s?cs:null;
    [...new Set(o.heard||[])].sort((a,b)=>a-b).forEach((m,i,A)=>{
      let st=m>=60?'T':'B',d=dia(m,this.keySig),x=px,hit=false,oct=false;while(d>44){d-=7;oct=true}
      if(near)for(const b of bars)if(b.ix===near.ix)for(const g of b.groups)if(g.i===cur&&g.first)g.notes.forEach((e,k)=>{
        if(e.m===m){hit=true;st=g.st;x=X(g.t)+(g.off[k]+g.dx)*s}});
      if(!hit&&near&&near.notes.some(e=>Math.abs(dia(e.m,this.keySig)-d)<=1))x-=1.45*s;
      if(!hit&&A.some(q=>q<m&&d-dia(q,this.keySig)<=1&&d-dia(q,this.keySig)>=0))x-=1.3*s;
      const y=Y[st]-(d-BASE[st])*s/2,a=alt(m,this.keySig);ledgers(c,x,d,BASE[st],Y[st],s,T.ink);
      c.beginPath();c.ellipse(x,y,1.15*s,.92*s,-.32,0,7);c.strokeStyle=hit?T.good:T.heard;c.lineWidth=Math.max(1.5,.22*s);c.stroke();
      head(c,x,y,s,{fill:hit?T.good:T.heard,edge:T.edge,big:true});
      if(!hit&&a!==keyAcc(d,this.keySig))accidental(c,a,x-1.75*s,y,s,T.heard);
      if(oct)text(c,'8va',x,y-1.6*s,Math.max(9,s*1.2),T.heard)});
    if(R){c.fillStyle=T.dim;if(ra>maskW)c.fillRect(maskW,0,ra-maskW,h);if(rb<w)c.fillRect(Math.max(maskW,rb),0,w,h);
      c.fillStyle=T.head;for(const x of [ra,rb])c.fillRect(x-1.5,colTop,3,colH)}
    /* bar number tag + chord name; the current bar's label sticks to the left edge while it scrolls out */
    const np=Math.max(12,Math.min(20,this.row*.8)),tp=Math.max(9,np*.68);
    for(const b of vis){c.font='800 '+tp+'px '+FONT;const tw=c.measureText(b.bar).width+tp*.7;c.font='800 '+np+'px '+FONT;const nw=c.measureText(b.name).width,all=tw+4+nw;
      const x=Math.min(Math.max(X(b.ix*M-PRE),maskW+3),X(b.ix*M+M-PRE)-all-6);if(x+all<maskW)continue;
      rr(x,this.nameY-tp*.68,tw,tp*1.36,3);c.fillStyle=T.tag;c.fill();text(c,b.bar,x+tw/2,this.nameY,tp,T.tagInk);text(c,b.name,x+tw+4,this.nameY,np,T.ink,'left')}
    c.restore();
    /* fixed left block */
    c.fillStyle=T.ink;c.globalAlpha=.14;c.fillRect(maskW,yT-.4*s,Math.max(3,.4*s),yB-yT+.8*s);c.globalAlpha=1;
    const x0=.5*s;
    for(const st of ['T','B']){lines(c,x0,maskW,Y[st],s,T.line);clef(c,st,x0+1.75*s,Y[st]-(st==='T'?1:3)*s,s,T.ink);
      if(this.keySig)keysig(c,x0+4.35*s,Y[st],st,s,T.ink,this.keySig);
      const tx=x0+(4.7+ksW(this.keySig)*.965)*s;text(c,M,tx,Y[st]-2.98*s,2.65*s,T.ink,'center',900);text(c,'4',tx,Y[st]-.98*s,2.65*s,T.ink,'center',900)}
    c.strokeStyle=T.ink;c.lineWidth=Math.max(2,.35*s);c.lineCap='butt';c.beginPath();c.moveTo(x0,yT);c.lineTo(x0,yB);c.stroke();c.lineCap='round';
    /* playhead cap */
    c.fillStyle=T.head;c.strokeStyle=T.edge;c.lineWidth=Math.max(1,.14*s);const q=Math.max(4,.65*s);c.beginPath();c.moveTo(px-q,colTop-q*.7);c.lineTo(px+q,colTop-q*.7);c.lineTo(px,colTop+q*.7);c.closePath();c.fill();c.stroke();
  }
  ties(c,g,X,T){if(!g.to)return;const s=this.s,z=g.to;
    g.notes.forEach((e,k)=>{const up=g.multi||z.multi?g.up:!g.up,sg=up?-1:1,y=this.Y[g.st]-(e.d-BASE[g.st])*s/2+sg*.75*s,a=X(g.t)+([3,1.5,.75].includes(g.d)?1.35:.7)*s,b=X(z.t)-.7*s;
      c.fillStyle=T.ink;c.beginPath();c.moveTo(a,y);c.quadraticCurveTo((a+b)/2,y+sg*1.5*s,b,y);c.quadraticCurveTo((a+b)/2,y+sg*1.05*s,a,y);c.fill();c.strokeStyle=T.ink;c.lineWidth=Math.max(.6,.06*s);c.stroke()})}
  group(c,g,X,T,stat,now,bg){
    const s=this.s,b=BASE[g.st],yb=this.Y[g.st],x=X(g.t)+g.dx*s,N=g.notes,miss=stat==='miss',Yn=e=>yb-(e.d-b)*s/2;
    const fill=stat==='done'?T.gold:T[g.h],stem=miss?T.miss:T.ink,lo=N[0],hi=N[N.length-1],sw=Math.max(1.5,.19*s);
    N.forEach((e,k)=>ledgers(c,x+g.off[k]*s,e.d,b,yb,s,T.ink));
    /* stem: 3.3 spaces, shorter when it leaves the staff */
    const sx=x+(g.up?1:-1)*(HW*s-sw*.3),far=g.up?hi:lo,out=g.up?far.d-(b+4):(b+4)-far.d,len=out>=6?1.9:out>=4?2.4:out>=2?2.9:3.3,B=g.beam,dir=g.up?1:-1,
      ye=B?Math[g.up?'min':'max'](...B.map(q=>Yn(g.up?q.notes[q.notes.length-1]:q.notes[0])))-dir*2.7*s:Yn(far)-dir*len*s;
    if(g.d<4){c.strokeStyle=stem;c.lineWidth=sw;c.beginPath();c.moveTo(sx,Yn(g.up?lo:hi));c.lineTo(sx,ye);c.stroke()}
    if(g.d<1){const n=g.d<.5?2:1;c.fillStyle=c.strokeStyle=stem;
      if(B){const i=B.indexOf(g),nx=B[i+1],pv=B[i-1],xs=q=>X(q.t)+q.dx*s+dir*(HW*s-sw*.3);
        for(let k=0;k<n;k++){const y=ye+dir*k*.75*s-(g.up?0:.48*s),two=q=>q&&(k===0||q.d<.5);
          if(two(nx))c.fillRect(sx-sw/2,y,xs(nx)-sx+sw,.48*s);else if(k&&!two(pv))c.fillRect(pv?sx-.9*s:sx,y,.9*s,.48*s)}}
      else for(let k=0;k<n;k++){const y=ye+dir*k*.8*s;c.beginPath();c.moveTo(sx,y);c.quadraticCurveTo(sx+.15*s,y+dir*.8*s,sx+.95*s,y+dir*1.15*s);c.quadraticCurveTo(sx+1.05*s,y+dir*1.7*s,sx+.7*s,y+dir*2.2*s);c.quadraticCurveTo(sx+.75*s,y+dir*1.4*s,sx,y+dir*.95*s);c.closePath();c.fill()}}
    (g.acc||[]).forEach(a=>accidental(c,a.a,X(g.t)-(1.42+a.col*1.1+(g.off.some(v=>v<0)?1.24:0))*s,yb-(a.d-b)*s/2,s,T.ink));
    N.forEach((e,k)=>{const hx=x+g.off[k]*s,y=Yn(e);
      head(c,hx,y,s,{fill,edge:miss?T.miss:T.edge,bg,open:g.d>=2,miss,x:T.x,big:now});
      if([3,1.5,.75].includes(g.d)){c.fillStyle=stem;c.beginPath();c.arc(x+(1.15+Math.max(0,...g.off))*s,y-((e.d-b)%2===0?.5*s:0),Math.max(1.3,.2*s),0,7);c.fill()}});
    /* finger number of the melody: over the head, on the left of an up stem */
    if(g.h==='R'&&g.first&&hi.f&&(g.up||!g.multi)){const px=Math.max(9.5,1.35*s),fx=x-(g.up?.2*s:0),fy=Yn(hi)-1.35*s;
      c.font='800 '+px+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.strokeStyle=bg;c.lineWidth=px*.3;c.strokeText(hi.f,fx,fy+px*.05);text(c,hi.f,fx,fy,px,miss?T.miss:T.ink)}}
}
return {drawStaff,Strip}})();
