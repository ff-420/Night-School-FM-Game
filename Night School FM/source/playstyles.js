/* ---------- Play styles: gameplay depth for the play view. Pure logic plus one chooser panel. ----------
   Load after core.js, menus.js and songs.js, before game.js. Globals:
   STYLES, arrange, sectionsOf (alias SONGFORM), styleRun, PlayRules, styleChooser, hiddenAlpha

   arrange(steps,'one'|'easy'|'full') -> new step list, same format and list metadata, only notes already in the score.
   sectionsOf(stage,steps) -> [{t,bar,name}]
   styleRun(stage,steps,{style,level,pct,kind,hand,swap},{direct,phones}) -> {ok,reason,steps,ghost,kind,pct,flags,note}
       direct = notes come from USB MIDI or typed keys; phones = mic hears the piano, game sound goes to headphones only.
       ghost = Marlowe's steps (never judged). Duet on an open mic is forced to kind 'learn'.
   new PlayRules(styleId,steps,{S,perks,pct,kind,bpm,ghost,direct,phones,level,beats})   bpm = the stage's 100% tempo
       perks (all optional): {start:.1, drain:.85, rewinds:1, boostBars:1}
       .onHit(i,grade,dt) .onMiss(i) .onWrong(i) .fire() (key B; true if it started) .score .stats() .holdEnd(beat)
       .tick(beat,now) -> {boost,boosting,ready,signal,hidden,hints,mult,score,message,listen,ghost,action,value}
         ghost  : notes to sound now [{m,h,vel,inMs,durMs}]
         listen : false while Marlowe can still be heard by an open mic (show "Marlowe's turn")
         hidden : null or {fade,gone} in beats ahead of the line; alpha = hiddenAlpha(hidden,z)
         message: a string once, otherwise null
         action : null | 'fail' {bar,text} | 'rewind' {i,t,bar,left} | 'tempo' {pct,pass,clean,done}   (each sent once)

   HOOKS IN game.js
   1 talkTools: a "Ways to play" button -> setView-style panel -> styleChooser($('panel'),{stage,S,direct,phones,last,onPick:o=>startStyle(o)}).
   2 startStyle(o): const base=stageSteps(st), R=styleRun(st,base,o,{direct,phones}); if(!R.ok) say(R.reason);
       load(st,{steps:R.steps}); set S.set.tempo=R.pct for this run; await start(R.kind); then
       run.rules=new PlayRules(o.style,R.steps,{S,pct:R.pct,kind:R.kind,bpm:st.bpm||72,beats:st.beats||3,ghost:R.ghost,direct,phones,level:o.level}); say(R.note).
       start() must use R.pct, and "Restart" must build a new PlayRules.
   3 onHit(i,..): run.rules&&run.rules.onHit(i,g,r.dt).  onWrong: rules.onWrong(run.i).  tickRun miss branch and skip(): rules.onMiss(i).
   4 tickRun, after run.pos is set: const o=run.rules.tick(run.pos,t);
       for(const g of o.ghost)snd.piano(g.m,ac.currentTime+g.inMs/1000,g.durMs/1000,g.vel);
       run.score=o.score; run.signal=o.signal; if(o.message)quip(o.message,'happy');
       'fail'  : run.done=true, stop, say(value.text), back to the talk view. No recordRun.
       'rewind': run.i=value.i; run.over=0; run.j=null; run.hits.clear(); for k>=i reset run.res[k], run.status[k], hwy.done.delete(k);
                 run.t0=t-(value.t-2)*run.q  (two beats to get ready)
       'tempo' : if(value.done)finish(); else run.pct=value.pct, run.q=60000/(bpm*pct/100), run.i=0, run.over=0, run.j=null,
                 fresh run.res/status, hwy.reset(), run.t0=t+beats*run.q, run.lastTick=-99
   5 End of run: only set or act on run.over when !run.rules.holdEnd(run.pos). This keeps ladder loops and Marlowe's last phrase alive.
   6 Keydown 'b' in play view: run.rules.fire(). B is not one of the typed piano keys.
   7 frame(): multiplier text = o.mult; if(!o.hints) targets=[]. Hidden needs one line where highway.js draws a gem: globalAlpha*=hiddenAlpha(o.hidden,z).
   8 HEADPHONES: listenTick mutes the mic whenever snd.busy, headphones or not. Skip that test when S.set.phones is on,
       otherwise only a cable or typed keys work for a live duet. With the cable no change is needed.
   steps[i].sp = signal phrase number (undefined outside one); the highway can tint those gems gold. */
var STYLES,arrange,sectionsOf,SONGFORM,styleRun,PlayRules,styleChooser,hiddenAlpha;
(()=>{
const E=1e-6,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),beatsOf=(s,st)=>s.beats||(st&&st.beats)||3;
/* copy the hints that sit on the list (keySig, beats, names, ahead...) */
const meta=(from,to)=>{for(const k of Object.keys(from))if(!/^\d+$/.test(k))to[k]=from[k];return to};
const copy=(steps,f)=>meta(steps,steps.map(s=>({...s,notes:s.notes.map(n=>({...n})).filter(n=>!f||f(n,s))})).filter(s=>s.notes.length));

STYLES=[
 {id:'solo',name:'Solo',blurb:'Just you and the road.',needs:'',kinds:['learn','beat'],lit:0},
 {id:'duet',name:'Duet',blurb:'You take one hand, Marlowe the other.',needs:'Live duet needs the USB cable or headphones. On an open mic, Marlowe answers after each note and the road waits.',kinds:['learn','beat'],lit:0},
 {id:'trade',name:'Trade',blurb:'Two bars Marlowe, two bars you.',needs:'Works on the mic: an empty bar is added where the sound has to clear.',kinds:['learn','beat'],lit:1},
 {id:'ladder',name:'Speed ladder',blurb:'Clean pass: 5% faster. Messy: slower.',needs:'',kinds:['beat'],lit:0},
 {id:'survival',name:'Survival',blurb:'The signal drains. Clean notes refill it.',needs:'',kinds:['learn','beat'],lit:2},
 {id:'stop',name:'Sudden stop',blurb:'Miss, and go back a bar. Three times.',needs:'',kinds:['beat'],lit:1},
 {id:'hidden',name:'Hidden',blurb:'Gems fade early. Play from memory.',needs:'A miss shows the gems again for one bar.',kinds:['learn','beat'],own:1},
 {id:'perform',name:'Perform',blurb:'No key hints, whole run, one take.',needs:'',kinds:['beat'],own:2}];
const styleOf=id=>STYLES.find(s=>s.id===id)||STYLES[0];

/* ---------- arranging ---------- */
const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
/* how much each pitch class tells you about the named chord: third and seventh first */
const worth=name=>{const m=/^([A-G])(#?)(m(?!aj))?(maj7|7|9)?/.exec(name||'');if(!m)return null;const r=PC[m[1]]+(m[2]?1:0);
  return{[(r+(m[3]?3:4))%12]:3,[(r+(m[4]==='maj7'?11:10))%12]:m[4]?2.5:0,[(r+7)%12]:1,[r%12]:1.5}};
const chordOf=(steps,s)=>steps.names?steps.names[s.bar-1]:typeof BARS!=='undefined'&&steps.beats===undefined&&BARS[s.bar]?BARS[s.bar][2]:'';
function pair(ns,name,keep){ns=[...ns].sort((a,b)=>a.m-b.m);if(ns.length<3)return ns;const w=worth(name);let best=null,bs=-1e9;
  for(let i=0;i<ns.length;i++)for(let j=i+1;j<ns.length;j++){const a=ns[i],b=ns[j];if(keep&&a!==keep&&b!==keep)continue;const g=b.m-a.m;
    const v=(w?(w[a.m%12]||0)+(w[b.m%12]||0):0)+(j===ns.length-1?1:0)+(!w&&i===0?1:0)-(g<3?2:0)-(g>12?3:0)-(g%12===0?4:0);if(v>bs){bs=v;best=[a,b]}}
  return best}
arrange=(steps,level='full')=>{
  if(level==='full'||!steps.length)return copy(steps);
  const M=beatsOf(steps),bars=new Map();
  if(level==='easy'){
    /* drop off-beat strikes of a hand, unless that hand would fall silent for the bar */
    for(const s of steps)for(const n of s.notes)if(Math.abs(s.t-Math.round(s.t))<E)bars.set(s.ix+n.h,1);
    const out=copy(steps,(n,s)=>Math.abs(s.t-Math.round(s.t))<E||!bars.has(s.ix+n.h));
    for(const s of out){const keep=[];for(const h of 'LR'){const ns=s.notes.filter(n=>n.h===h);if(!ns.length)continue;
        const end=h==='R'?ns.at(-1):ns[0].m<48?ns[0]:null;keep.push(...pair(ns,chordOf(steps,s),end))}
      s.notes=keep.sort((a,b)=>a.m-b.m)}
    return out}
  if(steps.every(s=>s.notes.length===1&&!steps.some(q=>q!==s&&q.t<s.t-E&&q.t+q.notes[0].d>s.t+E)))return copy(steps);
  /* one line per hand: a note struck under a held one is accompaniment */
  const line=h=>{const o=new Map();let end=-1;for(const s of steps){const ns=s.notes.filter(n=>n.h===h);if(!ns.length||s.t<end-E)continue;const n=h==='R'?ns.at(-1):ns[0];o.set(s,n);end=s.t+n.d}return o};
  const R=line('R'),L=line('L'),rs=steps.filter(s=>s.notes.some(n=>n.h==='R'));
  const chordy=rs.length&&rs.filter(s=>s.notes.filter(n=>n.h==='R').length>1).length>rs.length*.5,roll=rs.length&&rs.every(s=>s.notes.filter(n=>n.h==='R').every(n=>n.d<=.25));
  /* low note then chords: keep only the low note */
  for(const s of [...L.keys()])if(s.notes.filter(n=>n.h==='L').length>1&&[...L.keys()].some(q=>q.ix===s.ix&&q.t<s.t&&L.get(q).m<L.get(s).m))L.delete(s);
  let pick;if(!R.size||(L.size&&(chordy||roll)))pick=L;else{pick=new Map(R);const has=new Set([...R.keys()].map(s=>s.ix));for(const [s,n] of L)if(!has.has(s.ix))pick.set(s,n)}
  const out=meta(steps,steps.filter(s=>pick.has(s)).map(s=>({...s,notes:[{...pick.get(s)}]})));
  out.forEach((s,i)=>{const nx=out[i+1];if(nx)s.notes[0].d=Math.min(s.notes[0].d,nx.t-s.t)});return out};

/* ---------- form ---------- */
const SAT=[[1,'Opening'],[5,'First phrase'],[13,'Second phrase'],[22,'Dark turn'],[32,'First ending'],[40,'Second ending']];
sectionsOf=(stage,steps)=>{const M=beatsOf(steps,stage),ix=[...new Map(steps.map(s=>[s.ix,s.bar]))].sort((a,b)=>a[0]-b[0]);if(!ix.length)return[];
  if(stage&&stage.custom)return[{t:0,bar:1,name:'All of it'}];
  if(!(stage&&stage.tracks)){const out=[];let last=null;for(const [i,b] of ix){const k=SAT.filter(x=>x[0]<=b).at(-1)[1];if(k!==last)out.push({t:i*M,bar:b,name:k+(out.some(o=>o.name===k)?' again':'')});last=k}return out}
  const n=ix.at(-1)[0]+1,sig=b=>steps.filter(s=>s.ix===b).map(s=>(s.t-b*M).toFixed(2)+':'+s.notes.map(x=>x.m)).join(' ');
  const starts=[];let b=0;if(n%4===1&&steps[0].t>=M/2){starts.push(0);b=1}for(;b<n;b+=4)if(!(n-b===1&&starts.length))starts.push(b);
  const seen=[];return starts.map((a,k)=>{const e=starts[k+1]||n,g=Array.from({length:e-a},(_,i)=>sig(a+i));let name;
    if(a===0&&e===1&&n>4)name='Pickup';else{const hit=seen.map(o=>({o,c:g.filter((x,i)=>x===o.g[i]).length})).sort((x,y)=>y.c-x.c)[0];
      if(hit&&hit.c===g.length)name='Part '+hit.o.l+' again';else if(hit&&hit.c>=g.length/2)name='Part '+hit.o.l+', changed';else{const l='ABCDEFGH'[seen.length];seen.push({l,g});name='Part '+l}}
    return{t:a*M,bar:a+1,name}})};
SONGFORM=sectionsOf;

/* signal phrases: the busiest one or two bars in every four */
function markPhrases(steps){const by=new Map();steps.forEach(s=>{delete s.sp;by.set(s.ix,(by.get(s.ix)||0)+1)});const xs=[...by.keys()].sort((a,b)=>a-b);let id=0;
  for(let i=0;i<xs.length;i+=4){const w=xs.slice(i,i+4);if(w.length<2&&id)break;let b=0,bs=-1;for(let k=0;k<Math.max(1,w.length-1);k++){const v=by.get(w[k])+(by.get(w[k+1])||0);if(v>bs){bs=v;b=k}}
    const use=by.get(w[b])>=4?[w[b]]:w.slice(b,b+2);for(const s of steps)if(use.includes(s.ix))s.sp=id;id++}return id}
/* cut out bars and move them to the front */
const slice=(steps,a,b,M)=>meta(steps,copy(steps).filter(s=>s.ix>=a&&s.ix<b).map(s=>({...s,t:s.t-a*M,ix:s.ix-a,notes:s.notes.map(n=>({...n,...(n.t!==undefined&&{t:n.t-a*M}),...(n.ix!==undefined&&{ix:n.ix-a})}))})));

styleRun=(stage,base,o={},io={})=>{
  const st=styleOf(o.style),M=beatsOf(base,stage),open=!io.direct&&!io.phones;let kind=st.kinds.includes(o.kind)?o.kind:st.kinds.at(-1),pct=clamp(o.pct||100,40,120);
  let steps=arrange(base,o.level),ghost=[],note=st.blurb,hand=o.hand==='L'?'L':'R';const no=reason=>({ok:false,reason,steps,ghost,kind,pct,flags:{},note:''});
  if(st.id==='duet'){
    const has=h=>steps.some(s=>s.notes.some(n=>n.h===h));
    if(has('L')&&has('R')){ghost=copy(base,n=>n.h!==hand);steps=copy(steps,n=>n.h===hand)}
    else if(!stage.custom&&!stage.tracks&&stage.bars&&typeof build==='function'){hand=has('L')?'L':'R';ghost=build(stage.bars,hand==='L'?'R':'L')}
    if(!ghost.length||!steps.length)return no('Only one hand is written here, so there is nothing for me to play.');
    if(open)kind='learn';note=(hand==='R'?'You have the right hand. I have the left.':'You have the left hand. I have the right.')+(open?' I answer after each note, then the road waits for you.':'');
  }else if(st.id==='trade'){
    const n=Math.max(...base.map(s=>s.ix))+1,P=n>=4?2:1;if(n<2)return no('Too short to trade. Pick a longer one.');
    const q=60000/((stage.bpm||72)*pct/100),mine=[],his=[];let shift=0,me=!!o.swap;
    for(let a=0;a<n;a+=P){const inx=s=>s.ix>=a&&s.ix<a+P,src=(me?steps:base).filter(inx);if(!src.length)continue;const end=Math.min(n,a+P)*M,last=src.at(-1).t;
      const mv=src.map(s=>({...s,t:s.t+shift*M,ix:s.ix+shift,notes:s.notes.map(x=>({...x,t:s.t+shift*M,ix:s.ix+shift,...(me?{}:{d:Math.min(x.d,end-s.t)})}))}));
      (me?mine:his).push(...mv);
      /* an open mic is deaf while the game sounds: leave room to hear the player's first note, and their last one */
      if(open&&kind==='beat'&&end<n*M&&(end-last)*q<(me?700:1300+.4*q))shift++;me=!me}
    steps=meta(base,mine);ghost=meta(base,his);if(!steps.length||!ghost.length)return no('One side of this trade would be silent. Try another piece.');
    note=o.swap?'You start. Two bars, then I answer.':'I start. Listen for two bars, then carry it on.'
  }else if(st.id==='ladder'){
    const secs=sectionsOf(stage,base),bar=o.bar||0;let k=secs.findIndex((s,i)=>bar&&bar>=s.bar&&(!secs[i+1]||bar<secs[i+1].bar));
    let a=k>=0?Math.round(secs[k].t/M):steps[0].ix,b=a+4;if(k>=0&&secs[k+1])b=Math.min(b,Math.round(secs[k+1].t/M));
    steps=slice(steps,a,b,M);if(!steps.length)return no('Nothing to loop there.');note='Four bars, round and round. Clean goes up, messy comes down.'
  }
  markPhrases(steps);
  return{ok:true,reason:'',steps,ghost,kind,pct,note,hand,flags:{hints:!['hidden','perform'].includes(st.id),loop:st.id==='ladder',restart:st.id!=='perform'}}};
hiddenAlpha=(h,z)=>h?clamp((z-h.gone)/(h.fade-h.gone),0,1):1;

/* ---------- rules ---------- */
const PTS={perfect:100,good:70,ok:40},LV={one:.5,easy:.75,full:1};
PlayRules=class{
  constructor(id,steps,o={}){Object.assign(this,{id:styleOf(id).id,steps,kind:o.kind||'beat',pct:o.pct||100,bpm:o.bpm||72,g:(o.ghost||[]).slice().sort((a,b)=>a.t-b.t),open:!o.direct&&!o.phones,lv:LV[o.level]||1});
    const p=this.perks=o.perks||{};this.M=o.beats||steps.beats||3;if(!steps.some(s=>s.sp!==undefined))markPhrases(steps);
    this.boostLen=(2+(p.boostBars||0))*this.M;this.meter=0;this.boosting=false;this.readyFor=0;this.signal=clamp(.7+(p.start||0),0,1);this.left=3+(p.rewinds||0);
    this.combo=0;this.best=0;this.bank=0;this.bonus=0;this.pass=1;this.goal=Math.min(120,this.pct+25);this.show=0;this.msg=null;this.act=null;this.failed=false;this.ended=false;this.deaf=0;this.gi=0;this.gq=[];this.rel=-1;this.last=null;
    let gap=0;steps.forEach((s,i)=>gap+=i?Math.min(2,s.t-steps[i-1].t):1);this.gap=gap/Math.max(1,steps.length);this.fresh(0);this.tot={hit:0,miss:0,wrong:0}}
  get q(){return 60000/(this.bpm*this.pct/100)}
  fresh(i){if(!i){this.got=[];this.dirty=[];this.pts=[]}else{this.got.length=Math.min(this.got.length,i);this.dirty.length=Math.min(this.dirty.length,i)}this.from=i}
  get mult(){return(1+Math.min(3,Math.floor(this.combo/8)))*(this.boosting?2:1)}
  get score(){return Math.round(this.bank+this.bonus+this.pts.reduce((a,b)=>a+(b||0),0))}
  stats(){return{...this.tot,score:this.score,best:this.best,pass:this.pass,pct:this.pct,left:this.left}}
  fire(){if(this.meter<1||this.boosting)return false;this.boosting=true;this.msg='Full signal. Double points.';return true}
  onHit(i,grade='good'){const s=this.steps[i];if(!s||this.got[i])return;const g=PTS[grade]?grade:'good';this.got[i]=g;this.tot.hit++;this.combo++;this.best=Math.max(this.best,this.combo);this.rel=i;
    this.pts[i]=Math.max(this.pts[i]||0,PTS[g]*this.mult*this.lv);
    this.signal=clamp(this.signal+.045*this.gap/.6*({perfect:1,good:.9,ok:.5})[g],0,1);this.phrase(s.sp)}
  onMiss(i){const s=this.steps[i];if(!s||this.got[i])return;this.got[i]='miss';this.tot.miss++;this.combo=0;this.rel=i;this.show=this.M;this.signal=clamp(this.signal-.05,0,1);this.at=s.bar;
    if(this.id==='stop'&&this.kind==='beat'&&!this.act){if(this.left>0){this.left--;const xs=[...new Set(this.steps.map(q=>q.ix))].filter(x=>x<=s.ix).sort((a,b)=>a-b),x=xs.at(-2)??xs[0],k=this.steps.findIndex(q=>q.ix===x);
        this.act=['rewind',{i:k,t:x*this.M,bar:this.steps[k].bar,left:this.left}];this.msg='Back to bar '+this.steps[k].bar+'. '+(this.left?this.left+' left.':'That was the last one.')}
      else this.msg='No rewinds left. Carry on to the end.'}}
  onWrong(i){if(!this.steps[i])return;this.tot.wrong++;this.combo=0;this.dirty[i]=1;this.at=this.steps[i].bar;this.signal=clamp(this.signal-.03,0,1)}
  phrase(k){if(k===undefined)return;let clean=true,n=0;for(let i=0;i<this.steps.length;i++)if(this.steps[i].sp===k){const g=this.got[i];if(!g||g==='miss')return;n++;if(g==='ok'||this.dirty[i])clean=false}
    this.meter=1;this.readyFor=0;if(clean){this.bonus+=50*n*this.lv;this.msg='Clean phrase. +'+Math.round(50*n*this.lv)+'.'}else this.msg='Signal phrase caught.'}
  holdEnd(beat){if(this.failed||this.ended)return false;if(this.id==='ladder')return true;const g=this.g.at(-1);return !!g&&(this.kind==='learn'?this.gi<this.g.length||this.gq.length>0:beat<g.t+2)}
  /* pull Marlowe's notes that fall before beat `to` */
  pull(to,f){while(this.gi<this.g.length&&this.g[this.gi].t<to-E){const s=this.g[this.gi++];for(const n of s.notes)f(n,s.t)}}
  ghosts(beat,now){const out=[],q=this.q,emit=(n,inMs)=>{const durMs=Math.min(n.d*q,this.open?500:6000);out.push({m:n.m,h:n.h,vel:n.h==='R'?.6:.42,inMs:Math.max(0,inMs),durMs});this.deaf=Math.max(this.deaf,now+Math.max(0,inMs)+durMs+850)};
    if(!this.g.length)return out;
    if(this.kind==='beat'){this.pull(beat+60/q,(n,t)=>emit(n,(t-beat)*q));return out}
    /* no clock: each note the player lands releases Marlowe's notes up to the next one */
    if(this.rel!==this.done1){this.done1=this.rel;const a=this.rel<0?null:this.steps[this.rel].t,nx=this.steps[this.rel+1];let t0=a;
      this.gq=[];this.pull(nx?nx.t:1e9,(n,t)=>{if(t0===null)t0=t;this.gq.push([now+Math.max(0,t-t0)*q,n])});
      if(this.gq.length)this.deaf=Math.max(this.deaf,this.gq.at(-1)[0]+1000)}
    this.gq=this.gq.filter(([at,n])=>{if(at>now+60)return true;emit(n,at-now);return false});return out}
  tick(beat,now=0){const d=this.last===null?0:clamp(beat-this.last,0,1),n=this.steps.length;this.last=beat;this.show=Math.max(0,this.show-d);
    if(this.boosting){this.meter=Math.max(0,this.meter-d/this.boostLen);if(!this.meter)this.boosting=false}
    /* full and unused for two bars: it fires itself, so nobody has to leave the keys */
    else if(this.meter>=1&&(this.readyFor+=d)>=2*this.M)this.fire();
    const left=[];let next=-1;for(let i=0;i<n;i++)if(!this.got[i]){next=i;break}
    if(this.id==='survival'&&!this.failed&&next>0){const prev=this.steps[next-1].t;
      if(beat<prev+2)this.signal=clamp(this.signal-.045*d*(this.perks.drain||1),0,1);
      if(this.kind==='learn')this.signal=Math.max(.08,this.signal);
      else if(this.signal<=0){this.failed=true;const bar=this.at||this.steps[next].bar;this.act=['fail',{bar,text:'We lost the signal in bar '+bar+'. Play that bar alone at 60%, then come back.'}]}}
    if(this.id==='ladder'&&!this.ended&&next<0&&n&&!this.act&&beat>=this.steps[n-1].t+1){const bad=this.got.filter((g,i)=>g==='miss'||this.dirty[i]).length,clean=!bad,messy=bad>Math.max(1,n*.1),was=this.pct;
      this.pct=clamp(this.pct+(clean?5:messy?-5:0),40,120);const done=this.pass>=10||(clean&&was>=this.goal);this.msg=done?'Top rung you held: '+was+'%.':clean?'Clean. Up to '+this.pct+'%.':messy?'Down to '+this.pct+'%. Easier to fix there.':'One slip. Same speed again.';
      this.act=['tempo',{pct:this.pct,pass:this.pass,clean,done}];this.bank+=this.pts.reduce((a,b)=>a+(b||0),0);this.pass++;if(done){this.ended=true;this.pts=[]}else this.fresh(0);this.last=null}
    const ghost=this.ghosts(beat,now),act=this.act;this.act=null;
    if(act&&act[0]==='rewind'){this.fresh(act[1].i);this.last=null;this.gi=this.g.findIndex(s=>s.t>=act[1].t);if(this.gi<0)this.gi=this.g.length}
    const message=this.msg;this.msg=null;
    return{boost:this.meter,boosting:this.boosting,ready:this.meter>=1&&!this.boosting,signal:this.signal,hidden:this.id==='hidden'&&!this.show?{fade:3.2,gone:1.6}:null,hints:!(this.id==='perform'||this.id==='hidden'&&!this.show),
      ghost,listen:!this.open||now>=this.deaf,mult:this.mult,score:this.score,message,action:act?act[0]:null,value:act?act[1]:null}}
};

/* ---------- chooser ---------- */
const CSS=`.p-root{box-sizing:border-box;height:100%;min-height:400px;display:flex;flex-direction:column;gap:9px;padding:10px 12px;background:#1c1636;color:#fff4e0;font:15px/1.2 'Nunito Sans','Trebuchet MS',sans-serif}
.p-root *{box-sizing:border-box}.p-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.p-row b{font:700 17px 'Pixelify Sans',monospace;color:#ffcc3d;margin:0 4px 0 0}
.p-root button{font:inherit;color:inherit;background:#2d2458;border:3px solid #120c26;border-radius:0;box-shadow:0 3px 0 #120c26;cursor:pointer;text-align:left;padding:5px 9px}
.p-root button:hover{background:#3b2f70}.p-root button:focus-visible,.p-root button:focus{outline:3px solid #fff4e0;outline-offset:0}
.p-root button[aria-pressed=true]{background:#ffcc3d;color:#120c26}.p-root button[aria-disabled=true]{background:#1c1636;color:#b9aee0;border-color:#3b2f70}
.p-grid{flex:1;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr;gap:9px;min-height:0}
.p-root .p-card{display:flex;flex-direction:column;gap:5px;padding:8px 9px;font-size:14px;line-height:1.2}.p-card strong{font:700 18px/1 'Pixelify Sans',monospace}
.p-info{margin:0;min-height:36px;flex:1 1 260px;font-size:15px}.p-root .p-go{background:#4fd96b;color:#120c26;font:700 20px 'Pixelify Sans',monospace;padding:8px 20px}.p-root .p-go:hover{background:#7ff0a0}
.p-gap{margin-left:auto}`;
const LEVELS=[['one','One finger'],['easy','Easy'],['full','Full']];
styleChooser=(panel,{stage,S={},onPick,last,direct=false,phones=false}={})=>{
  if(!document.getElementById('p-css')){const e=document.createElement('style');e.id='p-css';e.textContent=CSS;document.head.append(e)}
  if(panel._menuOff){panel._menuOff();panel._menuOff=null}
  const stars=S.stars||{},lit=Object.values(stars).filter(x=>x&&x.n>0).length,own=(stars[stage.id]||{}).n||0;
  const lock=s=>s.lit>lit?'Light '+s.lit+' lantern'+(s.lit>1?'s on '+s.lit+' lessons':'')+' to open this.':s.own>own?'Light '+(s.own>1?s.own+' lanterns':'a lantern')+' on this one to open it.':'';
  const o={style:'solo',level:'full',pct:(S.set&&S.set.tempo)||75,kind:own?'beat':'learn',hand:'R',...last};if(lock(styleOf(o.style)))o.style='solo';
  const btn=(k,v,t,on,x='')=>`<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${on}"${x}>${t}</button>`;
  let look=o.style;
  const draw=foc=>{const st=styleOf(o.style),live=direct||phones,noClock=o.style==='duet'&&!live,learn=noClock||(o.kind==='learn'&&st.kinds.includes('learn')),L=styleOf(look),lk=lock(L);
    const info=lk?L.name+': '+lk:L.blurb+(L.needs?' '+L.needs:'');
    panel.innerHTML=`<div class="p-root"><div class="p-row"><b>Notes</b>${LEVELS.map(([v,t])=>btn('level',v,t,o.level===v)).join('')}${o.style==='duet'&&stage.hands==='LR'?'<b class="p-gap">You play</b>'+btn('hand','L','Left',o.hand==='L')+btn('hand','R','Right',o.hand!=='L'):''}</div>
<div class="p-grid">${STYLES.map(s=>{const k=lock(s);return btn('style',s.id,`<strong>${s.name}</strong><span>${k||s.blurb}</span>`,o.style===s.id,` class="p-card"${k?' aria-disabled="true"':''}${o.style===s.id?' data-first':''}`)}).join('')}</div>
<div class="p-row"><b>Speed</b>${st.kinds.includes('learn')?btn('pct','learn','My pace',learn):''}${noClock?'':[50,60,75,90,100].map(p=>btn('pct',p,p+'%',!learn&&o.pct===p)).join('')}</div>
<div class="p-row"><p class="p-info" aria-live="polite">${info}</p><button type="button" class="p-go" data-k="go" data-v="1">Play</button></div></div>`;
    const f=foc&&panel.querySelector(`[data-k="${foc[0]}"][data-v="${foc[1]}"]`)||panel.querySelector('[data-first]');if(f)f.focus({preventScroll:true});
    draw.learn=learn};
  const go=()=>onPick&&onPick({style:o.style,level:o.level,pct:draw.learn?100:o.pct,kind:draw.learn?'learn':'beat',hand:o.hand});
  panel.onclick=e=>{const b=e.target.closest('[data-k]');if(!b||!panel.contains(b))return;const {k,v}=b.dataset;
    if(k==='go')return go();
    if(k==='style'){look=v;if(!lock(styleOf(v))){if(o.style===v&&e.detail===0)return go();o.style=v}}
    else if(k==='pct'){if(v==='learn')o.kind='learn';else{o.kind='beat';o.pct=+v}}else o[k]=v;draw([k,v])};
  draw();if(typeof gridNav==='function')gridNav(panel)};
})();
