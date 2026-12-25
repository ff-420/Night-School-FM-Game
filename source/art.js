/* art.js - low-res "handheld era" scene art. Globals: drawScene, BOARD, FACE, ICONS, iconURL, PAL */
(function (G) {
'use strict';
const PAL = {
  ink:'#1b1430', white:'#fff8ea', cream:'#f7e6bd', creamSh:'#cbb491',
  s0:'#141034', s1:'#261a54', s2:'#4a2470', s3:'#84307a', s4:'#cc4a68', s5:'#f68052', s6:'#ffbc68',
  n0:'#0b0a26', n1:'#13123c', n2:'#221b58', n3:'#3a2474', n4:'#5c2f80', n5:'#8a3e80', n6:'#b8557a',
  t1:'#8a3a78', t2:'#6b2c6c', t3:'#3d2160', t4:'#22163f', t1n:'#43296f', t2n:'#33205c', t3n:'#231a4a', t4n:'#150f30',
  lit:'#ffcf5e', lit2:'#ff8f5a', cyan:'#8fe3e0', blue:'#3b82e0', blueHi:'#74b4ff',
  plum:'#352a52', plumHi:'#4b3a72', plumLt:'#7c6ab0', plumDk:'#261c40', lilac:'#b9a8ea', lilacHi:'#e2d8ff',
  screen:'#1d3b3a', screenHi:'#2b5450', screenSh:'#152d30', chalkA:'#3f6660', chalkB:'#6b968a', chalk:'#dfe9d8',
  green:'#4fd06c', greenHi:'#a5f0a0', greenSh:'#2c8a56', leaf:'#4fa84a', leafHi:'#9bd45c', leafSh:'#237a35',
  teal:'#1fa09a', tealHi:'#5fd6c4', tealSh:'#147078', tealDk:'#0f4a5a',
  hair:'#e0702c', hairHi:'#ffab4e', hairSh:'#ad4524', hairDk:'#74291f',
  skin:'#ffcfa6', skinSh:'#e99a76', skinHi:'#ffe6c8', blush:'#f8907c', freck:'#cf7a52', skinCool:'#c07c8c', trouDk:'#221a3e', line:'#8f3d33', mouth:'#5c1f33', tongue:'#ee6a64',
  trou:'#453870', trouHi:'#6657a0', trouSh:'#2f2550',
  gold:'#ffd23f', goldSh:'#c4851c', must:'#e39f2c', mustHi:'#ffe07a',
  lip:'#dc6a66', shade:'#d99aa0', red:'#e2482d', redSh:'#a02a2c', redHi:'#ff8a63', pink:'#f26d9b', violet:'#4b3a86',
  jkt:'#3a3563', jktSh:'#2a2448', hairG:'#c9c6dc', grey:'#77749a', greyHi:'#b5b2cc', greySh:'#4a4668',
  // wardrobe only (never used by the backdrop posteriser)
  stripe:'#f7e6be', emHi:'#5cc08a', em:'#24865c', emSh:'#17634a', emDk:'#0e4238', bkHi:'#554c74', bk:'#312b48', bkSh:'#231d38', bkDk:'#171228', orHi:'#ffc552', or:'#ff8b2b', orSh:'#d9561f', orDk:'#92331f', khHi:'#b7b070', kh:'#8d8b52', khSh:'#656a3e', khDk:'#444a30', crHi:'#e8667a', cr:'#bb344c', crSh:'#87253f', crDk:'#591b34', dnHi:'#86b0e2', dn:'#4f7cbf', dnSh:'#375a94', dnDk:'#28406e', brHi:'#c98a52', br:'#94582f', brSh:'#6c3c28', brDk:'#47261f'
};
const names = Object.keys(PAL), I = {}, RGB = [[0,0,0]], U32 = new Uint32Array(256);
names.forEach((n, i) => { const h = parseInt(PAL[n].slice(1), 16), c = [h >> 16, h >> 8 & 255, h & 255];
  I[n] = i + 1; RGB.push(c); U32[i + 1] = (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; });
const WARM = 253, LIGHT = 254, SHADE = 255; // LIGHT: disco/bulb glow, WARM: lava glow;               // special index: darken what is underneath

/* nearest-palette lookup on 15-bit colour */
let LUT = null;
function lut() {
  if (LUT) return LUT; LUT = new Uint8Array(32768);
  for (let i = 0; i < 32768; i++) {
    const r = (i >> 10) * 8.226, g = (i >> 5 & 31) * 8.226, b = (i & 31) * 8.226; let bd = 1e9, bi = 1;
    for (let k = 1; k < I.stripe; k++) { const c = RGB[k], dr = r - c[0], dg = g - c[1], db = b - c[2], d = dr*dr*.35 + dg*dg*.5 + db*db*.2; if (d < bd) { bd = d; bi = k; } }
    LUT[i] = bi;
  } return LUT;
}
const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const DITH = new Float32Array(16); for (let i = 0; i < 16; i++) DITH[i] = (BAYER[i] / 15 - .5) * 26;

/* ---------- index-colour rasteriser: hard pixels, no anti-aliasing ---------- */
const flatCache = new WeakMap();
function flat(p, closed) {        // catmull-rom through points; third element 1 = sharp corner
  const hit = flatCache.get(p); if (hit) return hit;
  const o = [], n = p.length, seg = closed ? n : n - 1;
  for (let i = 0; i < seg; i++) {
    const a = p[i], b = p[(i + 1) % n], z = closed ? p[(i - 1 + n) % n] : p[Math.max(0, i - 1)], y = closed ? p[(i + 2) % n] : p[Math.min(n - 1, i + 2)];
    const ax = a[2] ? (b[0]-a[0])*.8 : (b[0]-z[0])*.5, ay = a[2] ? (b[1]-a[1])*.8 : (b[1]-z[1])*.5;
    const bx = b[2] ? (b[0]-a[0])*.8 : (y[0]-a[0])*.5, by = b[2] ? (b[1]-a[1])*.8 : (y[1]-a[1])*.5;
    const L = Math.hypot(b[0]-a[0], b[1]-a[1]), N = Math.max(1, Math.min(10, Math.ceil(L / 2)));
    for (let k = 0; k < N; k++) { const t = k / N, t2 = t*t, t3 = t2*t, h1 = 2*t3-3*t2+1, h2 = t3-2*t2+t, h3 = 3*t2-2*t3, h4 = t3-t2;
      o.push(h1*a[0]+h2*ax+h3*b[0]+h4*bx, h1*a[1]+h2*ay+h3*b[1]+h4*by); }
  }
  if (!closed) o.push(p[n-1][0], p[n-1][1]);
  flatCache.set(p, o); return o;
}
function Ras(w, h) { this.w = w; this.h = h; this.b = new Uint8Array(w * h); this.st = []; this.reset(); }
Ras.prototype = {
  reset() { this.a = 1; this.c = 0; this.x = 0; this.y = 0; this.s = 1; },
  clear() { this.b.fill(0); this.reset(); this.st.length = 0; },
  push() { this.st.push([this.a, this.c, this.x, this.y, this.s]); },
  pop() { [this.a, this.c, this.x, this.y, this.s] = this.st.pop(); },
  move(x, y) { this.x += this.a * x - this.c * y; this.y += this.c * x + this.a * y; },
  rot(r, px, py) { this.move(px || 0, py || 0); const k = Math.cos(r), s = Math.sin(r), a = this.a, c = this.c; this.a = a*k - c*s; this.c = c*k + a*s; this.move(-(px || 0), -(py || 0)); },
  scale(s) { this.a *= s; this.c *= s; this.s *= s; },
  px(x, y, c, over) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (over && !over[this.b[i]]) return; this.b[i] = c; },
  dot(x, y, c, over) { this.px(this.a*x - this.c*y + this.x - .5, this.c*x + this.a*y + this.y - .5, c, over); },
  rect(x, y, w, h, c, over) { const x0 = Math.max(0, x | 0), x1 = Math.min(this.w, x + w | 0), y0 = Math.max(0, y | 0), y1 = Math.min(this.h, y + h | 0);
    for (let j = y0; j < y1; j++) for (let i = x0, q = j * this.w + x0; i < x1; i++, q++) if (!over || over[this.b[q]]) this.b[q] = c; },
  box(x, y, w, h, c) { this.rect(x, y, w, h, I.ink); this.rect(x + 1, y + 1, w - 2, h - 2, c); },
  tf(f) { const n = f.length, o = new Float32Array(n); for (let i = 0; i < n; i += 2) { o[i] = this.a*f[i] - this.c*f[i+1] + this.x; o[i+1] = this.c*f[i] + this.a*f[i+1] + this.y; } return o; },
  fill(p, col, over) {
    const q = this.tf(flat(p, true)), n = q.length, w = this.w; let y0 = 1e9, y1 = -1e9;
    for (let i = 1; i < n; i += 2) { if (q[i] < y0) y0 = q[i]; if (q[i] > y1) y1 = q[i]; }
    y0 = Math.max(0, Math.ceil(y0 - .5)); y1 = Math.min(this.h - 1, Math.floor(y1 - .5));
    const xs = [], ds = [];
    for (let y = y0; y <= y1; y++) { const c = y + .5; let m = 0;
      for (let i = 0; i < n; i += 2) { const j = i + 2 < n ? i + 2 : 0, ay = q[i+1], by = q[j+1];
        if ((ay <= c) !== (by <= c)) { const x = q[i] + (c - ay) / (by - ay) * (q[j] - q[i]), d = by > ay ? 1 : -1; let k = m++; while (k > 0 && xs[k-1] > x) { xs[k] = xs[k-1]; ds[k] = ds[k-1]; k--; } xs[k] = x; ds[k] = d; } }
      let wn = 0;
      for (let k = 0; k < m - 1; k++) { wn += ds[k]; if (!wn) continue; const a = Math.max(0, Math.ceil(xs[k] - .5)), e = Math.min(w, Math.ceil(xs[k+1] - .5));
        for (let x = a, r = y * w + a; x < e; x++, r++) if (!over || over[this.b[r]]) this.b[r] = col; } }
  },
  line(p, col, w0, w1, over, closed) {
    const q = this.tf(flat(p, !!closed)), n = q.length; if (closed) { const z = new Float32Array(n + 2); z.set(q); z[n] = q[0]; z[n+1] = q[1]; return this._ln(z, col, w0, w1, over); }
    this._ln(q, col, w0, w1, over);
  },
  _ln(q, col, w0, w1, over) {
    const n = q.length; w0 = (w0 || 1); w1 = w1 === undefined || w1 === null ? w0 : w1; let L = 0, i;
    for (i = 2; i < n; i += 2) L += Math.hypot(q[i]-q[i-2], q[i+1]-q[i-1]);
    const thin = Math.max(w0, w1) * this.s <= 1.45, pts = []; let d = 0;
    for (i = 2; i < n; i += 2) { const dx = q[i]-q[i-2], dy = q[i+1]-q[i-1], l = Math.hypot(dx, dy), N = Math.max(1, Math.ceil(l * 2));
      for (let k = 0; k <= N; k++) { const x = q[i-2] + dx*k/N, y = q[i-1] + dy*k/N;
        if (thin) { const X = Math.floor(x), Y = Math.floor(y), m = pts.length; if (m && pts[m-1][0] === X && pts[m-1][1] === Y) continue;
          if (m > 1 && Math.abs(pts[m-2][0]-X) === 1 && Math.abs(pts[m-2][1]-Y) === 1) pts.pop(); pts.push([X, Y]); }
        else { const t = L ? (d + l*k/N) / L : 0, r = Math.max(.55, (w0 + (w1 - w0) * t) * this.s / 2), a = Math.ceil(x-r-.5), b = Math.floor(x+r-.5), c = Math.ceil(y-r-.5), e = Math.floor(y+r-.5);
          for (let v = c; v <= e; v++) for (let u = a; u <= b; u++) if ((u+.5-x)*(u+.5-x) + (v+.5-y)*(v+.5-y) <= r*r) this.px(u, v, col, over); } }
      d += l; }
    if (thin) for (const z of pts) this.px(z[0], z[1], col, over);
  },
  shape(p, col, ink, w) { this.fill(p, col); this.line(p, ink || I.ink, w || 1, w || 1, null, true); },
  outline(c) { const b = this.b, w = this.w, h = this.h, o = b.slice();
    for (let y = 0; y < h; y++) for (let x = 0, i = y * w; x < w; x++, i++) if (!o[i] && ((x && o[i-1]) || (x < w-1 && o[i+1]) || (y && o[i-w]) || (y < h-1 && o[i+w]))) b[i] = c; }
};
const ell = (x, y, rx, ry, r) => { const o = [], k = Math.cos(r||0), s = Math.sin(r||0); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, u = Math.cos(a)*rx, v = Math.sin(a)*ry; o.push([x+u*k-v*s, y+u*s+v*k]); } return o; };
const only = (...n) => { const m = new Uint8Array(256); n.forEach(k => m[I[k]] = 1); return m; };
const poly = p => p.map(q => [q[0], q[1], 1]);

/* ---------- Professor Dot Marlowe: about 3.4 heads tall, posed on a small skeleton; origin between her feet, y up is negative ---------- */
const onSkin = only('skin','skinSh','blush','skinHi'), onJ = only('jkt'), onSk = only('skin'), onHairAll = only('hair','hairSh','hairHi');
const FACEP = [[-19.4,-101],[-20.8,-92],[-20.2,-84],[-16.6,-75.6],[-10,-68.4],[-3.4,-63.6],[1.4,-62.4],[6,-63.8],[12.4,-69],[17.8,-76.4],[20.4,-85],[20.8,-93],[20,-101],[10,-112],[-10,-112]];
const FACES = [[-24,-99],[-18.2,-90],[-17,-83],[-12.6,-75],[-6,-68.6],[0,-65],[5,-64.8],[4,-60],[-8,-60],[-24,-74]];
// curls: x, y, radius, layer (0 = back/shadow, 1 = body, 2 = lit)
const CURLS = [[-31,-74,7,0],[31,-75,7,0],[-25,-69,6,0],[26,-70,6,0],[-37,-84,8,0],[37,-85,8,0],
  [-38,-96,8.6,1],[38,-97,8.6,1],[-34,-109,9,1],[34,-110,9,1],[-24,-119,9.4,1],[24,-120,9.4,1],[-11,-125,9.4,1],[11,-126,9.4,1],[0,-121,9,1],
  [-29,-100,8,1],[29,-101,8,1],[-18,-111,8,2],[17,-112,8,2],[-1,-115,8,2],[-27,-111,6.6,2],[7,-120,6.6,2],[-14,-119,6,2],[27,-112,6.4,2]];
const FRINGE = [[-19.6,-101.4,5.4],[19,-102.6,5.2],[12.6,-107.6,6.2],[-13,-106.4,6.6],[4,-108.4,6.6],[-4.6,-105.4,7]];
function curl(R, x, y, r, l) {
  const c = [[I.hairDk,I.hairSh,I.hairSh],[I.hairDk,I.hair,I.hairSh],[I.hairSh,I.hair,I.hairHi]][l];
  R.fill(ell(x, y, r, r), c[0]); R.fill(ell(x - .7, y - .9, r - 1.3, r - 1.3), c[1]);
  R.line([[x - r*.62, y + r*.05],[x - r*.45, y - r*.5],[x + r*.1, y - r*.66],[x + r*.5, y - r*.3]], l === 2 ? I.hairHi : l ? I.hairHi : I.hair, l ? 1.7 : 1.2, 1);
  if (r * R.s > 5.4) R.line([[x + r*.5, y - r*.02],[x + r*.1, y + r*.42],[x - r*.3, y + r*.12],[x, y - r*.14]], c[0], 1);
}
/* cel shading: hard planes from one light. Low sun behind her on the right = tomato-orange rim; left side falls into cool shadow */
const RIM = new Uint8Array(256), COOL = new Uint8Array(256);
for (const [k, v] of Object.entries({redHi:'teal tealSh tealHi tealDk hair hairSh hairHi hairDk plumLt plumHi lilac green greenSh grey greyHi emHi em emSh cr crHi crSh dnHi dn dnSh br brHi brSh khHi kh khSh', red:'trou trouSh trouHi jkt jktSh plum plumDk greySh bk bkHi bkSh', s6:'skin skinSh skinHi cream creamSh white gold goldSh or orHi orSh stripe'})) v.split(' ').forEach(n => RIM[I[n]] = I[k]);
for (const [a, b] of [['teal','tealSh'],['tealSh','tealDk'],['tealHi','teal'],['hair','hairSh'],['hairHi','hair'],['hairSh','hairDk'],['skin','skinCool'],['skinSh','skinCool'],['trou','trouSh'],['trouHi','trouSh'],['trouSh','trouDk'],['white','lilac'],['lilac','plumLt'],['cream','creamSh'],['creamSh','plumLt'],['gold','goldSh'],['green','greenSh'],['jkt','jktSh'],['plumLt','plumHi'],['plumHi','plum'],['plum','plumDk'],['greyHi','grey'],['grey','greySh'],['greySh','plumDk'],['jktSh','trouDk'],['stripe','creamSh'],['emHi','em'],['em','emSh'],['emSh','emDk'],['bkHi','bk'],['bk','bkSh'],['bkSh','bkDk'],['orHi','or'],['or','orSh'],['orSh','orDk'],['khHi','kh'],['kh','khSh'],['khSh','khDk'],['crHi','cr'],['cr','crSh'],['crSh','crDk'],['dnHi','dn'],['dn','dnSh'],['dnSh','dnDk'],['brHi','br'],['br','brSh'],['brSh','brDk']]) COOL[I[a]] = I[b];
function celPass(R, x0, y0, x1, y1) {
  const b = R.b, w = R.w; x0 = Math.max(4, x0); x1 = Math.min(w - 4, x1); y0 = Math.max(2, y0); y1 = Math.min(R.h - 3, y1); const o = (y0 - 2) * w, src = b.slice(o, (y1 + 3) * w);
  for (let y = y0; y < y1; y++) for (let x = x0, i = y * w + x0 - o; x < x1; x++, i++) { const c = src[i]; if (!c || c === I.ink || c >= 253) continue; const e = k => !src[k] || src[k] >= 253;
    if (RIM[c] && (e(i + 2 - w) || e(i + 3 - w)) && (e(i + 3) || e(i + 2 - w * 2))) b[i + o] = RIM[c]; else if (COOL[c] && (e(i - 3) || e(i - 4 + w))) b[i + o] = COOL[c]; }
}
/* crisp cast shadow of a limb on whatever is already drawn */
function castLine(R, p, w0, w1) { for (const [a, b] of [['tealSh','tealDk'],['teal','tealSh'],['trouSh','trouDk'],['trou','trouSh'],['skin','skinCool'],['cream','creamSh'],['jktSh','trouDk']]) R.line(p, I[b], w0, w1, only(a)); }

/* wardrobe: garments share one body; colours are swapped in, details are drawn on top */
const OUTFITS = [
  {id:'track', name:'Track jacket', price:0, blurb:'Teal zip-up, two stripes, backstage pass. The classic.'},
  {id:'base', name:'Gym kit', price:0, blurb:'Sleeveless top, bike shorts, trainers. For carrying speakers up nine floors.'},
  {id:'recital', name:'Recital velvet', price:0, blurb:'Emerald blazer, black dress, best behaviour.', blurb3:'Burgundy jacket, long skirt, best behaviour.'},
  {id:'raver', name:'Rave puffer', price:20, blurb:'UV orange puffer, cargos and a bucket hat. Bring water.', name3:'Rave jacket', blurb3:'Dark jacket, green trim, very pink trousers. Bring water.'},
  {id:'lingerie', name:'Bra and panties', price:0, need:24, blurb:'Matching set, nothing over it. Earned, not bought.'},
  {id:'winter', name:'Winter knit', price:0, blurb:'Snowflake jumper, big scarf, sensible boots.', name3:'Winter layers', blurb3:'Rust jacket, big scarf, blue trousers.'},
  {id:'denim', name:'Denim and pins', price:15, blurb:'Pin badges, stripy top, jeans with room to dance.', name3:'Double denim', blurb3:'Denim on denim, gold stripes, room to dance.'},
  {id:'conductor', name:'Tailcoat', price:30, blurb:'Waistcoat, bow tie and tails. The baton finally makes sense.', blurb3:'Midnight jacket, pale collar and tails. The baton finally makes sense.'}
];
const swap = (j, t, top) => { const m = new Uint8Array(256); for (let i = 0; i < 256; i++) m[i] = i; const set = (a, b) => ['Hi','','Sh','Dk'].forEach(s => { m[I[a + s]] = I[b + s]; }); if (j) set('teal', j); if (t) set('trou', t); if (top) { m[I.jktSh] = I[top[0]]; m[I.jkt] = I[top[1]]; } return m; };
const FIT = {   // leg = thigh, knee, ankle widths; puff = extra sleeve width
  track:{map:null, leg:[16.4,10,8.6], puff:0, shoe:'trainer', stripes:1},
  recital:{map:swap('em','bk',['bkSh','bk']), leg:[13,8.6,6.2], puff:0, shoe:'flat'},
  raver:{map:swap('or','kh',['bkSh','bk']), leg:[17,12,11], puff:2.6, shoe:'trainer', hat:1},
  lingerie:{map:swap(null,'pink',['pink','pink']), leg:[14,9,7], puff:0, shoe:'flat', lingerie:1},
  winter:{map:swap('cr',null,null), leg:[16,10,8.4], puff:1.2, shoe:'boot'},
  denim:{map:swap('dn','dn',['white','white']), leg:[16.6,12,13], puff:.4, shoe:'trainer'},
  conductor:{map:swap('bk','bk',['white','white']), leg:[15.6,9.6,8], puff:0, shoe:'flat'}
};
function snow(R, x, y, c) { for (const d of [[0,0],[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,-1],[1,-1],[-1,1]]) R.dot(x + d[0], y + d[1], c); }

/* two-bone IK: joint between a and b for bone lengths l1, l2, bending to side s */
function ik(a, b, l1, l2, s) { let dx = b[0]-a[0], dy = b[1]-a[1], d = Math.hypot(dx, dy) || .01; const m = Math.min(d, l1 + l2 - .3), u = (l1*l1 - l2*l2 + m*m) / (2*m), h = Math.sqrt(Math.max(0, l1*l1 - u*u)); dx /= d; dy /= d; return [a[0] + dx*u - dy*h*s, a[1] + dy*u + dx*h*s]; }
/* pose = numbers only, so any two can be eased between:
   0-2 hip x,y,tilt  3-5 chest x,y,tilt  6-8 head dx,dy,tilt  9-10 shoulder lift L,R
   11-13 wrist L x,y + hand angle  14 elbow side  15-17 wrist R  18 elbow side  19-21 foot L x,y,rot  22-24 foot R  25-26 knee side  27 baton angle */
const POSE = {
  neutral:{p:[-3,-54,-.13, .5,-82,.1, 0,0,-.07, 0,-.5, -14,-61,.85,1, 17.5,-55.5,1.3,-1, -7,0,0, 12,0,0, .5,-.6, 1.15], hl:'hip', hr:'grip', b:[[1.4,.4],[-3.4,-3]], e:['low','open'], l:[0,0]},
  happy:  {p:[1,-55,.06, 0,-84,-.05, 0,-1,.09, 2,2, -30,-101,-1.95,-1, 28,-110,-1.3,1, -12,-7,.35, 11,-2,-.25, 1,-1, -.95], hl:'open', hr:'grip', b:[[-2,-2],[-2.4,-2]], e:['arc','arc'], l:[0,0]},
  think:  {p:[3,-54,.12, -.5,-82,-.09, -1,0,-.12, 0,0, 4,-67,-.1,1, 10,-84.5,-2.15,-1, -9,0,0, 9,0,0, .4,-.5, 0], hl:'fist', hr:'chin', b:[[1.8,.8],[-3.8,-3.2]], e:['half','open'], l:[1.6,-2.4]},
  wince:  {p:[3,-50,.1, -3,-76,-.14, -2,2,-.16, 5,5, -23,-87,-1.35,-1, 17,-85,-1.75,1, -4,0,0, 9,-6,.3, -.9,.8, 0], hl:'fist', hr:'fist', b:[[3.4,-.6],[3,-.4]], e:['squeeze','open'], l:[-1,.6]},
  proud:  {p:[3,-54,.1, 0,-83,-.06, 1,-1.5,.09, 1,1, 5,-68,-.2,1, -4,-71,3.3,-1, -10,0,0, 10,0,0, .7,-.7, 0], hl:'tuck', hr:'none', b:[[-1,.6],[-3.6,-1.6]], e:['shut','shut'], l:[0,0], fold:1},
  wave:   {p:[-3,-54,-.12, 1.5,-82,.12, 0,0,.05, 0,2, -14,-61,.85,1, 32,-90,-.75,1, -9,0,0, 13,0,0, .4,-.7, -.72], hl:'hip', hr:'grip'},
  talk1:  {p:[-3,-54,-.12, .5,-82,.09, 0,0,.03, 0,1, -14,-61,.85,1, 27,-78,-.75,1, -7,0,0, 12,0,0, .5,-.6, 0], hl:'hip', hr:'open'},
  talk2:  {p:[2,-54,.08, -.5,-82,-.05, -1,0,-.05, 0,0, -14,-61,.85,1, 27,-71,-.15,1, -10,0,0, 9,0,0, .6,-.5, 0], hl:'hip', hr:'palm'},
  talk3:  {p:[-2,-54,-.09, .5,-82,.07, 0,0,.06, 0,1, -26,-76,-2.35,-1, 26,-80,-.8,1, -8,0,0, 11,0,0, .5,-.6, 0], hl:'open', hr:'open'},
  twirl:  {p:[3,-54,.11, 0,-82,-.07, 1,0,.07, 0,1, -14,-61,.85,1, 24,-84,-1.3,1, -11,0,0, 8,0,0, .6,-.4, 0], hl:'hip', hr:'grip', b:[[.8,.2],[-2.6,-2]], e:['low','low'], l:[2,-.6]},
  lean:   {p:[-1,-54,-.1, 6,-81,.16, 1,0,.1, 0,3, -13,-61,.85,1, 38,-93,-.35,1, -2,0,0, -9,0,0, -.3,.7, 0], hl:'hip', hr:'drape', b:[[1.6,.6],[-3.6,-3]], e:['low','low'], l:[-2,0]},
  side:   {p:[3,-54,.1, 0,-82,-.06, 0,0,-.08, 0,0, 5,-68,-.2,1, -4,-71,3.3,-1, -10,0,0, 10,0,0, .7,-.7, 0], hl:'tuck', hr:'none', b:[[2,.8],[-3.8,-3]], e:['low','low'], l:[2.2,0], fold:1}
};
function eye(R, sd, st, lx, ly) {
  const cx = sd < 0 ? -8.4 : 10.6, cy = -84.6, w = sd < 0 ? 5.9 : 5.5, h = 6, X = v => cx + v * w, o = sd;
  if (st === 'arc') { R.line([[X(-1),cy+2],[X(-.6),cy-2.6],[cx,cy-4.2],[X(.6),cy-2.6],[X(1),cy+2]], I.ink, 2.6, 2.6); return; }
  if (st === 'shut') { R.line([[X(-1),cy-.6],[X(-.5),cy+2.4],[cx,cy+3],[X(.5),cy+2.4],[X(1),cy-.6]], I.ink, 2.3, 2.3); R.line([[X(o*.9),cy+.6],[X(o*1.35),cy+2.2]], I.ink, 1.2); R.line([[X(o*.6),cy+2],[X(o*.9),cy+4.4]], I.ink, 1); return; }
  if (st === 'squeeze') { R.line([[X(o*.9),cy-4.4,1],[X(-o*.8),cy+.2,1],[X(o*.9),cy+4.2,1]], I.ink, 2.4); return; }
  R.fill([[X(-1.1),cy-2],[X(-.8),cy-6.6],[cx,cy-8.2],[X(.8),cy-6.6],[X(1.1),cy-2]], I.shade, onSkin); const E = ell(cx, cy, w, h); R.fill(E, I.white); R.fill([[X(-1.1),cy-1],[X(-1),cy-9],[X(1),cy-9],[X(1.1),cy-1],[X(.6),cy-4.6],[X(-.6),cy-4.6]], I.lilac, only('white'));
  const on = only('white','lilac'), ix = cx + lx * .9 + .3, iy = cy + 1 + ly; R.fill(ell(ix, iy, w * .74, h * .82), I.ink, on); const k = only('ink');
  R.fill(ell(ix, iy + 1.6, w * .56, h * .54), I.greenSh, k); R.fill(ell(ix, iy + 3.2, w * .42, h * .26), I.green, only('greenSh')); R.fill(ell(ix, iy + .4, w * .3, h * .36), I.ink, only('greenSh','green'));
  R.fill(ell(ix - w * .26, iy - h * .38, 1.9, 2.2), I.white, only('ink','greenSh')); R.dot(ix + w * .34, iy + h * .3, I.white); 
  if (st === 'low') { R.fill([[X(-1.2),cy-9],[X(1.2),cy-9],[X(1.1),cy-2],[cx,cy-3.2],[X(-1.1),cy-2]], I.shade, only('white','lilac','ink','green','greenSh')); R.line([[X(-1.05),cy-1.6],[cx,cy-3],[X(1.05),cy-1.6]], I.ink, 3, 3); }
  else if (st === 'half') { R.fill([[X(-1.2),cy-9],[X(1.2),cy-9],[X(1.1),cy-1.4],[cx,cy-2.2],[X(-1.1),cy-1.4]], I.skinSh, only('white','lilac','ink','green','greenSh')); R.line([[X(-1.05),cy-.6],[cx,cy-2],[X(1.05),cy-.6]], I.ink, 2.6); }
  else R.line([[X(-1),cy-1.6],[X(-.72),cy-4.4],[cx,cy-5.6],[X(.72),cy-4.4],[X(1),cy-1.6]], I.ink, 3, 3);
  R.line([[X(o*.9),cy-2.2],[X(o*1.24),cy-3.8],[X(o*1.5),cy-6]], I.ink, 2.4, 1);
  R.line([[X(-.4),cy+h+.6],[X(.4),cy+h+.6]], I.skinSh, 1, 1, onSkin);
}
const M0 = [1.6, -71.6];
const MOUTH = {
  grin(R, w, h, big) { const x = M0[0], y = M0[1], m = [[x-w,y-1,1],[x,y-.4],[x+w,y-1.8,1],[x+w*.74,y+h*.62],[x+.4,y+h],[x-w*.7,y+h*.66]]; R.fill(m, I.mouth);
    R.fill([[x-w,y-1,1],[x,y-.4],[x+w,y-1.8,1],[x+w*.8,y+h*.34],[x,y+(big ? h*.5 : h)],[x-w*.8,y+h*.4]], I.white, only('mouth')); if (big) R.fill(ell(x+.6, y+h, w*.55, h*.34), I.tongue, only('mouth'));
    R.line(m, I.ink, 1.1, 1.1, null, true);  R.line([[x+w,y-3.2],[x+w+1.6,y-1]], I.line, 1); R.line([[x-w-1,y-2],[x-w-.4,y]], I.line, 1); },
  neutral(R) { const x = M0[0], y = M0[1]; R.fill([[x-3.6,y+.6],[x,y+1],[x+4,y],[x+2.6,y+3.4],[x-1,y+3.6]], I.lip); R.line([[x-5.4,y-.6],[x-2.4,y+.7],[x+1.4,y+.7],[x+4.6,y-.8],[x+6.8,y-3]], I.ink, 1.5, 1.5); R.line([[x+6.8,y-4.6],[x+8,y-2.8]], I.skinSh, 1); }, happy(R) { MOUTH.grin(R, 7, 6.4, 1); },
  proud(R) { const x = M0[0], y = M0[1]; R.line([[x-6,y-1.6],[x-2,y+1.8],[x+3,y+1.6],[x+8,y-3]], I.ink, 1.9, 1.6); R.line([[x+7,y-4.6],[x+9.2,y-2.4]], I.line, 1); R.fill([[x-2.6,y+2],[x+3.6,y+1.6],[x+.8,y+4.4]], I.lip); },
  think(R) { const x = M0[0], y = M0[1]; R.line([[x-3,y+1.6],[x,y],[x+3,y+.6],[x+5.4,y-1]], I.ink, 1.8); },
  wince(R) { const x = M0[0], y = M0[1], m = [[x-7,y-1.6,1],[x-2.4,y-2.6],[x+2,y-1.6],[x+7,y-2.8,1],[x+6.4,y+3,1],[x+1,y+2.4],[x-6,y+3.4,1]]; R.fill(m, I.white); R.line([[x-6,y+.6],[x+6.4,y]], I.plumLt, 1); for (const v of [-3.4, .3, 3.8]) R.line([[x+v,y-2],[x+v,y+2.6]], I.plumLt, 1, 1, only('white')); R.line(m, I.ink, 1.3, 1.3, null, true); },
  a(R) { MOUTH.grin(R, 5.6, 6.6, 1); }, b(R) { const x = M0[0], y = M0[1] + 1; R.shape(ell(x, y, 2.8, 3.2), I.mouth); R.fill(ell(x, y + 1.8, 1.8, 1.2), I.tongue, only('mouth')); }, c(R) { const x = M0[0], y = M0[1], m = [[x-4.6,y,1],[x,y-.4],[x+4.6,y-.6,1],[x+3,y+3],[x-3,y+3.2]]; R.shape(m, I.mouth); R.fill([[x-3.6,y,1],[x+3.6,y,1],[x+3,y+1.4],[x-3,y+1.4]], I.white, only('mouth')); }
};
function shoe(R, x, y, dir, r) { R.push(); R.move(x, y); R.rot(r || 0, -dir * 6, 0); R.scale(.92); 
  const S = p => p.map(q => [q[0] * dir, q[1], q[2]]); R.shape(S([[-6.4,-1],[-6.6,-7],[-5.6,-12,1],[3,-12,1],[6,-8.6],[11.4,-6.6],[13.2,-3],[13,-1]]), I.white); R.fill(S([[-6.4,-1],[-6.6,-7],[-5.6,-12],[-2.6,-12],[-3,-6],[0,-3.4],[13,-3.4],[13,-1]]), I.lilac, only('white'));
  R.shape(S([[-7.4,-3.4,1],[13.6,-3.4,1],[13.8,0,1],[-7.4,0,1]]), I.cream); R.line(S([[-6.4,-1],[12.6,-1]]), I.creamSh, 1); R.line(S([[-1,-6],[3,-10]]), I.red, 1.7); R.line(S([[2,-5],[5.4,-8]]), I.red, 1.7); R.line(S([[7.6,-6.6],[8.6,-4.4]]), I.plumLt, 1); R.fill(S([[8.4,-5.6,1],[11.4,-4.4,1],[10,-3.6,1]]), I.white); R.line(S([[4,-2.6],[11,-2.6]]), I.white, 1); R.pop(); }
/* hands: drawn along +x from the wrist, m = which side the thumb is on */
function hand(R, x, y, a, kind, m) {
  if (kind === 'none') return; R.push(); R.move(x, y); R.rot(a); const Y = q => q.map(v => [v[0], v[1] * m, v[2]]), sk = p => { R.fill(Y(p), I.skin); R.line(Y(p), I.ink, 1, 1, null, true); }, ln = (p, c) => R.line(Y(p), c || I.line, 1);
  const finger = (x0, y0, x1, y1, w) => { R.line(Y([[x0,y0],[x1,y1]]), I.ink, w + 2, w + 1.7); }, fing2 = (x0, y0, x1, y1, w) => R.line(Y([[x0,y0],[x1,y1]]), I.skin, w, w - .3);
  if (kind === 'open' || kind === 'palm') { const f = kind === 'open' ? [[4.4,-2.4,9.4,-5.4],[5.4,-.9,11.4,-2],[5.4,.8,11.4,1.6],[4.6,2.2,9.6,4.6]] : [[4.4,-2.2,10.4,-3.6],[5.4,-.8,12,-1.2],[5.4,.8,12,1.3],[4.6,2.2,10.2,3.7]], th = kind === 'open' ? [2,-2.4,4.2,-7.6] : [2,-2.2,6,-6.6];
    for (const q of [th, ...f]) finger(...q, 2); R.fill(ell(3.4, 0, 4.6, 4.3), I.ink); for (const q of [th, ...f]) fing2(...q, 2.1); R.fill(ell(3.3, 0, 3.7, 3.4), I.skin); R.fill(Y([[0,1],[4,1.6],[6,3],[3,3.8],[0,3]]), I.skinSh, onSk); ln([[8,-1.6],[9,-1.8]], I.pink); R.line(Y([[8.2,-2.4],[8.6,-.4]]), I.cream, 1.4); }
  else if (kind === 'hip') { sk([[-1,-2.6],[3,-3.4],[7,-2.6],[9.4,-.4],[9,2],[6,3.6],[2,3.4],[-1,2.6]]); ln([[5.6,-1.4],[9,-.2]]); ln([[5.2,.6],[8.8,1.6]]); R.fill(Y([[0,1.4],[4,2],[6,3.4],[2,3.4],[0,2.6]]), I.skinSh, onSk); sk([[1.4,-3],[3.6,-5.4],[6.6,-5.2],[6.6,-3.6],[4,-2.4]]); R.line([[7,-1.6*m],[7.4,.2*m]], I.cream, 1.2); }
  else if (kind === 'drape') { sk([[-1,-2.6],[4,-3.2],[8,-1.6],[10,2],[10,6],[7.6,6.4],[6.8,3],[3,2.8],[-1,2.6]]); ln([[7.6,.6],[8.8,5.6]]); ln([[6,.4],[7,3]]); R.line(Y([[8.6,3.6],[10,3.4]]), I.cream, 1.3); }
  else if (kind === 'tuck') { sk([[-1,-2.6],[3,-3],[7.4,-3.2],[9,-1.8],[9.4,1.2],[7.6,3.2],[2,3],[-1,2.6]]); ln([[4.4,-1.4],[8.6,-1.2]]); ln([[4.6,.4],[8.8,.6]]); ln([[4,1.9],[7.6,2]]); R.line(Y([[6.6,-3],[6.8,-1.6]]), I.cream, 1.2); }
  else if (kind === 'chin') { sk([[-1,-2.6],[3,-3.4],[6.4,-2.8],[7.6,0],[6.4,2.8],[2,3.2],[-1,2.6]]); ln([[3,1.4],[6.6,1.2]]); ln([[3.4,0],[7,-.4]]); for (const q of [[4,-2.4,9.4,-4.4]]) { finger(...q, 2); fing2(...q, 2.1); } R.line(Y([[6.8,-4.2],[7.4,-2.6]]), I.cream, 1.2); }
  else { sk([[-1,-2.6],[2,-3.8],[6,-3.8],[8,-1.6],[8,1.6],[6,3.6],[2,3.4],[-1,2.6]]); ln([[5.4,-1.8],[7.6,-1.4]]); ln([[5.2,.2],[7.8,.3]]); ln([[5,2],[7,2.2]]); R.fill(Y([[0,1.4],[3,2],[5,3.4],[2,3.4],[0,2.4]]), I.skinSh, onSk); sk([[1,-2.6],[2.6,-4.6],[5,-3.6],[6,-1.2],[4.6,-.2],[2.8,-1.6]]); }
  R.pop();
}
const lerpP = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), mix = (a, b, k) => [a[0] + (b[0]-a[0])*k, a[1] + (b[1]-a[1])*k];
const nrm = (a, b) => { const l = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1; return [-(b[1]-a[1])/l, (b[0]-a[0])/l]; }, offs = (a, b, d) => { const n = nrm(a, b); return [[a[0]+n[0]*d, a[1]+n[1]*d],[b[0]+n[0]*d, b[1]+n[1]*d]]; };
/* one arm: loose sleeve that tapers, elbow point and folds, stripes down the outside; sd -1 = viewer's left */
function arm(R, sh, el, wr, sd, rolled, O) {
  const pf = O.puff;
  { const s = v => [v[0] - 2.6, v[1] + 2.4]; castLine(R, [s(sh), s(el)], 11.5, 10); castLine(R, [s(el), s(wr)], 9.6, 7.6); }
  const tube = (c, g) => { R.line([sh, el], c, 11 + g + pf, 8.4 + g + pf); if (rolled) { R.line([el, mix(el, wr, .3)], c, 8.6 + g + pf, 8.8 + g + pf); } else R.line([el, mix(el, wr, .86)], c, 8.2 + g + pf, 7 + g + pf * .8); };
  if (rolled) { R.line([mix(el, wr, .2), wr], I.ink, 8, 6.2); R.line([mix(el, wr, .2), wr], I.skin, 6, 4.4); const o = offs(mix(el, wr, .3), wr, -sd * 1.6); R.line(o, I.skinSh, 1.8, 1, onSk); }
  tube(I.ink, 2); tube(I.teal, 0);
  // form shadow on the underside, light on top
  const T = only('teal'); R.line(offs(sh, el, sd * 3), I.tealSh, 3.2, 2.6, T); if (!rolled) R.line(offs(el, mix(el, wr, .84), sd * 2.6), I.tealSh, 2.6, 2.2, T);
  const st = (d) => { R.line(offs(sh, el, -sd * d), I.stripe, 1); R.line(offs(el, rolled ? mix(el, wr, .16) : mix(el, wr, .74), -sd * d * .86), I.stripe, 1); }; if (O.stripes) { st(2.7); st(.6); }
  if (O === FIT.raver) for (const k of [.3, .62, .94]) { const c = mix(sh, el, k), v = nrm(sh, el), h = 6; R.line([[c[0]+v[0]*h,c[1]+v[1]*h],[c[0]-v[0]*h,c[1]-v[1]*h]], I.tealDk, 1, 1, only('teal','tealSh')); if (!rolled) { const e = mix(el, wr, k * .8), u = nrm(el, wr); R.line([[e[0]+u[0]*h,e[1]+u[1]*h],[e[0]-u[0]*h,e[1]-u[1]*h]], I.tealDk, 1, 1, only('teal','tealSh')); } }
  if (O === FIT.winter) { const c = mix(sh, el, .5), v = nrm(sh, el); snow(R, c[0] - v[0] * sd * .6, c[1] - v[1] * sd * .6, I.stripe); for (const k of [.2, .84]) { const e = mix(sh, el, k); for (const h of [-3.4, -1, 1.4, 3.8]) R.dot(e[0] + v[0] * h, e[1] + v[1] * h, I.stripe, only('teal','tealSh')); } }
  if (O === FIT.denim) R.line(offs(sh, el, -sd * 2.4), I.must, 1, 1, only('teal'));
  const n = nrm(sh, el); R.line([[el[0]+n[0]*sd*3.6, el[1]+n[1]*sd*3.6],[el[0]+n[0]*sd*.6, el[1]+n[1]*sd*.6]], I.tealDk, 1); // crease inside the elbow
  if (rolled) { const c = mix(el, wr, .34), k = nrm(el, wr), a = [c[0]+k[0]*4.2, c[1]+k[1]*4.2], b = [c[0]-k[0]*4.2, c[1]-k[1]*4.2]; R.line([a, b], I.ink, 4.8); R.line([a, b], I.tealSh, 2.8); }
  else { const c = mix(el, wr, .86), k = nrm(el, wr), a = [c[0]+k[0]*2.9, c[1]+k[1]*2.9], b = [c[0]-k[0]*2.9, c[1]-k[1]*2.9]; R.line([a, b], I.ink, 5); R.line([a, b], I.tealSh, 3); }
}
function baton(R, x, y, a, m) { const c = Math.cos(a), s = Math.sin(a), A = [x - c * 3.4, y - s * 3.4], B = [x + c * 21, y + s * 21]; R.line([A, B], I.ink, 3.6, 3); R.line([A, B], I.cream, 1.5, 1.1); R.fill(ell(A[0], A[1], 2.4, 2.4), I.ink); R.fill(ell(A[0], A[1], 1.5, 1.5), I.red); R.fill(ell(B[0], B[1], 2.6, 2.6), I.ink); R.fill(ell(B[0], B[1], 1.6, 1.6), I.red); }
const SW = 224, SH = 220, OX = 104, OY = 198, HS = .66; // sprite buffer; origin = between the feet; HS = head scale
const profs = new Map();                              // small LRU of recently drawn poses
function drawProf(sc, o) {
  const p = o.p, key = [sc, o.face, o.mouth, o.blink, o.lx, o.cup, o.hl, o.hr, o.fold, o.outfit, o.bat, p.map(v => Math.round(v * 20) / 20)].join();
  let R = profs.get(key); if (R) { profs.delete(key); profs.set(key, R); return R; }
  if (profs.size >= 96) { const k = profs.keys().next().value; R = profs.get(k); profs.delete(k); } else R = new Ras(SW, SH);
  profs.set(key, R); const M = POSE[o.face] && POSE[o.face].b ? POSE[o.face] : POSE.neutral; R.clear(); R.move(OX, OY); R.scale(sc); const O = FIT[o.outfit] || FIT.track, W = o.outfit, LW = O.leg, knees = {};
  const rotp = (c, x, y, a) => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
  const Hc = [p[0], p[1]], Cc = [p[3], p[4]], H = (x, y) => rotp(Hc, x, y, p[2]), C = (x, y) => rotp(Cc, x, y, p[5]);
  // ---- legs ----
  const leg = (sd, i, kn) => { const h = H(sd * 7.2, 1), a = [p[i] - sd * .6, p[i+1] - 11], k = ik(h, a, 30.5, 28.5, kn * 1), kk = mix(mix(h, a, .52), k, Math.min(1, Math.abs(kn))), q = [h, kk, a];
    const T = (c, g) => { R.line([q[0], q[1]], c, LW[0] + g, LW[1] + g); R.line([q[1], q[2]], c, LW[1] + g, LW[2] + g); }; 
    knees[sd] = kk; if (O.shoe === 'trainer') shoe(R, p[i] + sd * .6, p[i+1], sd, p[i+2] * 1); else if (O.shoe === 'flat') { R.push(); R.move(p[i] + sd * .6, p[i+1]); R.rot(p[i+2], -sd * 6, 0); const S = q => q.map(v => [v[0] * sd, v[1], v[2]]); R.line([[0,-12],[0,-5]], I.ink, LW[2]); if (W === 'recital') R.line([[0,-14],[0,-4]], I.trou, LW[2] - 2); R.shape(S([[-5,-.4,1],[-5.4,-6.6],[-1,-5],[3,-6],[9,-3.6],[11.4,-.4,1]]), I.bkDk); R.line(S([[3,-4.4],[7.6,-3]]), I.lilac, 1); R.line(S([[-5,0],[11,0]]), I.greySh, 1.4); R.pop(); } T(I.ink, 2); T(I.trou, 0); const Z = only('trou'); R.line(offs(q[0], q[1], 4.4), I.trouSh, 5, 3, Z); R.line(offs(q[1], q[2], 3), I.trouSh, 3.4, 3, Z); R.line(offs(mix(q[0], q[1], .2), q[1], -3.2), I.trouHi, 1.2, 1, Z); R.line(offs(mix(q[1], q[2], .18), q[2], -2.6), I.trouHi, 1, 1, Z);
    R.line([[kk[0]-3,kk[1]+.6],[kk[0],kk[1]+1.8],[kk[0]+2.6,kk[1]+.8]], I.trouSh, 1); // knee
    const n = nrm(q[1], q[2]); R.line([[a[0]+n[0]*4.6,a[1]+n[1]*4.6+1],[a[0]-n[0]*4.6,a[1]-n[1]*4.6+1]], I.ink, 3.4); R.line([[a[0]+n[0]*4,a[1]+n[1]*4+.2],[a[0]-n[0]*4,a[1]-n[1]*4+.2]], I.trou, 2.4);
    if (O.shoe === 'boot') { R.push(); R.move(p[i] + sd * .6, p[i+1]); R.rot(p[i+2], -sd * 6, 0); const S = q => q.map(v => [v[0] * sd, v[1], v[2]]); R.shape(S([[-6,-1,1],[-6,-17,1],[5.4,-17,1],[5.6,-8],[10.4,-6.4],[12,-1,1]]), I.br); R.fill(S([[-6,-1],[-6,-17],[-2.4,-17],[-2.6,-6],[3,-3],[12,-2],[12,-1]]), I.brSh, only('br')); R.line(S([[7,-6],[10,-4.6]]), I.brHi, 1); R.shape(S([[-7,-20,1],[6.4,-20,1],[6.4,-15.4,1],[-7,-15.4,1]]), I.cream); R.shape(S([[-7,-2.4,1],[12.6,-2.4,1],[12.6,.2,1],[-7,.2,1]]), I.brDk); R.line(S([[0,-9],[5,-9.6]]), I.stripe, 1); R.line(S([[0,-12],[5,-12.4]]), I.stripe, 1); R.pop(); }
    if (W === 'raver') { const c = mix(q[0], q[1], .72), e = sd * 2.6; R.shape([[c[0]+e-4,c[1]-5,1],[c[0]+e+4,c[1]-5,1],[c[0]+e+4,c[1]+4,1],[c[0]+e-4,c[1]+4,1]], I.trou); R.line([[c[0]+e-3,c[1]-2.4],[c[0]+e+3,c[1]-2.4]], I.trouDk, 1); }
    if (W === 'denim') R.line(offs(q[0], a, -sd * 5), I.must, 1, 1, only('trou','trouHi')); };
  if (W === 'conductor') for (const d of [-1, 1]) { const t = [H(d*2,-6), H(d*14,-6), H(d*16.6,16), H(d*13,42), H(d*8.6,44), H(d*5,18)]; R.shape(t, I.redSh); R.line([H(d*12,0), H(d*13.4,20), H(d*11,40)], I.tealHi, 1); }
  if (p[0] > 0) { leg(-1, 19, p[25]); leg(1, 22, p[26]); } else { leg(1, 22, p[26]); leg(-1, 19, p[25]); }
  { const pel = [H(-9,-9), H(-13.8,-3), H(-15.4,3), H(-7,8), H(0,8), H(7,8), H(15.4,3), H(13.8,-3), H(9,-9)]; R.fill(pel, I.trou); R.line([H(-9,-9),H(-13.8,-3),H(-15.8,3)], I.ink, 1.2); R.line([H(9,-9),H(13.8,-3),H(15.8,3)], I.ink, 1.2); R.line([H(0,3),H(.4,9)], I.ink, 1.2); R.line([H(-9,-1),H(-6.4,3)], I.trouSh, 1); R.line([H(9,-1),H(6.4,3)], I.trouSh, 1); R.fill([H(-12,-8),H(12,-8),H(11.4,-2), H(3,.4), H(-11,-1)], I.trouDk, only('trou','trouSh')); }
  if (W === 'recital') { const a = knees[-1], b = knees[1], l = a[0] < b[0] ? a : b, k = l === a ? b : a, dr = [H(-11,-9), H(-14.6,3), [l[0]-7.4, l[1]-5, 1], [(l[0]+k[0])/2, Math.max(l[1],k[1])-3], [k[0]+7.4, k[1]-5, 1], H(14.6,3), H(11,-9)]; R.shape(dr, I.trou); R.line([H(-5,2), [l[0]-1, l[1]-8]], I.trouDk, 1); R.line([H(5,2), [k[0]+1, k[1]-8]], I.trouDk, 1); R.line([H(8.6,3), [k[0]+4, k[1]-9]], I.trouHi, 1); }
  // ---- torso: neck, dark top, open jacket ----
  const sl = p[9], sr = p[10], shL = C(-12.4, -4.4 - sl), shR = C(12.4, -4.4 - sr), wa = mix(H(0, -14), C(0, 12), .5);
  const elL = ik(shL, [p[11], p[12]], 17.5, 16.5, p[14] < 0 ? -1 : 1), elR = ik(shR, [p[15], p[16]], 17.5, 16.5, p[18] < 0 ? -1 : 1);
  const reach = (s, e, w) => { const d = Math.hypot(w[0]-e[0], w[1]-e[1]) || 1; return d > 17 ? [e[0] + (w[0]-e[0]) / d * 17, e[1] + (w[1]-e[1]) / d * 17] : w; }, wL = reach(shL, elL, [p[11], p[12]]), wR = reach(shR, elR, [p[15], p[16]]);
  const armL = () => { arm(R, shL, elL, wL, -1, W === 'track' || W === 'denim', O); hand(R, wL[0], wL[1], p[13], o.hl, o.hl === 'open' ? 1 : -1); }, armR = () => { arm(R, shR, elR, wR, 1, false, O); if (o.bat != null && o.hr === 'grip') { const h = [wR[0] + Math.cos(p[17]) * 4, wR[1] + Math.sin(p[17]) * 4]; baton(R, h[0], h[1], o.bat); } hand(R, wR[0], wR[1], p[17], o.hr, o.hr === 'chin' ? -1 : 1); };
  const nk = C(0, -9);
  // head goes on before the front arm so hands can reach the face
  R.line([C(0, -4), [nk[0] + p[6] * .4, nk[1] - 7]], I.ink, 9.4, 8.6); 
  const torso = [C(-7,-9 - sl * .6), C(-13,-6 - sl), C(-13.2,2), [wa[0] - 7.4, wa[1] + 1], H(-12.4,-7), H(12.4,-7), [wa[0] + 7.4, wa[1] + 1], C(13.2,2), C(13,-6 - sr), C(7,-9 - sr * .6)];
  R.shape(torso, I.teal); const T = only('teal'); R.fill([C(-15,-8), C(-9,-1), [wa[0] - 5.6, wa[1]], H(-7,-7), H(-14,-6), [wa[0]-13, wa[1]]], I.tealSh, T); R.line([C(9.4,3), [wa[0] + 6.6, wa[1]], H(8.6,-9)], I.tealHi, 1.2, 1, T);
  // plain dark top in the opening
  const zip = [wa[0] + .6, wa[1] + 2.6], open = [C(-6,-10), C(-5.4,-3), C(-3.6,5), zip, C(4.4,5), C(6,-3), C(6.4,-10)]; R.fill(open, I.jktSh); R.line(open, I.ink, 1); R.fill([C(-2,2), C(3,2), C(2,5), C(-1,5)], I.jkt, only('jktSh'));
  R.line([C(-4.6,-2), C(-3,5), zip], I.creamSh, 1); R.line([C(5.2,-2), C(3.8,5), zip], I.cream, 1); R.line([zip, H(.4,-7)], I.ink, 1); R.fill(ell(zip[0], zip[1] + 1.4, 1.3, 1.9), I.gold);
  // bust and side seams
  R.line([C(-10,3), C(-7.6,5.6), C(-4.6,5.8)], I.tealDk, 1, 1, only('teal','tealSh')); R.line([C(5.4,5.8), C(8.4,5.4), C(10.6,3)], I.tealSh, 1, 1, T);
  // hem rib
  if (W !== 'lingerie') R.shape([H(-12,-9.6), H(-13,-5.6), H(0,-4), H(13,-5.6), H(12,-9.6), H(0,-8.4)], I.tealSh); for (const x of [-8,-4,4,8]) R.line([H(x,-8.4), H(x,-6)], I.tealDk, 1);
  if (W === 'recital') for (const d of [-1, 1]) { const t = [H(d*2,-9), H(d*12.4,-9), H(d*15.6,3), H(d*17,22), H(d*8,24), H(d*4,6)]; R.shape(t, I.teal); R.fill([H(d*2-4,-9), H(d*12.4-9,-9), H(d*15.6-8,3), H(d*17-7,24), H(d*8-8,24)], I.tealSh, only('teal')); R.line([H(d*13,-2), H(d*14.6,18)], I.tealHi, 1); }
  // neck + collarbones
  const top = [nk[0] + p[6] * .4, nk[1] - 6]; R.line([C(.4,-6), top], I.skin, 7.4, 6.8); R.fill([C(-4.6,-8), C(5,-8), C(2.6,-3.4), C(.4,-2.2), C(-2.2,-3.4)], I.skin); R.fill([[top[0]-5,top[1]-2],[top[0]+5,top[1]-2],[top[0]+3.6,top[1]+3.4],[top[0]-1,top[1]+4.6],[top[0]-4.6,top[1]+6]], I.skinCool, onSk); R.line([C(-3,-5.6), C(-.6,-4.8)], I.skinSh, 1, 1, onSk); R.line([C(3.6,-5.6), C(1.6,-4.8)], I.skinSh, 1, 1, onSk);
  fitFront(R, W, O, C, H, wa, nk, top, zip);
  // collar, turned down
  if (W !== 'winter' && W !== 'conductor' && W !== 'lingerie') { R.shape([C(-3.8,-11.4), C(-8.4,-9.4), C(-9.6,-4), C(-4.8,-1.6), C(-4.4,-6)].map((v, i) => i ? v : [...v, 1]), I.teal); R.shape([C(4.2,-11.4), C(8.8,-9.4), C(10,-4), C(5.4,-1.6), C(4.8,-6)].map((v, i) => i ? v : [...v, 1]), I.teal); if (O.stripes) R.line([C(-7.6,-8), C(-8.2,-4.6)], I.stripe, 1); if (O.stripes) R.line([C(8,-8), C(8.8,-4.6)], I.stripe, 1); }
  if (W === 'winter') scarf(R, C, top);
  // backstage pass on a lanyard
  if (W === 'track') { const b = [mix(C(.6,9), wa, .3)[0] + p[27 + 1] || 0, 0], bx = C(.4, 9)[0] + (p[28] || 0), by = C(.4, 9)[1]; R.line([C(-3.4,-6), [bx - .6, by - 3]], I.red, 1); R.line([C(4,-6), [bx + .6, by - 3]], I.red, 1); if (!o.fold) { R.shape([[bx-3.4,by-3,1],[bx+3.4,by-3,1],[bx+3.4,by+5.4,1],[bx-3.4,by+5.4,1]], I.cream); R.rect(0,0,0,0,0); R.line([[bx-1.6,by-.6],[bx+1.8,by-.6]], I.green, 1.8); R.line([[bx-1.6,by+2.6],[bx+1.4,by+2.6]], I.plumLt, 1); } }
  if (o.fold) { armR(); armL(); }
  else if (o.hr !== 'chin' && !(o.face === 'wince')) { armL(); armR(); }
  else if (o.hr === 'chin') armL();
  // ---- head ----
  R.push(); R.move(top[0] + p[6] * .6, top[1] + 3 + p[7]); R.rot(p[8] + p[5] * .4, 0, 0); R.scale(HS); R.move(-1.4, 62.6); headArt(R, M, o); R.pop();
  if (!o.fold && o.hr === 'chin') armR(); if (o.face === 'wince') { armL(); armR(); }
  if (o.face === 'happy' && !o.fold) { hand(R, wL[0], wL[1], p[13], o.hl, 1); }
  if (O.map) { const b = R.b, m = O.map; for (let i = 0; i < b.length; i++) b[i] = m[b[i]]; }

  celPass(R, 0, 0, SW, SH); R.outline(I.ink); return R;
}
/* what shows down the front of each outfit */
function fitFront(R, W, O, C, H, wa, nk, top, zip) {
  if (W === 'lingerie') {
    R.fill([C(-9,-11), C(9,-11), C(11,4), [wa[0]+8,wa[1]+2], [wa[0]-8,wa[1]+2]], I.skin, only('teal','tealSh','tealHi'));
    R.line([C(-9,-10), C(-10,4), [wa[0]-7,wa[1]+3]], I.ink, 1); R.line([C(9,-10), C(10,4), [wa[0]+7,wa[1]+3]], I.ink, 1);
    for (const d of [-1,1]) { const c = C(d*5.4, 2); R.fill(ell(c[0], c[1], 5.4, 4.6), I.pink); R.fill(ell(c[0], c[1], 4, 3.4), I.pink); R.line([[c[0]-4,c[1]+3.4],[c[0]+4,c[1]+3.4]], I.pink, 2.4); }
    R.line([C(-5.4,6), C(0,7), C(5.4,6)], I.pink, 2.6); R.line([C(-5,-8), C(-6.6,-3)], I.pink, 1.4); R.line([C(5,-8), C(6.6,-3)], I.pink, 1.4);
    R.fill(ell(C(.6,3)[0], C(.6,3)[1], 1.4, 1.4), I.gold);
    const kn = [H(-11,-9), H(-13.4,-2), H(-7,4), H(0,4.6), H(7,4), H(13.4,-2), H(11,-9)];
    R.fill(kn, I.pink, only('trou','trouSh')); R.line([[H(-11,-9),H(-13.4,-2),H(-7,4)]], I.pinkSh, 1); R.line([[H(11,-9),H(13.4,-2),H(7,4)]], I.pinkSh, 1);
  }
  if (W === 'recital') { R.line([C(-6,-4), C(-8.4,2), C(-5,3), zip], I.tealDk, 1.2); R.line([C(6.6,-4), C(9,2), C(5.8,3), zip], I.tealDk, 1.2); R.fill(ell(C(9.6,5)[0], C(9.6,5)[1], 2.6, 2.6), I.ink); R.fill(ell(C(9.6,5)[0], C(9.6,5)[1], 1.8, 1.8), I.gold); R.dot(C(9.4,4.6)[0], C(9.4,4.6)[1], I.white); R.line([C(-2.6,-5), C(.6,-2.8), C(3.8,-5)], I.white, 1); }
  else if (W === 'raver') { const T = only('teal','tealSh'); for (const y of [0, 7]) R.line([C(-14,y), C(-4,y+2)], I.tealDk, 1, 1, T), R.line([C(5,y+2), C(14,y)], I.tealDk, 1, 1, T); R.line([[wa[0]-10,wa[1]+2],[wa[0]+10,wa[1]+2]], I.tealDk, 1, 1, T); R.line([C(9,2), C(12,2)], I.tealHi, 1.6); R.line([C(9,9), C(11,9)], I.tealHi, 1.4); R.fill([C(-3,1), C(1,0), C(-.4,4), C(3,4), C(-1.4,10), C(-.6,6), C(-3,6)].map(v => [...v, 1]), I.greenHi, only('jktSh','jkt')); }
  else if (W === 'winter') { const b = [C(-7,-10), C(-7,2), [wa[0]-5, wa[1]], H(-7,-9), H(7,-9), [wa[0]+5, wa[1]], C(7,2), C(7,-10)]; R.fill(b, I.teal); R.fill([C(-8,6), C(0,8), C(8,6), [wa[0]+3,wa[1]-2], [wa[0]-6,wa[1]-2]], I.tealSh, only('teal')); for (const q of [C(-7,4), C(1,3), C(8.6,4)]) snow(R, q[0], q[1], I.stripe); snow(R, wa[0] - 2.6, wa[1] + 2, I.stripe); snow(R, wa[0] + 4, wa[1] + 2.6, I.stripe); for (let x = -11; x < 12; x += 3) { const q = C(x, 9.6 - Math.abs(x) * .12); R.dot(q[0], q[1], I.stripe, only('teal','tealSh')); } }
  else if (W === 'denim') { for (const y of [-1, 3, 7, 11, 15]) R.line([C(-6,y), C(7,y)], I.blue, 1.8, 1.8, only('jkt','jktSh')); const S = only('teal','tealSh'); R.line([C(-12,0), C(-5,1)], I.must, 1, 1, S); R.line([C(6,1), C(12,0)], I.must, 1, 1, S); R.line([C(-8,1), [wa[0]-6,wa[1]+6]], I.must, 1, 1, S); R.line([C(9,1), [wa[0]+6,wa[1]+6]], I.must, 1, 1, S); for (const q of [[-9.4,-1.6,'gold'],[9.6,-2,'pink'],[10,4.6,'green'],[-8.6,5,'red']]) { const c = C(q[0], q[1]); R.fill(ell(c[0], c[1], 2.8, 2.8), I.ink); R.fill(ell(c[0], c[1], 1.9, 1.9), I[q[2]]); R.dot(c[0] - .6, c[1] - .6, I.white); } }
  else if (W === 'conductor') { R.fill([C(-6,-10), C(-6,-2), C(-2,4), C(3,4), C(7,-2), C(6.6,-10)], I.white); R.shape([C(-6,-1), C(-1.6,6), C(.6,8), C(3.4,6), C(7,-1), C(7.4,8), [wa[0]+5,wa[1]+2], H(5,-6), H(1,-3), H(-5,-6), [wa[0]-5,wa[1]+2], C(-6.6,8)].map((v, i) => [...v, i === 0 || i === 4 || i === 8 ? 1 : 0]), I.cream); R.line([C(.8,8), H(.6,-5)], I.creamSh, 1); for (const k of [.12, .42, .72]) { const a = C(2,9), b = H(1.8,-6); R.dot(a[0] + (b[0]-a[0])*k, a[1] + (b[1]-a[1])*k, I.goldSh); } R.line([C(-7,-8), C(-7.4,2), C(-7,8)], I.tealHi, 1.6); R.line([C(7.8,-8), C(8.2,2), C(7.8,8)], I.tealHi, 1.6);
    R.shape([C(-4.4,-11), C(-4.6,-6.6), C(.4,-5), C(5.4,-6.6), C(5.2,-11), C(.4,-8.6)], I.white); const c = C(.4,-4.4); R.shape([[c[0]-5.4,c[1]-2.6,1],[c[0],c[1]-.6],[c[0]+5.4,c[1]-2.6,1],[c[0]+5.4,c[1]+2.8,1],[c[0],c[1]+.8],[c[0]-5.4,c[1]+2.8,1]], I.white); R.fill(ell(c[0], c[1], 1.3, 1.5), I.creamSh); }
}
function scarf(R, C, top) { const a = C(-9,-7), b = C(9.6,-7), m = C(.4,-3.4), t = C(7,12); R.line([[m[0]+3.4,m[1]],[m[0]+5.4,m[1]+6],t], I.ink, 8.4); R.line([[m[0]+3.4,m[1]],[m[0]+5.4,m[1]+6],t], I.greenSh, 6.4); for (const k of [.4, .75]) { const c = mix(m, t, k); R.line([[c[0]-1,c[1]+.6],[c[0]+5.4,c[1]-1]], I.stripe, 1.2, 1.2, only('greenSh')); } for (const d of [-2.4, 0, 2.4]) R.line([[t[0]+d,t[1]+2],[t[0]+d,t[1]+5.6]], I.stripe, 1); R.line([a, m, b], I.ink, 9); R.line([a, m, b], I.green, 7); R.line([[a[0],a[1]+2.4],[m[0],m[1]+2.6],[b[0],b[1]+2.4]], I.greenSh, 2.4, 2.4, only('green')); for (const k of [.3, .8]) for (const q of [mix(a, m, k), mix(m, b, k)]) R.line([[q[0]-.6,q[1]-3],[q[0]+.8,q[1]+3]], I.stripe, 1.2, 1.2, only('green','greenSh')); }

function OUTFIT_THUMB(id) { const u = 'fit:' + id; if (urls[u]) return urls[u]; const P0 = POSE.neutral.p.concat(0); P0[1] -= 14; for (const i of [4, 12, 16]) P0[i] -= 17; const sc = .62, R = drawProf(sc, {p:P0, face:'neutral', mouth:0, blink:false, lx:0, cup:0, hl:'hip', hr:'none', fold:0, bat:null, outfit:FIT[id] ? id : 'track'}), v = cv(48, 72), x = v.getContext('2d'), im = x.createImageData(48, 72), d = new Uint32Array(im.data.buffer), X = OX - 24, Y = OY - 100;
  for (let j = 0; j < 72; j++) for (let i = 0; i < 48; i++) { const c = R.b[(j + Y) * SW + i + X]; if (c) d[j * 48 + i] = U32[c]; } x.putImageData(im, 0, 0); return urls[u] = v.toDataURL('image/png'); }
function headArt(R, M, o) {
  for (const c of CURLS) curl(R, c[0], c[1], c[2], c[3]);
  // the ear left free by the slipped headphone cup
  R.shape([[20,-92],[26,-93.6],[28.6,-88],[26.6,-81],[22,-78]], I.skin); R.line([[23,-89],[25.6,-88],[24.4,-83]], I.line, 1);
  R.shape(FACEP, I.skin); R.fill(FACES, I.skinSh, onSk); R.line(FACEP, I.ink, 1.4, 1.4, null, true);
  R.fill([[-24,-98],[-19,-95.6],[-12,-98.4],[-4,-97],[4,-99.6],[11,-98.6],[18,-96.4],[24,-99],[22,-114],[-22,-114]], I.skinSh, onSk);
  const rosy = o.face === 'happy' || o.face === 'proud'; if (rosy) { R.fill(ell(-12.4, -75.4, 3.4, 2), I.blush, onSkin); R.fill(ell(13.6, -75.6, 2.8, 1.9), I.blush, onSkin); }
  for (const f of [[-13.4,-76],[-9.8,-74.6],[11.4,-75],[14.8,-76.4]]) R.dot(f[0], f[1], I.freck);
  R.line([[1,-76.6],[3.4,-76.8]], I.freck, 1.2);
  let e = M.e; if (o.blink) e = e.map(q => q === 'open' || q === 'half' || q === 'low' ? 'shut' : q); const lx = Math.max(-2.4, Math.min(2.4, o.lx + M.l[0]));
  eye(R, -1, e[0], lx, M.l[1]); eye(R, 1, e[1], lx, M.l[1]);
  (o.mouth ? [0, MOUTH.a, MOUTH.b, MOUTH.c, MOUTH.happy][o.mouth] : MOUTH[o.face] || MOUTH.neutral)(R);
  R.fill([[-25,-98],[-21,-99],[-14,-105],[-4,-106],[6,-106],[15,-104],[22,-99],[26,-100],[20,-118],[0,-122],[-20,-118]], I.hairSh, only('skin','skinSh','ink','hairDk')); for (const c of FRINGE) curl(R, c[0], c[1], c[2], c[2] > 6 ? 2 : 1);
  const b1 = M.b[0], b2 = M.b[1]; R.line([[-15,-93.6+b1[1]],[-9.4,-96.2+(b1[0]+b1[1])/2],[-3.8,-94.4+b1[0]]], I.hairDk, 1.8, 2.6); R.line([[5.8,-94.6+b2[0]],[11,-97+(b2[0]+b2[1])/2],[16.6,-94+b2[1]]], I.hairDk, 2.6, 1.8);
  // headphones: left cup on the ear, right one shoved back into the curls
  const hat = (FIT[o.outfit] || {}).hat; if (hat) { R.shape([[-20,-105],[-18,-122],[-9,-130],[8,-130.6],[18,-123],[21,-106],[0,-109]], I.green); R.fill([[-22,-104],[-19,-123],[-11,-129],[-13,-116],[-12,-107]], I.greenSh, only('green')); R.line([[9,-127],[15,-121],[17,-112]], I.greenHi, 1.8, 1, only('green')); R.line([[-19,-110],[0,-113.4],[20,-111]], I.bkSh, 3.6); R.shape([[-20,-108],[-31,-95],[-16,-98.6],[0,-100],[17,-99.4],[32,-96.6],[21.4,-109],[0,-111.6]], I.green); R.fill([[-22,-106],[-32,-94],[-14,-98],[-10,-105]], I.greenSh, only('green')); R.line([[-26,-98.6],[-12,-102.6],[2,-104],[18,-102.6],[28,-99.4]], I.greenSh, 1, 1, only('green')); }
  const B = [[-27,-92],[-25.4,-106],[-14,-116.8],[0,-120.4],[14,-119.4],[25,-113],[30.6,-103]]; if (!hat) { R.line(B, I.ink, 9.4); R.line(B, I.cream, 6.4); R.line([[-22,-106],[-13,-113],[0,-117],[13,-116]], I.creamSh, 1.6, 1.4, only('cream')); R.line([[-9.6,-118.6],[0,-120.4],[9.6,-120]], I.ink, 7); R.line([[-7.6,-119],[0,-120.4],[7.6,-120.2]], I.green, 6); R.line([[-7,-121.4],[0,-122.6],[7,-122.2]], I.greenHi, 1.6); }
  for (const sd of [-1, 1]) { R.push(); if (sd < 0) R.move(-27.4, -86); else { R.move(32.4, -100); R.rot(-.5); } const k = 1 + o.cup * .06, s0 = R.s; R.scale(k); R.s = s0;
    R.shape(ell(-sd * 1.6, 0, 6.6, 10.6), I.greySh); R.shape(ell(sd * 1.4, 0, 6.6, 10), I.cream); R.fill([[-7,3],[-3,7],[3,7.6],[8,3],[8,11],[-6,11]], I.creamSh, only('cream')); R.shape(ell(sd * 2, -.2, 4.4, 6.8), o.cup > 1 ? I.greenHi : I.green); R.fill(ell(sd * 2.2, 0, 1.9, 3), o.cup > 1 ? I.white : I.greenSh); R.fill([[sd*2-2.6,-5,1],[sd*2+.6,-5.4,1],[sd*2-1.8,-1,1]], I.white); R.line([[sd*2+4,-6],[sd*2+4.6,-2]], I.white, 1.4); R.pop();
    const hx = sd < 0 ? -24 : 25.4, hy = sd < 0 ? -69.6 : -73.4; R.fill(ell(hx, hy, 6.4, 6.8), I.ink); R.fill(ell(hx, hy, 5, 5.4), I.gold); R.fill(ell(hx, hy, 2.8, 3.2), I.hairDk); R.dot(hx - 2.8, hy - 3, I.white); R.dot(hx + 3.2, hy + 2.6, I.mustHi); }
  if (o.face === 'wince') { R.shape([[-31,-122,1],[-27.6,-114],[-29,-109],[-33,-109],[-34.4,-114]], I.blueHi); }
}

/* ---------- layout ---------- */
function BOARD(W, H) { if (W < 300) return {x:10, y:12, w:W-20, h:108}; const w = Math.round(W * .632); return {x:W-w-10, y:14, w:w, h:154}; }
function FACE(W, H) { const L = layout(W | 0, H | 0), s = Math.round(62 * L.sc); return {x:Math.max(0, Math.round(L.px + L.sc - s / 2)), y:Math.round(L.py - 161 * L.sc), s}; }
const layCache = {};
function layout(W, H) {
  const k = W + 'x' + H; if (layCache[k]) return layCache[k]; const B = BOARD(W, H), wide = W >= 300, L = {B, wide, W, H};
  if (wide) { const C = B.x - 8, wl = C >= 128 ? 34 : 26; L.C = C; L.sc = C >= 124 ? 1.1 : Math.max(.86, C / 124 * 1.1); L.px = Math.round(C * .5); L.py = 214; L.wall = wl; L.hz = 158; L.ledge = 160;
    L.poster = {x:3, y:36, w:wl - 8, h:34}; L.disco = {x:Math.round(wl * .5) , y:17, top:0}; L.shelf = {x:0, y:112, w:wl + 4}; L.printer = [Math.max(0, wl - 32), 111]; L.tt = {x:1, y:160}; L.cat = {x:C - 13, y:161}; L.lava = {x:C - 39, y:160}; L.plant = {x:C - 15, y:46}; L.hang = 46; L.mic = [C + 3, 74, C + 1, 86, C - 15, 97]; L.kb = {x:B.x + 8, y:192}; L.seq = {x:B.x + 20, y:188}; }
  else { L.C = Math.round(W * .36); L.sc = .78; L.px = 36; L.py = 233; L.wall = 0; L.hz = 168; L.ledge = 170; L.poster = {x:W - 32, y:131, w:26, h:27}; L.disco = {x:W > 224 ? 134 : 128, y:138, top:126}; const a = W - 110, u = (a < 113 ? Math.min(113, W - 78) : a) / 113, q = v => 75 + Math.round(v * u);
    L.tt = {x:78, y:170}; L.lava = {x:q(48), y:170}; L.plant = {x:q(74), y:170}; L.cat = {x:q(101), y:171}; L.shelf = null; L.printer = W >= 250 ? [W - 34, 219] : null; L.mic = [100, 126, 108, 134, 92, 137]; L.kb = {x:74, y:196}; L.seq = {x:78, y:192}; }
  L.spk = {x:L.px - Math.round(34 * L.sc), y:L.py, w:Math.round(68 * L.sc)};
  return layCache[k] = L;
}
/* ---------- static backdrop layers (cached canvases) ---------- */
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
let bg = null, bgKey = '';
const PADX = 18, PADY = 8;
function backdrop(L, night) {
  const k = [L.W, L.H, night].join(); if (bg && k === bgKey) return bg; bgKey = k;
  const {W, H, B, wide} = L, sw = W + PADX * 2, sh = H + PADY * 2, o = {tw:[]}, hz = L.hz;
  // sky: seven bands, ordered dither, same recipe as the note highway
  let c = cv(sw, sh), x = c.getContext('2d'), im = x.createImageData(sw, sh); const u = new Uint32Array(im.data.buffer), band = (night ? ['n0','n1','n2','n3','n4','n5','n6'] : ['s0','s1','s2','s3','s4','s5','s6']).map(n => U32[I[n]]);
  const top = wide ? 0 : 40; for (let y = 0; y < sh; y++) { const f = Math.max(0, Math.min(1, (y - PADY - top) / (hz - 26 - top))), v = Math.pow(f, night ? 1.5 : 1.2) * 5.99, b = v | 0; for (let i = 0; i < sw; i++) u[y * sw + i] = band[Math.min(6, b + (v - b > (BAYER[(y & 3) << 2 | i & 3] + .5) / 16 ? 1 : 0))]; }
  x.putImageData(im, 0, 0); let r = rnd(77); for (let i = 0; i < sw * (night ? .5 : .3); i++) { const y = top + r() * (hz - top) * (night ? .66 : .42) | 0; x.fillStyle = r() > .5 ? PAL.cream : r() > .4 ? PAL.lilac : PAL.plumLt; x.fillRect(r() * sw | 0, y + PADY, 1, 1); }
  { const mx = PADX + (wide ? L.wall + 13 : 84), my = PADY + (wide ? 22 : 138); x.fillStyle = PAL.cream; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) if (i*i + j*j < 38 && (i+3.4)*(i+3.4) + (j+2)*(j+2) > 26) x.fillRect(mx + i, my + j, 1, 1); }
  o.sky = c;
  // four depths of tower block
  const cols = night ? ['t1n','t2n','t3n','t4n'] : ['t1','t2','t3','t4'], R3 = [[6,9,.60,.16,.05],[9,12,.50,.24,.13],[14,14,.38,.30,.28],[20,16,.20,.30,.42]];
  for (let n = 0; n < 4; n++) { c = cv(sw + 20, sh); x = c.getContext('2d'); r = rnd([21, 5, 91, 14][n]); const [w0, w1, t0, t1, lit] = R3[n], hh = wide ? hz : 48;
    for (let i = -4; i < sw + 20;) { const tw = w0 + r() * w1 | 0, th = hh * (1 - t0 - t1 * (r() - .35)) * (wide ? .62 : .95) * [1, .92, .84, .72][n] | 0, y = hz + PADY - th; x.fillStyle = PAL[cols[n]]; x.fillRect(i, y, tw, sh); x.fillRect(i + 2, y - 2, Math.max(2, tw * .4 | 0), 2); if (r() > .55) { x.fillRect(i + (tw * .7 | 0), y - 6, 1, 6); if (n > 1) x.fillRect(i + (tw * .7 | 0) - 1, y - 5, 3, 1); }
      if (n > 1) { x.fillStyle = PAL[cols[n - 1]]; x.fillRect(i, y, tw, 1); if (n === 3) x.fillRect(i, y, 1, sh); }
      const g = n < 2 ? 3 : 4, ww = n < 2 ? 1 : 2; for (let yy = y + 3; yy < hz + PADY + 6; yy += g) for (let xx = i + 2; xx < i + tw - ww; xx += g) if (r() < lit * (night ? 1.25 : 1)) { x.fillStyle = PAL[r() < .72 ? 'lit' : r() < .5 ? 'lit2' : 'cyan']; if (n < 2 && r() < .5) x.fillStyle = PAL[n ? 'goldSh' : 's5']; x.fillRect(xx, yy, ww, 1); }
      i += tw + (r() * [1, 3, 9, 16][n] | 0); }
    if (n === 2) { // aerial mast on its own roof
      const mx = PADX + 10 + (wide ? L.C - 34 : W * .735 | 0), ry = PADY + (wide ? 92 : 152), mt = PADY + (wide ? 34 : 131); x.fillStyle = PAL[cols[2]]; x.fillRect(mx - 9, ry, 19, sh); x.fillStyle = PAL[cols[1]]; x.fillRect(mx - 9, ry, 19, 1); x.fillStyle = night ? PAL.plumLt : PAL.ink;
      for (let y = ry - 1; y > mt; y--) { const d = Math.max(0, (y - mt) / (ry - mt) * 4.6 | 0); x.fillRect(mx - d, y, 1, 1); x.fillRect(mx + d, y, 1, 1); if (y % 4 === 0) x.fillRect(mx - d, y, 2 * d + 1, 1); else x.fillRect(mx - d + ((y % 4) / 4 * 2 * d | 0), y, 1, 1); }
      for (const q of wide ? [[.2,5],[.38,8],[.55,4]] : [[.3,4],[.6,3]]) { const y = mt + (ry - mt) * q[0] | 0; x.fillRect(mx - q[1], y, 2 * q[1] + 1, 1); for (let i = -q[1]; i <= q[1]; i += 3) x.fillRect(mx + i, y - 1, 1, 3); }
      x.fillStyle = PAL.lit; for (let yy = ry + 4; yy < hz + PADY; yy += 5) for (let xx = mx - 6; xx < mx + 7; xx += 4) if (r() < .5) x.fillRect(xx, yy, 2, 1); o.mast = [mx - 10 - PADX, mt - PADY]; }
    o.tw.push(c); }
  // ---- the room, open to the sky above the ledge ----
  c = cv(W, H); x = c.getContext('2d'); const R = (a, b, d, e, f) => { x.fillStyle = PAL[f]; x.fillRect(a, b, d, e); }; let g;
  const wallA = night ? 'plumDk' : 'plum', wallHi = night ? 'plum' : 'plumHi', y0 = L.ledge + 1;
  R(0, y0, W, H - y0, wallA); for (let i = 5; i < W; i += 13) { R(i, y0, 1, 60, 'ink'); R(i + 1, y0, 1, 60, wallHi); }
  g = x.createLinearGradient(0, y0, 0, y0 + 50); g.addColorStop(0, 'rgba(27,20,48,.55)'); g.addColorStop(1, 'rgba(27,20,48,0)'); x.fillStyle = g; x.fillRect(0, y0, W, 50);
  const fl = H - 21; R(0, fl - 5, W, 5, 'ink'); R(0, fl - 4, W, 3, wallHi); R(0, fl, W, H - fl, night ? 't3n' : 't3'); for (let j = fl + 3, n = 0; j < H; j += 5, n++) { R(0, j, W, 1, 'plumDk'); for (let i = n * 17 % 40; i < W; i += 40) R(i, j, 1, 5, 'plumDk'); }
  if (!wide) { R(0, 0, W, 126, wallA); for (let i = 5; i < W; i += 13) R(i, 0, 1, 126, wallHi); R(0, 125, W, 2, 'ink'); R(0, 126, W, 1, 'plumLt'); }
  if (wide) { // left wall with acoustic foam, ceiling beam, window mullion
    const w = L.wall; R(0, 0, w, y0, wallA); for (let j = 120; j < 140; j += 7) for (let i = 1; i < w - 8; i += 7) { R(i, j, 6, 6, wallHi); R(i, j + 3, 6, 3, 'plumDk'); R(i + 2, j + 2, 2, 2, 'plumLt'); } for (let j = 4; j < y0; j += 9) R((j * 7) % w, j, 1, 1, wallHi);
    R(w - 1, 0, 6, y0, 'ink'); R(w, 0, 4, y0, 'plumLt'); R(w, 0, 1, y0, 'lilac'); R(w + 3, 0, 1, y0, 'plumHi'); R(0, 0, W, 5, 'ink'); R(0, 0, W, 4, 'plumHi'); R(0, 3, W, 1, 'plumLt'); }
  // ledge
  R(0, L.ledge - 1, W, 9, 'ink'); R(0, L.ledge, W, 4, 'plumLt'); R(0, L.ledge, W, 1, 'lilac'); R(0, L.ledge + 4, W, 3, 'plumHi');
  if (L.shelf) { const s = L.shelf; R(s.x, s.y - 1, s.w + 1, 6, 'ink'); R(s.x, s.y, s.w, 4, 'goldSh'); R(s.x, s.y, s.w, 1, 'lit'); R(5, s.y + 5, 3, 6, 'ink'); R(s.w - 9, s.y + 5, 3, 6, 'ink');
    r = rnd(31); const cs = ['red','cream','teal','pink','must','violet','green','white','blue']; R(0, 142, L.wall - 3, 1, 'ink'); for (let i = 1, n = 0; i < L.wall - 7; n++) { const t = 2 + (r() * 2 | 0), h = 14 + (r() * 3 | 0); R(i - 1, L.ledge - h - 2, t + 2, h + 1, 'ink'); R(i, L.ledge - h - 1, t, h, cs[n * 5 % 9]); R(i, L.ledge - h + 3, t, 1, 'ink'); i += t + 1; } R(0, 142, L.wall - 3, 1, wallA); }
  // the studio screen
  const f = wide ? 6 : 5, X = B.x - f, Y = B.y - f, BW = B.w + f * 2, BH = B.h + f * 2;
  x.fillStyle = 'rgba(20,16,52,.45)'; x.fillRect(X + 3, Y + 4, BW, BH); R(X - 1, Y, BW + 2, BH, 'ink'); R(X, Y - 1, BW, BH + 2, 'ink'); R(X, Y, BW, BH, 'plumHi'); R(X + 1, Y, BW - 2, 1, 'lilac'); R(X, Y + 1, 1, BH - 2, 'lilac'); R(X + 1, Y + 1, BW - 2, 1, 'plumLt'); R(X + 1, Y + 1, 1, BH - 2, 'plumLt'); R(X + BW - 1, Y + 1, 1, BH - 2, 'plum'); R(X + 1, Y + BH - 2, BW - 2, 2, 'plum');
  for (const cx of [X + 1, X + BW - f]) for (const cy of [Y + 1, Y + BH - f]) { R(cx, cy, f - 1, f - 1, 'ink'); R(cx + 1, cy + 1, f - 3, f - 3, 'lit'); R(cx + f - 3, cy + f - 3, 1, 1, 'goldSh'); }
  for (let i = X + 14; i < X + BW - 60; i += 4) R(i, Y + BH - 3, 2, 1, 'ink'); R(X + BW - 26, Y + BH - 4, 3, 2, 'green'); R(X + BW - 20, Y + BH - 4, 3, 2, 'lit'); R(X + BW - 14, Y + BH - 4, 3, 2, 'red');
  R(B.x - 1, B.y - 1, B.w + 2, B.h + 2, 'ink'); R(B.x, B.y, B.w, B.h, 'screen'); g = x.createLinearGradient(0, B.y + B.h - 26, 0, B.y + B.h); g.addColorStop(0, PAL.screen); g.addColorStop(1, PAL.screenSh); x.fillStyle = g; x.fillRect(B.x, B.y + B.h - 26, B.w, 26); g = x.createLinearGradient(0, B.y, 0, B.y + 14); g.addColorStop(0, PAL.screenSh); g.addColorStop(1, PAL.screen); x.fillStyle = g; x.fillRect(B.x, B.y, B.w, 14); R(B.x, B.y, B.w, 1, 'screenSh'); R(B.x, B.y, 1, B.h, 'screenSh');
  o.room = c; return bg = o;
}
/* studio furniture drawn in the index buffer */
const GEAR = {
  arcs(F, x, y, t, lim) { const p = (t / 260 | 0) % 5; F.rect(x - 1, y - 1, 3, 3, t % 1000 < 620 ? I.red : I.redSh); if (t % 1000 < 620) F.px(x, y, I.redHi); for (let n = 0; n < 3; n++) { if (n > p) continue; const r = 6 + n * 5, c = p === n ? I.greenHi : n === 2 ? I.greenSh : I.green; for (const s of [-1, 1]) for (let a = -.75; a <= .75; a += .04) { const X = Math.round(x + s * Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r); if (X >= lim[0] && X < lim[1] && Y >= lim[2] && Y < lim[3]) F.px(X, Y, c); } } },
  lights(F, L, t, beat) { const x0 = L.wide ? L.wall + 4 : 0, x1 = L.wide ? L.C + 1 : L.W, y = L.wide ? 5 : 127, n = L.wide ? 2 : 4, w = (x1 - x0) / n, sag = L.wide ? 11 : 5, cs = [['lit','mustHi'],['pink','lilacHi'],['green','greenHi'],['red','redHi'],['cyan','white']]; let q = 0;
    for (let k = 0; k < n; k++) for (let i = 0; i <= w; i++) { const u = i / w, X = Math.round(x0 + k * w + i), Y = Math.round(y + sag * 4 * u * (1 - u)); F.px(X, Y, I.ink); F.px(X, Y + 1, I.ink); if (i % 11 === 6) { const on = beat == null ? (t / 500 | 0) % 5 !== q % 5 : (q + (beat < .5 ? 0 : 1)) % 2 === 0, c = cs[q % 5]; F.rect(X - 2, Y + 2, 5, 5, I.ink); F.rect(X - 1, Y + 3, 3, 3, I[on ? c[0] : 'plumLt']); F.rect(X - 1, Y + 6, 3, 1, I.ink); if (on) { F.px(X - 1, Y + 3, I[c[1]]); F.px(X, Y + 3, I[c[1]]); F.px(X - 1, Y + 4, I[c[1]]); for (const g of [[-4,4],[4,4],[0,9],[-3,8],[3,8],[-3,1],[3,1]]) { const X2 = X + g[0], Y2 = Y + g[1]; if (X2 >= 0 && X2 < L.W && !F.b[Y2 * L.W + X2]) F.px(X2, Y2, LIGHT); } } q++; } } },
  mic(F, L, ox, lv) { const m = L.mic, k = L.wide ? 1 : .8; F.reset(); F.push(); F.move(ox, 0); const seg = (a, b, c, d) => { F.line([[a,b],[c,d]], I.ink, 4.6); F.line([[a,b],[c,d]], I.grey, 2); F.line([[a-1,b],[c-1,d]], I.greyHi, 1); };
    seg(m[0], m[1], m[2], m[3]); F.line([[m[2],m[3]],[m[4],m[5]-6]], I.ink, 4.6); F.line([[m[2],m[3]],[m[4],m[5]-6]], I.grey, 2); F.shape(ell(m[2], m[3], 3, 3), I.red);
    F.move(m[4], m[5]); F.scale(k); // shock mount, then a fat side-address capsule
    F.line([[-9,-5],[9,-5]], I.ink, 3.4); F.line([[-9,9],[9,9]], I.ink, 3.4); F.line([[-9,-5],[-9,9]], I.ink, 3); F.line([[9,-5],[9,9]], I.ink, 3); F.line([[-9,-5],[9,-5]], I.greyHi, 1); F.line([[-9,9],[9,9]], I.greyHi, 1);
    F.shape([[-6,-10],[-5,-15],[0,-16.6],[5,-15],[6,-10],[6,1,1],[-6,1,1]], I.greyHi); for (let j = -14; j < 0; j += 2) for (let i = -5; i < 6; i += 2) F.dot(i + (j % 4 ? 1 : 0), j, I.grey, only('greyHi')); F.line([[-3.4,-13],[-4,-3]], I.white, 1.3);
    F.shape([[-6,1,1],[6,1,1],[5.4,14,1],[-5.4,14,1]], I.lilac); F.fill([[1.6,1.8,1],[5.4,1.8,1],[4.8,13.4,1],[1.6,13.4,1]], I.plumLt, only('lilac')); F.fill(ell(-1.4, 6, 1.6, 1.6), lv > .12 ? I.green : I.red); F.pop(); F.reset(); },
  printer(F, p, t) { const x = p[0], y = p[1], f = (t / 90 | 0), n = f % 260, h = Math.min(8, n / 26 | 0), hx = Math.round(x + 11 + Math.sin(f * .42) * 5); // open-frame desktop printer building a little tower
    F.rect(x + 1, y - 26, 2, 24, I.ink); F.rect(x + 25, y - 26, 2, 24, I.ink); F.rect(x + 2, y - 26, 1, 24, I.lilac); F.rect(x + 25, y - 26, 1, 24, I.lilac); F.box(x, y - 28, 28, 4, I.lilac); F.box(x - 1, y - 6, 30, 6, I.plumLt); F.rect(x + 3, y - 3, 6, 1, I.cyan); F.px(x + 24, y - 3, I.red);
    const by = y - 6; F.rect(x + 5, by - 1, 18, 2, I.ink); F.rect(x + 6, by - 1, 16, 1, I.blueHi); for (let j = 0; j < h; j++) { const w = j < 6 ? 4 : 2; F.rect(x + 13 - w, by - 2 - j, w * 2, 1, j % 2 ? I.red : I.redHi); }
    const gy = by - 3 - h - 5; F.box(x + 1, gy - 1, 26, 3, I.greyHi); F.rect(hx, gy - 3, 7, 6, I.ink); F.rect(hx + 1, gy - 2, 5, 3, I.lit); F.rect(hx + 3, gy + 3, 1, 2, I.lit2); },
  synth(F, L, t, beat, ox) { const x = L.kb.x + ox, y = L.kb.y, nw = 36, kw = 4, w = nw * kw + 10, x1 = Math.min(L.W, x + w); // 61 keys, X stand
    F.line([[x+24,y+10],[x+w-30,y+42]], I.ink, 5); F.line([[x+w-30,y+10],[x+24,y+42]], I.ink, 5); F.line([[x+24,y+10],[x+w-30,y+42]], I.grey, 2.4); F.line([[x+w-30,y+10],[x+24,y+42]], I.greyHi, 2.4);
    F.box(x, y, w, 15, I.plumHi); F.rect(x + 1, y + 1, w - 2, 1, I.plumLt); F.rect(x + 1, y + 11, w - 2, 3, I.plum); F.rect(x + 4, y + 3, nw * kw + 2, 9, I.ink); const lit = beat == null ? -1 : [14, 18, 16, 20][(t / 500 | 0) % 4];
    for (let i = 0; i < nw; i++) { F.rect(x + 5 + i * kw, y + 4, 3, 7, i === lit ? I.lit : I.cream); if ([0,1,3,4,5].includes(i % 7) && i < 35) F.rect(x + 7 + i * kw, y + 4, 3, 4, I.ink); } 
    const sx = L.seq.x + ox, sy = L.seq.y, step = beat == null ? (t / 170 | 0) % 8 : ((t / 500 | 0) % 4) * 2 + (beat >= .5 ? 1 : 0), pat = [0b10010010, 0b00100101]; F.box(sx, sy - 12, 74, 14, I.greySh); F.rect(sx + 1, sy - 11, 72, 1, I.grey); F.rect(sx + 3, sy - 9, 10, 4, I.ink); F.rect(sx + 4, sy - 8, 3 + (step & 3), 1, I.green); F.rect(sx + 4, sy - 6, 6, 1, I.green); F.px(sx + 4, sy - 3, I.red); F.px(sx + 8, sy - 3, I.lit);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) { const on = pat[j] >> (7 - i) & 1, c = i === step ? (on ? I.white : I.lilac) : on ? [I.red, I.green][j] : I.plumLt; F.rect(sx + 15 + i * 7, sy - 10 + j * 6, 6, 5, I.ink); F.rect(sx + 16 + i * 7, sy - 9 + j * 6, 4, 3, c); } },
  speaker(F, L, ox, k) { const s = L.spk, x = s.x + ox, y = s.y, w = s.w, H = L.H; F.rect(x - 2, y - 3, w + 4, 1, I.ink); F.rect(x - 2, y - 2, w + 4, 4, I.plumLt); F.rect(x - 2, y - 2, w + 4, 1, I.lilac); F.rect(x - 3, y - 2, 1, 5, I.ink); F.rect(x + w + 2, y - 2, 1, 5, I.ink); F.rect(x - 2, y + 2, w + 4, 1, I.ink);
    F.rect(x - 1, y + 3, w + 2, H - y, I.ink); F.rect(x, y + 3, w, H - y - 5, I.plumHi); F.rect(x, y + 3, 2, H - y - 5, I.plumLt); F.rect(x + w - 3, y + 3, 3, H - y - 5, I.plum); F.rect(x, H - 2, w, 2, I.ink); for (const q of [[3,5],[w-5,5]]) F.rect(x + q[0], y + q[1], 2, 2, I.lit);
    const r = Math.min(14, (H - y - 7) / 2 | 0), cy = y + 4 + r, d = Math.round(w * .24); for (const sd of [-1, 1]) { const cx = x + (w >> 1) + sd * d; F.fill(ell(cx, cy, r + .5, r + .5), I.ink); F.line(ell(cx, cy, r - 1, r - 1), I.grey, 1.4, 1.4, null, true); F.fill(ell(cx, cy, r - 3, r - 3), I.plumDk); F.line(ell(cx, cy, r - 5 + k * .7, r - 5 + k * .7), I.plumHi, 1, 1, null, true); const q = Math.max(2, r * .3) + k * .8; F.fill(ell(cx, cy, q + 1, q + 1), I.ink); F.fill(ell(cx, cy, q, q), k > 1 ? I.green : I.greenSh); F.rect(cx - 2, cy - 2, 2, 1, I.greenHi); } }
};
/* ---------- decor sprites (index raster, one shared frame buffer) ---------- */
const FONT = {D:'65556',O:'25552',T:'72222',F:'74644',M:[17,27,21,17,17]};
function text(R, s, x, y, c) { for (const ch of s) { const g = FONT[ch]; const n = ch === 'M' ? 5 : 3; if (g) for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) if (g[j] >> (n - 1 - i) & 1) R.px(x + i, y + j, c); x += ch === ' ' ? 2 : n + 1; } }
const D = {
  poster(R, L, s, ox) { const p = L.poster, x = p.x + ox, y = p.y, w = p.w, h = p.h, cx = x + (w >> 1); R.rect(x + 2, y + 2, w, h, SHADE); R.box(x, y, w, h, I.cream); R.rect(x + 2, y + 2, w - 4, h - 12, I.violet); 
    const cy = y + h - 12; const ph = (s.t / 300 | 0) % 3; for (let k = 0; k < 3; k++) { const r = 5 + k * 4, col = k === ph ? I.mustHi : I.pink; for (let a = Math.PI * 1.08; a < Math.PI * 1.93; a += .06) { const u = Math.round(cx + Math.cos(a) * r), v = Math.round(cy - 5 + Math.sin(a) * r); if (u > x + 2 && u < x + w - 3 && v > y + 2) R.px(u, v, col); } }
    for (let j = 0; j < 9; j++) { R.px(cx - (j >> 2), cy - 2 - 8 + j, I.white); R.px(cx + (j >> 2), cy - 2 - 8 + j, I.white); } R.rect(cx - 1, cy - 11, 3, 2, I.red); R.rect(x + 2, cy - 1, w - 4, 1, I.ink); 
    if (w >= 26) text(R, 'DOT FM', x + (w - 22 >> 1), y + h - 8, I.redSh); else text(R, 'DOT', cx - 5, y + h - 8, I.redSh); R.rect(x + 1, y + 1, 2, 2, I.red); R.rect(x + w - 3, y + 1, 2, 2, I.red); },
  disco(R, L, s, ox) { const d = L.disco, r = L.wide ? 10 : 7, x = d.x + ox, y = d.y; R.rect(x, d.top, 1, y - r - d.top, I.ink); R.fill(ell(x + .5, y + .5, r + 1.4, r + 1.4), I.ink); R.rect(x - 1, y - r - 3, 3, 3, I.grey);
    const cols = [I.lilac, I.plumLt, I.lilacHi, I.tealHi, I.pink, I.greyHi, I.lilac, I.lit]; const sp = s.t / 900;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i*i + j*j > r*r + 1) continue; const cw = Math.sqrt(Math.max(1, r*r + 1 - j*j)), lon = Math.asin(Math.max(-1, Math.min(1, i / (cw + .4)))) + sp, u = Math.floor(lon * 4), row = Math.floor((j + r) / 3), fu = lon * 4 - u; if ((j + r) % 3 === 2 || fu < .16) { R.px(x + i, y + j, I.greySh); continue; }
      const h = ((u % 97 + 97) * 31 + row * 17) % 8; let c = cols[h]; if (i + j > r * .9) c = I.grey; if (i < -r * .2 && j < -r * .1 && h < 4) c = I.white; R.px(x + i, y + j, c); }
    const tw = (s.t / 240 | 0) % 4; const q = [[-5,-4],[3,-6],[5,2],[-3,4]][tw]; const a = x + q[0], b = y + q[1]; for (let k = -3; k <= 3; k++) { R.px(a + k, b, I.white); R.px(a, b + k, I.white); } },
  lava(R, L, s, ox) { const x = L.lava.x + ox, y = L.lava.y; R.push(); R.move(x, y); R.shape([[1,0,1],[11,0,1],[9,-6,1],[3,-6,1]], I.grey); R.line([[4,-4],[3,-1]], I.greyHi, 1); const glass = [[3,-6,1],[9,-6,1],[11,-14],[8.6,-26,1],[3.4,-26,1],[1,-14]]; R.fill(glass, I.violet); const m = only('violet');
    for (let j = -26; j < -5; j++) for (let i = 1; i < 12; i++) { let f = 0; for (let k = 0; k < 4; k++) { const ph = s.t / (2300 + k * 700) + k * 1.7, bx = 6 + Math.sin(ph * 1.7 + k) * 1.9, by = -15.5 + Math.cos(ph) * 9, rr = [3.1, 2.5, 2.1, 1.7][k]; f += rr * rr / ((i-bx)*(i-bx) + (j-by)*(j-by) + .1); } if (j > -8) f += 1; if (f > 1) R.px(x + i, y + j, f > 2.6 ? I.mustHi : f > 1.5 ? I.lit2 : I.red, m); }
    R.line(glass, I.ink, 1, 1, null, true); R.line([[3,-19],[2.8,-13]], I.white, 1); R.shape([[3.4,-26,1],[8.6,-26,1],[8,-30,1],[4,-30,1]], I.grey); R.pop(); },
  plant(R, L, s, ox) { const x = L.plant.x + ox, y = L.plant.y, k = L.wide ? 1 : .85; R.push(); R.move(x, y); R.scale(k); if (L.hang) { R.line([[-7,-10],[0,-L.hang]], I.creamSh, 1); R.line([[7,-10],[0,-L.hang]], I.creamSh, 1); } const sw = Math.sin(s.t / 1100) * .05;
    const leaves = [[-1.35,16,0],[1.3,15,0],[-.85,20,1],[.8,20,1],[-.32,23,2],[.3,22,2]];
    for (const l of leaves) { R.push(); R.move(0, -9); R.rot(l[0] + sw * (1 + Math.abs(l[0]))); const n = l[1]; R.shape([[0,0,1],[-3.6,-n*.45],[-2.4,-n*.8],[0,-n,1],[2.4,-n*.8],[3.6,-n*.45]], [I.leafSh, I.leaf, I.leafHi][l[2]]); R.line([[0,-2],[0,-n+3]], l[2] === 1 ? I.leafHi : I.leafSh, 1); if (l[2] === 0) R.line([[0,-2],[0,-n+3]], I.leaf, 1); R.pop(); }
    if (L.hang) for (const v of [[-1,0],[1,3]]) { const q = [[v[0]*5,-8],[v[0]*9,-4],[v[0]*(9+sw*20),6+v[1]],[v[0]*(7+sw*40),13+v[1]]]; R.line(q, I.ink, 3); R.line(q, I.leaf, 1); for (const e of q.slice(1)) { R.fill(ell(e[0], e[1], 3, 2.2, .5), I.ink); R.fill(ell(e[0], e[1], 2, 1.4, .5), I.leafHi); } }
    R.shape([[-7,-10,1],[7,-10,1],[5,0,1],[-5,0,1]], I.red); R.fill([[2,-10,1],[7,-10,1],[5,0,1],[2,0,1]], I.redSh, only('red')); R.shape([[-8,-12,1],[8,-12,1],[8,-8.6,1],[-8,-8.6,1]], I.red); R.line([[-6,-10.4],[2,-10.4]], I.redHi, 1); R.pop(); },
  turntable(R, L, s, ox, night, pulse) { const x = L.tt.x + ox, y = L.tt.y; R.rect(x + 2, y + 1, 44, 2, SHADE);
    R.shape(poly([[x+5,y-14],[x+41,y-14],[x+46,y-5],[x,y-5]]), I.lilac); R.box(x, y - 6, 47, 6, I.plumHi); R.rect(x + 1, y - 5, 45, 1, I.plumLt); R.rect(x + 4, y, 5, 2, I.ink); R.rect(x + 37, y, 5, 2, I.ink);
    const cx = x + 18, cy = y - 10; R.fill(ell(cx, cy, 14.6, 5), I.ink); R.fill(ell(cx, cy, 13, 4.2), I.jktSh); R.line(ell(cx, cy, 10.4, 3.3), I.greySh, 1, 1, null, true); R.line(ell(cx, cy, 7.4, 2.4), I.jkt, 1, 1, null, true);
    const a = s.t / 1000 * Math.PI * 2 * .55; for (const q of [a, a + Math.PI]) { R.line([[cx + Math.cos(q) * 6, cy + Math.sin(q) * 1.9], [cx + Math.cos(q) * 12, cy + Math.sin(q) * 3.9]], I.greyHi, 1); }
    R.fill(ell(cx, cy, 4.6, 1.8), I.red); R.px(cx + Math.cos(a) * 3.4, cy + Math.sin(a) * 1.1, I.white); R.px(cx, cy, I.ink); R.px(cx, cy - 1, I.white);
    R.line([[x+39,y-14],[x+38,y-10,1],[x+29,y-8]], I.ink, 3); R.line([[x+39,y-14],[x+38,y-10,1],[x+29,y-8]], I.white, 1); R.fill(ell(x + 39, y - 13.4, 2.6, 1.8), I.ink); R.rect(x + 38, y - 14, 2, 1, I.white); R.rect(x + 41, y - 4, 2, 2, pulse ? I.lit : I.red); R.rect(x + 34, y - 4, 5, 1, I.green); },
  cat(R, L, s, ox, night, pulse) { const k = L.sc > 1 ? 1 : .82; R.push(); R.move(L.cat.x + ox, L.cat.y); R.scale(k); const br = Math.sin(s.t / 700) > .3 ? -.6 : 0, tw = Math.sin(s.t / 620); 
    // tuxedo cat, sitting, tail over the desk edge
    const tail = [[-9,-3],[-16,0],[-18-tw*1.5,6],[-14-tw*3,11],[-10-tw*4,9]]; R.line(tail, I.ink, 5.4, 5); R.line(tail, I.jkt, 3, 2.6); R.dot(-10-tw*4, 9, I.white); R.dot(-11-tw*4, 9.6, I.white);
    R.shape([[-6,-20+br],[-10,-11],[-11.5,-3],[-9,0],[9,0],[11.5,-3],[10,-11],[6,-20+br]], I.jkt); R.fill([[-3,-20],[-4.5,-12],[-2.4,-6],[2.4,-6],[4.5,-12],[3,-20]], I.white, onJ); R.fill([[-12,-4],[-8,-3],[-7,1],[-12,1]], I.jktSh, onJ);
    R.shape([[-6,0],[-5.6,-3.4],[-2.6,-3.8],[-.6,0]], I.white); R.shape([[6,0],[5.6,-3.4],[2.6,-3.8],[.6,0]], I.white);
    R.push(); R.move(0, br + (pulse ? 1 : 0)); R.rot(s.px * .05 + .03, 0, -20); R.shape([[-10,-24],[-10,-36,1],[-4,-32],[4,-32],[10,-36,1],[10,-24],[7,-18],[0,-16],[-7,-18]], I.jkt); R.fill([[-8.4,-30],[-8.4,-33.6,1],[-5.8,-31.4]], I.pink); R.fill([[8.4,-30],[8.4,-33.6,1],[5.8,-31.4]], I.pink);
    R.fill([[0,-30,1],[-2.6,-24],[-7,-20.5],[-4,-17.4],[0,-16.6],[4,-17.4],[7,-20.5],[2.6,-24]], I.white, onJ);
    if (s.t % 5200 < 170 || s.mood === 'happy' || s.mood === 'proud') { R.line([[-7,-24.6],[-5,-23.4],[-3,-24.6]], I.leafHi, 1); R.line([[7,-24.6],[5,-23.4],[3,-24.6]], I.leafHi, 1); }
    else for (const e of [-5, 5]) { R.fill(ell(e, -25, 2.5, 2.5), I.leafHi); R.fill(ell(e + s.look * .8, -25, 1, 2.1), I.ink); }
    R.fill([[-1.6,-21.8,1],[1.6,-21.8,1],[0,-20,1]], I.pink); R.dot(-1.4, -18.7, I.greySh); R.dot(1.4, -18.7, I.greySh); R.dot(0, -19.5, I.greySh); R.pop();
    R.line([[-5.5,-16],[0,-14.4],[5.5,-16]], I.red, 1.8); R.fill(ell(0, -13, 1.6, 1.6), I.mustHi); R.pop(); }
};
/* decor animates at ~12fps, staggered; each keeps its own sprite and is only redrawn when its frame changes */
const DS = {};
function decor(n, F, L, s, ox, night, pulse) {
  const a = L[n === 'turntable' ? 'tt' : n], W = L.W, H = L.H, st = {poster:300, plant:160, cat:110}[n] || 83, ph = n.charCodeAt(0) * 7, q = (s.t + ph) / st | 0;
  let c = DS[n]; if (!c || c.R.w !== W || c.R.h !== H) c = DS[n] = {R:new Ras(W, H), k:'', n:0};
  const k = [q, pulse, s.look, s.mood, n === 'cat' ? Math.round(s.px * 2) : 0].join(), b = n === 'poster' ? [a.x-4, a.y-4, a.w+12, a.h+12] : n === 'disco' ? [a.x-22, 0, 46, a.y+20] : n === 'turntable' ? [a.x-6, a.y-26, 62, 34] : n === 'lava' ? [a.x-6, a.y-36, 26, 42] : n === 'plant' ? [a.x-26, a.y-46, 52, 68] : [a.x-28, a.y-44, 52, 62];
  const x0 = Math.max(0, b[0]), x1 = Math.min(W, b[0] + b[2]), y0 = Math.max(0, b[1]), y1 = Math.min(H, b[1] + b[3]), src = c.R.b, dst = F.b;
  if (c.k !== k) { c.k = k; for (let j = y0; j < y1; j++) src.fill(0, j * W + x0, j * W + x1); c.R.reset(); c.R.st.length = 0; D[n](c.R, L, Object.assign({}, s, {t:q * st, px:Math.round(s.px * 2) / 2}), 0, night, pulse); if (n === 'cat' || n === 'turntable') celPass(c.R, x0, y0, x1, y1); }
  const a0 = Math.max(x0, -ox), a1 = Math.min(x1, W - ox); for (let j = y0; j < y1; j++) for (let i = j * W + a0, e = j * W + a1; i < e; i++) if (src[i] && (src[i] !== SHADE || !dst[i + ox])) dst[i + ox] = src[i]; // drawn once, slid by the parallax offset
}
/* ---------- frame ---------- */
let off = null, octx = null, FB = null, bgI = null, bgIKey = '', outIm = null, out = null, STab = null;
function shadeTab() { if (STab) return STab; STab = new Uint8Array(1536); const T = lut(); for (let i = 1; i < RGB.length; i++) for (let k = 0; k < 2; k++) { const m = k ? .8 : .66, c = RGB[i]; STab[i << 1 | k] = T[(c[0] * m >> 3) << 10 | (c[1] * m >> 3) << 5 | c[2] * m >> 3]; const z = k ? .22 : .42, e = v => v + (255 - v) * z >> 3; STab[512 + (i << 1 | k)] = T[e(c[0]) << 10 | e(c[1] * .97) << 5 | e(c[2] * .8)]; const z2 = k ? .5 : .34, W = [255,120,70], q = n => c[n] + (W[n] - c[n]) * z2 >> 3; STab[1024 + (i << 1 | k)] = T[q(0) << 10 | q(1) << 5 | q(2)]; } return STab; }
const hash = n => { n = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); n ^= n >>> 15; return (Math.imul(n, 0x85ebca6b) >>> 0) / 4294967296; };
const DEF = {t:0, mood:'neutral', talking:false, beat:null, level:0, look:0, wave:false, night:false, px:0, py:0, decor:[], dust:0};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function drawScene(ctx, W, H, S) {
  W |= 0; H |= 0; const s = Object.assign({}, DEF, S), t = s.t || 0, L = layout(W, H), B = L.B, night = !!s.night, bgd = backdrop(L, night), wide = L.wide;
  const px = clamp(+s.px || 0, -1, 1), py = clamp(+s.py || 0, -1, 1), rd = Math.round, has = {}; (s.decor || []).forEach(k => has[k] = 1);
  if (!off || off.width !== W || off.height !== H) { off = cv(W, H); octx = off.getContext('2d', {willReadFrequently:true}); FB = new Ras(W, H); bgIKey = ''; }
  const x = octx, beat = s.beat == null ? null : ((s.beat % 1) + 1) % 1, pulse = beat != null && beat < .3, lv = clamp(+s.level || 0, 0, 1);
  // sky < four depths of tower < room < gear < Dot: nearer layers slide further, against the pointer
  const PX = [1.5, 4, 7, 11, 16].map(v => rd(-px * v)), PY = [0, 1, 2, 4, 6].map(v => rd(-py * v));
  // every layer is posterised once; moving the pointer only re-stacks index maps
  const dust = rd(clamp(+s.dust || 0, 0, 1) * 50) / 50, rk = [W, H, night, dust].join();
  if (rk !== roomKey) { roomKey = rk; bgIKey = ''; x.globalAlpha = 1; x.clearRect(0, 0, W, H); x.drawImage(bgd.room, 0, 0);
    if (dust) { x.save(); x.beginPath(); x.rect(B.x, B.y, B.w, B.h); x.clip(); x.fillStyle = 'rgba(107,150,138,' + (dust * .5) + ')'; x.fillRect(B.x, B.y, B.w, B.h); x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const yy = B.y + (i * 47 % B.h), xx = B.x + (i * 83 % B.w); x.strokeStyle = 'rgba(160,200,180,' + (dust * .35) + ')'; x.lineWidth = 15; x.beginPath(); x.moveTo(xx - 40, yy + 10); x.quadraticCurveTo(xx, yy - 16, xx + 48, yy + 5); x.stroke(); } x.restore(); }
    roomI = posterise(x, W, H); if (!bgd.idx) bgd.idx = [bgd.sky].concat(bgd.tw).map(c => ({w:c.width, d:posterise(c.getContext('2d'), c.width, c.height)})); }
  const key = PX.join() + '|' + PY.join();
  if (key !== bgIKey) { bgIKey = key; bgI = roomI.slice(); const N = bgd.idx, X0 = N.map((n, k) => PADX + (k ? 10 : 0) - PX[k]), Y0 = N.map((n, k) => PADY - PY[k] - (k === 4 ? 2 : 0));
    for (let j = 0; j < L.ledge; j++) { const q = N.map((n, k) => (j + Y0[k]) * n.w + X0[k]), [a, b, c, d, e] = N.map(n => n.d); for (let i = 0, o = j * W; i < W; i++, o++) if (!bgI[o]) bgI[o] = e[q[4] + i] || d[q[3] + i] || c[q[2] + i] || b[q[1] + i] || a[q[0] + i] || 1; } }

  // ---- sprites into the index buffer ----
  const F = FB; F.clear(); const d1 = rd(-px), d2 = rd(-px * 2), d4 = rd(-px * 3);
  { const mx = bgd.mast[0] + PX[3], my = bgd.mast[1] + PY[3]; GEAR.arcs(F, mx, my, t, wide ? [L.wall + 5, L.C + 1, 5, L.ledge - 1] : [0, W, 127, L.ledge - 1]); }
  if (has.poster) decor('poster', F, L, s, 0, night, pulse); if (has.disco) decor('disco', F, L, s, 0, night, pulse);
  GEAR.lights(F, L, t, beat); if (L.printer) GEAR.printer(F, L.printer, t); prop(F, [L.kb.x - 4, L.seq.y - 14, 166, 64], Q => GEAR.synth(Q, L, t, beat, d2));
  if (has.plant) decor('plant', F, L, s, d1, night, pulse); { const m = L.mic, a = Math.min(m[0], m[2], m[4]) - 14, b = Math.min(m[1], m[3], m[5]) - 20; prop(F, [a, b, 48, 60], Q => GEAR.mic(Q, L, d1, lv)); } if (has.lava) decor('lava', F, L, s, d1, night, pulse);
  if (has.turntable) decor('turntable', F, L, s, d1, night, pulse); if (has.cat) decor('cat', F, L, s, d1, night, pulse);
  // Dot and her speaker
  const mood = POSE[s.mood] ? s.mood : 'neutral', kick = Math.max(rd(lv * 3), beat == null ? 0 : beat < .12 ? 3 : beat < .26 ? 2 : beat < .4 ? 1 : 0);
  prop(F, [L.spk.x - 8, L.spk.y - 5, L.spk.w + 16, 60], Q => GEAR.speaker(Q, L, d4, kick));
  const nod = beat == null ? 0 : beat < .14 ? 2 : beat < .32 ? 1 : 0, bk = t % 3900, blink = bk < 130 || (bk > 300 && bk < 390 && (t / 3900 | 0) % 3 === 1);
  let mouth = 0; if (s.talking) { const h = hash(t / 100 | 0); mouth = h < .3 ? 1 : h < .5 ? 2 : h < .8 ? 3 : h < .88 ? 4 : 0; }
  const hp = mood === 'happy' ? Math.max(0, Math.sin(t / 620 * Math.PI * 2 - .4)) : 0, hop = rd(hp * 9 * L.sc);
  // pick a pose: mood, then pointing, then talking gestures, then little idle habits
  const reachMic = wide && L.sc > 1 ? (L.mic[4] - 10 - L.px) / L.sc : 99, cyc = s.idle != null ? s.idle : [0,0,0,1,0,reachMic < 48 ? 2 : 3,reachMic < 48 ? 2 : 3,0,3][(t / 2600 | 0) % 9];
  let pn = mood, face = mood; if (s.wave && mood !== 'wince') pn = 'wave'; else if (s.talking && (mood === 'neutral' || mood === 'proud')) pn = 'talk' + (1 + (hash((t / 900 | 0) + 99) * 3 | 0)); else if (mood === 'neutral') { pn = ['neutral','twirl','lean','side'][cyc]; if (!s.talking) face = pn; }
  const PO = POSE[pn], tgt = PO.p.concat(0); if (pn === 'lean') tgt[15] = reachMic - 4;
  if (!AN || AN.k !== W || t <= AN.t || t - AN.t > 400) AN = {k:W, n:pn, from:tgt, t0:-1e9, t, cur:tgt, po:PO}; else if (AN.n !== pn) { AN.from = AN.cur; AN.t0 = AN.t; AN.old = AN.po; AN.po = PO; AN.n = pn; }
  AN.t = t; let ek = clamp((t - AN.t0) / 210, 0, 1); ek = ek * ek * (3 - 2 * ek); const over = ek < 1 ? Math.sin(ek * Math.PI) * .06 : 0, P0 = AN.cur = lerpP(AN.from, tgt, ek + over), hp0 = ek < .5 && AN.old ? AN.old : PO, q = P0.slice();
  // three-frame sway, breath, beat bounce, foot tap
  const sw3 = rd(Math.sin(t / 620) * 1.2), br3 = Math.sin(t / 880) > .2 ? 1 : 0; q[3] += sw3 * .5; q[6] += sw3 * .4; q[4] += nod * .7 + (br3 ? 0 : .6); q[1] += nod * .6; q[7] += nod * .8; if (pn !== 'lean') { q[15] += sw3 * .5; q[16] += nod * .6; } if (hp0.hl !== 'hip') { q[11] += sw3 * .5; q[12] += nod * .6; } q[28] = -sw3 * .8; q[1] -= 14; for (const i of [4, 12, 16]) q[i] -= 17; // long legs
  const tap = beat == null ? (t % 640) < 200 && !s.talking && t % 5200 < 2600 : beat < .25 || beat > .94; if (tap && mood !== 'happy' && mood !== 'wince' && pn !== 'lean') q[24] -= .3;
  if (mood === 'wince') { q[3] += (t / 90 | 0) % 2 ? .6 : -.6; } if (mood === 'proud' && beat == null) q[7] += t % 1800 < 160 ? 1.6 : t % 1800 < 320 ? .8 : 0;
  if (hop > 2) { q[20] -= 1; } else if (mood === 'happy') { q[20] = 0; q[21] = 0; q[23] = 0; q[24] = 0; q[1] += 2; q[4] += 1.6; }
  const bat = hp0.hr === 'grip' ? (pn === 'twirl' ? (t / 70 | 0) % 12 * Math.PI / 6 : pn === 'wave' ? q[27] + rd(Math.sin(t / 190)) * .12 : q[27]) : null;
  let fit = s.outfit; if (!fit) { const g = typeof window !== 'undefined' && window.TBG; fit = g && g.S && g.S.set && g.S.set.outfit || 'track'; }
  const pr = drawProf(L.sc, {p:q, face, mouth, blink, lx:rd(clamp(+s.look || 0, -1, 1) * 4) / 2, cup:Math.min(3, rd(lv * 3 + (pulse ? 1 : 0))), hl:hp0.hl, hr:hp0.hr, fold:hp0.fold ? 1 : 0, bat, outfit:FIT[fit] ? fit : 'track'});
  { const X = L.px - OX + d4, Y = L.py - OY - hop, pb = pr.b, fb = F.b, y1 = Math.min(H, Y + SH); for (let j = Math.max(0, Y); j < y1; j++) { const q = (j - Y) * SW - X; for (let i = Math.max(0, X), e = Math.min(W, X + SW); i < e; i++) { const c = pb[q + i]; if (c) fb[j * W + i] = c; } }
    const sw = rd((18 - hop * .8) * L.sc); for (let i = -sw - 9; i <= sw - 2; i++) for (let j = -1; j < 2; j++) { const k = (L.py + j) * W + L.px + d4 + i; if (fb[k] === I.plumLt || fb[k] === I.lilac) fb[k] = I.plum; } }
  if (mood === 'happy' || mood === 'proud') for (let i = 0; i < 4; i++) { const p = (t / 260 + i * 1.7) % 5, sx = L.px + d4 + [-38, 38, -32, 40][i] * L.sc, sy = L.py - [118, 136, 148, 106][i] * L.sc, r = p < 1 ? 1 : p < 2 ? 3 : p < 3 ? 2 : 0; if (r) { const c = [I.lit, I.cyan, I.greenHi, I.pink][i]; F.rect(sx - r - 1, sy - 1, r * 2 + 3, 3, I.ink); F.rect(sx - 1, sy - r - 1, 3, r * 2 + 3, I.ink); F.rect(sx - r, sy, r * 2 + 1, 1, c); F.rect(sx, sy - r, 1, r * 2 + 1, c); } }
  if (mood === 'think') { const n = (t / 380 | 0) % 4; for (let i = 0; i < n; i++) { const X = rd(L.px + d4 + (30 + i * 6) * L.sc), Y = rd(L.py - (142 + i * 5) * L.sc), r = 2 + i; F.fill(ell(X, Y, r + 1, r + 1), I.ink); F.fill(ell(X, Y, r, r), I.cream); } }
  if (has.disco) { const y0 = wide ? 6 : 128, yh = wide ? L.ledge - 8 : 40, xr = wide ? L.C + 1 : W, q = t / 45, fb = F.b; for (let i = 0; i < 18; i++) { const sx = Math.floor((i * 37 + q) % (xr + 12)) - 6, sy = y0 + (i * 53) % yh; for (let v = 0; v < 3; v++) for (let u = v === 1 ? 0 : 1; u < (v === 1 ? 5 : 4); u++) { const X = sx + u, Y = sy + v, k = Y * W + X; if (X >= 0 && X < xr && Y < y0 + yh && !fb[k]) fb[k] = LIGHT; } } }

  if (has.lava) { const a = L.lava, cx = a.x + 6 + d1, cy = a.y - 14, fb = F.b, xr = wide ? L.C + 1 : W; for (let j = cy - 24; j < L.ledge - 1; j++) for (let i = Math.max(0, cx - 24); i < Math.min(xr, cx + 24); i++) { const k = j * W + i; if (!fb[k] && 1 - Math.hypot(i - cx, j - cy) / 24 > (BAYER[(j & 3) << 2 | i & 3] + .5) / 16) fb[k] = WARM; } }

  // ---- clean sprites over the dithered backdrop ----
  if (!outIm || outIm.width !== W || outIm.height !== H) { outIm = octx.createImageData(W, H); out = new Uint32Array(outIm.data.buffer); }
  const fb = F.b, ST = shadeTab(); for (let i = 0, n = W * H; i < n; i++) { const f = fb[i]; out[i] = U32[f === 0 ? bgI[i] : f >= WARM ? ST[(f === LIGHT ? 512 : f === WARM ? 1024 : 0) + (bgI[i] << 1 | ((i % W + (i / W | 0)) & 1))] : f]; }
  octx.putImageData(outIm, 0, 0);
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0); ctx.imageSmoothingEnabled = sm;
}
/* palette colours pass straight through; everything in between gets a 4x4 ordered dither */
function posterise(x, w, h) {
  const u = new Uint32Array(x.getImageData(0, 0, w, h).data.buffer), T = lut(), o = new Uint8Array(w * h);
  for (let j = 0, i = 0; j < h; j++) { const dr = (j & 3) << 2; for (let k = 0; k < w; k++, i++) { const c = u[i]; if (c >>> 24 < 128) continue; let r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255; const e = EX[(r >> 3) << 10 | (g >> 3) << 5 | b >> 3]; if (e && U32[e] === c) { o[i] = e; continue; }
    const d = DITH[dr | (k & 3)]; r += d; g += d; b += d; r = r < 0 ? 0 : r > 255 ? 255 : r; g = g < 0 ? 0 : g > 255 ? 255 : g; b = b < 0 ? 0 : b > 255 ? 255 : b; o[i] = T[(r >> 3) << 10 | (g >> 3) << 5 | b >> 3]; } }
  return o;
}
/* big props are drawn on a scratch sheet, cel shaded, then stamped */
let SC = null;
function prop(F, r, fn) { if (!SC || SC.w !== F.w || SC.h !== F.h) SC = new Ras(F.w, F.h); const w = F.w, x0 = Math.max(0, r[0]), y0 = Math.max(0, r[1]), x1 = Math.min(w, r[0] + r[2]), y1 = Math.min(F.h, r[1] + r[3]); SC.reset(); SC.b.fill(0, y0 * w, y1 * w); fn(SC); celPass(SC, x0, y0, x1, y1); const a = SC.b, b = F.b; for (let j = y0; j < y1; j++) for (let i = j * w + x0, e = j * w + x1; i < e; i++) if (a[i]) b[i] = a[i]; }
let roomKey = '', roomI = null, AN = null; // AN: running pose transition
const EX = new Uint8Array(32768); RGB.forEach((c, i) => { if (i && !EX[(c[0] >> 3) << 10 | (c[1] >> 3) << 5 | c[2] >> 3]) EX[(c[0] >> 3) << 10 | (c[1] >> 3) << 5 | c[2] >> 3] = i; });
/* ---------- icons ---------- */
const ICONS = {
  lessons:['............','.aaaaaaaaaa.','.abbbbbbbba.','.abcbbccbba.','.abcbbbbbba.','.abccccccba.','.abbbbbbbba.','.abcccbbcba.','.abbbbbbbba.','.aaaaaaaaaa.','...aa..aa...','..aa....aa..'],
  daily:['..aa....aa..','.aaaaaaaaaa.','abbabbbbabba','abbbbbbbbbba','aaaaaaaaaaaa','acccccccccca','acccccccbcca','accccccbbcca','accbccbbccca','accbbbbcccca','acccbbccccca','aaaaaaaaaaaa'],
  blitz:['......aaaaa.','.....abbba..','....abbba...','...abbba....','..abbbaaaa..','.abbbbbbba..','.aaaabbba...','...abbba....','...abba.....','..abba......','..aba.......','..aa........'],
  lab:['...aaaaaa...','....acca....','....acca....','....acca....','...acccca...','...acccca...','..acbbbbca..','..abbbbbba..','.abbcbbbbba.','.abbbbbcbba.','.abbbbbbbba.','..aaaaaaaa..'],
  ear:['...aaaaa....','..abbbbba...','.abbaaabba..','.abacccaba..','.abaaaccba..','.abbbacaba..','..aabaaba...','....abbba...','...abbba....','..aabba.....','..abba......','...aa.......'],
  free:['aaaaaaaaaaaa','accaacaaccca','accaacaaccca','accaacaaccca','accaacaaccca','accaacaaccca','acccaccaccca','acccaccaccca','acccaccaccca','abbbabbabbba','aaaaaaaaaaaa','............'],
  juke:['...aaaaaa...','..abbbbbba..','.abaaaaaaba.','.abaccccaba.','.abaccccaba.','.abaaaaaaba.','.abbcbcbbba.','.abaaaaaaba.','.abacacacba.','.abaaaaaaba.','.abbbbbbbba.','.aaaaaaaaaa.'],
  report:['.aaaaaaaaa..','.accccccca..','.acbbbbbca..','.accccccca..','.acbbbccca..','.accccccaaa.','.acbbbcabba.','.acccccabba.','.acbbcabba..','.accccabba..','.aaaaabba...','.....aaa....'],
  office:['....aaaa....','....a..a....','aaaaaaaaaaaa','abbbbbbbbbba','abcbbbbbbcba','abbbbbbbbbba','aaaaaccaaaaa','abbbaccabbba','abbbbaabbbba','abbbbbbbbbba','abcbbbbbbcba','aaaaaaaaaaaa'],
  shop:['....aaaa....','...a....a...','...a....a...','.aaaaaaaaaa.','.abbabbabba.','.abbbbbbbba.','.abbccccbba.','.abbcbbbbba.','.abbccccbba.','.abbbbbcbba.','.abbccccbba.','.aaaaaaaaaa.'],
  settings:['....aaaa....','.aa.abba.aa.','abbaabbaabba','abbbbbbbbbba','.abbbaabbba.','aabbaccabbaa','aabbaccabbaa','.abbbaabbba.','abbbbbbbbbba','abbaabbaabba','.aa.abba.aa.','....aaaa....'],
  mic:['....aaaa....','...abbbba...','...abcbba...','...abcbba...','...abbbba...','.a.abbbba.a.','.a.abbbba.a.','.aa.aaaa.aa.','..aa....aa..','...aaaaaa...','.....aa.....','...aaaaaa...'],
  star:['.....aa.....','....abba....','....abba....','aaaabccbaaaa','abbbccbbbbba','.abbbbbbbba.','..abbbbbba..','..abbbbbba..','.abbbaabbba.','.abba..abba.','.aaa....aaa.','............'],
  coin:['...aaaaaa...','..abbbbbba..','.abccccbbba.','abccbbbbbbba','abcbbaabbbba','abcbbaaabbba','abcbbabbbbba','abbaaabbbbba','abbaabbbbbba','.abbbbbbbba.','..abbbbbba..','...aaaaaa...'],
  lock:['...aaaaaa...','..acccccca..','..acaaaaca..','..aca..aca..','..aca..aca..','.aaaaaaaaaa.','.abbbbbbbba.','.abbbaabbba.','.abbbaabbba.','.abbbaabbba.','.abbbbbbbba.','.aaaaaaaaaa.']
};
const urls = {};
function iconURL(name, colors) {
  const c = Object.assign({a:PAL.ink, b:PAL.red, c:PAL.white}, colors), k = name + c.a + c.b + c.c; if (urls[k]) return urls[k];
  const v = cv(12, 12), x = v.getContext('2d'), g = ICONS[name]; if (g) g.forEach((r, j) => { for (let i = 0; i < 12; i++) if (r[i] !== '.' && r[i]) { x.fillStyle = c[r[i]]; x.fillRect(i, j, 1, 1); } });
  return urls[k] = v.toDataURL('image/png');
}
G.drawScene = drawScene; G.BOARD = BOARD; G.FACE = FACE; G.OUTFITS = OUTFITS; G.OUTFIT_THUMB = OUTFIT_THUMB; G.ICONS = ICONS; G.iconURL = iconURL; G.PAL = PAL;
})(typeof window !== 'undefined' ? window : globalThis);
