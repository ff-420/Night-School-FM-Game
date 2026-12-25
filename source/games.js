/* ---------- Minigames: same contract as MODES, plus {blurb, skill, icon}. Plug in with Object.assign(MODES,GAMES) and ICONS[id]=GAMES[id].icon ---------- */
const GAMES=(()=>{
const V=['echo','jump','defend','builder'].map(v=>`[data-view=${v}]`).join(),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const CSS=`#game:is(${V}){--coach:88px;
 #stage{background:linear-gradient(var(--ink),var(--ink)) 0 84px/100% 4px no-repeat,var(--dusk) 0 24px/12px 60px repeat-x,#120c26}#scene{display:none}
 #hud{display:grid;top:10px;left:12px;right:12px;grid-template-columns:64px minmax(0,1fr)}#face{grid-area:1/1;width:64px;height:64px}
 #quip:not(:empty){grid-area:1/2;justify-self:stretch;max-width:none;min-height:64px;max-height:68px;margin:0;padding:3px 9px 5px;align-content:center;font-size:var(--qf,16px);line-height:1.2;overflow:visible}
 #chord,#score,#combo,#signal{display:none}}
.panel:has(>.g-root){padding:0;overflow:hidden}
.g-root{position:relative;width:100%;height:100%;min-height:200px;overflow:hidden;color:#fff4e0;background:#141034;font:16px/1.35 'Nunito Sans','Helvetica Neue',Arial,sans-serif}
.g-root *{box-sizing:border-box}.g-cv{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
.g-hud{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:8px;align-items:center;z-index:3}.g-hud span{background:#1c1636;border:3px solid #6a58a8;padding:3px 10px;font-size:15px}.g-hud b{color:#ffcc3d;font:700 19px 'Pixelify Sans',monospace}.g-sp{flex:1;visibility:hidden}
.g-msg{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);max-width:94%;width:max-content;background:#1c1636;border:3px solid #6a58a8;padding:5px 14px;text-align:center;font-weight:700;z-index:3}.g-msg:empty{display:none}
.g-card{position:absolute;z-index:4;inset:0;margin:auto;width:min(560px,94%);height:max-content;max-height:96%;overflow:auto;background:#2d2458;border:4px solid #6a58a8;box-shadow:0 0 0 4px #120c26;padding:14px 18px;text-align:center}
.g-card h2{margin:0 0 6px;font:700 25px/1.1 'Pixelify Sans',monospace;color:#ffcc3d}.g-card p{margin:0 0 9px}
.g-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:9px}
.g-root button{font:700 17px 'Pixelify Sans',monospace;color:#fff4e0;background:#3b2f70;border:3px solid #120c26;box-shadow:inset 0 3px #6a58a8,inset 0 -4px #2a2052;padding:8px 14px 10px;cursor:pointer}
.g-root button:hover{background:#4d3f8c}.g-root button[aria-checked=true]{background:#2ec4b6;color:#120c26;box-shadow:inset 0 -4px #17857c}.g-root button.g-hot{background:#ffcc3d;color:#120c26;box-shadow:inset 0 3px #ffe99a,inset 0 -4px #c98a1a}.g-root button:focus-visible{outline:3px solid #fff;outline-offset:1px}
.g-foe{position:absolute;left:0;top:0;width:104px;z-index:2;text-align:center;font:700 23px 'Pixelify Sans',monospace;will-change:transform}.g-foe canvas,.g-foe div{display:block;width:104px;height:88px;border:4px solid #e2482d;background:#1d3b3a}.g-foe.L canvas{border-color:#3b82e0}.g-foe div{border-color:#ffcc3d;height:56px;padding-top:9px}
.g-foe.near canvas,.g-foe.near div{box-shadow:0 0 0 4px #ffcc3d}
.g-rid{position:absolute;z-index:2;right:12px;top:62px;width:58%;bottom:56px;overflow:auto;background:#2d2458;border:4px solid #6a58a8;padding:12px 16px;font-size:17px}.g-rid h2{margin:0 0 8px;font:700 24px/1.15 'Pixelify Sans',monospace}.g-rid p{margin:0 0 8px}.g-lad{display:flex;gap:2px}.g-lad i{flex:1;min-width:0;height:34px;background:#4a3d84;font:700 14px/34px 'Pixelify Sans',monospace;text-align:center}.g-lad i.on{background:#ffcc3d;color:#120c26}`;
{const s=document.createElement('style');s.id='g-css';s.textContent=CSS;document.head.appendChild(s)}
let api,root,cur,cv,cx,W,H,raf=0,seq=0,timers=[],hs=[],on=false,L=null,direct=0,bg=null,bits=[],lastT=0,lastF=0;
const now=()=>performance.now(),$=q=>root&&root.querySelector(q),rnd=n=>Math.random()*n|0,pick=a=>a[rnd(a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const later=(f,ms)=>{const s=seq;timers.push(setTimeout(()=>s===seq&&f(),ms))};
/* blips would reach the microphone, so while listening they only sound for USB or typed notes */
const fx=n=>{if(api.snd&&(!L&&!on||now()-direct<4000))try{api.snd.ui(n)}catch(e){}};
const hand=(m,h)=>({m,h:h||(m<60?'L':'R'),show:true}),show=(ms=[],h)=>api.keys({targets:ms.map(m=>hand(m,h))}),msg=t=>{const e=$('.g-msg');if(e)e.textContent=t};
const flash=(m,ok)=>{api.keys(ok?{good:m,bad:[]}:{bad:m,good:[]});later(()=>api.keys({good:[],bad:[]}),500)};
const trouble=m=>{const T=api.S.trouble||(api.S.trouble={});T[m]=(T[m]||0)+1};
/* follow a list of note groups: exact notes from USB or typing, frames from the microphone */
function follow(groups,hit,wrong){const st=groups.map((g,i)=>({t:i,notes:g.map(m=>({m}))}));L={g:groups,i:0,h:new Set(),f:new Follower(st,now()+60),hit,wrong}}
function heardExact(m){const l=L,w=l.g[l.i];if(!w)return;if(!w.includes(m)){l.h.clear();return l.wrong([m],w)}l.h.add(m);if(w.every(x=>l.h.has(x))){const i=l.i++;l.h.clear();l.f.i=i;l.f.next(now());l.hit(i)}}
function heardFrame(f,t){const l=L;if(!l||t-direct<1500||l.i>=l.g.length)return;if(t-lastF>220)l.f.arm(t+100);lastF=t;l.f.i=l.i;const r=l.f.feed(f);if(!r)return;if(r.type==='hit'){l.i=l.f.i;l.h.clear();l.hit(r.i)}else l.wrong(r.heard,r.want)}
/* ---------- drawing: a low-resolution canvas, three screen pixels to one ---------- */
const R=(c,x,y,w,h)=>{cx.fillStyle=c;cx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const bake=(rows,pal)=>{const c=document.createElement('canvas'),w=rows[0].length;c.width=w+2;c.height=rows.length+2;const x=c.getContext('2d');for(const [dx,dy,k] of [[0,1,1],[2,1,1],[1,0,1],[1,2,1],[1,1,0]])rows.forEach((r,j)=>[...r].forEach((q,i)=>{if(q!=='.'){x.fillStyle=k?'#120c26':pal[q];x.fillRect(i+dx,j+dy,1,1)}}));return c};
const PAL2={o:'#e0702c',O:'#ffab4e',g:'#4fd96b',s:'#ffcfa6',k:'#120c26',w:'#fff4e0',t:'#1fa09a',y:'#ffcc3d',p:'#6657a0',P:'#8a3e80',r:'#e2482d'};
const body=['...oooo.....','..oOoooo....','..oogsss....','..oogsks....','...oosss....','..ytttt.....','.yytttts....','.yytttt.....','...pppp.....'];
const SP={a:bake([...body,'..pp..pp....','.pp....pp...','ww.....ww...'],PAL2),b:bake([...body,'...pppp.....','....pp......','...wwww.....'],PAL2),j:bake([...body,'.ppppppp....','ww....ppww..','............'],PAL2),
 m:bake(['....oooooooo....','..oooOOoooOooo..','.oooggggggggooo.','.ooOssssssssOoo.','ooossssssssssooo','ogoskksssskksogo','ogosgkssssgksogo','ooossssssssssooo','.ooosswwwwssooo.','..ooosssssssoo..','....ttwwwwtt....','..tttttwytttttt.','.ttttttwyttttttt','.tt.tttwytttt.tt','.ss.tttttttt.ss.','....pppppppp....','....ppp..ppp....','...wwww..wwww...'],PAL2),
 f:bake(['..g......g..','...g....g...','..PPPPPPPP..','.PPPPPPPPPP.','.PwkPPPPwkP.','.PwwPPPPwwP.','.PPPrrrrPPP.','..PPPPPPPP..','..P.P..P.P..'],PAL2)};
const spr=(n,x,y,k=1)=>cx.drawImage(SP[n],Math.round(x),Math.round(y),SP[n].width*k,SP[n].height*k);
function sky(){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),C=['#141034','#261a54','#4a2470','#84307a','#cc4a68','#f68052','#ffbc68'],B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){x.fillStyle=C[clamp(Math.floor(j/H*7.4+B[(j&3)*4+(i&3)]/15-.5),0,6)];x.fillRect(i,j,1,1)}
  let r=7;const q=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<50;i++){x.fillStyle='#fff4e0';x.fillRect(q()*W|0,q()*H*.45|0,1,1)}
  for(const [col,h,w] of [['#6b2c6c',.5,22],['#3d2160',.38,28],['#22163f',.24,34]])for(let a=-5;a<W;){const b=w*(.6+q()*.7)|0,t=H*(h*(.7+q()*.5))|0;x.fillStyle=col;x.fillRect(a,H-t,b,t);x.fillStyle=q()<.5?'#ffcf5e':'#8fe3e0';for(let u=a+3;u<a+b-3;u+=4)for(let v=H-t+4;v<H;v+=6)if(q()<.2)x.fillRect(u,v,2,2);a+=b+1}return c}
function size(){const w=Math.max(60,Math.round(root.clientWidth/3)),h=Math.max(50,Math.round(root.clientHeight/3));if(w!==W||h!==H||!bg){W=cv.width=w;H=cv.height=h;bg=sky()}}
function boom(x,y,c){if(!calm)for(let i=0;i<16;i++)bits.push({x,y,a:Math.random()*60-30,b:Math.random()*-50,l:.7,c:pick([c,'#fff4e0','#ffcc3d'])})}
const mast=(x,y,t)=>{for(let i=0;i<30;i+=3){R('#120c26',x-1-i/6,y+i,1,3);R('#120c26',x+1+i/6,y+i,1,3);R('#120c26',x-i/6,y+i,i/3,1)}R(calm||t%900<450?'#ff5a3d':'#7a2a2a',x-1,y-3,3,3)};
/* ---------- plumbing ---------- */
const hud=h=>{$('.g-hud').innerHTML=h+'<i class="g-sp"></i><button data-a="menu">Stop</button>'},bars=(n,m)=>`<b style="color:#4fd96b">${'■'.repeat(n)}</b><b style="color:#6a58a8">${'■'.repeat(m-n)}</b>`;
function card(h){$('.g-card')&&$('.g-card').remove();if(!h)return;const e=document.createElement('div');e.className='g-card';e.innerHTML=h;root.appendChild(e);const b=e.querySelector('.g-hot');b&&b.focus({preventScroll:true})}
function clear(){on=false;L=null;seq++;timers.forEach(clearTimeout);timers=[];hs.forEach(h=>h.stop());hs=[];api.want(null);api.keys({targets:[],good:[],bad:[],demo:[]})}
const best=()=>api.S.best||(api.S.best={});
function menu(d){clear();d.reset&&d.reset();$('.g-hud').innerHTML='';msg('');const b=best()['g-'+d.id]||0;card(`<h2>${d.title}</h2><p>${d.how}</p><div class="g-row" role="radiogroup" aria-label="Level">${d.levels.map((l,i)=>`<button role="radio" aria-checked="${i===d.lv}" data-a="lv:${i}">${l}</button>`).join('')}</div><button class="g-hot" data-a="go">Start</button><p style="margin:8px 0 0">${b?'Your best: '+b:'No score yet.'}</p>`)}
function begin(d){clear();card();on=true;if(document.activeElement)document.activeElement.blur();Promise.resolve(api.ensureAudio()).catch(()=>{});d.go()}
function finish(d,win,acc,tip){const s=Math.round(d.score),B=best(),k='g-'+d.id,rec=s>(B[k]||0);clear();if(rec)B[k]=s;const c=Math.min(12,Math.floor(s/80)+(win?3:0));(api.S.hist||(api.S.hist=[])).push({t:Date.now(),id:k,mode:k,acc,pct:acc});if(c)api.coin(c);api.save();fx(win?'fanfare':'back');$('.g-hud').innerHTML='';msg('');
  api.say(win?d.winSay:d.loseSay,win?'proud':'think');card(`<h2>${win?d.winT:d.loseT}</h2><p><b style="font:700 44px 'Pixelify Sans',monospace">${s}</b><br>${rec?'New best! ':''}${acc}% right first time.${c?` +${c} coins.`:''}</p><p>${tip}</p><div class="g-row"><button class="g-hot" data-a="go">Play again</button><button data-a="menu">Change level</button></div>`)}
function make(d){const g={title:d.title,blurb:d.blurb,skill:d.skill,icon:d.icon,
  enter(a){if(cur)cur.exit();api=a;cur=g;d.lv=d.lv||0;bg=null;bits=[];api.panel.innerHTML='';root=document.createElement('div');root.className='g-root';root.innerHTML='<canvas class="g-cv" aria-hidden="true"></canvas><div class="g-hud"></div><div class="g-msg" aria-live="polite"></div>';api.panel.appendChild(root);cv=$('.g-cv');cx=cv.getContext('2d');
    root.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const [k,v]=b.dataset.a.split(':');if(k==='lv'){d.lv=+v;menu(d);$(`[data-a="lv:${v}"]`).focus()}else if(k==='go')begin(d);else if(k==='menu')menu(d);else d.act&&d.act(k)});
    api.showKeys(true);api.keys({range:d.range});api.say(d.hello,'neutral');menu(d);lastT=now();
    const loop=()=>{if(cur!==g)return;raf=requestAnimationFrame(loop);const t=now(),dt=Math.min(.05,(t-lastT)/1000);lastT=t;size();cx.imageSmoothingEnabled=false;cx.drawImage(bg,0,0);if(on&&d.tick)d.tick(t,dt);if(cur!==g)return;d.draw(t,dt);bits=bits.filter(b=>(b.l-=dt)>0);for(const b of bits){b.x+=b.a*dt;b.y+=b.b*dt;b.b+=90*dt;R(b.c,b.x,b.y,2,2)}};loop()},
  exit(){if(cur!==g)return;clear();d.reset&&d.reset();cancelAnimationFrame(raf);if(api.snd)api.snd.stopAll();root.remove();root=null;cur=null},
  onNote(m,x){if(cur!==g)return;if(x){direct=now();if(L)heardExact(m)}if(on&&d.note)d.note(m,x)},
  onFrame(f,t){if(cur===g)heardFrame(f,t)},
  onKey(e){if(cur!==g||e.metaKey||e.ctrlKey||e.altKey)return false;const a=document.activeElement,B=[...root.querySelectorAll('button')];
    if(/^Arrow/.test(e.key)&&B.length){const i=B.indexOf(a);B[(i+(/Right|Down/.test(e.key)?1:-1)+B.length)%B.length].focus();return true}
    if((e.key==='Enter'||e.key===' ')&&B.includes(a)){if(!e.repeat)a.click();return true}
    if(e.key.toLowerCase()==='r'&&on&&d.act){d.act('r');return true}return false}};return g}
/* ---------- 1. Pirate Echo ---------- */
const echo={id:'echo',title:'Pirate Echo',blurb:'Hear it, play it back',skill:'Ear and melody memory',range:[60,83],levels:['4 notes','6 notes','Whole tune'],
  how:'I send a short phrase. Play it back by ear. The first key is lit. Phrases grow from 2 notes to 6. Press R to hear it again.',hello:'Pirate band is open. I transmit, you echo. Sing it in your head first.',
  winT:'Broadcast complete',loseT:'Signal lost',winSay:'Ten phrases by ear. That is how you learn a tune without a page.',loseSay:'Lost the signal. Hum the phrase before you touch a key next time.',
  icon:['aa........aa','a..aa..aa..a','a.a..aa..a.a','a.a..cc..a.a','a..a.cc.a..a','aa...bb...aa','.....bb.....','....abba....','....abba....','...abaaba...','...aabbaa...','..aaaaaaaa..'],
  P:[[69,71,73,74],[69,71,73,74,78,79],[64,66,69,71,72,73,74,76,77,78,79,81]],
  go(){Object.assign(this,{score:0,n:0,life:3,first:0,tot:0,ph:[],k:0});this.next()},reset(){this.ph=[];this.k=0;this.t0=0},
  next(){if(this.n>=10)return finish(this,true,this.acc(),'Try it with the next set of notes.');const p=this.P[this.lv],len=2+(this.n>>1);let i=rnd(p.length);this.ph=[p[i]];while(this.ph.length<len){let j=i+pick([-2,-1,-1,1,1,2]);if(j<0||j>=p.length)j=i+(i?-1:1);i=j;this.ph.push(p[i])}this.k=0;this.bad=0;this.miss=0;this.hud();this.send()},
  acc(){return this.tot?Math.round(100*this.first/this.tot):0},hud(){hud(`<span>Phrase <b>${this.n+1}/10</b></span><span>Score <b>${this.score}</b></span><span>Signal ${bars(this.life,3)}</span><button data-a="r">Again (R)</button>`)},
  act(k){if(k==='r'&&on&&this.ph.length&&!this.busy){this.k=0;this.send()}},
  send(){L=null;this.busy=true;show();msg('Listen...');const s=seq,p=this.ph;Promise.resolve(api.ensureAudio()).then(snd=>{if(s!==seq||!snd)return;this.t0=now()+100;const h=snd.play(p.map((m,i)=>({t:i,notes:[{m,t:i,d:1,h:'R',f:null}]})),{bpm:84,length:p.length+.3,beats:4,onEnd:()=>{if(s===seq)later(()=>this.answer(),350)}});hs=[h]}).catch(()=>{this.busy=false;msg('No sound yet. Press R.')})},
  answer(){this.busy=false;msg('Your turn.');show([this.ph[0]]);follow(this.ph.map(m=>[m]),i=>{if(!this.miss)this.first++;this.tot++;this.miss=0;this.k=i+1;show();fx('hit');flash([this.ph[i]],true);boom(this.x(i),this.y(this.ph[i]),'#e2482d');
      if(this.k===this.ph.length){L=null;this.busy=true;this.score+=this.ph.length*(this.bad?5:15);this.n++;msg(this.bad?'Got there.':'Clean copy!');if(!this.bad)api.say(pick(['Loud and clear.','Copied exactly.','That is a good ear.']),'happy');later(()=>this.next(),1100)}},
    (h,w)=>{const a=h[0],b=w[0];this.bad++;this.miss++;trouble(b);fx('wrong');flash([a],false);msg(`That was ${nmo(a)}. The next note is ${b>a?'higher':'lower'}${Math.abs(b-a)<3?', right next door':''}.`);
      if(this.miss>1){show([b]);if(this.miss===2){this.life--;this.hud();api.say('One bar of signal gone. The key is lit now, so listen as you press it.','oops');if(!this.life)finish(this,false,this.acc(),`The phrase was ${this.ph.map(nm).join(', ')}.`)}}})},
  x(i){return W*.36+i*W*.58/6+6},y(m){return H*.74-(m-60)/23*H*.46},
  draw(t){R('#1c1636',W*.32,H*.2,W*.65,H*.62);for(let i=0;i<6;i++)R('#2d2458',W*.33,H*(.25+i*.1),W*.63,1);R('#22163f',0,H*.72,W*.29,H*.3);mast(W*.24,H*.72-30,t);spr('m',W*.05,H*.72-(H>120?38:19)+(this.busy&&!calm?Math.sin(t/120):0),H>120?2:1);
    const b=(t-(this.t0||0))/714;this.ph.forEach((m,i)=>{const x=this.x(i),y=this.y(m),q=i<this.k;if(q||this.busy||this.lv===0){const f=q?1:clamp((b-i+1),0,1),Y=calm?y:H*.2+(y-H*.2)*f;if(b<i-1&&!q)return;R('#120c26',x-6,Y-4,12,9);R(q?'#e2482d':'#4fd96b',x-5,Y-3,10,7);R(q?'#ff8a63':'#a5f0a0',x-5,Y-3,10,2)}R(i<this.k?'#4fd96b':i===this.k&&!this.busy?'#ffcc3d':'#6a58a8',x-5,H*.78,10,2)})}};
/* ---------- 2. Rooftop Runner ---------- */
const jump={id:'jump',title:'Rooftop Runner',blurb:'Bass, then leap to the chord',skill:'The left-hand jump',range:[36,71],levels:['Bars 1-4','Bars 15-22','Bars 22-31','Bars 32-36'],B:[[1,2,3,4,1,2,3,4],range(15,22),range(22,31),[32,33,34,35,36,32,33,34,35,36]],
  how:'Play the low bass note to run up, then the chord to leap. Clean notes land safely. Quick moves fly further. The last two levels add a searchlight.',hello:'Left hand only. Look at the chord before your hand leaves the bass.',
  winT:'You made the aerial',loseT:'Off the roof',winSay:'That jump is the whole left hand of the Satie. You just did it in the dark.',loseSay:'Slow the leap down. Look first, then move.',
  icon:['......aaa...','.....abbba..','.....accca..','......aaa...','...aabba....','..a.abbaaa..','....abba....','...ab..ba...','..aa....aa..','aaaa....aaaa','abba....abba','abba....abba'],
  go(){const st=build(this.B[this.lv],'L');Object.assign(this,{score:0,life:3,st,p:0,to:0,bad:0,clean:0,sp:0,slip:0,tb:0});this.hud();this.lit();follow(st.map(s=>s.notes.map(n=>n.m)),i=>this.hit(i),(h,w)=>this.miss(h,w))},reset(){this.p=this.to=0;this.slip=0;this.sp=0;this.st=null},
  hud(){hud(`<span>Metres <b>${this.score}</b></span><span>Grip ${bars(this.life,3)}</span><span>Roof <b>${Math.min(this.st.length/2,1+(this.to>>1))}/${this.st.length/2}</b></span>`)},
  lit(){const s=this.st[L?L.i:0];if(!s)return;const w=s.notes.map(n=>n.m);show(this.lv===0||this.bad?w:[],'L');msg((L?L.i:0)%2?`Leap: ${BARS[s.bar][2]} (${w.map(nm).join(' ')})`:`Run up: bass ${nmo(w[0])}`)},
  hit(i){flash(this.st[i].notes.map(n=>n.m),true);fx('hit');this.to=i+1;if(!this.bad)this.clean++;if(i%2){const g=(now()-this.tb)/1000,k=this.bad?.5:g<1?1.5:g<1.8?1.25:1;this.score+=Math.round(20*k);this.sp=0;if(k===1.5)api.say('Long jump! Bass to chord in under a second.','happy')}else this.tb=now();this.bad=0;this.hud();
    if(i===this.st.length-1){L=null;later(()=>finish(this,true,this.acc(),'Keep finger 5 aimed at the bass while the chord rings.'),1300)}else this.lit()},
  acc(){return this.to?Math.round(100*this.clean/Math.max(this.to,1)):0},
  hurt(t){this.life--;this.slip=now();this.hud();api.say(t,'wince');if(!this.life){const s=this.st[L.i];L=null;later(()=>finish(this,false,this.acc(),`You slipped at bar ${s.bar}, ${BARS[s.bar][2]}: ${s.notes.map(n=>nmo(n.m)).join(' ')}.`),600)}},
  miss(h,w){this.bad++;trouble(w[0]);fx('wrong');flash(h,false);const b=w.reduce((a,x)=>Math.abs(x-h[0])<Math.abs(a-h[0])?x:a);this.lit();msg(`${nmo(h[0])} is a wobble. Aim for ${nmo(b)}.`);if(this.bad%2===0)this.hurt('Slipped, but you grabbed the edge. The right keys are lit.')},
  tick(t,dt){if(this.lv>1&&L){this.sp+=dt/(this.lv===2?16:11);if(this.sp>=1){this.sp=0;this.hurt('The searchlight found you. Keep moving.')}}},
  draw(t,dt){this.p=calm?this.to:Math.min(this.to,this.p+dt*3.2);const G=W*.5,y0=i=>H*(.66+((i*37)%5)*.025),cam=(this.p/2)*G-W*.16,n=this.st?this.st.length/2:4;
    for(let i=0;i<=n;i++){const x=i*G-cam,y=y0(i);if(x>W||x<-G)continue;R('#120c26',x-1,y-1,G*.62+2,H);R('#352a52',x,y,G*.62,H);R('#7c6ab0',x,y,G*.62,3);for(let a=6;a<G*.6-4;a+=9)for(let b=10;b<H*.4;b+=9)R((a*b+i)%5<2?'#ffcf5e':'#221b58',x+a,y+b,4,4);if(i===n)mast(x+G*.3,y-30,t)}
    const i=Math.floor(this.p/2),f=this.p/2-i,run=Math.min(1,f*2),fly=Math.max(0,f*2-1),x=i*G+G*.1+run*G*.42+fly*G*.58-cam,sl=t-this.slip<500?6:0,y=y0(i)+(y0(i+1)-y0(i))*fly-14-Math.sin(fly*Math.PI)*H*.24+sl;spr(fly?'j':this.p<this.to&&t%200<100?'a':'b',x-6,y);
    if(this.sp>0){cx.fillStyle='rgba(255,204,61,.3)';cx.beginPath();const a=x-60+this.sp*60;cx.moveTo(a-20,0);cx.lineTo(a-16,H);cx.lineTo(a+10,H);cx.fill()}}};
/* ---------- 3. Signal Defence ---------- */
const DN=[[60,62,64,65,67],[60,62,64,66,67,69,71],[69,71,72,73,74,76,78,79,81],[38,40,42,43,45,47,57,59],[38,43,57,61,66,71,73,78,81],[36+2,43,59,61,62,66,69,71,73,74,76,77,78,79,81]],CH={Bm:[11,2,6],Em:[4,7,11],'F#m':[6,9,1],Am:[9,0,4],Gmaj7:[7,11,2,6],Dmaj7:[2,6,9,1]};
const defend={id:'defend',title:'Signal Defence',blurb:'Read the note, shoot the jammer',skill:'Reading both staves',range:[36,83],levels:['C position','With F#','Bass staff','Everything'],S0:[0,1,3,4],
  how:'Jammers drift to the aerial, each with a note. Play that note to shoot it down. Later waves bring gold jammers with a chord name: play its notes in any octave.',hello:'They want my frequency. Read the note, find the key, clear the sky.',
  winT:'The signal held',loseT:'Jammed',winSay:'Not one of them is left. You can read this piece.',loseSay:'They got through. Name the closest one first, then look for the next.',
  icon:['.....cc.....','...c.aa.c...','..c..aa..c..','.....bb.....','....abba....','....abba....','...ab..ba...','...abbbba...','..ab....ba..','..abbbbbba..','.aa......aa.','aaaaaaaaaaaa'],
  go(){this.reset();Object.assign(this,{score:0,life:5,combo:0,hit:0,bad:0,wv:this.S0[this.lv],end:Math.min(6,this.S0[this.lv]+3)});this.wave()},reset(){(this.foes||[]).forEach(f=>f.e.remove());this.foes=[];this.beam=null;this.pend=null},
  wave(){this.left=8;this.nx=now()+1200;this.last=0;this.hud();const s=DN[this.wv];msg(`Wave ${this.wv+1}: ${s.map(nmo).join(' ')}`);api.say(`Wave ${this.wv+1}. ${this.wv>3?'Chord names join in. Play each note of the chord.':'The nearest jammer has a gold frame.'}`,'neutral')},
  hud(){hud(`<span>Wave <b>${this.wv+1}</b></span><span>Score <b>${this.score}</b></span><span>Combo <b>${this.combo}</b></span><span>Aerial ${bars(this.life,5)}</span>`)},
  spawn(t){let m;do m=pick(DN[this.wv]);while(m===this.last);this.last=m;const ch=this.wv>3&&this.left%3===0&&!this.foes.some(f=>f.c)?pick(Object.keys(CH)):null,e=document.createElement('div');e.className='g-foe '+(!ch&&m<60?'L':'');e.innerHTML=ch?`<div>${ch}</div>`:'<canvas></canvas>';root.appendChild(e);
    const s=this.foes.length?(this.foes.at(-1).s>0?-1:1):pick([-1,1]);this.foes.push({e,m,c:ch,s,q:0,v:1/(ch?24:16-this.wv*.6),got:new Map()});if(!ch)api.staff(e.firstChild,[m],{clef:m<60?'bass':'treble',bg:'#1d3b3a',ink:'#fff4e0',line:'#a5cfc4',colors:{L:'#7db8ff',R:'#ff9478'}});this.left--},
  pos(f){const w=root.clientWidth,h=root.clientHeight,x=f.s<0?6+f.q*(w/2-120):w-110-f.q*(w/2-120);return[x,58+f.q*Math.max(20,h-250)+(calm?0:Math.sin(now()/500+f.m)*4)]},
  kill(f){const [x,y]=this.pos(f);this.beam={x:x/3+17,y:y/3+15,t:now()};boom(x/3+17,y/3+15,'#e2482d');f.e.remove();this.foes=this.foes.filter(o=>o!==f);this.combo++;this.hit++;this.score+=(f.c?30:10)*(1+Math.min(3,this.combo>>2));this.kt=now();show();fx('hit');msg(f.c?`${f.c}!`:`${nmo(f.m)}!`);this.hud();if(this.combo%8===0)api.say(`${this.combo} in a row. Clean reading.`,'happy')},
  note(m,x){const t=now(),f=this.foes.filter(o=>!o.c&&o.m===m).sort((a,b)=>b.q-a.q)[0];if(f){flash([m],true);return this.kill(f)}
    const c=this.foes.find(o=>o.c);if(c&&CH[c.c].includes(m%12)){c.got.set(m%12,t);const k=CH[c.c].filter(p=>t-(c.got.get(p)||-1e9)<3000);if(k.length===CH[c.c].length)this.kill(c);else msg(`${c.c}: ${k.length} of ${CH[c.c].length}`);return}
    if(x)this.wrong(m);else this.pend={m,t}},
  wrong(m){if(!this.foes.length)return;const f=this.foes.reduce((a,b)=>a.q>b.q?a:b);this.combo=0;this.bad++;fx('wrong');flash([m],false);this.hud();msg(f.c?`${nm(m)} is not in ${f.c}.`:f.m%12===m%12?'Right name, wrong octave.':`That was ${nmo(m)}. The gold one is ${f.m>m?'higher':'lower'}.`)},
  tick(t,dt){if(this.pend&&t-this.pend.t>260){const p=this.pend;this.pend=null;if(Math.abs((this.kt||0)-p.t)>450)this.wrong(p.m)}
    if(this.left&&(t>this.nx||!this.foes.length&&t>this.nx-2500&&this.left<8)&&this.foes.length<4){this.spawn(t);this.nx=t+4800-this.wv*200}
    for(const f of [...this.foes]){f.q+=f.v*dt;if(f.q>=1){f.e.remove();this.foes=this.foes.filter(o=>o!==f);this.life--;this.combo=0;this.bad++;if(!f.c){trouble(f.m);show([f.m])}this.hud();const n=f.c?`${f.c} is ${CH[f.c].map(p=>NN[p]).join(' ')}`:`That one was ${nmo(f.m)}`;msg(n+'.');api.say(n+(f.c?'.':'. It is lit on the keyboard.'),'oops');if(!this.life)return finish(this,false,this.acc(),n+'.')}}
    const top=this.foes.reduce((a,b)=>!a||b.q>a.q?b:a,null);for(const f of this.foes){const [x,y]=this.pos(f);f.e.style.transform=`translate(${x|0}px,${y|0}px)`;f.e.classList.toggle('near',f===top)}
    if(!this.left&&!this.foes.length){this.wv++;if(this.wv>=this.end)return finish(this,true,this.acc(),'Start one level up next time.');this.life=Math.min(5,this.life+1);fx('star');this.wave()}},
  acc(){return this.hit+this.bad?Math.round(100*this.hit/(this.hit+this.bad)):0},
  draw(t){R('#120c26',W/2-22,H-22,44,22);R('#352a52',W/2-20,H-20,40,20);mast(W/2,H-52,t);if(!calm)for(let i=0;i<2;i++){cx.strokeStyle='#4fd96b';cx.beginPath();cx.arc(W/2,H-54,6+i*8+t/120%8,Math.PI*1.15,Math.PI*1.85);cx.stroke()}
    for(const f of this.foes||[]){const [x,y]=this.pos(f);spr('f',x/3+10,y/3+(f.c?18:29))}if(this.beam&&t-this.beam.t<160){cx.strokeStyle='#4fd96b';cx.lineWidth=3;cx.beginPath();cx.moveTo(W/2,H-54);cx.lineTo(this.beam.x,this.beam.y);cx.stroke();cx.lineWidth=1}}};
/* ---------- 4. Chord Heist ---------- */
const Q=[[['major',[0,4,7]],['minor',[0,3,7]]],[['maj7',[0,4,7,11]],['m7',[0,3,7,10]],['7',[0,4,7,10]]],[['major, first inversion',[0,3,8]],['minor, first inversion',[0,4,9]],['maj7, first inversion',[0,3,7,8]],['minor, second inversion',[0,5,8]]]];
const builder={id:'builder',title:'Chord Heist',blurb:'Crack locks with half steps',skill:'Building chords',range:[48,76],levels:['Triads','Sevenths','Inversions'],
  how:'Each lock wants a chord, given as a riddle in half steps. Count up the keys, then play the notes. Every key counts, black ones too. Stuck? Press R for a clue.',hello:'Someone locked my records away. Count half steps and the door will open.',
  winT:'Vault open',loseT:'Alarm!',winSay:'Eight locks, no crowbar. You can build these from any key now.',loseSay:'The guard heard us. Count each half step out loud next time.',
  icon:['aaaaaaaaaaaa','abbbbbbbbbba','abbaaaaaabba','abacccccca.a','abaccaacca.a','abacabbaca.a','abacabbaca.a','abaccaacca.a','abacccccca.a','abbaaaaaabba','abbbbbbbbbba','aaaaaaaaaaaa'],
  go(){Object.assign(this,{score:0,n:0,al:3,first:0});this.next()},reset(){const e=$('.g-rid');e&&e.remove();this.open=0;this.n=0;this.left=1},
  next(){if(this.n>=8)return finish(this,true,Math.round(100*this.first/8),'Try the same shapes in the Chord lab and loop them.');this.reset2();const [k,s]=pick(Q[this.lv]);let r;do r=48+rnd(this.lv===1?12:13);while(r===this.r);Object.assign(this,{k,s,r,left:1,cl:0,bad:0,open:0});this.ns=s.map(x=>r+x);
    const g=s.slice(1).map((x,i)=>x-s[i]);this.txt=`${g[0]} half steps up, then ${g.slice(1).map(x=>x+' more').join(', then ')}, starting on ${nmo(r)}`;this.hud();this.paint();show([r]);
    api.want(this.ns,a=>{if(this.open)return;if(a.ok)this.crack();else if(a.wrong){this.bad++;this.left-=.07;const w=a.wrong[0],b=this.ns.reduce((p,q)=>Math.abs(q-w)<Math.abs(p-w)?q:p);fx('wrong');msg(`${nmo(w)} is not in it. Move ${Math.abs(b-w)} half step${Math.abs(b-w)>1?'s':''} ${b>w?'up':'down'}.`)}})},
  reset2(){const e=$('.g-rid');e&&e.remove()},hud(){hud(`<span>Lock <b>${Math.min(8,this.n+1)}/8</b></span><span>Score <b>${this.score}</b></span><span>Luck ${bars(this.al,3)}</span><button data-a="r">Clue (R)</button>`)},
  paint(done){this.reset2();const e=document.createElement('div');e.className='g-rid';const top=this.s.at(-1);e.innerHTML=done?`<h2>${this.name()}</h2><p>${this.ns.map(nmo).join(', ')}. The gaps are ${this.s.slice(1).map((x,i)=>x-this.s[i]).join(' then ')} half steps.</p><div class="g-lad">${range(0,top).map(i=>`<i class="${this.s.includes(i)?'on':''}">${NN[(this.r+i)%12]}</i>`).join('')}</div>`:`<h2>${this.txt}.</h2><p>${this.s.length} notes open this lock. Count from the key after ${nm(this.r)}.</p>`;root.appendChild(e)},
  name(){const i=this.k.includes('first')?this.s.at(-1):this.k.includes('second')?5:0;return NN[(this.r+i)%12]+(this.k==='m7'||this.k==='maj7'||this.k==='7'?'':' ')+this.k},
  act(){if(!on||this.open)return;this.cl=Math.min(this.s.length,this.cl+1);this.left-=.08;show(this.ns.slice(0,this.cl+1));msg(`Next note: ${nmo(this.ns[Math.min(this.cl,this.s.length-1)])}.`)},
  crack(){this.open=now();if(!this.bad&&!this.cl)this.first++;this.score+=Math.round(20+30*Math.max(0,this.left))-this.cl*5;this.n++;show();api.keys({good:this.ns});this.paint(true);this.hud();msg('Click. Open!');api.say(`${this.name()}. That is the sound of a lock giving up.`,'happy');boom(W*.2,H*.5,'#ffcc3d');later(()=>{api.keys({good:[]});this.next()},3800)},
  tick(t,dt){if(this.open)return;this.left-=dt/[60,60,70][this.lv];if(this.left<=0){this.al--;this.left=1;this.hud();show(this.ns);this.cl=this.s.length;api.say(`The guard walked past. It was ${this.ns.map(nmo).join(', ')}. Play it now, it is lit.`,'oops');if(!this.al)finish(this,false,Math.round(100*this.first/Math.max(1,this.n+1)),`The last lock was ${this.name()}: ${this.ns.map(nmo).join(', ')}.`)}},
  draw(t){R('#1c1636',0,0,W,H);for(let i=0;i<W;i+=14)R('#261c40',i,0,7,H);R('#120c26',0,H*.86,W,H);const x=W*.2,y=H*.5,r=Math.min(W*.16,H*.29),c=(q,l)=>{cx.fillStyle=l;cx.beginPath();cx.arc(x,y,q,0,7);cx.fill()};c(r+3,'#120c26');c(r,'#7c6ab0');c(r*.8,'#4b3a72');const n=this.s?this.s.length:3,a0=this.open&&!calm?(t-this.open)/300:0;
    for(let i=0;i<8;i++){const a=i*Math.PI/4+a0;R(i<this.n?'#4fd96b':'#120c26',x+Math.cos(a)*r*.88-2,y+Math.sin(a)*r*.88-2,4,4)}c(r*.4,this.open?'#4fd96b':'#ffcc3d');c(r*.26,'#120c26');for(let i=0;i<n;i++){const a=a0*2+i*Math.PI*2/n;R('#fff4e0',x+Math.cos(a)*r*.55-2,y+Math.sin(a)*r*.55-2,4,4)}
    const w=W*.32;R('#120c26',W*.04,H*.85,w,6);R(this.left<.3?'#e2482d':'#4fd96b',W*.04+1,H*.85+1,(w-2)*clamp(this.left||0,0,1),4)}};
return{echo:make(echo),jump:make(jump),defend:make(defend),builder:make(builder)};
})();
