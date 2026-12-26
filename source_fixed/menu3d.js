/* The 3D opening menu: an extruded logo and thick tiles that float, and pop out when you go over them. menus.js still builds the menu and its clicks; this dresses it. Real CSS depth, so text stays sharp */
var MENU3D=(function(){
/* letters as rounded strokes: [width, path], 14 high */
const A={N:[9,'M0 14V0L9 14V0'],I:[0,'M0 0V14'],G:[10,'M9.6 2.6A6 7 0 1 0 10 9.4V7.8H6.4'],H:[8.6,'M0 0V14M8.6 0V14M0 7H8.6'],T:[9.6,'M0 0H9.6M4.8 0V14'],S:[8.6,'M8.2 2.2C6.6-.6 .4-.8 .4 3.4C.4 7.4 8.6 6.2 8.6 10.6C8.6 15 1.6 14.8 0 11.6'],C:[9.6,'M9.6 2.8A6 7 0 1 0 9.6 11.2'],O:[11,'M5.5 0A5.5 7 0 1 0 5.5 14A5.5 7 0 1 0 5.5 0Z'],L:[7.4,'M0 0V14H7.4'],F:[8,'M8 0H0V14M0 6.8H6.6'],M:[11.4,'M0 14V0L5.7 8.4L11.4 0V14']};
const word=(w,x,y,k)=>{let o='';for(const c of w){o+=`<path transform="translate(${x} ${y}) scale(${k})" d="${A[c][1]}"/>`;x+=(A[c][0]+8.2)*k}return o};
const NS=word('NIGHT',5,8,1.02)+word('SCHOOL',5,30.5,.88),FM=word('FM',111.6,19.4,1.18);
const svg=(z,b,x='')=>`<svg viewBox="-2 -8 162 62" style="transform:translateZ(${z}px)" ${x}>${b}</svg>`,st=(g,c,w)=>`<g fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${g}</g>`;
const box=(i,f)=>`<rect x="${101+i}" y="${8+i}" width="${54-i*2}" height="${39-i*2}" rx="${10-i*.7}" fill="${f}"/>`;
function logo(){let h=svg(-34,st(NS,'#120c26',9.4)+box(-1.6,'#120c26')+'<path d="M128 8V-2" stroke="#120c26" stroke-width="5" stroke-linecap="round"/>','aria-hidden="true"');
  for(let i=0;i<14;i++){const z=-32+i*2.3,d=i<1?'#5c140c':i%2?'#8f2415':'#9d2a18';h+=svg(z,st(NS,d,6.6)+box(0,i%2?'#1f8f3c':'#23a045'),'aria-hidden="true"')}
  h+=svg(0,`<defs><linearGradient id="m3g" gradientUnits="userSpaceOnUse" x1="0" y1="-2" x2="0" y2="16"><stop offset="0" stop-color="#fff4c4"/><stop offset=".3" stop-color="#ffd23f"/><stop offset=".62" stop-color="#ff9a4a"/><stop offset="1" stop-color="#e2482d"/></linearGradient></defs>`+st(NS,'#fff0b8',6.6)+`<g transform="translate(0 .5)">${st(NS,'url(#m3g)',5.4)}</g>`+box(0,'#7df09a')+box(1.2,'#4fd96b')+box(3.4,'#120c26')+box(4.4,'#2b1d5c')+'<path d="M128 8V0" stroke="#4fd96b" stroke-width="2.4" stroke-linecap="round"/><circle class="beacon" cx="128" cy="-2" r="2.6" fill="#ff5a3c"/><g class="wave" fill="none" stroke="#4fd96b" stroke-width="1.7" stroke-linecap="round"><path d="M122.6 1.4A6.6 6.6 0 0 1 122.6 -5.4M133.4 1.4A6.6 6.6 0 0 0 133.4 -5.4"/></g>','role="img" aria-label="Night School FM"');
  for(let i=0;i<6;i++)h+=svg(1+i*2.2,st(FM,'#8f1f12',6),'aria-hidden="true"');return h+svg(14.4,st(FM,'#ff9c84',6)+`<g transform="translate(0 .5)">${st(FM,'#ee4f33',4.9)}</g>`,'aria-hidden="true"')}
const SLAB={violet:['#8c5cf0','#6a3fd0','#3f2391'],green:['#36b45c','#218a43','#115227'],blue:['#4b95f2','#2a6fd2','#17448c'],pink:['#e0559c','#b8347a','#701c49'],red:['#f0603f','#cc3a20','#7d1d12'],teal:['#25aa9f','#127d74','#094b46'],gem:['#7a64c8','#5743a3','#30246a'],gold:['#ffe07a','#ffc62e','#a8660f']};
const CSS=`
#panel:has(>.d3){overflow-x:hidden}
.d3{gap:20px}
.d3 .fl3{perspective:900px;width:min(100%,560px);margin:0 auto}
.d3 .logo3{position:relative;aspect-ratio:162/62;transform-style:preserve-3d;transform:rotateX(9deg) rotateY(-9deg);animation:m3s 9s ease-in-out infinite}@keyframes m3s{50%{transform:rotateX(5deg) rotateY(9deg) translateY(-5px)}}
.d3 .logo3 svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.d3 .beacon,.d3 .wave{animation:m3b 1.4s ease-in-out infinite}.d3 .wave{animation-delay:.25s}@keyframes m3b{50%{opacity:.25}}
/* the cell stays put and does the noticing, so a button that jumps out can never slip from under the pointer */
.d3 .c3{position:relative;display:grid;perspective:760px}.d3 .c3:hover,.d3 .c3:has(:focus-visible){z-index:5}.d3 .c3.big3{margin-bottom:8px;perspective:1500px}
.d3 .b3{position:relative;display:grid;transform-style:preserve-3d;transform:rotateX(5deg);transition:transform .34s cubic-bezier(.2,1.9,.35,1);animation:m3f calc(4.6s + var(--n)*.37s) ease-in-out calc(var(--n)*-1.31s) infinite}
@keyframes m3f{0%,100%{translate:0 -4px;rotate:-.35deg}50%{translate:0 5px;rotate:.4deg}}
.d3 .sl{transition:transform .34s cubic-bezier(.2,1.6,.35,1),opacity .3s}
.d3 .tile,.d3 .go{position:relative;width:100%;border:0;border-image:none;border-radius:16px;background:linear-gradient(var(--a),var(--b));box-shadow:inset 0 2px 0 rgba(255,255,255,.5),inset 0 0 0 1.5px rgba(255,255,255,.16);transform:translateZ(.5px)}
.d3 .tile{min-height:74px;padding:9px 12px 9px 11px;gap:12px}.d3 .tiles{gap:27px 19px}.d3 .go{padding:13px 18px 13px 14px}
.d3 .sl{position:absolute;inset:0;border-radius:16px;pointer-events:none;background:var(--c)}.d3 .sl.e{box-shadow:0 0 0 3px #120c26}.d3 .sl.e:nth-of-type(n+4){box-shadow:-3px 0 0 #120c26,3px 0 0 #120c26}.d3 .sl.k{inset:-3px;border-radius:19px;background:#120c26}
.d3 .sl.sh{background:#06030f;opacity:.5;filter:blur(13px)}
.d3 .tile .ic,.d3 .go .ic{clip-path:none;border-radius:12px;background:#1a1238;box-shadow:0 4px 0 var(--c),inset 0 0 0 1.5px rgba(255,255,255,.12);transition:translate .2s,box-shadow .2s}
.d3 .tile .tx b{text-shadow:0 2px 0 rgba(18,12,38,.45)}
.d3 .go .p{border:0;border-image:none;padding:12px 20px;border-radius:13px;background:linear-gradient(#f0603f,#cc3a20);box-shadow:0 6px 0 #7d1d12,inset 0 2px 0 rgba(255,255,255,.4)}
.d3 .c3:hover .b3,.d3 .c3:has(:focus-visible) .b3{transform:translateZ(108px) rotateX(3deg);animation-play-state:paused}.d3 .big3:hover .b3,.d3 .big3:has(:focus-visible) .b3{transform:translateZ(62px) rotateX(2deg)}
.d3 .c3:hover .sh,.d3 .c3:has(:focus-visible) .sh{transform:translate3d(6px,24px,-60px)!important;opacity:.4}
.d3 .tile:hover,.d3 .tile:focus-visible,.d3 .go:hover,.d3 .go:focus-visible{filter:brightness(1.08)}.d3 .c3:hover .ic{translate:0 -4px;box-shadow:0 8px 0 var(--c),inset 0 0 0 1.5px rgba(255,255,255,.12)}
.d3 .c3:active .b3{transform:translateZ(-22px);transition-duration:.07s}.d3 .tile:active,.d3 .go:active{translate:none;filter:none}
.d3 .tile:focus-visible,.d3 .go:focus-visible{outline:none;box-shadow:0 0 0 4px #fff4e0,inset 0 2px 0 rgba(255,255,255,.5)}
.d3 .card{border:0;border-image:none;background:linear-gradient(#3a2d72,#2a1f56);border-radius:20px;padding:22px 24px;box-shadow:0 2px 0 #6f5fb4 inset,0 0 0 3px #120c26,0 9px 0 3px #1c1440,0 26px 34px rgba(6,3,15,.5)}
.d3 .card .btn{border:0;border-image:none;border-radius:14px;padding:14px 22px;background:linear-gradient(#7460cf,#54409f);box-shadow:0 6px 0 #30246a,inset 0 2px 0 rgba(255,255,255,.35);transition:transform .16s,box-shadow .16s}.d3 .card .btn.hot{background:linear-gradient(#f0603f,#cc3a20);box-shadow:0 6px 0 #7d1d12,inset 0 2px 0 rgba(255,255,255,.4)}
.d3 .card .btn:hover{transform:translateY(-3px)}.d3 .card .btn:active{translate:none;transform:translateY(5px)}
.d3.in .fl3{animation:m3l .75s cubic-bezier(.2,1.25,.4,1) backwards}.d3.in .c3,.d3.in .card{animation:m3t .5s cubic-bezier(.2,1.2,.4,1) backwards;animation-delay:calc(var(--n,0)*38ms + .1s)}
@keyframes m3l{from{transform:scale(.3) translateY(-60px);opacity:0}}@keyframes m3t{from{transform:translateY(70px) scale(.5);opacity:0}}
@media (max-width:960px){.d3{gap:12px}.d3 .fl3{width:min(100%,380px)}}
@media (max-height:760px) and (min-width:961px){.d3{gap:12px}.d3 .fl3{width:min(100%,400px)}.d3 .tiles{gap:17px 14px}.d3 .tile{min-height:64px;padding-block:6px}.d3 .go{min-height:88px;padding-block:8px}}`;
let css=null,shown=false;
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
/* the block a button is the front face of */
const slab=(b,c,n)=>{const [a,m,d]=SLAB[c]||SLAB.blue,w=document.createElement('div');o=document.createElement('div');o.className='c3'+(b.classList.contains('go')?' big3':'');w.className='b3';o.style.cssText=`--a:${a};--b:${m};--c:${d};--n:${n}`;let h='<i class="sl sh" style="transform:translate3d(6px,26px,-40px)"></i><i class="sl k" style="transform:translate3d(3px,13px,-29px)"></i><i class="sl k" style="transform:translateZ(-.5px)"></i>';for(let i=0;i<11;i++)h+=`<i class="sl e" style="transform:translate3d(${(3-i*.27).toFixed(2)}px,${(13-i*1.18).toFixed(2)}px,${-27.5+i*2.5}px)"></i>`;w.innerHTML=h;b.replaceWith(o);o.append(w);w.append(b)};
function dress(panel,tint){const m=panel.querySelector('.menu.home');if(!m)return;if(!css){css=document.createElement('style');css.textContent=CSS;document.head.append(css)}
  m.classList.add('d3');if(!still()&&!shown){m.classList.add('in');setTimeout(()=>m.classList.remove('in'),1500)}shown=!m.classList.contains('first');
  const w=m.querySelector('.wordmark');if(w){const d=document.createElement('div');d.className='fl3';d.innerHTML='<div class="logo3">'+logo()+'</div>';w.replaceWith(d)}
  const g=m.querySelector('.go');if(g){slab(g,'gold',1)}m.querySelectorAll('.tile').forEach((b,i)=>{slab(b,tint(i),i+2)});const c=m.querySelector('.card');if(c)c.style.setProperty('--n',2);}
return{dress}})();
