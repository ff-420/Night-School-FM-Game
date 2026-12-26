/* the apartment pool: a shared deck half way up her tower block. Loads after places3d.js and adds itself through LIFE.kit */
(function (G) {
'use strict';
const LIFE = G.LIFE; if (!LIFE || !LIFE.kit) return;
const K = LIFE.kit, {RIG, arm, at, smooth, pulse} = K, E = K.E, {T, S, RX, RY, RZ, chain, xf, mix, clamp, mixc, dim, rng, mk, draw, PR, MM} = E;
const {sin, cos, abs, min, max, PI, floor, hypot, exp, atan2} = Math, INK = '#120c26', me = K.me, view = K.view;
const X = 500, Z = 320, PX0 = -300, PX1 = 260, PZ0 = -170, PZ1 = 10, DEEP = -132, WY = -9, LANE = -25, TUB = [395,-205], TW = 27, FIRE = [20,212], BAG = [400,56], BAR = 178, GYM = [408,196], TT = [-338,196], HOOP = [112,-128], HP = [14,-206], POOLH = atan2(HOOP[0]-HP[0], HOOP[1]-HP[1]), RINGP = [-96,-114], BZ = -92, BLEND = [-382,-212], SH = [-460,-132];
const deck = '#7d6ba6', wood = '#a9684a', woodDk = '#7f4a40', tile = '#2b93ad', F_ = ['lit','pink','#6fe0dc','green','red'];
const wrap = a => { while (a > PI) a -= 2*PI; while (a < -PI) a += 2*PI; return a; };
/* everything she does here is blended in by how far she has sat down, or how long she has been at it */
const inn = () => smooth(me.sit), eas = () => me.sit > 0 ? smooth(me.sit) : smooth((me.actT || 0)/480);
const REST = {'-1':[-25.5,79,5], '1':[25.5,79,5]}, SAT = {'-1':[-19,78,17], '1':[20,79,16]};
const L3 = (a, b, k) => [mix(a[0],b[0],k), mix(a[1],b[1],k), mix(a[2],b[2],k)];
const to = (g, d, w, k, from) => arm(g, d, L3((from || REST)[d], w, k));
const wind = () => K.still ? 0 : 1, bob = t => sin(t/900)*2.2*wind(), drift = t => [sin(t/4300)*12*wind(), cos(t/5200)*6*wind()];
const doing = a => me.state === 'act' && me.act === a;
const beat = (t, n) => ((t/n)%1+1)%1;
const PUNCH = 1500, SHOT = 3600, RALLY = 1300, PULL = 3000;
const lift = t => { const u = beat(t, PULL); return smooth(u/.34)*(1-smooth((u-.52)/.40)); };
/* the frame sets standing feet after a move has run; this lets a move in the water keep its own */
const feet = (g, v) => Object.defineProperty(g, 'ft', {configurable:true, enumerable:true, get:() => v, set() { Object.defineProperty(g, 'ft', {value:v, writable:true, configurable:true, enumerable:true}); }});

/* ---------- swimming: real lengths. Each leg is [ms, kind, from x, to x, heading] ---------- */
const XL = -168, XR = 150, FWD = PI/2, LEGS = [[2600,'tread',-196,XL,.35],[7000,'crawl',XL,XR,FWD],[1500,'turn',XR,XR,-FWD],[7000,'crawl',XR,XL,-FWD],[5200,'tread',XL,XL,0],[8600,'back',XL,XR,-FWD],[5200,'tread',XR,XR,0],[7000,'crawl',XR,XL,-FWD],[1500,'turn',XL,XL,FWD]], LAP = LEGS.slice(1).reduce((a, l) => a+l[0], 0), PITCH = {tread:0, turn:.25, crawl:1.36, back:-1.36}, DROP = {tread:-128, turn:-118, crawl:-107, back:-117};
const sw = {t:0, now:null};
function swimAt(t) { let i = 0, q = t; if (q >= LEGS[0][0]) { q = (q-LEGS[0][0])%LAP; i = 1; while (q >= LEGS[i][0]) q -= LEGS[i++][0]; }
  const l = LEGS[i], pr = i ? i === 1 ? t < LEGS[0][0]+LEGS[1][0] ? LEGS[0] : LEGS[LEGS.length-1] : LEGS[i-1] : l, u = q/l[0], k = smooth(q/(l[1] === 'turn' ? 650 : 1050)), W = n => (l[1] === n ? k : 0)+(pr[1] === n ? 1-k : 0), run = mix(u, smooth(u), .55), go = l[1] === 'crawl' || l[1] === 'back' ? min(smooth(u/.16), smooth((1-u)/.14)) : 0;
  return {kind:l[1], q, u, x:mix(l[2], l[3], run), h:l[1] === 'turn' ? (u < .42 ? 0 : l[4]) : l[4], dir:Math.sign(l[3]-l[2]), pitch:mix(PITCH[pr[1]], PITCH[l[1]], k), y:mix(DROP[pr[1]], DROP[l[1]], k), crawl:W('crawl'), back:W('back'), up:W('tread')+W('turn'), go}; }
const loop = (P, u) => { const n = P.length, f = (((u%1)+1)%1)*n, i = floor(f), t = f-i, a = P[(i+n-1)%n], b = P[i], c = P[(i+1)%n], d = P[(i+2)%n]; return [0,1,2].map(j => .5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)); };
/* wrists over one stroke. Lying down, +y is the way she is going; in the crawl -z is up in the air, on her back +z is */
const CRAWL = [[12,168,4],[15,152,24],[18,122,36],[22,92,20],[27,84,-8],[45,112,-20],[37,146,-22]], BACKS = [[23,82,10],[20,104,38],[17,138,42],[17,164,16],[27,152,-12],[37,122,-14],[31,92,-6]];
const CT = 1500, BT = 1900, stroke = (d, t, b) => { const u = beat(t, b ? BT : CT)+(d > 0 ? 0 : .5), p = loop(b ? BACKS : CRAWL, u); return [p[0]*d, p[1], p[2]]; };

/* ---------- moves ---------- */
Object.assign(RIG, {
  p_swim(g, t) { const k = inn(), s = sw.now || swimAt(0), w = sw.t, f = sin(w/68), c = beat(w, CT), side = s.dir < 0 ? 1 : -1, breath = pulse(beat(w, CT*2),.30,.62,.12)*s.crawl, scull = sin(w/330);
    for (const d of [-1,1]) { const a = stroke(d, w, 0), b = stroke(d, w, 1), r = [d*(35+8*scull),100+3*cos(w/330),22-5*cos(w/330)], n = s.crawl+s.back+s.up || 1; to(g, d, [0,1,2].map(i => (a[i]*s.crawl+b[i]*s.back+r[i]*s.up)/n), k); }
    const roll = sin(c*2*PI)*s.crawl*.30+sin(beat(w, BT)*2*PI)*s.back*.22; g.tw = roll*k; g.h = [(-.62*s.crawl+.16*s.back-.24*s.up)*k, side*1.0*breath*k+.08*sin(w/1900)*s.up, -.10*side*breath*k]; g.bend = (-.10*s.crawl+.04*s.back)*k;
    g.hL = g.hR = s.up > .5 ? 'relax' : 'flat'; g.nL = g.nR = s.up > .5 ? [0,-1,.2] : [0,0,s.back > .5 ? -1 : 1]; if (s.up <= .5) g.dL = g.dR = [0,1,0]; g.open = g.openL = 0;
    const lay = max(s.crawl, s.back)*k, e = sin(w/300); feet(g, [-1,1].map(d => [d*mix(12,8,lay), mix(9+k*(13+6*d*e), 12, lay), mix(k*(3+9*cos(w/300+d)), d*f*12+(s.back > .5 ? 3 : -2), lay), mix(.35*k, 1.15, lay)])); },
  p_tub(g, t) { const k = inn(); to(g, -1, [-47,112,-10], k, SAT); to(g, 1, [47,112,-10], k, SAT); g.bend = -.20*k; g.h = [-.10+.03*sin(t/1700),.16*sin(t/3100),.06]; g.hL = g.hR = 'relax'; g.nL = g.nR = [0,-1,0]; g.dL = [-1,-.1,.3]; g.dR = [1,-.1,.3]; },
  p_lounge(g, t) { const k = inn(); to(g, -1, [-17,146,-12], k, SAT); to(g, 1, [17,146,-12], k, SAT); g.bend = -.42*k; g.h = [.10+.03*sin(t/1900),.10*sin(t/3600),.04]; g.hL = g.hR = 'relax'; },
  p_blend(g, t) { const k = eas(), a = doing('p_blend') ? sin(t/34)*.5 : 0; to(g, 1, [16+a,133,29], k); to(g, -1, [-20,97,27], k); g.hR = 'flat'; g.nR = [0,-1,0]; g.dR = [-.2,0,1]; g.nL = [0,-1,0]; g.bend = .10*k; g.h = [.14*k,.14*k,-.08+.05*sin(t/420)]; g.hip = 2*sin(t/420)*k; },
  p_pull(g, t) { const k = inn(), y = me.sit < 1 ? 14*k : 14+38*lift(me.actT); for (const d of [-1,1]) to(g, d, [d*24,BAR-6-y,5], k); g.hL = g.hR = 'fist'; g.nL = g.nR = [0,0,1]; g.dL = g.dR = [0,1,0]; g.h = [-.16*k,0,0]; g.bend = -.04*k; feet(g, [-1,1].map(d => [d*mix(9.6,7,k), 9+k*3, -k*(4+3*lift(me.actT)), .5*k])); },
  p_bag(g, t) { const k = eas(), u = beat(me.actT, PUNCH), a = pulse(u,.06,.34,.11), b = pulse(u,.50,.80,.12); to(g, 1, [mix(12,3,b),mix(124,122,b),mix(20,42,b)], k); to(g, -1, [mix(-12,-3,a),mix(122,122,a),mix(24,42,a)], k); g.hL = g.hR = 'fist'; g.nL = g.nR = [0,-1,0]; g.tw = (.24*a-.30*b)*k; g.h = [.10*k,(-.16*a+.2*b)*k,0]; g.hip = (2*a-3*b)*k; g.bend = .06*k; g.py = -3.5*k; },
  p_hoop(g, t) { const k = eas(), u = beat(me.actT || 0, SHOT), up = smooth((u-.24)/.12)*(1-smooth((u-.52)/.16)); for (const d of [-1,1]) to(g, d, [d*mix(9,7,up),mix(104,158,up),mix(27,17,up)], k); g.hL = g.hR = 'cup'; g.nL = [.8,0,.3]; g.nR = [-.8,0,.3]; g.h = [mix(.06,-.16,up)*k,0,.04]; g.py = -4*pulse(u,.14,.30,.07)*k; },
  p_float(g, t) { const k = inn(); to(g, -1, [-35,108,12], k, SAT); to(g, 1, [35,108,12], k, SAT); g.bend = -.16*k; g.h = [-.06,.20*sin(t/2700),.05*sin(t/1500)]; g.hL = g.hR = 'relax'; g.nL = g.nR = [0,-1,0]; },
  p_dive(g, t) { const k = inn(); to(g, -1, [-23,79,-6], k, SAT); to(g, 1, [23,79,-6], k, SAT); g.hL = g.hR = 'flat'; g.nL = g.nR = [0,-1,0]; g.bend = -.08*k; g.h = [.12+.05*sin(t/1500),.12*sin(t/2300),.08*sin(t/1300)]; },
  p_shower(g, t) { const k = eas(), a = sin(t/240); to(g, 1, [13+3*a,157+3*cos(t/240),4], k); to(g, -1, [-13+3*a,157-3*cos(t/240),4], k); g.hL = g.hR = 'cup'; g.nL = [1,0,0]; g.nR = [-1,0,0]; g.h = [-.16*k,.06*a,.05*a]; g.bend = -.05*k; },
  p_fire(g, t) { const k = inn(), r = sin(t/330)*1.4; to(g, -1, [-10,101+r,35], k, SAT); to(g, 1, [10,101-r,35], k, SAT); g.hL = g.hR = 'flat'; g.nL = g.nR = [0,-.35,1]; g.dL = g.dR = [0,1,.35]; g.open = g.openL = 1; g.bend = .10*k; g.h = [.06,.08*sin(t/2600),.04*sin(t/1900)]; },
  p_pong(g, t) { const k = eas(), u = beat(t, RALLY), h = pulse(u,-.16,.16,.15)+pulse(u,.84,1.16,.15); to(g, 1, [mix(25,17,h),mix(94,102,h),mix(20,36,h)], k); to(g, -1, [-22,96,18], k); g.hR = 'fist'; g.nR = [-1,0,.2]; g.dR = [0,.3,1]; g.tw = (.10-.22*h)*k; g.bend = .14*k; g.py = -4*k; g.hip = 3*sin(u*2*PI)*k; g.h = [.04,.05*sin(u*2*PI),0]; },
  p_towel(g, t) { const k = eas(), a = sin(t/300); to(g, -1, [-12,112+4*a,27], k); to(g, 1, [12,112-4*a,27], k); g.nL = [1,0,0]; g.nR = [-1,0,0]; g.h = [.18*k,.05*a,.05]; g.bend = .04*k; },
  p_door(g, t) { const k = smooth((me.actT || 0)/480), p = pulse(beat(me.actT || 0, 2600),.16,.40,.10); to(g, 1, [20,117,mix(24,32,p)], k); g.hR = 'point'; g.nR = [0,-1,0]; g.dR = [0,.1,1]; g.h = [.02,-.18*k,.05]; g.hip = -2.5*k; }
});
/* getting up out of the water runs the same pose backwards, so nothing snaps */
const sit0 = RIG.sit; RIG.sit = function (g, t) { const s = me.seatAt; if (s && s.pool && RIG[s.act]) RIG[s.act](g, t); else sit0(g, t); };

/* ---------- small builders ---------- */
const strips = (x, z, w, d) => { const n = Math.ceil(d/10), h = d/n; return Array.from({length:n}, (_, i) => [x, z-d+h*(2*i+1), w, h]); };
const flat = (m, x0, z0, x1, z1, y, c) => m.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0], c, null, [0,1,0]);
const POLES = [[-488,-44],[-210,308],[250,308],[488,10]], HIGH = 214, BN = 12;
const LINES = [[[-30,232,-312],[488,HIGH,10]],[[488,HIGH,10],[250,HIGH,308]],[[250,HIGH,308],[-210,HIGH,308]],[[-210,HIGH,308],[-488,HIGH,-44]]];
const hang = (s, u) => { const [a, b] = LINES[s], p = L3(a, b, u); p[1] -= 128*u*(1-u); return p; };
/* a wave shaped lounger: head at -z, feet at +z, dipping so her feet rest on the low end */
const WAVE = [[104,-52],[84,-42],[60,-29],[43,-17],[38,-6],[39,6],[38,14],[27,22],[13,29],[6,38],[5,54]];
function lounger(m, c, c2, cloth) { m.next(); for (const d of [-1,1]) { m.tube([[d*21,0,-34],[d*21,48,-22]], 2, 6, 'greyHi'); m.tube([[d*21,0,8],[d*21,36,8]], 2, 6, 'greyHi'); m.tube(WAVE.map(q => [d*21,q[0]-2,q[1]]), 2, 6, 'cream'); } m.next();
  for (let i = 0; i < WAVE.length-1; i++) { const a = WAVE[i], b = WAVE[i+1], n = E.norm([0, a[1]-b[1], b[0]-a[0]]); for (let j = 0; j < 5; j++) { const x = -20+j*8; m.quad([x,a[0],a[1]],[x+8,a[0],a[1]],[x+8,b[0],b[1]],[x,b[0],b[1]], j%2 ? c2 : c, null, [0,abs(n[1])+.2,abs(n[2])]); } }
  if (cloth) { m.next(); for (let i = 0; i < 4; i++) { const a = WAVE[i], b = WAVE[i+1]; m.quad([-13,a[0]+2,a[1]+2],[13,a[0]+2,a[1]+2],[13,b[0]+2,b[1]+2],[-13,b[0]+2,b[1]+2], i%2 ? 'white' : cloth, null, [0,.7,.7]); } } else { m.next(); m.push(chain(T(0,92,-40), RX(-.95))); m.box(0, -7, 0, 32, 14, 7, 'cream', 2); m.pop(); } }
const pot = (m, x, z, k, s) => at(m, x, 0, z, s || 0, k, () => { PR.plant(m, 0); PR.leaves(m, 0); });

function build() {
  const B = {};
  B.stat = mk(m => {
    /* deck, with a hole for the pool and one under the hot tub */
    const r = rng(9); m.id = 1;
    for (let x = -X; x < X-1; x += 40) for (let z = -Z; z < Z-1; z += 30) { const x1 = x+40, z1 = min(Z, z+30); if (x >= PX0 && x1 <= PX1 && z >= PZ0 && z1 <= PZ1) continue; const nx = clamp(TUB[0], x, x1)-TUB[0], nz = clamp(TUB[1], z, z1)-TUB[1]; if (hypot(nx, nz) < 48) continue; flat(m, x, z, x1, z1, 0, mixc(deck, INK, .30)); flat(m, x+1, z+1, x1-1, z1-1, .3, mixc(deck, '#cbb8f2', r()*.16)); }
    /* pool shell */
    const cx = (PX0+PX1)/2, cz = (PZ0+PZ1)/2, w = PX1-PX0, d = PZ1-PZ0;
    m.id = 2; flat(m, PX0, PZ0, PX1, PZ1, DEEP, '#1f7f9c'); m.id = 3;
    const side = (a, b, nn) => { for (let y = DEEP; y < 0; y += 16.5) for (let i = 0, n = Math.round(hypot(b[0]-a[0], b[1]-a[1])/20); i < n; i++) { const p = L3([a[0],0,a[1]], [b[0],0,b[1]], i/n), q = L3([a[0],0,a[1]], [b[0],0,b[1]], (i+1)/n), top = y > -17, c = top ? (i%2 ? 'cream' : 'teal') : mixc(tile, '#d8fbff', ((i*7+floor(-y))%5)*.03+.02), y1 = min(0, y+16.5); m.quad([p[0],y,p[2]],[q[0],y,q[2]],[q[0],y1,q[2]],[p[0],y1,p[2]], c, null, nn); } };
    side([PX0,PZ0],[PX1,PZ0],[0,.4,1]); side([PX1,PZ0],[PX1,PZ1],[-1,.4,0]); side([PX1,PZ1],[PX0,PZ1],[0,.4,-1]); side([PX0,PZ1],[PX0,PZ0],[1,.4,0]);
    for (const z of [LANE,-92,-140]) { m.id = 4; flat(m, PX0+76, z-4, PX1-16, z+4, DEEP+.8, '#16365f'); flat(m, PX1-22, z-13, PX1-16, z+13, DEEP+.8, '#16365f'); }
    for (let i = 0; i < 5; i++) { m.next(); m.box(PX0+6.5+i*13, DEEP, LANE, 13, 108-i*20, 62, {f:'#3fa9bd', t:'#8fdde2', s:'#2b93ad'}); } m.next(); { const z = LANE-34; m.rope([[PX0-14,0,z],[PX0-14,44,z],[PX0-4,48,z],[PX0+34,14,z],[PX0+40,-60,z]], 2.2, 2.2, 8, 'greyHi'); }
    /* coping */
    for (const q of [[cx,PZ0-7,w+28,14],[cx,PZ1+7,w+28,14],[PX0-7,cz,14,d],[PX1+7,cz,14,d]]) { m.next(); m.box(q[0], 0, q[1], q[2], 4, q[3], {f:'creamSh', t:'cream', s:'creamSh'}, 1.2); }
    /* floating lane rope */
    for (let x = PX0+5, i = 0; x < PX1-3; x += 9, i++) { m.id = 90+i%2; m.push(chain(T(x,WY+1.5,-60), RZ(PI/2))); m.lathe([[0,-4],[3.4,-4],[3.4,4],[0,4]], 8, i%4 < 2 ? 'red' : 'white', 1, true); m.pop(); }
    /* ladder at the back */
    for (const x of [196,222]) { m.next(); m.rope([[x,4,PZ0-24],[x,40,PZ0-20],[x,48,PZ0-6],[x,36,PZ0+6],[x,0,PZ0+8],[x,-60,PZ0+8]], 2.2, 2.2, 8, 'greyHi'); } m.next(); for (const y of [-14,-32,-50]) m.box(209, y, PZ0+8, 26, 3, 6, 'greyHi');
    /* outer walls and rail */
    for (const [x, z, a, b] of [[0,Z+5,2*X+20,10],[(X-46)/2,-Z-5,X+46,10],[-X-5,0,10,2*Z],[X+5,0,10,2*Z]]) { m.next(); m.box(x, -26, z, a, 40, b, {f:'#5a4488', t:'lilac', s:'#4b3874'}); }
    m.next(); m.box((-X-46)/2, -26, -Z-4, X-46, 25.6, 8, {f:'#5a4488', t:'lilac', s:'#4b3874'});
    const post = (a, b, n) => { m.next(); for (let i = 0; i <= n; i++) { const p = L3([a[0],0,a[1]], [b[0],0,b[1]], i/n); m.box(p[0], 14, p[2], 4, 36, 4, 'greyHi'); } m.next(); m.tube([[a[0],51,a[1]],[b[0],51,b[1]]], 2.4, 7, 'cream'); m.tube([[a[0],32,a[1]],[b[0],32,b[1]]], 1, 5, 'greyHi'); };
    post([-X-5,Z+5],[X+5,Z+5], 15); post([X+5,Z+5],[X+5,-Z-5], 10); post([X+5,-Z-5],[-46,-Z-5], 9); post([-X-5,-Z],[-X-5,Z+5], 10);
    /* hot tub */
    at(m, TUB[0], 0, TUB[1], 0, 1, () => { m.next(); m.disc(9, 56, 101, 30, wood); m.lathe([[101,0],[101,9]], 30, woodDk, 1, true); m.id = 60; for (let i = 0; i < 30; i++) { const a = i/30*2*PI; m.quad([sin(a)*86,9.4,cos(a)*86],[sin(a)*101,9.4,cos(a)*101],[sin(a+.02)*101,9.4,cos(a+.02)*101],[sin(a+.02)*86,9.4,cos(a+.02)*86], woodDk, null, [0,1,0]); }
      for (let i = 0; i < 26; i++) { m.id = 61+i%2; m.push(RY(i/26*2*PI)); m.box(0, 6, 80, 19.6, 26, 5, {f:i%2 ? wood : '#b97a55', t:wood, s:woodDk}); m.pop(); } m.next(); m.lathe([[84,17],[84,20]], 26, 'greySh', 1, true);
      m.next(); m.lathe([[84,30],[88,33],[86,38],[62,38],[58,34],[58,-64]], 30, ['cream','cream','cream','creamSh','#5fc0c9'], 1); m.id = 63; m.lathe([[58,-20],[40,-20],[40,-64],[0,-64]], 24, ['#7fd4dc','#3fa9bd','#2b93ad'], 1, true);
      m.next(); m.box(-30, 0, 104, 44, 5, 20, wood, 1); m.next(); m.cyl(70, 38, 26, 4, 5, 12, 9, 'red'); m.cyl(62, 38, 40, 4, 5, 10, 9, 'lit'); m.next(); m.box(20, 38, 73, 24, 6, 13, {f:'pink', t:'white', s:'pink'}, 1.5); });
    /* loungers, side table, parasol */
    at(m, -370, 0, -46, PI/2, 1, () => lounger(m, 'must', 'cream', 'teal')); at(m, -370, 0, 40, PI/2, 1, () => lounger(m, 'teal', 'cream', null));
    at(m, -374, 0, -3, 0, 1, () => { m.next(); m.cyl(0, 0, 0, 16, 14, 8, 12, 'greySh'); m.next(); m.tube([[0,6,0],[0,196,0]], 2.4, 7, 'cream'); m.next(); m.cyl(0, 34, 0, 19, 19, 3, 16, wood); m.next(); m.cyl(9, 37, 6, 4, 5, 12, 9, 'pink'); m.tube([[9,48,6],[13,58,6]], .8, 4, 'white'); m.next(); m.box(-8, 37, 4, 12, 3, 9, 'blue'); for (let i = 0; i < 10; i++) { m.id = 104+i%2; const a = i/10*2*PI, b = (i+1)/10*2*PI, P = (q, R, y) => [sin(q)*R, y, cos(q)*R]; m.quad(P(a,60,160),P(b,60,160),P(b,1,200),P(a,1,200), i%2 ? 'cream' : 'red'); m.quad(P(a,60,152),P(b,60,152),P(b,60,160),P(a,60,160), i%2 ? 'creamSh' : 'redSh'); } m.next(); m.ball(0, 203, 0, 4, 5, 4, 8, 6, 'lit'); });
    /* smoothie bar */
    at(m, BLEND[0]-18, 0, -212, 0, 1, () => { m.next(); m.box(0, 0, 0, 128, 86, 30, {f:'teal', t:'cream', s:'tealSh'}); for (let i = 0; i < 8; i++) { m.id = 70+i%2; m.box(-56+i*16, 6, 15.6, 14, 72, 2, i%2 ? 'tealHi' : 'teal'); } m.next(); m.box(0, 86, 2, 140, 6, 42, {f:'cream', t:'white', s:'creamSh'}, 1.5);
      for (const x of [-46,2,46]) { m.next(); m.cyl(x, 0, 46, 13, 11, 4, 12, 'greySh'); m.tube([[x,4,46],[x,52,46]], 2.4, 6, 'greyHi'); m.next(); m.cyl(x, 52, 46, 15, 16, 7, 14, 'red'); m.next(); m.push(T(x,30,46)); m.disc(0, 10, 12, 12, 'greyHi'); m.pop(); }
      at(m, -42, 0, 2, 0, 1, () => { m.next(); m.lathe([[0,92],[10,92],[20,103],[0,103]], 14, wood); [['lit',-8,-4],['red',6,-5],['must',-2,6],['green',9,5],['pink',0,-1]].forEach((q, i) => { m.id = 74+i; m.ball(q[1], 107+(i === 4 ? 5 : 0), q[2], 6.4, 6.4, 6.4, 9, 6, q[0]); }); });
      m.next(); m.cyl(54, 92, 4, 5, 6.4, 15, 10, 'pink'); m.next(); m.tube([[54,106,4],[59,118,4]], 1, 4, 'white'); m.next(); m.cyl(39, 92, 9, 5, 6.4, 15, 10, 'lit'); m.next(); m.tube([[39,106,9],[35,118,9]], 1, 4, 'red'); m.next(); for (const x of [-66,66]) m.tube([[x,86,12],[x,176,12]], 2.4, 6, 'cream'); });
    /* shower corner */
    at(m, SH[0], 0, SH[1], 0, 1, () => { m.next(); m.box(0, 0, 0, 62, 3, 62, {f:'greySh', t:'#5fc0c9', s:'greySh'}, 1); m.id = 120; for (let i = 0; i < 5; i++) m.box(-20+i*10, 3, 0, 4, .6, 46, '#2b93ad'); m.next(); m.box(-30, 0, 0, 7, 206, 34, {f:'teal', t:'cream', s:'teal'}, 1); m.id = 121; for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) m.box(-26, 6+i*20, -8+j*16, 1, 17, 14, (i+j)%2 ? 'tealHi' : 'cream'); m.next(); m.rope([[-24,150,0],[-20,206,0],[-6,214,0],[2,208,0]], 2, 2, 7, 'greyHi'); m.next(); m.cyl(2, 202, 0, 13, 5, 6, 14, 'greyHi'); m.next(); m.cyl(-23, 106, -5, 3, 3, 4, 8, 'red'); m.cyl(-23, 106, 6, 3, 3, 4, 8, 'blue'); });
    /* diving board block and steps */
    at(m, 90, 0, BZ, 0, 1, () => { m.next(); m.box(212, 0, 0, 34, 34, 34, {f:'blue', t:'blueHi', s:'#2a62b0'}, 2); m.next(); m.box(240, 0, 0, 22, 24, 30, {f:'cream', t:'white', s:'creamSh'}, 1); m.next(); m.box(258, 0, 0, 16, 12, 30, {f:'cream', t:'white', s:'creamSh'}, 1); m.next(); for (const d of [-1,1]) m.rope([[256,8,d*19],[252,74,d*19],[226,84,d*19],[204,80,d*19],[204,30,d*19]], 1.9, 1.9, 7, 'greyHi'); m.next(); m.cyl(192, 34, 0, 5, 5, 5, 9, 'greySh'); });
    /* gym: rubber floor, pull up frame, bench, rack, bag gantry */
    m.next(); m.box(404, 0, 160, 178, 2.4, 268, {f:'#2f2a52', t:'#3f3870', s:'#2f2a52'}); m.id = 122; for (let i = 0; i < 5; i++) flat(m, 320, 58+i*46, 488, 59.6+i*46, 2.8, '#5a4f96'); m.next(); m.box(346, 2.4, 258, 36, 4, 88, {f:'pink', t:'#f58fb2', s:'pink'}, 1); m.id = 123; m.box(346, 6.4, 258, 28, .5, 78, 'pink');
    at(m, GYM[0], 0, GYM[1], 0, 1, () => { m.next(); for (const d of [-1,1]) { m.box(d*52, 2, 0, 8, 8, 64, 'redSh', 1); m.tube([[d*52,8,0],[d*52,BAR,0]], 3.2, 8, 'red'); m.tube([[d*52,8,-26],[d*52,64,0]], 2, 6, 'redSh'); } m.next(); m.tube([[-52,BAR,0],[52,BAR,0]], 2.4, 8, 'greyHi'); m.next(); for (const d of [-1,1]) m.tube([[d*24-7,BAR,0],[d*24+7,BAR,0]], 3.1, 8, INK); });
    at(m, BAG[0], 0, BAG[1], 0, 1, () => { m.next(); m.box(34, 2, 0, 46, 7, 54, {f:'greySh', t:'grey', s:'greySh'}, 1); m.next(); m.tube([[46,8,0],[46,204,0]], 4, 8, 'must'); m.tube([[46,202,0],[-3,202,0]], 3.4, 8, 'must'); m.tube([[46,160,0],[14,202,0]], 2.4, 6, 'goldSh'); });
    at(m, 478, 0, 176, -PI/2, 1, () => { m.next(); for (const d of [-1,1]) m.box(d*46, 2, 0, 6, 62, 30, 'greySh', 1); for (const y of [18,42]) { m.next(); m.box(0, y, 4, 88, 4, 26, 'grey'); for (let i = 0; i < 4; i++) { m.next(); const x = -32+i*21, q = 5.4+(y < 30 ? 2 : 0), c = F_[(i+(y < 30 ? 2 : 0))%5]; m.push(chain(T(x,y+4+q,4), RX(PI/2))); m.lathe([[0,-13],[q,-13],[q,-6],[2,-6],[2,6],[q,6],[q,13],[0,13]], 9, c, 1, true); m.pop(); } } });
    at(m, 452, 0, 272, 0, 1, () => { m.next(); m.box(0, 34, 0, 30, 8, 88, {f:'plumDk', t:'plumLt', s:'plumDk'}, 2); m.next(); for (const z of [-32,32]) { m.box(0, 2, z, 40, 5, 6, 'greyHi'); m.box(0, 6, z, 6, 28, 6, 'greyHi'); } m.next(); for (const d of [-1,1]) m.tube([[d*24,4,-30],[d*24,78,-30]], 2.2, 6, 'greyHi'); m.next(); m.tube([[-46,80,-30],[46,80,-30]], 1.8, 6, 'white'); for (const d of [-1,1]) { m.next(); m.push(chain(T(d*38,80,-30), RZ(PI/2))); m.lathe([[0,-4],[17,-4],[17,4],[0,4]], 16, 'teal', 1, true); m.lathe([[0,-5],[5,-5],[5,5],[0,5]], 10, 'lit', 1, true); m.pop(); } });
    /* fire pit and its seats */
    at(m, FIRE[0], 0, FIRE[1], 0, 1, () => { m.next(); m.lathe([[38,0],[36,20],[32,22],[26,22],[24,12],[0,12]], 18, ['#8a6f9c','#a58bb8','#bfa6cf','#5b4470',INK], 1, true); for (let i = 0; i < 5; i++) { m.id = 124+i%2; const a = i*1.257; m.tube([[sin(a)*18,13,cos(a)*18],[-sin(a)*6,24,-cos(a)*6]], 3, 6, i%2 ? woodDk : '#5b3a34'); } });
    [[20,122,0,96],[-90,202,PI/2,74],[130,202,-PI/2,74]].forEach((q, i) => at(m, q[0], 0, q[1], q[2], 1, () => { const c = ['must','teal','pink'][i]; m.next(); m.box(0, 0, 0, q[3], 24, 36, {f:'#5a4488', t:'lilac', s:'#4b3874'}, 1); m.next(); m.box(0, 24, 1, q[3]-4, 14, 36, {f:'cream', t:'white', s:'creamSh'}, 3); m.next(); m.box(0, 24, -20, q[3], 34, 9, {f:'#5a4488', t:'lilac', s:'#4b3874'}, 2); m.next(); m.push(chain(T(-q[3]*.34,38,-9), RX(-.3))); m.box(0, 0, 0, 20, 19, 8, c, 3); m.pop(); m.next(); m.push(chain(T(q[3]*.34,38,-9), RX(-.3))); m.box(0, 0, 0, 20, 19, 8, F_[i+2], 3); m.pop(); }));
    /* table tennis: far half folded up so you can play alone */
    at(m, TT[0], 0, TT[1], 0, 1, () => { m.next(); for (const x of [-62,-8]) for (const z of [-30,30]) m.tube([[x,0,z],[x,66,z]], 2.2, 6, 'greyHi'); m.next(); m.box(-37, 66, 0, 78, 5, 88, {f:'#2a62b0', t:'blue', s:'#2a62b0'}); m.next(); m.box(6, 71, 0, 5, 76, 88, {f:'#2a62b0', t:'blue', s:'blue'}); m.id = 126; for (const z of [-42,0,42]) flat(m, -75, z-1, 1, z+1, 71.4, 'white'); flat(m, -76, -44, -73.5, 44, 71.4, 'white'); m.box(3.2, 71, 0, 1, 74, 2, 'white'); m.box(3.2, 143, 0, 1, 2.4, 88, 'white'); m.next(); m.tube([[0,72,-50],[0,88,-50]], 1.6, 5, INK); m.tube([[0,72,50],[0,88,50]], 1.6, 5, INK); m.id = 127; for (let i = 0; i < 3; i++) m.box(0, 73+i*5, 0, 1, 1, 100, 'cream'); });
    /* poles, plants, bits */
    POLES.forEach(q => { m.next(); m.cyl(q[0], 0, q[1], 10, 8, 10, 10, 'greySh'); m.tube([[q[0],8,q[1]],[q[0],HIGH+4,q[1]]], 2.2, 6, 'greyHi'); }); m.id = 23; LINES.forEach((_, s) => { const q = []; for (let i = 0; i <= 10; i++) q.push(hang(s, i/10)); m.tube(q, .8, 4, INK); });
    pot(m, -472, 96, 1.5); pot(m, -468, 286, 1.7, 1); pot(m, 250, -290, 1.6, 2); pot(m, 60, -298, 1.3); pot(m, 226, 290, 1.4, 1); pot(m, -160, 292, 1.2, 2);
    m.next(); m.push(T(150,0,-304)); m.tube([[0,0,0],[0,96,0]], 2.4, 6, 'cream'); m.push(T(0,76,6)); m.ring(17, 5, 20, 7, 'red'); m.id = 128; for (let i = 0; i < 4; i++) m.ring(17, 5.5, 4, 7, 'white', i*PI/2, i*PI/2+.5); m.pop(); m.pop();
    for (const [x, z, a] of [[-296,52,.3],[-286,62,.5]]) { m.next(); m.push(chain(T(x,0,z), RY(a))); m.box(0, 0, 0, 7, 2.4, 17, 'lit', 1); m.box(0, 2.4, 3, 7, 1.8, 2, 'red'); m.pop(); }
    m.next(); m.ball(-226, 13, 262, 13, 13, 13, 14, 10, 'white'); m.id = 129; m.push(T(-226,13,262)); for (let i = 0; i < 3; i++) m.stripe(Array.from({length:9}, (_, j) => { const b = (j+.5)/9*PI; return [sin(b)*13.2, -cos(b)*13.2]; }), i*2.1, 4, ['red','teal','lit'][i]); m.pop();
  });
  /* the block behind the deck: hidden when you look from outside it */
  B.wall = mk(m => { const x0 = -X-10, x1 = -46, w = x1-x0, c = '#5d4790', bx = BLEND[0]-18; m.next(); m.box((x0+x1)/2, -26, -Z-24, w, 306, 40, {f:c, t:'lilac', s:dim(c)}); m.next(); m.box((x0+x1)/2, 150, -Z-3, w+4, 5, 8, 'lilac'); m.next(); m.box((x0+x1)/2, 274, -Z-20, w+10, 9, 56, 'cream', 1);
    [-466,-400,-334,-262,-90].forEach((x, i) => { m.next(); m.box(x, 214, -Z-4, 42, 48, 5, 'cream', 1); m.mode = 1; m.id = 31; m.box(x, 218, -Z-1.4, 34, 40, 2, i === 1 ? '#6a4f9a' : i === 4 ? '#ff9f6a' : '#ffd17a'); m.mode = 0; m.id = 32; m.box(x, 218, 0.4-Z, 2, 40, 1, 'cream'); m.box(x, 236, 0.4-Z, 34, 2, 1, 'cream'); });
    /* lift */
    m.next(); m.box(-190, 0, -Z-3, 92, 140, 8, 'cream', 1.5); for (const d of [-1,1]) { m.next(); m.box(-190+d*17.6, 0, -Z+1, 34.6, 126, 4, {f:'grey', t:'greyHi', s:'greySh'}); m.id = 33; m.box(-190+d*17.6, 58, -Z+3.4, 20, 54, 1, 'greyHi'); } m.mode = 1; m.id = 34; m.box(-190, 129, -Z+1.6, 30, 8, 2, INK); for (const d of [-1,0,1]) m.box(-190+d*7, 131, -Z+3, 3, 4, 1, d > 0 ? 'red' : 'lit'); m.mode = 0; m.next(); m.box(-247, 98, -Z+.4, 12, 26, 3, 'greyHi', .6); m.mode = 1; m.id = 35; m.box(-247, 113, -Z+2.4, 6, 6, 2, 'lit'); m.box(-247, 102, -Z+2.4, 6, 6, 2, 'plumLt'); m.mode = 0;
    /* towel shelf */
    m.next(); m.box(-98, 0, -Z+9, 82, 132, 22, {f:wood, t:'#c98d64', s:woodDk}, 1); m.id = 36; for (let i = 0; i < 3; i++) m.box(-98, 10+i*40, -Z+20.4, 74, 34, 1, woodDk); const cs = ['red','teal','must','pink','blue','cream','green','lilac','white']; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < (i === 2 ? 2 : 3); k++) { m.next(); m.box(-121+j*23, 10+i*40+k*9, -Z+19, 20, 8, 14, cs[(i*3+j+k*2)%9], 2); }
    /* bar shelves */
    m.next(); m.box(bx, 100, -Z+7, 116, 4, 18, wood); m.next(); m.box(bx, 130, -Z+7, 116, 4, 18, wood); for (let i = 0; i < 9; i++) { m.next(); const x = bx-50+i*12.5; m.cyl(x, 104, -Z+8, 3.6, 3.6, 12, 8, F_[i%5]); m.cyl(x, 116, -Z+8, 1.6, 1.4, 6, 7, 'cream'); if (i%2) { m.next(); m.ball(x, 139, -Z+8, 6, 5.4, 6, 9, 6, F_[(i+2)%5]); } else { m.next(); m.cyl(x, 134, -Z+8, 5, 6, 11, 9, 'white'); } } });
  B.awn = mk(m => { for (let i = 0; i < 10; i++) { m.id = 40+i%2; const x = BLEND[0]-88+i*14, c = i%2 ? 'cream' : 'red', y = 204; m.quad([x,y-4,-188],[x+14,y-4,-188],[x+14,y+24,-318],[x,y+24,-318], c, null, [0,1,.25]); m.quad([x,y-14,-187],[x+14,y-14,-187],[x+14,y-4,-188],[x,y-4,-188], c, null, [0,.2,1]); } m.id = 42; for (const d of [-66,66]) m.tube([[BLEND[0]-18+d,170,-200],[BLEND[0]-18+d,202,-200]], 2.4, 6, 'cream'); });
  B.board = mk(m => { m.box(0, 0, 0, 122, 4, 25, {f:'cream', t:'white', s:'creamSh'}, 1); m.id = 45; m.box(-16, 4, 0, 78, .8, 19, 'teal'); m.id = 46; m.box(-59, -.2, 0, 5, 4.6, 25.6, 'red'); }, 44);
  B.tower = mk(m => { m.mode = 2; m.id = 4; const c = '#3a2f66', y0 = -1400, y1 = -26, f = (a, b, n) => { const l = hypot(b[0]-a[0], b[1]-a[1])/30, h = (y1-y0)/30; m.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]], c, [[0,0],[l,0],[l,h],[0,h]], n); }; const x = X+10, z = Z+10; f([-x,z],[x,z],[0,0,1]); f([x,z],[x,-z],[1,0,0]); f([x,-z],[-x,-z],[0,0,-1]); f([-x,-z],[-x,z],[-1,0,0]); });
  B.bulb = [0,1].map(k => mk(m => LINES.forEach((_, s) => { for (let i = 0; i < BN; i++) { if ((i+s)%2 !== k) continue; const p = hang(s, (i+.5)/BN); m.mode = 0; m.id = 24; m.box(p[0], p[1]-3, p[2], 3, 3.4, 3, INK); m.mode = 1; m.id = 25; m.ball(p[0], p[1]-7, p[2], 4, 4.8, 4, 8, 5, F_[(i+s)%5]); } })));
  /* water: drawn in the glow pass, blended over whatever is under it. uv .5,.5 gives a flat colour there */
  const U5 = [[.5,.5],[.5,.5],[.5,.5],[.5,.5]], N = [0,1,0], wet = (m, a, b, c, d, col) => m.quad(a, b, c, d, col, U5, N), polar = (a, q, y) => [sin(a)*q, y || 0, cos(a)*q];
  B.water = mk(m => { for (let i = 0; i < 10; i++) { const x0 = mix(PX0, PX1, i/10), x1 = mix(PX0, PX1, (i+1)/10); wet(m, [x0,WY,PZ1],[x1,WY,PZ1],[x1,WY,PZ0],[x0,WY,PZ0], mixc('#3cc6cf', '#1d74b4', i/9)); } });
  const dash = (seed, n, w) => mk(m => { const r = rng(seed); for (let i = 0; i < n; i++) { const x = mix(PX0+34, PX1-34, r()), z = mix(PZ0+16, PZ1-16, r()), l = 7+r()*13; let q = [x-l,z]; for (let k = 1; k <= 4; k++) { const p = [x-l+l*k/2, z+sin(k*1.9+i)*2.4], e = w*(k < 2 || k > 3 ? .6 : 1); wet(m, [q[0],WY+.6,q[1]+e],[p[0],WY+.6,p[1]+e],[p[0],WY+.6,p[1]-e],[q[0],WY+.6,q[1]-e], '#c9fbff'); q = p; } } });
  B.dash = [dash(5, 52, 1.1), dash(23, 40, 1.5)];
  B.caust = mk(m => { m.mode = 1; m.id = 2; const r = rng(41); for (let i = 0; i < 110; i++) { const x = mix(PX0+86, PX1-24, r()), z = mix(PZ0+20, PZ1-20, r()), R = 8+r()*10, n = 5, o = r()*6; for (let k = 0; k < n; k++) { const a = o+k/n*2*PI, b = o+(k+1)/n*2*PI, P = (g, q) => [x+sin(g)*q*1.3, DEEP+1.4, z+cos(g)*q]; m.quad(P(a,R),P(a,R-1.6),P(b,R-1.6),P(b,R), '#46b9c9', null, N); } } });
  B.ripple = mk(m => { for (let i = 0; i < 26; i++) { const a = i/26*2*PI, b = (i+1)/26*2*PI; wet(m, polar(a,.9), polar(a,1), polar(b,1), polar(b,.9), '#d8fdff'); } });
  B.wake = mk(m => { for (const d of [-1,1]) for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) { const P = (u, e) => [-18-k*20-u*92, 0, d*(12+k*2+u*(20-k*3)+e*(1-u*.8)+sin(u*9+k)*1.2)], w = 1.9-k*.4; wet(m, P(i/7,-w), P((i+1)/7,-w), P((i+1)/7,w), P(i/7,w), '#e6feff'); } });
  B.tubw = mk(m => { for (let i = 0; i < 26; i++) { const a = i/26*2*PI, b = (i+1)/26*2*PI; wet(m, polar(a,0), polar(a,58), polar(b,58), polar(b,0), i%2 ? '#6fe0dc' : '#62d6d6'); } });
  B.froth = mk(m => { m.mode = 1; const r = rng(12); for (let i = 0; i < 26; i++) { const a = r()*2*PI, q = 10+r()*43, s = 1.6+r()*2.6; m.id = 8; m.ball(sin(a)*q, 0, cos(a)*q, s, s*.7, s, 6, 4, i%3 ? 'white' : '#bdf6f6'); } });
  B.spray = mk(m => { m.mode = 1; m.id = 8; const r = rng(19); for (let i = 0; i < 15; i++) { const a = i*2.4, q = 2+r()*9, y = (1-q/13)*12*(.4+r()*.8), s = 1+r()*1.7; m.ball(sin(a)*q, y, cos(a)*q, s, s, s, 6, 4, i%3 ? 'white' : '#bdf6f6'); } });
  B.ring = mk(m => { m.push(RX(PI/2)); m.id = 130; m.ring(33, 12, 26, 9, '#d9955c'); m.pop(); m.id = 131; m.lathe([[21.8,1],[24,8.6],[28,12],[33,13.4],[38,12],[42.6,7.4],[44.2,3]], 26, 'pink'); const r = rng(8); for (let i = 0; i < 24; i++) { const a = i/24*2*PI+r()*.2, q = 27+r()*12; m.id = 132; m.push(chain(T(sin(a)*q, 12.6-abs(q-33)*.22, cos(a)*q), RY(r()*6))); m.box(0, 0, 0, 5, 1.8, 1.8, ['cream','lit','teal','white','blue'][i%5]); m.pop(); } });
  B.hoop = mk(m => { m.id = 133; m.push(RX(PI/2)); m.ring(22, 6, 18, 7, 'lit'); m.pop(); m.next(); m.box(0, 0, 0, 34, 4, 34, 'must', 1); m.id = 134; m.tube([[14,3,0],[14,60,0]], 2.4, 7, 'white'); m.id = 135; m.box(15, 50, 0, 3, 38, 50, 'white', 1); m.id = 136; m.box(13, 58, 0, 1, 18, 22, 'red'); m.box(12.6, 60.5, 0, 1, 13, 17, 'white'); m.id = 137; m.push(chain(T(-1,58,0), RX(PI/2))); m.ring(12, 1.5, 18, 6, 'red'); m.pop(); m.id = 138; for (let i = 0; i < 10; i++) { const a = i/10*2*PI, b = a+.63; m.tube([[-1+sin(a)*12,57,cos(a)*12],[-1+sin(b)*8,42,cos(b)*8]], .6, 4, 'cream'); m.tube([[-1+sin(b)*12,57,cos(b)*12],[-1+sin(a)*8,42,cos(a)*8]], .6, 4, 'cream'); } });
  B.ball = mk(m => { m.id = 139; m.ball(0, 0, 0, 9, 9, 9, 14, 10, 'lit2'); m.id = 140; m.ring(8.7, .7, 18, 4, INK); m.push(RY(PI/2)); m.ring(8.7, .7, 18, 4, INK); m.pop(); });
  B.bag = mk(m => { m.id = 141; for (let k = 0; k < 4; k++) { const a = k*PI/2+.7; m.tube([[0,0,0],[sin(a)*12,-28,cos(a)*12]], .9, 4, 'greyHi'); } m.id = 142; m.lathe([[0,-26],[14,-27],[16,-32],[16,-46]], 18, 'cream'); m.id = 143; m.lathe([[16.4,-46],[16.6,-118]], 18, 'red', 1, true); m.id = 144; m.lathe([[16,-118],[16,-136],[13,-141],[0,-142]], 18, 'redSh'); m.id = 145; m.lathe([[17,-74],[17,-82]], 18, 'white', 1, true); });
  B.mix = mk(m => { m.id = 146; m.lathe([[0,0],[10,0],[8,12],[0,12]], 12, 'greyHi', 1, true); m.id = 147; m.box(0, 3, 9, 5, 4, 2, 'red'); m.id = 148; m.lathe([[6.4,12],[9.4,34]], 12, '#ff9fc4', 1, true); m.id = 149; m.lathe([[10,33],[10,37],[4,38],[4,41],[0,41]], 12, 'plumDk', 1, true); m.id = 150; m.tube([[9,16,0],[15,18,0],[16,30,0],[10,32,0]], 1.3, 5, 'greyHi'); });
  B.swirl = mk(m => { m.mode = 1; m.id = 148; for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const a = k*2.1+i*.42, b = a+.42, P = (g, q) => polar(g, 6.9+q*.6, 14+q*3.6); m.quad(P(a,i),P(b,i+1),P(b,i+1.7),P(a,i+.7), k ? '#ffd1e2' : '#f26d9b'); } });
  B.bat = mk(m => { m.id = 151; m.push(chain(T(0,20,3), RX(PI/2))); m.lathe([[0,-1.6],[10,-1.6],[10,1.6],[0,1.6]], 16, 'red', 1, true); m.pop(); m.id = 152; m.box(0, 1, 3, 4, 11, 3, wood); }); B.pong = mk(m => { m.mode = 1; m.ball(0, 0, 0, 3, 3, 3, 8, 6, 'white'); }, 153);
  B.flame = ['red','lit2','lit','#fff1b8'].map((c, i) => mk(m => { m.mode = 1; m.id = 154; const n = [5,4,3,3][i], R = [17,14,10,6][i], h = [34,29,21,12][i]; for (let k = 0; k < n; k++) { const a = k/n*2*PI+i*.7, q = R*.52, s = k%2 ? .74 : 1; m.push(T(sin(a)*q, 0, cos(a)*q)); m.lathe([[0,0],[R*.52,h*.16*s],[R*.42,h*.42*s],[R*.16,h*.78*s],[0,h*s]], 7, c); m.pop(); } }));
  B.drops = mk(m => { m.mode = 1; const r = rng(31); for (let i = 0; i < 9; i++) { const a = r()*2*PI, q = 2+r()*12; m.id = 9; m.box(sin(a)*q, r()*14, cos(a)*q, 1.1, 9, 1.1, i%3 ? '#a5efff' : 'white'); } });
  B.towel = mk(m => { m.id = 155; m.box(0, -8, 0, 25, 17, 6, {f:'must', t:'lit', s:'goldSh'}, 2); m.id = 156; m.box(0, -3, 3, 25.4, 3, 1, 'white'); m.box(0, 2, 3, 25.4, 2, 1, 'white'); });
  B.duck = mk(m => { m.id = 157; m.ball(0, 5, 0, 8, 6, 10, 10, 7, 'lit'); m.ball(0, 14, 5, 6, 6, 6, 10, 7, 'lit'); m.id = 158; m.box(0, 12, 11, 5, 2, 4, 'lit2'); m.mode = 1; m.id = 157; for (const d of [-1,1]) m.box(d*3, 15.4, 9.6, 1.4, 2, 1.4, INK); });
  return B;
}

/* ---------- blended layers ---------- */
const ID = T(0,0,0);
function veil(b, m, a, e) { const gl = E.gl, Q = E.P3; if (a < .01) return; E.bindM(b); gl.uniformMatrix4fv(Q.M, false, new Float32Array(m || ID)); gl.uniform1f(Q.E, e === undefined ? 1 : e); gl.uniform1f(Q.sh, 0); gl.blendColor(0, 0, 0, min(1, a)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, b.n); gl.blendFunc(gl.ONE, gl.ONE); }

/* ---------- where the moving things are ---------- */
const ringAt = t => { const d = drift(t); return [RINGP[0]+d[0], RINGP[1]+d[1]]; };
function hoopBall(t) { const fl = [HOOP[0]-34, WY+4, HOOP[1]+30]; if (!doing('p_hoop')) return [fl[0]+sin(t/2600)*6*wind(), fl[1]+bob(t)*.6, fl[2]+cos(t/3100)*5*wind()];
  const u = beat(me.actT, SHOT), F = (z, y) => [HP[0]+sin(POOLH)*z, y, HP[1]+cos(POOLH)*z], up = smooth((u-.24)/.12), rim = [HOOP[0]-1, WY+61+bob(t), HOOP[1]]; if (u < .36) return F(mix(29,20,up), mix(108,166,up));
  const arc = (p, q, k, h) => { const v = L3(p, q, k); v[1] += 4*h*k*(1-k); return v; }; if (u < .56) return arc(F(20,166), rim, (u-.36)/.20, 46); const low = [rim[0], WY+4, rim[2]+3]; if (u < .64) { const k = (u-.56)/.08; return L3(rim, low, k*k); } if (u < .72) return [low[0], low[1]+3*sin((u-.64)/.08*PI), low[2]]; return arc(low, F(29,108), (u-.72)/.28, 34); }
function pongBall(t) { const u = beat(t, RALLY), o = TT[0], A = [o-84,106,TT[1]+15], b1 = [o-32,74,TT[1]+6], w = [o+1,112,TT[1]], b2 = [o-38,74,TT[1]+8], s = [[0,.22,A,b1,8],[.22,.42,b1,w,6],[.42,.66,w,b2,8],[.66,1,b2,A,13]].find(q => u <= q[1]), k = (u-s[0])/(s[1]-s[0]), v = L3(s[2], s[3], k); v[1] += 4*s[4]*k*(1-k); return v; }
function bagSwing(t) { if (!doing('p_bag')) return sin(t/1100)*.012*wind(); const u = beat(me.actT, PUNCH), h = (s, a) => { const q = ((u-s)%1+1)%1*PUNCH/1000; return a*exp(-3.4*q)*sin(8.6*q); }; return (h(.15,.10)+h(.61,.16))*smooth(me.actT/900); }
/* her body's frame in the water, for splashes */
const swimM = () => { const s = sw.now, k = smooth(me.sit); return chain(T(me.x,s.y*k+bob(sw.t)*.5,me.z), RY(me.h), T(0,92,0), RX(s.pitch*k), T(0,-92,0)); };

const seatOf = {
  poolswim:() => { const s = sw.now || (sw.now = swimAt(sw.t)); return [s.x,LANE,s.h,40,s.y+bob(sw.t)*.5,s.pitch]; },
  pooltub:() => { const s = smooth(me.sit); return [TUB[0]-24,TUB[1]-28,.55,40,-55+(s > .02 ? 34*sin(PI*s)/s : 34*PI)]; },
  poolfloat:t => { const p = ringAt(t); return [p[0],p[1],0,40,-67+bob(t)]; }, poolgym:() => [GYM[0],GYM[1],0,40,me.sit < 1 ? 14 : 14+38*lift(me.actT)], pooldive:t => [212,BZ,-PI/2,40,3+sin(t/700)*.8*wind()]
};
const SLOW = {poolswim:1.7, poolfloat:1.5, pooltub:1.3, pooldive:1.6, poollounge:.9, poolfire:.8, poolgym:.8}, EYE = {poolswim:[-80,.68,.32], poolfloat:[-52,.42,.3], pooltub:[-40,.34], poolgym:[30,.12], pooldive:[8,.22,-.85]};
let sit1 = 0, from = null, foc = false;

const def = {
  name:'The apartment pool', sky:'n', wear:'base', bounds:[-X,X,-Z,Z], front:[-60,74], center:[0,-10], am:[-.10,-.16,-.04], swim:sw,
  cams:[{n:'Whole deck',yaw:0,pitch:.42,dist:1130},{n:'Gym side',yaw:.75,pitch:.36,dist:1060},{n:'Lounger side',yaw:-.75,pitch:.36,dist:1060},{n:'Dollhouse',yaw:0,pitch:1.12,dist:1180},{n:'Low by the water',yaw:.35,pitch:.16,dist:900},{n:'From the skyline',yaw:PI,pitch:.38,dist:1100},...LIFE.HERCAMS],
  solid:[...strips((PX0+PX1)/2,-80,(PX1-PX0)/2,90), ...strips(TUB[0],TUB[1],86,86), ...strips(-370,-46,52,20), ...strips(-370,40,52,20), [-374,-3,16,8], ...strips(BLEND[0]-18,-206,70,18), ...[-46,2,46].map(x => [BLEND[0]-18+x,-166,14,9]), [SH[0]-28,SH[1],8,10], ...strips(320,BZ,38,18),
    [GYM[0]-52,GYM[1],5,30],[GYM[0]+52,GYM[1],5,30], ...strips(BAG[0]+36,BAG[1],24,26), [478,176,16,48], ...strips(452,272,24,40), ...strips(FIRE[0],FIRE[1],36,36), ...strips(20,116,48,20), ...strips(-96,202,20,37), ...strips(136,202,20,37), ...strips(TT[0]-32,TT[1],46,46), [-98,-308,42,10], ...[[-472,96],[-468,286],[250,-290],[226,290],[-160,292]].map(q => [q[0],q[1],18,10]), [60,-298,14,10], [150,-304,8,8], [-226,262,13,10]],
  spots:[
    {id:'poolswim', name:'Swim lengths', act:'p_swim', p:[-324,LANE], h:PI/2, box:[-30,-8,LANE,220,8,30], seat:[-196,LANE,PI/2,40,-128], into:true},
    {id:'pooltub', name:'Hot tub', act:'p_tub', p:[300,-272], h:.7, box:[TUB[0],26,TUB[1],86,22,86], seat:[TUB[0]-24,TUB[1]-28,.55,40,-55]},
    {id:'poollounge', name:'Sun lounger', act:'p_lounge', p:[-340,80], h:PI/2, box:[-370,46,40,52,46,24], seat:[-373,40,PI/2,40,0]},
    {id:'poolbar', name:'Smoothie bar', act:'p_blend', p:[BLEND[0]-16,-250], h:0, box:[BLEND[0]-18,62,-208,70,62,24]},
    {id:'poolgym', name:'Pull-up bar', act:'p_pull', p:[GYM[0],GYM[1]+4], h:0, box:[GYM[0],96,GYM[1],56,90,16], seat:[GYM[0],GYM[1],0,40,14], into:true},
    {id:'poolbag', name:'Punch bag', act:'p_bag', p:[BAG[0]-52,BAG[1]], h:PI/2, box:[BAG[0],116,BAG[1],20,76,20]},
    {id:'poolhoop', name:'Pool hoop', act:'p_hoop', p:HP, h:POOLH, box:[HOOP[0]+4,36,HOOP[1],24,46,28]},
    {id:'poolfloat', name:'Doughnut float', act:'p_float', p:[RINGP[0],-202], h:0, box:[RINGP[0],2,RINGP[1],46,14,40], seat:[RINGP[0],RINGP[1],0,40,-67]},
    {id:'pooldive', name:'Diving board', act:'p_dive', p:[372,BZ], h:-PI/2, box:[270,30,BZ,66,24,20], seat:[212,BZ,-PI/2,40,3]},
    {id:'poolshower', name:'Rinse off', act:'p_shower', p:[SH[0]+2,SH[1]], h:PI/2, box:[SH[0]-6,100,SH[1],30,98,26]},
    {id:'poolfire', name:'Fire pit', act:'p_fire', p:[20,158], h:0, box:[FIRE[0],24,FIRE[1],40,32,38], seat:[20,125,0,40,0]},
    {id:'poolpingpong', name:'Table tennis', act:'p_pong', p:[TT[0]-112,TT[1]], h:PI/2, box:[TT[0]-34,86,TT[1],46,62,46]},
    {id:'pooltowels', name:'Fresh towels', act:'p_towel', p:[-98,-268], h:PI, box:[-98,66,-308,42,66,14]},
    {id:'pooldoor', name:'Lift back up', act:'p_door', p:[-227,-284], h:PI, box:[-190,68,-318,46,70,8], quiet:true}
  ].map(s => Object.assign(s, {pool:1})),
  build, seat:(sp, t) => seatOf[sp.id] ? seatOf[sp.id](t) : sp.seat,
  tick(dt, t) { const sp = me.seatAt, id = sp && sp.id, s = SLOW[id], act = me.state === 'act', f = LIFE.cam.focus;
    /* a slower, steadier way in and out than a chair needs */
    if (s) { const v = dt/s; me.sit = clamp(me.sit, sit1-v, sit1+v); } sit1 = me.sit;
    if (id === 'poolswim') { if (act) { if (me.actT < 120) sw.t = 0; sw.t += dt*1000; if (me.actLen < 47000) me.actLen = LEGS[0][0]+LAP; } sw.now = swimAt(sw.t); sp.seat[2] = sw.now.h; }
    /* once she is settled the camera looks at where she is, not at where she got in; swimmers climb out at the nearest side */
    if (sp && sp.seat && me.sit >= 1 && act) { if (!from) from = [me.x, me.z]; const q = def.seat(sp, t); me.x = q[0]; me.z = q[1]; } else if (from && !act) { if (sp && me.sit > 0) { if (id === 'poolswim' && me.x > -150) me.z = PZ1+26; else { me.x = from[0]; me.z = from[1]; } } from = null; }
    const e = EYE[id]; if (e && me.sit > 0) { const near = f ? 1 : clamp((900-view.D)/420, 0, 1); if (dt && !K.still) view.ty += e[0]*near*me.sit*(exp(dt*(f ? 4.5 : 2.2))-1); }
    const w = f && e && me.sit > .3; if (w && (!foc || view.P === .15)) { view.P = e[1]; if (id === 'poolswim') view.D = 400; if (e[2] !== undefined) view.Y = view.yaw+wrap(e[2]-view.yaw); } foc = w; },
  far(B, t) { K.PL.roof.far({tower:B.tower}, t); },
  paint(B, t, s, on) { const cam = K.cam, w = wind(), y = bob(t), sp = me.seatAt; draw(B.stat); if (cam.eye[2] > -Z-4) { draw(B.wall); draw(B.awn); } draw(B.board, chain(T(300,38.8,BZ), RZ(doing('p_dive') ? -.006*sin(t/700)*w : 0), T(-46,0,0)));
    for (const i of [0,1]) draw(B.bulb[i], null, {e:on === i ? 1 : .45}); draw(B.caust, T(sin(t/1500)*5*w,0,cos(t/1900)*4*w), {e:.9+.1*sin(t/800)});
    const p = ringAt(t); draw(B.ring, chain(T(p[0],WY+y,p[1]), RY(sin(t/6000)*.4), RZ(sin(t/1300)*.02*w))); draw(B.hoop, chain(T(HOOP[0],WY+y*.8,HOOP[1]), RY(-.55), RZ(sin(t/1100)*.02*w))); draw(B.duck, chain(T(TUB[0]+26+sin(t/1700)*5*w,TW-1+sin(t/420)*1.2*w,TUB[1]+30), RY(t/2600*w), S(.8)));
    const b = hoopBall(t); draw(B.ball, chain(T(b[0],b[1],b[2]), RX(t/500*(doing('p_hoop') ? 1 : .15)*w))); draw(B.bag, chain(T(BAG[0]-3,200,BAG[1]), RZ(bagSwing(t))));
    const bl = doing('p_blend') && w, bx = BLEND[0]+(bl ? sin(t/21)*.5 : 0); draw(B.mix, T(bx,92,BLEND[1]-2)); if (bl) draw(B.swirl, chain(T(bx,92,BLEND[1]-2), RY(-t/60)));
    for (let i = 0; i < 4; i++) { const q = t/(150-i*16)*w+i*2; draw(B.flame[i], chain(T(FIRE[0],14+i*1.5,FIRE[1]), RY(t/(1400-i*220)*w*(i%2 ? -1 : 1)), S(1+.07*sin(q),1+.20*sin(q*.83)+.10*sin(q*1.7),1+.07*cos(q)))); }
    for (let i = 0; i < 2; i++) draw(B.froth, chain(T(TUB[0],TW+sin(t/160+i*2)*1.3*w,TUB[1]), RY(i*2+t/(3000+i*900)*w*(i ? -1 : 1))));
    if (doing('p_shower')) for (let i = 0; i < 9; i++) { const f = beat(t+i*620/9, 620); draw(B.drops, chain(T(SH[0]+2,186-184*f,SH[1]), RY(i*1.3), S(1+f*.35,1,1+f*.35))); }
    if (doing('p_pong')) { const q = pongBall(t); draw(B.pong, T(q[0],q[1],q[2])); if (MM.hands) draw(B.bat, MM.hands[1]); } else { draw(B.bat, chain(T(TT[0]-58,73,TT[1]+24), RY(1), RX(-PI/2), T(0,0,-3))); draw(B.pong, T(TT[0]-50,74.4,TT[1]-22)); }
    if (doing('p_towel') && MM.hands) { const l = xf(MM.hands[-1],[0,5,2]), r = xf(MM.hands[1],[0,5,2]), k = L3(l, r, .5); draw(B.towel, chain(T(k[0],k[1],k[2]), RY(me.h), RZ((r[1]-l[1])*.02))); }
    /* splashes: a burst as each hand goes in, and a steady kick at her feet */
    if (sp && sp.id === 'poolswim' && sw.now && me.sit > .9 && w) { const n = sw.now, M = swimM(); if (n.crawl+n.back > .5) { for (const d of [-1,1]) { const T0 = n.back > .5 ? BT : CT, u = beat(sw.t/T0+(d > 0 ? 0 : .5)-(n.back > .5 ? .42 : -.02), 1); if (u < .34) { const q = xf(M, [d*14,166,0]), k = u/.34; draw(B.spray, chain(T(q[0],WY-1,q[2]), RY(d*2), S(.5+k*.8, 1.5*sin(PI*k)+.05, .5+k*.8))); } } const q = xf(M, [0,8,0]); for (let i = 0; i < 2; i++) { const k = beat(sw.t+i*105, 210); draw(B.spray, chain(T(q[0],WY-1,q[2]+(i ? 7 : -7)), RY(floor(sw.t/210+i)*1.7), S(.7+k*.4, (.5+.5*(floor(sw.t/210)%2))*sin(PI*k)+.1, .7+k*.4))); } } } },
  glow(B, t, on, halo) { const w = wind(), cam = K.cam; if (cam.eye[1] < WY) return; const sp = me.seatAt, id = sp && me.sit > .6 ? sp.id : '';
    for (const x of [-190,-60,70,190]) halo('cyan', x, -58, PZ0+4, 80, .55); halo('cyan', PX1-4, -58, -80, 80, .5); halo('cyan', PX0+4, -50, -120, 60, .4);
    veil(B.water, null, .50); veil(B.dash[0], T(sin(t/1700)*12*w,0,sin(t/2300)*7*w), .34+.08*sin(t/600)); veil(B.dash[1], T(-sin(t/2100)*14*w,.2,cos(t/1900)*7*w), .22+.08*cos(t/700)); veil(B.tubw, T(TUB[0],TW,TUB[1]), .60);
    const rip = (x, y, z, r0, r1, n, ms, a) => { for (let i = 0; i < n; i++) { const u = w ? beat(t+i*ms/n, ms) : (i+.5)/n, r = mix(r0, r1, u); veil(B.ripple, chain(T(x,y+.9,z), S(r,1,r)), a*(1-u)*min(1, u*6)); } };
    const p = ringAt(t); rip(p[0], WY, p[1], 45, 56, 1, 2600, .5); rip(HOOP[0], WY, HOOP[1], 28, 38, 1, 2900, .45);
    if (id === 'poolswim' && sw.now) { const n = sw.now; if (n.up > .3) rip(me.vx, WY, me.vz, 16, 42, 3, 1900, .65*n.up); if (n.go > .05) { const l = min(1, abs(n.x-(n.dir > 0 ? XL : XR))/120); veil(B.wake, chain(T(me.vx+n.dir*44,WY+1,me.vz), RY(n.dir < 0 ? PI : 0), S(.3+.9*l,1,.55+.3*l)), .55*n.go); veil(B.ripple, chain(T(me.vx+n.dir*66,WY+1,me.vz), S(20+2*sin(t/160),1,20+2*sin(t/160))), .45*n.go); } } if (id === 'pooltub') rip(me.vx, TW, me.vz, 19, 30, 2, 1700, .6);
    if (doing('p_hoop')) { const u = beat(me.actT, SHOT); if (u > .62 && u < .84) { const k = (u-.62)/.22; veil(B.ripple, chain(T(HOOP[0]-1,WY+1,HOOP[1]+3), S(6+30*k,1,6+30*k)), .8*(1-k)); } }
    if (doing('p_shower')) { const u = beat(t, 700); veil(B.ripple, chain(T(SH[0]+2,4.4,SH[1]), S(8+16*u,1,8+16*u)), .7*(1-u)); }
    halo('cyan', TUB[0], 6, TUB[1], 84, .30); if (w) for (let i = 0; i < 6; i++) { const f = beat(t+i*720, 4320), a = i*2.4; halo('lilac', TUB[0]+sin(a)*36+f*8, TW+8+f*84, TUB[1]+cos(a)*30, 15+f*26, .30*sin(PI*f)); }
    const k = .9+.12*sin(t/130*w)+.06*sin(t/71*w); halo('lit2', FIRE[0], 34, FIRE[1], 92*k, .55); halo('red', FIRE[0], 26, FIRE[1], 60, .3); if (w) for (let i = 0; i < 5; i++) { const f = beat(t+i*516, 2580); halo('lit', FIRE[0]+sin(i*2.2+f*3)*12, 40+f*78, FIRE[1]+cos(i*1.7)*10, 3.4*(1-f)+1, 1.3*(1-f)); }
    LINES.forEach((_, s) => { for (let i = 0; i < BN; i++) if ((i+s)%2 === on) { const q = hang(s, (i+.5)/BN); halo(['lit','pink','cyan','green','red'][(i+s)%5], q[0], q[1]-7, q[2], 19, .5); } });
    if (cam.eye[2] > -Z) { halo('lit', -190, 134, -Z+8, 50, .4); halo('lit', BLEND[0]-18, 170, -250, 80, .28); } },
  lamp:[[20,58,196],[-370,130,-190]], shadows:[[TUB[0],TUB[1],116,116],[-370,-46,62,30],[-370,40,62,30],[BLEND[0]-18,-206,84,34],[320,BZ,50,28],[FIRE[0],FIRE[1],50,50],[20,118,60,30],[-94,202,30,48],[134,202,30,48],[TT[0]-34,TT[1],56,56],[GYM[0],GYM[1],70,26],[BAG[0]+30,BAG[1],44,40],[474,176,30,60],[452,272,38,58],[-98,-306,54,26]]
};
K.add('pool', def);
})(typeof window !== 'undefined' ? window : this);
