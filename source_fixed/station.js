/* ---------- The station: Marlowe's pirate radio station, which grows with real practice ----------
   Load after results.js, before game.js. Every STATION call runs ensure() first and is safe on an empty or old save.
   STATION.ensure(S)                      adds or repairs S.station. Call once as soon as the save is loaded (credits old progress).
   STATION.onRun(S, run, grade, now)      -> events. Call AFTER recordRun. run = the object given to grade() {stage,mode,pct,steps,drill?}.
                                             For a finished three-times-clean drill pass {stage, drill} and grade null.
   STATION.onMode(S, id, score, now)      -> events. blitz: points. ear: percent right (0-100). lab: chords played by hand since the last
                                             call. echo, jump, defend, jam, builder: any score where higher is better.
   STATION.quests(S, now)                 -> [{id,text,goal,n,done,view,target,bar?}] three for this local day
   STATION.requests(S, now)               -> {id,who,job,text,view:'talk',target} or null
   STATION.episode(S)                     -> {n,title,scene:[lines],closing,done,set}
   STATION.show(S, now)                   -> set {episode,title,items:[ids],mode:'learn'|'beat',pct,ready,missing:[ids],encore}
   STATION.onShowDone(S, set, accs, now)  -> events. accs = [0..1] per item, in order, when the last item ends. Average 75% passes.
   STATION.perks(S)                       -> {listenerMult, jukeStyles, hints, shield, questSwap}  (hints and shield are per run)
   STATION.buy(S, gearId), swap(S, questId, now) -> {ok, line}
   STATION.merge(a, b)                    -> one station from two devices' copies, same answer in either order (for cloud.js)
   STATION.games                          minigame ids that exist; remove any not wired and no quest will send the player there
   event = {type:'listeners'|'badge'|'quest'|'episode'|'unlock', title, line, amount, coins?, pass?}. Coins are already in S.coins.
   stationView(panel, {S, onGo(view,id,{bar}), onShow(set), onChange()})    onChange: bought, swapped or read, so save and redraw coins
   stationToast(host, events, {reduce, blip})   host must be positioned. Never takes clicks or focus.
   Never keep a reference to S.station: cloud.js swaps it on a merge. Gear is also in S.owned as 'gear:<id><level>', so that cloud.js
   sees fewer coins as spending. */
const {STATION,stationView,stationToast}=(()=>{
const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),num=(v,d=0)=>Number.isFinite(v)?v:d;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const dayOf=t=>{const d=new Date(t),p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
const dayNo=s=>{const p=/^(\d+)-(\d+)-(\d+)$/.exec(s||'');return p?Date.UTC(+p[1],p[2]-1,+p[3])/864e5:NaN};
const stages=()=>typeof STAGES!=='undefined'?STAGES:[],songs=()=>typeof SONGS!=='undefined'&&SONGS?SONGS:[];
const find=id=>stages().find(s=>s.id===id)||songs().find(s=>s.id===id),titleOf=id=>(find(id)||{}).title||id;
const units=()=>[...new Set(stages().map(s=>s.unit))].map(u=>({name:u,ids:stages().filter(s=>s.unit===u).map(s=>s.id)}));
const lan=(S,id)=>num(((S.stars||{})[id]||{}).n),lit=(S,id)=>lan(S,id)>=1;

/* need = must have a lantern each; extra = the first of these already learned joins the set */
const EPISODES=[
['Test transmission',['u1-five','u1-gmaj7'],['u1-sharps','u1-ceg','u1-c'],'learn',100,
 ['I found the old transmitter behind the water tank. Still dry. I am not going to look into that.','The council wants the mast down by spring. They will grant one legal hour, at dawn, on one condition.','No records. Whatever goes out is played live. So we need a pianist, and you are the one holding a piano.','Tonight is only a test signal. A few notes, so I can hear whether the cable is lying to me.'],
 'We reached the car park. Three people and a fox. The fox stayed for all of it.'],
['Four locks',['u2-bass','u2-both'],['u2-chord','u1-gmaj7'],'beat',50,
 ['Somebody has changed one of the four locks on the roof door. Mr Thrale, flat 40, says he knows nothing.','He also says he can hear a low G through his ceiling. That is our bass. I take it as a signal report.','Bass on one, chord on two. If that rocks evenly, the needle stops jumping and I can set the level.'],
 'The needle held still for four bars. Mr Thrale banged on the pipe, on beat two. He has decent time.'],
['Something to hum',['u3-first','u3-second'],['s-ode','s-lune','u2-both'],'beat',50,
 ['Dez drives the last night bus. He had us on from the depot to the ring road, then lost us at the bridge.','He asked what the tune was. I had to tell him there was no tune yet, only the floor it stands on.','So tonight the right hand goes out. Let the long F# ring. Dead air is a fault; a held note is not.'],
 'Dez hummed it back down the phone, a third too low and very sincerely. It has left the building.'],
['Both channels',['u4-first','u4-second'],['u3-second','s-row','u2-both'],'beat',50,
 ['The left channel died on Tuesday. I opened the desk and found a biscuit. Not one of mine.','It is fixed. Now I want to hear both sides at once, which means both of your hands at once.','Keep the left under the right. If they fight for the same space, nobody on a bus radio hears either.'],
 'Both channels up, neither one shouting. Mrs Quill on nine has moved her armchair nearer the radio.'],
['Weather on the mast',['u5-lr','u5-l1'],['u4-first','u5-r2'],'beat',50,
 ['There is wind on the way and the mast is held up with washing line. I have been up twice. I did not enjoy it.','The music does the same here. F# drops to F, and D major goes cold in the space of one bar.','Pim at the bakery wants it on while the ovens warm. That is three in the morning, so play it quietly.','If the signal drops, carry on. I would rather find you in bar 26 than waiting for me in bar 24.'],
 'We lost the top metre of the mast and none of the bars. I can buy more mast.'],
['A letter from the council',['u6-lr','u5-lr'],['u4-second','s-waltz','u2-both'],'beat',60,
 ['The licence has come. One hour, one Sunday, from first light. My name is spelt wrong, but it is a licence.','There is an inspector, too. Ms Halloran. She will be on the roof with a clipboard and a sound meter.','She asked how the piece ends. Twice, I said, and this is the first. It lands on D major, quite sure of itself.'],
 'Ms Halloran wrote something down and underlined it. Then she asked for a chair. There is now a chair.'],
['The other ending',['u7-lr','u6-lr'],['u5-lr','s-gym3','u4-first'],'beat',60,
 ['The transmitter ran warm all evening. One valve left, and the shop that sold them is a nail bar now.','Mr Thrale turned up with a shoebox. Eleven valves, wrapped in newspaper. He used to mend radios. He never said.','Play the two endings side by side. F# becomes F, and the whole hour closes on a different thought.'],
 'His valve is glowing. He is pretending to check the wiring so he can stay for the last chord.'],
['Dress rehearsal',['u4-page','u5-lr','u7-lr'],[],'beat',75,
 ['Saturday. I have swept the roof, tied down the mast and written the running order. It has one item on it.','Tonight we do it in three pieces with nobody listening. Well, Pim is listening. Pim does not count.','Between the pieces, keep your hands on the keys. The joins are where live radio goes wrong.','Then sleep. I am serious. A tired hand misses the jump by exactly one key.'],
 'Three pieces, no holes between them. Kettle on at five. Bring a coat, that roof has opinions.'],
['The broadcast',['u8-whole'],[],'beat',60,
 ['First light in nine minutes. Mr Thrale has the valve, Pim has brought rolls, Ms Halloran has her chair.','Dez has parked the bus on the ring road with the doors open, so the back seats can hear.','Same G you have played a few hundred times. Same jump. The only new thing is that it is morning.','If a note goes, let it go. They are listening to the next one. Fader is up. Whenever you are ready.'],
 'Seventy-eight bars, live, from this roof. The needle sat still the whole way. I am going to stand here a minute.']
].map(([title,need,extra,mode,pct,scene,closing])=>({title,need,extra,mode,pct,scene,closing}));
const AFTER={title:'Night shift',scene:['The licence ran out at noon. Ms Halloran posted us another one. It has no end date.','So the station needs a programme. Old things, kept warm. Three pieces a night is plenty.'],closing:'That is tonight filled. The mast is up, the lift is broken, everything is as it should be.'};
const CALLERS={dez:['Dez','drives the last night bus'],quill:['Mrs Quill','flat 9, does not sleep'],pim:['Pim','bakes from three in the morning'],thrale:['Mr Thrale','flat 40, complains'],hall:['Ms Halloran','inspector, off duty']};
/* [caller, lesson or song, full floors needed first, request, thanks] */
const REQUESTS=[
['quill','u1-ceg',0,'My late radio used to say good evening with three notes, one on top of the other. Have you got those?','Mrs Quill says that is the one. Four half steps, then three. She counted.'],
['thrale','u1-c',0,'If you must make noise, make the same note in different places. I want to know which pipe it is.','Mr Thrale reports C in the kitchen pipe, the hall pipe and the bath. He seemed pleased, for him.'],
['dez','s-ode',1,'Something my passengers will know. It is just me and a man asleep on a cello case.','Dez says the cello man woke up, conducted four bars and missed his stop.'],
['thrale','u2-both',1,'That low note and then the chord. It is late every other bar. Do it again and do it properly.','Mr Thrale has withdrawn complaint number six. He is keeping the other five.'],
['quill','s-lune',1,'A French one, please, about the moon and a man with no candle. I shall turn my lamp off for it.','Mrs Quill turned her lamp back on afterwards. That is how she claps.'],
['pim','u3-first',2,'That tune with the very long note at the end. I can shape a whole loaf while it fades.','Pim got a loaf and a half out of that F#. Twelve beats, held properly.'],
['pim','s-waltz',2,'Got a waltz? I knead in three. In four the dough comes out square.','Pim says the left hand kept better time than the mixer does.'],
['dez','s-flowers',3,'Have you got anything with a proper bassline? I am at the depot and nobody else is here.','Dez had it on the depot speakers. Same two chords as the slow one, and he spotted it.'],
['quill','u4-first',3,'The tune and the rocking part together, please. I have only caught them one at a time.','Mrs Quill says the left hand sat nicely underneath. She used to sing alto. She would know.'],
['pim','u5-lr',4,'The bit where it goes cold. I open the back door for that one and let the steam out.','Pim stood at the back door until bar 31. The rolls caught slightly. Worth it, apparently.'],
['hall','s-gym3',5,'This is not an official call. Is there another one like it? I have a long drive home.','Ms Halloran says number three got her past the reservoir. This call was not logged.'],
['thrale','u6-lr',5,'The ending. The one that sounds sure of itself. I missed it, I was on the phone to you.','Mr Thrale says the last D could be longer. He said it kindly, which was alarming.'],
['dez','s-gnoss',6,'Something for the empty stretch by the canal. Slow, and a bit lost, but not sad about it.','Dez says the canal looked right for once. He took the bend at walking pace.'],
['hall','s-bach',6,'Do you take requests for Bach? Only the opening. I like a thing that is filed in order.','Eleven chords, one a bar, nothing out of place. Ms Halloran asked for the running order.'],
['quill','u7-lr',7,'The other ending, dear. The sad one. I prefer to know how things actually turn out.','Mrs Quill says F natural was the honest choice. Then she put the kettle on.'],
['pim','s-elise',7,'My oven timer plays the first nine notes of this and then stops. I need to hear the rest.','Pim finally knows what happens after the ninth note. The timer has been unplugged.']
].map(([who,target,from,text,thanks],i)=>({id:'r'+(i+1),who,target,from,text,thanks}));
const GEAR=[
{id:'aerial',name:'Taller aerial',icon:'mast',cost:[90,200,360],does:['New listeners arrive 15% faster.','New listeners arrive 30% faster.','New listeners arrive 50% faster.'],line:'Another metre of mast. I held the ladder, you held the coins.'},
{id:'cable',name:'Clean cable',icon:'plug',cost:[60],does:['Your combo survives the first wrong note of each run.'],line:'New cable, no crackle. One slip per run no longer breaks the chain.'},
{id:'lamp',name:'Practice lamp',icon:'lamp',cost:[80],does:['One hint in every run: it lights the next key when you ask.'],line:'A lamp for the music stand. Ask it once per run and it shows you the key.'},
{id:'kettle',name:'Second kettle',icon:'kettle',cost:[50],does:['Swap one of today\'s quests for a different one, once a day.'],line:'A second kettle. While it boils you may change your mind about one job a day.'},
{id:'mixer',name:'Better mixer',icon:'sliders',cost:[150],does:['Opens extra styles in the jukebox.'],line:'Twelve channels and one of them hums. The jukebox has more to say now.'}];
const BADGES=[
['lantern','First lantern','Get one lesson 80% right.','lantern','#ffcc3d','One floor of this building has a light on. That was you.'],
['clean','Nothing to edit','Play a whole lesson with every note right first time.','note','#4fd96b','Every note, first time of asking. I left the tape running for that.'],
['jump','Sixteen half steps','The jump with the beat, 95% right.','stairs','#3b82e0','G2 up to B3 without looking worried. The arm moved early, so the hand arrived calm.'],
['held','Twelve beats','The first phrase, 90% right, ending on the long F#4.','moon','#8fc0ff','You let that F# ring for four bars and did not fidget. Rarer than you think.'],
['hands','Two hands, one bar','Light Together, first phrase.','keys','#3b82e0','Left hand rocking, right hand singing, and neither waiting for the other.'],
['dark','D minor weather','Light Dark turn, both hands.','cloud','#8f7bd0','F# slid down to F and the room went cold. One half step did that.'],
['endings','Major, then minor','Light both endings with both hands.','fork','#8f7bd0','D major the first time, D minor the second. Same hands, one changed note.'],
['whole','Seventy-eight bars','Light the whole Gymnopédie.','lp','#ffcc3d','All seventy-eight. You now know a piece of music, start to finish.'],
['tempo','Seventy-two','A two-handed section at 100% speed, 85% right.','up','#e2482d','Full speed with both hands, and it still sounded slow. That is the trick of it.'],
['gears','Three gears','Clear one lesson at three different speeds.','bars','#e2482d','Three speeds, same notes. You know it properly when the clock stops mattering.'],
['pocket','Inside 25 milliseconds','Average within 25 ms of the beat over 12 notes or more.','clock','#4fd96b','Under 25 milliseconds out on average. Most drum machines have worse cables.'],
['link','The weak link','Get a bar right that was your worst last time.','chain','#4fd96b','That bar was the worst one last time. Today it went past without comment.'],
['mender','Five bars mended','Do that with five different bars.','spanner','#4fd96b','Five weak bars, five repairs. You practise the hole and not just the street.'],
['still','Still there','Come back to a lesson after a week and get 85%.','loop','#8fc0ff','A week off and your hands still had it. Sleep did some of that work.'],
['memory','Long memory','Return to five lessons after three days or more, 80% each.','drawer','#8fc0ff','Five old lessons, all still in the drawer where you left them.'],
['seven','Seven evenings','Practise on seven different days. Any seven.','cal','#ffcc3d','Seven evenings, in whatever order you liked. I do not mind gaps. Satie is full of them.'],
['thirty','Thirty evenings','Practise on thirty different days. Any thirty.','sun','#ffcc3d','Thirty evenings. The desk chair has moulded to somebody and it is not me.'],
['mix','A full programme','In one day: a piece, some reading, and chords or ears.','dial','#2ec4b6','Hands, eyes and ears in one sitting. That is a balanced schedule.'],
['reader','Reading faster','Beat your own Note blitz score three times.','eye','#2ec4b6','Three times faster than yourself. You are reading shapes now, not counting lines.'],
['ears','Good ears','Ear test: 80% or better.','ear','#2ec4b6','You named them with your eyes shut. At least, I choose to picture it that way.'],
['recipes','Four recipes','Play a major, minor, major 7 and minor 7 chord in the lab.','triad','#2ec4b6','Major, minor, and both sevenths. Four stacks of thirds, and most of a record collection.'],
['cousin','Same two chords','Light a groove study.','lp2','#d0559a','Gmaj7 to Dmaj7 again, wearing trainers this time.'],
['callers','Regulars','Answer five callers.','phone','#d0559a','Five callers, five answers. They ask for you now. I only work the phones.'],
['dawn','On air at dawn','Play the broadcast.','mast','#e2482d','One legal hour, played live. It is framed in the lift, where nobody can miss it.']
].map(([id,name,how,icon,color,line])=>({id,name,how,icon,color,line}));
const KINDS={blitz:'read',ear:'ear',lab:'chord'};
const GAMES={echo:'Play one round of Echo: hear a phrase, play it back.',jump:'One round of Jump: land the left hand without looking.',defend:'One round of Defend: read each note before it lands.',jam:'One jam over the two Satie chords.',builder:'One round of Builder: stack a chord from its half steps.'};

/* ---------- the save. log per lesson: a best accuracy, p fastest speed cleared, sp speeds cleared, c first clean run, d last day, w day it last won listeners ---------- */
const blank=()=>({listeners:3,episode:0,unlocked:[],badges:{},quests:{day:'',list:[]},gear:{},seen:[],log:{},weak:{},mended:[],kept:[],calls:{},modes:{},today:{day:'',kinds:[]},drills:{day:'',ids:[]},encores:0,encoreDay:'',swapDay:'',setDay:''});
const fullUnits=S=>units().filter(u=>u.ids.every(id=>lit(S,id))).length;
function ensure(S){
  if(!obj(S))S={};
  const old=obj(S.station),d=blank(),s=S.station=old?S.station:d;
  for(const k in d){const ok=Array.isArray(d[k])?Array.isArray(s[k]):obj(d[k])?obj(s[k]):typeof d[k]==='number'?Number.isFinite(s[k]):typeof s[k]==='string';if(!ok)s[k]=d[k]}
  if(!Array.isArray(s.quests.list))s.quests=d.quests;if(!Array.isArray(s.today.kinds))s.today=d.today;if(!Array.isArray(s.drills.ids))s.drills=d.drills;
  s.quests.list=s.quests.list.filter(q=>obj(q)&&q.id&&q.text);
  for(const k of ['log','weak','modes'])for(const id in s[k])if(!obj(s[k][id]))delete s[k][id];
  s.listeners=Math.max(3,Math.round(s.listeners));s.episode=Math.max(0,Math.min(EPISODES.length,Math.floor(s.episode)));
  for(const o of Array.isArray(S.owned)?S.owned:[]){const m=/^gear:([a-z]+)(\d)$/.exec(o);if(m&&GEAR.some(g=>g.id===m[1]))s.gear[m[1]]=Math.max(num(s.gear[m[1]]),+m[2])}
  if(!old&&obj(S.stars)){ // a save from before the station: what was already learned counts, quietly
    const hist=(Array.isArray(S.hist)?S.hist:[]).filter(obj);let n=0;
    for(const id in S.stars){const o=S.stars[id];if(!obj(o)||!find(id))continue;n+=num(o.n);const sp=[...new Set(hist.filter(h=>h.id===id&&h.mode==='beat'&&h.acc>=.8).map(h=>num(h.pct)))].sort((a,b)=>a-b);
      s.log[id]={a:num(o.acc),p:sp.length?sp[sp.length-1]:0,sp,c:num(o.acc)>=1?num(o.last,1)||1:0,d:o.last?dayOf(o.last):'',w:''}}
    s.listeners=3+n*6;units().forEach((u,i)=>{if(u.ids.every(id=>lit(S,id)))s.unlocked.push('floor:'+(i+1))});award(S,{},num(S.at)||Date.now())}
  return S;
}
function high(x,y){if(x==null)return y;if(y==null)return x;
  if(Array.isArray(x)&&Array.isArray(y))return [...new Set([...x,...y])].sort((p,q)=>p<q?-1:p>q?1:0);
  if(obj(x)&&obj(y)){const o={};for(const k of new Set([...Object.keys(x),...Object.keys(y)]))o[k]=high(x[k],y[k]);return o}
  if(typeof x!==typeof y)return JSON.stringify(x)>JSON.stringify(y)?x:y;return x>=y?x:y}
function merge(a,b){
  const fix=x=>ensure({station:obj(x)?JSON.parse(JSON.stringify(x)):blank()}).station;a=fix(a);b=fix(b);const m=high(a,b);
  for(const id in m.badges)m.badges[id]=Math.min(a.badges[id]||Infinity,b.badges[id]||Infinity);
  for(const id in m.weak){const x=a.weak[id],y=b.weak[id];if(x&&y)m.weak[id]=num(x.t)!==num(y.t)?num(x.t)>num(y.t)?x:y:JSON.stringify(x)>=JSON.stringify(y)?x:y}
  for(const k of ['today','drills'])if(a[k].day!==b[k].day)m[k]=a[k].day>b[k].day?a[k]:b[k];
  const x=a.quests,y=b.quests;
  if(x.day!==y.day)m.quests=x.day>y.day?x:y;
  else{const c=q=>q.list.filter(z=>z.done).length,ids=q=>q.list.map(z=>z.id+z.target).join(),[p,o]=(c(x)!==c(y)?c(x)>c(y):ids(x)<=ids(y))?[x,y]:[y,x];
    m.quests={day:p.day,list:p.list.map(q=>{const r=o.list.find(z=>z.id===q.id&&z.target===q.target);return r?{...q,n:Math.max(num(q.n),num(r.n)),done:!!(q.done||r.done)}:q})}}
  return m;
}

/* ---------- quests, callers, shows ---------- */
/* a clock that slips back a day (travel) keeps the list you already had; a wildly wrong date does not */
const sameDay=(saved,today)=>saved===today||dayNo(saved)-dayNo(today)===1,mod=(a,n)=>((a%n)+n)%n;
function candidates(S,now){
  const s=S.station,day=dayOf(now),out={},A=stages(),nx=typeof nextStageWhy==='function'?nextStageWhy(S):null,st=nx?nx.stage:A.find(x=>!lit(S,x.id))||A[0];
  if(st){const g=nx?nx.goal:1;out.next={view:'talk',target:st.id,goal:1,need:g,text:g>1?`${st.title}: go for lantern ${g}, playing with the beat.`:`Next step: light the first lantern on ${st.title}.`}}
  const wk=Object.entries(s.weak).filter(([id,w])=>!w.ok&&find(id)&&Number.isFinite(w.bar)).sort((a,b)=>num(b[1].m)-num(a[1].m)||num(b[1].t)-num(a[1].t))[0];
  if(wk)out.weak={view:'talk',target:wk[0],bar:wk[1].bar,goal:1,text:`Mend bar ${wk[1].bar} of ${titleOf(wk[0])}: drill it, or get it right in a full run.`};
  const age=id=>{const l=(s.log[id]||{}).d;return l?dayNo(day)-dayNo(l):0};
  const due=A.map(x=>x.id).filter(id=>lit(S,id)&&age(id)>=2&&id!==(st&&st.id)).sort((a,b)=>age(b)-age(a))[0];
  if(due)out.due={view:'talk',target:due,goal:1,text:`${titleOf(due)} has had ${age(due)} days off. See if it is still there, 80% right.`};
  out.read={view:'blitz',target:'blitz',goal:1,text:'Read for 60 seconds in Note blitz.'};
  out.chord={view:'lab',target:'lab',goal:2,text:'Build two chords in the lab and play them by hand.'};
  const g=STATION.games.filter(x=>GAMES[x]);if(g.length){const x=g[mod(dayNo(day),g.length)];out.game={view:x,target:x,goal:1,text:GAMES[x]}}
  for(const k in out)out[k]={id:k,...out[k],n:0,done:false};return out;
}
function quests(S,now=Date.now()){
  ensure(S);const s=S.station,day=dayOf(now);if(s.quests.list.length&&sameDay(s.quests.day,day))return s.quests.list;
  const c=candidates(S,now),k=mod(dayNo(day),3),pick=[],add=x=>{if(x&&pick.length<3&&!pick.includes(x))pick.push(x)};
  add(c.next);add(k===1&&c.due||c.weak||c.due);add([c.read,c.chord,c.game][k]);[c.due,c.read,c.chord,c.game].forEach(add);
  s.quests={day,list:pick};return pick;
}
function swap(S,id,now=Date.now()){
  const L=quests(S,now),s=S.station,i=L.findIndex(q=>q.id===id),day=dayOf(now);
  if(!s.gear.kettle)return {ok:false,line:'You need the second kettle for that.'};if(sameDay(s.swapDay,day))return {ok:false,line:'One swap a day. The kettle is still cooling.'};
  const c=candidates(S,now),n=['read','chord','game','due','weak','next'].map(k=>c[k]).find(q=>q&&!L.some(x=>x.id===q.id));
  if(i<0||L[i].done||!n)return {ok:false,line:'Nothing to swap there.'};L[i]=n;s.swapDay=day;return {ok:true,line:'Swapped. No hard feelings.'};
}
const open=S=>{const f=fullUnits(S);return REQUESTS.filter(r=>!S.station.calls[r.id]&&r.from<=f&&find(r.target))};
const current=(S,now)=>{const L=open(S).slice(0,3);return L.length?L[mod(dayNo(dayOf(now)),L.length)]:null};
function requests(S,now=Date.now()){ensure(S);const r=current(S,now);return r?{id:r.id,who:CALLERS[r.who][0],job:CALLERS[r.who][1],text:r.text,view:'talk',target:r.target}:null}
function show(S,now=Date.now()){
  ensure(S);const s=S.station,i=s.episode,e=EPISODES[i];
  if(!e){const items=(typeof dailyMix==='function'?dailyMix(S,now):[]).filter(id=>id!=='u8-whole');return {episode:i,title:AFTER.title,items,mode:'beat',pct:75,ready:items.length>1,missing:[],encore:true}}
  const need=e.need.filter(find),missing=need.filter(id=>!lit(S,id)),x=e.extra.find(id=>lit(S,id)&&!need.includes(id));
  /* the finale goes out at a speed you have already managed */
  return {episode:i,title:e.title,items:x?[x,...need]:need,mode:e.mode,pct:i===8?Math.max(50,Math.min(90,num((s.log['u8-whole']||{}).p)||e.pct)):e.pct,ready:!missing.length,missing,encore:false};
}
function episode(S,now){ensure(S);const i=S.station.episode,e=EPISODES[i]||AFTER;return {n:i+1,title:e.title,scene:e.scene.slice(),closing:e.closing,done:i>=EPISODES.length,set:show(S,now)}}

/* ---------- rewards ---------- */
const perks=S=>{ensure(S);const g=S.station.gear;return {listenerMult:[1,1.15,1.3,1.5][Math.min(3,num(g.aerial))],jukeStyles:!!g.mixer,hints:g.lamp?1:0,shield:g.cable?1:0,questSwap:!!g.kettle}};
const pay=(S,n)=>{S.coins=num(+S.coins)+n;return n};
function gain(S,ev,n,line){if(n<=0)return;n=Math.max(1,Math.round(n*perks(S).listenerMult));S.station.listeners+=n;ev.push({type:'listeners',title:`+${n} listener${n===1?'':'s'}`,line,amount:n})}
function award(S,f,now){
  const s=S.station,has=id=>lit(S,id),L=s.log,T=s.today.kinds,B=S.best||{},labs=Object.keys(obj(B.lab)?B.lab:{}),days=Array.isArray(S.days)?S.days.length:0,type=re=>labs.some(k=>re.test(k)),m=s.modes;
  const rule={lantern:stages().some(x=>has(x.id)),clean:Object.values(L).some(x=>x.c),jump:f.id==='u2-both'&&f.beat&&f.acc>=.95,held:num((L['u3-first']||{}).a)>=.9,hands:has('u4-first'),dark:has('u5-lr'),endings:has('u6-lr')&&has('u7-lr'),whole:has('u8-whole'),
    tempo:f.beat&&f.both&&f.pct>=100&&f.acc>=.85,gears:Object.values(L).some(x=>(x.sp||[]).length>=3),pocket:f.beat&&f.steps>=12&&f.acc>=.8&&Math.abs(f.off)<=25,link:s.mended.length>=1,mender:s.mended.length>=5,still:f.gap>=7&&f.acc>=.85,memory:s.kept.length>=5,
    seven:days>=7,thirty:days>=30,mix:(T.includes('lesson')||T.includes('song'))&&T.includes('read')&&(T.includes('ear')||T.includes('chord')),reader:num((m.blitz||{}).up)>=3,ears:num((m.ear||{}).best)>=80,
    recipes:type(/^[A-G]#?$/)&&type(/^[A-G]#?m$/)&&type(/^[A-G]#?maj7$/)&&type(/^[A-G]#?m7$/),cousin:songs().some(x=>x.study&&has(x.id)),callers:Object.keys(s.calls).length>=5,dawn:s.episode>=EPISODES.length};
  return BADGES.filter(b=>rule[b.id]&&!s.badges[b.id]&&(s.badges[b.id]=now));
}
function tick(S,ev,test,now){
  const L=quests(S,now);let any=false;
  for(const q of L){const k=q.done?0:test(q);if(!k)continue;q.n=Math.min(q.goal,num(q.n)+k);any=true;if(q.n>=q.goal){q.done=true;ev.push({type:'quest',title:'Quest done',line:q.text,amount:8,coins:pay(S,8)})}}
  if(any&&L.every(q=>q.done)&&!sameDay(S.station.setDay,dayOf(now))){S.station.setDay=dayOf(now);ev.push({type:'quest',title:'All three done',line:'That is the list finished. Anything more tonight is for pleasure, and sleep would also help.',amount:12,coins:pay(S,12)})}
}
function close(S,ev,f,now){
  const s=S.station;units().forEach((u,i)=>{const k='floor:'+(i+1);if(!s.unlocked.includes(k)&&u.ids.every(id=>lit(S,id))){s.unlocked.push(k);ev.push({type:'unlock',title:`Floor ${i+1} is lit`,line:`${u.name}: every lamp on. You can see it from the ring road.`,amount:i+1})}});
  const w=show(S,now),k='show:'+(w.episode+1);if(w.ready&&!w.encore&&!s.unlocked.includes(k)){s.unlocked.push(k);ev.push({type:'unlock',title:'A show is ready',line:`You know everything in "${w.title}". The studio is free when you are.`,amount:w.episode+1})}
  award(S,f,now).forEach(b=>ev.push({type:'badge',title:b.name,line:b.line,amount:1,id:b.id}));return ev;
}
function kind(s,k,now){const day=dayOf(now);if(!sameDay(s.today.day,day))s.today={day,kinds:[]};if(!s.today.kinds.includes(k))s.today.kinds.push(k)}
function onRun(S,run,grade,now=Date.now()){
  ensure(S);const s=S.station,ev=[],st=(run&&run.stage)||{},id=st.id,day=dayOf(now);if(id==null)return ev;
  quests(S,now);kind(s,songs().some(x=>x.id===id)?'song':'lesson',now);const dr=run.drill;
  if(dr){const bar=dr.bar!=null?dr.bar:(dr.bars||[])[0],key=id+':'+bar,w=s.weak[id];if(grade&&grade.acc<1)return ev;
    if(s.drills.day!==day)s.drills={day,ids:[]};
    if(!s.drills.ids.includes(key)){s.drills.ids.push(key);gain(S,ev,w&&!w.ok&&w.bar===bar?8:4,`Bar ${bar}, three times clean. Now put it back in the tune, where it has neighbours.`)}
    tick(S,ev,q=>+(q.id==='weak'&&q.target===id&&q.bar===bar),now);return close(S,ev,{},now)}
  if(!grade)return ev;
  const acc=num(grade.acc),beat=run.mode==='beat',v=num(+run.pct),pct=v>0&&v<=2?v*100:v,pass=acc>=.8,L=s.log[id]||(s.log[id]={a:0,p:0,sp:[],c:0,d:'',w:''}),was={...L},gap=L.d?Math.max(0,dayNo(day)-dayNo(L.d)):0;
  let n=0;const why=[],plus=(k,l)=>{n+=k;why.push([k,l])};
  if(L.w!==day&&acc>=.5){L.w=day;plus(Math.round(acc*8),'Word gets round the building. Somebody on four has turned the television off.')}
  if(acc>=1&&!L.c){L.c=now;plus(14,`${st.title}, no wrong notes at all. People ring in for that sort of thing.`)}
  if(was.a&&acc>=was.a+.03)plus(Math.min(12,Math.round((acc-was.a)*40)),`${Math.floor(was.a*100)}% was your best on this. Now it is ${Math.floor(acc*100+1e-6)}%. The difference is audible.`);
  if(beat&&pass){if(was.p&&pct>was.p)plus(10,`Up from ${was.p}% speed to ${pct}%, and it held together. That is how tempo should arrive.`);
    if(!Array.isArray(L.sp))L.sp=[];if(!L.sp.includes(pct)){L.sp.push(pct);L.sp.sort((a,b)=>a-b)}L.p=Math.max(num(L.p),pct)}
  if(gap>=1&&pass){plus(gap>=3?12:5,gap>=3?`${gap} days away and it came back. That is what learned means.`:'Back on a different day. That does more for you than another hour last night.');if(gap>=3&&!s.kept.includes(id))s.kept.push(id)}
  /* the weak bar is remembered from the last full run, and mended when it goes by clean in a full run */
  const by=grade.byBar||[],w=s.weak[id];let fixed=null;
  if(!st.custom&&!st.tracks){const o=w&&!w.ok&&by.find(b=>b.bar===w.bar);
    if(o&&!o.misses){fixed=w.bar;w.ok=1;w.t=now;const k=id+':'+fixed;if(!s.mended.includes(k)){s.mended.push(k);plus(12,`Bar ${fixed} was the hole last time. Tonight it went by with everything else.`)}}
    const b=by.find(x=>x.bar===grade.worstBar);if(b&&b.misses)s.weak[id]={bar:b.bar,m:b.misses,t:now,ok:0}}
  L.a=Math.max(num(L.a),acc);if(day>L.d)L.d=day;
  gain(S,ev,n,why.length?why.reduce((a,b)=>b[0]>a[0]?b:a)[1]:'');
  tick(S,ev,q=>q.target!==id?0:q.id==='weak'?+(fixed===q.bar):q.id==='due'?+pass:q.id==='next'?+(num(grade.stars)>=num(q.need,1)):0,now);
  if(pass){const c=current(S,now),r=c&&c.target===id?c:open(S).find(x=>x.target===id);if(r){s.calls[r.id]=now;s.listeners+=5;ev.push({type:'quest',title:'Request played: '+CALLERS[r.who][0],line:r.thanks,amount:10,coins:pay(S,10)})}}
  return close(S,ev,{id,acc,beat,pct,gap,both:st.hands==='LR',steps:(run.steps||[]).length,off:num(grade.avgOffsetMs,999)},now);
}
function onMode(S,id,score,now=Date.now()){
  ensure(S);const s=S.station,ev=[],day=dayOf(now);score=num(+(obj(score)?score.score:score));quests(S,now);if(!(score>0))return ev;
  const m=s.modes[id]||(s.modes[id]={best:0,up:0,d:''}),old=num(m.best);kind(s,KINDS[id]||'game',now);let n=0,line='';
  if(m.d!==day){n=5;line={blitz:'Sixty seconds of reading. Dull on the radio, very useful at a piano.',ear:'Listening counts as practice. It is most of my job.',lab:'Somebody downstairs asked what that chord was. I told them to count the half steps.'}[id]||'The building likes a game. I heard someone shout an answer through the wall.'}
  if(id!=='lab'&&old&&score>old){n+=8;m.up=num(m.up)+1;line=`${Math.round(old)} was your best here. ${Math.round(score)} is the one to beat now.`}
  m.d=day;m.best=id==='lab'?old+score:Math.max(old,score);gain(S,ev,n,line);tick(S,ev,q=>q.target===id?(q.id==='chord'?score:1):0,now);return close(S,ev,{},now);
}
function onShowDone(S,set,accs,now=Date.now()){
  ensure(S);const s=S.station,ev=[],a=(accs||[]).map(x=>num(obj(x)?x.acc:x)),mean=a.length?a.reduce((x,y)=>x+y,0)/a.length:0;if(!set)return ev;const all=a.length>=set.items.length;
  if(!all||mean<.75){ev.push({type:'episode',pass:false,amount:0,title:'Off air for now',line:!all?'We stopped before the end of the set. Nothing is lost. The slot stays open.':`${Math.floor(mean*100)}% landed; I want 75 before I call it a show. Mend the worst bar and we go again.`});return ev}
  if(set.encore){if(!sameDay(s.encoreDay,dayOf(now))){s.encoreDay=dayOf(now);s.encores++;gain(S,ev,15,AFTER.closing)}}
  else if(set.episode===s.episode&&EPISODES[s.episode]){const e=EPISODES[s.episode++],end=s.episode===EPISODES.length;ev.push({type:'episode',pass:true,title:`Show ${s.episode}: ${e.title}`,line:e.closing,amount:s.episode,coins:pay(S,end?100:30)});
    gain(S,ev,end?150:20+s.episode*5,end?'I have run out of lines on the phone. They are ringing the lift instead.':'The phone started before the last note had finished. A good sign, and bad manners.')}
  return close(S,ev,{},now);
}
function buy(S,id){
  ensure(S);const g=GEAR.find(x=>x.id===id),s=S.station;if(!g)return {ok:false,line:'We do not stock that.'};const lv=num(s.gear[id]),cost=g.cost[lv];
  if(cost===undefined)return {ok:false,line:'You already have the best one of those.'};if(num(+S.coins)<cost)return {ok:false,line:`${cost-num(+S.coins)} coins short. A clean run or two will cover it.`};
  S.coins-=cost;s.gear[id]=lv+1;if(!Array.isArray(S.owned))S.owned=[];S.owned.push('gear:'+id+(lv+1));return {ok:true,line:g.line};
}
const strength=S=>Math.min(8,1+Math.round(fullUnits(S)/2)+num(S.station.gear.aerial)); // only ever goes up
const STATION={ensure,onRun,onMode,onShowDone,quests,requests,episode,show,perks,buy,swap,merge,strength,games:Object.keys(GAMES),EPISODES,BADGES,GEAR,REQUESTS};

/* ---------- pixels ---------- */
const BIT={lantern:'183c7e66667e3c18',note:'0c0e0b0908387830',stairs:'03030f0f3f3fffff',moon:'1c38707070793e1c',keys:'dbdbdbdb999999ff',cloud:'183cfeff00492400',fork:'c3c366663c181818',lp:'3c7ee7dbdbe77e3c',lp2:'3c4299a5a599423c',up:'183c7eff3c3c3c3c',bars:'0303031b1bdbdbdb',clock:'3c4291919d81423c',chain:'00e0a0be7d050700',spanner:'060c0d1f3e70e040',loop:'3d43878f8081423c',drawer:'ff81bd81ff81bdff',cal:'24ff81ad81b581ff',sun:'995a3cffff3c5a99',dial:'3c42899181a5423c',eye:'003c429999423c00',ear:'3c4299a51d022418',triad:'60f0630f0660f060',phone:'60f0f060713f1e0c',mast:'9254381038284444',plug:'24247e7e7e3c1818',lamp:'1c3e7f7f0808083e',kettle:'18247e7fff7e7e3c',sliders:'4949e94f495c4949'};
const icon=(n,c)=>{const h=BIT[n]||BIT.note;let d='';for(let y=0;y<8;y++){const b=parseInt(h.substr(y*2,2),16);for(let x=0;x<8;x++)if(b>>(7-x)&1)d+=`M${x+1} ${y+1}h1v1h-1z`}return `<svg class="st-ic" viewBox="0 0 10 11" shape-rendering="crispEdges" aria-hidden="true"><path fill="#120c26" d="${d}" transform="translate(0 1)"/><path fill="${c}" d="${d}"/></svg>`};
const PX="'Pixelify Sans',ui-monospace,Menlo,monospace";
const CSS=`.panel:has(>.st-root){padding:0;overflow:hidden;background:#1c1636}
.st-root{box-sizing:border-box;width:100%;height:100%;container-type:size;background:#1c1636;color:#fff4e0;font:500 15px/1.32 'Nunito Sans','Helvetica Neue',Arial,sans-serif;text-align:left;--i:polygon(7px 0,calc(100% - 7px) 0,100% 7px,100% calc(100% - 7px),calc(100% - 7px) 100%,7px 100%,0 calc(100% - 7px),0 7px)}
.st-root *,.st-toasts *{box-sizing:border-box}.st-root p{margin:0}
.st-in{height:100%;display:grid;grid-template-columns:minmax(0,37fr) minmax(0,63fr)}
.st-tower{position:relative;overflow:hidden;background:#120c26}.st-tower canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
.st-root button{font:700 16px/1.1 ${PX};color:#fff4e0;cursor:pointer;border:0;margin:0;border-radius:0}
.st-root .st-floor{position:absolute;display:flex;align-items:flex-end;justify-content:space-between;gap:6px;background:none;padding:0 6px 1px;font-size:14px;line-height:19px;white-space:nowrap}
.st-floor span:first-child{overflow:hidden;text-overflow:ellipsis}.st-floor span:last-child{color:#ffcc3d}.st-root .st-floor.st-off,.st-floor.st-off span:last-child{color:#b9a8ee}.st-root .st-floor:hover{background:rgba(255,204,61,.14)}
.st-root button:focus{outline:0}.st-root button:focus-visible{outline:3px solid #fff;outline-offset:-3px}
.st-side{display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0;padding:10px 12px}
.st-stats{display:flex;align-items:center;gap:14px;flex:none}.st-stat{display:flex;align-items:baseline;gap:7px;font-size:14px;color:#cfc3ee;white-space:nowrap}.st-stat b{font:700 26px/1 ${PX};color:#ffcc3d}
.st-sig{display:flex;align-items:flex-end;gap:2px;height:24px}.st-sig i{width:6px;background:#3b2f70}.st-sig i.st-y{background:#4fd96b}.st-coin{margin-left:auto}
.st-tabs{display:flex;gap:5px;flex:none;border-bottom:3px solid #3b2f70}.st-root .st-tabs button{background:#2d2458;padding:8px 13px 7px}.st-root .st-tabs button[aria-selected=true]{background:#ffcc3d;color:#120c26}
.st-body{flex:1;min-height:0;overflow:auto;scrollbar-color:#6a58a8 transparent}
.st-night,.st-col{display:flex;flex-direction:column;gap:8px;min-width:0}
.st-card{position:relative;isolation:isolate;padding:9px 13px 10px;clip-path:var(--i);background:var(--rim,#6a58a8);min-width:0}.st-card::before{content:"";position:absolute;z-index:-1;inset:3px;background:#2d2458;clip-path:var(--i);box-shadow:inset 0 3px 0 #3b2f70}
.st-card h2,.st-card h3{font:700 21px/1.15 ${PX};margin:0;color:#fff4e0}.st-card h3{font-size:17px}.st-k{font-size:14px;color:#cfc3ee}
.st-say{background:#fff4e0;color:#120c26;padding:8px 11px;margin:6px 0;display:flex;gap:10px;align-items:center;min-height:76px;clip-path:var(--i);font-weight:600}.st-say p{flex:1}
.st-root .st-btn{background:#3b2f70;padding:8px 13px 10px;min-height:36px;clip-path:var(--i);box-shadow:inset 0 3px 0 #6a58a8,inset 0 -4px 0 #2a2052;white-space:nowrap;flex:none}.st-root .st-btn:hover{filter:brightness(1.12)}
.st-root .st-btn.st-hot{background:#e2482d;box-shadow:inset 0 3px 0 #ff8a6b,inset 0 -4px 0 #a32d17}.st-root .st-btn.st-gold{background:#ffcc3d;color:#120c26;box-shadow:inset 0 3px 0 #ffe99a,inset 0 -4px 0 #c98a1a}.st-root .st-btn.st-gold:focus-visible,.st-root .st-tabs [aria-selected=true]:focus-visible{outline-color:#120c26}
.st-row{display:flex;gap:10px;align-items:center}.st-row>div{flex:1;min-width:0}
.st-set{display:flex;flex-wrap:wrap;gap:2px 14px;list-style:none;margin:0;padding:0 0 0 2px;font-size:14px}.st-set li::before{content:"";display:inline-block;width:9px;height:9px;margin-right:6px;background:#3b2f70;box-shadow:0 0 0 2px #120c26}.st-set li.st-y::before{background:#ffcc3d}
.st-q{display:flex;gap:9px;align-items:center;padding-top:6px;margin-top:6px;border-top:2px solid #3b2f70}.st-q>p{flex:1;min-width:0;font-size:14px;line-height:1.28}.st-done>p{color:#a7e9b4}.st-box{width:18px;height:18px;flex:none;background:#120c26;border:3px solid #6a58a8}.st-done .st-box{background:#4fd96b;border-color:#120c26}
.st-ic{width:38px;height:42px;flex:none;display:block}.st-gear{display:grid;gap:7px}.st-gear .st-card{display:flex;gap:12px;align-items:center}.st-gear .st-card>div{flex:1;min-width:0}.st-gear p{font-size:14px}
.st-lv{display:inline-flex;gap:3px;margin-left:8px}.st-lv i{width:9px;height:9px;background:#120c26}.st-lv i.st-y{background:#4fd96b}
.st-shelf{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-top:8px}.st-root .st-badge{height:62px;background:#241c49;display:grid;place-items:center;padding:4px;clip-path:var(--i)}.st-root .st-badge.st-y{background:#3b2f70}.st-badge:not(.st-y) path:last-child{fill:#5a4a96}.st-root .st-badge[aria-pressed=true]{box-shadow:inset 0 0 0 3px #ffcc3d}
.st-info{min-height:96px}.st-note{color:#ffcc3d;font-weight:700;font-size:14px;min-height:20px}
@container (min-width:900px){.st-in{grid-template-columns:minmax(0,34fr) minmax(0,66fr)}.st-side{padding:14px 18px;gap:12px}.st-night{display:grid;grid-template-columns:1.05fr 1fr;gap:12px;align-items:start}.st-col{gap:12px}.st-stat b{font-size:34px}.st-gear{grid-template-columns:1fr 1fr;gap:12px}.st-shelf{grid-template-columns:repeat(8,1fr);gap:9px}.st-root .st-badge{height:88px}.st-badge .st-ic{width:56px;height:62px}.st-say{min-height:104px;font-size:16px}.st-card{padding:14px 17px 16px}.st-card h2{font-size:25px}.st-root .st-floor{font-size:16px}}
@container (max-width:560px){.st-in{grid-template-columns:1fr}.st-tower{display:none}}
.st-toasts{position:absolute;z-index:60;right:10px;top:10px;width:min(330px,calc(100% - 20px));display:flex;flex-direction:column;gap:7px;pointer-events:none;font:500 14.5px/1.3 'Nunito Sans','Helvetica Neue',Arial,sans-serif}
.st-toast{display:flex;gap:10px;align-items:center;text-align:left;color:#fff4e0;background:#2d2458;border:3px solid #120c26;box-shadow:inset 5px 0 0 var(--c);padding:8px 12px 9px 15px}.st-toast b{display:block;font:700 17px/1.15 ${PX};color:var(--c)}.st-toast p{margin:2px 0 0}.st-toast .st-ic{width:30px;height:33px}.st-toast em{font:700 16px/1 ${PX};color:#ffcc3d;margin-left:auto;white-space:nowrap}
@media (prefers-reduced-motion:no-preference){.st-toast:not(.st-calm){animation:st-in .28s steps(5) both}@keyframes st-in{from{transform:translateX(110%)}}}`;
const css=()=>{if(!document.getElementById('st-css')){const s=document.createElement('style');s.id='st-css';s.textContent=CSS;document.head.append(s)}};
const K='#120c26';
/* furniture: [x from the left (negative: from the right), top above the floor, w, h, colour] */
const ROOMS=[[[8,11,18,11,'#7a3f2a'],[9,7,16,2,'#fff4e0'],[-20,15,11,15,'#3b82e0'],[-12,8,1,2,'#ffcc3d']],[[10,13,2,9,'#c9783a'],[10,7,10,2,'#c9783a'],[18,6,2,4,'#c9783a'],[8,2,15,1,'#c9783a'],[-20,9,12,9,'#7a3f2a'],[-18,7,8,2,'#2ec4b6']],[[10,8,12,8,'#7a3f2a'],[18,14,6,6,'#ffcc3d'],[-24,12,14,12,'#7a3f2a'],[-22,11,2,4,'#e2482d'],[-19,11,2,4,'#4fd96b'],[-22,5,10,4,'#d0559a']],[[8,11,28,3,K],[8,8,28,2,'#4d3f8c'],[10,6,2,6,K],[32,6,2,6,K],[34,8,5,1,'#fff4e0'],[-14,9,7,9,'#2a9145']],[[8,16,14,10,'#8fc0ff'],[14,16,2,10,K],[17,15,3,3,'#fff4e0'],[-22,7,16,5,'#3b82e0'],[-22,11,3,9,'#3b82e0']],[[8,9,26,2,'#fff4e0'],[8,7,26,7,'#2a9d92'],[12,13,6,4,'#e2482d'],[-18,8,12,1,'#c9783a'],[-16,7,1,7,'#c9783a'],[-9,7,1,7,'#c9783a']],[[8,9,2,9,'#7a3f2a'],[8,6,26,4,'#d0559a'],[10,8,6,2,'#fff4e0'],[-16,8,9,8,'#7a3f2a'],[-15,12,7,4,K],[-14,11,5,2,'#4fd96b']],[[8,8,28,8,'#4d3f8c'],[10,11,24,3,'#3b2f70'],[12,10,1,1,'#4fd96b'],[15,10,1,1,'#ffcc3d'],[18,10,1,1,'#e2482d'],[-14,14,1,14,'#cfc3ee'],[-17,16,5,5,'#cfc3ee']]];
function drawTower(c,o,t){
  const g=c.getContext('2d'),{W,H,x0,x1,top,fh,sl}=o,R=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  const sky=['#17103a','#241552','#3d1c66','#6b2673','#a8346c','#d9524f','#f5813f'],band=H*.9/7;for(let y=0;y<H;y+=2){const k=Math.min(6,y/band),i=Math.floor(k);R(0,y,W,2,sky[i]);if(k-i>.5&&i<6)for(let x=(y/2)%2*2;x<W;x+=4)R(x,y,2,2,sky[i+1])}
  let r=7;const rnd=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<34;i++)R(rnd()*W,rnd()*H*.4,1,1,'#cfc3ee');
  for(let x=-4;x<W;){const w=9+rnd()*9,h=H*(.2+rnd()*.32);R(x,H-h,w,h,'#2b1450');for(let y=H-h+4;y<H;y+=6)if(rnd()<.5)R(x+3,y,1,2,'#ff9a4a');x+=w}
  const mx=Math.round(W/2),mh=Math.min(top-9,15+o.aerial*6),my=top-mh,on=Math.ceil(o.power/2),pulse=o.reduce?9:Math.floor(t/350)%(on+2);
  for(let k=1;k<=on;k++)for(let a=-.75;a<=.75;a+=.9/(6+k*5))for(const s of [-1,1])R(mx+s*Math.cos(a)*(6+k*5),my+Math.sin(a)*(6+k*5),1,1,pulse>=k?'#4fd96b':'#2a6b4a');
  R(mx-1,my,2,mh,K);for(let y=0;y<mh-4;y+=5){const w=2+Math.floor(y/6);R(mx-w,my+4+y,w*2,1,K);R(mx+(y%2?-w:w-1),my+4+y,1,4,K)}R(mx-1,my-2,2,2,o.reduce||Math.floor(t/600)%2?'#ff5a3c':'#7a2418');
  R(x0+5,top-16,15,13,K);R(x0+6,top-15,13,11,'#3b2f70');R(x0+6,top-15,13,2,'#8f7bd0');R(x1-23,top-14,18,11,K);R(x1-22,top-13,16,9,'#5a3050');R(x1-18,top-11,4,7,o.episode?'#ffcc3d':'#2d2458');R(x0-3,top-4,x1-x0+6,H-top+4,K);R(x0-2,top-3,x1-x0+4,2,'#6a58a8');
  o.floors.forEach((f,i)=>{const y=top+(o.floors.length-1-i)*fh+1,h=fh-sl-1,yb=y+h,w=x1-x0,any=f.lit>0,full=f.lit===f.n,cold=i===4;
    R(x0,y,w,h,any?full?(cold?'#4a4a9a':'#8a4a5a'):'#4d3468':'#1c1636');for(let x=x0+3;x<x1;x+=7)R(x,y,1,h,any?full?(cold?'#42428c':'#7f4354'):'#462f60':'#211a40');R(x0,yb-1,w,1,any?'#5a2f3a':K);
    f.lamps.forEach((l,k)=>{const lx=x0+w*(k+.5)/f.n;if(l)for(let q=0;q<h-4;q++){const a=Math.min(w/f.n/2,3+q*.8);R(lx-a,y+4+q,a*2,1,'rgba(255,204,90,.22)')}});
    for(const [a,b,c,d,col] of ROOMS[i]||[])if(b<h-3)R(a<0?x1+a:x0+a,yb-1-b,c,d,any?col:'#2b2250');
    f.lamps.forEach((l,k)=>{const lx=Math.round(x0+w*(k+.5)/f.n);R(lx,y,1,2,K);R(lx-2,y+2,5,2,l?'#ffcc3d':'#3b2f70');if(l)R(lx-1,y+4,3,1,'#fff4e0')});
    R(x0,yb,w,sl,any?'#2d2458':'#1c1636')});
}
const views=new WeakMap();
function stationView(panel,o={}){
  css();const S=o.S;ensure(S);const old=views.get(panel);if(old)old();const root=document.createElement('div');root.className='st-root';panel.replaceChildren(root);
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;let tab='tonight',line=0,note='',sel=null,raf=0,last=0,model=null;
  const call=(f,...a)=>typeof f==='function'&&f(...a),saved=()=>o.onChange?o.onChange():typeof saveSoon==='function'&&saveSoon(S),$=q=>root.querySelector(q);
  root.innerHTML=`<div class="st-in"><div class="st-tower"><canvas aria-hidden="true"></canvas><div class="st-floors"></div></div><div class="st-side"><div class="st-stats"></div><div class="st-tabs" role="tablist" aria-label="Station">${[['tonight','Tonight'],['gear','Gear'],['badges','Badges']].map(([k,n])=>`<button type="button" role="tab" data-k="tab:${k}">${n}</button>`).join('')}</div><div class="st-body" role="tabpanel"></div></div></div>`;
  const btn=(k,t,l,c='',x='')=>`<button type="button" class="st-btn ${c}" data-k="${esc(k)}" aria-label="${esc(l||t)}" ${x}>${t}</button>`;
  const T={tonight(){const e=episode(S),w=e.set,r=requests(S),miss=w.missing[0],can=perks(S).questSwap&&!sameDay(S.station.swapDay,dayOf(Date.now()));line=Math.min(line,e.scene.length-1);const end=line===e.scene.length-1;
    return `<div class="st-night"><div class="st-col"><section class="st-card" style="--rim:#e2482d"><p class="st-k">${e.done?'After the broadcast':`Episode ${e.n} of 9`}</p><h2>${esc(e.title)}</h2><div class="st-say"><p aria-live="polite">${esc(e.scene[line])}</p>${btn('line',end?'Again':'Next','','st-gold')}</div>
<div class="st-row"><div><p class="st-k">The set${w.mode==='beat'?`, ${w.pct}% speed`:', at your own pace'}</p><ul class="st-set">${w.items.map(id=>`<li class="${lit(S,id)?'st-y':''}">${esc(titleOf(id))}</li>`).join('')}</ul></div>${w.ready?btn('show','Start show','','st-hot','data-first'):miss?btn('go:talk:'+miss,'Learn it','Learn '+titleOf(miss),'','data-first'):''}</div></section>
${r?`<section class="st-card" style="--rim:#d0559a"><div class="st-row"><div><h3>${esc(r.who)} is on the line</h3><p class="st-k">${esc(r.job)}</p></div>${btn('go:talk:'+r.target,'Play it','Play '+titleOf(r.target))}</div><p style="margin-top:4px">${esc(r.text)}</p></section>`:''}</div>
<div class="st-col"><section class="st-card" style="--rim:#4fd96b"><h3>Today's quests</h3>${quests(S).map(q=>`<div class="st-q${q.done?' st-done':''}"><span class="st-box"></span><p>${esc(q.text)}${q.done?' Done.':q.goal>1?` ${q.n}/${q.goal}`:''}</p>${q.done?'':(can?btn('swap:'+q.id,'Swap'):'')+btn(`go:${q.view}:${q.target}${q.bar!=null?':'+q.bar:''}`,'Go','Go: '+q.text)}</div>`).join('')}</section>${note?`<p class="st-note" role="status">${esc(note)}</p>`:''}</div></div>`},
  gear(){return `<div class="st-gear">${GEAR.map(g=>{const lv=num(S.station.gear[g.id]),cost=g.cost[lv];return `<section class="st-card" style="--rim:${lv?'#4fd96b':'#6a58a8'}">${icon(g.icon,lv?'#ffcc3d':'#8f7bd0')}<div><h3>${g.name}${g.cost.length>1?`<span class="st-lv">${g.cost.map((_,i)=>`<i class="${i<lv?'st-y':''}"></i>`).join('')}</span>`:''}</h3><p>${esc(g.does[Math.min(lv,g.does.length-1)])}</p></div>${cost===undefined?'<span class="st-k">Fitted</span>':btn('buy:'+g.id,cost+' coins',`Buy ${g.name}, ${cost} coins`,num(+S.coins)>=cost?'st-gold':'')}</section>`}).join('')}</div><p class="st-note" role="status">${esc(note)}</p>`},
  badges(){const B=S.station.badges,b=BADGES.find(x=>x.id===sel)||BADGES.find(x=>!B[x.id])||BADGES[0];sel=b.id;return `<section class="st-card st-info" style="--rim:${B[b.id]?b.color:'#6a58a8'}"><div class="st-row"><div><h3>${esc(b.name)}</h3><p>${esc(b.how)}</p></div><span class="st-k">${BADGES.filter(x=>B[x.id]).length} of ${BADGES.length}</span></div><p class="st-k">${B[b.id]?esc(b.line):'Not earned yet.'}</p></section><div class="st-shelf">${BADGES.map(x=>`<button type="button" class="st-badge${B[x.id]?' st-y':''}" data-k="badge:${x.id}" aria-pressed="${x.id===sel}" aria-label="${esc(x.name)}, ${B[x.id]?'earned':'not earned yet'}">${icon(x.icon,x.color)}</button>`).join('')}</div>`}};
  function draw(k){const p=strength(S),body=$('.st-body'),top=body.scrollTop;
    $('.st-stats').innerHTML=`<span class="st-stat"><b>${S.station.listeners}</b>listeners</span><span class="st-stat" aria-label="Signal ${p} of 8"><span class="st-sig">${[1,2,3,4,5,6,7,8].map(i=>`<i class="${i<=p?'st-y':''}" style="height:${20+i*10}%"></i>`).join('')}</span>signal</span><span class="st-stat st-coin"><b>${num(+S.coins)}</b>coins</span>`;
    root.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.k==='tab:'+tab));body.innerHTML=T[tab]();body.scrollTop=k&&!k.startsWith('tab')?top:0;
    const el=[...root.querySelectorAll('[data-k]')].find(e=>e.dataset.k===(k||''))||$('[data-first]')||$('[data-k="tab:'+tab+'"]');if(el)el.focus({preventScroll:true})}
  const cv=$('canvas'),box=$('.st-tower'),z=2,paint=t=>{if(model)drawTower(cv,{...model,aerial:num(S.station.gear.aerial),power:strength(S),episode:S.station.episode},t)};
  function layout(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h){model=null;return}
    const U=units(),W=Math.ceil(w/z),H=Math.ceil(h/z),fh=Math.max(20,Math.floor((H-Math.max(38,H*.17)-3)/U.length)),top=H-3-fh*U.length,x0=Math.round(W*.07),x1=W-x0;cv.width=W;cv.height=H;
    model={W,H,x0,x1,top,fh,sl:10,reduce,floors:U.map(u=>({n:u.ids.length,lamps:u.ids.map(id=>lit(S,id)),lit:u.ids.filter(id=>lit(S,id)).length}))};
    $('.st-floors').innerHTML=U.map((u,i)=>{const f=model.floors[i],go=u.ids.find(id=>!lit(S,id))||u.ids.at(-1);return `<button type="button" class="st-floor${f.lit?'':' st-off'}" data-k="go:talk:${go}" style="left:${x0*z}px;width:${(x1-x0)*z}px;top:${(top+(U.length-1-i)*fh)*z}px;height:${fh*z}px" aria-label="Floor ${i+1}, ${esc(u.name)}: ${f.lit} of ${f.n} lit. Open ${esc(titleOf(go))}"><span>${i+1} ${esc(u.name)}</span><span>${f.lit}/${f.n}</span></button>`}).reverse().join('');paint(0)}
  root.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const key=b.dataset.k,[k,a,c,d]=key.split(':');
    if(k==='tab'){tab=a;note='';draw(key)}if(k==='line'){line=(line+1)%episode(S).scene.length;const id='scene:'+(S.station.episode+1);if(!S.station.seen.includes(id)){S.station.seen.push(id);saved()}draw(key)}
    if(k==='go')call(o.onGo,a,c,d!=null?{bar:+d}:{});if(k==='show')call(o.onShow,show(S));if(k==='buy'||k==='swap'){const r=k==='buy'?buy(S,a):swap(S,a);note=r.line;if(r.ok)saved();draw(key)}if(k==='badge'){sel=a;draw(key)}};
  const ro=new ResizeObserver(layout);ro.observe(box);const stop=()=>{cancelAnimationFrame(raf);ro.disconnect()};views.set(panel,stop);
  const loop=t=>{if(!root.isConnected)return stop();raf=requestAnimationFrame(loop);if(t-last>140){last=t;paint(t)}};
  if(typeof gridNav==='function')gridNav(panel);draw();layout();if(!reduce)raf=requestAnimationFrame(loop);
  return {refresh(){if(root.isConnected){draw();layout()}},close:stop};
}
const TINT={listeners:['#4fd96b','mast'],badge:['#ffcc3d','lantern'],quest:['#2ec4b6','spanner'],episode:['#ff7a5c','lp'],unlock:['#8fc0ff','keys']};
function stationToast(host,events,{reduce=false,blip}={}){
  const q=(events||[]).filter(Boolean).slice();if(!host||!q.length)return;css();
  let box=host.querySelector(':scope>.st-toasts');if(!box){box=document.createElement('div');box.className='st-toasts';box.setAttribute('role','status');host.append(box)}
  (function next(){if(!q.length)return;if(box.children.length>=3)return void setTimeout(next,300);
    const e=q.shift(),[c,ic]=TINT[e.type]||TINT.quest,b=e.type==='badge'&&BADGES.find(x=>x.id===e.id),d=document.createElement('div');d.className='st-toast'+(reduce?' st-calm':'');d.style.setProperty('--c',c);
    d.innerHTML=`${icon(b?b.icon:ic,c)}<div><b>${b?'Badge: ':''}${esc(e.title)}</b>${e.line?`<p>${esc(e.line)}</p>`:''}</div>${e.coins?`<em>+${e.coins}</em>`:''}`;box.append(d);
    try{blip&&blip(e.type==='listeners'||e.pass===false?'ok':'star')}catch(x){}setTimeout(()=>d.remove(),3800+(e.line||'').length*28);setTimeout(next,480)})();
}
return {STATION,stationView,stationToast};
})();
