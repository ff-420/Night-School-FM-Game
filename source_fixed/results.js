/* ---------- Results: grading, the save file, what to practise next, and the results screen ----------
   Globals: grade recordRun nextStage nextStageWhy dailyMix drillPlan resultView. Needs core.js (build, BARS, nmo); STAGES is read only when called.
   dt is milliseconds from the beat: negative = early, positive = late. pct is a percentage (100 = full tempo). */
const rPct=p=>{const v=+p||0;return v>0&&v<=2?v*100:v};
const rOk=(run,i)=>{const r=run.res&&run.res[i];return !!r&&!r.missed&&(run.mode==='beat'||!r.tries)};
const rShow=a=>Math.floor((a||0)*100+1e-6);
const rList=v=>v==null?[]:Array.isArray(v)?v:[v];
const rStages=()=>typeof STAGES!=='undefined'?STAGES:[];

/* A step (one thing to strike: a note or a whole chord) counts once. Steps never reached count as missed. */
function grade(run){
  const steps=run.steps||[],n=steps.length,beat=run.mode==='beat',by=new Map(),dts=[];let ok=0,c=0,combo=0;
  steps.forEach((s,i)=>{const good=rOk(run,i),r=(run.res&&run.res[i])||{missed:true};
    by.has(s.bar)||by.set(s.bar,{bar:s.bar,notes:0,misses:0,w:0});const b=by.get(s.bar);b.notes++;
    if(good){ok++;c++;combo=Math.max(combo,c)}else{c=0;b.misses++;b.w+=(r.missed?1:0)+Math.min(5,r.tries||0)}
    if(typeof r.dt==='number'&&isFinite(r.dt))dts.push(r.dt)});
  let worst=null;for(const b of by.values())if(b.misses&&(!worst||b.misses>worst.misses||(b.misses===worst.misses&&(b.w>worst.w||(b.w===worst.w&&b.misses/b.notes>worst.misses/worst.notes)))))worst=b;
  const at=p=>n>0&&ok*100>=p*n,stars=!beat?(at(80)?1:0):rPct(run.pct)>=90&&at(85)?3:at(80)?2:0;
  return {stars,acc:n?ok/n:0,letter:at(97)?'S':at(90)?'A':at(80)?'B':at(65)?'C':'D',worstBar:worst?worst.bar:null,
    coins:n?Math.round(10*ok/n)+stars*10:0,avgOffsetMs:dts.length?Math.round(dts.reduce((a,b)=>a+b,0)/dts.length):0,
    longestCombo:typeof run.maxCombo==='number'?run.maxCombo:combo,byBar:[...by.values()].map(({bar,notes,misses})=>({bar,notes,misses}))};
}

const rDay=t=>{const d=new Date(t),p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
/* whole calendar days between two moments, local time, safe across clock changes */
const rDaysBetween=(a,b)=>{const m=t=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5};return Math.max(0,m(b)-m(a))};

/* Drills (run.drill or stage.drill) earn coins and update trouble notes, but never light a stage's lanterns. */
function recordRun(S,run,g,now=Date.now()){
  const st=run.stage||{},id=st.id,drill=!!(run.drill||st.drill)||id==null;
  S.coins=(+S.coins||0)+g.coins;
  S.stars=S.stars||{};S.hist=Array.isArray(S.hist)?S.hist:[];S.trouble=S.trouble||{};S.days=Array.isArray(S.days)?S.days:[];
  if(!drill){const o=S.stars[id]||{};S.stars[id]={...o,n:Math.max(o.n||0,g.stars),acc:Math.max(o.acc||0,g.acc),last:now};
    const sc=+run.score||0;if(S.best==null)S.best={};
    if(typeof S.best==='number')S.best=Math.max(S.best,sc);else if(typeof S.best==='object')S.best[id]=Math.max(+S.best[id]||0,sc);
    S.hist.push({t:now,id,mode:run.mode,acc:g.acc,pct:rPct(run.pct)});if(S.hist.length>200)S.hist.splice(0,S.hist.length-200)}
  /* trouble notes: +1 for each time a wanted note went wrong, -1 when a whole run goes by with it always right */
  const bad={},seen=new Set(),hit=m=>{bad[m]=(bad[m]||0)+1};
  if(run.misses&&run.misses.length)run.misses.forEach(x=>{if(x.kind==='late'||x.kind==='early')return;const h=rList(x.heard),w=rList(x.want),left=w.filter(m=>!h.includes(m));(left.length?left:w).forEach(hit)});
  (run.steps||[]).forEach((s,i)=>s.notes.forEach(k=>{if(run.res&&run.res[i])seen.add(k.m);if(!(run.misses&&run.misses.length)&&!rOk(run,i))hit(k.m)}));
  for(const m in bad)S.trouble[m]=(S.trouble[m]||0)+bad[m];
  for(const m of seen)if(!bad[m]&&S.trouble[m]){S.trouble[m]--;if(S.trouble[m]<=0)delete S.trouble[m]}
  const d=rDay(now);if(!S.days.includes(d))S.days.push(d);
  return S;
}

const rN=(S,id)=>(S.stars&&S.stars[id]&&S.stars[id].n)||0;
/* how well it goes lately: mean accuracy of the last 3 runs, else the saved best */
const rRecent=(S,id)=>{const h=(S.hist||[]).filter(x=>x.id===id).slice(-3);return h.length?h.reduce((a,x)=>a+x.acc,0)/h.length:((S.stars||{})[id]||{}).acc||0};
/* {stage, kind:'new'|'raise'|'polish', goal: lanterns to aim for, mode} */
function nextStageWhy(S){
  const A=rStages();if(!A.length)return null;const i=A.findIndex(s=>rN(S,s.id)<1);
  if(i>=0){const back=A.slice(0,Math.max(0,i-2)).filter(s=>rN(S,s.id)===1);
    if(back.length){const st=back.reduce((a,b)=>rRecent(S,b.id)<rRecent(S,a.id)?b:a);return {stage:st,kind:'raise',goal:2,mode:'beat'}}
    return {stage:A[i],kind:'new',goal:1,mode:'learn'}}
  const last=s=>((S.stars[s.id]||{}).last)||0;
  const st=A.slice().sort((a,b)=>rN(S,a.id)-rN(S,b.id)||rRecent(S,a.id)-rRecent(S,b.id)||last(a)-last(b))[0];
  return {stage:st,kind:'polish',goal:Math.min(3,rN(S,st.id)+1),mode:'beat'};
}
/* the recommended stage's id */
function nextStage(S){const w=nextStageWhy(S);return w&&w.stage.id}

const rBars=st=>st.order||st.bars||[];
/* custom stages list [[names, beats, fingers, hand], ...] instead of bars */
const rSteps=st=>{try{return st.custom?st.custom.map(c=>({notes:c[0].map(n=>({m:toMidi(n)}))})):typeof st.steps==='function'?st.steps():Array.isArray(st.steps)?st.steps:build(rBars(st),st.hands||'LR',st.part)}catch(e){return []}};
function dailyMix(S,now=Date.now()){
  const A=rStages().filter(s=>rN(S,s.id)>=1);if(A.length<2)return [];
  const T=S.trouble||{};
  const w=A.map((s,i)=>{const o=S.stars[s.id],days=o.last?rDaysBetween(o.last,now):7,st=rSteps(s);
    const tr=st.length?st.reduce((a,x)=>a+Math.min(5,Math.max(0,...x.notes.map(k=>T[k.m]||0))),0)/st.length:0;
    /* the gap you can leave grows with the lanterns: about 1, 3, then 7 days */
    const due=Math.min(3,days/[1,1,3,7][Math.min(3,o.n)]);
    return {id:s.id,i,v:due+(1-rRecent(S,s.id))*4+tr*.5}});
  return w.sort((a,b)=>b.v-a.v||a.i-b.i).slice(0,3).map(x=>x.id);
}

/* bars = [bar before, worst bar, bar after] as they fall in this run. `steps` is build(bars) trimmed to
   the one note leading in, the bar itself, and the first thing struck after it; from/to are its first and last beat. */
function drillPlan(run,g,bar=g&&g.worstBar){
  if(bar==null||(run.stage&&run.stage.custom))return null;const steps=run.steps||[],st=run.stage||{},miss={};
  steps.forEach((s,i)=>{if(s.bar===bar)miss[s.ix]=(miss[s.ix]||0)+(rOk(run,i)?0:1)});
  const ks=Object.keys(miss).map(Number);if(!ks.length)return null;const ix=ks.reduce((a,b)=>miss[b]>miss[a]?b:a);
  const pre=steps.filter(s=>s.ix===ix-1).pop(),post=steps.find(s=>s.ix===ix+1);
  const bars=[pre&&pre.bar,bar,post&&post.bar].filter(b=>b!=null),k=pre?1:0;
  const hs=new Set(steps.flatMap(s=>s.notes.map(n=>n.h))),hands=st.hands||(hs.has('L')?'L':'')+(hs.has('R')?'R':'');
  const all=build(bars,hands,st.part),lead=all.filter(s=>s.ix<k).pop(),core=all.filter(s=>s.ix===k),after=all.find(s=>s.ix>k);
  const cut=[lead,...core,after].filter(Boolean),p=rPct(run.pct);
  return {bars,hands,part:st.part,pct:run.mode==='beat'&&p&&p<=60?Math.max(40,p-15):60,need:3,title:'Bar '+bar+', three times clean',bar,
    steps:cut,from:cut.length?cut[0].t:0,to:cut.length?cut[cut.length-1].t:0};
}

/* ---------- The results screen: a dusk rooftop, a step sequencer and an LED tuner ---------- */
const R_CSS=`
.panel:has(>.r-root){background:#1c1636;padding:12px 14px 14px}
.r-root{width:100%;height:100%;min-height:100%;container-type:inline-size;background:#1c1636;color:#fff4e0;font:500 15px/1.3 system-ui,sans-serif;text-align:left}
.r-root *{box-sizing:border-box}
.r-grid{min-height:100%;height:100%;display:flex;flex-direction:column;gap:10px}
.r-pix{font-family:'Pixelify Sans',ui-monospace,monospace;font-weight:700}
/* chord plate: ink rim, coloured band, dark face, corners cut */
.r-plate{--k:8px;--rim:#7a68b8;position:relative;isolation:isolate;padding:9px 15px 10px}
.r-plate::before,.r-plate::after,.r-pad::before,.r-pad::after{content:"";position:absolute;z-index:-1;clip-path:polygon(var(--k) 0,calc(100% - var(--k)) 0,100% var(--k),100% calc(100% - var(--k)),calc(100% - var(--k)) 100%,var(--k) 100%,0 calc(100% - var(--k)),0 var(--k))}
.r-plate::before{inset:0;background:linear-gradient(var(--rim),var(--rim)) 3px 3px/calc(100% - 6px) calc(100% - 6px) no-repeat #120c26}
.r-plate::after{inset:6px;background:#2d2458;--k:5px}
/* scene */
.r-scene{position:relative;flex:3 1 172px;min-height:172px;max-height:430px;container-type:size;border:3px solid #120c26;background:#26195a;overflow:hidden}
.r-sky{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
.r-in{position:absolute;inset:0;display:grid;grid-template-columns:minmax(min-content,1fr) auto minmax(min-content,1fr);gap:8px;padding:10px;align-items:stretch}
.r-l,.r-r{display:flex;flex-direction:column;justify-content:space-between;gap:8px;align-items:flex-start;min-width:0}.r-r{align-items:flex-end}
.r-h{font-size:20px;line-height:1.1;margin:0;overflow-wrap:anywhere}
.r-mode{font-size:14px;margin:3px 0 0;color:#cfc4f2}
.r-mid{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:4px}
.r-lans{display:flex;gap:min(3cqw,22px)}
.r-lan{height:min(58cqh,14cqw,190px);aspect-ratio:16/22;display:block;overflow:visible}
.r-lan.r-on{filter:drop-shadow(0 0 10px rgba(255,190,70,.75))}
.r-goal{font-size:14px;background:#120c26;padding:3px 9px;text-align:center}
.r-anim .r-lit{animation:r-light .45s steps(5) both;animation-delay:calc(.35s + var(--i)*.5s)}
.r-anim .r-lan.r-on{animation:r-hop .3s steps(4) both,r-warm .45s steps(5) both;animation-delay:calc(.35s + var(--i)*.5s)}
@keyframes r-light{from{opacity:0}}@keyframes r-warm{from{filter:none}}@keyframes r-hop{50%{transform:translateY(-5px)}}
.r-acc{--rim:#4fd96b;display:flex;align-items:center;gap:10px}
.r-acc.r-low{--rim:#ffcc3d}
.r-big{font-size:clamp(44px,25cqh,76px);line-height:.95;font-variant-numeric:tabular-nums;color:#fff4e0;text-shadow:0 3px 0 #120c26}
.r-big small{font-size:.5em}
.r-letter{font:700 28px/1 ui-monospace,Menlo,monospace;color:#120c26;background:#ffcc3d;padding:5px 9px 6px;box-shadow:inset 0 3px 0 #ffe89a,inset 0 -4px 0 #c98f1c,0 0 0 3px #120c26}
.r-what{font-size:14px;color:#cfc4f2;margin-top:3px}
.r-nums{display:flex;gap:16px;margin:0}
.r-nums dt{font-size:14px;color:#cfc4f2}.r-nums dd{margin:0;font-weight:700;font-size:18px;line-height:1.15;font-variant-numeric:tabular-nums}
.r-nums .r-coin dd{color:#ffcc3d}
/* step sequencer */
.r-seq{flex:2 1 auto;display:flex;flex-direction:column;gap:7px}
.r-t{font-size:17px;line-height:1.1;margin:0;display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;align-items:center}
.r-key{font:500 14px/1.2 system-ui,sans-serif;display:flex;gap:12px;color:#e6dcff}
.r-key i{display:inline-block;width:11px;height:11px;margin-right:5px;vertical-align:-1px;background:var(--c);box-shadow:0 0 6px var(--c)}
.r-s0{--c:#4fd96b;--hi:#a5f5ae;--lo:#23873e}.r-s1{--c:#ffcc3d;--hi:#fff0a8;--lo:#bd831a}.r-s2{--c:#f0573b;--hi:#ffab8f;--lo:#a32a16}
.r-strip{flex:1 1 auto;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));grid-auto-rows:minmax(var(--ph,50px),1fr);gap:6px;--n:var(--n0);background:#120c26;padding:6px;max-height:calc(var(--rows)*200px)}
.r-four{display:grid;grid-template-columns:repeat(var(--q,4),minmax(0,1fr));gap:4px;padding:4px;background:#2d2458}
.r-four:nth-child(even){background:#3b2f70}
.r-pad{--k:6px;appearance:none;background:none;border:0;margin:0;padding:0 0 3px;position:relative;isolation:isolate;min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;color:#120c26;font:800 17px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;filter:drop-shadow(0 0 4px color-mix(in srgb,var(--c) 60%,transparent))}
.r-pad::before{inset:0;background:#120c26}
.r-pad::after{inset:2px;--k:5px;background:linear-gradient(var(--hi) 0 4px,var(--c) 4px calc(100% - 6px),var(--lo) calc(100% - 6px))}
.r-pad.r-worst::before{background:#fff4e0}.r-pad.r-worst::after{inset:3px}
.r-pips{display:flex;gap:3px;height:6px}.r-pips b{width:6px;height:6px;background:#120c26}
.r-many .r-strip{--ph:34px;gap:4px;padding:4px;max-height:calc(var(--rows)*74px)}.r-many .r-four{padding:3px;gap:3px}
.r-many .r-pad{font-size:15px;--k:5px}.r-many .r-pips{display:none}
button.r-pad{cursor:pointer}button.r-pad:hover{filter:drop-shadow(0 0 7px var(--c)) brightness(1.12)}button.r-pad:active{transform:translateY(2px)}
.r-root button:focus-visible{outline:3px solid #7cc0ff;outline-offset:1px}
/* LED tuner */
.r-meter{flex:none;background:#2d2458;border:3px solid #120c26;padding:7px 10px 8px}
.r-row{display:flex;align-items:center;gap:10px;font-size:14px}
.r-leds{flex:1;display:flex;align-items:center;gap:2px;height:30px;background:#120c26;padding:0 6px}
.r-leds i{flex:1;height:14px;background:var(--c);opacity:var(--o)}
.r-leds i.r-mark{height:20px}
.r-leds i.r-now{height:26px;opacity:1;background:linear-gradient(var(--c),#fff4e0 35% 65%,var(--c));box-shadow:0 0 5px 1px var(--c),0 0 14px 3px var(--c);position:relative;z-index:1}
.r-anim .r-leds i.r-now{animation:r-blink .6s steps(2) 2 both .2s}@keyframes r-blink{from{opacity:.15}}
.r-read{margin:6px 0 0}
.r-note{flex:none;background:#3b2f70;border:3px solid #120c26;padding:7px 12px}.r-note p{margin:0}.r-note p+p{margin-top:4px}
.r-btns{flex:none;display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}
.r-btns .btn{white-space:nowrap}
.r-btns .r-ask{margin-right:auto}
/* narrow and short: everything tighter. narrow and tall: plates in the corners, big lanterns across the middle */
.r-short .r-scene{flex-basis:148px;min-height:148px}.r-short .r-in{padding:8px 9px}.r-short .r-h{font-size:18px}.r-short .r-nums{gap:13px;padding-block:7px 8px}
.r-short .r-many .r-strip{--n:var(--ns);--rows:var(--sr);--ph:29px;gap:3px;padding:3px}.r-short .r-many .r-four{padding:1px;gap:2px}.r-short .r-many .r-pad{font-size:14px;letter-spacing:-.03em;--k:3px}.r-short .r-many .r-pad::before{inset:0}.r-short .r-many .r-pad::after{inset:1px;--k:3px}.r-short .r-many .r-pad.r-worst::after{inset:2px}
.r-short .r-t{font-size:16px}
.r-tall .r-in{grid-template-columns:1fr 1fr;grid-template-rows:auto minmax(0,1fr) auto;padding:12px}.r-tall .r-l,.r-tall .r-r{display:contents}
.r-tall .r-l>*,.r-tall .r-r>*{align-self:start;justify-self:start}.r-tall .r-r>*{justify-self:end}.r-tall .r-mid{grid-area:2/1/3/3;justify-content:center}
.r-tall .r-l>:last-child{grid-area:3/1}.r-tall .r-r>:last-child{grid-area:3/2;align-self:end}.r-tall .r-r>:first-child{grid-area:1/2}
.r-tall .r-strip{--n:var(--nt);--rows:var(--tr)}.r-tall .r-lan{height:min(calc(100cqh - 176px),26cqw,230px)}.r-tall .r-lans{gap:28px}.r-tall .r-big{font-size:52px}.r-tall .r-pad{font-size:20px}.r-tall .r-many .r-pad{font-size:16px}
@container (min-width:900px){
 .r-in{padding:14px 18px}.r-h{font-size:27px}.r-strip{--n:var(--w);--rows:var(--wr)}.r-pad{font-size:21px}.r-many .r-pad{font-size:17px}.r-lan{height:min(62cqh,190px)}.r-nums{gap:24px}.r-nums dd{font-size:22px}
 .r-meter{display:grid;grid-template-columns:3fr 2fr;gap:16px;align-items:center}.r-read{margin:0;font-size:16px}
}
@container (max-width:560px){.r-grid{height:auto}.r-scene{flex:none;height:290px}.r-in{grid-template-columns:1fr 1fr}.r-mid{grid-column:1/-1;grid-row:2}.r-l,.r-r{justify-content:flex-start}.r-l .r-plate+.r-plate{display:none}.r-many .r-strip{--n:2;max-height:none}}
@media (prefers-reduced-motion:reduce){.r-anim .r-lit,.r-anim .r-lan.r-on,.r-anim .r-leds i.r-now{animation:none}}`;
const rEl=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
/* a paper lantern on a 16x22 pixel grid */
function rLantern(i,on){
  const k='#120c26',r=(x,y,w,h,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  const body=(a,b,c)=>r(3,5,10,12,a)+r(2,7,12,8,a)+r(3,8,10,1,c)+r(3,11,10,1,c)+r(3,14,10,1,c)+r(6,7,4,8,b);
  return `<svg class="r-lan${on?' r-on':''}" style="--i:${i}" viewBox="0 0 16 22" shape-rendering="crispEdges" aria-hidden="true">`+
    r(7,0,2,3,k)+r(4,3,8,2,k)+r(2,4,12,14,k)+r(1,6,14,10,k)+r(4,17,8,2,k)+r(7,19,2,3,on?'#e2482d':k)+body('#3b2f70','#51428f','#2d2458')+
    (on?`<g class="r-lit">${body('#ffcc3d','#fff4e0','#f08a3c')}</g>`:'')+'</svg>';
}
/* the highway's dusk, cut to a strip: ordered dither, tower blocks, and signal arcs from an aerial in the middle */
function rSky(cv,W,H,lit){
  const P=3,w=Math.max(8,Math.ceil(W/P)),h=Math.max(8,Math.ceil(H/P));cv.width=w;cv.height=h;const q=cv.getContext('2d'),im=q.createImageData(w,h);
  const pal=[[20,16,52],[38,26,84],[74,36,112],[132,48,122],[204,74,104],[246,128,82],[255,188,104]],bay=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=Math.min(1,y/(h*.95))**1.25*(pal.length-1.01),b=Math.floor(v),p=pal[b+((v-b)>(bay[(y&3)*4+(x&3)]+.5)/16?1:0)];im.data.set([p[0],p[1],p[2],255],(y*w+x)*4)}
  q.putImageData(im,0,0);let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  q.fillStyle='#fff3d6';for(let i=0;i<w*.2;i++){q.globalAlpha=.4+.6*rnd();q.fillRect(rnd()*w|0,rnd()*h*.45|0,1,1)}q.globalAlpha=1;
  const cx=w/2|0,ay=h*.2|0,px=(x,y)=>q.fillRect(Math.round(x),Math.round(y),1,1);
  /* one more arc for each lantern lit */
  for(let j=0;j<2+lit;j++){const r=h*(.13+j*.1);q.fillStyle='#4fd96b';q.globalAlpha=.95-j*.15;for(let a=-.55;a<=.55;a+=.5/r)for(const e of [0,1])px(cx+(r+e)*Math.cos(a),ay+(r+e)*Math.sin(a)),px(cx-(r+e)*Math.cos(a),ay+(r+e)*Math.sin(a))}q.globalAlpha=1;
  const tower=(x,y,tw,col,on,win)=>{x|=0;y|=0;tw|=0;q.fillStyle=col;q.fillRect(x,y,tw,h-y);q.fillRect(x+2,y-2,Math.max(2,tw*.4|0),2);
    for(let r=y+3;r<h;r+=win+2)for(let c=x+2;c<x+tw-win;c+=win+2)if(rnd()<on){q.fillStyle=rnd()<.75?'#ffcf5e':rnd()<.5?'#ff8f5a':'#8fe3e0';q.globalAlpha=.55+.45*rnd();q.fillRect(c,r,win,win>1?win-1:1);q.globalAlpha=1}};
  for(let x=-3;x<w;){const tw=7+rnd()*11;tower(x,h*(.52+rnd()*.22),tw,'#6b2c6c',.1,1);x+=tw+rnd()*3}
  for(let x=-6;x<w;){const tw=12+rnd()*14;tower(x,h*(.64+rnd()*.24),tw,'#3d2160',.26,1);x+=tw+2+rnd()*9}
  for(const g of [-1,1])for(let j=0;j<3;j++){const tw=w*.07+rnd()*5;tower(g<0?-4+j*tw*1.12:w+4-(j+1)*tw*1.12,h*(.62+j*.1+rnd()*.08),tw,'#22163f',.4,2)}
  q.fillStyle='#1b1430';q.fillRect(0,h-3,w,3);
  for(let y=ay;y<h;y++){const d=1+(y-ay)/(h-ay)*6|0;px(cx-d,y);px(cx+d,y);if(y%4===0)q.fillRect(cx-d,y,2*d,1);else px(cx-d+(y%4)/2*d,y)}
  q.fillStyle='#ff5a45';q.fillRect(cx-1,ay-2,3,3);
}
/* plain words for the timing. The average alone can hide notes scattered on both sides, so the spread is read too. */
function rTiming(dts,avg){
  const a=Math.abs(avg),sp=dts.reduce((s,d)=>s+Math.abs(d-avg),0)/(dts.length||1),side=avg<0?'early':'late';
  if(a<25&&sp<45)return 'Right on the beat, and steady.';
  if(a<25)return `Centred on the beat, but notes land about ${Math.round(sp)} ms to either side. Count out loud to even them out.`;
  const how=a<60?'A touch':a<110?'A bit':'Well';
  return `${how} ${side}: about ${Math.round(a)} ms ${avg<0?'before':'after'} the beat. `+(sp>=70?'It also varies from note to note, so try a slower tempo.':avg<0?'Wait for the click, then let the key go down.':'Get your fingers over the next keys sooner.');
}
const rGoal=(run,g)=>g.stars>=3?'All three lanterns lit':g.stars===2?'Third lantern: 90% tempo, 85% hit':g.stars===1?'Second lantern: play with the beat, 80% hit':run.mode==='beat'?'Two lanterns at 80% hit':'First lantern at 80% first try';
const rShown=typeof WeakSet!=='undefined'?new WeakSet():null;

/* askState: nothing or 'idle' | 'busy' | 'done' | 'error' | 'off', or {state, text, label}; text is shown in a coach box.
   lines are drawn only with showLines: the core speaks them in its own strip. */
function resultView(panel,{g,run,lines=[],showLines,onAgain,onDrill,onBeat,onNext,onAsk,askState,onDrillBar}){
  if(!document.getElementById('r-css')){const s=rEl('style');s.id='r-css';s.textContent=R_CSS;document.head.appendChild(s)}
  /* drawn again for the same run (say, when a coach answer arrives): lanterns stay lit instead of replaying */
  const fresh=!rShown||!rShown.has(run);if(rShown)rShown.add(run);
  const st=run.stage||{},beat=run.mode==='beat',root=rEl('div','r-root'+(fresh?' r-anim':'')),grid=rEl('div','r-grid'),pct=Math.round(rPct(run.pct));

  const scene=rEl('div','r-scene'),sky=rEl('canvas','r-sky'),inn=rEl('div','r-in'),L=rEl('div','r-l'),M=rEl('div','r-mid'),Rr=rEl('div','r-r');sky.setAttribute('aria-hidden','true');
  const head=rEl('div','r-plate');head.append(rEl('h2','r-h r-pix',st.title||st.name||'Results'),rEl('p','r-mode',beat?'With the beat':'Learn mode'));
  const dl=rEl('dl','r-nums r-plate');[['Tempo',beat&&pct?pct+'%':'Free'],['Combo',g.longestCombo],['Coins','+'+g.coins]].forEach(([a,b],i)=>{const d=rEl('div',i===2?'r-coin':'');d.append(rEl('dt','',a),rEl('dd','',b));dl.append(d)});
  L.append(head,dl);
  const lans=rEl('div','r-lans');lans.setAttribute('role','img');lans.setAttribute('aria-label',g.stars+' of 3 lanterns lit');lans.innerHTML=[0,1,2].map(i=>rLantern(i,i<g.stars)).join('');M.append(lans);
  const acc=rEl('div','r-plate r-acc'+(g.stars?'':' r-low')),num=rEl('div'),big=rEl('div','r-big r-pix',rShow(g.acc));big.append(rEl('small','','%'));num.append(big,rEl('div','r-what',beat?'notes hit':'right first try'));
  const let_=rEl('div','r-letter',g.letter);let_.setAttribute('role','img');let_.setAttribute('aria-label','Grade '+g.letter);acc.append(num,let_);
  Rr.append(acc,rEl('div','r-goal',rGoal(run,g)));inn.append(L,M,Rr);scene.append(sky,inn);grid.append(scene);

  const n=g.byBar.length,many=n>16,gr=Math.max(1,Math.ceil(n/4)),nar=Math.min(4,gr),ns=Math.min(6,Math.ceil(gr/Math.ceil(gr/6))),wide=many?Math.min(8,Math.ceil(gr/Math.ceil(gr/8))):nar;
  const bs=rEl('section','r-seq'+(many?' r-many':'')),h=rEl('h3','r-t r-pix'),key=rEl('span','r-key');
  bs.style.cssText=`--ns:${ns};--sr:${Math.ceil(gr/ns)};--rows:${Math.ceil(gr/nar)};--wr:${Math.ceil(gr/wide)}`;
  h.append(rEl('span','',onDrillBar?'Tap a bar to drill it':st.custom?'Part by part':'Bar by bar'));
  [['r-s0','clean'],['r-s1','1 miss'],['r-s2','2 or more']].forEach(([c,t])=>{const s=rEl('span',c);s.append(rEl('i'),t);key.append(s)});h.append(key);
  const tl=many?nar:Math.min(2,gr)===1?1:gr>2?2:gr,strip=rEl('div','r-strip');bs.style.setProperty('--nt',tl);bs.style.setProperty('--tr',Math.ceil(gr/tl));strip.style.setProperty('--w',wide);strip.style.setProperty('--n0',nar);let four;
  g.byBar.forEach((b,i)=>{if(i%4===0){four=rEl('div','r-four');if(n<4)four.style.setProperty('--q',n);strip.append(four)}
    const e=rEl(onDrillBar?'button':'div',`r-pad r-s${Math.min(2,b.misses)}${b.bar===g.worstBar?' r-worst':''}`);
    const say=`${st.custom?'Part':'Bar'} ${b.bar}: ${b.misses?b.misses+' of '+b.notes+' missed':'clean'}`;e.title=say;e.setAttribute('aria-label',say+(onDrillBar?'. Drill it':''));
    if(onDrillBar){e.type='button';e.onclick=()=>onDrillBar(b.bar)}else e.setAttribute('role','img');
    e.append(rEl('span','',b.bar));if(b.misses){const p=rEl('span','r-pips');for(let i=0;i<Math.min(4,b.misses);i++)p.append(rEl('b'));e.append(p)}four.append(e)});
  bs.append(h,strip);grid.append(bs);

  const dts=(run.res||[]).map(r=>r&&r.dt).filter(d=>typeof d==='number'&&isFinite(d));
  if(beat&&dts.length){
    /* 41 LEDs, 12 ms each, centre = on the beat. Dim ones show where single notes fell; the bright one is the average. */
    const N=41,at=d=>Math.max(0,Math.min(N-1,Math.round(d/12)+20)),cnt=Array(N).fill(0);dts.forEach(d=>cnt[at(d)]++);const top=Math.max(...cnt);
    const t=rEl('section','r-meter'),row=rEl('div','r-row'),leds=rEl('div','r-leds'),read=rTiming(dts,g.avgOffsetMs);leds.setAttribute('role','img');leds.setAttribute('aria-label','Timing: '+read);
    for(let i=0;i<N;i++){const o=Math.abs(i-20)*12,e=rEl('i',(o<=48?'r-s0':o<=120?'r-s1':'r-s2')+(i===20?' r-mark':'')+(i===at(g.avgOffsetMs)?' r-now':''));e.style.setProperty('--o',cnt[i]?.4+.35*cnt[i]/top:.16);leds.append(e)}
    row.append(rEl('span','','Early'),leds,rEl('span','','Late'));t.append(row,rEl('p','r-read',read));grid.append(t)}

  const ask=askState&&typeof askState==='object'?askState:{state:askState},busy=ask.state==='busy'||ask.state==='loading';
  const say=[...(showLines?lines:[]),ask.text].filter(Boolean);
  if(say.length){const c=rEl('section','r-note');c.setAttribute('aria-live','polite');say.forEach(l=>c.append(rEl('p','',l)));grid.append(c)}

  const btns=rEl('div','r-btns'),hot=g.stars>0&&onNext?'next':onDrill?'drill':'again';
  const add=(id,label,fn,cls='')=>{if(!fn)return;const b=rEl('button','btn '+cls+(id===hot?' hot':''),label);b.type='button';b.onclick=()=>fn();btns.append(b);return b};
  if(ask.state!=='off'){const a=add('ask',ask.label||(busy?'Asking...':ask.state==='error'?'Try asking again':ask.state==='done'?'Ask again':'Ask the coach'),onAsk,'r-ask');if(a&&busy)a.disabled=true}
  add('again','Again',onAgain);add('drill',g.worstBar!=null?'Drill bar '+g.worstBar:'Drill',onDrill);add('beat','With the beat',onBeat);add('next','Next',onNext);
  grid.append(btns);root.append(grid);panel.replaceChildren(root);
  const paint=()=>{const nw=root.clientWidth<900,sh=root.clientHeight<520;root.classList.toggle('r-short',nw&&sh);root.classList.toggle('r-tall',nw&&!sh&&root.clientWidth>560);
    const w=scene.clientWidth,h=scene.clientHeight;if(w&&h)rSky(sky,w,h,g.stars)};paint();
  if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(paint);ro.observe(scene);ro.observe(root)};
  return root;
}
