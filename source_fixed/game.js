/* The core: navigation, listening, the lesson engine and drawing. Everything it draws or says comes from the other files. */
{
const $=i=>document.getElementById(i),game=$('game'),now=()=>performance.now(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,BASE=72;
/* how long a note takes to reach us through the microphone: starts at a guess, then follows the middle of the last hits */
let LAT=60;const lags=[];const learnLag=x=>{if(x<-60||x>260)return;lags.push(x);if(lags.length>14)lags.shift();if(lags.length<4)return;const m=[...lags].sort((a,b)=>a-b)[lags.length>>1];LAT=clamp(LAT+(m-LAT)*.5,10,190);S.set.lat=Math.round(LAT)};
if(typeof GAMES!=='undefined'){for(const k in GAMES){if(GAMES[k].icon&&typeof ICONS!=='undefined'&&!ICONS[k])ICONS[k]=GAMES[k].icon}}
if(typeof STYLES!=='undefined'&&!/hidden/.test(Highway.prototype.draw.toString())){const i=STYLES.findIndex(s=>s.id==='hidden');if(i>0)STYLES.splice(i,1)}
let S=null,view='home',mode=null,ac=null,snd=null,mic=null,midi=null,ear=null,noise=.004,lastEar=0,muteUntil=0,directUntil=0;
let mood='neutral',lines=[],lineI=0,talkUntil=0,mx=0,my=0,cur=null,run=null,demo=null,lastFrame={notes:[],lev:{},struck:[],start:{},rms:0,loud:0,t:0};
const held=new Map(),flash={good:new Map(),bad:new Map()};let wantReq=null,kb={range:[48,83],targets:[],good:[],bad:[],demo:[],labels:null};
const keys=new Keys($('keys')),hwy=new Highway($('hwy'),keys),strip=new Strip($('strip')),board=new Strip($('board'));
hwy.hud=false;
const low=document.createElement('canvas');

/* ---------- small helpers ---------- */
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const blip=n=>{if(snd)try{snd.ui(n)}catch(e){}};
const save=()=>saveSoon(S);
const coins=()=>$('coins').textContent=S.coins;
function coin(n){S.coins+=n;coins();blip('coin');$('coins').classList.remove('pop');void $('coins').offsetWidth;$('coins').classList.add('pop')}
async function ensureAudio(){if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();snd=new Sound(ac)}if(ac.state!=='running')await Promise.race([ac.resume().catch(()=>{}),new Promise(r=>setTimeout(r,500))]);return snd}
function stopDemo(){if(demo){const d=demo;demo=null;d.p.stop()}kb.demo=[]}

/* ---------- talking ---------- */
let bubble=false;
/* colour the words that matter: notes, chords, hands, bars */
const mark=t=>esc(t).replace(/\b(left hand)\b|\b(right hand)\b|\b([A-G]#?(?:maj7|m7|maj|m9|add9|sus2|m|7)(?:\/[A-G])?)(?![\w#])|\b([A-G](?:#[2-6]?|[2-6]))(?![\w#])|\b(bars? \d+(?:-\d+)?|beat \d|half steps?)\b/gi,(m,l,r,c,n,k)=>{if((c&&!/^[A-G]/.test(c))||(n&&!/^[A-G]/.test(n)))return m;return '<span class="k-'+(l?'left':r?'right':c?'chord':n?'note':'key')+'">'+m+'</span>'});
function say(t,m='neutral',speak=true){lines=[].concat(t).filter(Boolean);lineI=0;mood=mood0=m;showLine(speak)}
let mood0='neutral';
function showLine(speak=true){const t=lines[lineI]||'';if(typeof HER!=='undefined'&&view!=='play'&&view!=='room'&&view!=='hang'){const b=mood0;HER.faces(t,b,q=>{mood=q})}$('say').querySelector('p').innerHTML=mark(t);$('quip').innerHTML=mark(t);
  $('stage').parentNode.dataset.talk=view==='talk'&&(lineI<lines.length-1||(bubble&&lines.length>1))?'open':'done';$('say').classList.toggle('mini',view==='home');if(view==='home'&&t)typeOut(t);else{clearInterval(typeT);typeT=0;typeEnd=null}
  $('dots').innerHTML=lines.length>1&&view==='talk'?lines.map((_,i)=>'<i'+(i===lineI?' class="on"':'')+'></i>').join(''):'';
  if(view==='talk'){const ns=[...t.matchAll(/\b([A-G]#?)([2-6])\b/g)].map(m=>toMidi(m[1]+m[2]));kb.targets=[...new Set(ns)].map(m=>{const n=cur&&cur.steps.flatMap(s=>s.notes).find(n=>n.m===m);return{m,h:n?n.h:m<60?'L':'R',f:n&&n.f||null,show:true}})}
  $('next').hidden=!(lineI<lines.length-1||game.dataset.talk==='open');$('say').hidden=!t;talkUntil=now()+Math.min(4200,t.length*46);
  if(speak&&S.set.voice&&t&&view!=='play')voice.say(t);else if(view!=='play')voice.stop()}
const nextLine=()=>{if(lineI<lines.length-1){lineI++;blip('type');showLine();return true}if(game.dataset.talk==='open'){bubble=false;game.dataset.talk='done';$('next').hidden=true;$('dots').innerHTML='';kb.targets=[];blip('ok');return true}return false};
$('next').onclick=nextLine;
$('say').addEventListener('click',()=>{if(view!=='home'||!$('say').classList.contains('mini')||lines.length>1)return;if(typeT){typeOut(null);return}blip('type');homeLine(true)});
/* on the main menu her words arrive a letter at a time, like the handheld games this borrows from */
let typeT=0,typeEnd=null;
function typeOut(t){clearInterval(typeT);typeT=0;const p=$('say').querySelector('p');if(t==null){if(typeEnd)typeEnd();typeEnd=null;return}const full=mark(t);typeEnd=()=>{p.innerHTML=full};if(reduce)return typeOut(null);let i=0;const step=()=>{i++;if(i>=t.length||view!=='home')return typeOut(null);p.innerHTML=esc(t.slice(0,i))+'<span style="opacity:0">'+esc(t.slice(i))+'</span>'};step();typeT=setInterval(step,26)}

/* ---------- navigation ---------- */
const TITLES={songs:'Songs',home:'Night School FM',lessons:'Lessons',office:'Office hours',station:'The station'};
function tools(list){const n=$('tools');n.replaceChildren();for(const b of list){if(!b)continue;if(b.options){const l=document.createElement('label');l.className='pick';l.append(b.label);const s=document.createElement('select');s.id=b.id;
      for(const [v,t] of b.options){const o=new Option(t,v);s.add(o)}s.value=b.value;s.onchange=()=>{b.on(s.value);s.blur()};l.append(s);n.append(l);continue}
    const e=document.createElement('button');e.className='btn'+(b.hot?' hot':'');e.id=b.id||'';e.textContent=b.text;e.disabled=!!b.off;e.onclick=()=>{blip('ok');b.on()};n.append(e)}}
let navN=0;
function setView(v){navN++;run=null;voice.stop();kb.labels=null;if(mode){mode.exit&&mode.exit();mode=null}stopDemo();if(snd)snd.stopAll();wantReq=null;view=v;game.dataset.view=v;$('panel').replaceChildren();$('panel').onkeydown=null;
  kb.targets=[];kb.good=[];kb.bad=[];$('title').textContent=TITLES[v]||(cur&&['talk','play','result'].includes(v)?cur.stage.title:MODES[v]?MODES[v].title:'');
  $('back').hidden=v==='home';$('back').textContent=v==='shop'?'Back':'Menu';$('coins').disabled=v==='play'||v==='shop';tools([]);const k=['talk','play','lab','blitz','free','juke','ear'].includes(v);game.dataset.keys=k?'on':'off';resize()}
function showKeys(on){game.dataset.keys=on?'on':'off';resize()}
function go(v,arg){if(v==='shop'){if(view!=='shop')shopFrom=view==='talk'&&cur?['talk',cur.stage.id]:['play','result','styles','title'].includes(view)?null:[view];if(arg&&typeof CLOSET!=='undefined')CLOSET.tab=arg}run=null;show=null;if(v==='home')return home();if(v==='lessons')return lessons();if(v==='office')return office();if(v==='songs')return songs();if(v==='daily')return daily();if(v==='talk')return openStage(arg);
  if(v==='station'&&hasStation())return station();if(v==='arcade')return arcade();if(v==='more')return more();const M=gameOf(v)||MODES[v];
  if(!M||!M.enter)return home();cur=null;setView(v);$('title').textContent=M.title||M.name||TITLES[v]||'';say(MODELINES[v]||M.line||M.sub||'');mode=M;histN=S.hist.length;mode.enter(api);if(v==='settings')extras()}
function extras(){const b=(k,t,d)=>({id:'t-'+k,text:t+((S.set[k]===undefined?d:S.set[k])?': on':': off'),on:()=>{S.set[k]=!(S.set[k]===undefined?d:S.set[k]);save();resize();extras()}});
  tools([b('phones','I wear headphones',false),is3d()!==null&&b('studio3d','3D studio',true),is3d()&&{id:'t-quality',text:'Picture: '+({classic:'classic 480p',retina:'Retina'}[S.set.quality]||S.set.quality||'1080p'),on:()=>{const Q=SCENE_QUALITIES;S.set.quality=Q[(Q.indexOf(S.set.quality||'1080p')+1)%Q.length];save();resize();extras()}}])}
function home(){cur=null;queue=[];setView('home');const id=nextStage(S),st=STAGES.find(s=>s.id===id)||STAGES[0];
  const T=[['lessons','Lessons','Satie, step by step'],['songs','Songs','Warm-ups and cousins'],['arcade','Arcade','Piano games, high scores'],hasStation()&&['station','The station','Quests and upgrades'],['lab','Chord lab','Build chords, loop them'],['juke','Jukebox','Piano or garage remix'],typeof LIFE!=='undefined'&&['room','Marlowe\'s place','Her room, and trips out'],['shop','Wardrobe and shop','Outfits, swimwear, decor'],['hang','Hang out','Chat, dance, high five'],['office','Office hours','Ask Marlowe anything'],['more','More','Daily mix, report, settings']].filter(Boolean);
  homeMenu($('panel'),{tiles:T.map(([id,title,sub])=>({id,title,sub})),next:{title:st.title,sub:st.unit},coins:S.coins,streak:streak(),onPick:i=>{ensureAudio();blip('ok');go(i)},onContinue:()=>{ensureAudio();blip('ok');openStage(st.id)}});
  homeLine()}
/* the bubble on the main menu: a fresh line each visit, and another when you click it */
let homeLast='';
function homeLine(speak=false){let t='';const r=typeof BOND!=='undefined'?BOND.lvl(S):0;for(let i=0;i<6&&(!t||t===homeLast||t.length>125);i++)t=typeof LINES!=='undefined'&&Math.random()<.45?LINES.pool('idle',r):IDLE[Math.floor(Math.random()*IDLE.length)];homeLast=t;say(t,'neutral',speak)}
/* practice counts towards the friendship too: XP into the bond, and a little number over the stage */
function bondXp(id,xp){if(typeof BOND==='undefined')return;try{BOND.pop($('stage'),BOND.did(S,'piano',id,'',xp))}catch(x){console.error(x)}}
const hasStation=()=>typeof STATION!=='undefined'&&!!STATION&&typeof stationView==='function';
/* the station listens to everything you finish: quests, listeners, badges */
function aired(f){if(!hasStation())return;try{const e=f(STATION)||[];save();coins();if(e.length)stationToast($('stage'),e,{reduce,blip})}catch(x){console.error(x)}}
let show=null;
function station(){cur=null;queue=[];setView('station');say('This is my station. It grows when you practise. Check the quests, then help me put on a show.','neutral',false);
  stationView($('panel'),{S,onGo:(v,id,o)=>{ensureAudio();if(v==='talk'){openStage(id);if(cur&&o&&o.bar)drill({bars:[o.bar],need:3,pct:60,title:'Bar '+o.bar})}else go(v)},onShow:set=>{show={set,i:0,accs:[]};showItem()},onChange:()=>{coins();save()}})}
async function showItem(){const w=show,id=w.set.items[w.i];openStage(id,false);if(!cur){show=null;return}show=w;const nv=navN;await ensureAudio();if(nv!==navN)return;await start(w.set.mode||'learn');if(run)quip('Item '+(w.i+1)+' of '+w.set.items.length+': '+cur.stage.title+'.','happy')}
let histN=-1;
function sideRun(){const n=S.hist.length,h=S.hist[n-1];if(histN<0||n<=histN){histN=n;return}histN=n;if(!h||!mode)return;const id=String(h.id).replace(/^g-/,'');bondXp('side:'+id,10);save();
  setTimeout(()=>{const e=document.querySelector('#panel .m-big'),x=e?parseInt(e.textContent):NaN,best=(S.best||{})[h.id]||0;aired(T=>T.onMode(S,id,id==='ear'?h.acc:id==='blitz'?(x||0):best,Date.now()))},60)}
const gameList=()=>typeof GAMES==='undefined'||!GAMES?[]:Array.isArray(GAMES)?GAMES.map(g=>[g.id,g]):Object.entries(GAMES);
const gameOf=v=>{const e=gameList().find(e=>e[0]===v);return e&&e[1]};
const PARENT=v=>gameOf(v)||v==='blitz'||v==='ear'?'arcade':['free','report','settings'].includes(v)?'more':null;
/* the shop opens from anywhere, so Back returns to where you were */
let shopFrom=null;
function back(){if(view==='home')return;if(view==='shop'&&shopFrom){const [v,id]=shopFrom;shopFrom=null;return v==='talk'?openStage(id):go(v)}if(view==='styles'&&cur)return toTalk('Pick your next move.');if(view==='talk'&&cur&&!cur.mix)return go(cur.stage.tracks?'songs':'lessons');go(PARENT(view)||'home')}
function hub(v,title,line,T){cur=null;queue=[];setView(v);$('title').textContent=title;hubMenu($('panel'),{tiles:T.map(([id,title,sub])=>({id,title,sub})),onPick:i=>{ensureAudio();blip('ok');go(i)}});say(line,'neutral',false)}
const arcade=()=>hub('arcade','Arcade','Every machine here is your piano in disguise. Pick one and play it with real notes.',[...gameList().map(([id,g])=>[id,g.title||g.name||id,g.sub||g.blurb||g.desc||'']),['blitz','Note blitz','60 seconds of reading'],['ear','Ear test','Name that chord']]);
const more=()=>hub('more','More','The back room. Useful things live here.',[['daily','Daily mix','Old lessons, shuffled'],['free','Free play','See what you play'],['report','Report card','Your trouble keys'],['settings','Settings','Voice, hints, mic, Casio cable']]);
function streak(){let n=0;const d=new Date(),k=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');if(!S.days.includes(k(d)))d.setDate(d.getDate()-1);while(S.days.includes(k(d))){n++;d.setDate(d.getDate()-1)}return n}
function lessons(){setView('lessons');const r=nextStage(S);lessonsMenu($('panel'),{stages:STAGES.map(s=>({id:s.id,unit:s.unit,title:s.title,hands:s.hands,stars:(S.stars[s.id]||{}).n||0,rec:s.id===r})),onPick:id=>{ensureAudio();blip('ok');openStage(id)}});say(MODELINES.lessons,'neutral',false)}
function songs(){setView('songs');songsMenu($('panel'),{songs:SONGS.map(s=>({...s,stars:(S.stars[s.id]||{}).n||0})),onPick:id=>{ensureAudio();blip('ok');openStage(id)}});say('Warm-ups, cousins of the Satie, and where to go after. Same hands, different rooms.','neutral',false)}
let queue=[];
function daily(){queue=dailyMix(S,Date.now());if(!queue.length){home();say('The mix needs two lessons with a lantern each. Go and earn those first, then I shuffle them for you.','think');return}openStage(queue.shift(),true)}

/* ---------- a lesson ---------- */
function stageSteps(st,bars){
  if(st.tracks)return songSteps(st,st.hands,bars);
  if(!st.custom||bars)return build(bars||st.bars,st.hands,st.part);
  let t=0;return st.custom.map(([ns,d,fs,h],i)=>{const s={t,bar:1+Math.floor(t/3),ix:Math.floor(t/3),notes:ns.map((n,k)=>({t,m:toMidi(n),d,h:h||st.hands[0],f:fs?fs[k]:0,bar:1})).sort((a,b)=>a.m-b.m)};t+=d;return s})}
function load(st,o={}){const steps=o.steps||stageSteps(st,o.bars),ms=steps.flatMap(s=>s.notes.map(n=>n.m));
  cur={stage:st,steps,drill:o.drill||null,key:!st.custom,clean:0,mix:cur&&cur.stage===st?cur.mix:false};const so={keySig:st.tracks?st.keySig:!st.custom,beats:st.beats||3};hwy.beatsPerBar=so.beats;kb.range=[Math.min(...ms),Math.max(...ms)];keys.setRange(...kb.range);
  strip.setSteps(steps,so);board.setSteps(steps,so);hwy.setSteps(steps)}
function openStage(id,mix){const st=STAGES.find(s=>s.id===id)||(typeof SONGS!=='undefined'&&SONGS.find(s=>s.id===id));if(!st)return home();load(st);cur.mix=mix;setView('talk');bubble=!mix;say(mix?['Daily mix. '+st.title+'. Straight in, no warm-up.']:[...st.say,st.why,st.listen],'neutral');talkTools()}
function talkTools(){const st=cur.stage,bars=[...new Set(cur.steps.map(s=>s.bar))],have=(S.stars[st.id]||{}).n||0;
  tools([{id:'t-learn',text:'Play it, my pace',hot:have<1,on:()=>start('learn')},{id:'t-beat',text:'Play with the beat',hot:have>=1,on:()=>start('beat')},
    hasStyles()&&{id:'t-ways',text:'Ways to play',on:styles},
    {id:'t-listen',text:'Listen first',on:listen},
    {id:'t-tempo',label:'Speed',value:String(S.set.tempo),options:[50,60,75,90,100].map(p=>[String(p),p+'%']),on:v=>{S.set.tempo=+v;save()}},
    !st.custom&&bars.length>1&&{id:'t-bar',label:'Drill',value:'',options:[['','a bar...'],...bars.map(b=>[String(b),'bar '+b])],on:v=>v&&drill({bars:[+v],need:3,pct:60,title:'Bar '+v})}])}
/* ---------- ways to play: duet, trade, survival and the rest ---------- */
const hasStyles=()=>typeof styleChooser==='function'&&typeof styleRun==='function'&&typeof PlayRules==='function';
const io=()=>({direct:!!(midi&&midi.names.length)||!mic,phones:!!S.set.phones});let lastStyle=null;
function toTalk(t,m){show=null;const st=cur.stage;load(st);setView('talk');bubble=false;say(t,m);talkTools()}
function styles(){const st=cur.stage;stopDemo();setView('styles');$('title').textContent=st.title;styleChooser($('panel'),{stage:st,S,...io(),last:lastStyle,onPick:startStyle});say('Same notes, different rules. Pick how you want to be tested.','neutral',false)}
async function startStyle(o){lastStyle=o;await ensureAudio();if(!cur)return;const st=cur.stage,R=styleRun(st,stageSteps(st),o,io());if(!R.ok){say(R.reason,'think');return}
  load(st,{steps:R.steps});cur.style={o,R};await start(R.kind);if(run&&run.rules&&R.note)quip(R.note,'neutral')}
function ruleTick(t){const q=run.rules.tick(run.pos,t);run.o=q;
  if(snd)for(const g of q.ghost||[])snd.piano(g.m,ac.currentTime+Math.max(0,g.inMs)/1000,g.durMs/1000,g.vel);
  run.score=Math.round(q.score);run.signal=q.signal;if(q.message)quip(q.message,'happy');const v=q.value;
  if(q.action==='fail'){run.done=true;blip('wrong');toTalk([v.text,'Go again, or pick another way in.'],'think');return true}
  if(q.action==='rewind'){run.i=v.i;run.over=0;run.j=null;run.hits.clear();for(let k=v.i;k<cur.steps.length;k++){run.res[k]={tries:0,missed:false,dt:null};run.status[k]=undefined;if(hwy.done)hwy.done.delete(k)}run.t0=t-(v.t-2)*run.q;run.pos=v.t-2;run.lastTick=Math.floor(run.pos);if(ear)ear.dirty=true}
  if(q.action==='tempo'){if(v.done){run.done=true;finish();return true}run.pct=v.pct;run.q=60000/((cur.stage.bpm||BASE)*v.pct/100);run.i=0;run.over=0;run.from=0;run.j=null;run.hits.clear();run.res=cur.steps.map(()=>({tries:0,missed:false,dt:null}));run.status=[];run.misses=[];hwy.reset();run.t0=t+(cur.stage.beats||3)*run.q;run.pos=-(cur.stage.beats||3);run.lastTick=-99}
  return false}
async function listen(){const nv=navN;await ensureAudio();if(nv!==navN||!cur)return;if(demo){stopDemo();return}voice.stop();const st=cur.steps;
  const p=snd.play(st,{bpm:cur.stage.bpm||BASE,style:cur.stage.study?'garage':'plain',beats:cur.stage.beats||3,onEnd:()=>{if(demo&&demo.p===p){demo=null;kb.demo=[]}}});demo={p,steps:st}}
function drill(d){const st=cur.stage;load(st,{bars:d.bars,steps:d.steps,drill:d});start('learn')}

async function start(kind){const nv=navN;await ensureAudio();if(nv!==navN||!cur)return;voice.stop();stopDemo();if(snd)snd.stopAll();const keep=cur;
  if(!keep.drill&&!keep.style&&view!=='talk')load(keep.stage);
  setView('play');hwy.reset();hwy.setSteps(cur.steps);
  const Y=cur.style,pct=kind==='beat'?(show&&show.set.pct?show.set.pct:Y?Y.R.pct:cur.drill?cur.drill.pct:S.set.tempo):100,bpm=(cur.stage.bpm||BASE)*pct/100;
  run={kind,i:0,pos:kind==='beat'?-4:-1.5,t0:0,q:60000/bpm,pct,res:cur.steps.map(()=>({tries:0,missed:false,dt:null})),status:[],misses:[],score:0,combo:0,maxCombo:0,signal:.55,hits:new Set(),fol:null,j:null,ring:[],done:false,over:0,lastTick:-99};
  if(Y)run.rules=new PlayRules(Y.o.style,cur.steps,{S,pct,kind,bpm:cur.stage.bpm||BASE,beats:cur.stage.beats||3,ghost:Y.R.ghost,level:Y.o.level,...io()});
  const t=now()+150;run.fol=new Follower(cur.steps,t);if(ear)ear.reset();if(kind==='beat')run.t0=now()+4*run.q;
  say(cur.drill?(cur.clean?cur.clean+' clean. '+(cur.drill.need-cur.clean)+' to go.':cur.drill.title+'. '+cur.drill.need+' clean passes in a row and it is yours.'):kind==='learn'?'No clock. I wait for you. Get the right note before the fast note.':'Four beats in, then you. If you miss one, keep going.','neutral');playTools()}
/* pausing holds the clock; going on again counts four beats in from the note you were on */
function pause(){if(!run||run.done||run.hold||run.kind!=='beat')return;run.hold=now();if(snd)snd.stopAll();quip('Paused. Press Go on and I count you in again.','neutral');playTools()}
function unpause(){if(!run||!run.hold)return;const s=cur.steps[Math.min(run.i,cur.steps.length-1)];run.hold=0;run.t0=now()+4*run.q-s.t*run.q;run.from=s.t;run.lastTick=-99;run.j=null;run.hits.clear();if(ear)ear.dirty=true;playTools()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(run)run.at=now()});
/* learn mode never leaves you stuck: after 8 quiet seconds the key lights up with its name, after 16 it offers Skip */
function nudge(t){if(run.kind!=='learn'||run.i>=cur.steps.length)return;if(run.atI!==run.i){run.atI=run.i;run.at=t;run.help=0}
  if((snd&&snd.busy)){run.at=Math.max(run.at,t-4000);return}
  const w=cur.steps[run.i].notes.map(n=>nmo(n.m)).join(', ');
  if(!run.help&&t-run.at>8000){run.help=1;quip('It is '+w+'. The key is lit below.','think');talkUntil=t+4000}
  else if(run.help===1&&t-run.at>16000){run.help=2;quip('Still '+w+'. If I cannot hear it, press Skip this note.','think');talkUntil=t+4000;const b=$('t-skip');if(b)b.classList.add('hot')}}
function playTools(){tools([run.kind==='beat'&&{id:'t-pause',text:run.hold?'Go on':'Pause',hot:!!run.hold,on:()=>run.hold?unpause():pause()},{id:'t-stop',text:'Stop',on:()=>{const st=cur;run=null;show=null;if(cur.drill)load(cur.stage);setView('talk');say('Fair enough. Pick your next move.');talkTools()}},{id:'t-again',text:'Restart',on:()=>start(run.kind)},
  run.kind==='learn'&&{id:'t-skip',text:'Skip this note',on:skip},{id:'t-strip',text:S.set.notation?'Hide sheet music':'Show sheet music',on:()=>{S.set.notation=!S.set.notation;save();playTools();resize()}}]);game.dataset.strip=S.set.notation?'on':'off'}
function skip(){if(!run||run.kind!=='learn'||run.i>=cur.steps.length)return;const w=cur.steps[run.i];run.res[run.i].missed=true;run.res[run.i].tries++;run.misses.push({bar:w.bar,want:w.notes.map(n=>n.m),heard:[],kind:'missed'});run.status[run.i]='miss';if(run.rules)run.rules.onMiss(run.i);hwy.miss(run.i);run.combo=0;advance(now())}
function advance(at){run.i++;run.hits.clear();run.fol.i=run.i-1;run.fol.next(at)}
const mult=()=>run.o?run.o.mult:1+Math.min(3,Math.floor(run.combo/8));
function onHit(i,at,inferred){const s=cur.steps[i],r=run.res[i];let g='perfect';
  if(run.kind==='beat'){const due=run.t0+s.t*run.q;r.dt=at==null?null:Math.round(at-due);const a=Math.abs(r.dt||0);g=a<=110?'perfect':a<=220?'good':'ok';
    if(a>220)run.misses.push({bar:s.bar,want:s.notes.map(n=>n.m),heard:[],kind:r.dt>0?'late':'early'})}
  else g=r.tries?'ok':'perfect';
  run.status[i]='done';run.combo=run.kind==='learn'&&r.tries?0:run.combo+1;run.maxCombo=Math.max(run.maxCombo,run.combo);
  if(run.rules)run.rules.onHit(i,g,r.dt);else run.score+=({perfect:100,good:70,ok:40})[g]*mult();run.signal=clamp(run.signal+.05,0,1);hwy.hit(i,g);for(const n of s.notes)flash.good.set(n.m,now()+420);
  if(run.combo&&run.combo%8===0&&run.combo<=24)quip(['Signal climbing. Times '+mult()+'.','Clean run of '+run.combo+'. Same relaxed wrist.'][run.combo%16?0:1],'happy')}
function quip(t,m){$('quip').textContent=t;mood=m;talkUntil=now()+1600}
function onWrong(heard,want){const i=run.i,s=cur.steps[i];if(!s)return;const r=run.res[i];r.tries++;if(run.rules)run.rules.onWrong(i);run.combo=0;run.signal=clamp(run.signal-.09,0,1);
  const w=heard.reduce((a,b)=>Math.min(...want.map(m=>Math.abs(m-a)))<=Math.min(...want.map(m=>Math.abs(m-b)))?a:b);
  for(const m of heard){flash.bad.set(m,now()+650);hwy.wrong(m)}
  if(r.tries===1||run.kind==='learn')run.misses.push({bar:s.bar,want:want.slice(),heard:heard.slice(),kind:'wrong'});quip(wrongLine(w,want,r.tries),'wince')}

/* one place for every way a note can arrive: USB MIDI and the Mac keyboard give exact notes, the mic gives frames */
function noteOn(m,src){directUntil=now()+1500;held.set(m,src);if(src==='mac'){if(snd)snd.piano(m,ac.currentTime,1.6,.7)}
  if(mode&&mode.onNote)mode.onNote(m,true);
  if(wantReq){if(wantReq.w.includes(m)){wantReq.hits.add(m);flash.good.set(m,now()+350);if(wantReq.w.every(x=>wantReq.hits.has(x)))got({ok:true})}else{flash.bad.set(m,now()+500);wantReq.hits.clear();wantReq.cb({wrong:[m]})}}
  if(run&&!run.done&&!run.hold&&run.i<cur.steps.length){const s=cur.steps[run.i],w=s.notes.map(n=>n.m);
    if(run.kind==='beat'&&now()<run.t0+(s.t-.45)*run.q){return}
    if(w.includes(m)){run.hits.add(m);if(w.every(x=>run.hits.has(x))){onHit(run.i,now());advance(now())}}
    else{run.hits.clear();onWrong([m],w)}}}
const noteOff=m=>held.delete(m);
function got(r){const q=wantReq;if(r.ok)wantReq=null;q.cb(r)}
function micFrame(f){const t=f.t;
  if(mode&&mode.onFrame)mode.onFrame(f,t);if(t<directUntil)return;
  if(mode&&mode.onNote)for(const m of f.notes)if(f.struck.includes(m)&&f.start[m]!==micFrame[m]){micFrame[m]=f.start[m];mode.onNote(m,false)}
  if(wantReq){const q=wantReq,r=q.j.feed(f);if(r.ok){for(const m of q.w)flash.good.set(m,t+350);got({ok:true})}else if(r.wrong.length){for(const m of r.wrong)flash.bad.set(m,t+500);q.j=new Judge(q.w,t+20,[...r.wrong]);q.cb({wrong:r.wrong})}}
  if(!run||run.done||run.hold||run.i>=cur.steps.length)return;
  if(run.kind==='learn'){const r=run.fol.feed(f);if(!r)return;if(r.type==='hit'){onHit(r.i,r.at);run.i=run.fol.i;run.hits.clear()}else onWrong(r.heard,r.want);return}
  const s=cur.steps[run.i],due=run.t0+s.t*run.q;if(t<due-.4*run.q)return;
  if(!run.j||run.j.i!==run.i){run.j=new Judge(s.notes.map(n=>n.m),due-.4*run.q,run.ring);run.j.i=run.i}
  const r=run.j.feed(f);if(r.ok){learnLag(r.first-due);onHit(run.i,r.first-LAT);done1(s)}else if(r.wrong.length&&!run.j.told){run.j.told=true;onWrong(r.wrong,run.j.want);run.j.bad={}}}
const done1=s=>{run.ring=[...run.ring.slice(-9),...s.notes.map(n=>n.m)];run.i++;run.hits.clear()};
function tickRun(t){if(run.hold)return;nudge(t);
  if(run.kind==='learn'){const s=cur.steps[run.i],to=s?s.t:cur.steps.at(-1).t+1.5;run.pos+=(to-run.pos)*(reduce?1:.13);if(run.rules){if(ruleTick(t))return;if(run.rules.holdEnd(run.pos)){run.over=0;return}}if(run.i>=cur.steps.length&&!run.over)run.over=t+900}
  else{run.pos=(t-run.t0)/run.q;if(run.rules&&ruleTick(t))return;const b=Math.floor(run.pos+.02);if(b>run.lastTick&&b>=(run.from||0)-4){run.lastTick=b;if(S.set.tick&&snd)snd.tick(ac.currentTime,((b%(cur.stage.beats||3))+(cur.stage.beats||3))%(cur.stage.beats||3)===0);if(b<(run.from||0))quip(String((run.from||0)-b),'neutral')}
    const s=cur.steps[run.i];if(s){const nx=cur.steps[run.i+1],gap=nx?nx.t-s.t:2;if(run.pos>s.t+Math.min(.55,gap*.6)&&t>run.t0+(s.t+Math.min(.55,gap*.6))*run.q+(t<directUntil?0:190)){run.res[run.i].missed=true;run.status[run.i]='miss';run.misses.push({bar:s.bar,want:s.notes.map(n=>n.m),heard:[],kind:'missed'});if(run.rules)run.rules.onMiss(run.i);hwy.miss(run.i);run.combo=0;run.signal=clamp(run.signal-.07,0,1);done1(s)}}
    else if(run.rules&&run.rules.holdEnd(run.pos))run.over=0;else if(!run.over)run.over=t+1500}
  if(run.over&&t>run.over&&!run.done){run.done=true;finish()}}
function finish(){
  if(cur.drill){const bad=run.res.some(r=>r.tries||r.missed);cur.clean=bad?0:cur.clean+1;
    if(cur.clean<cur.drill.need){const c=cur.clean;blip(bad?'wrong':'star');start('learn').then(()=>{cur.clean=c});return}
    coin(6);bondXp('drill:'+cur.stage.id,6);save();{const st=cur.stage,d=cur.drill;aired(T=>T.onRun(S,{stage:st,mode:'learn',pct:100,steps:cur.steps,drill:d},null,Date.now()))}load(cur.stage);setView('talk');say(['Three clean in a row. That bar stops being the weak link once you put it back in the tune.','Now play the whole section again.'],'proud');talkTools();return}
  const r={stage:cur.stage,mode:run.kind,pct:run.pct,steps:cur.steps,res:run.res,misses:run.misses,score:run.score,maxCombo:run.maxCombo},g=grade(r);
  S.runs=(S.runs||0)+1;{const id=cur.stage.id,old=S.stars[id]?{...S.stars[id]}:null,y=cur.style;recordRun(S,r,g,Date.now());if(y&&y.o.level!=='full'){if(old)S.stars[id]=old;else delete S.stars[id]}
    bondXp(id,15+g.acc*10+8*Math.max(0,((S.stars[id]||{}).n||0)-(old&&old.n||0)))}coins();save();aired(T=>T.onRun(S,r,g,Date.now()));
  if(show){show.accs.push(g.acc);if(++show.i<show.set.items.length){showItem();return}const w=show;show=null;go('station');aired(T=>T.onShowDone(S,w.set,w.accs,Date.now()));const a=w.accs.reduce((x,y)=>x+y,0)/w.accs.length;blip('fanfare');say('That was the show. '+Math.round(a*100)+'% clean on air. '+(a>=.75?'The switchboard is lit up.':'I need 75% to call it a broadcast. Give it another go.'),a>=.75?'proud':'think',false);return}
  result(r,g)}
let lastRun=null;
function result(r,g){const Y=cur.style;lastRun={title:r.stage.title,mode:r.mode,tempoPercent:r.pct,accuracy:Math.round(g.acc*100),averageOffsetMs:g.avgOffsetMs,misses:r.misses.slice(0,40).map(m=>({bar:m.bar,want:m.want.map(nmo),heard:m.heard.map(nmo),kind:m.kind}))};
  setView('result');const L=coachReport({stage:r.stage,mode:r.mode,acc:g.acc,misses:r.misses,avgOffsetMs:g.avgOffsetMs,pct:r.pct,worstBar:g.worstBar}),plan=!r.stage.custom&&!r.stage.tracks&&g.worstBar!=null?drillPlan(r,g):null;
  const dr=b=>{load(r.stage);drill(b)};
  const o={g,run:r,lines:L,onAgain:()=>{if(Y)return startStyle(Y.o);load(r.stage);start(r.mode)},onDrill:plan?()=>dr(plan):null,onDrillBar:r.stage.custom||r.stage.tracks?null:b=>dr({bars:[b],need:3,pct:60,title:'Bar '+b}),onBeat:r.mode==='learn'?()=>{load(r.stage);start('beat')}:null,
    onNext:()=>r.stage.tracks?songs():queue.length?openStage(queue.shift(),true):cur.mix?home():openStage(nextStage(S)),onAsk:canAsk?ask1:null,askState:''};
  resultView($('panel'),o);blip(g.stars?'fanfare':'back');say(L,g.acc>.85?'proud':g.acc>.6?'neutral':'think');
  async function ask1(){say('Give me a second. Looking at what you played.','think',false);const a=await askTeacher(PERSONA,{run:lastRun,recent:recentHist(8)},'Look at this run. What is the actual cause of my mistakes, and what should I do in the next five minutes?',t=>{});if(view==='result')say(typeof a==='string'?split(a):askErr(a),'think')}}
const split=t=>{const o=[];let b='';for(const s of t.replace(/\s+/g,' ').match(/[^.!?]+[.!?]*\s*/g)||[t]){if((b+s).length>170&&b){o.push(b.trim());b=''}b+=s}if(b.trim())o.push(b.trim());return o};
const askErr=e=>e.error==='declined'?'You turned that off, so I will stick to my own notes.':e.error==='busy'?'Too many questions at once. Try me again in a minute.':'I cannot reach the phone line from here. My notes above still stand.';
let canAsk=false;
const recentHist=n=>S.hist.slice(-n).map(h=>({...h,acc:h.acc>1?h.acc/100:h.acc}));
function office(){setView('office');say(MODELINES.office);const p=$('panel');p.innerHTML='<div class="office"><div id="chat" class="chat" aria-live="polite"></div><div class="row" id="qs"></div><form class="row" id="askf"><input type="text" id="q" maxlength="400" placeholder="Ask about the piece, your hands, a chord..." aria-label="Your question"><button class="btn hot">Ask</button></form></div>';
  const chat=$('chat'),add=(w,t)=>{const d=document.createElement('p');d.className=w;d.textContent=t;chat.append(d);chat.scrollTop=1e9;return d};
  if(!canAsk)add('prof','The phone line is down in this window, so I can only teach from my notes. Lessons and results still work.');
  const send=async q=>{if(!q||!canAsk)return;add('you',q);const d=add('prof','...');talkUntil=now()+9e3;const a=await askTeacher(PERSONA,{recent:recentHist(12),lastRun,lanterns:S.stars,troubleKeys:Object.entries(S.trouble).sort((a,b)=>b[1]-a[1]).slice(0,5).map(e=>nmo(+e[0])),question:q},q,t=>{d.textContent=t;chat.scrollTop=1e9});d.textContent=typeof a==='string'?a:askErr(a);talkUntil=now()+1500;chat.scrollTop=1e9};
  for(const q of ['How should I practise today?','Why does a maj7 sound dreamy?','My left hand keeps missing the jump. Help.']){const b=document.createElement('button');b.className='btn';b.textContent=q;b.disabled=!canAsk;b.onclick=()=>send(q);$('qs').append(b)}
  $('askf').onsubmit=e=>{e.preventDefault();const q=$('q').value.trim();$('q').value='';send(q)}}

/* ---------- api for the side modes ---------- */
const api={get panel(){return $('panel')},keys(s){Object.assign(kb,s);if(s.range)keys.setRange(s.range[0],Math.min(95,s.range[1]))},showKeys,say:(t,m)=>say(t,m,false),get snd(){return snd},ensureAudio,
  want(w,cb){wantReq=w?{w,cb:q=>{if(q.ok&&view==='lab')aired(T=>T.onMode(S,'lab',1,Date.now()));cb(q)},hits:new Set(),j:new Judge(w,now()+60,lastFrame.notes.filter(m=>!w.includes(m)))}:null},heard:()=>heard(),get S(){return S},save:()=>{save();if(mode)sideRun()},coin,setVoice(on){S.set.voice=on;if(!on)voice.stop();save()},
  midiStatus:()=>midi&&midi.names.length?'Connected: '+midi.names.join(', '):midi?'No USB keyboard found yet':'USB is not available in this window',micStatus:()=>mic?'Listening':'Off',staff:drawStaff,go,reset(){resetSave(S);location.reload()}};
const heard=()=>[...new Set([...held.keys(),...(now()<directUntil||busy()?[]:lastFrame.notes)])];
const busy=()=>!!(snd&&snd.busy&&!S.set.phones)||voice.speaking||now()<muteUntil;

/* ---------- microphone and USB ---------- */
async function micOn(){await ensureAudio();if(mic){mic.stop();mic=null;ear=null;micLabel('Mic off');return}
  micLabel('Asking...');const r=await openMic(ac);if(r.error){micLabel('Mic off');say(r.message,'think',false);return r}
  mic=r;ear=new Ear(ac.sampleRate);noise=.004;micLabel('Listening');return r}
const micLabel=t=>{$('mic').querySelector('b').textContent=t;$('mic').setAttribute('aria-pressed',!!mic)};
$('mic').onclick=async()=>{const r=await micOn();if(mic)say('I can hear the room now. Play a note and watch it show up.','happy',false)};
const buf=new Float32Array(16384);
function listenTick(t){if(!ear||t-lastEar<31)return;lastEar=t;
  if((snd&&snd.busy&&!S.set.phones)||voice.speaking){muteUntil=t+350}
  if(t<muteUntil){lastFrame={...lastFrame,notes:[],struck:[]};ear.dirty=true;return}
  if(ear.dirty){ear.reset();ear.dirty=false;if(run&&run.kind==='learn'&&run.fol.i<cur.steps.length)run.fol.arm(t+100)}
  mic.read(buf);ear.gate=clamp(noise*1.6,.0006,.012);const f=ear.frame(buf,t);if(!f.notes.length)noise=clamp(Math.min(noise*1.004,noise*.95+f.rms*.05),.0003,.01);
  lastFrame=f;$('mic').querySelector('i').style.setProperty('--level',clamp(Math.log10(f.rms/.0008+1)*.42,0,1));micLabel(f.notes.length?f.notes.slice().sort((a,b)=>a-b).map(nmo).join(' '):'Listening');micFrame(f)}

/* ---------- Mac keyboard: menus, transport and a typed piano ---------- */
const TYPE='awsedftgyhujkolp;',down={};let oct=60;
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const f=/INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  if(e.key==='Escape'){e.preventDefault();if(mode&&mode.onEscape&&mode.onEscape(e)===true)return;if(view==='play')$('t-stop').click();else back();return}if(f)return;
  if(mode&&mode.onKey&&mode.onKey(e)){e.preventDefault();return}
  const onBtn=e.target.tagName==='BUTTON';
  if(e.key===' '&&!onBtn||e.key===' '&&view==='play'){e.preventDefault();if(e.repeat)return;if(view==='play')($('t-pause')||$('t-stop')).click();else if(view==='talk'){if(!nextLine())(document.querySelector('#tools .hot')||{click(){}}).click()}else nextLine();return}
  if(e.key==='Enter'&&!onBtn&&view==='talk'){if(!nextLine())(document.querySelector('#tools .hot')||{click(){}}).click();return}
  if(e.key.toLowerCase()==='b'&&view==='play'&&run&&run.rules){run.rules.fire();return}
  if(e.key==='ArrowRight'&&view==='play'){skip();return}
  if(game.dataset.keys!=='on')return;const k=e.key.toLowerCase();if(k==='z'||k==='x'){oct=clamp(oct+(k==='z'?-12:12),36,84);return}
  const i=TYPE.indexOf(k);if(i<0||e.repeat||down[k]!=null)return;down[k]=oct+i;ensureAudio().then(()=>noteOn(oct+i,'mac'))});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(down[k]!=null){noteOff(down[k]);delete down[k]}});
$('coins').onclick=()=>{ensureAudio();blip('ok');go('shop','fits')};
$('back').onclick=()=>{blip('back');if(view==='play')$('t-stop').click();else back()};
let movedAt=-9e9,lkx=0,lky=0,glance=[0,0],glanceAt=0;
/* where she looks on the menu: at the pointer, and round the room by herself once it has been still for a bit */
function menuLook(t){let g=[mx,my];if(t-movedAt>2600){if(t>glanceAt){glanceAt=t+900+Math.random()*2100;glance=[[.1,0],[.1,0],[.7,-.85],[.55,.8],[-.5,-.6],[.8,.1],[.2,.9],[-.35,.5],[.3,-.95]][Math.random()*9|0]}g=glance}lkx+=(g[0]-lkx)*.2;lky+=(g[1]-lky)*.2}
addEventListener('pointermove',e=>{movedAt=now();mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1});

/* ---------- drawing ---------- */
let SW=430,SR=1;const is3d=()=>typeof SCENE_RES==='undefined'?null:!!SCENE_RES&&!!S&&S.set.studio3d!==false;
function resize(){const r=$('stage').getBoundingClientRect();if(!r.width)return;SW=Math.round(clamp(240*r.width/r.height,200,760));if(typeof SCENE_QUALITY==='function'&&S&&resize.q!==(S.set.quality||'1080p')){resize.q=S.set.quality||'1080p';SCENE_QUALITY(resize.q)}SR=is3d()?SCENE_RES:1;$('scene').style.imageRendering=SR>1?'auto':'';for(const c of [low,$('scene')])if(c.width!==Math.round(SW*SR)||c.height!==Math.round(240*SR)){c.width=Math.round(SW*SR);c.height=Math.round(240*SR)}
  const B=BOARD(SW,240),k=Math.max(r.height/240,r.width/SW),b=$('board').style,ox=(r.width-SW*k)/2,oy=(r.height-240*k)/2;b.left=ox+B.x*k+'px';b.top=oy+B.y*k+'px';b.width=B.w*k+'px';b.height=B.h*k+'px';
  const p=$('panel').style;for(const [n,v] of [['x',ox+B.x*k],['y',oy+B.y*k],['w',B.w*k],['h',B.h*k]])$('stage').style.setProperty('--b'+n,v+'px');game.dataset.strip=S&&S.set.notation?'on':'off';
  for(const o of [keys,hwy,strip,board])o.resize()}
new ResizeObserver(resize).observe($('stage'));
const live=m=>{const t=now();for(const [k,v] of m)if(v<t)m.delete(k);return [...m.keys()]};
/* the whole 61-key board with a box round the part on screen, so hands know where to go */
function drawMini(targets){const c=$('mini').firstElementChild,w=c.clientWidth,h=c.clientHeight,d=devicePixelRatio||1;if(!w)return;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
  const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const kw=Math.floor(Math.min(14,(w-150)/36)*2)/2,W0=kw*36,x0=Math.round((w-W0)/2)+40,y=5,kh=h-10,blk=[1,3,6,8,10],wi=m=>Math.floor((m-36)/12)*7+[0,0,1,1,2,3,3,4,4,5,5,6][(m-36)%12],T=new Map(targets.filter(t=>t.show!==false).map(t=>[t.m,t.h]));
  x.font='700 14px "Pixelify Sans",monospace';x.fillStyle='#fff4e0';x.textAlign='right';x.textBaseline='middle';x.fillText('Your keyboard',x0-10,h/2);
  const col=m=>T.has(m)?(T.get(m)==='L'?'#3b82e0':'#e2482d'):null;
  for(let m=36;m<=96;m++)if(!blk.includes(m%12)){const i=wi(m);x.fillStyle=col(m)||'#fff4e0';x.fillRect(x0+i*kw,y,kw-1,kh)}
  for(let m=36;m<=96;m++)if(blk.includes(m%12)){const i=wi(m)+1;x.fillStyle=col(m)||'#120c26';x.fillRect(x0+i*kw-kw*.32,y,kw*.62,kh*.6)}
  const lo=Math.floor(kb.range[0]/12)*12,hi=Math.min(96,Math.max(lo+23,Math.ceil((kb.range[1]+1)/12)*12-1)),a=x0+wi(lo)*kw,b=x0+(wi(hi)+1)*kw;x.strokeStyle='#4fd96b';x.lineWidth=3;x.strokeRect(a-1.5,y-2.5,b-a+2,kh+5)}
let lastScene=0;const face=$('face').querySelector('canvas').getContext('2d'),lowc=low.getContext('2d',{willReadFrequently:typeof SCENE_RES==='undefined'}),scx=$('scene').getContext('2d');
function frame(t){requestAnimationFrame(frame);t=now();listenTick(t);if(run)tickRun(t);
  const talking=t<talkUntil||voice.speaking,play=view==='play'&&run,beatP=play?((run.pos%1)+1)%1:null;
  if(t-lastScene>32){lastScene=t;const h=new Date().getHours();
    const eyes=!reduce&&(view==='home'||view==='talk');if(eyes)menuLook(t);drawScene(lowc,SW,240,{still:reduce,view,keys:heard(),reduce,three:S.set.studio3d!==false,t,mood,talking,beat:play&&run.kind==='beat'?beatP:null,level:mic?clamp(lastFrame.rms*14,0,1):0,look:eyes?lkx:clamp(mx,-1,1),lookY:eyes?lky:0,wave:(view==='talk'||view==='hang')&&talking,night:h>=18||h<7,px:reduce?0:mx*.25,py:reduce?0:my*.25,decor:S.on||[],dust:0,...(view==='hang'||view==='room'?SCENE_EXTRA:{})});if(view==='hang'&&mode&&mode.tick)mode.tick(heard());
    if(view!=='play')scx.drawImage(low,0,0);if(!['home','talk','hang','room'].includes(view)){const F=typeof FACE==='function'?FACE(SW,240):{x:14,y:42,s:92};face.imageSmoothingEnabled=SR>1;face.drawImage(low,F.x*SR,F.y*SR,F.s*SR,F.s*SR,0,0,96,96)}}
  if(game.dataset.keys==='on'){let targets=kb.targets,dm=kb.demo;const ht=heard();
    if(play){const s=cur.steps[run.i],lit=(S.stars[cur.stage.id]||{}).n||0,h=S.set.hints,show=run.help>0||h==='always'||h!=='never'&&(lit<1||run.i<cur.steps.length&&(run.res[run.i].tries>0||run.help>0));targets=s&&run.pos>s.t-1.2?s.notes.map(n=>({m:n.m,h:n.h,f:n.f||null,show})):[]}
    if(play&&run.o&&!run.o.hints&&!run.help)targets=[];
    if(demo){const b=demo.p.beat();dm=[];for(const s of demo.steps)for(const n of s.notes)if(b>=s.t&&b<s.t+n.d*.95)dm.push(n.m)}
    drawMini(targets);keys.draw({t,targets,heard:ht,good:[...live(flash.good),...(play?[]:kb.good)],bad:[...live(flash.bad),...(play?[]:kb.bad)],demo:dm,labels:play||!kb.labels?S.set.labels:kb.labels});
    if(play){const s=cur.steps[Math.min(run.i,cur.steps.length-1)],ch=cur.stage.tracks?(cur.steps.names||[])[s.bar-1]||'':!cur.stage.custom&&BARS[s.bar]?BARS[s.bar][2]:'';
      hwy.draw({t,pos:run.pos,cur:run.i,waiting:run.kind==='learn'&&Math.abs(run.pos-s.t)<.2,combo:run.combo,mult:mult(),signal:run.signal,beat:beatP,chord:ch,bar:s.bar,reduce,hidden:run.o&&run.o.hidden?1:0,boosting:!!(run.o&&run.o.boosting)});
      if(S.set.notation)strip.draw({pos:run.pos,cur:run.i,status:run.status,heard:ht,theme:'paper'});
      $('score').textContent=run.score;$('combo').textContent=run.combo>1?run.combo+' in a row  x'+mult():'';$('signal').firstElementChild.style.setProperty('--level',run.signal);$('chord').textContent=ch;$('chord').hidden=!ch}
    else if(view==='talk')board.draw({pos:demo?Math.max(0,demo.p.beat()):0,cur:-1,status:[],heard:ht,theme:'board'})}}

/* ---------- start ---------- */
loadSave().then(s=>{S=s;if(S.set.lat>0)LAT=S.set.lat;if(hasStation())try{STATION.ensure(S);if(Array.isArray(STATION.games))for(let i=STATION.games.length;i--;)if(!gameOf(STATION.games[i])&&!MODES[STATION.games[i]])STATION.games.splice(i,1)}catch(x){console.error(x)}coins();onSave(m=>{S=m;if(hasStation())try{STATION.ensure(S)}catch(x){}coins();if(view==='home')home()});
  available().then(v=>canAsk=v);openMidi((m,v)=>noteOn(m,'midi'),noteOff).then(r=>midi=r);
  resize();requestAnimationFrame(frame);
  const first=()=>{setView('home');titleCard($('panel'),{onMic:async()=>{S.set.voice=$('voicebox').checked;save();const r=await micOn();if(mic){home();say('I can hear the room. Press Continue and we start at the ground floor.','happy')}},onKeys:async()=>{S.set.voice=$('voicebox').checked;save();await ensureAudio();home();say('No mic, then. Type on your Mac: A to ; is a small piano, Z and X change octave.','neutral')}});
    say(['Oh, hey. Marlowe. I run a radio station off this roof. I also teach piano. Usually not at the same time.'],'neutral',false)};
  if(micReturn){home();say('Back again. Press the mic button at the top once more and I can hear you.','happy',false)}else first();window.TBG={get S(){return S},get run(){return run},get cur(){return cur},get view(){return view},noteOn,noteOff,go,openStage,start,startStyle,home,
    /* after something outside this file has changed the save (the debug panel) */
    sync(){if(hasStation())try{STATION.ensure(S)}catch(x){console.error(x)}coins()},get show(){return show}}});
}
