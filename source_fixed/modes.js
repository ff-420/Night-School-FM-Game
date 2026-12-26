/* ---------- Side modes: chord lab, note blitz, ear test, free play, jukebox, report card, sticker shop, settings ---------- */
const MODES=(()=>{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* RECIPES lists the gaps between neighbouring notes (4,3); in here every recipe is distances from the root (0,4,7) */
let rx=null;
const RX=()=>rx||(rx=(typeof RECIPES!=='undefined'&&RECIPES.length?RECIPES:RX0).map(r=>{if(r.steps[0]===0)return r;let t=0;return{...r,steps:[0,...r.steps.map(s=>t+=s)]}}));
const RX0=[
  {id:'maj',name:'Major',suffix:'',steps:[0,4,7],feel:'Bright and settled.',prod:''},{id:'min',name:'Minor',suffix:'m',steps:[0,3,7],feel:'Darker.',prod:''},
  {id:'maj7',name:'Major 7',suffix:'maj7',steps:[0,4,7,11],feel:'Warm and unresolved.',prod:''},{id:'m7',name:'Minor 7',suffix:'m7',steps:[0,3,7,10],feel:'Mellow.',prod:''}];
const ST=()=>typeof STAGES!=='undefined'?STAGES:[];
const bySteps=k=>RX().find(r=>r.steps.join()===k);
const clampPct=v=>v==null||isNaN(v)?null:Math.max(0,Math.min(100,v<=1?v*100:v));

const CSS=`
.panel:has(>.m-root){padding:0;overflow:hidden;background:#1c1636}
.m-root{--o:polygon(9px 0,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px);
  --s:polygon(6px 0,calc(100% - 6px) 0,100% 6px,100% calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,0 calc(100% - 6px),0 6px);
  box-sizing:border-box;width:100%;height:100%;overflow:auto;color:#fff4e0;padding:10px 12px;font-size:15px;line-height:1.35;container-type:size;display:flex;flex-direction:column;color-scheme:dark;scrollbar-color:#6a58a8 transparent;
  background:repeating-linear-gradient(90deg,#1c1636 0 46px,#211a40 46px 92px)}
.m-root *{box-sizing:border-box}
.m-in{flex:1 0 auto;width:100%;max-width:1240px;margin:0 auto;display:flex;flex-direction:column;gap:8px}
.m-root h2,.m-root h3,.m-big,.m-root .btn,.m-tab,.m-slot,.m-pad,.m-hud b{font-family:'Pixelify Sans','Trebuchet MS',Verdana,sans-serif}
.m-root h2,.m-root h3{margin:0;font-weight:700;line-height:1.15;color:#fff4e0}.m-root h2{font-size:22px}.m-root h3{font-size:18px}
.m-root p{margin:0;text-wrap:pretty}.m-root p+p{margin-top:5px}.m-root b{color:#ffcc3d}
.m-row{display:flex;flex-wrap:wrap;gap:7px;align-items:center}.m-sp{flex:1}
.m-tabs{display:flex;flex-wrap:wrap;gap:5px}
.m-sub{color:#cfc3ee;font-size:14px}
/* cut-corner shapes: the element is the rim, ::before is the face. Focus lights the rim, because an outline would be clipped */
.m-box,.m-pl,.m-root button{position:relative;isolation:isolate;border:0;border-radius:0;box-shadow:none;background:var(--e);clip-path:var(--o)}
.m-box::before,.m-pl::before,.m-root button::before{content:"";position:absolute;z-index:-1;inset:3px;background:var(--c);clip-path:var(--s)}
.m-box{--e:#6a58a8;--c:#2d2458;padding:11px 13px;min-width:0}
.m-box::before{box-shadow:inset 0 3px 0 #3b2f70,inset 0 -5px 0 #241c49}
.m-pl{--e:#8f7bd0;--c:#1c1636;display:inline-block;padding:6px 13px 7px;clip-path:var(--s)}
.m-box>.m-pl{margin-bottom:6px}.m-pl::before{box-shadow:inset 0 2px 0 #3b2f70}
.m-root .btn.btn.btn,.m-tab,button.m-slot{--e:#120c26;--c:#3b2f70;--hi:#6a58a8;--lo:#2a2052;color:#fff4e0;cursor:pointer;font-weight:700;line-height:1.1;text-align:center;transform:none}
.m-root .btn.btn.btn{font-size:17px;padding:9px 15px 12px;min-height:42px;white-space:nowrap;text-shadow:none}
.m-tab{font-size:16px;padding:8px 9px 11px;min-width:40px}
.m-root button::before{box-shadow:inset 0 3px 0 var(--hi),inset 0 -5px 0 var(--lo)}
.m-root button:hover:not(:disabled){--c:#4d3f8c}
.m-root .btn.btn.btn.hot,.m-root .btn.btn.btn.hot:hover:not(:disabled){--e:#120c26;--c:#ffcc3d;--hi:#ffe99a;--lo:#c98a1a;color:#120c26}
.m-tab[aria-checked=true],.m-tab[aria-pressed=true],.m-tab[aria-checked=true]:hover:not(:disabled),.m-tab[aria-pressed=true]:hover:not(:disabled){--c:#2ec4b6;--hi:#9af0e4;--lo:#17857c;color:#120c26}
.m-root button:focus,.m-root .btn.btn.btn.btn.hot:focus{outline:0;--e:#b9a8ee}.m-root button:focus-visible,.m-root .btn.btn.btn:focus-visible,.m-root .btn.btn.btn.btn.hot:focus-visible{outline:0;--e:#fff}.m-root button:focus-visible::before{inset:4px}
.m-root button:active:not(:disabled)::before{box-shadow:inset 0 5px 0 var(--lo)}
.m-root button:disabled,.m-root .btn.btn.btn:disabled{cursor:default;color:#a99bd0;--c:#241c49;--hi:#30265e;--lo:#1c1636;opacity:1}
.m-dot{display:inline-block;width:9px;height:9px;background:#ffcc3d;margin-left:7px;vertical-align:1px;box-shadow:0 0 0 2px #120c26,0 0 8px 2px #ffcc3d}
.m-staff{display:block;width:100%;height:150px;background:#1d3b3a;border:3px solid #120c26}
.m-lab{display:grid;gap:8px;grid-template-columns:200px 1fr}.m-lab .m-staff{margin-top:7px;height:142px}
.m-lad{display:flex;gap:3px;margin-top:0;background:#120c26;padding:4px}
.m-pad{flex:1;min-width:0;height:32px;display:grid;place-items:center;font-size:15px;font-weight:700;background:#4a3d84;color:#e6dcff;box-shadow:inset 0 2px 0 #6a58a8,inset 0 -4px 0 #31275f}
.m-pad.b{background:#241c49;color:#b9a8ee;box-shadow:inset 0 2px 0 #3b2f70,inset 0 -4px 0 #18112f}
.m-pad.on{background:#ffcc3d;color:#120c26;box-shadow:inset 0 2px 0 #fff0b8,inset 0 -4px 0 #c98a1a,0 0 10px 1px #ffcc3d}
.m-gaps{display:flex;height:27px;margin:2px 4px 0}
.m-gap{border:3px solid #2ec4b6;border-top:0;height:9px;position:relative;margin:0 2px}
.m-gap span{position:absolute;top:7px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:14px;color:#7fe9dd;font-weight:700}
/* loop slots: a channel rack, four step lights per chord */
.m-rack{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;background:#120c26;padding:6px;clip-path:var(--s)}
.m-cell{display:flex;flex-direction:column;gap:5px;min-width:0}
.m-slot{height:36px;display:grid;place-items:center;font-size:17px;font-weight:700;width:100%;min-width:0;padding:0 4px 3px;overflow:hidden}
button.m-slot{--c:#3b82e0;--hi:#8fc0ff;--lo:#1f529c}.m-root button.m-slot:hover:not(:disabled){--c:#4f93ee}
.m-slot.e{background:#2d2458;color:#b9a8ee;font-size:15px;clip-path:var(--s);padding:0}
.m-leds{display:grid;grid-template-columns:repeat(4,1fr);gap:3px}.m-leds i{height:9px;background:#3b2f70}.m-cell:nth-child(even) .m-leds i{background:#5a2b45}
.m-cell.f .m-leds i{background:#2b6b45}.m-leds i.now.now{background:#4fd96b;box-shadow:0 0 9px 2px #4fd96b}
.m-big{font-size:44px;line-height:1.05;font-weight:700;color:#ffcc3d;text-shadow:0 3px 0 #120c26}
.m-hud{display:flex;gap:18px;align-items:baseline;flex-wrap:wrap}.m-hud b{font-size:25px;line-height:1;font-weight:700;font-variant-numeric:tabular-nums}
.m-bar{height:20px;background:#120c26;padding:4px;position:relative}
.m-bar i{display:block;height:100%;background:#4fd96b;transform-origin:0 0}.m-bar.low i{background:#e2482d}
.m-bar::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 13px,#120c26 13px 17px)}
.m-mid{flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px;align-items:center;text-align:center}
.m-col2{display:grid;gap:10px;grid-template-columns:1fr 1fr;flex:1;align-items:stretch}
.m-ans{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;width:100%}.m-root .m-ans .btn.btn.btn{font-size:19px;min-height:64px;padding:8px 4px 12px}
.m-root .m-ans .btn.btn.btn.yes{--c:#4fd96b;--hi:#b6f5c2;--lo:#2a9145;color:#120c26}.m-root .m-ans .btn.btn.btn.no{--c:#c93a21;--hi:#ff8a6b;--lo:#8a2110;color:#fff}
.m-hint{min-height:42px;display:grid;place-items:center;text-align:center;font-size:17px;font-weight:700}
.m-hist{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;margin-top:6px}.m-hist .m-slot{height:44px;font-size:15px}
.m-deck{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:center}
.m-disc{width:104px;height:104px;margin:-2px 0;border-radius:50%;background:radial-gradient(circle,#fff4e0 0 5px,#e2482d 6px 20px,#ffcc3d 20px 23px,#120c26 23px 30px,#2d2458 30px 31px,#120c26 31px 38px,#2d2458 38px 39px,#120c26 39px);box-shadow:0 0 0 3px #6a58a8;position:relative}
.m-disc::after{content:"";position:absolute;left:49px;top:33px;width:6px;height:12px;background:#120c26}
.m-disc.m-spin{box-shadow:0 0 0 3px #2ec4b6,0 0 16px 3px #2ec4b6}
.m-wave{display:flex;align-items:center;gap:2px;height:52px;background:#120c26;padding:4px 6px;margin-top:6px}
.m-wave i{flex:1;min-width:0;background:#5a4a96}.m-wave i.d{background:#4fd96b;box-shadow:0 0 6px #4fd96b}.m-wave i.h{background:#fff4e0;box-shadow:0 0 9px 2px #ffcc3d}
.m-list{display:grid;gap:4px;grid-template-columns:1fr 1fr;align-content:start}.m-list .m-tab{text-align:left;padding:6px 13px 8px}.m-list small{display:block;font:600 14px/1.2 'Nunito Sans','Helvetica Neue',Arial,sans-serif;margin-top:2px}
.m-list button:first-child{grid-column:1/-1}
.m-bars{display:flex;align-items:flex-end;gap:5px;height:112px;background:#120c26;padding:5px;margin-top:7px}
.m-bars div{flex:1;max-width:48px;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:3px;text-align:center;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
.m-bars i{display:block;min-height:5px;background:repeating-linear-gradient(0deg,#4fd96b 0 5px,#120c26 5px 7px)}
.m-heat{position:relative;height:74px;border:3px solid #120c26;display:flex;margin-top:7px}.m-grow{display:flex;flex-direction:column;align-items:flex-start}.m-grow>*{max-width:100%}.m-grow .m-bars,.m-grow .m-heat{width:100%;flex:1 1 74px;max-height:210px}.m-grow .m-bars{min-height:100px;height:0}.m-grow .m-heat{min-height:64px;height:0;max-height:150px}.m-heat .w{flex:1;border-right:1px solid #8a7f9c;background:#fff4e0}
.m-heat .k{position:absolute;top:0;height:60%;background:#2d2458;border:1px solid #120c26}
.m-ic{flex:none}.m-ic img,.m-ic svg{display:block;width:100%;height:100%;image-rendering:pixelated}
.m-sw::before,.m-sw::after{display:none!important}
.m-tabs{position:sticky;top:-10px;z-index:3;padding:8px 0;background:#1c1636}.m-closet{display:grid;grid-template-columns:270px minmax(0,1fr);gap:16px;align-items:start}
.m-mirror{position:sticky;top:52px;display:grid;gap:7px;text-align:center;justify-items:stretch}.m-mirror img{width:100%;height:min(400px,46cqh);object-fit:contain;background:#4b3a72;border:4px solid #120c26;border-radius:10px;box-sizing:border-box}
.m-fits{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.m-root button.m-fit{--e:#6a58a8;--c:#2d2458;display:grid;justify-items:center;gap:3px;padding:10px 8px 12px;color:#fff4e0;font:600 15px/1.15 Fredoka,ui-rounded,system-ui,sans-serif;cursor:pointer;align-content:start}
.m-root button.m-fit img{width:96px;height:144px;object-fit:contain}.m-root button.m-fit b{color:#fff4e0}.m-root button.m-fit small{font-size:14px;color:#c9bcf0}.m-root button.m-fit.lock small{color:#ffcc3d}.m-root button.m-fit.lock img{filter:saturate(.45) brightness(.8)}.m-root button.m-fit:hover{--c:#3b2f70}.m-root button.m-fit.sel{--e:#ffcc3d;--c:#3b2f70}
.m-mixer{display:grid;gap:8px}@container (max-width:640px){.m-closet{grid-template-columns:170px minmax(0,1fr);gap:10px}}
.m-shop{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;flex:1;grid-auto-rows:1fr;max-height:480px}
.m-item{display:flex;gap:10px;align-items:center;padding:9px 10px}.m-item .m-ic{width:78px;height:78px;background:#4a3d84;border:3px solid #120c26;padding:4px}.m-item.up .m-ic{border-color:#ffcc3d;box-shadow:0 0 12px 1px #ffcc3d}.m-item .btn{margin-top:6px}
.m-set{display:grid;grid-template-columns:1fr 1fr;gap:9px}.m-set>div{display:flex;flex-direction:column;gap:9px;min-width:0}
.m-opt{display:flex;gap:4px 8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.m-set .m-tab{padding:6px 9px 9px;min-width:0;font-size:15px}
.m-root ol{margin:4px 0 0;padding-left:22px}.m-root li+li{margin-top:2px}
@container (max-width:760px){.m-item .m-ic{width:62px;height:62px}.m-item{padding:9px 8px;gap:8px}.m-root .m-item .btn.btn.btn{padding:7px 10px 10px;font-size:16px;min-height:38px}}
@container (min-width:900px){.m-lab{grid-template-columns:300px 1fr}.m-lab .m-staff{height:200px}.m-tab{font-size:18px;padding:9px 14px 12px;min-width:50px}.m-shop{gap:14px}.m-item{padding:14px;gap:16px}.m-item .m-ic{width:112px;height:112px}
 .m-list{grid-template-columns:1fr 1fr 1fr}.m-big{font-size:64px}.m-bars{height:180px}.m-heat{height:120px}.m-pad{height:50px;font-size:18px}.m-in{gap:12px}.m-root{font-size:16px}.m-slot{height:44px}.m-leds i{height:12px}.m-wave{height:72px;gap:3px}.m-disc{width:104px}.m-root .m-ans .btn.btn.btn{min-height:84px;font-size:23px}}
@container (max-height:530px){.m-lab .m-staff{height:170px}.m-in{gap:8px}}
@container (max-height:450px){.m-root{padding:8px 12px}.m-in{gap:6px}.m-lab .m-staff{height:128px}.m-rack{padding:4px 6px}.m-lab p+p{margin-top:2px}.m-lab p{line-height:1.25}.m-leds i{height:7px}.m-lab .m-row{margin-bottom:4px!important}.m-lad{padding:3px}.m-lab{gap:6px}.m-lab .m-box{padding:7px 12px 9px}.m-slot{height:32px}.m-root .btn.btn.btn{min-height:38px;padding:7px 13px 10px}.m-tab{padding:6px 9px 9px}
 .m-list{grid-template-columns:1fr 1fr 1fr}.m-list .m-tab{padding:6px 9px 8px}.m-disc{transform:scale(.8);margin:-12px}.m-wave{height:44px;margin-top:3px}.m-mid{gap:9px}.m-set .m-box{padding:8px 12px}.m-set>div{gap:6px}}
@container (max-height:330px){.m-list small{display:none}.m-hint{min-height:26px}.m-root .m-ans .btn.btn.btn{min-height:48px}.m-lab .m-staff{height:110px}}
@media (prefers-reduced-motion:no-preference){.m-pop{animation:m-pop .22s steps(4)}@keyframes m-pop{from{transform:scale(1.25)}to{transform:scale(1)}}.m-hud b{display:inline-block}.m-disc.m-spin{animation:m-spin 1.8s linear infinite}@keyframes m-spin{to{transform:rotate(1turn)}}}`;

/* pixel drawings on a 24 x 24 grid, used when art.js has no icon of that name: [x,y,w,h,colour] */
const I='#120c26',PIX={
turntable:[[1,6,22,14,I],[2,7,20,11,'#1c7c7d'],[4,8,9,9,I],[3,9,11,7,I],[6,10,5,5,'#e2482d'],[8,12,1,1,'#fff8e6'],[18,8,2,6,'#fff8e6'],[16,13,3,2,'#fff8e6'],[17,16,4,1,'#f4c95d'],[3,20,3,1,I],[18,20,3,1,I]],
plant:[[7,15,10,8,I],[8,16,8,6,'#e2482d'],[7,15,10,2,'#b43320'],[11,5,2,10,'#1b4a38'],[5,7,6,3,'#2a5a46'],[4,5,4,3,'#2a5a46'],[13,8,6,3,'#3f8a68'],[16,5,4,4,'#3f8a68'],[9,2,5,5,'#3f8a68']],
poster:[[3,1,18,22,I],[4,2,16,20,'#fff8e6'],[5,3,14,12,'#2f74d0'],[9,5,6,6,'#f4c95d'],[5,12,14,3,'#1c7c7d'],[7,17,10,1,I],[7,19,7,1,I]],
lava:[[8,1,8,3,I],[7,4,10,13,I],[8,4,8,12,'#7a2a6a'],[9,6,4,4,'#ff8a5c'],[11,11,4,4,'#ff8a5c'],[13,5,2,2,'#ffd0a0'],[6,17,12,2,I],[7,18,10,5,I],[8,19,8,3,'#f4c95d']],
disco:[[11,0,2,4,I],[8,4,8,17,I],[5,6,14,13,I],[4,8,16,9,I],[8,6,3,3,'#fff'],[12,6,3,3,'#9fc3ee'],[6,10,3,3,'#9fc3ee'],[10,10,3,3,'#f4c95d'],[14,10,3,3,'#fff'],[8,14,3,3,'#2f74d0'],[12,14,3,3,'#9fc3ee'],[1,3,2,2,'#f4c95d'],[21,5,2,2,'#f4c95d'],[20,20,2,2,'#e2482d']],
cat:[[4,3,3,4,I],[13,3,3,4,I],[4,5,12,9,I],[6,13,12,9,I],[18,12,3,3,I],[19,8,2,6,I],[5,6,10,7,'#e59a4a'],[7,13,10,8,'#e59a4a'],[7,8,2,2,I],[12,8,2,2,I],[9,10,2,1,'#e2482d'],[8,14,4,6,'#fff8e6'],[7,21,4,2,I]],
lantern:[[10,1,4,3,I],[6,4,12,16,I],[7,6,10,12,'#e2482d'],[10,6,4,12,'#f4c95d'],[10,20,4,3,I]],
coin:[[7,2,10,20,I],[4,5,16,14,I],[7,4,10,16,'#f4c95d'],[6,6,12,12,'#f4c95d'],[11,7,3,10,'#b98a1e']]};
function pic(n){try{if(typeof ICONS!=='undefined'&&ICONS[n]&&typeof iconURL==='function'){const u=iconURL(n,{a:'#1d2b3a',b:'#f4c95d',c:'#e2482d'});if(u)return `<img src="${esc(u)}" alt="">`}}catch(e){}
  return `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${(PIX[n]||[]).map(r=>`<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" fill="${r[4]}"/>`).join('')}</svg>`}

/* ---------- shared mode plumbing ---------- */
let api=null,root=null,cur=null,seq=0,raf=0,timers=[],handles=[];
const ui=n=>{try{api.snd&&api.snd.ui(n)}catch(e){}};
const later=(f,ms)=>{const s=seq;timers.push(setTimeout(()=>{if(s===seq)f()},ms))};
const loopF=f=>{cancelAnimationFrame(raf);const s=seq;const go=()=>{if(s!==seq)return;raf=requestAnimationFrame(go);f(performance.now())};raf=requestAnimationFrame(go)};
const quiet=()=>{handles.forEach(h=>{try{h.stop()}catch(e){}});handles=[]};
/* sound may not exist until the first click or key: start it, then run f if the mode is still open and nothing newer was asked for */
let sndReq=0;
const withSnd=f=>{const s=seq,r=++sndReq;Promise.resolve(api.snd||api.ensureAudio()).then(()=>{if(s===seq&&r===sndReq&&api.snd){quiet();const h=f(api.snd);if(h&&h.stop)handles.push(h)}}).catch(()=>{if(s===seq)api.say('The sound did not start. Click the button once more.','oops')})};
const seqSteps=(groups,d)=>groups.map((g,i)=>({t:i*d,bar:0,ix:0,notes:(g.at?g.n:g).map(m=>({m,t:i*d,d:g.d||d,h:'R',f:null}))}));
const $=q=>root&&root.querySelector(q),$$=q=>root?[...root.querySelectorAll(q)]:[];
function draw(html,focus){const a=document.activeElement,k=focus||(a&&root.contains(a)&&a.dataset.a),top=root.scrollTop;
  root.innerHTML='<div class="m-in">'+html+'</div>';root.scrollTop=top;
  const f=(k&&$$('[data-a]').find(e=>e.dataset.a===k&&!e.disabled))||$('[data-focus]');if(f)f.focus({preventScroll:!k})}
function staff(sel,midis,opts){const c=$(sel);if(c)try{api.staff(c,midis,{bg:'#1d3b3a',ink:'#fff4e0',line:'#a5cfc4',colors:{L:'#7db8ff',R:'#ff9478'},...opts})}catch(e){console.error(e)}}
function move(dir){const els=$$('button:not(:disabled)');if(!els.length)return false;const a=document.activeElement;
  if(!root.contains(a)||a.tagName!=='BUTTON'){($('[data-focus]')||els[0]).focus();return true}
  const c=e=>{const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r]},[x,y,r0]=c(a);let best=null,bd=1e9;
  const [dx,dy]={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[dir];
  for(const e of els){if(e===a)continue;const [ex,ey,r]=c(e),p=(ex-x)*dx+(ey-y)*dy;if(p<6)continue;
    let s;if(dx){if(r.bottom<=r0.top+4||r.top>=r0.bottom-4)continue;s=Math.abs(ey-y)}else s=Math.max(0,r.left-r0.right,r0.left-r.right)*2+Math.abs(ex-x)*.3;
    const d=p+s;if(d<bd){bd=d;best=e}}
  if(!best&&dx){const i=els.indexOf(a)+dx;best=els[i]}
  if(best){best.focus();ui('move');if(best.dataset.auto!==undefined)best.click()}return true}
function mode(title,d){return{title,
  enter(a){if(cur)cur.exit();api=a;cur=this;seq++;timers=[];handles=[];
    if(!document.getElementById('m-css')){const s=document.createElement('style');s.id='m-css';s.textContent=CSS;document.head.appendChild(s)}
    api.panel.innerHTML='';root=document.createElement('div');root.className='m-root';api.panel.appendChild(root);
    root.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const [k,...v]=b.dataset.a.split(':');d.act&&d.act(k,v.join(':'),b)});
    d.enter()},
  exit(){if(cur!==this)return;d.exit&&d.exit();seq++;cancelAnimationFrame(raf);timers.forEach(clearTimeout);quiet();api.want(null);api.keys({targets:[],good:[],bad:[],demo:[]});if(root)root.remove();root=null;cur=null},
  onNote(m,x){if(cur===this&&d.note)d.note(m,x)},onFrame(){},
  onKey(e){if(cur!==this||e.metaKey||e.ctrlKey||e.altKey)return false;
    if(d.key&&d.key(e)){e.preventDefault&&e.preventDefault();return true}
    if(/^Arrow/.test(e.key)){e.preventDefault&&e.preventDefault();return move(e.key)}
    if(e.key==='Enter'||e.key===' '){const a=document.activeElement;if(a&&root.contains(a)&&a.tagName==='BUTTON'){e.preventDefault&&e.preventDefault();if(!e.repeat)a.click();return true}}
    return false}}}
const radios=(name,list,val,attr='')=>`<div class="m-tabs" role="radiogroup" aria-label="${esc(name)}">${list.map(([v,l,x])=>`<button class="m-tab" role="radio" aria-checked="${v===val}" data-a="${esc(name)}:${esc(v)}" ${attr} ${v===val?'data-focus':''}>${esc(l)}${x||''}</button>`).join('')}</div>`;
const best=()=>api.S.best||(api.S.best={});
const logRun=(id,acc)=>{(api.S.hist||(api.S.hist=[])).push({t:Date.now(),id,mode:id,acc,pct:acc})};
/* where a note sits on its staff, in words */
function spot(m){const L='CDEFGAB'.indexOf(NN[m%12][0]),d=7*(Math.floor(m/12)-1)+L,tr=m>=60,p=d-(tr?30:18),s=tr?'treble':'bass';
  if(m===60||m===61)return 'one ledger line below the treble staff';
  if(p===-1)return `just under the ${s} staff`;if(p===9)return `sitting on top of the ${s} staff`;
  if(p<0||p>8){const n=Math.floor((p<0?-p:p-8)/2),on=p%2===0;return `${on?'on':p<0?'under':'over'} ledger line ${n} ${p<0?'below':'above'} the ${s} staff`}
  return `${p%2?'space '+(p+1)/2:'line '+(p/2+1)} of the ${s} staff, counting up`}

/* ---------- chord lab ---------- */
const lab={root:55,rid:'',slots:[],loop:false,
  r(){const l=RX();return l.find(x=>x.id===this.rid)||bySteps('0,4,7,11')||l[0]},
  notes(rt=this.root,rec=this.r()){return rec.steps.map(s=>rt+s)},nameOf(rt,rec){return NN[rt%12]+(rec.suffix||'')},
  ticks(){const b=best();return b.lab&&typeof b.lab==='object'?b.lab:(b.lab={})},
  enter(){this.rid=this.r().id;api.showKeys(true);this.render();},
  exit(){this.loop=false},
  arm(){const n=this.notes(),k=this.nameOf(this.root,this.r());api.keys({range:[Math.min(48,...n),Math.max(71,...n)],targets:n.map((m,i)=>({m,h:!i&&n[n.length-1]-m>12?'L':'R',f:null,show:true})),good:[],bad:[],demo:[]});
    api.want(n,r=>{if(r.ok){const first=!this.ticks()[k];this.ticks()[k]=1;api.keys({good:n,bad:[]});if(first)api.coin(1);api.save();this.render(true);api.say(`That is ${k}. ${first?'It gets a gold tick.':'Still got it.'}`,'happy');later(()=>this.arm(),1300)}
      else if(r.wrong){const w=r.wrong[0],near=n.reduce((a,b)=>Math.abs(b-w)<Math.abs(a-w)?b:a);api.keys({bad:r.wrong});api.say(`${nmo(w)} is not in this chord. The nearest chord note is ${nmo(near)}, ${Math.abs(near-w)} half step${Math.abs(near-w)===1?'':'s'} ${near>w?'up':'down'}.`,'oops');later(()=>api.keys({bad:[]}),700)}})},
  render(noArm){const rec=this.r(),n=this.notes(),k=this.nameOf(this.root,rec),t=this.ticks(),top=Math.max(12,rec.steps[rec.steps.length-1]);
    const gaps=rec.steps.slice(1).map((s,i)=>s-rec.steps[i]);
    draw(`${radios('root',range(48,59).map(m=>[String(m),NN[m%12]]),String(this.root),'data-auto')}
    ${radios('rec',RX().map(r=>[r.id,r.name,t[this.nameOf(this.root,r)]?'<span class="m-dot" title="played for real"></span>':'']),rec.id,'data-auto')}
    <div class="m-lab"><div class="m-box"><div class="m-row"><h2 class="m-pl">${esc(k)}${t[k]?'<span class="m-dot"></span>':''}</h2></div><canvas class="m-staff" id="m-st" role="img" aria-label="${esc(k+': '+n.map(nmo).join(', '))}"></canvas></div>
    <div class="m-box"><div class="m-row" style="margin-bottom:6px"><h3 class="m-pl">Count the half steps</h3><span class="m-sp"></span><button class="btn hot" data-a="hear">Hear it</button></div><div class="m-lad">${range(0,top).map(i=>{const m=this.root+i;return `<div class="m-pad ${rec.steps.includes(i)?'on':NN[m%12][1]?'b':''}">${NN[m%12]}</div>`}).join('')}</div>
      <div class="m-gaps"><div style="width:${50/(top+1)}%"></div>${gaps.map(g=>`<div style="width:${100*g/(top+1)}%"><div class="m-gap"><span>${g}${g>2?' steps':''}</span></div></div>`).join('')}</div>
      <p>${esc(rec.feel)}</p>${rec.prod?`<p><b>In FL Studio:</b> ${esc(rec.prod)}</p>`:''}</div></div>
    <div class="m-rack">${range(0,3).map(i=>{const x=this.slots[i],l=x&&esc(this.nameOf(...x));return `<div class="m-cell ${x?'f':''}">${x?`<button class="m-slot" data-a="slot:${i}" title="Remove" aria-label="Slot ${i+1}: ${l}. Press to remove">${l}</button>`:`<span class="m-slot e">slot ${i+1}</span>`}<div class="m-leds">${'<i></i>'.repeat(4)}</div></div>`}).join('')}</div>
    <div class="m-row"><button class="btn" data-a="add">Add to loop</button><button class="btn ${this.loop?'hot':''}" data-a="loop" ${this.slots.length?'':'disabled'}>${this.loop?'Stop':'Loop with garage beat'}</button>
      <button class="btn" data-a="preset">Gymnopédie: Gmaj7 / Dmaj7</button></div>`);
    staff('#m-st',n);if(!noArm)this.arm()},
  start(){this.loop=true;const c=this.slots.map(s=>this.notes(...s));let h=null,was=-2;withSnd(s=>h=s.loop(c,{bpm:132}));loopF(()=>{const b=h&&this.loop?h.beat():-1,n=b<0?-1:Math.floor(b)%(c.length*4);const L=$$('.m-leds i');if(n!==was||n>=0&&L[n]&&!L[n].className){was=n;L.forEach((e,i)=>e.className=i===n?'now':'')}});api.say('The beat runs at 132 beats per minute, garage speed. Press stop when you want me to listen again.','happy')},
  stop(){this.loop=false;sndReq++;quiet();cancelAnimationFrame(raf)},
  act(a,v){
    if(a==='root'){this.root=+v;this.render()}
    if(a==='rec'){this.rid=v;this.render()}
    if(a==='hear'){this.render();const n=this.notes(),g=[...n.map(m=>[m]),n];withSnd(s=>s.play(seqSteps(g,1).map((x,i)=>(i===n.length&&x.notes.forEach(o=>o.d=4),x)),{bpm:150,style:'plain'}))}
    if(a==='add'){if(this.slots.length>3){api.say('All four slots are full. Press a slot to clear it.','oops');return ui('wrong')}this.slots.push([this.root,this.r()]);ui('ok');this.changed()}
    if(a==='slot'){this.slots.splice(+v,1);ui('back');this.changed()}
    if(a==='loop'){this.loop?this.stop():this.start();this.render()}
    if(a==='preset'){const m=bySteps('0,4,7,11')||this.r();this.slots=[[55,m],[50,m],[55,m],[50,m]];this.root=55;this.rid=m.id;this.start();this.render()}},
  changed(){if(this.loop)this.slots.length?this.start():this.stop();this.render()}};

/* ---------- note blitz ---------- */
let pieceNotes=null;
const pool=c=>{pieceNotes=pieceNotes||[...new Set(build(WHOLE,'LR').flatMap(s=>s.notes.map(n=>n.m)))].sort((a,b)=>a-b);return pieceNotes.filter(m=>c==='both'||(c==='treble'?m>=60:m<60))};
const blitz={clef:'treble',on:false,
  enter(){this.on=false;api.showKeys(true);api.keys({range:[36,84],targets:[],good:[],bad:[],demo:[]});this.intro()},
  exit(){this.on=false},
  bk(){return 'blitz-'+this.clef},
  intro(){const b=best()[this.bk()]||0;draw(`<div class="m-mid"><h2 class="m-pl">How many notes can you read in 60 seconds?</h2>
    <p style="max-width:52ch">A note shows up on the staff. Find it on your Casio. These are only notes from Gymnopédie, including F# and C#.</p>
    ${radios('clef',[['treble','Treble (right hand)'],['bass','Bass (left hand)'],['both','Both']],this.clef,'data-auto')}
    <button class="btn hot" data-a="go">Start the clock</button><p>${b?`Your best here: <b>${b}</b>`:'No score here yet.'}</p></div>`);},
  act(a,v){if(a==='clef'){this.clef=v;this.intro()}if(a==='go')this.go();if(a==='menu')this.intro();if(a==='quit')this.end()},
  go(){Object.assign(this,{on:true,score:0,streak:0,top:0,hit:0,miss:0,log:{},last:0,t0:performance.now()});
    Promise.resolve(api.ensureAudio()).catch(()=>{});
    const p=pool(this.clef);this.rg=this.clef==='treble'?[59,84]:this.clef==='bass'?[36,60]:[36,84];this.p=p;
    draw(`<div class="m-hud"><span>Score <b id="m-sc">0</b></span><span>Streak <b id="m-sk">0</b></span><span>Best <b>${best()[this.bk()]||0}</b></span><span class="m-sp"></span><span><b id="m-tm">60</b> s</span><button class="btn" data-a="quit">Stop</button></div>
    <div class="m-bar" id="m-br"><i></i></div><div class="m-box" style="flex:1;display:flex;flex-direction:column;justify-content:center"><canvas class="m-staff" id="m-st" style="flex:1 1 90px;height:0;min-height:90px;max-width:460px;margin:0 auto"></canvas></div><div class="m-hint" id="m-hi" aria-live="polite">Play this note.</div>`);
    if(document.activeElement)document.activeElement.blur();
    api.say('Go!','happy');this.next();
    loopF(now=>{if(!this.on)return;const l=Math.max(0,60-(now-this.t0)/1000);$('#m-tm').textContent=Math.ceil(l);$('#m-br i').style.transform=`scaleX(${l/60})`;$('#m-br').classList.toggle('low',l<10);if(!l)this.end()})},
  next(){if(!this.on)return;let m;const T=api.S.trouble||{},slow=this.p.filter(m=>T[m]>0).sort((a,b)=>T[b]-T[a]).slice(0,5);
    do{m=slow.length&&Math.random()<.3?slow[Math.random()*slow.length|0]:this.p[Math.random()*this.p.length|0]}while(m===this.last&&Math.random()<.98);
    this.last=this.m=m;this.bad=0;this.at=performance.now();const s=seq,at=this.at;
    api.keys({range:this.rg,targets:[],good:[],bad:[]});staff('#m-st',[m],{clef:this.clef});
    api.want([m],r=>{if(s!==seq||!this.on||at!==this.at)return;r.ok?this.good():r.wrong&&this.wrong(r.wrong[0])})},
  good(){const m=this.m,ms=performance.now()-this.at,g=this.log[m]||(this.log[m]={n:0,ms:0,bad:0});g.n++;g.ms+=ms;g.bad+=this.bad?1:0;
    if(!this.bad){this.streak++;this.hit++}this.top=Math.max(this.top,this.streak);const pts=this.bad?4:10+Math.min(10,this.streak-1);this.score+=pts;
    $('#m-sc').textContent=this.score;const k=$('#m-sk');k.textContent=this.streak;k.classList.remove('m-pop');void k.offsetWidth;k.classList.add('m-pop');
    $('#m-hi').textContent=`${nm(m)}. ${this.bad?'Found it':ms<1200?'Quick':'Yes'}, +${pts}`;api.keys({good:[m],bad:[],targets:[]});this.at=0;later(()=>this.next(),260)},
  wrong(w){const m=this.m,d=m-w;if(!this.bad){this.miss++;const T=api.S.trouble||(api.S.trouble={});T[m]=(T[m]||0)+1}this.bad++;this.streak=0;$('#m-sk').textContent='0';
    const show=this.bad>1;$('#m-hi').textContent=d%12===0&&d?`That is ${nm(w)}, the right name in the wrong place. Go ${Math.abs(d)/12} octave${Math.abs(d)>12?'s':''} ${d>0?'higher (right)':'lower (left)'}.`:`That was ${nmo(w)}. Go ${d>0?'higher, to the right':'lower, to the left'}${show?`: it is ${nmo(m)}`:Math.abs(d)<3?', just a step':Math.abs(d)>7?', a big jump':''}.`;
    api.keys({bad:[w],targets:show?[{m,h:m<60?'L':'R',f:null,show:true}]:[]});later(()=>this.on&&api.keys({bad:[]}),600)},
  end(){if(!this.on)return;this.on=false;api.want(null);cancelAnimationFrame(raf);
    const n=this.hit+this.miss,acc=n?Math.round(100*this.hit/n):0,old=best()[this.bk()]||0,rec=this.score>old;if(rec)best()[this.bk()]=this.score;
    const c=Math.floor(this.hit/4);if(n)logRun('blitz',acc);if(c)api.coin(c);api.save();ui(rec?'fanfare':'star');
    const slow=Object.entries(this.log).map(([m,g])=>({m:+m,s:g.ms/g.n/1000})).sort((a,b)=>b.s-a.s).slice(0,4);
    api.keys({range:this.rg,good:[],bad:[],targets:slow.map(x=>({m:x.m,h:x.m<60?'L':'R',f:null,show:true}))});
    draw(`<div class="m-col2"><div class="m-mid"><p>${rec?'New best score':'Score'}</p><div class="m-big">${this.score}</div><p>${this.hit} of ${n} right first time${n?` (${acc}%)`:''}. Longest streak ${this.top}.${c?` You earned ${c} coin${c>1?'s':''}.`:''}</p>
      <div class="m-row"><button class="btn hot" data-a="go" data-focus>Play again</button><button class="btn" data-a="menu">Change staff</button></div></div>
      <div class="m-box"><h3 class="m-pl">${slow.length?'Your slowest notes':'No notes played'}</h3>${slow.length?slow.map(x=>`<p><b>${esc(nmo(x.m))}</b>, ${x.s.toFixed(1)} s. It is ${spot(x.m)}.</p>`).join('')+'<p class="m-sub">They are marked on the keyboard below. Play each one three times while looking at the name, then go again.</p>':'<p>If I did not hear you, check the mic or USB cable in settings.</p>'}</div></div>`,'go');
    api.say(slow.length?`${nm(slow[0].m)} took you the longest. Say where it sits, out loud, then play it.`:'I did not hear any notes that time.',slow.length?'happy':'oops')}};

/* ---------- ear test ---------- */
const QS=[{k:'major',s:[0,4,7]},{k:'minor',s:[0,3,7]},{k:'maj7',s:[0,4,7,11]},{k:'m7',s:[0,3,7,10]}];
const DIFF={'major,minor':'Only the middle note moves. Major puts it 4 half steps above the root, minor puts it 3. That one key makes minor sound darker.',
 'maj7,major':'Same three notes, but maj7 adds one more, 1 half step below the octave. It rubs against the root, which gives the hazy Satie sound.',
 'm7,minor':'Same three notes, but m7 adds one more, 2 half steps below the octave. It softens the sadness.',
 'm7,maj7':'Two notes move. Maj7 has a bright middle note (4) and a top note 1 half step below the octave. In m7 both sit a half step lower (3 and 10).',
 'm7,major':'Major is three notes with a bright middle. The m7 has a lower middle note and an extra note on top.',
 'maj7,minor':'Minor is three notes with a low middle. The maj7 has a higher middle note and an extra note on top that shimmers.'};
const ear={
  enter(){Object.assign(this,{lv:Math.min(3,Math.max(1,+best().earLevel||1)),streak:0,n:0,ok:0,q:null,ans:null,started:false});api.showKeys(true);api.keys({range:[48,76],targets:[],good:[],bad:[],demo:[]});this.render();},
  exit(){this.log()},log(){if(this.n>=5){logRun('ear',Math.round(100*this.ok/this.n));api.save()}this.n=this.ok=0},
  notes(k=this.q.k,r=this.q.r){return QS.find(q=>q.k===k).s.map(s=>r+s)},
  play(k){const n=this.notes(k),g=[n,...n.map(m=>[m])];withSnd(s=>s.play([{t:0,notes:n.map(m=>({m,t:0,d:3,h:'R',f:null}))},...seqSteps(g.slice(1),1).map(x=>({...x,t:x.t+3}))],{bpm:110,style:'plain'}))},
  next(){let q;do{q={k:QS[Math.random()*(this.lv+1)|0].k,r:52+(Math.random()*10|0)}}while(this.q&&q.r===this.q.r);this.q=q;this.ans=null;this.started=true;api.keys({targets:[],good:[],bad:[]});this.render('replay');this.play()},
  act(a,v){if(a==='start'||a==='next')this.next();if(a==='replay'&&this.q)this.play();if(a==='hear')this.play(v);if(a==='ans')this.answer(v)},
  key(e){if(e.repeat)return false;const i='1234'.indexOf(e.key);if(i>=0&&e.key.length===1){if(this.q&&!this.ans&&i<=this.lv)this.answer(QS[i].k);return true}
    if((e.key==='r'||e.key==='R')&&this.q){this.play();return true}return false},
  answer(k){if(!this.q||this.ans)return;this.ans=k;this.n++;const ok=k===this.q.k,n=this.notes();
    if(ok){this.ok++;this.streak++;const nw=this.lv<3&&this.streak>=5;const b=best();if(this.streak>(b.ear||0))b.ear=this.streak;api.keys({good:n,bad:[]});
      if(this.streak%3===0)api.coin(1);if(nw){this.lv++;this.streak=0;b.earLevel=this.lv;api.say(`Five in a row. Now ${QS[this.lv].k} joins in, on key ${this.lv+1}.`,'happy')}else api.say(this.q.k[0]==='m'&&this.q.k[1]==='a'?'Yes. The middle note sits 4 half steps above the root.':'Yes. The middle note sits 3 half steps above the root.','happy');
      this.render('next');const q=this.q;if(!nw)later(()=>{if(this.q===q)this.next()},1500)}
    else{this.streak=0;const w=this.notes(k);api.keys({good:[],bad:w.filter(m=>!n.includes(m)),targets:n.map(m=>({m,h:'R',f:null,show:true}))});api.say(`That was ${this.q.k}. Listen to both and compare.`,'oops');this.render('next')}
    api.save()},
  render(f){if(!this.started)return draw(`<div class="m-mid"><h2 class="m-pl">Can you hear what kind of chord it is?</h2><p style="max-width:54ch">${this.lv===1?'Start with major and minor. Get five in a row and maj7 joins in, then m7.':`You have unlocked ${QS.slice(0,this.lv+1).map(q=>q.k).join(', ')}.`} I play the chord, then its notes one by one.</p><button class="btn hot" data-a="start" data-focus>Play the first chord</button></div>`);
    const miss=this.ans&&this.ans!==this.q.k,done=!!this.ans;
    draw(`<div class="m-hud"><span>Streak <b>${this.streak}</b></span><span>Best <b>${+best().ear||0}</b></span><span class="m-sp"></span><span>${this.lv<3?`${5-this.streak} more in a row adds ${QS[this.lv+1].k}`:'All four chords are in play'}</span></div>
    <div class="m-mid"><div class="m-row" style="justify-content:center"><button class="btn ${done?'':'hot'}" data-a="replay" data-focus>Hear it again (R)</button>${done?`<button class="btn hot" data-a="next">Next chord</button>`:''}</div>
    <div class="m-ans">${QS.map((q,i)=>`<button class="btn ${done&&q.k===this.q.k?'yes':done&&q.k===this.ans?'no':''}" data-a="ans:${q.k}" ${i>this.lv||done?'disabled':''} ${done&&(q.k===this.q.k||q.k===this.ans)?'style="opacity:1"':''}>${i+1}. ${q.k}</button>`).join('')}</div>
    ${miss?`<div class="m-box" style="text-align:left;width:100%"><h3 class="m-pl">It was ${this.q.k}, not ${this.ans}</h3><p>${DIFF[[this.q.k,this.ans].sort().join()]}</p><div class="m-row" style="margin-top:7px"><button class="btn" data-a="hear:${this.q.k}">Hear ${this.q.k}</button><button class="btn" data-a="hear:${this.ans}">Hear ${this.ans}</button></div></div>`
    :done?`<h2 class="m-pl">${NN[this.q.r%12]} ${this.q.k}</h2><p>${this.notes().map(nm).join(', ')}</p>`:'<p>Major sounds open and bright. Minor sounds darker. Which is this?</p>'}</div>`,f)}};

/* ---------- free play ---------- */
const free={
  enter(){Object.assign(this,{h:[],sig:null,cand:'',since:0,done:''});api.showKeys(true);api.keys({range:[36,95],targets:[],good:[],bad:[],demo:[]});
    draw(`<div class="m-col2"><div class="m-box" style="display:flex"><canvas class="m-staff" id="m-st" style="flex:1;min-width:0;height:auto;min-height:110px;align-self:stretch;contain:size"></canvas></div><div class="m-mid m-box" aria-live="polite"><div class="m-big" id="m-cn"></div><p id="m-cs"></p></div></div><div><h3 class="m-pl">Your last chords</h3><div class="m-hist" id="m-h"></div></div>`);
    this.hist();this.show([]);loopF(n=>this.tick(n))},
  tick(now){const h=[...new Set(api.heard()||[])].map(Number).sort((a,b)=>a-b),s=h.join();if(s!==this.sig){this.sig=s;this.show(h)}
    const c=h.length>2?chordName(h):'';if(!h.length)this.done='';if(c!==this.cand){this.cand=c;this.since=now}
    if(c&&c!==this.done&&now-this.since>180){this.done=c;this.h.push({c,n:h});this.h=this.h.slice(-8);this.hist()}},
  show(h){staff('#m-st',h);const c=h.length>2?chordName(h):'';
    $('#m-cn').textContent=c||(h.length?h.map(nm).filter((x,i,a)=>a.indexOf(x)===i).join(' '):'Play something');
    $('#m-cs').textContent=c?h.map(nmo).join(', '):h.length>2?'No common name for this one. That can still sound good.':h.length===2?`${h[1]-h[0]} half steps apart. Add a third note for a chord.`:h.length?'One note so far.':'Hold three or more keys and the chord name shows up here.'},
  hist(){$('#m-h').innerHTML=range(0,7).map(i=>this.h[i]?`<button class="m-slot" data-a="re:${i}" title="${esc(this.h[i].n.map(nmo).join(', '))}" aria-label="Replay ${esc(this.h[i].c)}">${esc(this.h[i].c)}</button>`:`<span class="m-slot e"></span>`).join('')},
  act(a,v){if(a==='re'){const x=this.h[+v];if(x){withSnd(s=>s.play([{t:0,notes:x.n.map(m=>({m,t:0,d:3,h:'R',f:null}))}],{bpm:100,style:'plain'}));api.keys({demo:x.n});later(()=>api.keys({demo:[]}),1500);api.say(`${x.c}: ${x.n.map(nmo).join(', ')}.`,'happy')}}}};

/* ---------- jukebox ---------- */
const SECS=[['whole','Whole piece','both times through',WHOLE],['a','The sway','bars 1 to 4, Gmaj7 and Dmaj7',range(1,4)],['b','First melody','bars 5 to 12',range(5,12)],['c','Melody turns dark','bars 13 to 21',range(13,21)],['d','Middle','bars 22 to 31, over a low D',range(22,31)],['e','First ending','bars 32 to 39, lands on D major',range(32,39)],['f','Last ending','bars 40 to 47, lands on D minor',range(40,47)]];
const juke={sec:'whole',style:'plain',on:false,
  enter(){this.on=false;api.showKeys(true);api.keys({range:[36,84],targets:[],good:[],bad:[],demo:[]});this.render();},
  exit(){this.on=false},
  render(){draw(`<div class="m-row">${radios('style',[['plain','Piano'],['garage','Garage remix']],this.style)}<span class="m-sp"></span><button class="btn hot" data-a="play" data-focus>${this.on?'Stop':'Play'}</button></div>
    <div class="m-box m-deck"><div class="m-disc ${this.on?'m-spin':''}"></div><div style="min-width:0"><div class="m-row" style="justify-content:space-between;flex-wrap:nowrap"><div class="m-big" id="m-ch" style="font-size:36px">${esc(SECS.find(s=>s[0]===this.sec)[1])}</div><div id="m-nx" style="text-align:right"></div></div>
      <div class="m-wave" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="m-pb">${this.wave().map(h=>`<i style="height:${h}%"></i>`).join('')}</div></div></div>
    <div class="m-list">${SECS.map(s=>`<button class="m-tab" aria-pressed="${s[0]===this.sec}" data-a="sec:${s[0]}">${s[1]}<small>${s[2]}</small></button>`).join('')}</div>`)},
  act(a,v){if(a==='style'){this.style=v;this.on?this.play():this.render()}if(a==='sec'){this.sec=v;this.play()}if(a==='play')this.on?this.stop():this.play()},
  /* one bar of the waveform per slice of time: taller where more notes ring and the tune is higher */
  wave(){const ord=SECS.find(s=>s[0]===this.sec)[3],end=ord.length*3,N=72,v=Array(N).fill(0);build(ord,'LR').forEach(s=>s.notes.forEach(n=>{const e=n.h==='R'?1+(n.m-60)/14:.55;for(let i=Math.floor(s.t/end*N);i<Math.min(N,(s.t+n.d)/end*N);i++)v[i]+=e*(.45+.55*Math.exp(-(i*end/N-s.t)))}));const mx=Math.max(...v);return v.map(x=>Math.round(12+88*x/mx))},
  stop(){this.on=false;sndReq++;quiet();cancelAnimationFrame(raf);api.keys({demo:[]});if(root)this.render()},
  play(){const ord=SECS.find(s=>s[0]===this.sec)[3],st=build(ord,'LR'),end=ord.length*3,id=this.run=(this.run||0)+1;this.on=true;this.render();let sig='',bar=-1,wv=-1,h=null;
    const demo=new Map();st.forEach(s=>s.notes.forEach(n=>{const k=Math.floor(s.t/3);for(let i=k;i<=Math.floor((s.t+n.d-.01)/3);i++)(demo.get(i)||demo.set(i,[]).get(i)).push([s.t,s.t+n.d*.94,n.m])}));
    withSnd(s=>h=s.play(st,{bpm:this.style==='garage'?132:84,style:this.style,onEnd:()=>{if(cur&&this.on&&id===this.run&&root&&$('#m-pb'))this.stop()}}));
    loopF(()=>{if(!h||!this.on||id!==this.run)return;const b=h.beat();if(b==null||b<0)return;const ix=Math.min(ord.length-1,Math.floor(b/3)),d=(demo.get(ix)||[]).filter(x=>x[0]<=b&&b<x[1]).map(x=>x[2]),k=d.join();
      if(k!==sig){sig=k;api.keys({demo:d})}const p=Math.min(1,b/end);const at=Math.min(71,Math.floor(p*72));if(at!==wv){wv=at;$$('#m-pb i').forEach((e,i)=>e.className=i<at?'d':i===at?'h':'')}
      if(ix!==bar){bar=ix;$('#m-pb').setAttribute('aria-valuenow',Math.round(p*100));$('#m-ch').textContent=BARS[ord[ix]][2];const nx=ord.slice(ix+1,ix+4).map(x=>BARS[x][2]);$('#m-nx').innerHTML=`Bar ${ix+1} of ${ord.length}<br>${nx.length?'Next: '+esc(nx.join(', ')):'Last bar'}`}})}};

/* ---------- report card ---------- */
const nOf=id=>{const s=(api.S.stars||{})[id];return typeof s==='number'?s:s&&s.n||0};
function dayStreak(){const d=[...new Set(api.S.days||[])].sort(),p=x=>{const [y,m,q]=x.split('-').map(Number);return Date.UTC(y,m-1,q)/864e5},n=new Date(),t=Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())/864e5;
  if(!d.length||t-p(d[d.length-1])>1)return 0;let c=1;for(let i=d.length-1;i>0&&p(d[i])-p(d[i-1])===1;i--)c++;return c}
function heat(tr){const lo=36,hi=84,mx=Math.max(1,...Object.values(tr)),W=range(lo,hi).filter(m=>!NN[m%12][1]),w=100/W.length;
  const mix=v=>{const a=[255,244,224],b=[226,72,45];return `rgb(${a.map((x,i)=>Math.round(x+(b[i]-x)*v))})`},v=m=>tr[m]?.25+.75*tr[m]/mx:0;let i=0;
  return `<div class="m-heat" role="img" aria-label="Keys you miss most">${range(lo,hi).map(m=>{const t=tr[m]?` title="${nmo(m)}: missed ${Math.max(1,Math.round(tr[m]))}"`:'';if(!NN[m%12][1]){i++;return `<div class="w"${t} style="${v(m)?'background:'+mix(v(m)):''}"></div>`}return `<div class="k"${t} style="left:${i*w-w*.32}%;width:${w*.64}%;${v(m)?'background:'+mix(v(m)):''}"></div>`}).join('')}</div>`}
const report={
  enter(){api.showKeys(false);const S=api.S,st=ST(),got=st.reduce((a,s)=>a+nOf(s.id),0),nx=(typeof nextStage==='function'&&st.find(s=>s.id===nextStage(S)))||st.find(s=>!nOf(s.id))||[...st].sort((a,b)=>nOf(a.id)-nOf(b.id))[0],
    runs=(S.hist||[]).map(h=>({...h,v:clampPct(h.acc!=null?h.acc:h.pct)})).filter(h=>h.v!=null).slice(-10),tr=Object.fromEntries(Object.entries(S.trouble||{}).filter(([m,c])=>c>0&&m>=36&&m<=84)),top=Object.entries(tr).sort((a,b)=>b[1]-a[1]).slice(0,3),d=dayStreak();
    const nxb=nx?`<button class="btn hot" data-a="stage:${esc(nx.id)}" data-focus>Go to ${esc(nx.title||nx.name||'the next stage')}</button>`:'<button class="btn hot" data-a="map" data-focus>Go to the stages</button>';this.nx=nx;
    if(!got&&!runs.length)draw(`<div class="m-mid"><div class="m-ic" style="width:96px;height:96px">${pic('lantern')}</div><h2>Your report card is blank</h2><p style="max-width:48ch">Finish one stage and it fills up with lanterns, accuracy and the notes that trip you up. The first one takes a couple of minutes.</p>${nxb}</div>`);
    else{const avg=runs.length?Math.round(runs.reduce((a,r)=>a+r.v,0)/runs.length):0;draw(`<div class="m-row"><span class="m-ic" style="width:38px;height:38px">${pic('lantern')}</span><div class="m-hud"><span><b>${got}</b> of ${st.length*3} lanterns</span><span><b>${d}</b> day${d===1?'':'s'} in a row</span></div><span class="m-sp"></span>${nxb}</div>
      <div class="m-col2"><div class="m-box m-grow"><h3 class="m-pl">Accuracy, last ${runs.length||''} run${runs.length===1?'':'s'}</h3>${runs.length?`<div class="m-bars">${runs.map(r=>`<div title="${esc(r.id||r.mode)}"><span>${Math.round(r.v)}</span><i style="height:${r.v*.74}%"></i></div>`).join('')}</div><p style="margin-top:6px">Percent right, newest on the right. The average is ${avg}.</p>`:'<p>No runs yet. Play a stage to start the chart.</p>'}</div>
      <div class="m-box m-grow"><h3 class="m-pl">Notes that trip you up</h3>${heat(tr)}<p style="margin-top:6px">${top.length?'Most missed: '+top.map(([m,c])=>`<b>${nmo(+m)}</b> (${Math.max(1,Math.round(c))})`).join(', ')+'. Redder keys get missed more.':'None so far. Keys turn red here when you miss them.'}</p>${top.length?'<button class="btn" data-a="blitz" style="margin-top:7px">Drill them in Note blitz</button>':''}</div></div>`)}},
  act(a,v){ui('ok');if(a==='stage')api.go('talk',v);if(a==='map')api.go('lessons');if(a==='blitz')api.go('blitz')}};

/* ---------- sticker shop ---------- */
const GOODS=[['plant','Desk plant',10,'Thrives on slow waltzes.'],['poster','Tour poster',15,'Paris, 1888.'],['turntable','Turntable',20,'For the garage remix.'],['lava','Lava lamp',30,'Moves at Satie speed.'],['disco','Disco ball',45,'Lights up the classroom.'],['cat','Studio cat',60,'Sits on the warm amp.']];
const shop={draft:null,pick:'',
  enter(){api.showKeys(false);this.pick=CLOSET.on(api.S);this.draft=null;this.render()},
  tabs(){const T=[['fits','Outfits'],['swim','Swimwear'],['home','Comfy'],...(typeof WARDROBE!=='undefined'&&api.S.set.studio3d!==false?[['mix','Mix and match']]:[]),['room','Studio decor']];if(!T.some(t=>t[0]===CLOSET.tab))CLOSET.tab='fits';
    return `<div class="m-row m-tabs">${T.map(([k,n])=>`<button class="btn ${CLOSET.tab===k?'hot':''}" data-a="tab:${k}" aria-pressed="${CLOSET.tab===k}">${n}</button>`).join('')}<span class="m-sp"></span>${typeof LIFE!=='undefined'&&api.S.set.studio3d!==false?'<button class="btn" data-a="visit">See her in her room</button>':''}</div>`},
  render(){const t=this.tabs();draw(t+(CLOSET.tab==='room'?this.decor():`<div class="m-closet">${CLOSET.tab==='mix'?this.mixer():this.fits()}</div>`))},
  /* left side: her in whatever you are trying on, with one main button */
  mirror(o,btn){const u=CLOSET.thumb(o,true);return `<aside class="m-mirror">${u?`<img src="${u}" alt="Marlowe in ${esc(o.name)}">`:''}<h2>${esc(o.name)}</h2><p class="m-sub">${esc(o.blurb||'')}</p>${btn}</aside>`},
  fits(){const S=api.S,tb={swim:'kit',home:'home'}[CLOSET.tab]||'',L=CLOSET.list(S).filter(x=>((/^(kit|home):/.exec(x.id)||[])[1]||'')===tb),now=CLOSET.on(S),o=L.find(x=>x.id===this.pick)||L.find(x=>x.id===now)||L[0],c=S.coins||0,on=o.id===now,sh=o.own?0:Math.max(0,o.price-c);this.pick=o.id;
    const b=`<button class="btn ${on||sh?'':'hot'}" data-a="wear" ${on||sh?'disabled':''}>${on?'Wearing it now':o.own?'Wear this':sh?`${sh} more coin${sh===1?'':'s'} to go`:`Buy and wear, ${o.price} coins`}</button>${o.look?`<button class="btn" data-a="edit">${/^(kit|my):/.test(o.id)?'Start a mix from this':'Change this mix'}</button>${/^mix:/.test(o.id)?'<button class="btn" data-a="drop">Delete this mix</button>':o.id==='custom'?'<button class="btn" data-a="keep">Save this mix</button>':''}`:''}`;
    return this.mirror(o,b)+`<div class="m-fits">${L.map(x=>{const u=CLOSET.thumb(x);return `<button class="m-fit ${x.id===o.id?'sel':''} ${x.own?'':'lock'}" data-a="try:${esc(x.id)}" aria-pressed="${x.id===o.id}" ${x.id===o.id?'data-focus':''}>${u?`<img src="${u}" alt="">`:''}<b>${esc(x.name)}</b><small>${x.id===now?'Wearing':x.mine?'Your own':x.own?'Yours':x.price+' coins'}</small></button>`}).join('')}</div>`},
  look(){const W=WARDROBE,L={...(this.draft||api.S.set.look||{})};for(const k of ['top','topLen','sleeve','bottom','bottomLen','legs','shoes','extra'])if(W[k]&&W[k].length&&!W[k].some(o=>o.id===L[k]))L[k]=W[k][0].id;const c=W.colours||[];['c1','c2','c3'].forEach((k,i)=>{if(c.length&&!c.some(o=>o.id===L[k]))L[k]=c[i*3%c.length].id});return typeof lookFits==='function'?lookFits(L):L},
  mixer(){const W=WARDROBE,S=api.S,L=this.draft=this.look(),on=S.set.outfit==='custom'&&CLOSET.same(L,S.set.look),kept=(S.set.looks||[]).some(l=>CLOSET.same(l,L)),
      N={top:'Top',topLen:'Top length',sleeve:'Sleeves',bottom:'Bottom',bottomLen:'Bottom length',legs:'Legs',shoes:'Shoes',extra:'Extra'},C={c1:'Top color',c2:'Bottom color',c3:'Shoes and extras'};
    return this.mirror({name:CLOSET.nameOf(L),look:L,blurb:'Every piece is free. Nothing changes on her until you press Wear this.'},`<button class="btn ${on?'':'hot'}" data-a="mix:wear" ${on?'disabled':''}>${on?'Wearing it now':'Wear this'}</button><button class="btn" data-a="mix:keep" ${kept?'disabled':''}>${kept?'Saved in Outfits':'Save to Outfits'}</button><button class="btn" data-a="mix:random">Surprise me</button>`)+
      `<div class="m-box m-mixer">${Object.keys(N).filter(k=>(W[k]||[]).length).map(k=>`<div class="m-opt"><span>${N[k]}</span><span class="m-row" style="gap:6px;flex-wrap:nowrap"><button class="btn" data-a="mix:${k}:-1" aria-label="Previous ${N[k].toLowerCase()}">&lt;</button><b style="min-width:150px;text-align:center">${esc((W[k].find(o=>o.id===L[k])||W[k][0]).name)}</b><button class="btn" data-a="mix:${k}:1" aria-label="Next ${N[k].toLowerCase()}">&gt;</button></span></div>`).join('')}
      ${(W.colours||[]).length?Object.keys(C).map(k=>`<div class="m-opt"><span>${C[k]}</span><span class="m-row" style="gap:4px">${W.colours.map(c=>`<button class="m-sw" data-a="mix:${k}:${esc(c.id)}" aria-label="${C[k]}: ${esc(c.name)}" title="${esc(c.name)}" aria-pressed="${L[k]===c.id}" style="width:28px;height:28px;padding:0;cursor:pointer;border-image:none;clip-path:none;box-shadow:none;border-radius:6px;border:3px solid ${L[k]===c.id?'#fff4e0':'#120c26'};background:${esc(c.hex)}"></button>`).join('')}</span></div>`).join(''):''}</div>`},
  mix(k,v){const W=WARDROBE,S=api.S,rnd=a=>a[Math.floor(Math.random()*a.length)].id;let L=this.look();
    if(k==='wear'){S.set.look={...L};S.set.outfit='custom';api.save();api.say('Oh, nice. I would have found this eventually, at the bottom of a crate.','happy')}
    else if(k==='keep'){const r=CLOSET.keep(S,L);if(r==='full'){ui('wrong');return api.say('Eight mixes is all the rail can hold. Delete one in Outfits first.','oops')}api.save();api.say('Hung up. It is in Outfits now, with the rest.','happy')}
    else if(k==='random'){for(const x of ['top','topLen','sleeve','bottom','bottomLen','legs','shoes','extra'])if((W[x]||[]).length)L[x]=rnd(W[x]);for(const x of ['c1','c2','c3'])if((W.colours||[]).length)L[x]=rnd(W.colours)}
    else if(/^c\d$/.test(k))L[k]=v;
    else{const a=W[k],n=a.length;let i=a.findIndex(o=>o.id===L[k]);/* skip choices this look cannot wear */
      for(let t=0;t<n;t++){i=(i+ +v+n)%n;const M={...L,[k]:a[i].id},F=typeof lookFits==='function'?lookFits(M):M;if(F[k]===a[i].id){L=F;break}}}
    this.draft=typeof lookFits==='function'?lookFits(L):L;ui('ok');this.render()},
  decor(){const S=api.S,own=S.owned||(S.owned=[]),on=S.on||(S.on=[]),c=S.coins||0;
    return `<div class="m-row"><p class="m-sub">Things for the classroom studio, where you take lessons.</p><span class="m-sp"></span><span>${own.filter(i=>GOODS.some(g=>g[0]===i)).length} of ${GOODS.length} collected</span></div><div class="m-shop">${GOODS.map(([id,n,p,t],i)=>{const o=own.includes(id),u=on.includes(id);
      return `<div class="m-box m-item ${u?'up':''}"><span class="m-ic">${pic(id)}</span><div style="min-width:0"><h3>${n}</h3><p class="m-sub">${t}</p><button class="btn ${o?u?'':'hot':c>=p?'hot':''}" data-a="${o?'tog':'buy'}:${id}" ${i?'':'data-focus'}>${o?u?'Put away':'Put up':`Buy, ${p}`}</button></div></div>`}).join('')}</div>`},
  act(a,id){const S=api.S;
    if(a==='tab'){CLOSET.tab=id;ui('ok');this.render();const m=$('.m-in');if(m)m.parentNode.scrollTop=0;return}
    if(a==='visit')return api.go('room');
    if(a==='mix'){const [k,...v]=id.split(':');return this.mix(k,v.length?v.join(':'):null)}
    if(a==='try'){this.pick=id;ui('ok');return this.render()}
    if(a==='edit'){const o=CLOSET.list(S).find(o=>o.id===this.pick);this.draft={...o.look};CLOSET.tab='mix';ui('ok');return this.render()}
    if(a==='drop'){CLOSET.drop(S,+this.pick.split(':')[1]);this.pick='';api.save();ui('back');return this.render()}
    if(a==='keep'){if(CLOSET.keep(S,S.set.look)==='full'){ui('wrong');return api.say('Eight mixes is all the rail can hold. Delete one first.','oops')}this.pick=CLOSET.on(S);api.save();ui('ok');return this.render()}
    if(a==='wear'){const r=CLOSET.wear(S,this.pick);if(!r.ok){ui('wrong');return}ui('ok');if(r.bought)api.coin(0);api.save();api.say(r.bought?`${r.o.name}. For me? I am never taking it off. Until laundry.`:`${r.o.name}. Good. I can still reach the faders in it.`,'happy');return this.render()}
    const g=GOODS.find(x=>x[0]===id);if(!g)return;
    if(a==='buy'){if((S.coins||0)<g[2]){ui('wrong');const n=g[2]-(S.coins||0);api.say(`You need ${n} more coin${n===1?'':'s'} for the ${g[1].toLowerCase()}. A round of Note blitz pays a few.`,'oops');return}
      if(S.owned.includes(id))return;S.coins-=g[2];S.owned.push(id);S.on.push(id);api.say(`The ${g[1].toLowerCase()} is up in the classroom.`,'happy');api.coin(0)}
    else{const i=S.on.indexOf(id);i<0?S.on.push(id):S.on.splice(i,1);ui(i<0?'ok':'back')}
    api.save();this.render();const b=$$('[data-a]').find(e=>e.dataset.a==='tog:'+id);if(b)b.focus()}};

/* ---------- settings ---------- */
const settings={
  enter(){this.ask=false;api.showKeys(true);this.st='';this.render();let last=0,ck=0;loopF(n=>{if(n-last<500)return;last=n;const qs=$('#m-stu');if(qs){if(n-ck>4000){ck=n;Studio.check()}if(qs.textContent!==Studio.status)qs.textContent=Studio.status}const s=this.stat();if(s!==this.st){this.st=s;const e=$('#m-ms');if(e)e.innerHTML=s}const q=$('#m-nat');if(q&&typeof Natural!=='undefined'){const x=Natural.state;q.textContent=x==='ready'?'Ready. The voice runs on this Mac and nothing is sent anywhere.':x==='loading'?`Downloading her voice, once only: ${Math.round(Natural.mb)} MB so far (${Math.round(Natural.pct*100)}%). She uses a Mac voice until it is done.`:x==='failed'?'The voice could not be downloaded. Check your internet connection, then choose Natural again.':'Choose Natural again to download the voice, about 90 MB, once.'}});},
  stat(){let a='',b='';try{a=api.midiStatus();b=api.micStatus()}catch(e){}return `<p><b>USB:</b> ${esc(a||'not connected')}</p><p><b>Mic:</b> ${esc(b||'off')}</p>`},
  render(f){const s=api.S.set||(api.S.set={}),oo=[['on','On'],['off','Off']],y=v=>v?'on':'off',
    row=(l,k,o,v)=>`<div class="m-opt"><span>${l}</span>${radios(k,o,v).replace('data-focus','')}</div>`;
    draw(`<div class="m-set"><div><div class="m-box" style="display:grid;gap:7px">${row('Teacher voice','voice',oo,y(s.voice))}${s.voice?row('Voice type','voiceKind',[...(typeof Natural!=='undefined'&&Natural.allowed()?[['studio','Realistic'],['natural','Natural']]:[]),['mac','Mac voice'],['claude','Claude'],['babble','Babble']],voice.kindNow?voice.kindNow():'claude')+(voice.kindNow&&voice.kindNow()==='studio'?row('Which voice','studioVoice',Studio.voices,s.studioVoice||'warm')+'<p class="m-sub" id="m-stu"></p>':voice.kindNow&&voice.kindNow()==='natural'?row('Which voice','naturalVoice',Natural.voices,s.naturalVoice||'bf_emma')+'<p class="m-sub" id="m-nat"></p>':voice.kindNow&&voice.kindNow()==='babble'?row('Pitch','babblePitch',[['low','Low'],['mid','Middle'],['high','High']],s.babblePitch||'mid'):voice.kindNow&&voice.kindNow()==='mac'?(voice.mac().length?row('Which voice','macVoice',voice.mac().slice(0,4).map(v=>[v.name,v.name.replace(/\s*\(.*$/,'').replace(/^(Google|Microsoft) /,'').slice(0,14)]),s.macVoice||voice.mac()[0].name):'<p class="m-sub">This browser has no voices installed, so she babbles instead.</p>'):row('Which voice','voiceName',[['buttery','Buttery'],['airy','Airy'],['glassy','Glassy'],['rounded','Rounded']],s.voiceName||'buttery'))+row('Speaking speed','voiceRate',[['slow','Slow'],['normal','Normal'],['quick','Quick']],s.voiceRate||'normal'):''}${row('Metronome tick','tick',oo,y(s.tick))}${row('Notation strip','notation',oo,y(s.notation!==false))}${row('Key names','labels',[['all','All'],['c','Only C'],['none','None']],s.labels||'all')}
      ${row('Show me the keys','hints',[['auto','Auto'],['always','Always'],['never','Never']],s.hints||'auto')}<p class="m-sub">${{auto:'Auto shows the keys the first time, then only after a mistake. Pulling a note from memory makes it stick better than copying a lit key.',always:'The keys are always lit. Good for a first look, but you remember less when you copy.',never:'No lit keys at all. You read the notes and find them yourself.'}[s.hints||'auto']}</p></div>
      <div class="m-box">${this.ask?`<h3 class="m-pl">Erase everything you earned?</h3><p>Lanterns, coins, stickers and scores go back to zero. This cannot be undone. Settings go back to default too.</p><div class="m-row" style="margin-top:7px"><button class="btn hot" data-a="keep">Keep my progress</button><button class="btn" data-a="wipe">Erase progress</button></div>`:'<div class="m-opt"><span>Start over from zero</span><button class="btn" data-a="ask">Reset progress</button></div>'}</div></div><div><div class="m-box"><h3 class="m-pl">Connection</h3><div id="m-ms">${this.st=this.stat()}</div><ol><li>Run a USB cable from the port on the back of the Casio to your Mac. Newer Macs need a USB-C adapter.</li><li>Turn the Casio on.</li><li>Open this page in Chrome. Safari cannot read USB keyboards.</li><li>Choose Allow when Chrome asks about MIDI devices.</li></ol><p style="margin-top:5px">No cable? Turn on the mic at the top of the window and put the Mac close to the Casio's speakers.</p></div></div></div></div>`,f);
    if(this.ask){const e=$('[data-a=keep]');e&&e.scrollIntoView({block:'nearest'})}},
  act(a,v){const s=api.S.set;
    if(a==='voice'){s.voice=v==='on';api.setVoice(s.voice)}else if(a==='tick'||a==='notation')s[a]=v==='on';else if(a==='labels'||a==='hints'){s[a]=v}else if(['voiceName','voiceRate','voiceKind','babblePitch','macVoice','naturalVoice','studioVoice'].includes(a)){s[a]=v;if(a==='voiceKind'&&v==='natural'&&typeof Natural!=='undefined')Natural.load().then(ok=>{if(ok&&voice.kindNow()==='natural')voice.say('There we go. That is much better. Hello.')});if(typeof voice!=='undefined')voice.say('Evening. This is Marlowe, on Night School FM. Bass on one, chord on two.')}
    else if(a==='ask'){this.ask=true;ui('ok');return this.render('keep')}else if(a==='keep'){this.ask=false;ui('back');return this.render('ask')}
    else if(a==='wipe'){this.ask=false;if(api.reset)return api.reset();Object.assign(api.S,{coins:0,stars:{},best:{},owned:[],on:[],hist:[],trouble:{},days:[]});api.coin(0);api.save();ui('back');api.say('All cleared. A fresh page.','happy');return this.render('ask')}
    ui('ok');api.save();this.render()}};

return{lab:mode('Chord Lab',lab),blitz:mode('Note Blitz',blitz),ear:mode('Ear Test',ear),free:mode('Free Play',free),juke:mode('Jukebox',juke),report:mode('Report Card',report),shop:mode('Wardrobe and Shop',shop),settings:mode('Settings',settings)};
})();
