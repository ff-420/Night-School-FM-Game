/* ---------- Note highway + keyboard renderer (canvas 2D, display only) ----------
   Both canvases need a CSS size (e.g. width:100%;height:380px); the pixel size follows it and devicePixelRatio by itself. */
/* Highway.draw(s): t ms, pos beats, cur step index, waiting, combo, mult 1..4, signal 0..1, beat (null = no pulse; the pulse is worked out from pos),
     chord, bar, reduce, boost 0..1 (kerb lights fill), boosting (green/gold road, lit windows), ghost [{m,t,d}] (teacher's notes),
     hidden 0..1 (gems fade before the line), mirrorNames true = hide note names.
   Step fields: special 'boost'|'golden', phrase 'First melody' (gate arch), checkpoint true (flag). Or steps.phrases / setSteps(steps,{phrases:[{t,name,checkpoint}]}).
   Events: hit(i,grade) miss(i) wrong(midi) phrase(name,clean) finish(0..3) reset() */
const HW={ink:'#1b1430',cream:'#fff3d6',gold:'#ffc933',plum:'#5b2352',plumHi:'#a8397f',
  R:{base:'#e2482d',hi:'#ff8a63',lo:'#8f2016',pale:'#ffd9c9'},L:{base:'#2f74d0',hi:'#74b4ff',lo:'#17407f',pale:'#cfe4ff'},
  dead:{base:'#8b8794',hi:'#b9b5c0',lo:'#54505e',pale:'#dddddd'},
  level:['#39a9c9','#39a9c9','#4fd06c','#ffae2b','#ff4d9d'],
  grade:{perfect:['Perfect!','#ffd23f'],good:['Good','#7ff0a0'],ok:['OK','#9fdcff']},
  font:(px,w=700)=>`${w} ${Math.round(px*2)/2}px 'Pixelify Sans', ui-monospace, Menlo, monospace`,
  black:m=>[1,3,6,8,10].includes(m%12),
  clamp:(v,a,b)=>v<a?a:v>b?b:v,
  /* rectangle with cut corners: the chunky-pixel outline used everywhere */
  cut(g,x,y,w,h,c){c=Math.min(c,w/2,h/2);g.beginPath();g.moveTo(x+c,y);g.lineTo(x+w-c,y);g.lineTo(x+w,y+c);g.lineTo(x+w,y+h-c);g.lineTo(x+w-c,y+h);g.lineTo(x+c,y+h);g.lineTo(x,y+h-c);g.lineTo(x,y+c);g.closePath()},
  text(g,s,x,y,px,fill,line,lw=3,align='center'){g.font=HW.font(px);g.textAlign=align;g.textBaseline='middle';
    if(line){g.lineJoin='round';g.lineWidth=lw;g.strokeStyle=line;g.strokeText(s,x,y)}g.fillStyle=fill;g.fillText(s,x,y)},
  cross(g,x,y,r,col,lw){g.lineCap='square';for(const [c,w] of [[HW.ink,lw+4],[col,lw]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x-r,y-r);g.lineTo(x+r,y+r);g.moveTo(x+r,y-r);g.lineTo(x-r,y+r);g.stroke()}g.lineCap='butt'},
  /* match the canvas bitmap to its CSS box; true when it changed */
  fit(o){const c=o.canvas,d=Math.min(3,window.devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;
    if(!w||!h||(w===o.W&&h===o.H&&d===o.dpr))return false;
    o.W=w;o.H=h;o.dpr=d;c.width=Math.round(w*d);c.height=Math.round(h*d);return true}
};

class Keys{
  constructor(canvas){this.canvas=canvas;this.g=canvas.getContext('2d');this.W=0;this.H=0;this.dpr=0;this.press={};this.pt=0;this.tg={};this.hand={};this.setRange(48,72);this.resize()}
  setRange(lo,hi){
    lo=HW.clamp(lo,36,96);hi=HW.clamp(hi,lo,96);
    let a=Math.floor(lo/12)*12,b=Math.floor(hi/12)*12+11;
    while(b-a<23){if(a>36)a-=12;else b+=12}
    this.lo=a;this.hi=b;this.whites=[];this.blacks=[];this.idx={};
    for(let m=a;m<=b;m++){if(HW.black(m)){this.blacks.push(m);this.idx[m]=this.whites.length}else{this.idx[m]=this.whites.length;this.whites.push(m)}}
  }
  resize(){return HW.fit(this)}
  get ww(){return (this.W||this.canvas.clientWidth||690)/this.whites.length}
  w(m){return HW.black(m)?this.ww*.62:this.ww}
  x(m){const u=this.ww;if(!HW.black(m))return ((this.idx[m]??0)+.5)*u;
    return ((this.idx[m]??0)+({1:-.09,3:.09,6:-.11,8:0,10:.11})[m%12])*u}
  draw(s){
    this.resize();const {g,W,H,dpr}=this;if(!W)return;g.setTransform(dpr,0,0,dpr,0,0);
    const S=k=>s[k]||[],snd=new Set([...S('heard'),...S('demo')]),good=new Set(S('good')),bad=new Set(S('bad')),demo=new Set(S('demo')),tg=this.tg={};
    for(const q of S('targets'))if(q.show!==false){tg[q.m]=q;this.hand[q.m]=q.h}
    const t=s.t||0,dt=HW.clamp(t-this.pt,0,60);this.pt=t;const lab=s.labels||'all',pulse=.5+.5*Math.sin(t/170);
    const felt=Math.max(5,H*.05),u=this.ww,ink=HW.clamp(u*.07,2,3.5),lip=HW.clamp(H*.125,9,22),sink=lip*.62;
    g.fillStyle=HW.ink;g.fillRect(0,0,W,H);
    const go=m=>{const to=snd.has(m)||bad.has(m)||good.has(m)?1:0,p=this.press[m]||0;return this.press[m]=to>p?Math.min(1,p+dt/45):Math.max(0,p-dt/110)};
    const colour=(m,bl)=>{if(bad.has(m))return[HW.plum,HW.plumHi,'#341030','#fff'];if(good.has(m))return[HW.gold,'#fff0a0','#b8790f',HW.ink];
      const q=tg[m];if(q){const c=HW[q.h];return[c.base,c.hi,c.lo,'#fff']}
      if(demo.has(m))return['#9be0c4','#d6fff0','#4f9c82',HW.ink];
      if(snd.has(m))return bl?['#6b5c94','#9484c4','#3a2f5a','#fff']:['#f2d9a2','#fff3d6','#b7965a',HW.ink];
      return bl?['#352a52','#64548c','#1f1735','#c9bce8']:['#fff6e2','#ffffff','#cbb491','#6a5a7c']};
    const badge=(q,x,y,r)=>{g.beginPath();g.arc(x,y,r+ink*.8,0,7);g.fillStyle=HW.ink;g.fill();g.beginPath();g.arc(x,y,r,0,7);g.fillStyle='#fff';g.fill();HW.text(g,q.f,x,y+r*.06,r*1.55,HW[q.h].lo)};
    /* white keys */
    const y0=felt,yb=H-ink;
    for(const m of this.whites){const x=this.idx[m]*u,p=go(m),[b,hi,lo,tx]=colour(m,0),dy=p*sink,ky=yb-lip+dy,x1=x+ink/2,w=u-ink,q=tg[m];
      const mid=m===60&&lab!=='none';g.fillStyle=mid&&lo==='#cbb491'?HW.gold:lo;HW.cut(g,x1,y0,w,yb-y0,u*.13);g.fill();
      if(mid&&lip-dy>6)HW.text(g,'mid',x+u/2,yb-(lip-dy)/2+.5,Math.min(lip*.82,u*.42),q||bad.has(m)?'#fff':HW.ink);
      g.fillStyle=b;HW.cut(g,x1,y0-6,w,ky-y0+6,u*.13);g.fill();
      if(p>0){g.fillStyle='rgba(27,20,48,.28)';g.fillRect(x1,y0,w,4+4*p)}
      g.fillStyle=hi;g.fillRect(x1+w*.1,y0,Math.max(2,w*.1),ky-y0-w*.22);
      if(q&&!good.has(m)&&!bad.has(m)){g.globalAlpha=.55*pulse;g.fillStyle=hi;g.fillRect(x1,y0,w,ky-y0-u*.1);g.globalAlpha=1}
      const C=m%12===0,ly=ky-HW.clamp(H*.095,9,17);
      if(bad.has(m))HW.cross(g,x+u/2,ky-H*.2,Math.min(u*.22,9),'#ff9ad0',3);
      else if(q&&q.f){const r=Math.min(u*.34,13);badge(q,x+u/2,ly-r-HW.clamp(H*.07,8,14),r)}
      if(q||bad.has(m)||good.has(m)||lab==='all'||(lab==='c'&&C)){
        const n=C?nmo(m):nm(m),px=Math.min(q?18:15,u*(C?.52:.62));
        if(q||bad.has(m))HW.text(g,n,x+u/2,ly,px,'#fff',HW.ink,3);else HW.text(g,n,x+u/2,ly,px,C?HW.ink:tx);
      }
    }
    /* black keys */
    const bh=(H-felt)*.6,bl=lip*.9;
    for(const m of this.blacks){const w=this.w(m),x=this.x(m)-w/2,p=go(m),[b,hi,lo]=colour(m,1),dy=p*sink*.8,q=tg[m],by=y0+bh,ky=by-bl+dy,cx=x+w/2;
      g.fillStyle='rgba(27,20,48,.25)';g.fillRect(x+w*.2,y0,w+2,bh+4);
      g.fillStyle=HW.ink;HW.cut(g,x-ink*.6,y0-8,w+ink*1.2,bh+8+ink,w*.2);g.fill();
      g.fillStyle=lo;HW.cut(g,x+ink*.4,y0-8,w-ink*.8,bh+8,w*.16);g.fill();
      g.fillStyle=b;HW.cut(g,x+w*.14,y0-8,w*.72,ky-y0+8,w*.14);g.fill();
      g.fillStyle=hi;g.fillRect(x+w*.2,y0,Math.max(1.5,w*.1),ky-y0-w*.2);g.fillRect(x+w*.2,ky-3,w*.6,2);
      if(q&&!good.has(m)&&!bad.has(m)){g.globalAlpha=.55*pulse;g.fillStyle=hi;g.fillRect(x+w*.14,y0,w*.72,ky-y0-3);g.globalAlpha=1}
      const px=Math.min(13,w*.66);
      if(bad.has(m))HW.cross(g,cx,ky-bh*.45,Math.min(w*.24,8),'#ff9ad0',3);
      else if(q&&q.f)badge(q,cx,ky-px-Math.min(w*.42,11)-6,Math.min(w*.42,11));
      if(q||bad.has(m)||good.has(m))HW.text(g,nm(m),cx,ky-px*.75,px+1,'#fff',HW.ink,3);
      else if(lab==='all'&&w>12)HW.text(g,nm(m),cx,ky-px*.75,px*.92,'#c9bce8');
    }
    for(const m in this.press){const p=this.press[m];if(!p||this.idx[m]==null)continue;const h=this.hand[m],bl=HW.black(+m),w=bl?this.w(+m):u,x=this.x(+m),y=bl?y0+bh:H;g.fillStyle=bad.has(+m)?'#ff5fb8':h?HW[h].hi:HW.gold;for(const [e,a] of [[9,.18],[5,.3],[2,.9]]){g.globalAlpha=a*p;g.fillRect(x-w/2-e*.6,y-e,w+e*1.2,e)}g.globalAlpha=1}
    /* red felt under the lid, where the highway meets the keys */
    g.fillStyle=HW.ink;g.fillRect(0,0,W,felt);g.fillStyle='#8e2f4d';g.fillRect(0,1,W,felt-3.5);
    for(const m in tg){const q=tg[m],w=this.w(q.m)*.8;g.fillStyle=HW[q.h].hi;g.fillRect(this.x(q.m)-w/2,0,w,felt)}
  }
}

class Highway{
  constructor(canvas,keys){this.canvas=canvas;this.g=canvas.getContext('2d');this.keys=keys;this.W=0;this.H=0;this.dpr=0;
    this.AHEAD=7;this.K=.25;this.beatsPerBar=3;this.hud=true;this.now=0;this.setSteps([]);this.resize()}
  /* o.beats = beats per bar; o.ahead = how many beats fit on the road (fewer beats = more room between quick notes). Both may also sit on the step list, as songSteps() leaves them. */
  setSteps(steps,o={}){this.steps=steps=steps||[];const B=o.beats||steps.beats,A=o.ahead||steps.ahead||7;if(B)this.beatsPerBar=B;if(A!==this.AHEAD){this.AHEAD=A;this.K=1.75/A;this.sig=''}
    this.bars={};this.maxD=0;
    for(const s of this.steps){if(!(s.ix in this.bars))this.bars[s.ix]=s.bar;for(const n of s.notes)this.maxD=Math.max(this.maxD,n.d)}
    this.gates=(o.phrases||steps.phrases||steps.filter(s=>s.phrase||s.checkpoint).map(s=>({t:s.t,name:s.phrase||'Checkpoint',checkpoint:s.checkpoint}))).slice().sort((a,b)=>b.t-a.t);
    let gr=0;this.grp=steps.map((s,i)=>s.special==='boost'?(i&&steps[i-1].special==='boost'?gr:++gr):0);
    this.jumps=[];let p=-1;steps.forEach((s,i)=>{const l=s.notes.filter(n=>n.h==='L');if(!l.length)return;if(p>=0&&l.length>1){const b=steps[p].notes.filter(n=>n.h==='L');if(b.length===1&&l[0].m-b[0].m>=7&&s.t-steps[p].t<=4)this.jumps.push({i:p,j:i,a:b[0].m,b:l[0].m})}p=i});
    this.reset()}
  reset(){this.broken=new Set();this.stamp=null;this.fin=null;this.bf=0;this.done=new Map();this.parts=[];this.rings=[];this.floats=[];this.falls=[];this.flash=new Map();this.queue=[];this.lastMult=1;this.multT=-1e9;this.sparkT=0}
  hit(i,grade='good'){if(!this.steps[i])return;this.done.set(i,'hit');this.queue.push(['hit',i,grade])}
  miss(i){if(!this.steps[i])return;this.done.set(i,'miss');if(this.grp[i])this.broken.add(this.grp[i]);this.queue.push(['miss',i])}
  spec(i){const p=this.steps[i].special;return p==='boost'&&this.broken.has(this.grp[i])?'':p||''}
  phrase(name,clean){this.queue.push(['stamp',{name:String(name||''),clean:!!clean}])}
  finish(grade=0){this.queue.push(['finish',HW.clamp(Math.round(grade)||0,0,3)])}
  wrong(m){this.queue.push(['wrong',m])}
  resize(){const r=HW.fit(this);if(r)this.sig='';return r}

  /* ---- projection: z = beats ahead of the hit line ---- */
  s(z){return 1/(1+this.K*Math.max(z,-1.2))}
  y(z){return this.yV+(this.yH-this.yV)*this.s(z)}
  px(x,z){return this.W/2+(x-this.W/2)*this.s(z)}
  layout(){
    const k=this.keys;k.resize();const sig=[this.W,this.H,this.dpr,k.lo,k.hi,k.W].join();if(sig===this.sig)return;this.sig=sig;
    const {W,H}=this,u=k.ww;this.yH=H-HW.clamp(H*.065,22,32);const top=H*.25,sf=1/(1+this.K*this.AHEAD);
    this.yV=(top-sf*this.yH)/(1-sf);this.yT=top;
    this.gw=HW.clamp(u*1.38,24,Math.max(44,Math.min(u*1.04,58)));this.gh=HW.clamp(this.gw*.68,19,32);
    this.paint();
  }
  /* lane strip between two z values */
  strip(g,xc,w,z0,z1){const a=this.s(z0),b=this.s(z1),c=this.W/2,y0=this.y(z0),y1=this.y(z1),l=xc-w/2-c,r=xc+w/2-c;
    g.beginPath();g.moveTo(c+l*a,y0);g.lineTo(c+r*a,y0);g.lineTo(c+r*b,y1);g.lineTo(c+l*b,y1);g.closePath()}

  /* ---- everything that never moves, painted once ---- */
  paint(){
    const {W,H,dpr,keys:k}=this,c=this.bg=document.createElement('canvas');c.width=this.canvas.width;c.height=this.canvas.height;const g=c.getContext('2d');
    /* pixel-art sky at 1/3 size, ordered dither between dusk bands */
    const P=3,w=Math.ceil(W/P),h=Math.ceil(H/P),sky=document.createElement('canvas');sky.width=w;sky.height=h;const q=sky.getContext('2d'),im=q.createImageData(w,h);
    const pal=[[20,16,52],[38,26,84],[74,36,112],[132,48,122],[204,74,104],[246,128,82],[255,188,104]],bay=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],hz=h*.36;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=Math.min(1,y/hz)**1.25*(pal.length-1.01),b=Math.floor(v),p=pal[b+((v-b)>(bay[(y&3)*4+(x&3)]+.5)/16?1:0)],i=(y*w+x)*4;
      im.data[i]=p[0];im.data[i+1]=p[1];im.data[i+2]=p[2];im.data[i+3]=255}
    q.putImageData(im,0,0);
    let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
    q.fillStyle='#fff3d6';for(let i=0;i<w*.16;i++){const y=rnd()*hz*.5|0;q.globalAlpha=.4+.6*rnd();q.fillRect(rnd()*w|0,y,1,1)}q.globalAlpha=1;
    /* tower blocks, three depths */
    const tower=(x,y,tw,col,lit,win)=>{x|=0;y|=0;tw|=0;q.fillStyle=col;q.fillRect(x,y,tw,h-y);q.fillRect(x+2,y-2,Math.max(2,tw*.4|0),2);
      for(let r=y+3;r<h;r+=win+2)for(let cx=x+2;cx<x+tw-win;cx+=win+2)if(rnd()<lit){q.fillStyle=rnd()<.75?'#ffcf5e':rnd()<.5?'#ff8f5a':'#8fe3e0';q.globalAlpha=.55+.45*rnd();q.fillRect(cx,r,win,win>1?win-1:1);q.globalAlpha=1}};
    for(let x=-3;x<w;){const tw=7+rnd()*11;tower(x,hz*(.72+rnd()*.25),tw,'#6b2c6c',.10,1);x+=tw+rnd()*3}
    for(let x=-6;x<w;){const tw=12+rnd()*14;tower(x,hz*(.86+rnd()*.38),tw,'#3d2160',.26,1);x+=tw+2+rnd()*9}
    for(const sgn of [-1,1])for(let j=0;j<3;j++){const tw=w*.085+rnd()*5,x=sgn<0?-4+j*tw*1.12:w+4-(j+1)*tw*1.12;tower(x,hz*(.98+j*.36+rnd()*.16),tw,'#22163f',.4,2)}
    /* our roof, and the aerial the notes are broadcast from */
    const cx=w/2|0,ry=this.yT/P|0,rw=(W*this.s(this.AHEAD))/P/2+3|0,at=Math.max(3,h*.035|0);this.aer={x:cx*P+P/2,y:at*P};
    q.fillStyle='#1b1430';q.fillRect(cx-rw,ry-3,rw*2,h);q.fillStyle='#4b3a72';q.fillRect(cx-rw,ry-3,rw*2,1);
    q.fillStyle='#1b1430';q.fillRect(cx-9,ry-9,18,7);q.fillStyle='#4b3a72';q.fillRect(cx-9,ry-9,18,1);
    q.strokeStyle='#1b1430';q.lineWidth=1;for(let y=ry-9;y>at;y--){const f=(y-at)/(ry-at),d=1+f*5|0;q.fillRect(cx-d,y,1,1);q.fillStyle='#1b1430';q.fillRect(cx+d,y,1,1);if(y%4===0)q.fillRect(cx-d,y,2*d,1);else q.fillRect(cx-d+((y%4)/4*2*d|0),y,1,1)}
    for(const [yy,l] of [[.2,9],[.36,12],[.5,7]]){const y=at+(ry-at)*yy|0;q.fillRect(cx-l,y,2*l+1,1);for(let i=-l;i<=l;i+=3)q.fillRect(cx+i,y-1,1,3)}
    g.imageSmoothingEnabled=false;g.setTransform(dpr,0,0,dpr,0,0);g.drawImage(sky,0,0,w*P,h*P);
    /* road */
    const zb=-.6,A=this.AHEAD;this.strip(g,W/2,W,zb,A);const gr=g.createLinearGradient(0,this.yT,0,H);gr.addColorStop(0,'#3a2a68');gr.addColorStop(.35,'#2c2154');gr.addColorStop(1,'#2a2050');g.fillStyle=gr;g.fill();
    k.whites.forEach((m,i)=>{if(i%2){this.strip(g,k.x(m),k.ww,zb,A);g.fillStyle='rgba(150,130,230,.10)';g.fill()}});
    for(const m of k.blacks){this.strip(g,k.x(m),k.w(m)*.86,zb,A);g.fillStyle='rgba(12,8,30,.62)';g.fill()}
    g.lineWidth=1;for(const m of k.whites){const x=this.keys.idx[m]*k.ww,C=m%12===0;if(!x)continue;if(!C&&m%12!==5)continue;
      g.strokeStyle=C?'rgba(190,170,255,.5)':'rgba(170,150,240,.22)';g.lineWidth=C?1.5:1;g.beginPath();g.moveTo(this.px(x,A),this.yT);g.lineTo(this.px(x,zb),this.y(zb));g.stroke()}
    /* hit line: an ink-edged rail with one socket per key */
    const y=this.yH,rh=HW.clamp(H*.02,6,10);g.fillStyle=HW.ink;g.fillRect(0,y-rh/2-3,W,rh+6);g.fillStyle='#7c6ab0';g.fillRect(0,y-rh/2,W,rh);g.fillStyle='#b9a8ea';g.fillRect(0,y-rh/2,W,2);
    for(const m of [...k.whites,...k.blacks]){const b=HW.black(m),r=Math.min(k.w(m)*(b?.34:.26),9),x=k.x(m);g.fillStyle=HW.ink;HW.cut(g,x-r-2,y-rh/2-2,2*r+4,rh+4,3);g.fill();g.fillStyle=b?'#3a2d62':HW.cream;g.fillRect(x-r,y-rh/2+1,2*r,rh-2)}
  }

  burst(x,n,cols,pow){for(let j=0;j<n;j++){if(this.parts.length>=170)this.parts.shift();const a=-Math.PI/2+(Math.random()-.5)*2.3,v=pow*(.35+Math.random()*.8);
    this.parts.push({x,y:this.yH-4,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:2+Math.random()*3.5,c:cols[j%cols.length],l:1,k:1/(420+Math.random()*380)})}}
  events(s){const t=s.t;
    for(const [kind,i,grade] of this.queue){
      if(kind==='wrong'){this.flash.set(i,t);continue}
      if(kind==='stamp'){this.stamp={...i,t};if(i.clean&&!s.reduce)this.burst(this.W/2,20,[HW.gold,'#fff','#5dffb0'],.4);continue}
      if(kind==='finish'){this.fin={t,grade:i};if(!s.reduce)for(let j=0;j<=i;j++)this.burst(this.W*(j+.5)/(i+1),34,[HW.gold,'#fff','#5dffb0'],.5);continue}
      const st=this.steps[i],z=st.t-s.pos;
      if(kind==='miss'){for(const n of st.notes)this.falls.push({n,x:this.px(this.keys.x(n.m),z),y:this.y(HW.clamp(z,-.3,7)),t,sc:this.s(z),d:Math.random()<.5?-1:1});continue}
      const best=grade==='perfect';let x=0;
      for(const n of st.notes){const kx=this.keys.x(n.m),c=HW[n.h];x+=kx/st.notes.length;this.rings.push({x:kx,t,m:n.m,best});
        if(!s.reduce)this.burst(kx,Math.min(best?16:10,Math.ceil(44/st.notes.length)),[HW.gold,'#fff',c.hi,HW.gold],(best?.42:.32)*HW.clamp(this.H/420,.8,1.2))}
      this.floats.push({x:HW.clamp(x,60,this.W-60),t,g:HW.grade[grade]||HW.grade.good,best});if(this.floats.length>4)this.floats.shift();
    }
    this.queue.length=0;if(this.rings.length>16)this.rings.splice(0,this.rings.length-16);
    if(s.mult!==this.lastMult){if(s.mult>this.lastMult)this.multT=t;this.lastMult=s.mult}
  }
  /* one gem; (x,y) is its centre on the road */
  gem(x,y,sc,n,o={}){
    const g=this.g,bl=HW.black(n.m),c=o.dead?HW.dead:o.ghost?{base:'#7fcdb0',hi:'#d6fff0',lo:'#3f8f77',pale:'#eafff8'}:o.sp==='golden'?{base:HW.gold,hi:'#fff7cf',lo:HW[n.h].lo,pale:'#fff3b0'}:HW[n.h],w=this.gw*sc*(bl?.94:1),h=this.gh*sc,th=h*.46,k=HW.clamp(3*sc,1.4,3.2),l=x-w/2,t=y-h/2-th*.6,cc=bl?h*.5:h*.24;
    if(!o.flat){g.fillStyle='rgba(10,6,26,.45)';HW.cut(g,l-k+3*sc,t+th+k,w+2*k,h+3*sc,cc);g.fill()}
    g.fillStyle=o.rim||HW.ink;HW.cut(g,l-k,t-k,w+2*k,h+th+2*k,cc+k*.5);g.fill();
    if(o.sp&&!o.dead){g.globalAlpha*=.4;g.fillStyle=o.sp==='boost'?'#5dffb0':HW.gold;HW.cut(g,l-k*3.5,t-k*3.5,w+7*k,h+th+7*k,cc+k*2);g.fill();g.globalAlpha/=.4;g.fillStyle=o.rim||(o.sp==='boost'?'#5dffb0':'#fff3b0');HW.cut(g,l-k*1.5,t-k*1.5,w+3*k,h+th+3*k,cc+k);g.fill()}
    if(o.rim||o.sp){g.fillStyle=HW.ink;HW.cut(g,l-k*.4,t-k*.4,w+k*.8,h+th+k*.8,cc);g.fill()}
    g.fillStyle=c.lo;HW.cut(g,l,t+th,w,h,cc);g.fill();
    if(bl){g.fillStyle=c.base;HW.cut(g,l,t,w,h,cc);g.fill();g.fillStyle='#241a42';const e=Math.max(1.6,h*.15);HW.cut(g,l+e*1.3,t+e,w-2.6*e,h-2*e,cc-e*.5);g.fill();g.fillStyle=c.hi;g.fillRect(l+cc,t+e*.25,w-2*cc,Math.max(1,e*.45))}
    else{g.fillStyle=c.base;HW.cut(g,l,t,w,h,cc);g.fill();g.fillStyle=c.hi;g.fillRect(l+cc,t+h*.06,w-2*cc,Math.max(1.2,h*.13));g.fillRect(l+h*.06,t+cc,Math.max(1,h*.1),h-2*cc)}
    if(sc>.43&&!o.nn){const p=Math.max(9,Math.min(h*.82,w*.52));HW.text(g,nm(n.m),x,t+h*.55,p,bl?c.pale:'#fff',HW.ink,bl?0.01:Math.max(1.6,p*.2))}
    if(n.f&&!o.dead&&!o.ghost&&sc>.62&&this.gw>=28){const r=Math.max(5.5,h*.27),bx=l+w-r*.1,by=t-r*.05;g.fillStyle=HW.ink;g.fillRect(bx-r-1.5,by-r-1.5,2*r+3,2*r+3);g.fillStyle=HW.cream;g.fillRect(bx-r,by-r,2*r,2*r);HW.text(g,n.f,bx,by+r*.1,r*1.75,c.lo)}
  }
  draw(s){
    this.resize();if(!this.W)return;this.layout();
    const {g,W,H,dpr,keys:k,steps,AHEAD:A}=this,t=s.t||0,pos=s.pos||0,dt=HW.clamp(t-this.now,0,50),red=!!s.reduce,sig=s.signal??.5,beat=red||s.beat==null||s.waiting?0:Math.max(0,1-(pos-Math.floor(pos))*2.5),mult=HW.clamp(s.mult||1,1,4),col=s.boosting?'#5dffb0':HW.level[mult],yH=this.yH,hid=HW.clamp(s.hidden||0,0,1),nn=s.mirrorNames===true,boost=HW.clamp(s.boost||0,0,1);
    this.now=t;this.events({...s,t,pos,mult});
    g.setTransform(1,0,0,1,0,0);g.drawImage(this.bg,0,0);g.setTransform(dpr,0,0,dpr,0,0);
    this.bf=red?+!!s.boosting:HW.clamp(this.bf+(s.boosting?dt/260:-dt/420),0,1);
    if(this.bf){g.globalAlpha=.3*this.bf;g.fillStyle='#23e08a';this.strip(g,W/2,W,-.6,A);g.fill();g.globalAlpha=.8*this.bf;for(let j=0;j<60;j++){const sd=j%2?1:-1,x=W/2+sd*(W*.5-(j*37%97)/97*W*.27),y=H*(.36+(j*53%89)/89*.4);if(Math.abs(x-W/2)<W/2*this.s(Math.max(0,((this.yH-this.yV)/(y-this.yV)-1)/this.K))+H*.06)continue;g.fillStyle=j%3?'#ffe27a':'#b8ffd9';g.fillRect(x|0,y|0,5,4)}g.globalAlpha=1}
    /* aerial: beacon and signal arcs */
    const {x:ax,y:ay}=this.aer;g.fillStyle=(red||t%1200<600)?'#ff5a4a':'#7a2a3a';g.fillRect(ax-3,ay-3,6,6);
    g.lineWidth=2.5;g.strokeStyle=col;const arcs=1+Math.round(sig*3);
    for(let j=0;j<arcs;j++){const f=red?(j+1)/4:((t/1500+j/arcs)%1),r=8+f*H*.15;g.globalAlpha=(1-f)*.95*(red?.7:1);for(const a of [0,Math.PI]){g.beginPath();g.arc(ax,ay,r,a-.62,a+.62);g.stroke()}}g.globalAlpha=1;
    /* equaliser towers along both rails */
    const n=15,cells=7;
    for(let j=n-1;j>=0;j--){const z=.35+j*(A-.5)/n,sc=this.s(z),y=this.y(z),wob=red?.5:.5+.5*Math.sin(t/(210+j*17%90)+j*2.1)*Math.cos(t/370+j*.8),lv=HW.clamp(.12+sig*(.28+.4*wob)+beat*.22*(j%2?1:.6)+(mult-1)*.07,.1,1),on=Math.max(1,Math.round(lv*cells)),bw=H*.052*sc,ch=H*.034*sc,off=W/2*sc+bw*.75;
      for(const sg of [-1,1]){const x=W/2+sg*off-bw/2;if(x<-bw||x>W)continue;g.fillStyle=HW.ink;g.fillRect(x-1.5,y-on*ch-1.5,bw+3,on*ch+3);
        for(let c=0;c<on;c++){g.fillStyle=c>=cells-2?'#ffef9a':col;g.globalAlpha=.62+.38*(c/on);g.fillRect(x,y-(c+1)*ch,bw,ch*.72)}g.globalAlpha=1}}
    /* beat and bar lines */
    for(let b=Math.ceil(pos-.35);b<=pos+A;b++){if(b<0)continue;const z=b-pos,y=this.y(z),bar=b%this.beatsPerBar===0,sc=this.s(z),x=W/2*(1-sc),fade=HW.clamp((A-z)*1.5,0,1);
      if(bar){g.globalAlpha=fade;g.fillStyle=HW.ink;g.fillRect(x,y-2*sc-1,W*sc,5*sc+2);g.fillStyle='#cdbcff';g.fillRect(x,y-2*sc,W*sc,4*sc)}
      if(bar&&sc>.42&&this.bars[b/this.beatsPerBar]!=null){const n=this.bars[b/this.beatsPerBar],p=HW.clamp(H*.042,14,20)*sc,w=p*(n>9?1.75:1.35),tx=x-w-5*sc;g.fillStyle=HW.ink;HW.cut(g,tx-2,y-p*.75-2,w+4,p*1.5+4,3);g.fill();g.fillStyle='#cdbcff';HW.cut(g,tx,y-p*.75,w,p*1.5,2);g.fill();HW.text(g,n,tx+w/2,y+p*.06,p*1.15,HW.ink)}
      if(!bar){g.globalAlpha=fade*.34;g.fillStyle='#b9a8ea';g.fillRect(x,y-.75,W*sc,1.5*sc+.4)}}
    g.globalAlpha=1;
    /* road edges: colour climbs with the multiplier */
    const flare=red?0:HW.clamp(1-(t-this.multT)/600,0,1);
    for(const sg of [-1,1]){const xa=W/2+sg*W/2*this.s(A),xb=W/2+sg*W/2*this.s(-.4),yb=this.y(-.4),ya=this.yT,e=2+mult*.9+beat*1.6+flare*6;
      const line=(w0,w1)=>{g.beginPath();g.moveTo(xa-w0/2,ya);g.lineTo(xa+w0/2,ya);g.lineTo(xb+w1/2,yb);g.lineTo(xb-w1/2,yb);g.fill()};
      if(mult>1){g.globalAlpha=.16+.12*beat+.3*flare;g.fillStyle=col;line(e*2,e*(5+mult*2.2));g.globalAlpha=1}
      g.fillStyle=HW.ink;line(e*.6+3,e*2+5);g.fillStyle=col;line(e*.6,e*2);g.fillStyle='rgba(255,255,255,.6)';line(e*.15,e*.55)}
    /* kerb lights roll by and fill up as the boost meter */
    {const p0=red?0:pos;for(let j=Math.floor((p0+A)*2);j>=Math.ceil(p0*2);j--){const z=j/2-p0,c=this.s(z),on=s.boosting||(boost&&z/A<=boost),e=Math.max(1.8,H*.013*c);for(const sg of [-1,1]){const x=W/2+sg*(W/2+4)*c,y=this.y(z);g.fillStyle=HW.ink;g.fillRect(x-e-1.5,y-e*1.6-1.5,2*e+3,e*2+3);g.fillStyle=on?HW.gold:'#4a3a70';g.fillRect(x-e,y-e*1.6,2*e,e*2)}}}
    for(const m in k.tg){const q=k.tg[m];g.fillStyle=HW[q.h].hi;for(const z of [.4,.9,1.5]){g.globalAlpha=.2;this.strip(g,k.x(q.m),k.w(q.m)*.9,-.7,z);g.fill()}g.globalAlpha=1}
    /* the lanes awaited now */
    const cur=steps[s.cur];
    if(cur&&!this.done.has(s.cur)){g.globalAlpha=s.waiting&&!red?.2+.1*Math.sin(t/200):.16;for(const q of cur.notes){this.strip(g,k.x(q.m),k.w(q.m),-.1,Math.max(.05,Math.min(A,s.waiting?2.2:cur.t-pos)));g.fillStyle=HW[q.h].hi;g.fill()}g.globalAlpha=1}
    /* visible steps */
    let i0=0,i1=steps.length;{let a=0,b=steps.length;while(a<b){const m=a+b>>1;steps[m].t<pos-this.maxD-.1?a=m+1:b=m}i0=a;b=steps.length;while(a<b){const m=a+b>>1;steps[m].t<=pos+A?a=m+1:b=m}i1=a}
    const wait=i=>s.waiting&&i===s.cur,held=[];
    /* tails */
    for(let i=i1-1;i>=i0;i--){const st=steps[i],d=this.done.get(i);
      for(const q of st.notes){let a=st.t-pos,b=Math.min(A,a+q.d-.12);if(wait(i)){b=Math.min(A,q.d-.12);a=0}
        if(q.d<=1&&d!=='hit'&&a<0&&!wait(i))continue;
        const x=k.x(q.m);if(d==='hit'){if(a<=0&&b>0)held.push([x,q]);a=Math.max(a,0)}else a=Math.max(a,hid?2.1*hid:-.35);if(b<=a+.02)continue;
        const c=d==='miss'?HW.dead:HW[q.h],hot=d==='hit',w=this.gw*(HW.black(q.m)?.3:.38);
        g.globalAlpha=d==='miss'?.35:1;this.strip(g,x,w+5,a,b);g.fillStyle=HW.ink;g.fill();this.strip(g,x,w,a,Math.max(a,b-.04));g.fillStyle=hot?c.hi:HW.black(q.m)?c.lo:c.base;g.fill();
        this.strip(g,x,w*.3,a,Math.max(a,b-.1));g.fillStyle=hot?'#fff0a0':c.hi;g.fill();g.globalAlpha=1}}
    /* beams and wrong-lane flashes */
    for(const r of this.rings){const f=(t-r.t)/360;if(f>=1)continue;const gr=g.createLinearGradient(0,yH,0,this.yT);gr.addColorStop(0,'rgba(255,226,110,.95)');gr.addColorStop(.6,'rgba(255,190,60,.4)');gr.addColorStop(1,'rgba(255,190,60,0)');
      g.globalAlpha=(1-f)*(r.best?.9:.6);g.fillStyle=gr;this.strip(g,r.x,k.w(r.m)*(1.15-.6*f),0,A);g.fill()}
    for(const [m,t0] of this.flash){const f=(t-t0)/560;if(f>=1){this.flash.delete(m);continue}g.globalAlpha=(1-f)*.85;g.fillStyle=HW.plumHi;this.strip(g,k.x(m),k.w(m)*1.1,-.4,A);g.fill()}
    g.globalAlpha=1;
    if(beat>.02){g.globalAlpha=beat*.4;g.fillStyle=col;g.fillRect(0,yH-3,W,6);g.globalAlpha=1}
    /* gems, far to near; the awaited step last so it stays on top */
    const step=i=>{const st=steps[i];if(this.done.has(i))return;let z=st.t-pos;const w=wait(i);if(w)z=0;if(z<-.45)return;const fh=hid?HW.clamp((z-2.1*hid)/.9,0,1):1;if(!fh)return;const nx=i===s.cur&&!hid;
      const pu=w&&!red?.5+.5*Math.sin(t/150):0,sc=this.s(z)*(w?1.06+.09*pu:1),y=this.y(z)-(w?2+3*pu:0);g.globalAlpha=HW.clamp((A-z)*1.8,0,1)*(z<0&&!w?1+z*1.6:1)*fh;
      for(const hd of ['L','R']){const ns=st.notes.filter(q=>q.h===hd);if(ns.length<2)continue;const a=this.px(k.x(ns[0].m),z),b=this.px(k.x(ns[ns.length-1].m),z),bh=this.gh*.34*sc,o=HW.clamp(2.6*sc,1.3,3),c=HW[hd];
        g.fillStyle=HW.ink;g.fillRect(a,y-bh/2-o,b-a,bh+2*o);g.fillStyle=c.lo;g.fillRect(a,y-bh/2,b-a,bh);g.fillStyle=c.hi;g.fillRect(a,y-bh/2,b-a,bh*.45)}
      for(const q of st.notes){const x=this.px(k.x(q.m),z);
        if(w&&!red){const f=(t/900)%1,r=this.gw*(.6+f*.55),al=g.globalAlpha;g.globalAlpha=(1-f)*.9;g.strokeStyle=HW.gold;g.lineWidth=3;HW.cut(g,x-r,y-r*.62,2*r,r*1.24,r*.3);g.stroke();g.globalAlpha=al}
        this.gem(x,y,sc,q,{rim:nx?HW.gold:null,sp:this.spec(i),nn});
        if(nx){const r=HW.clamp(this.gw*.24*sc,6,11),yy=y-this.gh*1.15*sc-(red?0:Math.abs(Math.sin(t/210))*5);g.beginPath();g.moveTo(x-r,yy-r*1.2);g.lineTo(x+r,yy-r*1.2);g.lineTo(x,yy);g.closePath();g.lineJoin='round';g.lineWidth=5;g.strokeStyle=HW.ink;g.stroke();g.fillStyle=HW.gold;g.fill()}}
      g.globalAlpha=1};
    for(const q of this.gates){const z=q.t-pos;if(z<.5||z>A)continue;const c=this.s(z),x=W/2,y=this.y(z),h=H*.36*c,w=W/2*c,pw=14*c,p=HW.clamp(H*.075,24,38)*Math.max(c,.55),e=q.checkpoint?'#7ff0a0':HW.gold;g.globalAlpha=HW.clamp((A-z)*1.6,0,1)*HW.clamp((z-.5)/1.2,0,1);
      for(const sg of [-1,1]){g.fillStyle=HW.ink;g.fillRect(x+sg*w-pw/2-2,y-h,pw+4,h);g.fillStyle=e;g.fillRect(x+sg*w-pw/2,y-h,pw,h);if(q.checkpoint){const f=9*c;for(let j=0;j<12;j++){g.fillStyle=(j%4+(j>>2))%2?HW.cream:HW.ink;g.fillRect(x+sg*w+(sg<0?-4*f:0)+j%4*f,y-h-3*f+(j>>2)*f,f+.5,f+.5)}}}
      g.fillStyle=HW.ink;g.fillRect(x-w-4,y-h-5*c-2,2*w+8,10*c+4);g.fillStyle=e;g.fillRect(x-w-2,y-h-5*c,2*w+4,10*c);g.font=HW.font(p);const tw=g.measureText(q.name).width+p;g.fillStyle=HW.ink;HW.cut(g,x-tw/2-5,y-h-p*.8-3,tw+10,p*1.6+6,7);g.fill();g.fillStyle=e;HW.cut(g,x-tw/2-2,y-h-p*.8,tw+4,p*1.6,5);g.fill();g.fillStyle='#2a2050';HW.cut(g,x-tw/2+1,y-h-p*.8+3,tw-2,p*1.6-6,4);g.fill();HW.text(g,q.name,x,y-h+p*.05,p,HW.cream);g.globalAlpha=1}
    if(!hid)for(const J of this.jumps){const zb=steps[J.j].t-pos;if(zb>4.2||zb<-.3||this.done.has(J.j)||this.done.get(J.i)==='miss')continue;let za=steps[J.i].t-pos;if(za>1.6&&J.i!==s.cur)continue;if(this.done.has(J.i)||za<0)za=0;
      const zc=Math.max(zb,0),sa=this.s(za),sb=this.s(zc),x0=this.px(k.x(J.a),za)+this.gw*.6*sa,y0=this.y(za)-this.gh*.5*sa,x1=this.px(k.x(J.b),zc)-this.gw*.75*sb,y1=this.y(zc)-this.gh*.3*sb;if(x1-x0<18)continue;const mx=(x0+x1)/2,my=Math.min(y0,y1)-Math.min(H*.1,(x1-x0)*.22),an=Math.atan2(y1-my,x1-mx),r=HW.clamp(13*sb,8,15);
      for(const [c,lw] of [[HW.ink,8],[HW.L.hi,4]]){g.strokeStyle=c;g.lineWidth=lw;g.setLineDash(lw<8?[9,7]:[]);g.lineDashOffset=red?0:-t/28;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(mx,my,x1-Math.cos(an)*r,y1-Math.sin(an)*r);g.stroke()}g.setLineDash([]);
      g.save();g.translate(x1,y1);g.rotate(an);g.beginPath();g.moveTo(0,0);g.lineTo(-r*1.35,-r*.85);g.lineTo(-r*1.35,r*.85);g.closePath();g.strokeStyle=HW.ink;g.lineWidth=5;g.stroke();g.fillStyle='#cfe4ff';g.fill();g.restore()}
    if(s.ghost)for(let i=s.ghost.length-1;i>=0;i--){const q=s.ghost[i],z=q.t-pos,b=Math.min(A,z+(q.d||.5)-.1);if(z>A||b<=0)continue;const x=k.x(q.m);g.globalAlpha=.4;if(b>Math.max(z,0)){this.strip(g,x,this.gw*.25,Math.max(z,0),b);g.fillStyle='#7fcdb0';g.fill()}
      g.globalAlpha=.62;if(z>0)this.gem(this.px(x,z),this.y(z),this.s(z)*.86,q,{ghost:1,nn});else{const r=this.gw*.36;g.fillStyle='#d6fff0';HW.cut(g,x-r,yH-r*.5,2*r,r,r*.35);g.fill()}g.globalAlpha=1}
    for(let i=i1-1;i>=i0;i--)if(!wait(i))step(i);
    if(s.waiting&&cur)step(s.cur);
    /* missed gems hop, go grey and drop */
    this.falls=this.falls.filter(f=>t-f.t<650);
    for(const f of this.falls){const e=(t-f.t)/650;g.save();g.globalAlpha=1-e*e;g.translate(f.x+(red?0:f.d*18*e),f.y+(red?0:-70*e+150*e*e));if(!red)g.rotate(f.d*e*.9);this.gem(0,0,Math.min(f.sc,1)*(1-.2*e),f.n,{dead:1,flat:1});g.restore()}
    /* held notes keep sparking at the key */
    for(const [x,q] of held){const f=red?.5:.5+.5*Math.sin(t/45+x),r=this.gw*(.26+.1*f),c=HW[q.h];g.fillStyle=HW.ink;HW.cut(g,x-r-3,yH-r*.6-3,2*r+6,r*1.2+6,r*.5);g.fill();g.fillStyle=HW.gold;HW.cut(g,x-r,yH-r*.6,2*r,r*1.2,r*.4);g.fill();g.fillStyle='#fff';HW.cut(g,x-r*.5,yH-r*.3,r,r*.6,r*.2);g.fill()}
    if(!red&&held.length&&t-this.sparkT>55){this.sparkT=t;const [x,q]=held[Math.random()*held.length|0];this.burst(x,2,[HW.gold,HW[q.h].hi],.2)}
    /* rings */
    this.rings=this.rings.filter(r=>t-r.t<460);
    for(const r of this.rings){const f=(t-r.t)/460,e=1-(1-f)**3,rr=red?this.gw*.7:this.gw*(.45+e*(r.best?1.25:.9));g.globalAlpha=1-f;
      for(const [c,lw] of [[HW.ink,9*(1-f)+3],[HW.gold,6*(1-f)+1.5]]){g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.ellipse(r.x,yH,rr,rr*.6,0,0,7);g.stroke()}
      if(f<.3){g.fillStyle='#fff';g.globalAlpha=1-f/.3;HW.cut(g,r.x-this.gw*.55,yH-this.gh*.55,this.gw*1.1,this.gh*1.1,8);g.fill()}}
    /* particles: square pixels with an ink edge */
    let w=0;for(const p of this.parts){p.l-=dt*p.k;if(p.l<=0)continue;p.vy+=.00085*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;this.parts[w++]=p}this.parts.length=w;
    g.globalAlpha=1;g.fillStyle=HW.ink;for(const p of this.parts){const r=p.r*(.4+.6*p.l);g.fillRect(p.x-r-1.2,p.y-r-1.2,2*r+2.4,2*r+2.4)}
    for(const p of this.parts){const r=p.r*(.4+.6*p.l);g.fillStyle=p.c;g.fillRect(p.x-r,p.y-r,2*r,2*r)}
    for(const [m,t0] of this.flash){const f=(t-t0)/560;g.globalAlpha=HW.clamp(2-2*f,0,1);HW.cross(g,k.x(m),yH-12,HW.clamp(k.ww*.34,8,14)*(red?1:1+.5*Math.max(0,1-f*5)),'#ff8fd0',5)}
    /* words */
    this.floats=this.floats.filter(f=>t-f.t<800);
    for(const f of this.floats){const e=(t-f.t)/800,pop=red?1:e<.12?.6+e/.12*.55:1.15-Math.min(.15,(e-.12)*1.2);g.globalAlpha=HW.clamp((1-e)*2.6,0,1);HW.text(g,f.g[0],f.x,yH-this.gh*1.5-(red?14:12+46*(1-(1-e)**2)),HW.clamp(H*.07,22,34)*(f.best?1.12:1)*pop,f.g[1],HW.ink,7)}
    g.globalAlpha=1;
    const S=this.stamp;if(S){const e=(t-S.t)/1300;if(e>=1)this.stamp=null;else{const p=HW.clamp(H*.09,30,48);g.globalAlpha=HW.clamp((1-e)*3,0,1);HW.text(g,S.name,W/2,H*.36,p*.6,HW.cream,HW.ink,6);if(S.clean)HW.text(g,'Clean!',W/2,H*.36+p*.95,p*(red||e>.1?1:2-e*10),HW.gold,HW.ink,9);g.globalAlpha=1}}
    const F=this.fin;if(F){const e=Math.min(1,(t-F.t)/1500),n=2+F.grade;if(!red&&e<1)for(let j=0;j<n;j++){const f=e*1.5-j*.14;if(f<=0||f>=1)continue;g.globalAlpha=1-f;g.strokeStyle=j%2?'#5dffb0':HW.gold;g.lineWidth=8;g.beginPath();g.arc(ax,ay,f*W*.62,0,7);g.stroke()}g.globalAlpha=HW.clamp(e*6,0,1);HW.text(g,['Signed off','Clear signal','Strong signal','Full signal'][F.grade],W/2,H*.45,HW.clamp(H*.1,32,52),F.grade?HW.gold:HW.cream,HW.ink,9);g.globalAlpha=1}
    if(this.hud){const p=HW.clamp(H*.05,16,24);
      const plate=(x,w,h,edge)=>{g.fillStyle=HW.ink;HW.cut(g,x-3,7,w+6,h+6,7);g.fill();g.fillStyle=edge;HW.cut(g,x,10,w,h,5);g.fill();g.fillStyle='#2a2050';HW.cut(g,x+3,13,w-6,h-6,4);g.fill()};
      if(s.chord){g.font=HW.font(p);const w=Math.max(p*3,g.measureText(s.chord).width+p*1.2);plate(12,w,p*1.75,'#7c6ab0');HW.text(g,s.chord,12+w/2,10+p*.92,p,HW.cream)}
      if(s.combo>1||mult>1){const a='x'+mult,b=s.combo+' in a row';g.font=HW.font(p*1.15);const wa=g.measureText(a).width;g.font=HW.font(p*.7);const w=wa+g.measureText(b).width+p*1.7,x=W-12-w;plate(x,w,p*1.75,col);HW.text(g,a,x+p*.55,10+p*.92,p*(1.15+.4*flare),col,HW.ink,3,'left');HW.text(g,b,x+p*1.1+wa,10+p*.94,p*.7,HW.cream,0,0,'left')}}
  }
}
