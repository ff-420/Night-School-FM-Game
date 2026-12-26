/* ---------- Debug: the backtick key opens a panel for trying things out. Load after game.js ----------
   The level control only sets BOND.force, which is never saved. Anything that does write to the save sits under "Real changes",
   and the first one keeps a copy of the save first, so it can be put back. Controls whose target is missing are left out. */
const DEBUG=(()=>{
const KEEP='tbg1debugcopy',CSS=`#debug{position:fixed;z-index:60;top:72px;right:10px;bottom:10px;width:min(370px,calc(100vw - 20px));overflow:auto;overscroll-behavior:contain;padding:10px 12px 14px;background:#1c1636;color:#fff4e0;border:4px solid #ffcc3d;font:600 15px/1.35 var(--text,system-ui)}
#debug header{position:sticky;top:-10px;z-index:1;display:flex;align-items:center;justify-content:space-between;margin:-10px -12px 0;padding:8px 12px;background:#ffcc3d;color:#1d1536}#debug h2{margin:0;font:700 20px/1 var(--pixel,monospace)}
#debug h3{margin:14px 0 6px;font:700 17px/1.2 var(--pixel,monospace);color:#ffcc3d}#debug p{margin:4px 0;color:#d3c8f2;font-size:14px}#debug p:empty{display:none}
#debug .d-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0}#debug .btn{font-size:15px;min-height:36px;padding:3px 9px 7px}#debug label{display:grid;gap:3px;flex:1 1 100%}
#debug .d-pick{flex-wrap:nowrap}#debug select{flex:1;min-width:0;min-height:36px;padding:4px 8px;font:inherit;color:#1d1536;background:#fff4e0;border:3px solid #120c26;border-radius:6px}#debug .d-real{margin-top:14px;padding:2px 10px 8px;border:3px dashed #e2482d}#debug .d-real h3{margin-top:8px;color:#ff9c86}`;
const $=q=>box&&box.querySelector(q),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* a global from another file, or null if that file is missing or broke while loading */
const g=f=>{try{return f()||null}catch(e){return null}};
const bond=()=>g(()=>BOND),life=()=>g(()=>LIFE),days=()=>g(()=>DAYS),comp=()=>g(()=>COMPANY),tbg=()=>window.TBG||null;
const room=n=>{const d=g(()=>ROOM.debug);return d&&typeof d[n]==='function'?d[n].bind(d):null};
let box=null,css=null,from=null,note='',before=null,sure=0,picks={};

/* ---- the kept copy of the save ---- */
const kept=()=>{try{const k=JSON.parse(localStorage.getItem(KEEP));return k&&k.save&&typeof k.save==='object'?k:null}catch(e){return null}};
const when=t=>new Date(t).toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function keep(){if(kept())return true;try{localStorage.setItem(KEEP,JSON.stringify({t:Date.now(),save:tbg().S}));return!!kept()}catch(e){return false}}
/* every change to the save goes through here: no copy, no change */
function real(f){if(!keep()){note='I could not keep a copy of your save, so nothing was changed.';return}f();saveSoon(tbg().S);tbg().sync()}
function restore(){const k=kept();if(!k)return;const T=tbg();T.home();const S=T.S,t=Math.max(Date.now(),(S.at||0)+1);for(const x in S)delete S[x];
  Object.assign(S,k.save,{at:t,wiped:t,stamp:{set:t,on:t}});   /* a newer "wiped" stamp stops another tab or the cloud from merging the changes back in */
  saveSoon(S);T.sync();T.home();let ok=false;try{ok=JSON.parse(localStorage.getItem('tbg1')).wiped===t}catch(e){}
  if(ok)localStorage.removeItem(KEEP);note=ok?'Your save is back as it was on '+when(k.t)+'.':'Your save is back for now, but this browser would not store it. The copy is still kept.'}

/* ---- doing things ---- */
/* most of this happens in her room, so open that page first. f runs once she has said hello */
function inRoom(f){const T=tbg();if(T.view==='room')return f();T.go('room');setTimeout(()=>{if(T.view==='room'){f();draw()}},450)}
/* what the lights and the place were before this panel touched them */
function remember(){const L=life();if(!before&&L)before={place:L.place(),lights:L.lights,sw:{...L.sw}}}
function force(v){const B=bond();if(!B)return;B.force=v;const T=tbg(),L=life();if(L&&'bond' in L)L.bond=B.lvl(T.S);
  if(T.view==='hang')g(()=>HANG.refresh());if(T.view==='room'){/* choosing the tab that is already open redraws her menu with the new locks */const t=document.querySelector('#panel [data-c^="tab:"][aria-pressed=true]'),d=room('draw');if(d)d();else if(t&&comp())comp().act(t.dataset.c)}}
function reset(){force(null);const L=life(),C=comp();if(C&&C.busy)C.stop();if(before&&L){L.lights=before.lights;Object.assign(L.sw,before.sw);L.go(before.place)}before=null;note='Back to normal: your real level, and the lights and place as they were.'}
const ACT={
unlock(){force(bond().force===20?null:20)},
xp(v){real(()=>{const B=bond(),S=tbg().S,r=B.add(S,+v);if(r.up)B.get(S).news.push(r.up);B.pop(document.getElementById('stage'),r,'from Debug')});force(bond().force)},
coins(v){real(()=>{tbg().S.coins+=+v})},
place(v){remember();inRoom(()=>{const C=comp();if(C&&C.busy)C.stop();life().go(v)})},
gest(v){inRoom(()=>life().gesture(v))},
face(v){inRoom(()=>{SCENE_EXTRA.mood=v})},
flip(v){remember();inRoom(()=>life().flip(v))},
cam(v){inRoom(()=>life().cam.set(+v))},
grew(v){real(()=>inRoom(()=>room('grew')(+v)))},
scene(v){real(()=>inRoom(()=>room('scene')(v)))},
event(v){real(()=>inRoom(()=>room('event')(v)))},
reset,close,
restore(){if(Date.now()-sure<6000){sure=0;return restore()}sure=Date.now();setTimeout(()=>{if(sure&&box){sure=0;draw()}},6000)}};
function run(k,v){note='';try{ACT[k](v)}catch(e){console.error(e);note='That did not work: '+e.message}draw()}

/* ---- the panel ---- */
const btn=(k,v,t,c='',p)=>`<button class="btn ${c}" data-d="${esc(k+':'+v)}"${p==null?'':` aria-pressed="${!!p}"`}>${esc(t)}</button>`;
const list=(k,label,L,go)=>L&&L.length?`<div class="d-row d-pick"><select data-s="${k}" aria-label="${esc(label)}">${L.map(([v,t])=>`<option value="${esc(v)}"${picks[k]===String(v)?' selected':''}>${esc(t)}</option>`).join('')}</select><button class="btn" data-pick="${k}">${esc(go)}</button></div>`:'';
const row=x=>x?`<div class="d-row">${x}</div>`:'',part=(h,x)=>x?`<h3>${h}</h3>${x}`:'';
const levelText=()=>{const B=bond(),S=tbg().S,f=B.force;B.force=null;const r=B.level(S);B.force=f;return(f?`Pretending to be level ${f}, ${B.NAMES[B.lvl(S)]}. `:'Not forced. ')+`Your real level is ${r}, with ${Math.floor(B.get(S).xp)} XP.`};
function html(){const T=tbg();if(!T||!T.S)return'<p>The game is still loading. Close this and try again.</p>';
  const B=bond(),L=life(),D=days(),C=comp(),k=kept(),kit=L&&L.kit,name=s=>s[0].toUpperCase()+s.slice(1);
  const real=(B&&B.add?row(btn('xp',50,'+50 XP')+btn('xp',500,'+500 XP')+btn('coins',50,'+50 coins')):row(btn('coins',50,'+50 coins')))
    +(B&&room('grew')?list('grew','Rank-up to show',B.NAMES.map((n,i)=>[i,n]).slice(1),'Show rank-up'):'')
    +(room('scene')&&C?list('scene','Scene to play',(C.DO||[]).map(d=>[d.id,d.name]),'Play scene'):'')
    +(room('event')&&D?list('event','Event to play',(D.EVENTS||[]).map(d=>[d.id,d.name]),'Play event'):'');
  return `<p role="status">${esc(note)}</p>`
    +(B?part('Friendship level',row(btn('unlock','',B.force===20?'Unlock everything: on':'Unlock everything: off','',B.force===20))+`<div class="d-row"><label>Pretend level<input type="range" min="1" max="20" step="1" value="${B.force||B.level(T.S)}" data-r="level"></label></div><p class="d-lv">${esc(levelText())}</p><p>Pretending is never saved. XP you earn meanwhile is real.</p>`):'')
    +(L?part('Go to',row(L.places.map(p=>btn('place',p.id,p.name,'',T.view==='room'&&L.place()===p.id)).join('')))
      +(L.cam&&L.cam.list?part('Camera',row(L.cam.list.map((n,i)=>btn('cam',i,name(String(n)),'',T.view==='room'&&L.cam.n===i)).join(''))):'')
      +(L.flip&&L.sw?part('Lights',row(['main',...Object.keys(L.sw)].map(i=>btn('flip',i,(i==='main'?'Big light':name(i))+(L.isOn(i)?': on':': off'),'',L.isOn(i))).join(''))):'')
      +(kit&&kit.GEST&&L.gesture?part('Gestures',list('gest','Gesture to play',Object.keys(kit.GEST).sort().map(n=>[n,n]),'Play gesture')+(typeof FACES!=='undefined'?list('face','Expression to show',FACES.map(n=>[n,n]),'Show expression'):'')):''):'')
    +`<div class="d-real"><h3>Real changes</h3><p>These write to your save. A copy is kept before the first one.</p>${real}${k?row(btn('restore','',sure?'Sure? Press again':'Restore my save','hot'))+`<p>Goes back to ${esc(when(k.t))}. Everything earned since then is lost, practice included.</p>`:''}</div>`
    +row(btn('reset','','Put everything back'))+'<p>Clears the pretend level, and puts the lights and place back. It does not undo real changes.</p>'}
function draw(){if(!box)return;const b=$('.d-body'),y=box.scrollTop,a=box.contains(document.activeElement)?document.activeElement:null,at=a&&['d','pick','s','r'].map(k=>a.dataset[k]!=null?`[data-${k}="${a.dataset[k]}"]`:'').find(Boolean);
  b.innerHTML=html();box.scrollTop=y;if(a){const n=at&&$(at);(n||box).focus({preventScroll:true})}}
function open(){if(box)return;if(!css){css=document.createElement('style');css.textContent=CSS;document.head.append(css)}from=document.activeElement;note='';sure=0;
  box=document.createElement('section');box.id='debug';box.tabIndex=-1;box.setAttribute('role','dialog');box.setAttribute('aria-label','Debug');box.innerHTML='<header><h2>Debug</h2><button class="btn" data-d="close:">Close</button></header><div class="d-body"></div>';document.body.append(box);
  box.addEventListener('click',e=>{const b=e.target.closest('[data-d],[data-pick]');if(!b)return;if(b.dataset.pick){const k=b.dataset.pick,s=$(`[data-s="${k}"]`);picks[k]=s.value;return run(k,s.value)}const i=b.dataset.d.indexOf(':');run(b.dataset.d.slice(0,i),b.dataset.d.slice(i+1))});
  box.addEventListener('change',e=>{if(e.target.dataset.s)picks[e.target.dataset.s]=e.target.value;if(e.target.dataset.r)draw()});
  box.addEventListener('input',e=>{if(e.target.dataset.r){force(+e.target.value);$('.d-lv').textContent=levelText()}});
  box.addEventListener('keydown',e=>e.stopPropagation());   /* keys pressed in here must not play the piano */
  draw();box.focus({preventScroll:true})}
function close(){if(!box)return;box.remove();box=null;sure=0;if(from&&from.isConnected&&from!==document.body)from.focus({preventScroll:true});from=null}
const typing=t=>!!t&&(t.isContentEditable||t.tagName==='TEXTAREA'||t.tagName==='INPUT'&&!/^(range|button|checkbox|radio|submit)$/.test(t.type));
/* on the way down, before the game sees the key */
addEventListener('keydown',e=>{const tick=e.key==='`'||e.code==='Backquote'&&!e.shiftKey;if(e.metaKey||e.ctrlKey||e.altKey||!(tick&&!typing(e.target)||e.key==='Escape'&&box))return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;box?close():open()},true);
return{open,close,get on(){return!!box}}})();
