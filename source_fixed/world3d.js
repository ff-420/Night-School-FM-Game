/* world3d.js - the studio in real 3D, late-handheld style, cel shaded. Raw WebGL1, no libraries.
   Load after art.js: replaces the globals drawScene, BOARD, FACE; keeps the 2D ones when WebGL is missing. */
(function (G) {
'use strict';
const D2 = {scene:G.drawScene, board:G.BOARD, face:G.FACE, fit:G.OUTFIT_THUMB}, PAL = G.PAL;
if (!PAL || !D2.scene) return;
const {sin, cos, abs, min, max, PI, round, floor, hypot, exp} = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
let SUB = {};
const hx = s => { if (Array.isArray(s)) return s; s = SUB[s] || s; if (Array.isArray(s)) return s; const h = parseInt((PAL[s] || s).slice(1), 16); return [(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ---------- matrices (column-major) and vectors ---------- */
const ID = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; }
const T = (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1], S = (x, y, z) => [x,0,0,0, 0,y === undefined ? x : y,0,0, 0,0,z === undefined ? x : z,0, 0,0,0,1];
const RX = a => { const c = cos(a), s = sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; }, RY = a => { const c = cos(a), s = sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; }, RZ = a => { const c = cos(a), s = sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; };
const chain = (...m) => m.reduce(mul), xf = (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], add = (a, b, k) => [a[0]+b[0]*k, a[1]+b[1]*k, a[2]+b[2]*k], cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }, lerp3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/* y axis from a to b, z axis as near as possible to ref */
function bone(a, b, ref, w) { const d = sub(b, a), y = norm(d), x = norm(cross(y, ref)), z = cross(x, y); w = w || 1; return [x[0]*w,x[1]*w,x[2]*w,0, d[0],d[1],d[2],0, z[0]*w,z[1]*w,z[2]*w,0, a[0],a[1],a[2],1]; }

/* ---------- mesh builder: 13 floats a vertex: pos nor col mode uv id ---------- */
// mode 0 lit, 1 glowing, 2 tower with windows, 3 textured lit, 4 textured glowing, 5 lit with no rim, 6 skin (picked by itself when the colour is skin).
// The fraction of the mode carries contact shade: set m.oc (0 to 1) before adding vertices
const SKIN = hx('skin');
function Mesh() { this.d = []; this.m = ID(); this.st = []; this.id = 20; this.mode = 0; this.auto = 20; }
Mesh.prototype = {
  push(m) { this.st.push(this.m); this.m = mul(this.m, m); return this; }, pop() { this.m = this.st.pop(); return this; },
  next() { this.id = this.auto = this.auto >= 170 ? 20 : this.auto + 1; return this; },
  v(p, n, c, uv) { const m = this.m, q = xf(m, p), i0 = n[0]/(m[0]*m[0]+m[1]*m[1]+m[2]*m[2]), i1 = n[1]/(m[4]*m[4]+m[5]*m[5]+m[6]*m[6]), i2 = n[2]/(m[8]*m[8]+m[9]*m[9]+m[10]*m[10]), a = norm([m[0]*i0+m[4]*i1+m[8]*i2, m[1]*i0+m[5]*i1+m[9]*i2, m[2]*i0+m[6]*i1+m[10]*i2]); this.d.push(q[0],q[1],q[2],a[0],a[1],a[2],c[0],c[1],c[2],(this.mode || (c[0] === SKIN[0] && c[1] === SKIN[1] && c[2] === SKIN[2] ? 6 : 0))+(this.oc ? min(1, this.oc)*.45 : 0),uv ? uv[0] : 0,uv ? uv[1] : 0,this.id); },
  quad(a, b, c, d, col, uv, n) { n = n || norm(cross(sub(b, a), sub(d, a))); const C = hx(col), u = uv || [[0,0],[1,0],[1,1],[0,1]]; this.v(a,n,C,u[0]); this.v(b,n,C,u[1]); this.v(c,n,C,u[2]); this.v(a,n,C,u[0]); this.v(c,n,C,u[2]); this.v(d,n,C,u[3]); return this; },
  box(x, y, z, w, h, d, c, bev) { const X = w/2, Z = d/2, o = typeof c === 'object' && !Array.isArray(c) ? c : {f:c}, f = o.f, t = o.t || f, s = o.s || f, b = bev || 0, y1 = y + h, yb = y1 - b;
    const A = [x-X,z+Z], B = [x+X,z+Z], C = [x+X,z-Z], E = [x-X,z-Z], P = (q, Y) => [q[0], Y, q[1]], q = (p, r, a, e, k) => this.quad(P(p,a), P(r,a), P(r,e), P(p,e), k);
    q(A,B,y,yb,f); q(B,C,y,yb,s); q(C,E,y,yb,f); q(E,A,y,yb,s); const a = [x-X+b,z+Z-b], B2 = [x+X-b,z+Z-b], C2 = [x+X-b,z-Z+b], E2 = [x-X+b,z-Z+b];
    if (b) { this.quad(P(A,yb),P(B,yb),P(B2,y1),P(a,y1),t); this.quad(P(B,yb),P(C,yb),P(C2,y1),P(B2,y1),t); this.quad(P(C,yb),P(E,yb),P(E2,y1),P(C2,y1),t); this.quad(P(E,yb),P(A,yb),P(a,y1),P(E2,y1),t); }
    this.quad(P(a,y1),P(B2,y1),P(C2,y1),P(E2,y1),t); this.quad(P(E,y),P(C,y),P(B,y),P(A,y),s); return this; },
  /* profile [[r,y,zshift],...] swept round y; zk squashes depth */
  lathe(pr, n, c, zk, flat) { zk = zk || 1; const C = Array.isArray(c) && typeof c[0] === 'string' ? null : hx(c), N = pr.length;
    for (let j = 0; j < N - 1; j++) { const [r0, y0] = pr[j], [r1, y1] = pr[j+1], e0 = pr[j][2] || 0, e1 = pr[j+1][2] || 0, nk = k => { const u = pr[max(0, k-1)], v = pr[min(N-1, k+1)]; return [v[1]-u[1], -(v[0]-u[0])*(this.ny === undefined ? 1 : this.ny)]; }; const na = flat ? [y1-y0, r0-r1] : nk(j), nb = flat ? na : nk(j+1), cc = C || hx(c[min(j, c.length-1)]);
      for (let i = 0; i < n; i++) { const a = i/n*2*PI, b = (i+1)/n*2*PI, V = (r, y, g, q, e) => [[sin(g)*r, y, cos(g)*r*zk+e], norm([sin(g)*q[0], q[1], cos(g)*q[0]/zk])]; const p = V(r0,y0,a,na,e0), q = V(r0,y0,b,na,e0), s = V(r1,y1,b,nb,e1), t = V(r1,y1,a,nb,e1);
        if (r0 > .001) { this.v(p[0],p[1],cc); this.v(q[0],q[1],cc); this.v(s[0],s[1],cc); } if (r1 > .001) { this.v(p[0],p[1],cc); this.v(s[0],s[1],cc); this.v(t[0],t[1],cc); } } } return this; },
  cyl(x, y, z, r0, r1, h, n, c) { this.push(T(x,y,z)); this.lathe([[0,0],[r0,0],[r1,h],[0,h]], n, c, 1, true); return this.pop(); },
  ball(x, y, z, rx, ry, rz, n, m, c, fn) { const C = hx(c), V = (i, j) => { const a = i/n*2*PI, b = j/m*PI, s = sin(b), q = [sin(a)*s, -cos(b), cos(a)*s], p = [q[0]*rx, q[1]*ry, q[2]*rz], N = norm([q[0]/rx, q[1]/ry, q[2]/rz]); if (fn) fn(p); return [[p[0]+x, p[1]+y, p[2]+z], N, p]; };
    const F = this.uvf, e = o => this.v(o[0], o[1], C, F && F(o[2])); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = V(i,j), q = V(i+1,j), s = V(i+1,j+1), t = V(i,j+1); if (j) { e(p); e(q); e(s); } if (j < m-1) { e(p); e(s); e(t); } } return this; },
  ico(x, y, z, r, c) { const C = hx(c); for (const f of ICO) for (const p of f) this.v([x+p[0]*r, y+p[1]*r, z+p[2]*r], p, C); return this; },
  tube(pts, r, n, c, r1) { for (let i = 0; i < pts.length-1; i++) { const a = pts[i], b = pts[i+1], d = norm(sub(b,a)); this.push(bone(a, b, abs(d[2]) > .8 ? [1,0,0] : [0,0,1])); const k = i/(pts.length-1), k2 = (i+1)/(pts.length-1), e = r1 === undefined ? r : r1; this.lathe([[0,0],[mix(r,e,k),0],[mix(r,e,k2),1],[0,1]], n, c, 1, true); this.pop(); } return this; },
  rope(pts, r0, r1, n, c, sub_) { const P = [], sb = sub_ || 2; for (let i = 0; i < pts.length-1; i++) { const a = pts[max(0,i-1)], b = pts[i], q = pts[i+1], d = pts[min(pts.length-1,i+2)]; for (let k = 0; k < sb; k++) { const t = k/sb; P.push([0,1,2].map(j => .5*(2*b[j]+(q[j]-a[j])*t+(2*a[j]-5*b[j]+4*q[j]-d[j])*t*t+(3*b[j]-a[j]-3*q[j]+d[j])*t*t*t))); } } P.push(pts[pts.length-1]); const N = P.length, C = hx(c), R = []; let ref = [.3,.2,1];
    for (let i = 0; i < N; i++) { const y = norm(sub(P[min(N-1,i+1)], P[max(0,i-1)])), x = norm(cross(y, ref)), z = cross(x, y); ref = z; const u = i/(N-1), w = (typeof r0 === 'function' ? r0(u) : mix(r0, r1, u))*Math.sqrt(max(0, 1-Math.pow(abs(u*2-1), 6))*.96+.04), q = []; for (let k = 0; k <= n; k++) { const a = k/n*2*PI, d = [0,1,2].map(j => x[j]*cos(a)+z[j]*sin(a)); q.push([add(P[i], d, w), d]); } R.push(q); }
    for (let i = 0; i < N-1; i++) for (let k = 0; k < n; k++) for (const o of [R[i][k],R[i][k+1],R[i+1][k+1],R[i][k],R[i+1][k+1],R[i+1][k]]) this.v(o[0], o[1], C); return this; },
  stripe(pr, a, w, c, zk) { zk = zk || 1; const C = hx(c); for (let j = 0; j < pr.length-1; j++) { const V = (q, s) => { const g = a+s*w/q[0], e = q[0]+.45; return [[sin(g)*e, q[1], cos(g)*e*zk], [sin(g),0,cos(g)]]; }; const A = V(pr[j],-1), B = V(pr[j],1), D = V(pr[j+1],1), E = V(pr[j+1],-1); for (const o of [A,B,D,A,D,E]) this.v(o[0], o[1], C); } return this; },
  ring(R, r, n, m, c, a0, a1, ry) { a0 = a0 || 0; a1 = a1 === undefined ? 2*PI : a1; const C = hx(c), V = (i, j) => { const a = mix(a0,a1,i/n), b = j/m*2*PI, k = cos(b), e = [cos(a), sin(a)]; return [[e[0]*(R+r*k), e[1]*((ry||R)+r*k), r*sin(b)], [e[0]*k, e[1]*k, sin(b)]]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = V(i,j), q = V(i+1,j), s = V(i+1,j+1), t = V(i,j+1); for (const o of [p,q,s,p,s,t]) this.v(o[0],o[1],C); } return this; },
  /* a smooth sheet of nr rows by nc columns, joined round. P(i, j) gives a point; normals come from its neighbours. o: c colour or f(i, j), id or f, oc f(p, i, j), ny flattens the up part of the normal, uv f(p), pin closes both ends to a point */
  net(nr, nc, P, o) { const G0 = [], N0 = [], O0 = [], fc = typeof o.c === 'function', cc = fc ? null : hx(o.c), ny = o.ny === undefined ? 1 : o.ny, at = (j, i) => G0[j][(i+nc)%nc];
    for (let j = 0; j <= nr; j++) { const r = []; for (let i = 0; i < nc; i++) r.push(P(i, j)); G0.push(r); }
    for (let j = 0; j <= nr; j++) { N0.push([]); O0.push([]); for (let i = 0; i < nc; i++) { let u = sub(at(j,i+1), at(j,i-1)); const v = sub(at(min(nr,j+1),i), at(max(0,j-1),i)); if (hypot(u[0],u[1],u[2]) < 1e-6) { const k = j < nr/2 ? 1 : nr-1; u = sub(at(k,i+1), at(k,i-1)); } let a = norm(cross(u, v)); if (o.pin && (j === 0 || j === nr)) a = [0,j ? 1 : -1,0]; a[1] *= ny; N0[j].push(norm(a)); O0[j].push(o.oc ? o.oc(G0[j][i], i, j) : 0); } }
    const id0 = this.id, fi = typeof o.id === 'function', e = (b, a, C) => { this.oc = O0[b][a]; this.v(G0[b][a], N0[b][a], C, o.uv ? o.uv(G0[b][a]) : null); };
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const C = fc ? hx(o.c(i, j)) : cc, k = (i+1)%nc; if (fi) this.id = o.id(i, j); if (o.on) o.on(this, i, j); if (!(o.pin && j === 0)) { e(j,i,C); e(j,k,C); e(j+1,k,C); } if (!(o.pin && j === nr-1)) { e(j,i,C); e(j+1,k,C); e(j+1,i,C); } } this.id = id0; this.oc = 0; return this; },
  disc(y, r0, r1, n, c) { for (let i = 0; i < n; i++) { const a = i/n*2*PI, b = (i+1)/n*2*PI, P = (r, g) => [sin(g)*r, y, cos(g)*r]; this.quad(P(r0,a), P(r1,a), P(r1,b), P(r0,b), c, null, [0,1,0]); } return this; }
};
const ICO = (() => { const t = (1+Math.sqrt(5))/2, v = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm), f = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]], o = [];
  const md = (a, b) => norm([(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2]); for (const q of f) { const [a, b, c] = q.map(i => v[i]), x = md(a,b), y = md(b,c), z = md(c,a); o.push([a,x,z],[x,b,y],[z,y,c],[x,y,z]); } return o; })();

/* ---------- GL ---------- */
const BY = `float by(vec2 q){q=floor(mod(q,4.));vec2 a=mod(q,2.),b=floor(q/2.);float x=mod(a.x+a.y,2.),y=mod(b.x+b.y,2.);return(x*8.+a.y*4.+y*2.+b.y+.5)/16.;}
float hs(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}`;
const VS = `attribute vec3 p,n,c;attribute float k,i;attribute vec2 u;uniform mat4 M,VP;uniform vec3 eye,L,cr,l0,l1,c0,c1;uniform float rim,fog0,lr;
/* bent limbs: one mesh runs from y 0 to 2 along two bones, M then B, and turns smoothly at 1. bn = on, blend before, blend after, twist towards the far end; eb = how far the point of the joint stands out; lg = how far a loose hem trails */
uniform mat4 B;uniform vec4 bn;uniform vec3 eb,lg;
varying vec3 vc,vg,vn;varying vec2 vu;varying float vk,vi,vf,vr,vs;
void main(){vec4 w;vec3 N;
if(bn.x>.5){float t=p.y,s=smoothstep(1.-bn.y,1.+bn.z,t),a=bn.w*smoothstep(1.2,1.95,t),ca=cos(a),sa=sin(a),q=length(M[0].xyz);vec2 h=vec2(ca*p.x+sa*p.z,ca*p.z-sa*p.x),m=vec2(ca*n.x+sa*n.z,ca*n.z-sa*n.x);
vec3 X=normalize(mix(M[0].xyz,B[0].xyz,s)),Z=normalize(mix(M[2].xyz,B[2].xyz,s)),Y=mix(M[1].xyz,B[1].xyz,s),C=mix(M[3].xyz+M[1].xyz*t,B[3].xyz+B[1].xyz*(t-1.),s),o=X*h.x+Z*h.y;float e=(t-1.)/.13,l=length(eb);
w=vec4(C+o*q+lg*smoothstep(1.35,2.05,t),1.);if(l>.001)w.xyz+=eb*exp(-e*e)*max(0.,dot(normalize(o+vec3(1e-5)),eb/l));N=normalize(X*m.x+Z*m.y+normalize(Y)*n.y*q/max(length(Y),1.));}
else{w=M*vec4(p,1.);N=normalize(M[0].xyz*n.x/dot(M[0].xyz,M[0].xyz)+M[1].xyz*n.y/dot(M[1].xyz,M[1].xyz)+M[2].xyz*n.z/dot(M[2].xyz,M[2].xyz));}
vec3 E=normalize(eye-w.xyz);vc=c;vu=u;vk=k;vi=i;vn=N;
float f=1.-max(0.,dot(N,E)),s=dot(N,cr);vr=rim*f*f*abs(s)*1.7;vs=s;
vec3 a=l0-w.xyz,b=l1-w.xyz;float da=length(a),db=length(b);vg=c0*max(0.,.25+.75*dot(N,a/da))*max(0.,1.-da/(150.+lr))+c1*max(0.,.25+.75*dot(N,b/db))*max(0.,1.-db/(170.+lr));
vf=clamp((distance(eye,w.xyz)-fog0)/900.,0.,.6);gl_Position=VP*w;}`;
const FS = `precision highp float;varying vec3 vc,vg,vn;varying vec2 vu;varying float vk,vi,vf,vr,vs;uniform sampler2D tx;uniform vec3 fc,L;uniform float E,dk,ido,nt;uniform vec3 am;${BY}
void main(){float d=by(gl_FragCoord.xy);vec3 b=vc,o;float k=floor(vk+.5);
if(k>2.5&&k<4.5){vec4 t=texture2D(tx,vu);if(t.a<.5)discard;b=t.rgb;}
if(k==1.||k==4.)o=b*E;
else if(k==2.){vec2 g=floor(vu),f=fract(vu);float h=hs(g+floor(vc.r*91.));o=b;if(vu.x>-50.&&f.x>.28&&f.x<.72&&f.y>.3&&f.y<.74&&h<mix(.2,.34,nt))o=h<.05?vec3(.56,.89,.88):h<.17?vec3(1.,.81,.37):vec3(1.,.56,.35);}
else{float l=dot(normalize(vn),L)*.5+.5+(d-.5)*dk-clamp(vk-k,0.,.45)*.62;vec3 sh=b*vec3(.62,.47,.74)+vec3(.05,.015,.11),hi=mix(b,vec3(1.,.95,.80),.08+.22*dot(b,vec3(.3,.6,.1)))*1.06;if(k>5.5||(vi>209.5&&vi<210.5)){sh=mix(sh,b,.26);o=mix(sh,b,smoothstep(.40,.58,l));o=mix(o,hi,smoothstep(.70,.98,l)*.75);float g=(l-.47)/.085;o=mix(o,b*vec3(1.03,.74,.66),.42*exp(-g*g));}else if((vi>230.5&&vi<231.5)||(k==3.&&vi>200.5&&vi<201.5)||(k==0.&&vi>208.5&&vi<209.5))o=mix(mix(b*vec3(.76,.74,.80),b,smoothstep(.36,.52,l)),hi,smoothstep(.845,.875,l));else if(vi>199.5)o=mix(mix(sh,b,smoothstep(.448,.472,l)),hi,smoothstep(.845,.875,l));else o=l<.46?sh:l<.86?b:hi;o*=mix(vec3(1.),vec3(.88,.84,1.),nt)*(1.+am);
vec3 g=vg;o+=g*(.35+b*.65);if(vr>.42&&k!=5.&&!(vs>0.&&vi>179.5&&vi<199.5)&&!(vs>0.&&k==3.&&vi>209.5&&vi<210.5))o=mix(o,vs<0.?vec3(1.,.56,.30):vec3(.40,.90,.80),vs<0.?.75:.45);
o=mix(o,fc,vf);}
gl_FragColor=vec4(o,(vi+ido)/255.);}`;
const QV = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;
const SKY = `precision highp float;varying vec2 v;uniform vec2 R,off,moon;uniform float hz,pw,nt,tm;uniform vec3 b[7];${BY}
void main(){vec2 q=vec2(v.x*R.x,(1.-v.y)*R.y)+off,qi=floor(q);float f=clamp((q.y)/hz,0.,1.),w=pow(f,pw)*5.99,k=floor(w);vec3 o=b[6],o2=b[6];for(int i=0;i<7;i++){if(float(i)==k)o=b[i];if(float(i)==k+1.)o2=b[i];}o=mix(o,o2,smoothstep(.1,.9,w-k));
vec2 c=floor(q/7.),s=floor(vec2(hs(c),hs(c+9.))*7.);float h=hs(c+31.);if(h<mix(.42,.7,nt)&&f<.62&&mod(qi,7.)==s&&f<h*1.7)o=h<.1&&sin(tm*2.+h*80.)>0.?b[2]:h<.2?vec3(.97,.90,.74):vec3(.73,.66,.92);
vec2 m=q-moon;if(dot(m,m)<74.){vec2 e=m-vec2(4.,-3.);if(dot(e,e)>58.)o=vec3(.99,.92,.75);}
gl_FragColor=vec4(o,0.);}`;
const PF = `precision highp float;varying vec2 v;uniform sampler2D a,z;uniform vec2 R;uniform vec3 ink,hk;uniform float thick,wd;uniform vec2 nf;
vec4 A(vec2 o){return texture2D(a,v+o/R);}float Z(vec2 o){return texture2D(z,v+o/R).r;}${BY}
/* parts that grow out of one another: skin, a top and its sleeves, trousers. Between those a line is drawn only where one really stands in front of the other */
float fam(float i){return (i>199.5&&i<210.5)||(i>239.5&&i<245.5)?1.:i==231.||i==236.?2.:i==251.||i==226.||i==250.?3.:0.;}
float far(float z){return nf.x/(1.-z*nf.y);}
void main(){vec4 c=A(vec2(0.));float i=floor(c.a*255.+.5),d=Z(vec2(0.)),e=0.;
for(int n=0;n<8;n++){vec2 o=n==0?vec2(1.,0.):n==1?vec2(-1.,0.):n==2?vec2(0.,1.):n==3?vec2(0.,-1.):n==4?vec2(.7):n==5?vec2(-.7):n==6?vec2(.7,-.7):vec2(-.7,.7);
for(int w=1;w<=3;w++){if(float(w)>thick)break;vec2 p=o*float(w)*wd;float j=floor(A(p).a*255.+.5);if(j==i||j<19.5||Z(p)>=d)continue;float fj=fam(j);if(fj>.5&&fj==fam(i)){float g=far(d)-far(Z(p));if(g<(fj>2.5?3.4:fj>1.5?1.6:i>240.5&&i<245.5&&j>240.5&&j<245.5?.22:1.15))continue;}bool mj=j>179.5,mi=i>179.5;if(w==3&&!(mj&&!mi))continue;float q=(mj&&mi&&j<199.5&&i<199.5)?(w<2?1.:0.):2.;e=max(e,q);}}
vec3 r=e>1.5?ink:e>.5?hk:c.rgb;gl_FragColor=vec4(r,1.);}`;
const FXF = `precision highp float;varying vec3 vc,vg,vn;varying vec2 vu;varying float vk,vi,vf,vr,vs;uniform float E,sh;${BY}
void main(){float r=length(vu*2.-1.),f=max(0.,1.-r);if(sh>.5){gl_FragColor=vec4(.08,.05,.17,.62*smoothstep(0.,.45,f));}else{float q=f*f*E;gl_FragColor=vec4(vc*q,1.);}}`;
let gl = null, glc = null, dead = false, P0, P1, P2, P3, quadB, fbo, colT, depT, rw = 0, rh = 0, tris = 0;
function prog(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  ['p','n','c','k','u','i'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {p}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); } return u; }
function init() {
  glc = document.createElement('canvas'); gl = glc.getContext('webgl', {antialias:false, alpha:false, depth:false});
  if (!gl || !gl.getExtension('WEBGL_depth_texture')) throw Error('no webgl');
  glc.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; });
  P0 = prog(VS, FS); P1 = prog(QV, SKY); P2 = prog(QV, PF); P3 = prog(VS, FXF);
  quadB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); fbo = gl.createFramebuffer();
}
function tex(src) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [['MIN_FILTER','NEAREST'],['MAG_FILTER','NEAREST'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_'+k], gl[v]); if (src) up(t, src); return t; }
function up(t, src) { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
function size(w, h) { if (w === rw && h === rh) return; rw = w; rh = h; glc.width = w; glc.height = h; if (colT) { gl.deleteTexture(colT); gl.deleteTexture(depT); }
  colT = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); depT = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colT, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depT, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('fbo'); }
function bake(m, old) { const b = old || {b:gl.createBuffer()}; gl.bindBuffer(gl.ARRAY_BUFFER, b.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.d), old ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); b.n = m.d.length / 13; return b; }
const mk = (f, id) => { const m = new Mesh(); if (id) m.id = id; f(m); return bake(m); };
function bindM(b) { gl.bindBuffer(gl.ARRAY_BUFFER, b.b); [[3,0],[3,3],[3,6],[1,9],[2,10],[1,12]].forEach((a, i) => gl.vertexAttribPointer(i, a[0], gl.FLOAT, false, 52, a[1]*4)); }
let IDM = new Float32Array(ID()), curT = null, T0 = null, bent = false; const O3 = [0,0,0];
function draw(b, m, o) { o = o || {}; if (!b || !b.n) return; bindM(b); gl.uniformMatrix4fv(P0.M, false, m ? new Float32Array(m) : IDM); gl.uniform1f(P0.E, o.e === undefined ? 1 : o.e); gl.uniform1f(P0.rim, o.rim === undefined ? 0 : o.rim); gl.uniform1f(P0.dk, o.dk === undefined ? 0 : o.dk); gl.uniform1f(P0.ido, o.id || 0);
  if (o.m2) { const q = o.bn; gl.uniformMatrix4fv(P0.B, false, new Float32Array(o.m2)); gl.uniform4f(P0.bn, 1, q[0], q[1], q[2] || 0); const e = o.eb || O3, l = o.lg || O3; gl.uniform3f(P0.eb, e[0], e[1], e[2]); gl.uniform3f(P0.lg, l[0], l[1], l[2]); bent = true; } else if (bent) { gl.uniform4f(P0.bn, 0, 0, 0, 0); bent = false; }
  const t = o.t || b.t || T0; if (t !== curT) { gl.bindTexture(gl.TEXTURE_2D, t); curT = t; } gl.drawArrays(gl.TRIANGLES, 0, b.n); tris += b.n / 3; }

/* ---------- pixel textures: a tiny hard-edged painter in face units (y down, 0,0 = middle of the head) ---------- */
const FU = 46;
function Face(k) { k *= 2; this.k = k; this.n = round(FU*k/2)*2; this.o = document.createElement('canvas'); this.o.width = this.o.height = this.n/2; this.ox = this.o.getContext('2d'); this.ox.imageSmoothingEnabled = true; this.ox.imageSmoothingQuality = 'high'; this.c = document.createElement('canvas'); this.c.width = this.c.height = this.n; this.x = this.c.getContext('2d'); this.im = this.x.createImageData(this.n, this.n); this.u = new Uint32Array(this.im.data.buffer); this.cache = new Map(); }
const c32 = {}, C32 = n => c32[n] || (c32[n] = (() => { const c = hx(n); return (255 << 24 | round(c[2]*255) << 16 | round(c[1]*255) << 8 | round(c[0]*255)) >>> 0; })());
Face.prototype = {
  each(x0, y0, x1, y1, col, on, f) { const n = this.n, k = this.k, h = n/2, c = C32(col), m = on && on.map(C32); for (let j = max(0, floor(y0*k+h)); j <= min(n-1, y1*k+h); j++) for (let i = max(0, floor(x0*k+h)); i <= min(n-1, x1*k+h); i++) { if (m && !m.includes(this.u[j*n+i])) continue; if (f((i+.5-h)/k, (j+.5-h)/k)) this.u[j*n+i] = c; } },
  ell(x, y, a, b, c, on) { this.each(x-a-1, y-b-1, x+a+1, y+b+1, c, on, (u, v) => (u-x)*(u-x)/(a*a) + (v-y)*(v-y)/(b*b) <= 1); },
  poly(p, col, on) { const n = this.n, k = this.k, h = n/2, u = this.u, c = C32(col), m = on && on.map(C32), N = p.length; let y0 = 1e9, y1 = -1e9; for (const q of p) { y0 = min(y0, q[1]); y1 = max(y1, q[1]); }
    for (let j = max(0, floor(y0*k+h)); j <= min(n-1, y1*k+h); j++) { const v = (j+.5-h)/k, X = []; for (let a = 0, b = N-1; a < N; b = a++) if ((p[a][1] > v) !== (p[b][1] > v)) X.push((p[b][0]-p[a][0])*(v-p[a][1])/(p[b][1]-p[a][1])+p[a][0]); X.sort((a, b) => a-b);
      for (let q = 0; q+1 < X.length; q += 2) for (let i = max(0, Math.ceil(X[q]*k+h-.5)), e = min(n-1, Math.ceil(X[q+1]*k+h-.5)-1), r = j*n; i <= e; i++) if (!m || m.includes(u[r+i])) u[r+i] = c; } },
  line(p, w, c, on, w1) { const lo = .56/this.k, N = p.length-1; w1 = w1 || w; for (let i = 0; i < N; i++) { const a = p[i], b = p[i+1], dx = b[0]-a[0], dy = b[1]-a[1], L = dx*dx+dy*dy || 1, W = max(w, w1)/2+lo; this.each(min(a[0],b[0])-W, min(a[1],b[1])-W, max(a[0],b[0])+W, max(a[1],b[1])+W, c, on, (u, v) => { const s = clamp(((u-a[0])*dx+(v-a[1])*dy)/L, 0, 1); return hypot(u-a[0]-dx*s, v-a[1]-dy*s) <= max(lo, mix(w, w1, (i+s)/N)/2); }); } }
};
const SM = p => { const o = []; for (let i = 0; i < p.length-1; i++) { const a = p[max(0,i-1)], b = p[i], c = p[i+1], d = p[min(p.length-1,i+2)]; for (let k = 0; k < 4; k++) { const t = k/4, h = (q) => .5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t); o.push([h(0), h(1)]); } } o.push(p[p.length-1]); return o; };
/* ---------- her face. Every expression is a list of numbers (lid curves, brows, lips), so any one can melt into any other ---------- */
const eyeO = (t, l) => ({up:[[-1.02,.5],[-.6,-1.6+t],[0,-2.2+t*1.2],[.55,-2.05+t*1.1],[1.08,-.9+t*.5]], lo:[[-1.02,.5],[-.55,2.1+l],[.1,2.7+l],[.75,1.7+l*.7],[1.08,-.9+t*.5]], k:[1,1,1.35,1.9,0], lash:[.95,-1+t*.5,1.5,-2.5+t*.4]}),
  EYE = {shut:{up:[[-1,.1],[-.4,1.5],[.25,1.8],[.8,1.1],[1.1,0]], k:[0,1,1.5,1.5,0], lash:[.85,1,1.4,1.5]}, arc:{up:[[-1,1.4],[-.5,-1],[.1,-1.7],[.65,-.8],[1.05,1.2]], k:[0,0,1.7,1.7,0], lash:[.85,-.2,1.4,-1]},
    squeeze:{up:[[-.7,.4],[-.3,-.3],[.1,-1],[.5,-1.7],[.95,-2.4]], lo:[[-.7,.4],[-.3,1],[.1,1.5],[.5,2.1],[.95,2.7]], k:[0,0,1.7,1.7,1], lash:[.9,-2.3,.95,-2.4]}};
/* [left eye, right eye, brows (inner, outer) left then right, mouth, extras]. An eye is a lid height (bigger is sleepier) with an optional lower lid, or a named shape.
   mouth: five points along the upper lip, how far it opens, tongue, teeth. extras: blush, look x, look y, tear, sparkle, how far the corners drop when she talks */
const mo = (p, h, tg, gr) => ({p, h:h || 0, tg:tg || 0, gr:gr || 0}), wide = (w, h, c, tg) => mo([[-w,-1+(c||0)],[-w*.45,-.65],[.1,-.6],[w*.55,-.95],[w*1.05,-1.9+(c||0)]], h, tg);
const EXPR = {
  neutral:[1.2, .95, [-.2,.5,-1.9,-2.3], mo([[-4.4,.1],[-2,.2],[.6,.4],[3.2,-.6],[5,-2.1]])],
  happy:['arc', 'arc', [-1.2,-1.2,-1.6,-1.6], wide(5.4,4.6)],
  think:[1.75, .95, [1,.6,-2.2,-2.8], mo([[-3,.7],[-.6,0],[.6,0],[1.8,-.1],[3.8,-.9]]), {lx:1.2,ly:-1.4}],
  wince:['squeeze', 1.75, [1.6,-.8,1.4,-.4], mo([[-4.4,-.4],[-1.4,-1.3],[.2,-1.1],[1.6,-.8],[4.4,-1.6]], 1.7, 0, 1), {lx:-.8}],
  proud:['shut', 'shut', [-.6,.2,-1.8,-2], mo([[-4.6,-.6],[-2,.4],[1,.5],[3.6,-.8],[5.2,-2.3]])],
  surprised:[-.55, -.55, [-2.7,-2.4,-3,-2.8], mo([[-2.3,.3],[-1.4,-1.1],[0,-1.6],[1.4,-1.1],[2.3,.3]], 4), {l:.5}],
  excited:[-.1, -.1, [-2.3,-2,-2.6,-2.4], wide(5.6,5), {blush:.45, shine:1, l:.2}],
  giggle:['arc', 'arc', [-1.9,-1,-2.2,-1.4], wide(4.6,3.4), {blush:.8}],
  laugh:['squeeze', 'squeeze', [.4,-1.2,.2,-1.6], wide(6,6.4), {blush:.55}],
  soft:[1.45, 1.3, [-1.1,-.1,-1.5,-.7], mo([[-3.8,-.7],[-1.8,.3],[.4,.6],[2.4,.1],[4.2,-1.2]]), {blush:.5}],
  dreamy:[2.05, 1.95, [-1.3,-.5,-1.7,-1.1], mo([[-3.4,-.4],[-1.6,.3],[.4,.5],[2.4,0],[4,-1]]), {ly:-1.1, lx:.5, blush:.3}],
  smug:[1.85, 1.6, [1.1,.9,-2.7,-3.2], mo([[-3.6,.9],[-1.4,.9],[.8,.5],[3.4,-1],[5.4,-3]]), {lx:.4}],
  curious:[.55, .35, [-.4,-1.2,-2.4,-3], mo([[-2,.2],[-1,-.3],[.2,-.4],[1.4,-.4],[2.6,-.4]], 1), {lx:.6}],
  sad:[1.35, 1.35, [-2.5,1.5,-2.7,1.2], mo([[-4,1.7],[-2,.3],[.2,-.1],[2.2,.2],[4,1.5]]), {ly:1, l:.2, drop:1.5}],
  worried:[.75, .75, [-2.6,.7,-2.8,.4], mo([[-3.8,.8],[-1.9,-.2],[0,.7],[1.9,-.2],[3.8,.6]]), {drop:1}],
  teary:[1.1, 1.1, [-2.9,1.3,-3.1,1], mo([[-3.4,1.2],[-1.7,-.1],[.2,.4],[1.9,-.2],[3.6,.9]]), {tear:1, ly:-.4, l:.3, blush:.4, drop:1.2}],
  shy:[1.4, 1.25, [-1.7,.2,-2,-.3], mo([[-2.8,-.2],[-1.4,.4],[.1,0],[1.6,.4],[3.2,-.7]]), {lx:-1.7, ly:.9, blush:1}],
  annoyed:[1.95, 1.8, [2,.5,1.3,-.7], mo([[-3.6,.9],[-1.8,.2],[.2,0],[2.2,.1],[4,.7]]), {lx:.9, drop:1.2}],
  sleepy:[2.45, 2.3, [-.2,.5,-.5,.1], mo([[-2.4,.1],[-1.2,-.4],[.1,-.5],[1.4,-.4],[2.6,-.1]], 1.5), {ly:.4}],
  wink:['arc', .8, [-.4,-.4,-2.4,-2.7], wide(4.6,2.9), {blush:.35}],
  cheeky:[.9, 'squeeze', [-1.6,-2,.6,-.8], mo([[-4.2,-1],[-2,.1],[.4,.4],[2.8,-.2],[4.8,-2]], .4, 1), {blush:.3}],
  determined:[1.05, 1, [1.9,-1,1.5,-1.5], mo([[-3.8,0],[-1.8,.3],[.4,.3],[2.6,-.2],[4.4,-1.2]])]
};
/* which of the five body poses goes with each newer face */
const BODY = {surprised:'neutral', excited:'happy', giggle:'happy', laugh:'happy', soft:'proud', dreamy:'proud', smug:'proud', curious:'think', sad:'neutral', worried:'neutral', teary:'neutral', shy:'neutral', annoyed:'think', sleepy:'neutral', wink:'happy', cheeky:'happy', determined:'proud'};
const TALKS = [0, [4.4,3.9], [2.2,3.1], [4,2.2], [5.4,4.6]];
let HI = 0; /* high: redder eyes, lids half way down */
const V_ = {};
function faceVec(mood, mouth, blink, lx, ly, bl) {
  bl = round((bl || 0)*10)/10; const id = [mood, mouth, blink, lx, ly, HI, bl].join(); if (V_[id]) return V_[id]; const [L, Rr, br, M, x_] = EXPR[mood] || EXPR.neutral, x = x_ || {}, v = [];
  for (const q of [L, Rr]) { const closed = blink && typeof q === 'number', e = closed ? EYE.shut : typeof q === 'number' ? eyeO(q+HI*(q < 1.6 ? .62 : .2)+ly*(ly > 0 ? .28 : .5), x.l || 0) : EYE[q]; for (const p of e.up) v.push(p[0], p[1]); for (const p of e.lo || e.up) v.push(p[0], p[1]); v.push(...e.k, ...e.lash); }
  v.push(...br); const tk = mouth ? wide(...TALKS[mouth], x.drop || 0) : M; for (const p of tk.p) v.push(p[0], p[1]); v.push(tk.h, mouth ? 0 : tk.tg, mouth ? 0 : tk.gr);
  v.push(min(1.4, (x.blush || 0)+bl), lx+(x.lx || 0), ly+(x.ly || 0), x.tear || 0, x.shine || 0); const k = Object.keys(V_); if (k.length > 400) for (const q of k) delete V_[q]; return V_[id] = v; }
/* ease from the face she has to the face she wants: lids are quickest, lips next, brows and colour lag a little behind */
const FNOW = {v:null}, TAU = i => i < 58 ? 62 : i < 62 ? 120 : i < 75 ? 52 : i === 75 ? 260 : i < 78 ? 70 : 200;
function faceNow(to, dt, fast) { if (!FNOW.v || !dt) { FNOW.v = to.slice(); return FNOW.v; } let still = true; for (let i = 0; i < to.length; i++) { const d = to[i]-FNOW.v[i]; if (abs(d) < .05) FNOW.v[i] = to[i]; else { FNOW.v[i] += d*(1-exp(-dt/(fast && i < 58 ? 34 : TAU(i)))); still = false; } } return still ? to : FNOW.v.map(q => round(q*7)/7); }
function paint(F, v) {
  const key = HI+'|'+v.map(q => round(q*100)).join(); { const h = F.cache.get(key); if (h) return h; if (F.cache.size > 90) { const k0 = F.cache.keys().next().value; gl.deleteTexture(F.cache.get(k0)); F.cache.delete(k0); } } F.u.fill(C32('skin'));
  const soft = '#f6b793', lidc = '#d98f86', SK = ['skin',soft,'skinSh','#fcae98','#fca794','#ff9d93','#ff8f8a'], cy = 1, ex = 7.9, lip = '#c8504f', lipHi = '#e27a6b', blush = v[75], glx = v[76], gly = v[77], tear = v[78], shine = v[79];
  // cheekbones, blush, freckles
  /* blush is a scale: 0 a faint warmth, .5 pink cheeks, 1 properly red with the little marks, past that it reaches her nose and ears */
  const tint = (c, k) => { const a = hx('skin'), b = hx(c), q = [0,1,2].map(i => round(mix(a[i], b[i], clamp(k,0,1))*255)); return '#'+q.map(v => v.toString(16).padStart(2,'0')).join(''); }, bk = round(clamp(blush,0,1.4)*10)/10, c1 = tint('#fb9f8f', .42+bk*.42), c2 = tint('#f97f7c', .40+bk*.52), c3 = tint('#ef6566', .30+bk*.60);
  SK.push(c1, c2, c3); for (const o of [-1,1]) { F.ell(o*11.6, 8, 3.5+bk*1.5, 1.9+bk*1.0, c1); F.ell(o*11.6, 7.8, 2.5+bk*1.35, 1.25+bk*.85, c2); if (bk > .45) F.ell(o*11.5, 7.7, .6+bk*1.5, .4+bk*.7, c3); if (bk > .65) for (const d of [-1.8,0,1.8]) F.line([[o*11.6+d-.3-bk*.3,8.4+bk*.5],[o*11.6+d+.3+bk*.3,7.2-bk*.7]], .5, '#e85a60'); }
  if (bk > .85) F.ell(.1, 6.4, 2.1*(bk-.4), 1.3*(bk-.4), c1);
  for (const f of [[-11.8,6.6],[-9.2,7.8],[-6.6,6.8],[6.8,6.8],[9.4,7.8],[12,6.4]]) F.ell(f[0], f[1], .5, .5, 'freck');
  // nose: one shadow plane and the underside
  F.ell(-1.15, 7.75, .62, .34, '#c9755c'); F.ell(1.35, 7.7, .62, .34, '#c9755c'); F.line(SM([[-1.9,7.3],[.1,8.55],[2.1,7.2]]), .5, '#e39a7c');
  for (const o of [-1,1]) { const b = o < 0 ? 0 : 29, w = 4.9, P = (x, y) => [o*ex + o*x*w, cy + y], pts = i => [0,1,2,3,4].map(j => P(v[b+i+j*2], v[b+i+j*2+1])), up = SM(pts(0)), lo = SM(pts(10)), [fill, lid, l0, l1, low] = v.slice(b+20, b+25), la = v.slice(b+25, b+29), gap = max(...[1,2,3].map(j => v[b+11+j*2]-v[b+1+j*2]));
    if (lid > .4) F.poly(SM([P(-1.02,.1),P(-.55,-3.5),P(.25,-4.4),P(1,-3.4),P(1.35,-1.6),P(1.12,-.2)]).concat(up.slice().reverse()), lidc, SK);
    if (gap > .55 && fill > .25) { const eyeW = HI ? '#ff9c90' : '#ffcdc3', on = [eyeW, '#e8665a']; F.poly(up.concat(lo.slice().reverse()), eyeW); if (HI) for (const q of [[-.95,.7,-.5,.9],[.98,.1,.62,.5]]) F.line([P(q[0],q[1]),P(q[2],q[3])], .45, '#e8665a', [eyeW]);
      const big = gap > 5.2 ? .9 : 1+shine*.12, ix = o*ex+glx-o*.15, iy = cy+.35+gly; F.ell(ix, iy, 2.95*big, 3.3*big, 'ink', on); F.ell(ix, iy+.4, 2.1*big, 2.4*big, '#1f7a4a', ['ink']); F.ell(ix, iy+1.6, 1.6*big, 1.1*big, 'green', ['#1f7a4a']); F.ell(ix, iy, 1.25*big, 1.5*big, 'ink', ['#1f7a4a','green']); F.ell(ix-1.1, iy-.8, .8+shine*.35, .85+shine*.35, 'white', ['ink','#1f7a4a']); if (shine > .5 || tear > .5) { F.ell(ix+1.2, iy+1.3, .6, .6, 'white', ['ink','#1f7a4a','green']); F.ell(ix-.5, iy+1.9, .4, .4, 'white', ['ink','#1f7a4a','green']); }
      if (tear > .4) F.poly(SM([P(-.75,1.3),P(0,2),P(.8,1.1)]).concat(SM([P(.8,1.9),P(0,3),P(-.75,2.3)])), '#bfe6ff', on.concat('#1f7a4a','green','ink'));
      F.line(SM([P(v[b+16],v[b+17]-.2),P(v[b+14],v[b+15]-.35),P(v[b+12],v[b+13]-.35)]), .7, '#f08a80', on); F.ell(...P(-.8,.55), .8, .7, HI ? '#e8665a' : '#ee8c84', on); const l = v[b+15]-2.7; F.line(SM([P(1,.4),P(.75,1.9+l),P(.2,2.9+l)]), .8, '#b8483f'); if (HI) F.line(SM([P(.95,1.2+l),P(.5,2.9+l),P(-.1,3.4+l),P(-.7,2.6+l),P(-1.02,1.1)]), .8, '#ee8a7c', SK); }
    F.line(up, l0, 'ink', null, l1); if (low > .5) F.line(lo, 1.7, 'ink'); F.line([P(la[0],la[1]),P(la[2],la[3])], 1.3, 'ink', null, .9);
    if (tear > .6) F.ell(o*ex+o*3.4, cy+5.6, 1, 1.4, '#bfe6ff'); }
  const b0 = v[58], b1 = v[59], b2 = v[60], b3 = v[61], by = -5.6; F.line(SM([[-13,by+.9+b1],[-10.6,by-.7+b1*.6+b0*.4],[-7.6,by-.8+(b0+b1)/2],[-3.9,by+.5+b0]]), .9, '#93391f', null, 1.7); F.line(SM([[3.9,by+.5+b2],[7.6,by-.9+(b2+b3)/2],[10.6,by-.9+b3*.6+b2*.4],[13,by+1+b3]]), 1.7, '#93391f', null, .9);
  // mouth: closed lips up to a crack, then an open shape hung from the same upper line
  const x = .6, y = 12.4, p = [0,1,2,3,4].map(j => [x+v[62+j*2], y+v[63+j*2]]), h = v[72], tg = v[73], gr = v[74], W = (p[4][0]-p[0][0])/2, cx = (p[4][0]+p[0][0])/2, cyM = (p[0][1]+p[4][1])/2+.9;
  if (h < .8) { const w = W*.80, k = clamp(w/3.7, .55, 1.15), m = (p[1][1]+p[3][1])/2-.1; F.poly(SM([[cx-w,m-.1],[cx-w*.36,m-1.5*k],[cx-.1,m-.9*k],[cx+w*.4,m-1.6*k],[cx+w*1.05,m-.6],[cx+w*.62,m+2*k],[cx,m+2.9*k],[cx-w*.57,m+2*k],[cx-w,m-.1]]), lip); F.ell(cx+.3, m+1.5*k, w*.42, .65*k, lipHi, [lip]); if (tg > .4) { F.ell(cx+1, m+2.6, 2.1, 2.4*tg, 'mouth'); F.ell(cx+1, m+2.5, 1.6, 2*tg, 'tongue'); F.line([[cx+1,m+1.6],[cx+1,m+3.2]], .5, '#c8504f', ['tongue']); } F.line(SM(p), 1.05, 'mouth'); F.ell(cx+.1, m+1.7+2.9*k, 1.5, .4, soft); }
  else { const top = SM(p), yb = min(p[2][1], cyM)+h, bot = SM([p[4],[cx+W*.68,mix(p[4][1],yb,.74)],[cx,yb],[cx-W*.68,mix(p[0][1],yb,.70)],p[0]]), A = top.concat(bot); F.line(A, 1.9, lip); F.poly(A, gr > .5 ? 'white' : 'mouth'); if (gr > .5) F.line([[p[0][0]+.8,cyM+.1],[p[4][0]-.6,cyM-.2]], .8, 'plumLt', ['white']); else { if (h > 1.9 && W > 2.8) F.poly(top.concat(SM([[p[4][0]-.4,p[4][1]+h*.28],[cx,p[2][1]+h*.34],[p[0][0]+.4,p[0][1]+h*.28]])), 'white', ['mouth']); if (h > 2.8) F.ell(cx, yb-.2, W*.56, h*.32, 'tongue', ['mouth']); } }
  F.x.putImageData(F.im, 0, 0); F.ox.drawImage(F.c, 0, 0, F.n/2, F.n/2); const nt = tex(F.o); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); F.cache.set(key, nt); curT = null; return nt;
}
/* small passing looks while she is just being there */
const MICRO = ['curious','soft','smug',0,'sleepy','determined',0,'dreamy','shy',0,'happy',0], MICRO_HI = ['sleepy','dreamy','giggle',0,'soft','curious','dreamy',0,'surprised'];
function passing(t, high) { const i = floor(t/5400), u = t-i*5400, L = high ? MICRO_HI : MICRO; return u > 1500 && u < 3700 ? L[floor(hash(i*11+2)*L.length)] || 'neutral' : 'neutral'; }
function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), R = (a, b, d, e, k) => { x.fillStyle = PAL[k] || k; x.fillRect(a, b, d, e); }; f(R); return {c, R, t:tex(c), key:''}; }

/* ---------- Marlowe: about 4.4 heads, feet at 0, crown near 176, +z towards the lens ---------- */
const HC = 156, TALL = 186, MM = {hands:{}};
/* outfits: the same loft, recoloured, plus one or two extra pieces */
const OUTFITS = {track:{},
  /* swimwear: built by swimWear(), bare feet, goggles in place of the headphones */
  'kit:classic':{swim:1, teal:'#d8372f', trou:'#d8372f', side:'#d8372f', line:'#fff8ea', leg:.25, neck:'scoop', gog:'#ffcf5e', trim:1},
  'kit:racer':{swim:1, teal:'#1d2b5e', trou:'#1d2b5e', side:'#22a7c9', line:'#fff8ea', leg:.60, neck:'racer', gog:'#22a7c9'},
  'kit:shorty':{swim:1, teal:'#23203a', trou:'#23203a', side:'#ef5f93', line:'#5fd6c4', leg:.50, neck:'high', gog:'#ef5f93', arm:'short', zip:1},
  'kit:surf':{swim:1, teal:'#2467a8', trou:'#2467a8', side:'#1b4c80', line:'#fff8ea', leg:.30, neck:'high', gog:'#e39f2c', arm:'long', retro:1},
  'kit:splash':{swim:1, teal:'#16b5c9', trou:'#16b5c9', side:'#ffd23f', line:'#fff8ea', leg:.25, neck:'racer', gog:'#ffd23f'},
  'kit:sunset':{swim:1, teal:'#ff7a4d', trou:'#ff7a4d', side:'#e23f87', line:'#ffe9a8', leg:.25, neck:'scoop', gog:'#e23f87'},
  'home:butterfly':{lounge:1, teal:'#53342a', trou:'#93919a', lace:'#6e4838', laceHi:'#94654c', sock:'#f3ead8'},
  'kit:board':{swim:1, teal:'#1f8f8a', trou:'#ffb13d', side:'#1f8f8a', line:'#fff8ea', leg:.25, neck:'scoop', gog:'#ffb13d', board:1},
  base:{teal:'#2f2a45', tealSh:'#4a4268', white:'#2f2a45', trou:'#2f2a45', plumLt:'#e39f2c'},
  recital:{teal:'#8c2342', tealHi:'#c9566a', tealSh:'#5f1a3c', cream:'#8c2342', trou:'#3a2440', plumLt:'#6a4468', red:'gold', must:'gold', white:'#3a2440', lilac:'#5a3a60', skirt:'#8c2342'},
  raver:{teal:'#2b2350', tealHi:'#4fd06c', tealSh:'#4fd06c', cream:'#a5f0a0', trou:'#d9447e', plumLt:'#ffd23f', red:'green', glow:1},
  winter:{teal:'#c9502f', tealHi:'#f7e6bd', tealSh:'#a03a2c', cream:'#c9502f', trou:'#33476e', plumLt:'#33476e', red:'gold', white:'#9a6238', scarf:'#f7e6bd'},
  denim:{teal:'#3f6ea8', tealHi:'#6f9fd4', tealSh:'#2c4f80', cream:'#e39f2c', trou:'#2b3f66', plumLt:'#e39f2c'},
  conductor:{teal:'#2a2448', tealHi:'#fff8ea', tealSh:'#1f1a38', cream:'#fff8ea', trou:'#2a2448', plumLt:'#4b3a72', red:'red', white:'#2f2550', tails:1}};
const TP = SM([[9.8,96.4],[9.9,99.6],[11.3,104.6],[12.9,109.6],[14,114.4],[14.7,119],[15.1,123.4],[13.4,128],[7.6,132.6]]);
let PAD = null;
const chestR = y => { const base = chestR0(y); return PAD ? base+PAD(y) : base; };
const chestR0 = y => { let i = 0; while (i < TP.length-2 && TP[i+1][1] < y) i++; const a = TP[i], b = TP[i+1]; return mix(a[0], b[0], clamp((y-a[1])/(b[1]-a[1]), 0, 1)); };
const CHEST_Y = 112.8; // height of the chest peak; shading is placed from this
const chestB = (x, y) => {
  // a long easy slope from the collarbone, fullest a little below the middle, a round underside, and sides that run on into the ribs
  const v = y - CHEST_Y + .5, V = v > 0 ? .84*exp(-Math.pow(v / 7.6, 2.7)) + .16*exp(-v*v / 170) : exp(-Math.pow(-v / 6.5, 3));
  const ax = abs(x), u = (ax - 6.8) / (ax < 6.8 ? 6 : 6.6), side = exp(-Math.pow(abs(u), 2.7));
  return 8.8 * V * (ax < 6.8 ? mix(1, side, .50) : side);
};
/* the soft shade underneath: one shallow curve a side, fading out at the middle and at the ribs */
const under = p => { if (p[2] < 0) return 0; const a = abs(p[0]), u = (a-6.6)/6.6, y = p[1]-(CHEST_Y-6.4+u*u*3.4); return .36*exp(-y*y/(y > 0 ? 3.6 : 11))*sst(.6, 3.6, a)*sst(13.4, 10.2, a); };
const zAt = (x, y) => { const R = chestR(y); return .74 * Math.sqrt(max(0, R*R - x*x)) + chestB(x, y); };

/* shapes shared by every outfit: the hips as [radius, height] */
const HIP_P = [[0,64],[5,64.4],[13,67.4],[18.8,72],[20.9,76.4],[20.5,80],[18.3,84.4],[14.9,88.2],[11.8,91.6],[10.4,95]];
/* a table of [value, position] read as a smooth curve that never overshoots its points */
const crv = T => { const n = T.length, d = [], s = []; for (let i = 0; i < n-1; i++) s.push((T[i+1][0]-T[i][0])/(T[i+1][1]-T[i][1])); for (let i = 0; i < n; i++) d.push(i === 0 ? s[0] : i === n-1 ? s[n-2] : s[i-1]*s[i] <= 0 ? 0 : 2*s[i-1]*s[i]/(s[i-1]+s[i]));
  return t => { if (t <= T[0][1]) return T[0][0]; if (t >= T[n-1][1]) return T[n-1][0]; let i = 0; while (t > T[i+1][1]) i++; const h = T[i+1][1]-T[i][1], u = (t-T[i][1])/h, a = u*u*(3-2*u), b = u*(1-u)*(1-u)*h, c = u*u*(u-1)*h; return T[i][0]*(1-a)+T[i+1][0]*a+b*d[i]+c*d[i+1]; }; };
const bump = (x, w) => exp(-x*x/(w*w)), sst = (a, b, x) => { x = clamp((x-a)/(b-a), 0, 1); return x*x*(3-2*x); };
/* ---------- limbs. One smooth sheet per limb, y in bone lengths: arm 0 shoulder, 1 elbow, 2 wrist; leg 0 hip, 1 knee, 2 ankle. The shader bends it (see VS).
   +x is the front of the arm (inside of the leg), +z the outside of the arm (front of the leg); the left limbs are mirrored when drawn ---------- */
const angd = (a, b) => { let d = (a-b)%(2*PI); if (d > PI) d -= 2*PI; if (d < -PI) d += 2*PI; return d; };
/* cloth folds: [where, slant, middle angle, how far round, width, height] */
const folds = L => (a, t) => { let s = 0; for (const f of L) { const d = angd(a, f[2]); s += f[5]*bump(t-f[0]-f[1]*sin(d), f[4])*bump(d, f[3]); } return s; };
/* o: c, fn(a, t) added to the radius, zk or zk(t), lip = open end with a turned edge, oc(t, a) contact shade, sh = shift of t (shoulder pieces run from the collarbone, one unit earlier), rows, n */
function limb(m, Rf, t0, t1, o) { const rows = o.rows || max(6, round((t1-t0)*(o.fn ? 52 : 40))), n = o.n || 28, sh = o.sh || 0, zk = typeof o.zk === 'function' ? o.zk : () => o.zk || 1, X = o.lip ? 3 : 1, N = rows+1+X;
  return m.net(N, n, (i, j) => { let t = t0, d = 0, k = 1; if (j === 0) k = .02; else if (j <= rows+1) t = mix(t0, t1, (j-1)/rows); else { const q = j-rows-1; t = t1; if (o.lip) { d = [0,-.45,-.9,-1.3][q]; t += [0,.006,0,-.05][q]; } else k = .02; } const a = i/n*2*PI, r = (Rf(t)+(o.fn ? o.fn(a, t) : 0)+d)*k; return [sin(a)*r, t+sh, cos(a)*r*zk(t)]; }, {c:o.c, ny:o.ny === undefined ? .8 : o.ny, oc:o.oc && ((p, i, j) => j > rows+1 && o.lip ? 1 : o.oc(p[1]-sh, i/n*2*PI))}); }
/* a printed line or ribbon along a limb, and a printed ring round it */
const seam = (m, Rf, a, w, t0, t1, c, o) => { o = o || {}; const n = o.rows || max(2, round((t1-t0)*40)), k = hx(c), zk = o.zk || 1, sh = o.sh || 0, V = (t, s) => { const r = Rf(t), g = a+s*w/r, e = r+(o.fn ? o.fn(g, t) : 0)+.16; return [[sin(g)*e, t+sh, cos(g)*e*zk], [sin(g),0,cos(g)]]; }, md = m.mode; if (!md) m.mode = 5; for (let j = 0; j < n; j++) { const p = mix(t0,t1,j/n), q = mix(t0,t1,(j+1)/n), A = V(p,-1), B = V(p,1), D = V(q,1), E = V(q,-1); for (const v of [A,B,D,A,D,E]) m.v(v[0], v[1], k); } m.mode = md; };
const hoopy = (m, Rf, t0, t1, c, o) => { o = o || {}; const n = 30, zk = o.zk || 1, k = hx(c), V = (i, t) => { const a = i/n*2*PI, e = Rf(t)+(o.fn ? o.fn(a, t) : 0)+(o.l || .16); return [[sin(a)*e, t+(o.sh || 0), cos(a)*e*zk], [sin(a),0,cos(a)]]; }, md = m.mode; m.mode = 5; for (let j = 0; j < 2; j++) { const p = mix(t0,t1,j/2), q = mix(t0,t1,(j+1)/2); for (let i = 0; i < n; i++) { const A = V(i,p), B = V(i+1,p), D = V(i+1,q), E = V(i,q); for (const v of [A,B,D,A,D,E]) m.v(v[0], v[1], k); } } m.mode = md; };
/* her arm: rounded shoulder, a little biceps, elbow point behind and crease in front, forearm fullest below the elbow, wrist flat with its two small bones */
const ARM = crv([[3.4,-1],[4.5,-.5],[5.35,-.1],[5.5,.06],[5.2,.18],[4.55,.35],[4.15,.55],[3.85,.75],[3.65,.92],[3.7,1],[3.95,1.1],[4.1,1.21],[3.9,1.36],[3.3,1.55],[2.72,1.75],[2.45,1.88],[2.4,1.96],[2.4,2.06]]);
const armF = (a, t) => { const x = sin(a), z = cos(a); return 1.55*(.28*bump(t-.1,.16)*max(0,z)-.30*bump(t-.35,.09)*max(0,z)+.30*bump(t-.52,.17)*max(0,x)+.22*bump(t-.42,.2)*max(0,-x)+.42*bump(t-1,.05)*max(0,-x)-.38*bump(t-1.01,.045)*max(0,x)+.28*bump(t-1.2,.13)*max(0,x*.7+z*.7)+.30*bump(t-1.9,.035)*bump(abs(x)-1,.35)+.12*bump(t-1.8,.2)*abs(x)); };
const armZ = t => mix(1, .80, sst(1.55, 1.9, t));
/* hem: where a sleeve ends, for the soft shade it throws */
const shade = hem => hem === undefined ? null : t => .85*sst(hem+.13, hem+.01, t);
const shoSkin = hem => Object.assign(mk(m => { m.id = 202; limb(m, ARM, -1, .62, {c:'skin', fn:(a, t) => armF(a, t)-.5*sst(.55, .62, t), sh:1, oc:shade(hem)}); }), {sk:1});
const armSkin = (band, hem) => Object.assign(mk(m => { m.id = 202; limb(m, ARM, .5, 2.04, {c:'skin', fn:(a, t) => armF(a, t)-.5*sst(.57, .5, t), zk:armZ, oc:shade(hem)}); if (band) { m.id = 239; const G = t => 2.98; m.net(8, 28, (i, j) => { const a = i/28*2*PI, b = j/8*2*PI, r = 3.05+cos(b)*.42; return [sin(a)*r, 1.86-sin(b)*.02, cos(a)*r*.86]; }, {c:'gold'}); } }), {sk:1});
/* her leg: thigh, kneecap with a hollow either side, calf fuller inside and higher outside, the line of the shin, two ankle bones */
const LEG = crv([[8.4,-.16],[10.6,-.02],[11.1,.12],[10.6,.32],[8.75,.6],[7,.82],[6.2,.94],[6,1.03],[5.75,1.1],[6.3,1.24],[6.4,1.34],[5.7,1.52],[4.3,1.74],[3.45,1.9],[3.35,1.98],[3.5,2.06]]);
const legF = (a, t) => { const A = angd(a, 0); return .34*bump(abs(A)-.75,.4)*bump(t-.78,.13)-.30*bump(A,.22)*bump(t-.74,.16)-.30*bump(abs(A)-1.5,.22)*bump(t-.62,.24)+1.4*(.50*bump(t-.985,.055)*bump(A,.46)-.34*bump(t-1,.075)*bump(abs(A)-.92,.3)-.20*bump(t-1.075,.03)*bump(A,.4)+.55*bump(t-1.36,.13)*bump(angd(a,2.35),.6)+.42*bump(t-1.27,.11)*bump(angd(a,-2.35),.6)-.30*bump(t-1.01,.05)*bump(angd(a,PI),.6)+.24*bump(A,.22)*bump(t-1.46,.26)+.55*bump(angd(a,1.45),.36)*bump(t-1.945,.034)+.55*bump(angd(a,-1.6),.36)*bump(t-1.975,.034)-.22*bump(abs(angd(a,PI))-.65,.3)*bump(t-1.86,.09)); };
const legSkin = (c, hem, f) => mk(m => { m.id = 204; const h = shade(hem), kn = (t, a) => { const A = angd(a, 0), B = angd(a, PI); return max(h ? h(t) : 0, .62*bump(t-1.085,.022)*bump(A,.5), .5*bump(abs(A)-.85,.16)*bump(t-1,.06), .55*bump(t-1.02,.03)*bump(B,.6), .42*bump(abs(B),.12)*bump(t-1.45,.16)); }; limb(m, LEG, -.2, 2.07, {c, fn:legF, n:34, rows:80, ny:.7, oc:kn}); if (f) f(m); });
/* a foot or a shoe upper: slices from heel to toe. W half width, H height at each z; sh sideways drift, b sole height */
const footy = (m, W, H, z0, z1, c, o) => { o = o || {}; const pw = (v, e) => v < 0 ? -Math.pow(-v, e) : Math.pow(v, e), b = o.b === undefined ? .3 : o.b, r = o.rows || 26; return m.net(r, 28, (i, j) => { const z = mix(z0, z1, (1-cos(j/r*PI))/2), a = -i/28*2*PI, s = sin(a), k = cos(a), h = H(z), md = b+(h-b)*.36, e = j === 0 || j === r ? .05 : 1; return [W(z)*e*pw(s, .88)+(o.sh ? o.sh(z) : 0), k > 0 ? md+(h-md)*e*pw(k, .92) : md-(md-b)*e*pw(-k, .55), z]; }, {c, ny:o.ny === undefined ? 1 : o.ny, oc:o.oc}); };
const soleR = crv([[4.9,-1],[4.5,-.25],[5.7,.4],[5.6,1]]), sole = (m, h, c, k, id, l) => { m.id = id || 227; k = k || 1; l = l || 0; const y0 = l ? 1.5 : 0, y1 = l ? 2.3 : h, Y = l ? [y0,y0,y1,y1] : [0,0,.5,h*.35,h-.7,h-.1,h,h], F = l ? [0,1.02,1.02,0] : [0,.94,1,1.03,1.02,.97,.9,0]; m.net(Y.length-1, 40, (i, j) => { const a = i/40*2*PI, z = cos(a), r = F[j]*k; return [sin(a)*soleR(z)*1.06*r+(l ? sin(a)*.06 : 0), Y[j], 3+z*10.4*r]; }, {c, ny:.9}); };
/* bare foot: heel, arch, ball, five toes, and an ankle that runs up into the leg */
const bareFoot = (m, c) => { m.id = 204; footy(m, crv([[1.2,-6.1],[3,-4.6],[3.15,-2],[2.75,1],[3.7,5],[3.95,7],[3.3,8.8],[1.6,10]]), crv([[2.6,-6.1],[5.2,-4.6],[7.4,-2],[6.9,.6],[4.7,4],[3.2,7],[2.2,9],[1.2,10]]), -6.1, 10, c, {b:.1, sh:z => .18*max(0, z-2)-.02*z}); const L = crv([[3.5,1.5],[3.25,3.6],[2.85,6],[2.8,9]]); m.push(T(0,0,-1.2)); m.lathe([1.5,3,4.5,6,7.4,8.6].map(y => [L(y),y,(y-1.5)*.1]), 24, c); m.pop();
  [[-2.75,1.45,9.2,1.5],[-.75,1.12,10.2,1.15],[.95,1.02,9.9,1.05],[2.5,.95,9,1],[3.85,.88,7.7,.92]].forEach(q => m.ball(q[0]+1.1, q[1], q[2], q[3]*.92, q[3]*.92, q[3]*1.45, 14, 9, c)); };
/* trainers: moulded sole with a stripe, one-piece upper, padded collar, tongue and laces */
const trainer = (m, o) => { const L = o.lift || 0; sole(m, 4+L, o.sole); sole(m, 0, o.stripe, 1, 226, 1); m.push(T(0,L,0)); m.id = 228; footy(m, crv([[2,-6.2],[4.1,-4.4],[4.35,-1],[4.4,3],[5,7],[4.5,10.4],[2.4,12.6]]), crv([[8.6,-6.2],[9.6,-4.4],[9.8,-1],[9.3,1.6],[8.2,4],[6.8,7],[5.9,10],[4.4,12.6]]), -6.2, 12.6, o.up, {b:1.6}); if (o.toe) { m.id = 230; footy(m, crv([[4.6,7.6],[5.1,8.4],[4.7,10.6],[2.4,12.9]]), crv([[4.6,7.6],[6.2,8.6],[6.1,10.4],[4.5,12.9]]), 7.6, 12.9, o.toe, {b:1.5, rows:12}); }
  m.id = 229; m.push(chain(T(0,9.2,-1.6), RX(PI/2-.12))); m.ring(3.5, .8, 24, 8, o.trim || o.up, 0, 2*PI, 3.9); m.pop(); m.push(chain(T(0,7.6,3.4), RX(-.95))); m.ball(0, 2.2, 0, 2, 3.8, .7, 12, 8, o.tongue || o.up); m.pop(); for (const q of [[1.9,9.05],[3.7,8.15],[5.5,7.35]]) m.rope([[-2.3,q[1]-.9,q[0]+.5],[-1,q[1]+.05,q[0]],[1,q[1]+.05,q[0]],[2.3,q[1]-.9,q[0]+.5]], .42, .42, 6, o.lace); m.pop(); };
/* the waist: a short sheet that belongs half to the hips and half to the chest, so leaning and sitting bend it instead of opening a step. Heights are body heights 88 to 100 */
const waist = (id, pr, c, o) => mk(m => { m.id = id; o = o || {}; const R = crv(pr), y0 = pr[0][1], y1 = pr[pr.length-1][1], rows = 18; m.net(rows+2, 56, (i, j) => { const q = j === 0 ? 0 : j === rows+2 ? rows : j-1, y = mix(y0, y1, q/rows), a = i/56*2*PI, r = R(y)-(j === 0 || j === rows+2 ? 1.6 : 0)+(o.fn ? o.fn(a, y) : 0); return [sin(a)*r, (y-88)/6, cos(a)*r*(o.zk || .76)]; }, {c:o.col || c, ny:.6}); });
const BAND = [[12.6,90.9],[12.75,91.7],[11.7,94],[11.3,96],[10.9,97.2],[10.2,98]], WAIST_SKIN = [[13.05,90.2],[12,91.5],[11,93],[10.4,95],[10,97.4],[9.95,99.8]];
const hipMesh = (m, id, c) => { m.id = id; const H = crv(HIP_P); m.net(34, 56, (i, j) => { const y = mix(64, 95, j/34), a = i/56*2*PI, r = max(.02, H(y)); return [sin(a)*r, y, cos(a)*r*.72]; }, {c, ny:.35, oc:p => .5*bump(p[1]-90.3, 1.3)}); };

/* sleeves and trousers: the outline of the cloth, and the folds it makes at the shoulder, elbow, knee and hem */
const CUF = crv([[4.3,-1],[5.3,-.5],[6.2,-.1],[6.4,.08],[5.75,.34],[5.05,.64],[4.8,.86],[4.8,1],[4.9,1.12],[4.65,1.3],[4,1.6],[3.6,1.82],[3.5,1.96]]);
const ELB = [[.86,.035,PI/2,.95,.026,.26],[.95,-.015,PI/2,.9,.024,-.34],[1.03,.02,PI/2,.95,.026,.30],[1.11,-.05,1.2,.9,.028,.24],[.93,.05,-2.2,.7,.03,.18]], UPF = [[.26,.07,.5,.9,.04,.2],[.40,-.09,.2,.9,.04,.18],[.56,.08,1,.8,.035,.2]], LOF = [[1.42,.06,-.5,.9,.035,.2],[1.62,-.05,.9,.9,.03,.24],[1.74,.03,2.6,.9,.028,.22]];
const sleeveF = folds([...UPF, ...ELB, ...LOF]), KNE = [[.90,.035,PI,1.1,.024,.30],[.985,-.02,PI,1.1,.022,-.36],[1.06,.03,PI,1.1,.024,.32],[.93,.03,0,.8,.03,.20],[1.10,-.05,.4,.8,.03,.22]], legFold = folds([[.12,.12,.7,.6,.035,.22],[.24,-.10,-.6,.7,.04,.2],[.58,.06,2.4,.8,.04,.22],...KNE,[1.42,.05,2.5,.8,.04,.24],[1.80,.03,.2,1.1,.026,.30],[1.88,-.035,-.3,1.1,.024,.34],[1.95,.02,2.8,1,.024,.26]]);
/* a full sleeve in two pieces that meet above the elbow: [shoulder, arm]. deco(m, R, from, to, options) prints stripes on both */
const sleeve = (Rf, c, t1, fn, deco, lip) => [mk(m => { m.id = 236; limb(m, Rf, -1, .62, {c, sh:1, fn}); if (deco) deco(m, Rf, -.2, .62, {sh:1, fn}); }), mk(m => { m.id = 236; limb(m, Rf, .5, t1, {c, fn, lip}); if (deco) deco(m, Rf, .6, t1-.005, {fn}); })];
const cuff = (T, c) => mk(m => { m.id = 237; limb(m, crv(T), T[0][1], T[T.length-1][1], {c, lip:1, rows:10, n:32}); });
/* clothed base: sleeveless top, bike shorts, trainers, bare arms */
function baseWear(g) {
  g.torso = mk(m => torsoMesh(m)); // top and neckband
  g.hem = waist(231, WAIST_SKIN, 'teal');
  g.sho = [shoSkin()]; g.armL = [armSkin(false)]; g.armR = [armSkin(true)]; // bracelet on the right of the picture
  // bike shorts
  g.hip = mk(m => { hipMesh(m, 251, 'trou'); m.id = 228; m.lathe([[12.7,90.2],[12.75,91.2],[11.6,94],[10.9,95],[10,95.1]], 56, 'plumLt', .76); });
  const Q = crv([[5.4,-.25],[8.8,-.17],[11,-.02],[11.5,.14],[11,.32],[9.95,.48]]);
  g.legs = [legSkin('skin', .48), mk(m => { m.id = 226; limb(m, Q, -.25, .48, {c:'trou', lip:1, ny:.6, n:34}); for (const a of [PI/2,-PI/2]) seam(m, Q, a, .8, -.1, .47, 'plumLt'); hoopy(m, Q, .445, .452, 'tealSh'); })]; g.legs[0].sk = 1;
  g.shoe = mk(m => trainer(m, {sole:'#fff8ea', up:'#fff8ea', stripe:'red', lace:'red', trim:'creamSh'}));
}
/* real swimsuits. The suit is cut out of a fine sheet along its own edge lines, so necklines, straps, panels and stripes are smooth. Each rule is a number that is above 0 inside the shape */
function swimWear(g, o) { baseWear(g); const main = hx(o.teal), sd = hx(o.side), ln = hx(o.line), sk = hx('skin'), dk = dim(o.teal), high = o.neck === 'high', two = o.side !== o.teal && !o.retro;
  const bareF = (x, y, e) => { const a = abs(x); return max(min(y-122.6-Math.pow(a/6.2, 2)*5+e, 6.4-a+e*.84), min(y-119.5, a-11.8+(y-119.5)*.24)); };
  const bareB = o.neck === 'racer' ? (x, y, e) => y < 112 ? -1 : abs(x)-max(3.2, 13.5-(y-112)*.95)+e : (x, y, e) => { const a = abs(x); return max(min(y-112-Math.pow(a/6.6, 2)*9+e, 6.6-a+e*.84), min(y-119, a-11.6+(y-119)*.24)); };
  const RULES = []; if (!high) RULES.push([(x, y, c) => (c > 0 ? bareF : bareB)(x, y, 0), sk, 201], [(x, y, c) => (c > 0 ? bareF : bareB)(x, y, .95), ln]);
  if (o.retro) RULES.push([(x, y) => min(y-107, 109.6-y), hx('#ffcf5e')], [(x, y) => min(y-109.6, 112.4-y), hx('#ff8f4a')], [(x, y) => min(y-112.4, 115.6-y), hx('#e2482d')]);
  if (o.trim) RULES.push([(x, y, c) => .055-abs(c), ln]); if (two) RULES.push([(x, y, c) => .33-abs(c), sd], [(x, y, c) => .40-abs(c), ln]);
  if (o.zip) RULES.push([(x, y, c) => c > 0 ? min(.45-abs(x-.3), y-104) : -1, ln], [(x, y, c) => c > 0 ? min(y-119, 120-y) : -1, ln]);
  const N = 88, NY = 50, Y = j => 96.4+36.2*j/NY, collarB = (x, y, c) => c > .1 && !high ? .62*bump(y-128.9-.10*abs(x), .85)*sst(.9, 2.2, abs(x))*sst(10, 7, abs(x))-.55*bump(y-130.6-.1*abs(x), .8)*sst(8.5, 3, abs(x))-.4*bump(y-128.2, 1)*bump(x, 1.1) : 0; // collarbones and the notch between them
  g.torso = mk(m => { const PT = (i, j) => { const y = Y(j), a = i/N*2*PI, p = torsoP(a, y, 0, 0), c = cos(a), k = collarB(p[0], y, c); return [p[0], y, p[2]+k]; }, G0 = [], cut = (P, f) => { const A = [], B = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i+1)%n], u = f(a[0][0], a[0][1], a[2]), v = f(b[0][0], b[0][1], b[2]); (u >= 0 ? A : B).push(a); if ((u >= 0) !== (v >= 0)) { const t = u/(u-v), q = [lerp3(a[0],b[0],t), norm(lerp3(a[1],b[1],t)), mix(a[2],b[2],t)]; A.push(q); B.push(q); } } return [A, B]; };
    for (let j = 0; j <= NY; j++) { const r = []; for (let i = 0; i < N; i++) r.push([PT(i, j), norm(cross(sub(PT(i+.6, j), PT(i-.6, j)), sub(PT(i, min(NY, j+.6)), PT(i, max(0, j-.6))))), cos(i/N*2*PI)]); G0.push(r); }
    const fan = (P, c, id) => { if (P.length < 3) return; m.id = id || 209; for (let k = 1; k < P.length-1; k++) for (const q of [P[0], P[k], P[k+1]]) { m.mode = c === sk ? 0 : under(q[0])*.6; m.v(q[0], q[1], c); } m.mode = 0; };
    for (let j = 0; j < NY; j++) for (let i = 0; i < N; i++) { const s = cos((i+.5)/N*2*PI) > 0 ? 1e-6 : -1e-6, fix = q => [q[0], q[1], s > 0 ? max(q[2], s) : min(q[2], s)], k = (i+1)%N; for (const T3 of [[G0[j][i],G0[j][k],G0[j+1][k]],[G0[j][i],G0[j+1][k],G0[j+1][i]]]) { let P = T3.map(fix); for (const r of RULES) { const [a, b] = cut(P, r[0]); fan(a, r[1], r[2]); P = b; if (P.length < 3) break; } fan(P, main); } }
    if (high) { m.id = 234; m.lathe([[8.2,131],[7.4,132.6],[6.5,134],[6.2,136],[5.9,137.4],[5.4,137.6],[5.1,136.6],[5.1,134]], 40, o.retro ? o.side : dk, .84); m.mode = 5; m.lathe([[6.48,134.8],[6.34,135.5]], 40, ln, .84); m.mode = 0; if (o.zip) { m.id = 233; m.box(.3, 133.4, 5.7, 1.3, 3, .8, 'greyHi'); } } });
  const wc = hx(o.retro || o.board ? o.trou : o.teal), a56 = i => cos((i+.5)/56*2*PI); g.hem = waist(209, WAIST_SKIN, 'teal', {zk:.745, col:i => two && !o.board && abs(a56(i)) < .33 ? sd : o.trim && abs(a56(i)) < .055 ? ln : o.board ? main : wc});
  const leg = hx(o.trou);
  g.hip = mk(m => { hipMesh(m, 209, o.trou); m.mode = 5; if (!o.board && (two || o.trim)) for (const a of [1.5,-1.5]) m.stripe(HIP_P.slice(4,9), a, o.trim ? .8 : 2.6, o.trim ? ln : sd, .72); m.mode = 0; if (o.board) { m.id = 228; m.lathe([[12.9,89.8],[12.8,91.6],[11.6,94.4],[10.9,95.1],[10,95.2]], 56, ln, .76); m.id = 233; for (const d of [-1,1]) m.rope([[d*.7,92,10.2],[d*2.2,87.6,12.6],[d*1.8,83.6,14]], .55, .5, 7, 'teal'); } });
  const T0 = crv([[5.4,-.25],[8.8,-.17],[11,-.02],[11.5,.14],[11,.32],[9.9,.48],[8.9,.62],[8,.76]]), end = o.board ? .52 : o.leg, sL = legSkin('skin', end); sL.sk = 1;
  g.legs = [sL, mk(m => { if (o.board) { const q = crv([[5.4,-.25],[9.4,-.16],[11.6,-.02],[12.8,.14],[13.2,.32],[13,.52]]), W = {fn:folds([[.30,.05,.6,.9,.04,.25],[.42,-.05,-.8,.9,.035,.25]])}; m.id = 226; limb(m, q, -.25, .52, {c:leg, lip:1, n:36, fn:W.fn}); hoopy(m, q, .38, .43, ln, W); hoopy(m, q, .455, .475, hx(o.teal), W); for (const a of [PI/2,-PI/2]) seam(m, q, a, .8, -.05, .51, o.teal, W); return; }
    m.id = 206; limb(m, T0, -.25, end, {c:leg, lip:1, ny:.6, n:36}); if (two) for (const a of [1.5,-1.5]) seam(m, T0, a, 2.4, -.1, end, sd); hoopy(m, T0, end-.035, end-.004, ln); })]; if (!o.board) g.legs[1].sk = 1;
  if (o.arm === 'short') { const S0 = crv([[3.7,-1],[4.8,-.5],[5.7,-.1],[5.95,.02],[5.8,.16],[5.35,.42]]); g.sho = [shoSkin(.42), mk(m => { m.id = 208; limb(m, S0, -1, .42, {c:o.side, sh:1, lip:1}); hoopy(m, S0, .36, .40, ln, {sh:1}); })]; }
  if (o.arm === 'long') { const S0 = t => CUF(t)*.93+.05; g.sho = [mk(m => { m.id = 208; limb(m, S0, -1, .62, {c:o.teal, sh:1}); hoopy(m, S0, .30, .38, '#e2482d', {sh:1}); hoopy(m, S0, .39, .45, '#ffcf5e', {sh:1}); })]; g.armL = g.armR = [mk(m => { m.id = 208; limb(m, S0, .5, 1.95, {c:o.teal, lip:1, fn:folds([[.97,-.02,PI/2,.9,.03,-.3],[1.04,.03,PI/2,.9,.03,.2]])}); hoopy(m, S0, 1.88, 1.94, '#ffcf5e'); })]; }
  g.shoe = mk(m => bareFoot(m, 'skin')); g.shoe.sk = 1;
  g.dry = 1; g.headX = mk(m => { m.id = 220; for (const d of [-1,1]) m.rope([[d*12.6,20.4,17.8],[d*17.8,20,13.6],[d*21.8,19.2,8],[d*23.6,18.2,2],[d*23.4,17.4,-5]], .85, .8, 8, INKY); for (const d of [-1,1]) { m.push(chain(T(d*7.2,20.8,19.4), RY(d*.34), RX(-.34))); m.id = 221; m.ball(0, 0, 0, 7, 5, 2.6, 28, 12, INKY); m.id = 222; m.ball(0, .2, 1.3, 5.7, 3.8, 2.2, 26, 11, o.gog); m.mode = 5; m.quad([-3.2,.6,3.5],[-1.6,.4,3.6],[-.6,2.4,3.2],[-2.2,2.6,3.1],'#fff8ea',null,[0,0,1]); m.mode = 0; m.pop(); } m.id = 221; m.box(0, 20.2, 20.6, 3.4, 1.6, 1.6, INKY); });
}
const INKY = '#1b1430';
/* comfy clothes for home. The lace is real cut-out: a texture with holes, on its own thin layer just off the cloth. It only opens over her neckline and waist; the cups are solid */
function laceTex(col, hiC) { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; const E_ = (a, b, r, s, t, f) => { x.beginPath(); x.ellipse(a, b, r, s, t || 0, 0, 7); f ? x.fill() : x.stroke(); }, L_ = p => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.stroke(); };
  /* lower half: the hem. Net, a row of flowers, and a scalloped edge */
  x.save(); x.translate(0, 256); const n = 16, w = 1024/n; x.beginPath(); x.moveTo(0,0); for (let i = 0; i < n; i++) { x.lineTo(i*w, 168); x.quadraticCurveTo(i*w+w*.5, 300, (i+1)*w, 168); } x.lineTo(1024,0); x.closePath(); x.save(); x.clip(); x.strokeStyle = col; x.lineWidth = 3.4; for (let i = -20; i < 90; i++) { L_([[i*17,0],[i*17+256,256]]); L_([[i*17,256],[i*17+256,0]]); } x.fillStyle = col; x.fillRect(0, 0, 1024, 26); x.restore();
  x.strokeStyle = col; x.lineWidth = 9; x.beginPath(); for (let i = 0; i < n; i++) { x.moveTo(i*w, 166); x.quadraticCurveTo(i*w+w*.5, 298, (i+1)*w, 166); } x.stroke();
  for (let i = 0; i < n; i++) { const cx = i*w+w*.5, cy = 142; x.fillStyle = col; for (let k = 0; k < 6; k++) { const a = k*1.047+.5; E_(cx+cos(a)*16, cy+sin(a)*19, 11, 13, a, 1); } x.fillStyle = hiC; E_(cx, cy, 7, 8, 0, 1); x.strokeStyle = hiC; x.lineWidth = 2.6; for (let k = 0; k < 6; k++) { const a = k*1.047+.5; L_([[cx+cos(a)*9,cy+sin(a)*10],[cx+cos(a)*21,cy+sin(a)*25]]); } x.fillStyle = col; for (const d of [-1,1]) { E_(i*w+(d > 0 ? 9 : w-9), 70, 7, 21, d*.5, 1); } E_(cx, 206, 7, 15, 0, 1); } x.restore();
  /* upper half: the butterfly */
  const S_ = 1.0, cx = 256, cy = 118; for (const d of [-1,1]) { x.save(); x.translate(cx, cy); x.scale(d*S_, S_); const up = new Path2D('M6,-6 C40,-100 150,-128 226,-104 C236,-60 200,-6 120,14 C70,24 24,16 6,8 Z'), lo = new Path2D('M8,8 C60,18 126,28 140,66 C132,112 80,126 52,96 C30,74 14,44 8,8 Z');
    x.strokeStyle = col; for (const p of [up, lo]) { x.save(); x.clip(p); x.lineWidth = 3; for (let i = -30; i < 40; i++) { L_([[i*15-200,-140],[i*15+60,140]]); L_([[i*15+60,-140],[i*15-200,140]]); } x.restore(); x.lineWidth = 13; x.stroke(p); }
    x.lineWidth = 7; for (const q of [[214,-98],[178,-46],[128,-2],[90,-96],[150,-112]]) { x.beginPath(); x.moveTo(8,0); x.quadraticCurveTo(q[0]*.45, q[1]*.72-8, q[0], q[1]); x.stroke(); } for (const q of [[128,58],[96,104],[56,92]]) L_([[10,12],q]); x.fillStyle = col; for (const q of [[196,-78,13],[164,-32,12],[118,-84,11],[110,66,11],[76,86,9]]) E_(q[0], q[1], q[2], q[2], 0, 1); x.fillStyle = hiC; for (const q of [[196,-78,6],[164,-32,5],[118,-84,5],[110,66,5]]) E_(q[0], q[1], q[2], q[2], 0, 1); x.lineWidth = 5; x.beginPath(); x.moveTo(2,-26); x.quadraticCurveTo(14,-66,34,-78); x.stroke(); E_(35,-79,5,5,0,1); x.restore(); }
  x.fillStyle = hiC; E_(cx, cy+4, 9, 38, 0, 1); x.fillStyle = col; E_(cx, cy-30, 8, 9, 0, 1);
  const t = tex(c); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); curT = null; return t; }
function loungeWear(g, o) { baseWear(g); const main = hx(o.teal), rib = mixc(o.teal, INKY, .20), sk = hx('skin'), seamC = dim(o.teal);
  /* neckline, arm holes and back are one flowing line: the V rises to the straps, the arm holes curve down from them, and the back dips from the same height at the sides */
  /* an open V with straps set wide on the shoulders; it stops above the bust */
  const cloth = (x, y, front) => { const a = abs(x); if (y < 101.6) return 0; if (front) { const c = 8.95-(y-124)*.05; if (y > 124.4) return abs(a-c) < .46 ? 1 : 0; if (y > 117.6+Math.pow(a/8.7, 1.35)*6.8) return 0; return y > 113.4 && a > 15.4-(y-113.4)*.56 ? 0 : 1; } if (y > 112.6) return a > 7.7 && a < 8.6 ? 1 : 0; return 1; };
  /* the top itself is painted at high resolution round her torso, so straps and neckline have clean edges */
  const cw = 1536, ch = 768, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; { const x = cv.getContext('2d'), im = x.createImageData(cw, ch), D = im.data, trim = hx(o.lace); for (let j = 0; j < ch; j++) { const y = 132.6-(j+.5)/ch*36.2, R = chestR(y); for (let i = 0; i < cw; i++) { const u = (i+.5)/cw, a = u*2*PI, X = sin(a)*R, F = cos(a) > 0, on = cloth(X, y, F), edge = on && (!cloth(X, y+.42, F) || !cloth(X-.36, y, F) || !cloth(X+.36, y, F)), rb = (u*62)%1, C = !on ? sk : edge ? trim : y > 106.5 && y < 106.95 ? seamC : rb < .22 ? rib : main, k = (j*cw+i)*4; D[k] = C[0]*255; D[k+1] = C[1]*255; D[k+2] = C[2]*255; D[k+3] = 255; } } x.putImageData(im, 0, 0); }
  g.camiT = tex(cv); gl.bindTexture(gl.TEXTURE_2D, g.camiT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); curT = null;
  g.torsoT = mk(m => { m.mode = 3; m.id = 201; const W = hx('white'), M = 88, r = 50, CB = (x, y, c) => c > .1 ? .62*bump(y-128.9-.10*abs(x), .85)*sst(.9, 2.2, abs(x))*sst(10, 7, abs(x))-.55*bump(y-130.6-.1*abs(x), .8)*sst(8.5, 3, abs(x))-.4*bump(y-128.2, 1)*bump(x, 1.1) : 0, P = (i, y) => { const a = i/M*2*PI, p = torsoP(a, y, 0, 0); p[2] += CB(p[0], y, cos(a)); return p; }, V = (i, j) => { const y = mix(96.4, 132.6, j/r), p = P(i, y), du = sub(P(i+.7, y), P(i-.7, y)), dv = sub(P(i, min(132.6, y+.7)), P(i, max(96.4, y-.7))); m.mode = 3+under(p); m.v(p, norm(cross(du, dv)), W, [i/M, j/r]); };
    for (let j = 0; j < r; j++) for (let i = 0; i < M; i++) for (const q of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]) V(q[0], q[1]); });
  /* the lace layer */
  g.laceT = laceTex(o.lace, o.laceHi); g.lace = mk(m => { m.mode = 3; m.id = 231; const W = hx('white'), M = 96, P = (u, y, l) => { const p = torsoP(u*2*PI, max(96.6,y), l, 0); p[1] = y; return p; };
    for (let j = 0; j < 4; j++) for (let i = 0; i < M; i++) { const y0 = 96.6+j*1.55, y1 = y0+1.55, v = y => (y-96.6)/6.2*.5, q = [[i/M,y0],[(i+1)/M,y0],[(i+1)/M,y1],[i/M,y0],[(i+1)/M,y1],[i/M,y1]]; for (const s of q) { const p = P(s[0], s[1], .5), a = s[0]*2*PI; m.v(p, norm([sin(a),.1,cos(a)]), W, [s[0], v(s[1])]); } }
    const nx = 20, ny = 14, X = u => mix(-9.6, 9.6, u), Yb = v => mix(110.2, 125.4, v); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const s of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]) { const u = s[0]/nx, v = s[1]/ny, x = X(u), y = Yb(v), z = zAt(x, y)+.5, dx = zAt(x+.4,y)-zAt(x-.4,y), dy = zAt(x,min(132,y+.4))-zAt(x,y-.4); m.v([x,y,z], norm([-dx/.8,-dy/.8,1]), W, [u*.5, .5+v*.5]); } });
  g.torso = new Mesh(); g.torso = mk(m => m.ball(0, 124, 0, .1, .1, .1, 4, 3, 'skin')); g.hem = waist(201, WAIST_SKIN, 'skin', {zk:.745});
  /* soft retro shorts: elastic waist, white piping round the legs and up the sides */
  const S0 = hx(o.trou), Sd = dim(o.trou), wh = hx('#fff8ea');
  g.hip = mk(m => { m.id = 251; m.ny = .3; m.lathe(HIP_P, 34, o.trou, .72); m.ny = 1; m.mode = 5; for (const a of [1.5,-1.5]) m.stripe(HIP_P.slice(3,9), a, .75, wh, .72); m.mode = 0; m.id = 228; m.lathe([[13.2,88.8],[13.4,90.2],[13,92.4],[11.9,94],[10.7,94.6]], 34, o.trou, .75); m.mode = 5; for (let i = 0; i < 34; i++) { const a = i/34*2*PI, Q = (r, y, d) => [sin(a+d)*r, y, cos(a+d)*r*.75]; m.quad(Q(13.55,89.8,-.016),Q(13.55,89.8,.016),Q(13.15,92.5,.012),Q(13.15,92.5,-.012), Sd, null, [sin(a),0,cos(a)]); } m.mode = 0; });
  const TH = crv([[5.4,-.25],[9.2,-.16],[11.5,-.02],[12.5,.12],[12.9,.26],[13,.38]]), TW = {fn:folds([[.22,.05,.6,.9,.04,.25],[.30,-.05,-.8,.9,.035,.22]])}, sL = legSkin('skin', .38); sL.sk = 1;
  g.legs = [sL, mk(m => { m.id = 226; limb(m, TH, -.25, .38, {c:S0, lip:1, n:36, fn:TW.fn}); hoopy(m, TH, .335, .372, wh, TW); for (const a of [PI/2,-PI/2]) seam(m, TH, a, .75, -.05, .37, wh, TW); }),
    mk(m => { const K = crv([[5.35,1.69],[5.0,1.78],[4.6,1.9],[4.7,2.05]]), F = {fn:(a, t) => .24*sin(t*170)*sst(1.72, 1.78, t)}; m.id = 229; limb(m, K, 1.68, 2.06, {c:o.sock, fn:F.fn, rows:44}); hoopy(m, K, 1.70, 1.712, o.trou, F); hoopy(m, K, 1.725, 1.737, o.trou, F); })];
  g.shoe = mk(m => { m.id = 228; m.ball(0, 3.7, 3, 4.5, 3.7, 7.9, 18, 10, o.sock); m.ball(0, 5, -2.6, 4, 4.8, 4.5, 16, 9, o.sock); m.mode = 5; m.mode = 0; });
}

/* the torso sheet: a = angle round, y = height, l = how far off the surface. Behind: a shallow line down the spine, the shoulder blades, and cloth folds at the waist when f is 1 */
const TFOLD = folds([[100.6,1.6,1.75,.7,.7,.30],[103.4,2.2,1.9,.7,.75,.26],[100.6,-1.6,-1.75,.7,.7,.30],[103.4,-2.2,-1.9,.7,.75,.26],[101.4,.5,PI,.8,.7,.22],[106.4,2.4,2.3,.6,.9,.2],[106.4,-2.4,-2.3,.6,.9,.2]]);
const torsoP = (a, y, l, f) => { const R = chestR(y)+(l || 0)+(f ? TFOLD(a, y) : 0), x = sin(a)*R, c = cos(a); let z = c*R*.74+(c > 0 ? chestB(x, y)*min(1, c*2.4) : 0); if (c < 0) { const k = min(1, -c*2.2)*sst(96.4, 100, y)*sst(131.5, 127, y); z += k*(.75*bump(x, 1.5)-.80*bump(abs(x)-6.6, 2.5)*bump(y-119.5, 5.2)+.35*bump(abs(x)-7.4, 2.2)*bump(y-112.4, 2.2)); } if (c > 0) z += min(1, c*2)*(-.42*bump(x, 1.1)*sst(96.6, 98.4, y)*sst(109, 105.5, y)+.34*bump(abs(x)-3.6, 2)*sst(96.4, 99, y)*sst(108, 104, y)-.40*bump(y-104.4-abs(x)*-.28, 1.3)*bump(abs(x)-6, 3)); return [x, y, z]; };
const TN = 64, TY = 42, torsoY = j => 96.4+36.2*j/TY;
function torsoMesh(m) { m.id = 231; m.net(TY, TN, (i, j) => torsoP(i/TN*2*PI, torsoY(j), 0, 1), {c:(i, j) => torsoY(j) > 129.6 ? 'white' : 'teal', id:(i, j) => torsoY(j) > 129.6 ? 249 : 231, oc:p => .5*sst(98.2, 96.6, p[1])+under(p)}); collar(m, 'white', 249); }
/* a round knitted neckband that the neck comes up through */
function collar(m, c, id) { m.id = id || 234; m.net(8, 40, (i, j) => { const a = i/40*2*PI, q = [[8.3,130.7],[8.15,131.8],[7.6,133],[6.9,133.9],[6.25,134.3],[5.85,134],[5.7,133.2],[5.7,132],[5.7,130.5]][j]; return [sin(a)*q[0], q[1]-(cos(a) > 0 ? cos(a)*.9 : 0), cos(a)*q[0]*.80-.3]; }, {c, oc:(p, i, j) => j > 4 ? .9 : 0}); }
function jacket(m, o) { torsoMesh(m); const shade = hx('teal').map((c, i) => c*[.70,.70,.80][i]);
    const strip = (id, c, y0, y1, n, wd, lift, glow) => { m.id = id; if (glow) m.mode = 1; for (let i = 0; i < n; i++) { const a = mix(y0,y1,i/n), b = mix(y0,y1,(i+1)/n), u = wd(a), v = wd(b), Z = (x, y) => (y < 97.4 ? 8.6 : zAt(x, y))+lift; m.quad([.6-u,a,Z(.6-u,a)],[.6+u,a,Z(.6+u,a)],[.6+v,b,Z(.6+v,b)],[.6-v,b,Z(.6-v,b)], c, null, [0,.15,1]); } m.mode = 0; };
    strip(232, 'cream', 97, 118.4, 14, () => .85, .45, o.glow); strip(249, 'white', 118.4, 131, 10, y => .2+(y-118.4)*.36, .8); m.id = 233; m.box(.6, 114.2, zAt(.6,116)+.7, 1.9, 3.8, .9, 'gold');
    m.id = 234; for (const d of [-1,1]) m.rope([[.6+d*7.2,136,-2],[.6+d*8,134,4],[.6+d*6.4,127.6,zAt(6.4,127.6)+.7],[.6+d*3.4,122,zAt(3.4,122)+.9],[.6+d*1.5,118.4,zAt(1.5,118.4)+.9]], 2, 1.1, 12, 'tealHi'); m.id = 235; m.ball(-9.2, 121.4, zAt(9.2,121.4)+.3, 1.7, 1.7, 1, 8, 5, 'red');
    m.mode = 0; if (o.scarf) { m.id = 248; m.lathe([[5,129],[9.4,130],[10.4,133.6],[8.4,137],[5,137]], 14, 'scarf', .95); m.id = 249; m.rope([[5,132,8],[6.4,125,zAt(6.4,125)+2],[7,117,zAt(7,117)+2.2],[7.2,110,zAt(7.2,112)+2]], 3, 3.3, 7, 'scarf'); }
    if (o.tails) { m.id = 248; for (const d of [-1,1]) m.quad([d*2,94,-8],[d*13,94,-5],[d*12,52,-13],[d*7,46,-14],'teal',null,[d*.5,0,.6]); m.id = 249; for (const d of [-1,1]) m.quad([.6,127,12.6],[.6+d*5,129.4,12.6],[.6+d*5,124.6,13],[.6,127,12.6],'red',null,[0,0,1]); } }
const WEAR = {};
function wear(name) {
  if (!OUTFITS[name]) name = 'track';
  if (WEAR[name]) return WEAR[name];
  const g = WEAR[name] = {}, o = SUB = OUTFITS[name];
  try {
    if (name === 'base') { baseWear(g); return g; }
    if (o.swim) { swimWear(g, o); return g; }
    if (o.lounge) { loungeWear(g, o); return g; }

    if (o.skirt) { const c = hx('skirt'), c2 = hx('tealSh'); g.tubes = [{top:94, hem:38, R:y => lin(SKR, y)+max(0, 72-y)*.12, zk:.80, n:36, rows:10, id:252, legs:1, soft:.8, col:(i, j) => j === 9 ? c2 : c, buf:{b:gl.createBuffer(), n:0}}]; }
    g.hem = waist(230, BAND, 'tealSh', {zk:.77, col:(i, j) => o.skirt ? 'tealSh' : i === 0 && j > 1 ? 'cream' : 'tealSh'});
    g.torso = mk(m => jacket(m, o));
    g.hip = mk(m => { const hp = HIP_P; hipMesh(m, 251, 'trou'); if (!o.skirt) { m.mode = o.glow ? 1 : 5; for (const a of [1.3,-1.3]) m.stripe(hp.slice(4,9), a, .95, 'plumLt', .72); m.mode = 0; } m.id = 229; m.lathe([[13.6,88.6],[13.5,89.4],[12.6,91.2],[11.6,92.6]], 56, 'plumLt', .75); m.id = 233; m.box(.4, 88.3, 9.8, 2.6, 2.8, 1, 'gold'); m.id = 251;
      m.mode = 5; const tsh = hx('trou').map((c, i) => c*[.66,.62,.74][i]); if (!o.skirt) { for (const d of [-1,1]) m.rope([[d*8.4,89.6,9.6],[d*10.4,85.6,10.9],[d*13.8,81,10.6],[d*17.2,79.6,7.4]], .55, .45, 4, 'plumLt'); m.rope([[.2,89.6,11],[.4,82,13.8],[0,75,14.9],[0,70,13.7]], .4, .35, 4, tsh); /* crease where thigh meets hip, and a drag line below it */ for (const d of [-1,1]) { m.rope([[d*4.4,70.4,13.9],[d*7.6,73,14],[d*11,75.2,13],[d*14.4,77,11]], .5, .25, 4, tsh);; } }
      m.mode = 0; });
    const mode = m => { m.mode = o.glow ? 1 : 5; }, two = (as, wd, c) => (m, Rf, a, b, q) => { mode(m); for (const s of as) seam(m, Rf, s, wd, a, b, c, q); m.mode = 0; }, S1 = sleeve(CUF, 'teal', 1.86, sleeveF, two([-.34,.34], .72, 'cream')), up = crv([[5,1.08],[4.9,1.16]]);
    g.sho = [S1[0]]; g.armL = [S1[1], cuff([[3.6,1.78],[4.05,1.83],[4,1.92],[3.75,1.985]], 'tealSh'), armSkin(false, 1.97)];
    g.armR = [mk(m => { m.id = 236; limb(m, CUF, .5, 1.04, {c:'teal', fn:sleeveF}); two([-.34,.34], .72, 'cream')(m, CUF, .6, .93, {fn:sleeveF}); }), cuff([[4.7,.9],[5.4,.96],[5.5,1.06],[5.2,1.15],[4.75,1.22]], 'tealSh'), armSkin(true, 1.21)];
    const TR = crv([[5.4,-.25],[9.4,-.16],[11.5,-.02],[12.1,.14],[11.7,.32],[10,.58],[8.1,.84],[7.6,1],[7.8,1.14],[7.6,1.36],[6.7,1.62],[7.1,1.84],[8.2,2.0],[8.5,2.07]]);
    g.legs = [mk(m => { m.id = 226; limb(m, TR, -.25, 2.07, {c:'trou', fn:legFold, lip:1, ny:.6, n:34, rows:104}); two([PI/2,-PI/2], .9, 'plumLt')(m, TR, -.1, 2.065, {fn:legFold}); hoopy(m, TR, 2.03, 2.037, dim('trou'), {fn:legFold, l:.08}); })];
    if (o.skirt) g.legs.push(Object.assign(legSkin('skin', 1.6), {sk:1}));
    g.shoe = mk(m => trainer(m, {sole:'cream', up:'white', stripe:'red', lace:'red', trim:'greyHi'}));
  } finally { SUB = {}; }
  return g;
}
/* ---------- mix and match: S.set.outfit 'custom' + S.set.look ---------- */
const O_ = t => t.split('|').map(q => { const [id, name] = q.split(':'); return {id, name}; });
const WARDROBE = {
  top:O_('tee:Tee|band:Band tee|stripe:Striped tee|turtle:Turtleneck|shirt:Button shirt|track:Track jacket|hoodie:Hoodie|denim:Denim jacket|cardigan:Cardigan|puffer:Puffer jacket|bib:Pinafore bib over a tee|tiedye:Tie-dye tee'),
  topLen:O_('waist:Waist|hip:Hip|long:Long'), sleeve:O_('short:Short|elbow:Elbow|full:Full'),
  bottom:O_('track:Track trousers|wide:Wide jeans|straight:Straight jeans|cargo:Cargos|jogger:Joggers|dungarees:Dungarees|shorts:Shorts|pleated:Pleated skirt|denimskirt:Denim skirt|aline:A-line skirt|slip:Slip skirt'),
  bottomLen:O_('full:Full length|cropped:Cropped|midthigh:Mid-thigh|aboveknee:Above the knee|knee:Knee|midi:Midi|maxi:Maxi'),
  legs:O_('bare:Bare legs|tights:Tights|dots:Patterned tights|socks:Knee socks|leggings:Leggings'),
  shoes:O_('trainers:Trainers|hightops:High tops|platforms:Platform trainers|boots:Ankle boots|tallboots:Tall boots|loafers:Loafers|sliders:Pool sliders'),
  extra:O_('none:None|scarf:Scarf|beanie:Beanie|bucket:Bucket hat|bow:Hair bow|shades:Sunglasses on head|flowers:Flower crown|tote:Tote bag|beltbag:Belt bag'),
  colours:[['cream','Cream','#f7e6bd'],['ink','Ink','#2a2448'],['plum','Plum','#53407e'],['lilac','Lilac','#b9a8ea'],['teal','Teal','#1fa09a'],['green','Green','#3f9e58'],['mint','Mint','#8fdcb4'],['denim','Denim','#3f6ea8'],['sky','Sky','#74b4ff'],['mustard','Mustard','#e39f2c'],['rust','Rust','#c9502f'],['red','Red','#e2482d'],['pink','Pink','#f26d9b'],['brown','Brown','#7a4a34']].map(c => ({id:c[0], name:c[1], hex:c[2]}))
};
const TROUS = ['track','wide','straight','cargo','jogger','dungarees'], SKIRT = ['pleated','denimskirt','aline','slip'], THIN = ['tee','band','stripe','turtle','shirt','bib','tiedye'];
const LOOK0 = {top:'tee', topLen:'waist', sleeve:'short', bottom:'straight', bottomLen:'full', legs:'bare', shoes:'trainers', extra:'none', c1:'mustard', c2:'denim', c3:'red'};
function lookFits(look) { const o = Object.assign({}, look && typeof look === 'object' ? look : {}), L = {}; for (const k in LOOK0) { const list = WARDROBE[k[0] === 'c' ? 'colours' : k]; L[k] = list.some(q => q.id === o[k]) ? o[k] : LOOK0[k]; }
  const one = (k, ok, d) => { if (!ok.includes(L[k])) L[k] = d; };
  if (L.bottom === 'dungarees') one('top', THIN, 'tee');
  if (L.top === 'bib' || L.bottom === 'dungarees') L.topLen = 'waist'; if (L.top === 'track' || L.top === 'denim') one('topLen', ['waist','hip'], 'hip');
  if (L.top === 'puffer') L.sleeve = 'full'; else if (!THIN.includes(L.top)) one('sleeve', ['elbow','full'], 'full');
  if (TROUS.includes(L.bottom)) one('bottomLen', ['full','cropped'], 'full'); else if (L.bottom === 'shorts') one('bottomLen', ['midthigh','knee'], L.bottomLen === 'aboveknee' ? 'midthigh' : 'knee'); else one('bottomLen', ['aboveknee','knee','midi','maxi'], L.bottomLen === 'midthigh' ? 'aboveknee' : L.bottomLen === 'full' ? 'maxi' : 'midi');
  if (L.bottomLen === 'full') { L.legs = 'bare'; if (L.shoes === 'tallboots') L.shoes = 'boots'; } if (L.topLen === 'long' && ['midthigh','aboveknee'].includes(L.bottomLen)) L.topLen = 'hip';
  return L; }
const mixc = (c, w, k) => hx(c).map((v, i) => mix(v, hx(w)[i], k)), dim = c => hx(c).map((v, i) => v*[.72,.66,.80][i]), lum = c => { c = hx(c); return c[0]*.3+c[1]*.6+c[2]*.1; };
const lin = (T, y) => { if (y >= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (y >= T[i][0]) return mix(T[i][1], T[i-1][1], (y-T[i][0])/(T[i-1][0]-T[i][0])); return T[T.length-1][1]; };
const SKR = [[94,10.8],[91,12.8],[85,18.8],[78,21.6],[72,22.2]], TOPR = [[99,10.2],[96,11.2],[91,14.2],[85,19.4],[79,21.8],[72,22.4]];
const thS = [[8.4,-.16],[10.6,-.02],[11.1,.12],[10.6,.32],[8.7,.6],[6.7,.88],[6.1,1]], shS = [[6.1,0],[6,.1],[6.6,.28],[6,.46],[4.4,.74],[3.6,.92],[3.8,1.02]];
const LK = {};
function wearLook(raw) {
  const L = lookFits(raw), key = Object.values(L).join(); if (LK[key]) return LK[key]; const ks = Object.keys(LK); if (ks.length > 23) { const g0 = LK[ks[0]]; for (const k in g0) for (const q of Array.isArray(g0[k]) && k !== 'tubes' ? g0[k] : [g0[k]]) if (q && q.b) gl.deleteBuffer(q.b); (g0.tubes || []).forEach(q => gl.deleteBuffer(q.buf.b)); delete LK[ks[0]]; }
  const g = LK[key] = {tubes:[]}, hexOf = id => WARDROBE.colours.find(c => c.id === id).hex, c1 = hexOf(L.c1), c2 = hexOf(L.c2), c3 = hexOf(L.c3), jeans = ['wide','straight','dungarees','denimskirt'].includes(L.bottom);
  const line1 = lum(c1) > .62 ? '#53407e' : '#fff8ea', line2 = L.bottom === 'track' ? (lum(c2) > .62 ? '#53407e' : '#f7e6bd') : jeans ? (lum(c2) > .6 ? '#c4851c' : '#e8b04a') : dim(c2), bib = L.top === 'bib' || L.bottom === 'dungarees';
  const bodyC = L.top === 'bib' ? '#fff8ea' : c1, bodyHi = mixc(bodyC, '#fff8ea', .3), bodySh = dim(bodyC); SUB = {teal:bodyC, tealHi:bodyHi, tealSh:bodySh, cream:line1, trou:c2, plumLt:line2};
  const dots = (m, T, at) => { if (L.legs !== 'dots') return; m.mode = 5; at.forEach((t, j) => { for (let i = 0; i < 6; i++) { const a = (i+(j%2)*.5)/6*2*PI, R = prof(T, t)+.35, h = .035, w = 1.1/R, Q = (da, dt) => [sin(a+da)*R, t+dt, cos(a+da)*R]; m.quad(Q(-w,0), Q(0,-h), Q(w,0), Q(0,h), '#b9a8ea', null, [sin(a),0,cos(a)]); } }); m.mode = 0; };
  try {
    // ---- top ----
    const open = L.top === 'track' || L.top === 'denim', long = L.topLen !== 'waist';
    if (L.top === 'puffer') PAD = y => 1.5+.8*abs(sin((y-96.4)/5.4*PI*.55)) - (y > 127 ? (y-127)*.12 : 0);
    if (L.top === 'track') { SUB.white = '#fff8ea'; g.torso = mk(m => jacket(m, {})); }
    else g.torso = mk(m => { SUB.white = L.top === 'denim' || L.top === 'cardigan' ? '#fff8ea' : bodyC; torsoMesh(m); const sh = dim(bodyC), P = (x, y, l) => [x, y, zAt(x, y)+(l || 0)], fn = v => typeof v === 'function' ? v : () => v;
      const patch = (id, c, x0, x1, y0, y1, l, nx, ny) => { m.id = id; const A = fn(x0), B = fn(x1); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = mix(y0,y1,j/ny), b = mix(y0,y1,(j+1)/ny), X = (y, u) => mix(A(y),B(y),u/nx); m.quad(P(X(a,i),a,l), P(X(a,i+1),a,l), P(X(b,i+1),b,l), P(X(b,i),b,l), c, null, norm([X(a,i+.5)*.05,.12,1])); } };
      const under2 = () => { m.id = 231; m.mode = 5; for (const d of [-1,1]) { if (!bib) m.rope([P(d*8.8,106.4,.15),P(d*7.6,103,.15),P(d*5.6,99.6,.15)], .5, .4, 4, sh); } m.mode = 0; };
      const band = (y, h, l, c) => { const n = TN, Q = (k, yy) => { const p = torsoP(k/n*2*PI, yy, l, 1); if (cos(k/n*2*PI) > 0) p[2] += .1; return p; }, s = max(1, round(h/.7)); m.id = 231; m.mode = 5; for (let j = 0; j < s; j++) for (let i = 0; i < n; i++) { const A = y+h*j/s, B = y+h*(j+1)/s, a = (i+.5)/n*2*PI; m.quad(Q(i,A),Q(i+1,A),Q(i+1,B),Q(i,B), c); } m.mode = 0; };
      const crew = c => collar(m, c);
      if (L.top !== 'puffer') under2();
      if (['tee','band','stripe','bib','tiedye'].includes(L.top)) crew(L.top === 'band' ? line1 : bodySh);
      if (L.top === 'stripe') for (let y = 98.5; y < 129; y += 5) band(y, 2, .35, line1);
      if (L.top === 'tiedye') { const n = 88, C5 = ['#f26d9b','#ffcf5e','#4fc9bd','#b9a8ea','#ff8f4a'], Q = (k, yy) => { const p = torsoP(k/n*2*PI, yy, .3, 1); if (cos(k/n*2*PI) > 0) p[2] += .1; return p; }; m.id = 231; m.mode = 5; for (let y = 97; y < 131; y += .85) for (let i = 0; i < n; i++) { const p = Q(i+.5, y+.4), d = Math.hypot(p[0]+2, (y-112)*1.05), a = Math.atan2(y-112, p[0]+2), v = floor((d*.30+a*5/(2*PI)*1+(p[2] < 0 ? 2 : 0))+50); m.quad(Q(i,y),Q(i+1,y),Q(i+1,y+.87),Q(i,y+.87), C5[v%5]); } m.mode = 0; }
      if (L.top === 'puffer') for (let y = 101.6; y < 128; y += 6.2) band(y, .8, .4, sh);
      if (L.top === 'band') { const art = ['..aaaaa..','.a.....a.','a..bbb..a','..b...b..','....c....','....c....','...ccc...','..c.c.c..'], cc = {a:'#ffcf5e', b:'#f26d9b', c:line1}; m.mode = 5; art.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') { const x = (i-4.5)*1.45, y = 122-j*1.6; patch(231, cc[ch], x, x+1.45, y-1.6, y, .4, 1, 1); } })); m.mode = 0; }
      if (L.top === 'turtle') { m.id = 234; m.lathe([[8.6,130.8],[7.6,132.6],[6.6,134],[6.2,135.6],[6.35,137.6],[6.1,138.8],[5.5,139.1],[5.1,138.2],[5.1,135]], 40, 'teal', .85); m.mode = 5; m.lathe([[6.42,135.2],[6.42,135.7]], 40, sh, .85); m.mode = 0; }
      if (L.top === 'shirt') { patch(232, bodyHi, -1, 2.2, 97, 131, .4, 2, 10); m.id = 233; for (let y = 100; y < 130; y += 6) m.ball(.6, y, zAt(.6,y)+.6, .8, .8, .5, 6, 4, '#fff8ea'); m.id = 234; for (const d of [-1,1]) m.quad([.6,131.4,zAt(0,131.4)+1.6],[.6+d*6.6,127.4,zAt(6.6,127.4)+1.5],[.6+d*8.6,132.6,4.4],[.6+d*6.4,135.4,1.6], bodyHi, null, [d*.3,.3,.9]); m.push(T(0,134,-1)); m.lathe([[7.8,-2],[6.9,1.6],[6.2,1.9],[5.8,1]], 36, bodyHi, .84); m.pop(); patch(235, bodyHi, 5, 10, 117.6, 123, .5, 3, 3); }
      if (L.top === 'hoodie') { m.id = 234; m.lathe(SM([[7,128.6],[10.6,130],[12,133],[10.6,136.6],[7.6,137],[6.2,133.6]]), 36, 'tealHi', .92); m.id = 232; for (const [x, y1] of [[-3.3,115],[3.9,117]]) { const q = []; for (let i = 0; i <= 10; i++) { const y = mix(128, y1, i/10); q.push(P(x, y, 1.15+.6*bump(y-128, 2))); } m.rope(q, .7, .7, 7, line1); } patch(233, 'teal', y => -9.4+max(0,y-102)*.6, y => 9.4-max(0,y-102)*.6, 99.6, 107.6, 1.15, 18, 12); }
      if (L.top === 'denim') { patch(249, '#fff8ea', y => .6-(y-108)*.2-1, y => .6+(y-108)*.2+1, 104, 131.6, .5, 4, 10); m.id = 234; for (const d of [-1,1]) { m.rope([[.6+d*7.4,135.6,-2],[.6+d*8.6,133,5],[.6+d*7.2,126,zAt(7.2,126)+1],[.6+d*3,112,zAt(3,112)+.9],[.6+d*1.2,97.6,zAt(1.2,97.6)+.6]], 2.2, .9, 6, 'tealHi'); patch(235, 'tealHi', d > 0 ? 7 : -11.4, d > 0 ? 11.4 : -7, 116, 121.4, .5, 3, 2); m.id = 233; m.ball(d*9.2, 120, zAt(9.2,120)+.8, .8, .8, .5, 6, 4, 'gold'); } }
      if (L.top === 'cardigan') { const e = y => max(0, y-110)*.30; patch(249, '#fff8ea', y => .6-e(y)-.4, y => .6+e(y)+.4, 108, 131.6, .45, 4, 8); m.id = 234; for (const d of [-1,1]) m.rope([[.6+d*7,135.4,-2],[.6+d*7.6,132,5],[.6+d*(e(124)+.4),124,zAt(e(124),124)+.9],[.6+d*(e(116)+.4),116,zAt(e(116),116)+.9],[.6+d*.4,109.6,zAt(.4,109.6)+.8]], 1.5, 1.2, 6, 'tealSh'); patch(232, 'tealSh', -.8, 2, 97, 110, .5, 2, 5); m.id = 233; for (const y of [99,103.5,108]) m.ball(.6, y, zAt(.6,y)+1, 1, 1, .6, 7, 4, 'gold'); }
      if (L.top === 'puffer') { m.id = 234; m.lathe(SM([[9,130],[10.6,132],[10.8,135],[9.4,138.4],[7.4,138.4],[6.4,134]]), 36, 'tealHi', .92); patch(232, line1, -.2, 1.4, 97, 131, .6, 1, 14); }
      if (bib) { const hw = y => 9.2-(y-97)*.12; patch(247, c2, y => -hw(y), hw, 97, 117.4, 1, 8, 8); patch(248, dim(c2), -3.6, 4, 108.6, 114.4, 1.5, 4, 2); m.id = 246; for (const d of [-1,1]) { m.rope([P(d*6,116,1.6),P(d*7.4,122,1.5),P(d*8.8,128,1.4),[d*9.6,133,1.4],[d*9,130,-7.6],[d*7,122,-12],[d*4,108,-10.6],[d*3,97,-8.4]], 1.5, 1.5, 5, c2); m.ball(d*6, 116, zAt(6,116)+2.6, 1.3, 1.3, .7, 7, 4, 'gold'); } }
    });
    if (!long) { const band = open || ['hoodie','cardigan','puffer'].includes(L.top); g.hem = band ? waist(230, BAND, 'tealSh', {zk:.77}) : waist(231, WAIST_SKIN, 'teal'); }
    // ---- sleeves ----
    const fat = L.top === 'puffer' ? 1.9 : L.top === 'hoodie' || L.top === 'cardigan' ? .5 : 0, puff = L.top === 'puffer' ? t => .42*abs(sin((t+.06)*PI*4.2)) : () => 0, Rf = t => CUF(t)+fat*sst(-1, -.3, t)+puff(t), sF = fat > 1 ? null : sleeveF;
    const deco = (m, R1, a, b, q) => { if (L.top === 'track') for (const s of [-.34,.34]) seam(m, R1, s, .72, a, b, 'cream', q); if (L.top === 'stripe') for (let t = .10; t < b; t += .2) if (t > a) hoopy(m, R1, t, min(b, t+.09), line1, q); };
    if (L.sleeve === 'short') { const S0 = crv([[4.3,-1],[5.3,-.5],[6.2,-.1],[6.45,.06],[6.5,.2],[6.3,.46]]), W = {sh:1, fn:folds([[.18,.07,.3,.9,.035,.24],[.32,-.07,-.6,.9,.035,.22],[.36,.05,1.6,.7,.03,.24]])}; g.sho = [shoSkin(.46), mk(m => { m.id = 236; limb(m, S0, -1, .46, {c:'teal', lip:1, sh:1, fn:W.fn}); if (L.top === 'stripe') deco(m, S0, -.1, .4, W); hoopy(m, S0, .405, .445, L.top === 'band' ? line1 : 'tealSh', W); })]; }
    const bareArms = h => { g.armL = [armSkin(false, h)]; g.armR = [armSkin(true, h)]; };
    if (L.sleeve === 'short') bareArms(.46);
    else { const el = L.sleeve === 'elbow', S1 = sleeve(Rf, 'teal', el ? 1.1 : 1.86, sF, deco); g.sho = [S1[0]]; if (el) { bareArms(1.22); const c = cuff([[4.8+fat,.94],[5.35+fat,1],[5.4+fat,1.1],[5.1+fat*.9,1.2]], THIN.includes(L.top) ? bodyHi : 'tealSh'); g.armL.push(S1[1], c); g.armR.push(S1[1], c); }
      else { const c = cuff([[3.6+fat*.5,1.78],[4.05+fat*.6,1.83],[4+fat*.5,1.92],[3.75+fat*.3,1.985]], L.top === 'shirt' ? bodyHi : THIN.includes(L.top) ? 'teal' : 'tealSh'); g.armL = g.armR = [S1[1], c, armSkin(false, 1.97)]; } }
    PAD = null;
    // ---- legs under everything; skirts always have opaque shorts beneath ----
    const skirt = SKIRT.includes(L.bottom), shorts = L.bottom === 'shorts', full = !skirt && !shorts && L.bottomLen === 'full', legC = {bare:'skin', socks:'skin', tights:'#43345f', dots:'#43345f', leggings:'#2a2448'}[L.legs], tsh = dim(c2);
    g.legs = []; const lh = skirt ? 1.5 : shorts ? (L.bottomLen === 'midthigh' ? .5 : .86) : 1.66;
    if (!full) { const lm = legSkin(legC, lh, m => { m.id = 230; if (L.legs === 'dots') { m.mode = 5; [.42,.58,.74,.9,1.12,1.28,1.44,1.6,1.76].forEach((t, j) => { for (let i = 0; i < 6; i++) { const a = (i+(j%2)*.5)/6*2*PI, r = LEG(t)+legF(a, t)+.3, w1 = 1.1/r, Q = (da, dt) => [sin(a+da)*r, t+dt, cos(a+da)*r]; m.quad(Q(-w1,0), Q(0,-.035), Q(w1,0), Q(0,.035), '#b9a8ea', null, [sin(a),0,cos(a)]); } }); m.mode = 0; }
        if (L.legs === 'leggings') { m.id = 229; limb(m, t => LEG(t)+.16, 1.80, 1.88, {c:legC, fn:legF, lip:1, rows:5}); m.id = 204; limb(m, t => LEG(t)+.05, 1.84, 2.07, {c:'skin', fn:legF, rows:14, n:34, ny:.7}); }
        if (L.legs === 'socks') { const SO = crv([[6.3,1.09],[7,1.13],[7,1.28],[6.4,1.46],[4.9,1.74],[4.05,1.9],[4,2.07]]), q = {fn:(a, t) => legF(a, t)*.8+.12*bump(t-1.97, .012)+.12*bump(t-1.92, .012)}; m.id = 230; limb(m, SO, 1.09, 2.07, {c:'#fff8ea', fn:q.fn, n:34, rows:46}); hoopy(m, SO, 1.16, 1.19, c3, q); hoopy(m, SO, 1.22, 1.25, c3, q); } }); lm.sk = L.legs === 'bare' || L.legs === 'socks' ? 1 : 0; g.legs.push(lm);
      if (skirt) { const U = crv([[5,-.24],[8.8,-.17],[11,-.02],[11.6,.14],[11.5,.34]]); g.legs.push(mk(m => { m.id = 226; limb(m, U, -.24, .34, {c:'#2a2448', lip:1}); })); } }
    // ---- bottom ----
    g.hip = mk(m => { const hp = HIP_P; hipMesh(m, 251, skirt ? '#2a2448' : 'trou'); m.id = 228; m.lathe(!long && (open || ['hoodie','cardigan','puffer'].includes(L.top)) ? [[13.6,88.6],[13.5,89.4],[12.6,91.2],[11.6,92.6]] : [[12.7,90.2],[12.75,91.2],[11.6,94],[10.9,95],[10,95.1]], 56, skirt || L.bottom === 'jogger' ? tsh : L.bottom === 'track' ? 'plumLt' : mixc(c2, '#fff8ea', .16), .76); if (skirt) return;
      m.id = 251; m.mode = 5; if (L.bottom === 'track') for (const a of [1.3,-1.3]) m.stripe(hp.slice(4,9), a, .95, 'plumLt', .72); for (const d of [-1,1]) { m.rope([[d*8.4,89.6,9.6],[d*10.4,85.6,10.9],[d*13.8,81,10.6],[d*17.2,79.6,7.4]], .5, .4, 4, 'plumLt'); m.rope([[d*4.4,70.4,13.9],[d*7.6,73,14],[d*11,75.2,13],[d*14.4,77,11]], .5, .25, 4, tsh); } m.rope([[.2,89.6,11],[.4,82,13.8],[0,75,14.9],[0,70,13.7]], .4, .35, 4, tsh); m.mode = 0; m.id = 233; if (L.bottom === 'jogger') { for (const d of [-1,1]) m.rope([[d*.8,91.6,9.8],[d*2.4,86,12.6],[d*2.2,81,14.4]], .6, .6, 5, '#fff8ea'); } else m.ball(.3, 92, 9.8, 1.2, 1.2, .7, 7, 4, 'gold'); });
    if (!skirt) { const wide = L.bottom === 'wide', loose = L.bottom === 'cargo' ? 1 : wide ? .9 : L.bottom === 'jogger' ? .5 : 0, turnC = mixc(c2, '#fff8ea', .25);
      const lo = wide ? [[10,1.18],[10.2,1.45],[10.4,1.7],[10.8,1.9],[11.3,2.09]] : L.bottom === 'jogger' ? [[8.7,1.18],[8,1.5],[6.8,1.76],[5.5,1.88]] : L.bottom === 'cargo' ? [[9.6,1.18],[8.8,1.5],[8.2,1.75],[8.2,1.92],[8.8,2.07]] : L.bottom === 'track' ? [[7.8,1.16],[7.6,1.36],[6.7,1.62],[7.1,1.84],[8.2,2],[8.5,2.07]] : [[7.7,1.18],[7.4,1.4],[6.95,1.68],[7,1.88],[7.4,2.06]];
      const TR = crv(shorts ? [[5.4,-.25],[9.4,-.16],[11.5,-.02],[12.3,.14],[12.5,.32],[12.3,.5],[11.2,.7],[10.2,.86]] : [[5.4,-.25],[9.4,-.16],[11.5,-.02],[12.1+loose*.3,.14],[11.7+loose*.6,.32],[10+loose*1.5,.58],[8.1+loose*1.9,.84],[7.6+loose*2,1],...lo]), jog = L.bottom === 'jogger', end = shorts ? lh : full ? lo[lo.length-1][1] : 1.66, fn = shorts ? folds([[.12,.12,.7,.6,.035,.22],[.24,-.10,-.6,.7,.04,.24],[lh-.14,.05,2,.9,.03,.26],[lh-.1,-.05,-.4,.9,.03,.26]]) : legFold, q = {fn};
      g.legs.push(mk(m => { m.id = 226; limb(m, TR, -.25, end, {c:'trou', fn, lip:1, ny:.6, n:36, rows:shorts ? 0 : full ? 104 : 84}); const e = end-.005;
        if (L.bottom === 'track') for (const a of [PI/2,-PI/2]) seam(m, TR, a, .9, -.1, e, 'plumLt', q); else if (jeans) for (const a of [PI/2,-PI/2]) seam(m, TR, a, .26, -.1, e, 'plumLt', q); else seam(m, TR, -PI/2, .2, -.1, e, tsh, q);
        if (jeans && full) hoopy(m, TR, end-.045, end-.036, 'plumLt', q); else if (full && !jog) hoopy(m, TR, end-.04, end-.033, tsh, q);
        if (L.bottom === 'cargo') for (const d of [-1,1]) { const a0 = d*PI/2, P = (u, t, l) => { const r = TR(t)+l+.5*(1-Math.pow(abs(u), 4)), g1 = a0+u*4.4/r; return [sin(g1)*r, t, cos(g1)*r]; }, pc = (t0, t1, l, c, nu, nt) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) { const u = -1+2*i/nu, v = u+2/nu, s = mix(t0,t1,j/nt), t = mix(t0,t1,(j+1)/nt), g1 = a0+(u+v)/2*.4; m.quad(P(u,s,l), P(v,s,l), P(v,t,l), P(u,t,l), c, null, [sin(g1),0,cos(g1)]); } for (const u of [-1,1]) m.quad(P(u,t0,l), P(u,t1,l), P(u,t1,-.4), P(u,t0,-.4), tsh); m.quad(P(-1,t1,l), P(1,t1,l), P(1,t1,-.4), P(-1,t1,-.4), tsh); }; m.id = 230; pc(.55, .82, .9, 'trou', 8, 4); pc(.52, .61, 1.4, tsh, 8, 2); }
        const tb = (r, t) => { m.id = 230; limb(m, crv([[r+.35,t-.075],[r+.7,t-.06],[r+.75,t+.012]]), t-.075, t+.012, {c:turnC, lip:1, rows:4, n:36}); };
        if (jog) { m.id = 230; const c = full ? [[5.3,1.85],[5.7,1.88],[5.4,1.99],[5,2.03]] : [[7.9,1.63],[7.7,1.68],[7,1.72]]; limb(m, crv(c), c[0][1], c[c.length-1][1], {c:tsh, lip:1, rows:8, n:36}); } else if (!full) tb(TR(end), end); })); g.legs[g.legs.length-1].lag = full && !jog; }
    else { const hem = {aboveknee:50, knee:40, midi:26, maxi:14}[L.bottomLen], fl = {pleated:.20, denimskirt:.03, aline:.17, slip:.05}[L.bottom], hiC = mixc(c2, '#fff8ea', .18), rows = max(8, round((94-hem)/6)); g.skirtR = y => lin(SKR, y)+max(0, 72-y)*fl;
      g.tubes.push({top:94, hem, R:g.skirtR, zk:.80, n:L.bottom === 'pleated' ? 48 : 44, rows, id:252, pleat:L.bottom === 'pleated' ? .045 : 0, legs:1, col:(i, j) => L.bottom === 'pleated' ? (i%2 ? tsh : c2) : L.bottom === 'denimskirt' ? (j === rows-1 ? hiC : c2) : L.bottom === 'aline' && j === rows-1 ? tsh : c2, btn:L.bottom === 'denimskirt' ? 'gold' : null, soft:{pleated:1, denimskirt:.4, aline:.8, slip:.7}[L.bottom]}); }
    const outR = y => max(lin(TOPR, y), g.skirtR ? g.skirtR(min(94,y))+1.1 : 0)+(L.top === 'puffer' ? 1.6 : 0);
    if (long) { const hem = L.topLen === 'hip' ? 77 : 62, rib = ['track','hoodie','cardigan','puffer','denim'].includes(L.top), rows = L.topLen === 'hip' ? 7 : 11; g.tubes.push({top:99, hem, R:outR, zk:.79, n:36, rows, id:231, legs:L.bottom === 'wide' || L.bottom === 'cargo' ? 1.5 : 1.2, soft:.5, front:L.top === 'track' || L.top === 'puffer' ? line1 : L.top === 'cardigan' ? bodySh : L.top === 'shirt' ? bodyHi : null, col:(i, j) => rib && j === rows-1 ? bodySh : L.top === 'stripe' && j%2 ? line1 : bodyC}); }
    // ---- shoes ----
    const soleOf = sole; g.shoe = mk(m => { const K = L.shoes, tr = ['trainers','platforms','hightops'].includes(K), lift = K === 'platforms' ? 3 : 0, sole = (h, c, k) => { m.push(T(0,0,3)); m.id = 227; m.pop(); soleOf(m, h, c, k); };
      if (tr) { const hi = K === 'hightops', u = hi ? c3 : '#fff8ea'; trainer(m, {lift, sole:'#fff8ea', stripe:c3, up:u, toe:hi ? '#fff8ea' : null, lace:hi ? '#fff8ea' : c3, trim:hi ? c3 : mixc(c3, '#fff8ea', .55), tongue:u}); if (hi) { m.id = 228; m.push(T(0,0,-1.2)); m.lathe([[4.5,6],[4.45,9],[4.5,12],[4.9,14.6],[4.6,15.1],[4,14.6]], 28, c3, 1.08); m.id = 229; m.lathe([[4.95,13.4],[5.1,14.5]], 28, '#fff8ea', 1.08); m.pop(); for (const y of [10.4,12.4]) m.rope([[-2,y-.3,3],[0,y+.3,4],[2,y-.3,3]], .42, .42, 6, '#fff8ea'); } }
      else if (K === 'sliders') { const foot = L.legs === 'socks' ? '#fff8ea' : L.legs === 'leggings' ? 'skin' : legC; sole(2.4, '#2a2448', .92); m.id = 228; if (foot === 'skin' && L.legs !== 'socks') { m.push(T(0,2.1,0)); bareFoot(m, foot); m.pop(); } else { footy(m, crv([[1.2,-6.1],[3.2,-4.6],[3.4,-2],[3.2,1],[4,5],[4.2,7],[3.4,9.6],[1.8,11]]), crv([[4.8,-6.1],[7.6,-4.6],[9.8,-2],[9.2,.6],[7,4],[5.5,7],[4.6,9.6],[3.6,11]]), -6.1, 11, foot, {b:2.2}); m.lathe([[3.7,4,-1],[3.3,7,-1],[3.1,10,-1]], 24, foot); }
        // the strap: one wide band over the top of the foot, down to the sole on both sides
        m.id = 229; const Q = (a, z) => [-cos(a)*5.1, 1.6+Math.pow(sin(a), .8)*(7.3-(z-2)*.32), z]; for (let i = 0; i < 20; i++) { const a = i/20*PI, b = (i+1)/20*PI, h = (a+b)/2; m.quad(Q(a,7.6), Q(b,7.6), Q(b,2), Q(a,2), c3, null, [-cos(h),sin(h),.15]); } }
      else { const lo = K === 'loafers'; sole(lo ? 2.2 : 3.2, '#2a2448', .95); m.id = 228; footy(m, crv([[1.8,-6],[4,-4.4],[4.3,-1],[4.3,3],[4.9,7],[4.3,10.4],[2.2,12.6]]), lo ? crv([[5.6,-6],[7.2,-4.4],[6.9,-1],[6.4,1.6],[7.2,4],[6.2,7],[5,10],[3.6,12.6]]) : crv([[7.6,-6],[9.4,-4.4],[9.8,-1],[9.4,1.6],[8.4,4],[6.9,7],[5.7,10],[4,12.6]]), -6, 12.6, c3, {b:1.4}); if (lo) { const fc = L.legs === 'socks' ? '#fff8ea' : L.legs === 'leggings' ? 'skin' : legC; m.id = fc === 'skin' ? 204 : 230; m.lathe([[3.5,3.4,-1.2],[3.4,5.4,-1.2],[2.95,7,-1.1],[2.85,9,-1]], 24, fc); m.ball(0, 5.4, 1.6, 3, 1.9, 3.4, 16, 8, fc); m.id = 229; m.box(0, 6.6, 5.2, 4.6, 1, 1.8, 'gold', .3); } else { const h = K === 'boots' ? 14.6 : 11; m.push(T(0,0,-1)); m.lathe([[4.5,5],[4.3,8],[4.35,10],[4.75,h-.3],[4.5,h+.1],[4,h-.3]], 28, c3, 1.1); m.pop(); m.id = 229; if (K === 'boots') for (const d of [-1,1]) m.box(d*4.35, 7.4, -1, .7, 6, 3, dim(c3)); } } });
    if (L.shoes === 'tallboots') { const B = crv([[6.7,1.13],[7.6,1.15],[7.45,1.3],[6.9,1.48],[5.6,1.76],[5.1,1.93],[5.6,2.05]]), q = {fn:(a, t) => legF(a, t)*.4+folds([[1.86,.03,.2,1.1,.024,.3],[1.92,-.03,-.3,1.1,.022,.3]])(a, t)}; g.legs.push(mk(m => { m.id = 229; limb(m, B, 1.13, 2.05, {c:c3, fn:q.fn, n:34, rows:52}); hoopy(m, B, 1.15, 1.18, dim(c3), q); })); }
    // ---- extras ----
    const X = L.extra, z3 = dim(c3), h3 = mixc(c3, '#fff8ea', .28), yB = 90, rB = (long ? outR(yB) : skirt ? g.skirtR(yB) : 13.4)+.7;
    if (X === 'scarf') g.bodyX = mk(m => { m.id = 254; m.lathe([[6,129],[10.2,130.4],[11.4,133.8],[9.2,137],[5.4,137]], 16, c3, .95); m.id = 255; const l = L.top === 'puffer' ? 4 : 2; m.rope([[5,132,9],[6.4,125,zAt(6.4,125)+l],[7,117,zAt(7,117)+l+.2],[7.2,107,zAt(7.2,110)+l]], 3, 3.3, 8, c3); m.id = 254; m.rope([[7.2,109.6,zAt(7,110)+l+1.2],[7.2,107.4,zAt(7,110)+l+1]], 3.6, 3.6, 8, z3); });
    if (X === 'tote') g.bodyX = mk(m => { m.id = 248; m.push(chain(T(23,64,-9), RZ(.05), RY(.25))); m.box(0, 0, 0, 19, 21, 4.6, {f:'#f7e6bd', s:'#cbb491', t:'#cbb491'}, .8); m.id = 249; m.box(0, 6, 2.1, 11, 8, .7, c3); m.pop(); m.id = 247; m.rope([[17,84,-9],[17,104,-9],[13.6,126,-6],[13.4,129.6,0],[14,126,5],[17,108,1],[26,84,-6]], .9, .9, 5, '#cbb491'); });
    if (X === 'beltbag') g.pelX = mk(m => { m.id = 254; m.lathe([[rB,yB-1.4],[rB+.4,yB],[rB-.4,yB+1.6]], 26, z3, .8); m.id = 255; m.ball(5, yB-2.4, rB*.76+1.4, 6.6, 4.4, 3.2, 12, 7, c3); m.id = 253; m.box(5, yB-1.4, rB*.76+4.2, 7, .9, .8, h3); });
    if (X === 'beanie' || X === 'bucket') { g.hat = 1; g.headX = mk(m => { m.push(chain(T(0,0,-5), RX(-.10))); m.id = 252; const rib = X === 'beanie'; m.lathe(rib ? [[28,24],[29,29],[27,38],[20,45],[10,49],[0,50]] : [[28,22],[28.4,30],[26,39],[20,42.6],[0,43.4]], 26, c3, .82); m.id = 253; m.lathe(rib ? [[27.6,18.6],[30.4,19.4],[30.8,24],[30.2,28.6],[28.4,28.8]] : [[27.6,24],[33,18.4],[39,14.4],[39.4,15.6],[33.4,20.4],[28.6,25.6]], 28, rib ? h3 : c3, .82); m.id = 254; if (rib) m.ico(0, 52, 0, 5, '#fff8ea'); else m.lathe([[28.8,24.6],[28.9,27.8]], 26, z3, .82); m.pop(); }); }
    if (X === 'bow') g.headX = mk(m => { m.push(chain(T(-17,34,6), RZ(.35), RY(-.25), S(1.25))); for (const d of [-1,1]) { m.id = d > 0 ? 253 : 252; m.push(RZ(d*.25)); m.ball(d*6.6, 0, 0, 6, 4.6, 2.4, 10, 7, c3); m.pop(); m.rope([[d*1,-1,1],[d*4,-6,1.4],[d*6,-10,1]], 1.6, 2, 6, z3); } m.id = 254; m.ball(0, 0, 1.4, 2.3, 2.6, 2.2, 8, 6, h3); m.pop(); });
    if (X === 'flowers') g.headX = mk(m => { const N = 11; m.id = 252; m.rope(Array.from({length:N}, (_, i) => { const a = .10+i/(N-1)*(PI-.20); return [cos(a)*24.5, 15+sin(a)*13, 6+sin(a)*10]; }), .9, .9, 5, 'greenSh'); for (let i = 0; i < N; i++) { const a = .10+i/(N-1)*(PI-.20), x = cos(a)*25, y = 15.4+sin(a)*13, z = 7+sin(a)*11, big = i%2 ? 1.75 : 2.3, c = [c3,'#fff8ea','#ffcf5e','#b9a8ea'][i%4]; m.push(chain(T(x,y,z), RY(PI/2-a), RX(-.5))); m.id = 253+(i%2); for (let k = 0; k < 6; k++) m.ball(cos(k*1.047)*big*1.15, sin(k*1.047)*big*1.15, .4, big*.78, big*.78, .9, 7, 4, c); m.id = 255; m.ball(0, 0, 1.2, big*.62, big*.62, .8, 7, 4, i%4 === 2 ? '#c9502f' : '#e39f2c'); m.pop(); if (i%2) { m.id = 252; m.ball(x*1.05, y-2.4, z, 2.6, 1.1, 1.4, 6, 4, 'leaf'); } } });
    if (X === 'shades') g.headX = mk(m => { m.push(chain(T(0,24.4,17.6), RX(-.42), S(1.1))); for (const d of [-1,1]) { m.id = 253; m.push(chain(T(d*7.6,0,0), RY(d*.22))); m.ring(5.4, 1.1, 18, 6, c3, 0, 2*PI, 4.6); m.id = 252; m.ball(0, 0, 0, 5, 4.2, 1, 12, 7, '#2a2448'); m.mode = 5; m.quad([-2.6,.6,1.3],[-1.2,.2,1.3],[.2,2.8,1.3],[-1.2,2.8,1.3],'#b9a8ea',null,[0,0,1]); m.mode = 0; m.pop(); m.id = 253; m.rope([[d*12.6,.6,-1],[d*17,1,-6],[d*19,1,-13]], 1, .9, 5, c3); } m.id = 253; m.rope([[-2.6,.8,.4],[0,1.6,.8],[2.6,.8,.4]], .9, .9, 5, c3); m.pop(); });
  } finally { SUB = {}; PAD = null; } for (const q of g.tubes) q.buf = {b:gl.createBuffer(), n:0}; return g; }
/* skirts and long hems: rebuilt every frame round the thighs, so cloth always clears the legs. J = hip, knee, ankle of each leg in pelvis space */
function tube(q, J, lag) {
  const {n, rows} = q, G0 = [], N = n+1, D = q.d || (q.d = new Float32Array(n*rows*6*13+13*6*12)), cols = q.cc || (q.cc = Array.from({length:rows}, (_, j) => Array.from({length:n}, (_, i) => hx(q.col(i, j)))));
  for (let j = 0; j <= rows; j++) { const v = j/rows, y = mix(q.top, q.hem, v), w = clamp((82-y)/22, 0, 1), W = w*w*(3-2*w), leg = J.map(l => { const up = y > l[1][1], a = up ? l[0] : l[1], b = up ? l[1] : l[2], t = clamp((a[1]-y)/(a[1]-b[1] || 1), 0, 1.1); return [mix(a[0],b[0],t), mix(a[2],b[2],t), (up ? mix(11.9, 8.6, t*t) : mix(8.6, 7.4, t))+q.legs]; }), cx = (leg[0][0]+leg[1][0])/2*W, cz = (leg[0][1]+leg[1][1])/2*W, R = q.R(y), k = v*v*q.soft, sx = lag[0]*k, sy = lag[1]*k*.35, row = [];
    for (let i = 0; i < N; i++) { const a = i/n*2*PI, s = sin(a), c = cos(a); let e = 1/Math.sqrt(s*s/(R*R)+c*c/(R*R*q.zk*q.zk)); e += sx*s*.5; if (W > 0) for (const l of leg) { const h = (l[0]-cx)*s+(l[1]-cz)*c+l[2]; e = max(e, mix(e, h, W)); } if (q.pleat) e *= 1+(i%2 ? 0 : q.pleat)*min(1, v*2.2); else if (q.soft > .6) e *= 1+.018*sin(a*7+1)*v*v; row.push([cx+s*e+sx*.25, y+sy, cz+c*e]); } G0.push(row); }
  let o = 0; const put = (p, nn, c, mode, id) => { D[o++] = p[0]; D[o++] = p[1]; D[o++] = p[2]; D[o++] = nn[0]; D[o++] = nn[1]; D[o++] = nn[2]; D[o++] = c[0]; D[o++] = c[1]; D[o++] = c[2]; D[o++] = mode; D[o++] = 0; D[o++] = 0; D[o++] = id; };
  const nor = (j, i) => { const l = G0[j][(i+n-1)%n], r = G0[j][(i+1)%n], u = G0[max(0,j-1)][i], d = G0[min(rows,j+1)][i], z = norm(cross(sub(r, l), sub(u, d))); z[1] *= .5; return norm(z); }, NN = q.pleat ? null : G0.map((row, j) => row.map((_, i) => nor(j, i)));
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const c = cols[j][i], f = NN ? null : norm(cross(sub(G0[j+1][i+1], G0[j+1][i]), sub(G0[j][i], G0[j+1][i]))); for (const [a, b] of [[j+1,i],[j+1,i+1],[j,i+1],[j+1,i],[j,i+1],[j,i]]) put(G0[a][b], NN ? NN[a][b] : f, c, 0, q.id); }
  const strip = (x0, x1, j0, j1, v0, v1, c) => { const P = (x, j, v) => { const a = lerp3(G0[j][0], G0[min(rows,j+1)][0], v); return [a[0]+x, a[1], a[2]+.55]; }, k = hx(c); for (const p of [P(x0,j0,v0),P(x1,j0,v0),P(x1,j1,v1),P(x0,j0,v0),P(x1,j1,v1),P(x0,j1,v1)]) put(p, [0,.2,1], k, 5, q.id); };
  if (q.front) for (let j = 0; j < rows-1 && j < 11; j++) strip(-.2, 1.4, j, j+1, 0, 0, q.front); if (q.btn) for (let j = 1; j < rows && j < 11; j += 2) strip(-1, 1, j, j, .1, .42, q.btn);
  gl.bindBuffer(gl.ARRAY_BUFFER, q.buf.b); gl.bufferData(gl.ARRAY_BUFFER, D.subarray(0, o), gl.DYNAMIC_DRAW); q.buf.n = o/13; return q.buf; }
function buildMarlowe() {
  const hair = [], r = rng(5);
  // oval-to-heart face: cheekbones just under the eyes, small chin
  const jaw = p => { const y = p[1]/20.5; if (y < 0) { const q = -y; p[0] *= 1.04 + .055*exp(-Math.pow((q-.36)/.2, 2)) - .40*q*q + (q > .8 ? (q-.8)*.55 : 0); p[2] *= 1 - .10*q; p[1] *= 1 + .03*q*q; } else p[0] *= 1 + .04*(1-y); };
  const RELIEF = [[.1,-6.3,1.55,1.5,2.7],[.1,-2.2,1.25,3.4,1.15],[-1.5,-7,1,1,.55],[1.7,-7,1,1,.55],[.6,-13.1,3.1,.95,1.05],[.7,-15.1,2.5,1,1.15],[-10.6,-8.6,3.9,3.3,.95],[10.6,-8.6,3.9,3.3,.95],[-7.9,-.8,4.1,2.7,-1.05],[7.9,-.8,4.1,2.7,-1.05],[-7.6,5.7,4.4,1.5,.6],[7.6,5.7,4.4,1.5,.6],[.3,-18.4,2.7,1.9,.85]];
  const headP = (i, j, n, r) => { const a = i/n*2*PI, b = j/r*PI, s = sin(b), p = [sin(a)*s*17.6, -cos(b)*20.5, cos(a)*s*17]; jaw(p); if (p[2] > 0) { let z = 0; for (const q of RELIEF) { const x = (p[0]-q[0])/q[2], y = (p[1]-q[1])/q[3]; z += q[4]*exp(-(x*x+y*y)/1.6); } p[2] += z*clamp(p[2]/9, 0, 1); } return p; };
  MM.head = mk(m => { m.id = 210; const n = 104, r = 84; // the drawing only goes on the front; the rest is plain skin
    m.net(r, n, (i, j) => headP(i, j, n, r), {c:'skin', pin:1, uv:p => [p[0]/FU+.5, p[1]/FU+.5], on:(q, i) => { q.mode = i < n*.27 || i >= n*.73 ? 3 : 0; }, oc:p => .55*sst(7.5, 13, p[1])*sst(4, 12, p[2])}); m.mode = 0;
    /* ears: a cup standing off the head, a rim round it, the hollow inside, and the lobe the hoops hang from. The headphones cover them */
    for (const d of [-1,1]) { m.id = 212; m.ball(d*17.2, -7.6, -.8, 1.9, 2.7, 2.1, 9, 6, 'skin'); m.push(chain(T(d*17.6,-2.2,-1.4), RY(d*.95), RX(-.10), RZ(-d*.10))); m.ball(0, 0, 0, 4.1, 5.9, 1.5, 22, 12, 'skin'); m.id = 213; m.ball(d*.3, .4, .9, 2.6, 4.1, 1.05, 18, 9, 'skinSh'); m.id = 212;
      const rim = []; for (let i = 0; i <= 9; i++) { const a = -.75+i/9*3.75; rim.push([d*sin(a)*3.7-d*.2, cos(a)*5.3, 1.1]); } m.rope(rim, .85, .7, 8, 'skin'); m.ball(-d*2.5, -.6, 1.4, .9, 1.5, .9, 7, 5, 'skin'); m.pop(); } });
  /* neck: y 0 to 1 is the body end (it spreads into the shoulders), 1 to 2 goes up into the skull. The two long muscles run from behind the ears to the notch between the collarbones */
  const NX = crv([[9,.1],[7.8,.45],[6.2,.78],[5.15,1.05],[4.75,1.3],[4.75,1.6],[5.2,2]]), NZ = crv([[5.6,.1],[5.2,.45],[4.7,.78],[4.4,1.05],[4.25,1.3],[4.3,1.6],[4.8,2]]);
  MM.neck = mk(m => m.net(30, 40, (i, j) => { const t = .1+j/30*1.9, a = i/40*2*PI, s = abs(sin(a)), c = cos(a), am = mix(.30, 1.55, sst(.75, 1.9, t)), A = abs(a > PI ? a-2*PI : a), k = .42*bump(A-am, .24)*sst(.55, .9, t)-.38*bump(A, .3)*bump(t-.72, .16)-.18*bump(A-am*.5-.05, .2)*sst(.8, 1.1, t); return [sin(a)*(NX(t)+k), t, c*(NZ(t)+k)]; }, {c:'skin', ny:.8, oc:(p) => .95*sst(1.0, 1.55, p[1])*sst(-3, 2.5, p[2])+.25*sst(1, 1.6, p[1])}), 200);
  // the cloud: coiled curls of many sizes over a dark shell, so the gaps read as depth
  MM.hair = mk(m => { const m0 = m; let q = 0; const R = rng(23), cs = ['hair','#ee8636','hair','#d4632a','hairSh','#ee8636','hair'];
    // a backing sheet well inside the curls, in their own mid tone and lit flat, so a chink between curls never reads as a hole or a shadow
    const back = (x, y, z, rx, ry, rz) => { m.id = 199; const C = hx('#d4632a'), V = (i, j) => { const a = i/28*2*PI, b = j/16*PI, s = sin(b); return [x+sin(a)*s*rx, y-cos(b)*ry, z+cos(a)*s*rz]; }; for (let j = 0; j < 16; j++) for (let i = 0; i < 28; i++) for (const q of [V(i,j),V(i+1,j),V(i+1,j+1),V(i,j),V(i+1,j+1),V(i,j+1)]) m.v(q, q[2] > z-2 ? [0,.35,.94] : [0,.35,-.94], C); }; back(0, 9, -16, 29, 27, 9); back(0, -9, -18, 25, 14, 6);
    const LO = MM.loose = [new Mesh(), new Mesh(), new Mesh(), new Mesh()]; let still = false; const coil = (c, n, big, col) => { const m = still ? m0 : LO[c[1] > 18.6 ? 0 : c[0] < -13 ? 1 : c[0] > 13 ? 2 : 3]; m.id = 180 + q++ % 18; const z = norm(n), x = norm(cross(abs(z[1]) > .9 ? [1,0,0] : [0,1,0], z)), y = cross(z, x), ph = R()*6.28, d = R() < .5 ? -1 : 1, p = []; for (let i = 0; i <= 8; i++) { const u = i/8, a = ph+d*u*PI*2.7, k = big*(1-.86*u), h = big*(-.45+.95*u); p.push([0,1,2].map(j => c[j]+x[j]*cos(a)*k+y[j]*sin(a)*k+z[j]*h)); } m.rope(p, big*.54, big*.42, 8, col); if (R() < .35 && big > 5) { const g = ph+PI*.6; m.id = 180 + q++ % 18; m.rope([0,1,2,3,4].map(i => [c[0]+x[0]*cos(g+i*1.5)*big*.34+z[0]*2, c[1]-big*.5-i*big*.42, c[2]+sin(g+i*1.5)*big*.4+z[2]*3]), big*.4, big*.2, 7, col); } };
    const N = 86; for (let i = 0; i < N; i++) { const v = 1-(i+.5)/N*1.72, a = i*2.39996+.4, w = Math.sqrt(1-v*v), nx = cos(a)*w, nz = sin(a)*w, X = nx*31, Y = 9+v*29, Z = -11+nz*17, big = 4.6+R()*R()*5; if (Z > -4 && hypot(X, Y-4) < 30) continue; if (abs(Y+1) < 13 && Z > -13) continue; if (Y < -14 && abs(X) < 9 && Z > -18) continue; coil([X,Y,Z], [nx,v,nz > 0 ? nz+.55 : nz*1.4], big, v < -.35 ? (i%3 ? 'hairSh' : 'hair') : cs[i%7]); }
    // the filling: curls between her head and the outer ones, behind the cups and the hoops, down past the jaw and round behind the neck
    still = true; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const X = (i-4+(j%2 ? .5 : 0))*7.4, Y = -26+j*6.9, e = hypot(X/33, (Y-5)/33); if (e > 1 || hypot(X/14.5, (Y-1)/16) < 1) continue; coil([X+(R()-.5)*1.6, Y+(R()-.5)*1.6, -14.4-1.6*R()-(Y < -12 && abs(X) < 9 ? 2.5 : 0)], [X*.012, -.02, 1], 5.2+R()*.9, ['hair','#d4632a','#ee8636','hair','#d4632a'][(i*2+j*3)%5]); } still = false;
    // the back: dark curls tucked underneath, then five overlapping tiers that stand out further towards the bottom
    { const deep = ['#8f3517','#a8431d','hairSh'], top = ['#f59a48','#ee8636','hair'], low = ['hair','#d4632a','hairSh'];
      for (let r = 0; r < 5; r++) { const n = [4,6,7,7,6][r], y = [31,19,6,-7,-19][r], w = [15,25,29,28,22][r], out = [21,28.5,32,32,28.5][r];
        for (let i = 0; i < n; i++) { const u = n > 1 ? (i+(r%2 ? .5 : 0))/(n-(r%2 ? 0 : 1))*2-1 : 0, x = u*w, z = -11-out*.62*Math.sqrt(max(.05, 1-u*u*.82));
          coil([x+(w*2/n)*.5, y-6.5, z+3.4], [u*.5,-.2,-1], 5, deep[(i+r)%3]);
          coil([x, y+(R()-.5)*3, z-1.6-R()*2.6], [u*.6, r < 2 ? .35 : -.12, -1], 6.3+R()*2.1, r < 2 ? top[(i+r)%3] : r === 2 ? cs[(i*2)%7] : low[(i+r)%3]); } } }
    for (let i = 0; i < 9; i++) coil([(i-4)*6.2, -17-(i%2)*4, -24+abs(i-4)*1.6], [(i-4)*.2,-.3,-1], 5.4+(i%3)*.7, cs[i%7]);
    // front rim, spilling over the edge of the headband and round the cups
    for (const s of [-1,1]) [[35,2,-10,6.4],[34,14,-6,5.8],[30.4,25.4,-6,6],[20,35,-6,5.8],[7,39.4,-6,6],[35,-9,-10,6.8],[29,-19,-7,6.4],[24.6,-14.6,-7,4.8],[21,-24,-9,5.6],[39.6,8,-12,5.4],[37,21,-11,5.4],[27,16,-9,4]].forEach((h, i) => coil([s*h[0]+(s > 0 ? 1 : 0), h[1]-(s > 0 ? 1.4 : 0), h[2]], [s*h[0]*.02, h[1]*.012, 1], h[3], cs[(i*2+(s > 0 ? 3 : 0))%7]));
    // curls that close the hollow beside her face, tucked behind the ears and the cups
    for (const s of [-1,1]) [[21.5,17,-3,4.8],[20.8,8,-6.5,4.8],[20.4,.4,-7.5,4.8],[20.2,-8,-8.5,4.6],[23.4,10,-5,5],[27.6,5,-9,5.6],[23.4,1.6,-8,5],[27.4,-5,-10,5.4],[22.6,-7,-9,5.2],[25.6,-13.4,-10,5.2],[19.6,-15,-9,5],[21.4,-21.4,-10,4.8],[14.6,-22.4,-10,4.8],[9,-26,-11,4.6]].forEach((h, i) => coil([s*h[0], h[1]+(s > 0 ? -.8 : 0), h[2]], [s*.25,-.05,1], h[3], ['#d4632a','hair','hairSh','hair','#d4632a','hair','#ee8636','hairSh','hair','hairSh','#d4632a'][(i+(s > 0 ? 2 : 0))%11]));
    // and a bed either side of the headband, so it sits in the hair instead of over a gap
    for (let i = 0; i < 9; i++) { const a = .42+i/8*(PI-.84); coil([cos(a)*21.6, 3+sin(a)*26.2, 5.4-abs(i-4)*.5], [cos(a)*.5,sin(a)*.7,.8], 4.3+(i%3)*.4, cs[(i*2+1)%7]); }
    for (let i = 0; i < 11; i++) { const a = .16+i/10*(PI-.32); coil([cos(a)*28, 2+sin(a)*32.4, -4.6], [cos(a)*.8,sin(a)*.9,.35], 5+(i%3)*.5, cs[(i*3+2)%7]); }
    still = true; // short curly fringe, two uneven rows
    m.id = 199; m.ball(0, 19, 5, 20.5, 9, 11.6, 16, 8, 'hairSh');
    [[-17.6,9.6,8.6,3.8],[-13.4,13.6,12.4,4.4],[-7.4,14.4,15.6,4],[-1.4,15.6,16.6,4.5],[5,14.4,16,4.1],[10.8,14.2,13.8,4.4],[16,11.2,10,4],[17.8,9.6,6.6,2.9],[-18.4,9.4,6,2.9],[-15.6,20.4,9.4,4.6],[-8.6,21.6,13,4.7],[-.6,23,13.6,5],[7.6,22,13,4.6],[14.8,20,9.8,4.7],[-18.8,15,5.6,3.7],[18.8,15.6,5.6,3.8],[-11.4,24.6,9.4,3.8],[-3.8,26,10.8,3.6],[4.4,25.8,10.6,3.7],[11.6,24,9,3.6],[-15.8,22,6.4,3.2],[15.8,21.8,6.4,3.2]].forEach((h, i) => coil(h.slice(0,3), [h[0]*.03,.12,1], h[3], cs[(i*3+1)%7])); MM.loose = LO.map(g => bake(g)); });
  MM.phones = mk(m => { m.push(T(0,-1,.4)); m.id = 220; m.ring(25.4, 2.3, 32, 8, 'cream', .27, PI-.27, 32.8); m.id = 221; m.ring(25.4, 3, 11, 8, 'green', PI*.37, PI*.63, 32.9); m.id = 220; for (const d of [-1,1]) m.rope([[d*24.9,10.6,0],[d*24.5,8.4,-.6],[d*23.2,6.2,-1.4],[d*22.4,3,-2]], 2.4, 2.2, 8, 'cream'); m.pop(); });
  MM.cup = mk(m => { m.push(chain(RX(PI/2), S(.74))); m.id = 222; m.lathe([[0,-5],[8,-5],[9.6,-1],[9.6,1]], 32, 'greySh', 1, true); m.id = 223; m.lathe([[10.6,0],[11,3],[9.4,6],[0,6]], 32, 'cream'); m.id = 224; m.lathe([[7,5.6],[6.8,8],[0,8.4]], 28, 'green', 1, true); m.lathe([[3,8.4],[2.6,9.2],[0,9.3]], 20, 'greenHi', 1, true); m.pop(); });
  MM.hoop = mk(m => { m.push(T(0,-3.1,0)); m.ring(2.8, .62, 30, 8, 'gold'); m.pop(); m.ball(0, 0, 0, .95, .95, .95, 7, 5, 'gold'); }, 225);
  MM.baton = mk(m => { m.id = 246; m.tube([[-3,-5,2],[13,20,4]], .95, 5, 'cream', .7); m.id = 247; m.ico(13.4, 20.6, 4, 2.2, 'red'); });
  MM.dot = mk(m => m.ico(0, 0, 0, 1, 'cream'), 176); MM.drop = mk(m => m.lathe([[0,-4],[2.8,-2.6],[3,0],[0,6]], 8, 'blueHi'), 177);
}
/* ---------- hands: jointed fingers. A pose is 4 fingers x [3 joint curls, spread], then the thumb as 3 bones x [out, forward] ---------- */
const FI = [[-3.05,6.3,6.2,1.3],[-1.05,7,7.2,1.34],[1.05,6.8,6.7,1.28],[2.95,5.9,5.2,1.12]], CU = [1.45,1.6,.9,0], FTH = [[.35,.75],[-.75,.55],[-1.35,.05]];
const same = (a, b, c, sp, th) => [[a,b,c,-sp],[a+.05,b+.05,c,-sp*.3],[a+.1,b+.08,c,sp*.4],[a+.14,b+.1,c,sp*1.2],th].flat(2);
const HP = {
  relax:[[.16,.30,.18,-.05],[.28,.40,.22,-.01],[.38,.46,.26,.02],[.46,.50,.28,.06],[.55,.30],[.30,.35],[.10,.30]].flat(),
  open:same(.04,.10,.06,.17,[[.95,.20],[.72,.12],[.60,.02]]), flat:same(.02,.05,.03,.03,[[.62,.20],[.34,.14],[.18,.05]]),
  fist:same(1.45,1.6,.9,0,FTH), hold:same(.70,.95,.55,.02,[[.35,1],[-.10,1],[-.45,.65]]), cup:same(.28,.30,.20,.05,[[.70,.55],[.40,.50],[.25,.30]]),
  hip:same(.22,.30,.16,.05,[[1.05,.10],[.95,.05],[.85,0]]),
  point:[[.02,.06,.04,0],CU,CU,CU,FTH].flat(2), peace:[[.02,.05,.03,-.24],[.02,.05,.03,.16],CU,CU,FTH].flat(2), thumb:same(1.45,1.6,.9,0,[[1.45,.15],[1.62,.05],[1.75,0]]),
  keysA:[[.12,.62,.50,-.10],[.46,.66,.50,-.03],[.14,.62,.50,.04],[.48,.62,.45,.14],[.80,.45],[.45,.45],[.20,.40]].flat(), keysB:[[.46,.66,.50,-.10],[.12,.62,.50,-.03],[.48,.66,.50,.04],[.12,.60,.45,.14],[.80,.62],[.45,.62],[.20,.50]].flat()
};
/* palm and back of the hand in slices, the pad under the thumb and the one opposite, then fingers with a little more at each joint and a nail set in the tip */
const PW = crv([[2.4,-3],[2.45,-1.4],[2.75,0],[3.5,1.8],[4.1,3.6],[4.3,5.4],[4.1,6.8],[3.6,7.7]]), PD = crv([[1.95,-3],[1.85,-1.4],[1.75,0],[1.75,2],[1.7,4],[1.55,5.6],[1.35,6.8],[.95,7.7]]);
const nailOn = (m, o, dir, up, r, l) => { const x = norm(cross(dir, up)), z = cross(x, dir), p = add(add(o, dir, -r*.62), z, r*.60); m.push([x[0],x[1],x[2],0, dir[0],dir[1],dir[2],0, z[0],z[1],z[2],0, p[0],p[1],p[2],1]); m.ball(0, 0, 0, r*.62, r*l, r*.30, 12, 8, '#1fa09a'); m.pop(); };
const handMesh = q => mk(m => { m.id = 240; m.net(17, 26, (i, j) => { const y = mix(-3, 7.7, clamp((j-1)/15, 0, 1)), e = j === 0 || j === 17 ? .04 : 1, a = i/26*2*PI, s = sin(a), c = cos(a), kn = c < 0 ? .28*bump(y-6.2, .9)*(.5+.5*cos(s*PW(y)*3.15+3.2)) : -.32*bump(s, .35)*bump(y-3.4, 2); return [s*PW(y)*e, y+(1-s*s)*.4*sst(5, 7.7, y)-(s > 0 ? s*.7*sst(3, 7.7, y) : 0), c*(PD(y)+kn)*e]; }, {c:'skin'});
  m.ball(-2.2, 2.5, .85, 1.75, 2.9, 1.45, 16, 10, 'skin'); m.ball(2.3, 2, .75, 1.5, 2.8, 1.2, 14, 9, 'skin');
  FI.forEach(([x, y, L, r], i) => { const [a, b, c, sp] = q.slice(i*4, i*4+4), P = [[x-sin(sp)*.4,y-1.8,-.1],[x,y,0]]; let g = 0, o = P[1], dir; [[a,.44],[b,.31],[c,.25]].forEach(([k, l]) => { g += k; dir = [sin(sp)*cos(g), cos(sp)*cos(g), sin(g)]; o = add(o, dir, L*l); P.push(o); }); m.id = 241+i; m.rope(P, u => r*(1.02-.24*u+.06*bump(u-.5, .07)+.05*bump(u-.75, .06)), 0, 10, 'skin', 4);
    nailOn(m, o, dir, [sin(sp)*sin(g), cos(sp)*sin(g), -cos(g)], r*.80, .95); });
  const B = [-2.6,1.7,.7], P = [[-1.7,.2,.4],B]; let o = B, dir; [3.6,2.7,2.2].forEach((l, i) => { const a = q[16+i*2], f = q[17+i*2]; dir = [-sin(a)*cos(f), cos(a)*cos(f), sin(f)]; o = add(o, dir, l); P.push(o); }); m.id = 245; m.rope(P, u => 1.62-.62*u+.10*bump(u-.75, .07), 0, 10, 'skin', 4); { const v = add([-.55,0,-.85], dir, .55*dir[0]+.85*dir[2]); nailOn(m, o, dir, norm(v), 1.05, .95); } });
const HM = {}, HS = {}; // fingers glide between poses: in-between hands are built once and kept
function handOf(d, to) { const h = HS[d] || (HS[d] = {a:to, b:to, u:1}); if (h.b !== to) { if (h.u > .5) h.a = h.b; h.b = to; h.u = 0; } h.u = ST.snap ? 1 : min(1, h.u+ST.dt/150); const n = round(h.u*5), k = n > 4 ? h.b : h.a+'>'+h.b+n; return HM[k] || (HM[k] = handMesh(HP[h.b].map((v, i) => mix(HP[h.a][i], v, n/5)))); }
/* which hand shape, which way it points and where the palm faces, unless the move says so (g.hR, g.dR, g.nR and the L ones) */
function grip(p, d, el, wr) { const c = d > 0 ? 'R' : 'L', open = d > 0 ? p.open : p.openL, f = norm(sub(wr, el)); let h, dir = f, n;
  if (!open && abs(abs(wr[0])-17) < 2.5 && abs(wr[1]-91) < 3 && wr[2] < 9 && abs(el[0]) > 25) { h = 'hip'; dir = [-d*.45,-.72,.52]; n = [-d*.75,-.1,-.65]; }
  else if (open) { h = 'open'; if (f[2] > .8 && !p.reach) n = [0,1,.1]; else { n = [0,.05,1]; dir = add(f, p.reach ? [.1,.7,0] : [d*.1,.7,.05], 1); } }
  else if (f[1] < -.35 && f[2] < .6) { h = 'relax'; n = [-d,0,.15]; dir = add(f, [-d*.06,-.25,.04], 1); }
  else if (f[2] > .55) { h = 'hold'; n = [-d*.8,-.6,0]; } else { h = 'hold'; n = [-d*.75,0,.65]; }
  return [p['h'+c] || h, norm(p['d'+c] || dir), norm(p['n'+c] || n)]; }
const POSES = { // elbows and wrists in body space; h = head pitch, yaw, tilt; hip = sway; L is screen-left
  neutral:{L:[[-33,105,-6],[-17,91,5]], R:[[24,101,0],[25.5,80,9]], h:[.02,.22,-.07], hip:-3.2, tw:.04, st:[-9,16]},
  happy:{L:[[-34,136,5],[-33,159,10]], R:[[35,132,5],[45,152,10]], h:[-.12,0,.10], hip:2.4, tw:-.05, st:[-12,14]},
  think:{L:[[-25,102,8],[-3,101,16]], R:[[21,103,13],[10,122,21]], h:[-.08,.18,-.12], hip:-3, tw:.02, st:[-9,13]},
  wince:{L:[[-31,112,7],[-25,133,13]], R:[[27,103,9],[31,124,15]], h:[.14,-.14,.13], hip:2, tw:.07, st:[-9,10]},
  proud:{L:[[-34,105,-6],[-17,91,5]], R:[[33,108,6],[13,109,20.5]], h:[-.13,-.05,.07], hip:3.4, tw:-.05, st:[-16,9]}
}, TALK = [[[28,104,9],[41,120,17]],[[27,102,9],[45,112,17]],[[29,107,8],[38,127,16]]], ST = {t:-1e9};
const hash = n => { n = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); n ^= n >>> 15; return (Math.imul(n, 0x85ebca6b) >>> 0) / 4294967296; };
/* s.act poses. ph = beat phase, one full two-step a loop; a = s.actT 0..1 (left out: the held pose) */
const AFACE = {dance:'happy', highfive:'excited', bop:'proud', laugh:'laugh', shrug:'curious', bow:'soft'};
const ACTS = {
  dance(g, t, ph) { const a = ph*PI*2, d = sin(a), b = (1-cos(a*2))/2; g.hip = 5.5*d; g.tw = -.16*d; g.sq = .26*(1-b); g.h = [.04, .05+.12*d, -.13*d]; g.st = [-11+2.5*d, 12+2.5*d, 0]; g.fl = [max(0,d)*2.6, max(0,-d)*2.6]; g.L0 = [-31,106-5*d,3]; g.L1 = [-21+9*d,117+10*d,19]; g.R0 = [31,106+5*d,3]; g.R1 = [21+9*d,117-10*d,19];
    const v = floor(t/4400)%4, c = cos(a);
    if (v === 1) { reach(g, -1, [-25+3*d,150+4*c,10]); reach(g, 1, [25+3*d,150-4*c,10]); g.openL = g.openR = 1; g.hip = 6*d; g.h = [-.06,.10*d,-.10*d]; }
    if (v === 2) { reach(g, -1, [-19,99+5*d,24]); reach(g, 1, [19,99-5*d,24]); g.hL = g.hR = 'fist'; g.tw = .20*d; g.sr = 1.6*c; g.h = [.10+.05*c,-.14*d,.05*d]; }
    if (v === 3) { reach(g, -1, [-37,113+12*d,12]); reach(g, 1, [37,113-12*d,12]); g.openL = g.openR = 1; g.hip = -5*d; g.h = [.02,.16*d,.12*d]; } },
  highfive(g, t, ph, a) { const up = a === undefined ? 1 : clamp(a/.28,0,1), hit = a === undefined ? 0 : max(0, 1-abs(a-.5)/.14), dn = a === undefined ? 0 : clamp((a-.72)/.28,0,1), k = up*(1-dn); g.R0 = lerp3([24,101,2],[36,118,9+hit*8],k); g.R1 = lerp3([26,82,9],[46,138,15+hit*24],k); g.openR = 1; g.L0 = [-33,105,-6]; g.L1 = [-17,91,5]; g.tw = -.10*k-.08*hit; g.hip = -3.4; g.h = [-.04,.02,-.06-.05*hit]; g.clap = hit; },
  bop(g, t, ph) { const n = max(0, 1-ph*2.2); g.R0 = [37,119,8]; g.R1 = [33.5,142,6]; g.openR = 1; g.L0 = [-31,103,-2]; g.L1 = [-17,91,6]; g.h = [.03+.17*n, .10, -.11]; g.hip = -3.6+2*n; g.sq = .25*n; },
  laugh(g, t) { const j = sin(t/84), w = sin(t/900); g.sq = .30+.10*j; g.h = [-.17+.05*j, .04, .10+.05*w]; g.L0 = [-29,107,6]; g.L1 = [-7,101+j,14]; g.R0 = [31,110,3]; g.R1 = [36,130+j,13]; g.openR = 1; g.hip = 2.4; g.sr = 1.5+1.2*j; },
  shrug(g, t) { const b = sin(t/500)*1.2; g.L0 = [-27,105,4]; g.L1 = [-43,115+b,14]; g.R0 = [27,105,4]; g.R1 = [43,117+b,14]; g.openL = g.openR = 1; g.sr = 4.5; g.h = [.02,.06,.15]; g.hip = 2.6; },
  bow(g, t, ph, a) { const k = a === undefined ? 1 : sin(PI*clamp(a,0,1)); g.bend = .62*k; g.h = [.18*k,.02,0]; g.L0 = lerp3([-24,101,0],[-35,108,-8],k); g.L1 = lerp3([-25.5,80,9],[-49,94,-12],k); g.openL = 1; g.R0 = lerp3([24,101,0],[29,107,8],k); g.R1 = lerp3([25.5,80,9],[7,109,21],k); g.st = [-8,10,0]; g.hip = 0; }
};
/* put a wrist somewhere in body space and let the elbow follow; k blends from wherever the arm already was */
function reach(g, d, w, k) { const L = d < 0 ? 'L' : 'R', a = [15.4*d,123.6,0], v = sub(w, a), l = hypot(...v), u = norm(v), po = [d*.6,-1,-.45], q = po[0]*u[0]+po[1]*u[1]+po[2]*u[2], n = norm(add(po, u, -q)), e = add(lerp3(a, w, .5), n, Math.sqrt(max(4, 24.5*24.5-l*l/4))); if (k == null) k = 1; g[L+'0'] = lerp3(g[L+'0'], e, k); g[L+'1'] = lerp3(g[L+'1'], w, k); }
const hand = (g, d, k, shape, palm, dir) => { if (k < .35) return; const c = d < 0 ? 'L' : 'R'; g['h'+c] = shape; if (palm) g['n'+c] = palm; if (dir) g['d'+c] = dir; };
/* small habits for when nothing is going on: [length ms, move(g, u 0..1, t), friendship level it starts at] */
const env = (u, e) => { const f = v => { v = clamp(v, 0, 1); return v*v*(3-2*v); }; return f(u/e)*f((1-u)/e); };
const FID = {
  headphones:[3600, (g, u, t) => { const k = env(u,.16); reach(g, 1, [29,137,6], k); hand(g, 1, k, 'cup', [-1,.1,0], [-.35,1,0]); g.h = [.05*k+.05*k*sin(t/210), .10*k, .15*k]; g.hip += 1.5*sin(t/420)*k; }, 0],
  sway:[4200, (g, u, t) => { const k = env(u,.2); g.hip += 5*sin(t/620)*k; g.tw += .06*sin(t/620)*k; g.h = [.02, .34*sin(t/900)*k, -.05]; }, 0],
  tuck:[2600, (g, u) => { const k = env(u,.22), s = clamp((u-.3)/.4,0,1); reach(g, -1, [-22-9*s,143+3*s,17-10*s], k); hand(g, -1, k, 'flat', [.9,0,-.3], [.35,1,-.2]); g.h = [.05*k,-.10*k,-.12*k]; }, 0],
  shoulders:[2800, (g, u, t) => { const k = env(u,.2); g.sr += (2.2+2.2*sin(t/260))*k; g.h = [.04*k, 0, .10*k*sin(t/520)]; g.bend = .03*k*cos(t/260); }, 0],
  nails:[3200, (g, u, t) => { const k = env(u,.18); reach(g, 1, [11,113,29], k); hand(g, 1, k, 'flat', [-.2,.1,-1], [-.35,1,.15]); g.h = [.20*k,.10*k,-.10*k]; g.tw += .04*k; }, 1],
  crossarms:[5200, (g, u, t) => { const k = env(u,.12); reach(g, -1, [6,107,20], k); reach(g, 1, [-7,111,24], k); hand(g, -1, k, 'hip', [0,0,-1], [1,.25,0]); hand(g, 1, k, 'hip', [0,0,-1], [-1,.2,-.1]); g.h = [-.02,.10*sin(t/900)*k,.09*k]; }, 0],
  yawn:[3400, (g, u, t) => { const k = env(u,.25); reach(g, 1, [7,137,25], k); hand(g, 1, k, 'flat', [0,0,-1], [-.7,.9,0]); reach(g, -1, [-39,128,-4], k*.8); hand(g, -1, k, 'fist'); g.h = [-.16*k,0,.08*k]; g.bend = -.07*k; g.sr += 2.5*k; }, 1],
  airkeys:[3800, (g, u, t) => { const k = env(u,.14), b = sin(t/190); reach(g, -1, [-13,100+1.5*b,32], k); reach(g, 1, [13+5*sin(t/480),100-1.5*b,32], k); hand(g, -1, k, b > 0 ? 'keysA' : 'keysB', [0,-1,.1], [0,.12,1]); hand(g, 1, k, sin(t/140) > 0 ? 'keysA' : 'keysB', [0,-1,.1], [0,.12,1]); g.h = [.12*k,.10*sin(t/700)*k,-.08*k]; }, 2],
  neck:[3400, (g, u, t) => { const k = env(u,.2), q = u < .5 ? 1 : -1; reach(g, 1, [20,135,-7], k); hand(g, 1, k, 'cup', [-1,0,.2], [-.7,.7,-.3]); g.h = [.05*k, 0, .24*k*sin((u-.1)*PI*2.5)]; }, 1],
  groove:[4200, (g, u, t) => { const k = env(u,.14), b = sin(t/230); reach(g, -1, [-20,98+4*b,22], k); reach(g, 1, [20,98-4*b,22], k); hand(g, -1, k, 'fist'); hand(g, 1, k, 'fist'); g.hip += 4*b*k; g.sq += .10*(1+cos(t/115))*k*.5; g.h = [.08*k,.08*b*k,-.09*b*k]; }, 2],
  peace:[2200, (g, u, t) => { const k = env(u,.2); reach(g, 1, [27,134,16], k); hand(g, 1, k, 'peace', [0,0,1], [.1,1,.1]); g.h = [-.03*k,.06*k,.16*k]; g.hip -= 3*k; }, 2],
  heart:[2600, (g, u, t) => { const k = env(u,.2); reach(g, 1, [3,113,21], k); hand(g, 1, k, 'flat', [0,0,-1], [-1,.35,0]); g.h = [.06*k,.04*k,.13*k]; }, 3],
  bigstretch:[3400, (g, u, t) => { const k = env(u,.24); reach(g, 1, [14+3*sin(t/600),166,-2], k); reach(g, -1, [-14+3*sin(t/600),166,-2], k); g.open = g.openL = k > .4 ? 1 : 0; g.bend = -.11*k; g.h = [-.18*k,0,.08*k*sin(t/600)]; }, 1]
};
/* which habit runs now depends only on the clock, so nothing has to be stored; new ones appear as she gets used to you (s.bond) */
function fidget(g, t, lvl) { const SL = 6400, i = floor(t/SL), names = Object.keys(FID).filter(n => FID[n][2] <= (lvl || 0)); let a = floor(hash(i*7+3)*names.length); if (a === floor(hash((i-1)*7+3)*names.length)) a = (a+1)%names.length; const f = FID[names[a]], u = (t-i*SL-900)/f[0]; if (u > 0 && u < 1) f[1](g, u, t); }
/* hands while she talks: a new gesture every second and a half, never the same twice running; quieter while she does not know you yet */
const CHAT = [
  (g, b) => { reach(g, 1, [36,112+b,22]); hand(g, 1, 1, 'open', [-.2,.8,.7], [.5,.5,.7]); },
  (g, b) => { reach(g, 1, [30,105+b,28]); reach(g, -1, [-30,105+b,28]); hand(g, 1, 1, 'cup', [-.3,1,.2], [.35,.1,1]); hand(g, -1, 1, 'cup', [.3,1,.2], [-.35,.1,1]); },
  (g, b) => { reach(g, 1, [4,112+b*.4,21]); hand(g, 1, 1, 'flat', [0,0,-1], [-1,.35,0]); },
  (g, b) => { reach(g, 1, [20,121+b,28]); hand(g, 1, 1, 'point', [-.5,0,1], [-.1,1,.15]); },
  (g, b) => { reach(g, -1, [-35,110+b,22]); hand(g, -1, 1, 'open', [.2,.8,.7], [-.5,.5,.7]); },
  (g, b) => { reach(g, 1, [15,113+b*1.3,31]); hand(g, 1, 1, 'hold', [-.9,.1,.2], [0,.5,1]); },
  (g, b) => { reach(g, 1, [37,120+b,12]); hand(g, 1, 1, 'relax', [0,-.6,.7], [.7,.35,.4]); }
];
function chat(g, t, lvl) { const SL = 1700, i = floor(t/SL), pickN = j => floor(hash(j*13+5)*CHAT.length); let a = pickN(i); if (a === pickN(i-1)) a = (a+1)%CHAT.length; const b = sin(t/210)*(lvl > 1 ? 2.6 : 1.5); g.open = g.openL = 0; if (!lvl && i%2) { g.h = [.03+.03*sin(t/240),.10,-.04]; return; } CHAT[a](g, b); g.h = [.03+.045*sin(t/230), (a === 4 ? -.14 : .12)+.05*sin(t/610), .05*sin(t/520)]; g.hip += 1.6*sin(t/700); g.tw += (a === 4 ? -.05 : .05); }
function pose(s, t, mood, view) {
  const P = POSES[BODY[mood] || mood], g = {L0:P.L[0], L1:P.L[1], R0:P.R[0], R1:P.R[1], h:P.h.slice(), st:[P.st[0],P.st[1],0], hip:P.hip, tw:P.tw, sq:mood === 'wince' ? 1 : 0, open:mood === 'happy' || mood === 'wince' ? 1 : 0, wv:0, reach:0, openL:mood === 'happy' || mood === 'wince' ? 1 : 0, sr:0, bend:0, clap:0, fl:[0,0]};
  if (ACTS[s.act]) { g.openL = g.open = 0; g.sq = 0; ACTS[s.act](g, t, s.beat == null ? (t/1000)%1 : ((s.beat%1)+1)%1, s.actT == null ? undefined : +s.actT); g.open = g.openR || 0; }
  else if (view === 'title') { g.reach = 1; g.R0 = [31,121,20]; g.R1 = [35,130,43]; g.open = 1; }
  else if (s.view === 'hang' && !s.wave && !s.reduce && mood !== 'wince' && (s.talking || mood !== 'think')) { const N = POSES.neutral; g.L0 = N.L[0]; g.L1 = N.L[1]; g.R0 = N.R[0]; g.R1 = N.R[1]; g.h = N.h.slice(); g.hip = N.hip; g.tw = N.tw; g.st = [-9,16,0]; g.open = g.openL = 0; if (s.talking) chat(g, t, s.bond); else fidget(g, t, s.bond); }
  else if (s.wave) { const b = sin(t/190)*1.6; g.R0 = [32,113,6]; g.R1 = [47,129+b,11]; g.wv = 1; g.open = 0; g.h[1] += .22; g.tw += .03; }
  else if (s.talking && (mood === 'neutral' || mood === 'proud')) { const q = TALK[hash((t/620|0)+99)*3|0]; g.R0 = q[0]; g.R1 = q[1]; g.open = 1; }
  else if (view === 'home' && mood === 'neutral') { const w = sin(t/170)*(t%6200 < 1500 ? 4 : .4); g.R0 = [33,111,7]; g.R1 = [40+w,132,13]; g.open = 1; }
  if (g.wv) { g.hR = 'hold'; g.nR = [-.75,0,.65]; } g.py = g.pz = 0; if (s.rig) s.rig(g); // free rig: g.ft = two feet [x,y,z,pitch], g.py/g.pz move the pelvis
  const dt = t - ST.t, k = dt < 0 || dt > 400 || ST.v !== view ? 1 : 1 - exp(-dt/(s.act ? 60 : s.talking ? 150 : 95)); ST.t = t; ST.v = view; ST.snap = k === 1 || !!s.reduce; ST.dt = ST.snap ? 0 : dt;
  if (!ST.p || k === 1) ST.p = g; else { const p = ST.p; for (const n of ['L0','L1','R0','R1','h','st']) p[n] = lerp3(p[n], g[n], k); p.fl = p.fl.map((v, i) => mix(v, g.fl[i], k)); p.ft = g.ft; p.py = g.py; p.pz = g.pz; p.up = g.up; p.openL = g.openL; p.clap = g.clap; for (const n of ['sq','hip','tw','sr','bend']) p[n] = mix(p[n], g[n], k); for (const n of ['hL','hR','dL','dR','nL','nR']) p[n] = g[n]; p.open = g.open; p.wv = g.wv; p.reach = g.reach; }
  return ST.p;
}
/* turn a vector the way that takes direction u to direction f, with no twist */
const turn = (v, u, f) => { const x = cross(u, f), s = hypot(x[0],x[1],x[2]), c = u[0]*f[0]+u[1]*f[1]+u[2]*f[2]; if (s < 1e-5) return v; const k = [x[0]/s,x[1]/s,x[2]/s], q = cross(k, v), d = (k[0]*v[0]+k[1]*v[1]+k[2]*v[2])*(1-c); return [0,1,2].map(i => v[i]*c+q[i]*s+k[i]*d); };
const frame = (x, y, z, o) => [x[0],x[1],x[2],0, y[0],y[1],y[2],0, z[0],z[1],z[2],0, o[0],o[1],o[2],1];
/* springs: a follower chases its target; what comes back is how far it trails behind */
const SP = {}; const soft = (v, m) => m*Math.tanh(v/m);
function trail(name, to, w, z) { let q = SP[name]; if (!q || ST.snap || !to.every(isFinite)) q = SP[name] = {x:to.slice(), v:to.map(() => 0), to:to.slice()}; const n = Math.ceil(ST.dt/8), h = ST.dt/1000/(n||1); // the target glides between frames, so slow and fast displays move alike
  for (let k = 1; k <= n; k++) for (let i = 0; i < to.length; i++) { const g = mix(q.to[i], to[i], k/n); q.v[i] += (w*w*(g-q.x[i]) - 2*z*w*q.v[i])*h; q.x[i] += q.v[i]*h; } q.to = to.slice(); return q.x.map((x, i) => x-to[i]); }
function marlowe(root, s, o) {
  const {t, mood, view, beat, lv} = o, SET = G.TBG && G.TBG.S && G.TBG.S.set || {}, fit = s.outfit || SET.outfit || 'track', g = fit === 'custom' ? wearLook(s.look && typeof s.look === 'object' ? s.look : s.wear || SET.look) : wear(fit), hp = mood === 'happy' && !s.act && !s.reduce ? .5+.5*sin(t/430) : 0, hop = 0, p = pose(s, t, mood, view), br = s.reduce ? 0 : sin(t/880), nod = beat == null ? 0 : max(0, 1-beat*2.6), tap = beat == null ? 0 : max(0, sin(beat*PI*2-PI*.9))*.32;
  HI = s.high ? 1 : 0; const R = {rim:1, dk:0}, look = clamp(+s.look || 0, -1, 1), lookY = clamp(+s.lookY || 0, -1, 1), sq = p.sq, UP = 6*(p.up == null ? 1 : p.up), sway = p.hip+(s.reduce ? 0 : sin(t/1700)*.6), pel = chain(root, T(sway, hop-hp*.9-sq*5-nod*.7+(p.py||0)+UP, p.pz||0), T(0,80,0), RZ(p.hip*.018), T(0,-80,0)), body = chain(pel, T(0,94,0), RZ(-p.hip*.026+p.tw*.4), RY(p.tw+look*.05), RX(sq*.10+p.bend), T(0,-94+br*.35,0));
  const J = [];
  // planted feet, hips shift over them; the free foot taps
  for (const d of [-1,1]) { const i = d < 0 ? 0 : 1, ay = hop*(d < 0 ? 1.2 : .8)+p.fl[i], free = !p.ft && !s.act && d*p.hip < 0, f = p.ft ? p.ft[i] : [p.st[i], 9+ay, free ? 5 : 0], hip = xf(pel, [d*9.4,77,0]), an = xf(root, f), kn0 = lerp3(hip, an, .50), kn = add(kn0, [root[8],root[9],root[10]], p.ft ? 0 : (free ? 5 : 1)+sq*6+hop*.6); if (p.ft) { const ax = sub(an, hip), l = hypot(...ax)/o.k, u = norm(ax), F = [root[8]/o.k,root[9]/o.k,root[10]/o.k], q = F[0]*u[0]+F[1]*u[1]+F[2]*u[2], w = norm(add(F, u, -q)), b = Math.sqrt(max(1.5, (34.4+UP*.5)*(34.4+UP*.5)-l*l/4)); for (let c = 0; c < 3; c++) kn[c] += w[c]*b*o.k; } J.push([hip, kn, an]);
    const fw = [root[8],root[9],root[10]], A = bone(hip, kn, fw, o.k), B = bone(kn, an, fw, o.k), l = trail('leg'+i, [f[0]+(kn[0]-an[0])/o.k*.5, f[1]+hop, (kn[2]-an[2])/o.k*.5], 15, .35), lx = soft(l[0]*.5, 1.1), lz = soft(l[2]*.5, .9), lag = [0,1,2].map(c => B[c]*lx+B[8+c]*lz), out = sub(norm(sub(kn, hip)), norm(sub(an, kn)));
    if (d < 0) for (const c of [0,1,2]) { A[c] = -A[c]; B[c] = -B[c]; } // +x is the inside of either leg
    for (const q of g.legs) draw(q, A, {rim:1, dk:0, id:d > 0 ? (q.sk ? 1 : 24) : 0, m2:B, bn:[.17,.17,0], eb:out.map(v => v*1.1*o.k), lg:q.lag ? lag : null});
    draw(g.shoe, chain(root, T(f[0], p.ft ? f[1]-9 : ay, f[2]), RY(d*(free ? .5 : p.ft ? .10 : .22)), RX(p.ft ? f[3] || 0 : free ? -tap : hop*.02), S(d*1.24, 1.24, 1.24)), g.shoe.sk && d > 0 ? {rim:1, dk:0, id:1} : R); }
  const loc = q => { const d = [q[0]-root[12],q[1]-root[13],q[2]-root[14]], k2 = o.k*o.k; return [0,4,8].map(c => (d[0]*root[c]+d[1]*root[c+1]+d[2]*root[c+2])/k2); }, shove = (d, m, lim) => { const v = [0,1,2].map(i => soft(d[i], lim)), a = i => root[i]*v[0]+root[4+i]*v[1]+root[8+i]*v[2]; return mul(T(a(0), a(1), a(2)), m); };
  if (g.hem) { const l = trail('hem', loc(xf(body, [0,97,0])), 17, .4); draw(g.hem, chain(pel, T(soft(l[0]*.35,.8), 88+soft(l[1]*.25,.5), 0), S(1,6,1)), {rim:1, dk:0, m2:chain(body, T(0,94,0), S(1,6,1)), bn:[.8,.8,0]}); }
  if (g.tubes && g.tubes.length) { const k2 = o.k*o.k, inv = q => { const d = [q[0]-pel[12],q[1]-pel[13],q[2]-pel[14]]; return [0,4,8].map(c => (d[0]*pel[c]+d[1]*pel[c+1]+d[2]*pel[c+2])/k2); }, JJ = J.map(l => l.map(inv)), l = trail('cloth', loc(xf(pel, [0,70,0])), 9.5, .3), lg = [soft(l[0]*.9, 4), soft(l[1]*.8, 4)]; for (const q of g.tubes) draw(tube(q, JJ, lg), pel, R); }
  draw(g.pelX, pel, R); draw(g.bodyX, body, R);
  draw(g.hip, pel, R); draw(g.torso, chain(body, S(1+br*.006, 1, 1+br*.015)), R); if (g.torsoT) draw(g.torsoT, chain(body, S(1+br*.006, 1, 1+br*.015)), {rim:1, dk:0, t:g.camiT}); if (g.lace) draw(g.lace, chain(body, S(1+br*.006, 1, 1+br*.015)), {rim:1, dk:0, t:g.laceT});
  const arm = (d, el, wr) => { const a = [15.4*d, 123.6+p.sr, 0], out = norm([d, .2, .45]), fit = (u, v, lo, hi) => { const q = sub(v, u), l = hypot(...q); return add(u, norm(q), clamp(l, lo, hi)); }; el = fit(a, el, 21.5, 25.5); wr = fit(el, wr, 20.5, 25);
    let [h, dir, n] = grip(p, d, el, wr); const q = HS['o'+d], kk = !q || ST.snap ? 1 : 1-exp(-ST.dt/70); if (q) { dir = norm(lerp3(q[0], dir, kk)); n = norm(lerp3(q[1], n, kk)); } HS['o'+d] = [dir, n]; if (abs(dir[0]*n[0]+dir[1]*n[1]+dir[2]*n[2]) > .97) n = add(n, [d*.3,.3,.3], 1);
    const k = p.reach && d > 0 ? 1.3 : 1.04; MM.hands[d] = mul(body, mul(bone(wr, add(wr, dir, 1), n), S(d*k, k, k))); draw(handOf(d, h), MM.hands[d], R);
    // one frame carried along the arm without twist: collarbone, upper arm, forearm. Skin then turns towards the hand on its way to the wrist
    const c0 = [8.6*d, 126.4+p.sr*.6, -.4], u0 = norm(sub(a, c0)), u1 = norm(sub(el, a)), u2 = norm(sub(wr, el)); let x1 = norm(cross(u1, out)), z1 = cross(x1, u1); if (d < 0) x1 = x1.map(v => -v); // +x is the front of either arm
    const x0 = turn(x1, u1, u0), z0 = turn(z1, u1, u0), x2 = turn(x1, u1, u2), z2 = turn(z1, u1, u2), M0 = mul(body, frame(x0, sub(a, c0), z0, c0)), M1 = mul(body, frame(x1, sub(el, a), z1, a)), M2 = mul(body, frame(x2, sub(wr, el), z2, el));
    const hx_ = norm(cross(norm(dir), n)), px = hx_[0]*x2[0]+hx_[1]*x2[1]+hx_[2]*x2[2], pz = hx_[0]*z2[0]+hx_[1]*z2[1]+hx_[2]*z2[2]; let tw = -Math.atan2(pz, px); while (tw > PI/2) tw -= PI; while (tw < -PI/2) tw += PI;
    const eb = sub(u1, u2).map(v => v*1.0), ew = [0,1,2].map(c => body[c]*eb[0]+body[4+c]*eb[1]+body[8+c]*eb[2]);
    for (const q of g.sho) draw(q, M0, {rim:1, dk:0, id:q.sk && d > 0 ? 1 : 0, m2:M1, bn:[.75,.30,0]});
    for (const q of d > 0 ? g.armR : g.armL) draw(q, M1, {rim:1, dk:0, id:q.sk && d > 0 ? 1 : 0, m2:M2, bn:[.24,.24,q.sk ? tw : 0], eb:ew}); };
  arm(-1, p.L0, p.L1); arm(1, p.R0, p.R1); if (p.wv) draw(MM.baton, chain(body, T(p.R1[0]+3, p.R1[1]+5, p.R1[2]+4), RZ(sin(t/190)*.06-.12)), R);
  const hd = chain(body, T(0, 131, 0), RY(p.h[1]+look*.36), RX(p.h[0]+lookY*(lookY > 0 ? .25 : .28)+nod*.10+(view === 'title' ? -.30 : 0)), RZ(p.h[2]+(s.reduce ? 0 : sin(t/1300)*.02)), T(0, HC-131, 1.5));
  { const nk = chain(body, T(0,131,0), RY(p.h[1]+look*.36), RX(p.h[0]+lookY*(lookY > 0 ? .25 : .28)+nod*.10+(view === 'title' ? -.30 : 0)), RZ(p.h[2])); draw(MM.neck, chain(body, T(0,123,-.4), S(1,8,1)), {rim:.6, dk:0, m2:chain(nk, T(0,0,-.4), S(1,14,1)), bn:[.35,.45,0]}); } draw(MM.head, hd, {rim:.6, dk:0, t:paint(o.face, faceNow(faceVec(mood === 'neutral' && !o.mouth && !s.act && !s.reduce ? passing(t, HI) : mood, o.mouth, o.blink, round(clamp(look*1.4+(p.wv ? 1 : 0), -1.6, 1.6)*4)/4, round(lookY*1.75*4)/4, (s.blush || 0)+(s.reduce ? 0 : .10+.10*sin(t/11000))+(HI ? .15 : 0)), s.reduce ? 0 : ST.dt, o.blink || FNOW.bl)), z:FNOW.bl = o.blink});
  const hl = s.reduce ? 0 : sin(t/880-.9)*.012 - nod*.03 - hp*.012; draw(MM.hair, chain(hd, T(0,-4,0), RX(hl), S(1-hp*.004, 1+hp*.010, 1), T(0,4,0)), R); if (!g.dry) draw(MM.phones, hd, R);
  // loose curls and hoops trail the head
  const hc = loc(xf(hd, [0,0,0])), up = loc(xf(hd, [0,30,0])), ht = [hc[0], hc[1], (up[0]-hc[0])*.9, (p.h[1]+look*.36)*26, (up[2]-hc[2])*.6];
  [[12,.22,1,1],[14,.24,.8,1.1],[13.2,.24,.8,1.1],[10.5,.26,1.1,.8]].forEach((q, i) => { const l = trail('curl'+i, ht, q[0], q[1]), a = soft((l[0]+l[2])*.55*q[2], 4), b = soft(l[1]*.5*q[3], 3.6), y = soft(l[3]*.012, .13), z = soft(l[4]*.35, 2);
    if (g.hat && !i) return; draw(MM.loose[i], chain(hd, T(a, b, z), T(0,-4,0), RZ(-a*.012), RY(y), RX(hl), S(1, 1+b*.008, 1), T(0,4,0)), R); });
  draw(g.headX, hd, R);
  const hs = trail('hoop', [hc[0]+ht[2]*.4, hc[1], ht[3]*.6], 11, .16), swing = soft((hs[0])*.075, .6), sway2 = soft((hs[1]*.05+hs[2]*.03), .5);
  const ck = 1 + lv*.12 + nod*.05; if (!g.dry) for (const d of [-1,1]) draw(MM.cup, chain(hd, T(d*20.6, -1.2, 0), RY(d*1.40), S(ck)), R); // flat on the ears, cushions against the head
  for (const d of [-1,1]) draw(MM.hoop, chain(hd, T(d*17.7, -9.6, -.2), RZ(-p.h[2]*.8), RY(d*.62), RZ(swing), RX((s.reduce ? 0 : sin(t/700+d)*.05)+sway2)), R);
  if (p.clap > .15) for (let i = 0; i < 5; i++) { const a = i*1.257+.3, q = xf(body, [p.R1[0]+cos(a)*(10+p.clap*8), p.R1[1]+8+sin(a)*(10+p.clap*8), p.R1[2]+6]); draw(ST4[i%4], chain(T(...q), S(o.k*p.clap*.9)), {e:1}); }
  MM.hd = hd; MM.body = body;
  if (mood === 'wince') draw(MM.drop, chain(hd, T(24, 27, 14)), R);
  if (!s.act && (mood === 'happy' || mood === 'proud')) for (let i = 0; i < 4; i++) { const f = (t/900+i*.27)%1; draw(ST4[i], chain(root, T([-46,50,-40,44][i], [140,172,180,122][i]+f*6, 8), S(sin(f*PI)*1.05)), {e:1}); }
  if (mood === 'think' && !s.act) { const n = (t/380|0)%4; for (let i = 0; i < n; i++) draw(MM.dot, chain(root, T(36+i*7, 174+i*5, 8), S(2.4+i*1.2)), R); }
}
let ST4 = [];

/* ---------- props (each at its own origin, on its own base) ---------- */
const PR = {
  speaker(m, w, h, d) { m.next(); m.box(0, 0, 0, w, h, d, {f:'plumHi', t:'plumLt', s:'plum'}, 1.6); for (const x of [-1,1]) for (const y of [.1,.9]) m.box(x*(w/2-3), h*y-1, d/2, 2, 2, 1, 'lit'); },
  crate(m, w, h, d, seed) { m.next(); const r = rng(seed); m.box(0, 0, 0, w, 2, d, 'goldSh'); for (const y of [2,h*.52]) { m.box(0, y, d/2-1, w, h*.34, 2, 'must'); m.box(0, y, -d/2+1, w, h*.34, 2, 'goldSh'); m.box(-w/2+1, y, 0, 2, h*.34, d-5, 'goldSh'); m.box(w/2-1, y, 0, 2, h*.34, d-5, 'goldSh'); }
    const cs = ['red','cream','teal','pink','blue','violet','green','white','must']; for (let z = -d/2+4, i = 0; z < d/2-4; z += 3.2, i++) { m.next(); m.push(chain(T(0,2,z), RX(.1))); m.box((r()-.5)*2, 0, 0, w-7, h+4+r()*4, 2, cs[(i*4+seed)%9]); m.pop(); } },
  cushion(m, r, c, c2) { m.next(); m.ball(0, r*.34, 0, r, r*.38, r*.86, 10, 6, c); m.next(); m.ball(0, r*.68, 0, r*.14, r*.08, r*.14, 6, 4, c2); },
  rug(m, R) { m.id = 3; const cs = ['violet','pink','red','must','cream','teal'], q = [1,.93,.74,.56,.38,.2,0]; for (let i = 0; i < 6; i++) m.disc(.5, R*q[i+1], R*q[i], 24, cs[i]); },
  printer(m) { m.next(); m.box(0, 0, 0, 32, 6, 24, {f:'plumLt', t:'lilac'}, 1); m.box(-8, 2, 12, 9, 2, .8, 'cyan'); m.next(); for (const x of [-14,14]) m.box(x, 6, -4, 3, 30, 3, 'lilac'); m.box(0, 34, -4, 31, 4, 4, 'lilac'); m.next(); m.box(0, 7.6, 1, 20, 1.4, 16, 'blueHi'); },
  stand(m, w, h) { for (const s of [1,-1]) { m.next(); m.tube([[-s*w*.32, 1, s*3],[s*w*.32, h, s*3]], 2.4, 6, s > 0 ? 'grey' : 'greyHi'); } m.next(); m.box(-w*.32, 0, 0, 5, 3, 30, 'greySh'); m.box(w*.32, 0, 0, 5, 3, 30, 'greySh'); m.box(0, h-3.4, 0, w*.8, 3, 24, 'greySh'); m.next(); m.ball(0, h*.5, 5, 3.4, 3.4, 2, 8, 4, 'red'); },
  mic(m) { m.next(); m.lathe([[0,-11],[5.4,-11],[6.2,0],[6.2,3]], 10, 'lilac', 1, true); m.next(); m.lathe([[6.4,2],[6.8,4]], 10, 'gold', 1, true); m.lathe([[6.4,4],[6.4,14],[4.4,19],[0,20.6]], 10, 'greyHi'); for (const a of [-.5,.2,.9]) { m.push(RY(a)); m.box(0, 5, 6.2, .8, 11, .8, 'grey'); m.pop(); } for (const y of [8,12]) { m.push(chain(T(0,y,0), RX(PI/2))); m.ring(6.6, .4, 10, 3, 'grey'); m.pop(); } m.next(); for (const y of [-7,6]) { m.push(chain(T(0,y,0), RX(PI/2))); m.ring(10, 1, 12, 4, 'greySh'); m.pop(); } for (let a = 0; a < 4; a++) { const x = cos(a*PI/2+.6)*10, z = sin(a*PI/2+.6)*10; m.tube([[x,-7,z],[x,6,z]], .9, 4, 'greySh'); } },
  plant(m, hang) { m.next(); m.lathe([[0,0],[6,0],[8,11],[9.4,11],[9.4,14],[7,14],[0,12]], 9, 'red', 1, true); if (hang) { m.next(); for (const a of [0,2.1,4.2]) m.tube([[sin(a)*9,13,cos(a)*9],[0,hang,0]], .7, 3, 'creamSh'); } },
  leaves(m, hang) { const r = rng(9); for (let i = 0; i < 15; i++) { const up = i < 9, n = up ? 20+r()*7 : 15, c = ['leaf','leafHi','leafSh'][i%3]; m.id = 120 + i; m.push(chain(T(0,12,0), RY(i*2.4), RX(up ? .35+(i%3)*.34 : 1.2))); m.quad([0,0,0],[4.4,n*.5,1.4],[0,n,-1.4],[0,n*.5,-.4], c); m.quad([0,0,0],[0,n*.5,-.4],[0,n,-1.4],[-4.4,n*.5,1.4], c); m.pop(); }
    if (hang) for (let k = 0; k < 4; k++) { const a = k*1.6+.4; m.id = 140+k; for (let i = 0; i < 4; i++) m.ball(sin(a)*9*(1+i*.06), 9-i*6.4, cos(a)*9*(1+i*.06), 2.8, 3.6, 2.4, 6, 4, i%2 ? 'leaf' : 'leafHi'); } }
};
/* ---------- set dressing: positions are given as "where it lands on screen at depth z" for the talk camera ---------- */
const EZ = 430;
function setup(W) {
  const wide = W >= 300, B = D2.board(W, 240), fy = wide ? 214 : 212, eyY = wide ? 74 : 138, ey = fy - eyY, ex = wide ? -W*.12 : -W*.06; // board plane: screen y = fy - y
  const at = (sx, z) => { const k = EZ/(EZ-z), x = sx - W/2; return ex + (x - ex)/k; }, yAt = (sy, z) => ey - (sy - eyY)*(EZ-z)/EZ;
  const L = {W, wide, B, fy, ex, ey, at, yAt, mz:wide ? 62 : 140}; L.k = wide ? .86 : .54; L.mx = at(wide ? min(66, B.x*.47) : 38, L.mz); L.my = wide ? yAt(212, 62) : 0; return L;
}
function build(L) {
  const m = new Mesh(), {W, wide, B, at, yAt} = L, zS = -120, sill = wide ? 25 : 42, P = {}, C = B.x-6, r = rng(41), no = [[-99,0],[-99,0],[-99,0],[-99,0]];
  const put = (x, y, z, ry, f, k) => { m.push(chain(T(x,y,z), RY(ry || 0), S(k || 1))); f(m); m.pop(); };
  const block = (X0, X1, y0, h, Z0, Z1, c, wu) => { const sd = c.map(v => v*.72), tp = c.map((v, i) => min(1, v*1.2+[.06,.02,.05][i])); m.quad([X0,y0,Z0],[X1,y0,Z0],[X1,h,Z0],[X0,h,Z0], c, wu); m.quad([X1,y0,Z0],[X1,y0,Z1],[X1,h,Z1],[X1,h,Z0], sd, wu); m.quad([X0,y0,Z1],[X0,y0,Z0],[X0,h,Z0],[X0,h,Z1], sd, wu); m.quad([X0,h,Z0],[X1,h,Z0],[X1,h,Z1],[X0,h,Z1], tp, no); };
  // four depths of tower blocks, long bodies so the high camera sees them drop away
  m.mode = 2; [[-1500,'t1',150,270,150,9],[-900,'t2',105,190,96,10],[-520,'t3',74,120,58,9.5],[-270,'t4',58,84,18,9]].forEach((q, n) => { m.id = 4 + n; let x = -1500 - n*90; while (x < 1700) { const w = q[2]*(.62+r()*.7), h = q[4]+r()*q[3], c = hx(q[1]), Z0 = q[0]+r()*40, cw = q[5]*(-q[0]/900*1.2+.62), cn = max(2, round(w/cw)), rn = (h+900)/(cw*1.12), o = floor(r()*90);
      block(x, x+w, -900, h, Z0, Z0-w*.8, c, [[o,0],[o+cn,0],[o+cn,rn],[o,rn]]); if (r() < .6) { const a = w*(.2+r()*.2), b = 8+r()*q[3]*.12, u = x+w*(.25+r()*.4); block(u, u+a, h, h+b, Z0-4, Z0-30, c, no); if (r() < .6) block(u+a/2, u+a/2+cw*.22, h+b, h+b+22+r()*20, Z0-5, Z0-8, c, no); }
      x += w*(1.02+r()*(n === 3 ? .9 : .5)); } });
  { const z = -300, x = at(wide ? C-32 : W*.62, z), top = yAt(wide ? 24 : 141, z), h0 = wide ? 78 : 58; m.id = 8; block(x-30, x+30, -900, h0, z+14, z-30, hx('t4'), [[3,0],[8,0],[8,80],[3,80]]);
    m.mode = 1; const n = wide ? 6 : 3, H = top-h0, wd = i => mix(13, 1.6, i/n), ln = (a, b, t) => m.tube([a, b], t, 4, 'ink'); m.id = 9; for (let i = 0; i < n; i++) { const a = wd(i), b = wd(i+1), y0 = h0+H*i/n, y1 = h0+H*(i+1)/n; for (const s of [-1,1]) { ln([x+s*a,y0,z],[x+s*b,y1,z],1.6); ln([x+s*a,y0,z],[x-s*b,y1,z],1); } ln([x-a-3,y0,z],[x+a+3,y0,z],1.2); } P.mast = [x, top+3, z]; }
  m.mode = 0;
  // floor boards, sill, posts, beam
  const xl = wide ? -W/2+4 : -W/2-60, z1 = 300; { const n = 23, dz = (z1-zS)/n; for (let i = 0; i < n; i++) { const a = zS+i*dz, off = (i*83)%170; m.id = 1; m.quad([-700,0,a+dz],[700,0,a+dz],[700,0,a],[-700,0,a], 'plumDk'); for (let x = -700-off; x < 700; x += 170) m.quad([x+1,.3,a+dz-1.2],[x+169,.3,a+dz-1.2],[x+169,.3,a],[x+1,.3,a], ['#5a3a63','#4d3260','#442c58'][(i*7+floor((x+999)/170)*5)%3]); } }
  m.next(); m.box(0, 0, zS-4, 1400, sill-5, 8, 'plum'); for (let x = -690; x < 700; x += 22) m.box(x, 3, zS+.8, 17, sill-11, 1.4, 'plumHi'); m.next(); m.box(0, sill-5, zS+2, 1400, 5, 32, {f:'plumLt', t:'lilac'}, 1);
  for (const x of wide ? [at(C+4, zS)] : [at(4, zS), at(W-4, zS)]) { m.next(); m.box(x, sill, zS-6, 6, 260, 6, 'plumLt'); } if (wide) { m.next(); m.box(0, yAt(8, zS), zS-6, W*3, 9, 10, {f:'plumHi', s:'plum', t:'plumLt'}); }
  if (wide) { m.next(); m.quad([xl,0,zS],[xl,0,z1],[xl,330,z1],[xl,330,zS], 'plumHi'); m.next(); m.box(xl+1.5, 0, 60, 3, 10, 356, 'plumLt');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { m.next(); const z = -34-i*25, y = 134+j*25, p = [[xl,y,z],[xl,y,z-23],[xl,y+23,z-23],[xl,y+23,z]], c = [xl+8,y+11.5,z-11.5]; for (let k = 0; k < 4; k++) { const a = p[k], b = p[(k+1)%4]; m.quad(a, b, c, c, (i+j)%2 ? 'violet' : 'plumLt', null, norm(cross(sub(b,a),sub(c,a)))); } }
    m.next(); m.box(xl+15, 84, -66, 30, 3, 74, {f:'goldSh', t:'must'}, .6); m.box(xl+3, 70, -44, 4, 14, 3, 'goldSh'); m.box(xl+3, 70, -88, 4, 14, 3, 'goldSh');
    const cs = ['red','cream','teal','pink','must','violet','green','white','blue']; for (let z = -96, i = 0; z < -62; i++) { const w = 3+(i*7%3); m.next(); m.box(xl+14, 87, z, 16, 18+(i*5%6), w, cs[i*5%9]); z += w+.8; } P.printer = [xl+18, 87, -40, 1.15, .68]; [[212,-26,'red'],[197,-2,'must'],[170,-10,'teal']].forEach(q => { m.next(); m.push(chain(T(xl+.6,q[0],q[1]), RZ(-PI/2))); m.lathe([[11,0],[11,1],[0,1.2]], 18, 'jkt', 1, true); m.disc(1.5, 0, 4, 12, q[2]); m.disc(1.4, 7, 7.8, 18, 'greySh'); m.pop(); }); ['red','must','teal','pink','green'].forEach((c, i) => { m.next(); const z = 96-i*15; m.quad([xl+1,196,z],[xl+1,196,z-13],[xl+1,180,z-6.5],[xl+1,180,z-6.5], c, null, [1,.2,.3]); }); }
  // studio screen: its face lies exactly in the plane z = 0
  { const x0 = B.x-W/2, x1 = x0+B.w, y1 = L.fy-B.y, y0 = y1-B.h, f = wide ? 6 : 5, xc = (x0+x1)/2, fr = {f:'plumHi', t:'lilac', s:'plumLt'}; m.next(); m.box(xc, y1, -4, B.w+f*2, f, 9, fr); m.box(xc, y0-f, -4, B.w+f*2, f, 9, fr); m.box(x0-f/2, y0, -4, f, B.h, 9, fr); m.box(x1+f/2, y0, -4, f, B.h, 9, fr); m.box(xc, y0-2, -8, B.w+4, B.h+4, 6, 'plum');
    m.next(); for (const x of [x0-f/2,x1+f/2]) for (const y of [y0-f+1.4,y1+1.4]) m.box(x, y, .8, 3, 3, 1, 'lit'); m.mode = 1; m.id = 21; ['red','lit','green'].forEach((c, i) => m.box(x1-6-i*7, y0-f*.6, .8, 3, 2, 1, c)); m.mode = 0; m.next(); for (const x of [x0+B.w*.12, x0+B.w*.88]) { m.box(x, 0, -14, 6, y0, 6, 'greySh'); m.box(x, 0, -14, 8, 4, 44, 'greySh'); }
    P.screen = mk(q => { q.mode = 1; q.id = 22; const Y = [y0, y0+12, y0+26, y1-10, y1], c = ['screenSh','screen','screen','screen','screenSh'].map(hx), n = [0,0,1]; for (let i = 0; i < 4; i++) for (const [x, k] of [[x0,0],[x1,0],[x1,1],[x0,0],[x1,1],[x0,1]]) q.v([x,Y[i+k],0], n, c[i+k]); });
    if (!wide) { m.next(); m.box(0, yAt(127, -26), -30, W+90, 200, 8, 'plum'); for (let x = -W/2-30; x < W/2+30; x += 20) m.box(x, yAt(124, -26), -25.6, 15, 190, 1, 'plumHi'); m.next(); m.box(0, yAt(128, -24), -24, W+90, 4, 12, {f:'plumLt', t:'lilac', s:'plumLt'}); } }
  P.pod = [L.mx, L.my, L.mz, 74, 50]; if (wide) put(L.mx, 0, L.mz, 0, () => PR.speaker(m, 74, L.my, 50));
  const kz = wide ? 44 : 34, ky = yAt(wide ? 181 : 188, kz-17), kx0 = at(wide ? B.x+18 : 80, kz), kx1 = at(wide ? B.x+B.w*.76 : W+8, kz); P.kb = {x:(kx0+kx1)/2, y:ky, z:kz, w:kx1-kx0, ry:0};
  put(P.kb.x, 0, kz, 0, () => PR.stand(m, P.kb.w, ky)); put(P.kb.x, 0, 60, 0, () => PR.rug(m, wide ? 118 : 74));
  if (wide) { const mx = at(B.x+B.w-26, 30); put(mx, 0, 26, -.12, () => PR.crate(m, 46, 9, 32, 3)); P.mon = [mx, 15, 26, -.16, .86]; [[.42,88,17,'red','must'],[.56,96,14,'must','red'],[.2,98,14,'teal','cream']].forEach((c, i) => put(at(B.x+B.w*c[0], 90), 0, c[1], i ? -.3 : .3, () => PR.cushion(m, c[2], c[3], c[4])));
    put(at(23, -8), 0, -8, .5, () => PR.crate(m, 46, 30, 36, 5)); P.tt = [at(24, -8), 40, -8, .5, .92]; put(xl+30, 0, -66, 1.1, () => PR.speaker(m, 50, 62, 34)); P.tall = [xl+30, 0, -66, 1.1];
    P.mic = [at(C-13, 6), yAt(134, 6), 6, .8]; P.boom = [[at(C-8,-60), 0, -60],[at(C-6,-60), yAt(102,-60), -60],[at(C-13,6), yAt(116,6), 6]]; P.lava = [at(C-34, zS+4), sill, zS+6, 1.2]; P.plant = L.loft ? [at(118,-100), sill, -112, 1.15, 0] : [at(C-15, -60), yAt(66, -60), -60, .9, 60]; P.cat = [at(C-14, zS+6), sill, zS+8, 1]; P.poster = {x:xl+.7, y:118, z:34, w:52, h:66, wall:1}; P.disco = [at(C-13, -40), yAt(24, -40), -40, 8]; P.lights = [[at(48,zS+20), yAt(9,zS+20), zS+20],[at((48+C)/2+4,-40), yAt(9,-40), -40],[at(C+2,-20), yAt(8,-20), -20]]; }
  else { P.mon = [at(W-22, 66), 0, 66, -.3, .8]; put(at(116, 60), 0, 78, .2, () => PR.cushion(m, 15, 'red', 'must')); put(at(146, 60), 0, 86, -.3, () => PR.cushion(m, 12, 'teal', 'cream'));
    P.tt = [at(98, zS+6), sill, zS+4, .1, .86]; P.lava = [at(130, zS+4), sill, zS+6, 1.1]; P.plant = [at(W*.69, zS+4), sill, zS+4, .9, 0]; P.cat = [at(W-44, zS+6), sill, zS+8, .95]; P.printer = [at(W-18, zS+4), sill, zS+4, -.2, .8]; P.poster = {x:at(16, -100), y:yAt(162, -100), z:-100, w:30, h:36, wall:0}; P.disco = [at(W*.5, -50), yAt(145, -50), -50, 8]; P.mic = [at(82, 20), yAt(166, 20), 20, .6]; P.boom = [[at(100,-10), 0, -10],[at(100,-10), yAt(147,-10), -10],[at(82,20), yAt(152,20), 20]]; P.lights = [[at(-4,-16), yAt(130,-16), -16],[at(W/2,-16), yAt(130,-16), -16],[at(W+4,-16), yAt(130,-16), -16]]; }
  m.next(); m.tube(P.boom, 1.9, 6, 'grey'); m.next(); m.ball(...P.boom[1], 3.6, 3.6, 3.6, 8, 5, 'red'); m.next(); m.cyl(P.boom[0][0], 0, P.boom[0][2], 10, 9, 3, 10, 'greySh'); put(P.mic[0], P.mic[1], P.mic[2], .1, PR.mic, P.mic[3]);
  put(P.printer[0], P.printer[1], P.printer[2], P.printer[3], PR.printer, P.printer[4]);
  // string lights: wire is static, bulbs come in two blinking sets
  const bl = [new Mesh(), new Mesh()], lc = ['lit','pink','green','red','cyan']; P.bulbs = []; let q = 0; m.id = 23; for (let k = 0; k < 2; k++) { const a = P.lights[k], b = P.lights[k+1], n = wide ? 5 : max(5, round(W/36)), sag = wide ? 13 : 8, A = u => { const p = lerp3(a, b, u); p[1] -= sag*4*u*(1-u); return p; }, w = []; for (let i = 0; i <= 10; i++) w.push(A(i/10)); m.tube(w, .7, 3, 'ink'); for (let i = 0; i < n; i++) { const p = A((i+.5)/n), c = lc[q%5], M = bl[q%2]; M.mode = 0; M.id = 24; M.box(p[0], p[1]-2.4, p[2], 2.4, 2.6, 2.4, 'ink'); M.mode = 1; M.id = 25; M.ball(p[0], p[1]-5, p[2], 2.9, 3.5, 2.9, 7, 5, c); P.bulbs.push([p[0], p[1]-5, p[2], c, q%2]); q++; } }
  P.bl = bl.map(b => bake(b)); P.stat = bake(m); P.keys = {b:gl.createBuffer(), n:0}; P.kkey = null; return P;
}
/* 61 real keys; rebuilt only when the sounding set changes */
function keys(P, set) {
  const k = set.join(); if (k === P.kkey) return; P.kkey = k; const m = new Mesh(), K = P.kb, kw = (K.w-8)/36, on = {}; set.forEach(n => on[n] = 1); m.push(T(K.x, K.y, K.z));
  m.id = 60; m.box(0, 0, 0, K.w, 5, 36, {f:'plum', t:'plumLt', s:'plumHi'}, .6); m.box(0, 5, -12.5, K.w, 5, 11, {f:'plumHi', t:'plumLt', s:'plumHi'}, 1); m.id = 61; m.mode = 1; m.box(-K.w*.1, 10, -12.5, K.w*.16, .6, 6, 'cyan'); m.box(K.w*.06, 10, -12.5, K.w*.1, .6, 3, 'red'); m.mode = 0; for (let i = 0; i < 6; i++) m.box(K.w*(.18+i*.045), 10, -12.5, 3, 1.4, 3, i%2 ? 'cream' : 'must'); m.id = 62; m.box(0, 5, 5.6, K.w-6, .8, 24.6, 'ink');
  let x = -K.w/2+4, w = 0; for (let n = 36; n <= 96; n++) { const d = on[n]; if (![1,3,6,8,10].includes(n%12)) { m.id = 63+(w&1); m.mode = d ? 1 : 0; m.push(chain(T(x+kw/2, 5.6, -6), RX(d ? .075 : 0))); m.box(0, 0, 11.6, kw-.5, 2.4, 23, d ? (n < 60 ? 'blueHi' : 'redHi') : {f:'creamSh', t:'white', s:'creamSh'}); m.pop(); x += kw; w++; } else { m.id = 65; m.mode = d ? 1 : 0; m.push(chain(T(x, 7.6, -6), RX(d ? .09 : 0))); m.box(0, 0, 7, kw*.62, 2.9, 14, d ? (n < 60 ? 'blue' : 'red') : {f:'plum', t:'jkt', s:'ink'}); m.pop(); } }
  bake(m, P.keys);
}
/* ---------- moving parts, shared by every layout ---------- */
const DY = {}; let mon = null, poster = null, faces = {};
function buildDyn() {
  DY.cone = mk(m => { m.push(RX(PI/2)); m.id = 171; m.lathe([[1,0],[1,.16],[.84,.2]], 14, 'grey', 1, true); m.id = 172; m.lathe([[.84,.12],[.42,.05]], 14, 'plumDk'); m.id = 173; m.lathe([[.42,.05],[.36,.16],[0,.24]], 10, 'green'); m.pop(); });
  DY.arc = [0,1,2].map(n => mk(m => { m.mode = 1; m.id = 10; const r = 9+n*8.5; for (const s of [-1,1]) for (let i = 0; i < 9; i++) { const a = -.8+i*1.6/9, b = a+1.6/9, P = (g, q) => [s*cos(g)*q, sin(g)*q, 0]; m.quad(P(a,r),P(a,r+2.6),P(b,r+2.6),P(b,r), ['green','green','greenSh'][n]); } }));
  DY.beacon = mk(m => { m.mode = 1; m.box(0, -2, 0, 5, 5, 5, 'red'); }, 11);
  DY.mon = mk(m => { m.id = 66; m.box(0, 0, 0, 44, 32, 24, {f:'greyHi', t:'lilacHi', s:'grey'}, 1.4); m.box(0, 4, -14, 32, 24, 10, 'grey'); m.id = 67; m.mode = 4; m.quad([-18,5,12.6],[18,5,12.6],[18,28,12.6],[-18,28,12.6],'white'); m.mode = 1; m.id = 68; m.box(17, 1.6, 12.4, 2, 1.6, .6, 'green'); });
  DY.nozzle = mk(m => { m.box(0, 0, 0, 8, 7, 7, 'lit'); m.lathe([[0,-3],[2.4,0]], 5, 'lit2'); }, 69); DY.rail = mk(m => m.box(0, 0, 0, 30, 3, 3, 'greyHi'), 70); DY.part = mk(m => { m.box(0, 0, 0, 9, .5, 9, 'red'); m.box(0, .5, 0, 6, .5, 6, 'redHi'); }, 71);
  DY.ttb = mk(m => { m.box(0, 0, 0, 48, 8, 36, {f:'plumLt', t:'lilac', s:'plumHi'}, 1); m.box(17, 1.6, 18, 7, 2, .8, 'green'); m.cyl(19, 8, -11, 4, 4, 3, 8, 'greyHi'); }, 72);
  DY.disc = mk(m => { m.id = 73; m.lathe([[0,0],[16,0],[16,1.6],[13,1.8]], 18, 'jkt', 1, true); m.disc(1.8, 9.4, 13, 18, 'greySh'); m.disc(1.8, 5.4, 9.4, 18, 'jkt'); m.id = 74; m.disc(2.1, 0, 5.4, 12, 'red'); m.id = 73; for (const a of [0,PI]) { m.push(RY(a)); m.quad([-2.4,2.3,15],[2.4,2.3,15],[1.2,2.3,6],[-1.2,2.3,6],'greyHi'); m.pop(); } m.id = 74; m.box(3, 2.1, 0, 2.4, .4, 2.4, 'cream'); }); DY.tarm = mk(m => { m.tube([[0,3,0],[-1,3.4,17],[-7,2,23]], 1, 5, 'white'); m.box(-8, 0, 24, 4, 2.4, 5, 'cream'); }, 75);
  DY.lbase = mk(m => { m.lathe([[0,0],[7.4,0],[4.8,8],[6,10],[0,10]], 10, 'greyHi', 1, true); m.push(T(0,34,0)); m.lathe([[0,0],[4.4,0],[3,6],[0,6]], 10, 'greyHi', 1, true); m.pop(); }, 76);
  DY.glass = mk(m => { m.mode = 1; m.lathe([[5.6,10],[7.6,18],[6.4,27],[4.2,34]], 10, ['#7a2f8e','#9a357f','#6a2f8e']); }, 77); DY.blob = mk(m => { m.mode = 1; m.ico(0, 0, 0, 1, 'lit2'); m.ico(-.25, .3, .5, .55, 'mustHi'); }, 78);
  DY.leaf = mk(m => PR.leaves(m, 0)); DY.leafH = mk(m => PR.leaves(m, 1)); DY.pot = mk(m => PR.plant(m, 0)); DY.potH = mk(m => PR.plant(m, 52));
  DY.poster = mk(m => { m.box(0, 0, 0, 1, 1, 1, 'cream'); m.mode = 3; m.id = 80; m.quad([-.5,0,1.1],[.5,0,1.1],[.5,1,1.1],[-.5,1,1.1],'white'); }, 79);
  DY.disco = mk(m => { const r = rng(3), cs = ['lilac','plumLt','lilacHi','tealHi','pink','greyHi','white','lit']; m.mode = 1; for (let j = 0; j < 9; j++) for (let i = 0; i < 14; i++) { const V = (a, b) => { const A = a/14*2*PI, B = b/9*PI; return [sin(A)*sin(B), -cos(B), cos(A)*sin(B)]; }; m.quad(V(i+.06,j+.05), V(i+.94,j+.05), V(i+.94,j+.95), V(i+.06,j+.95), cs[r()*8|0]); } m.ball(0,0,0,.93,.93,.93,10,7,'greySh'); }, 81);
  DY.catb = mk(m => { m.id = 82; m.ball(0, 8.6, 0, 10, 9.6, 8, 10, 7, '#c3c0da'); m.ball(0, 15, 1.4, 7, 9, 6.4, 9, 6, '#c3c0da'); m.id = 83; m.ball(0, 13, 4.4, 4.2, 8, 4.2, 8, 6, 'white'); for (const s of [-1,1]) m.ball(s*4, 2, 7, 3.2, 2.2, 3.6, 7, 4, 'white'); m.id = 84; m.push(chain(T(0,20,1.4), RX(PI/2))); m.ring(6, 1.2, 10, 4, 'red'); m.pop(); m.ico(0, 17.6, 8, 2, 'gold'); });
  const cat = (m, shut) => { m.id = 85; m.ball(0, 0, 0, 10.4, 8.8, 8.4, 12, 8, '#c3c0da'); for (const s of [-1,1]) { m.push(chain(T(s*6.4,5.4,0), RZ(-s*.28))); m.id = 85; m.lathe([[4.4,0],[0,8.6]], 4, '#c3c0da', .7, true); m.id = 86; m.quad([-2,1,3],[2,1,3],[0,6,1.8],[0,6,1.8],'pink',null,[0,0,1]); m.pop(); } m.id = 87; m.ball(0, -3.4, 6.2, 5, 3.4, 3.4, 9, 5, 'white'); m.mode = 1; m.id = 88; m.quad([-1.4,-1.8,9.8],[0,-3.2,9.8],[0,-3.2,9.8],[1.4,-1.8,9.8],'pink'); for (const s of [-1,1]) { m.push(T(s*4.6,1.4,8.6)); if (shut) m.quad([-2.4,-1,0],[2.4,-1,0],[2.4,.3,0],[-2.4,.3,0],'leafHi'); else { m.quad([-2.6,-2.4,0],[2.6,-2.4,0],[2.6,2.4,0],[-2.6,2.4,0],'leafHi'); m.quad([-.7,-2.2,.5],[.7,-2.2,.5],[.7,2.2,.5],[-.7,2.2,.5],'ink'); } m.pop(); } };
  DY.cath = mk(m => cat(m, 0)); DY.cath2 = mk(m => cat(m, 1)); DY.tail = mk(m => { m.tube([[0,0,0],[5,0,1],[9,2,1],[11,6,1]], 2.4, 6, '#c3c0da', 2); m.ball(11, 7.4, 1, 2.3, 3, 2.3, 6, 4, 'white'); }, 89);
  ST4 = ['lit','cyan','greenHi','pink'].map(c => mk(m => { m.mode = 1; for (let i = 0; i < 4; i++) { m.push(RZ(i*PI/2)); m.quad([-1.5,0,0],[1.5,0,0],[0,6.4,0],[0,6.4,0], c); m.pop(); } }, 174));
  DY.halo = {}; for (const c of ['lit','pink','green','red','cyan','lit2','lilac']) DY.halo[c] = mk(m => { m.quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0], c); }); DY.shadow = mk(m => m.quad([-1,0,1],[1,0,1],[1,0,-1],[-1,0,-1],'ink'));
  mon = canvasTex(36, 23, () => {}); poster = canvasTex(26, 34, R => { R(0,0,26,34,'cream'); R(2,2,22,20,'violet'); for (const [r, c] of [[4,'mustHi'],[7,'pink'],[10,'red']]) for (let a = PI*1.1; a < PI*1.92; a += .05) { const x = 13+cos(a)*r, y = 15+sin(a)*r; if (x > 2 && x < 24 && y > 2) R(floor(x), floor(y), 1, 1, c); } R(12,13,2,2,'red'); R(12,15,2,7,'white'); R(10,19,6,1,'white'); [[7,4,6,4,4,3],[17,27,21,17,17,5]].forEach((g, i) => { for (let j = 0; j < 5; j++) for (let k = 0; k < g[5]; k++) if (g[j] >> (g[5]-1-k) & 1) R(8+i*5+k, 25+j, 1, 1, 'redSh'); }); }); T0 = poster.t;
}
function monitor(t, beat) { const st = beat == null ? (t/170|0)%8 : ((t/500|0)%4)*2+(beat >= .5 ? 1 : 0), k = ''+st; if (mon.key === k) return; mon.key = k; const R = mon.R, pat = [0b10010010,0b00100101,0b10101011], cl = ['red','green','lit']; R(0,0,36,23,'#17223f'); R(1,1,34,3,'plumLt'); R(2,2,6+st,1,'greenHi'); for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const on = pat[j] >> (7-i) & 1; R(2+i*4, 6+j*4, 3, 3, i === st ? (on ? 'white' : 'lilac') : on ? cl[j] : '#3a3570'); } for (let i = 0; i < 16; i++) { const h = 1+floor(hash(st*31+i)*4); R(2+i*2, 22-h, 1, h, 'cyan'); } up(mon.t, mon.c); curT = null; }

/* ---------- camera ---------- */
let NF = [14,3600]; // near and far of the camera in use, so the ink pass can measure real gaps
function camTalk(L, W, H, px, py, t, still) { NF = [60,3200]; const dr = 0, ex = L.ex + px*17 + dr*sin(t/3700)*2.6, ey = L.ey - py*9 + dr*sin(t/4900)*1.5, ez = EZ, n = 60, f = 3200, k = n/ez, l = (-W/2-ex)*k, r = (W/2-ex)*k, tp = (L.fy-ey)*k, b = (L.fy-H-ey)*k;
  // off-axis frustum: whatever the eye does, the plane z = 0 (the studio screen) stays pixel-fixed
  return {VP:mul([2*n/(r-l),0,0,0, 0,2*n/(tp-b),0,0, (r+l)/(r-l),(tp+b)/(tp-b),-(f+n)/(f-n),-1, 0,0,-2*f*n/(f-n),0], T(-ex,-ey,-ez)), eye:[ex,ey,ez], x:[1,0,0], y:[0,1,0], z:[0,0,1]}; }
function camLook(W, H, eye, tg, fov, sx, sy, roll) { NF = [14,3600]; const z = norm(sub(eye, tg)), x0 = norm(cross([0,1,0], z)), y0 = cross(z, x0), c = cos(roll), s = sin(roll), x = [0,1,2].map(i => x0[i]*c+y0[i]*s), y = [0,1,2].map(i => y0[i]*c-x0[i]*s), n = 14, f = 3600, g = 1/Math.tan(fov/2), d = a => -(a[0]*eye[0]+a[1]*eye[1]+a[2]*eye[2]);
  const P = [g*H/W,0,0,0, 0,g,0,0, 1-2*sx/W,-(1-2*sy/H),-(f+n)/(f-n),-1, 0,0,-2*f*n/(f-n),0], V = [x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, d(x),d(y),d(z),1]; return {VP:mul(P, V), eye, x, y, z, hz:sy - z[1]/hypot(z[0],z[2])*g*H/2}; }

/* ---------- frame ---------- */
const DEF = {t:0, mood:'neutral', talking:false, beat:null, level:0, look:0, wave:false, night:false, px:0, py:0, decor:[], dust:0, view:'talk', keys:[], reduce:false};
let lay = {}, geo = {}, ready = false, seen = [];
function ensure() { if (!ready) { init(); buildMarlowe(); buildDyn(); ready = true; } }
/* tap targets in logical pixels for the talk camera, from the live pose. Test the small ones first: badge, hand, face, headphones, hair, body */
function hits(W, H) {
  ensure(); const [L, P] = layoutFor(W|0, 'talk'), c = camTalk(L, W, H, 0, 0, 0, true), p = ST.p && ST.v === 'talk' ? ST.p : {hip:-3, R1:[25.5,80,9], h:[0,0,0], bend:0}, V = c.VP, root = chain(T(L.mx, L.my, L.mz), RY(.10), S(L.k)), body = chain(root, T(p.hip,0,0), T(0,94,0), RX(p.bend), T(0,-94,0)), I0 = ID();
  const box = (m, x, y, z, a, b, d, least) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const i of [-1,1]) for (const j of [-1,1]) for (const k of [-1,1]) { const q = xf(m, [x+i*a, y+j*b, z+k*d]), w = V[3]*q[0]+V[7]*q[1]+V[11]*q[2]+V[15], u = ((V[0]*q[0]+V[4]*q[1]+V[8]*q[2]+V[12])/w*.5+.5)*W, v = (.5-(V[1]*q[0]+V[5]*q[1]+V[9]*q[2]+V[13])/w*.5)*H; x0 = min(x0,u); x1 = max(x1,u); y0 = min(y0,v); y1 = max(y1,v); }
    const g = max(0, (least||0)-(x1-x0))/2, h = max(0, (least||0)-(y1-y0))/2; x0 = clamp(round(x0-g),0,W); x1 = clamp(round(x1+g),0,W); y0 = clamp(round(y0-h),0,H); y1 = clamp(round(y1+h),0,H); return x1-x0 > 3 && y1-y0 > 3 ? [x0,y0,x1-x0,y1-y0] : null; };
  const at = q => T(q[0],q[1],q[2]), dec = (n, f) => seen.includes(n) ? f() : null, q = P.poster;
  return {hair:box(body,0,HC+8,-6,42,37,4), headphones:box(body,0,HC+12,0,28,21,5), face:box(body,0,HC-4,12,16,15,4), hand:box(body,p.R1[0],p.R1[1]+(p.open ? 8 : -3),p.R1[2],7,p.open ? 9 : 6,3,14), badge:box(body,-9.2,121.4,11,3,3,1,12), body:box(root,p.hip*.6,66,0,24,66,6),
    speaker:L.wide ? box(I0,P.pod[0],P.pod[1]/2,P.pod[2],37,P.pod[1]/2,25) : null, mic:box(at(P.mic),0,4*P.mic[3],0,11*P.mic[3],17*P.mic[3],8*P.mic[3]), turntable:dec('turntable',() => box(at(P.tt),0,6*P.tt[4],0,26*P.tt[4],7*P.tt[4],16)), cat:dec('cat',() => box(at(P.cat),0,20*P.cat[3],0,12*P.cat[3],20*P.cat[3],8)), lava:dec('lava',() => box(at(P.lava),0,20*P.lava[3],0,8*P.lava[3],20*P.lava[3],6)),
    plant:dec('plant',() => P.plant[4] ? box(at(P.plant),0,8,0,14,26,8) : box(at(P.plant),0,18*P.plant[3],0,15*P.plant[3],18*P.plant[3],8)), disco:dec('disco',() => box(at(P.disco),0,0,0,P.disco[3],P.disco[3],P.disco[3],16)), poster:dec('poster',() => q.wall ? box(I0,q.x,q.y+q.h/2,q.z,1,q.h/2,q.w/2) : box(I0,q.x,q.y+q.h/2,q.z,q.w/2,q.h/2,1)),
    keyboard:box(I0,P.kb.x,P.kb.y+5,P.kb.z,P.kb.w/2,5,18), monitor:box(at(P.mon),0,16*P.mon[4],0,22*P.mon[4],16*P.mon[4],12*P.mon[4])};
}
function layoutFor(W, view) { const loft = view !== 'talk', k = loft ? 'loft' : 'w'+W; if (!geo[k]) { const ks = Object.keys(geo); if (ks.length > 3) { const o = geo[ks[0]]; [o.stat, o.keys, o.screen, o.bl[0], o.bl[1]].forEach(b => gl.deleteBuffer(b.b)); delete geo[ks[0]]; delete lay[ks[0]]; } const L = setup(loft ? 430 : W); L.loft = loft; lay[k] = L; geo[k] = build(L); } return [lay[k], geo[k]]; }
function inkPass() {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, rw, rh); gl.disable(gl.DEPTH_TEST); gl.useProgram(P2.p); gl.bindBuffer(gl.ARRAY_BUFFER, quadB); for (let i = 1; i < 6; i++) gl.disableVertexAttribArray(i); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, depT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, colT); curT = null;
  gl.uniform1i(P2.a, 0); gl.uniform1i(P2.z, 1); gl.uniform2f(P2.R, rw, rh); gl.uniform3fv(P2.ink, hx('ink')); gl.uniform3fv(P2.hk, hx('hairDk')); gl.uniform2f(P2.nf, NF[0], (NF[1]-NF[0])/NF[1]); gl.uniform1f(P2.thick, 3); gl.uniform1f(P2.wd, max(1, rh/960*.72)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
}
/* her in a look (or a preset id), on a plain ground; made on demand, kept */
const TH = new Map(); let thc = null;
function lookThumb(look, big) {
  const preset = typeof look === 'string' && OUTFITS[look], L = preset ? null : lookFits(look), key = (preset ? look : Object.values(L).join())+(big ? '@big' : ''), OK = big ? 4 : 1; if (TH.has(key)) return TH.get(key); ensure();
  const keep = Object.assign({}, ST), sp = Object.assign({}, SP), W = 96, H = 144, ow = rw, oh = rh; for (const k in SP) delete SP[k]; let url = '';
  try { size(W*4, H*4); curT = null; const cam = camLook(W, H, [34,104,430], [1,99,0], .50, W/2, H/2, 0), bg = hx('plumHi'); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, rw, rh); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clearColor(bg[0], bg[1], bg[2], 0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); for (let i = 0; i < 6; i++) gl.enableVertexAttribArray(i); gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(P0.p); gl.uniformMatrix4fv(P0.VP, false, new Float32Array(cam.VP)); gl.uniform3fv(P0.eye, cam.eye); gl.uniform3fv(P0.L, norm([-.3,.5,.81])); gl.uniform3fv(P0.cr, cam.x); for (const n of ['l0','l1']) gl.uniform3f(P0[n], 0, 9999, 0); for (const n of ['c0','c1','fc']) gl.uniform3f(P0[n], 0, 0, 0); gl.uniform1f(P0.fog0, 9999); gl.uniform1f(P0.nt, 0); gl.uniform1i(P0.tx, 0);
    ST.t = -1e9; marlowe(RY(.12), {t:7000, outfit:preset ? look : 'custom', look:L, reduce:true}, {t:7000, mood:'neutral', view:'talk', beat:null, lv:0, blink:false, mouth:0, face:faces[2] || (faces[2] = new Face(2)), k:1}); inkPass();
    if (!thc) { thc = document.createElement('canvas'); } thc.width = W*OK; thc.height = H*OK; const x = thc.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(glc, 0, 0, W*OK, H*OK); url = thc.toDataURL();
  } finally { for (const k in ST) delete ST[k]; Object.assign(ST, keep); for (const k in SP) delete SP[k]; Object.assign(SP, sp); if (ow) size(ow, oh); }
  if (TH.size > 80) TH.delete(TH.keys().next().value); TH.set(key, url); return url; }
function scene3(ctx, W, H, S0) {
  if (S0 && S0.view === 'explore' && api.explore) return api.explore(ctx, W|0, H|0, S0);
  W |= 0; H |= 0; ensure(); if (S0) seen = S0.decor || [];
  const s = Object.assign({}, DEF, S0), t = +s.t || 0, view = s.view === 'home' || s.view === 'title' ? s.view : 'talk', night = !!s.night, has = {}; (s.decor || []).forEach(k => has[k] = 1);
  const px = clamp(+s.px || 0, -1, 1), py = clamp(+s.py || 0, -1, 1), beat = s.beat == null ? null : ((s.beat%1)+1)%1, lv = clamp(+s.level || 0, 0, 1), mood = AFACE[s.act] || (EXPR[s.mood] ? s.mood : 'neutral'), still = s.reduce, wide = W >= 300;
  pace(); size(round(W*pxs(W)), round(H*pxs(W))); const [L, P] = layoutFor(W, view); tris = 0; curT = null;
  const M0 = [L.mx, L.my, L.mz], col = W/3, d = 0; let cam, fk, root;
  if (view === 'talk') { cam = camTalk(L, W, H, px, py, t, still); fk = L.k*EZ/(EZ-L.mz-12*L.k); root = chain(T(...M0), RY(.10), S(L.k)); }
  else if (view === 'home') { const a = .24+px*.10, dist = (wide ? 220 : 268)*(+s.zoom || 1), tg = [M0[0], M0[1]+112*L.k, M0[2]], e = [tg[0]+sin(a)*dist, tg[1]+38-py*14+d*sin(t/4300)*3, tg[2]+cos(a)*dist]; cam = camLook(W, H, e, tg, .84, col*.5, wide ? 154 : 158, .02); fk = L.k*H/(2*Math.tan(.42)*(dist-16)); root = chain(T(...M0), RY(.2+(+s.turn || 0)), S(L.k)); }
  else { const a = .44+px*.09+d*sin(t/5200)*.035, dist = wide ? 158 : 206, tg = [M0[0]+3, M0[1]+122*L.k, M0[2]+4], e = [tg[0]+sin(a)*dist*.87, tg[1]+dist*.5-py*12+d*sin(t/4300)*3, tg[2]+cos(a)*dist*.87]; cam = camLook(W, H, e, tg, 1.0, col*.48, wide ? 146 : 150, .12); fk = L.k*H/(2*Math.tan(.5)*(dist-24)); root = chain(T(...M0), RY(.36), S(L.k)); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, rw, rh); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(P1.p); gl.bindBuffer(gl.ARRAY_BUFFER, quadB); for (let i = 1; i < 6; i++) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const hz = view === 'talk' ? (wide ? 142 : 166) : max(40, cam.hz+34); gl.uniform2f(P1.R, W, H); gl.uniform2f(P1.off, px*-10, view === 'talk' ? py*-4 : 0); gl.uniform1f(P1.hz, hz); gl.uniform1f(P1.pw, night ? 1.5 : 1.15); gl.uniform1f(P1.nt, night ? 1 : 0); gl.uniform1f(P1.tm, t/1000); gl.uniform2f(P1.moon, wide ? 62 : W-34, view === 'talk' ? (wide ? 18 : 144) : 18); gl.uniform3fv(P1.b, [0,1,2,3,4,5,6].flatMap(i => hx((night ? 'n' : 's')+i))); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); for (let i = 0; i < 6; i++) gl.enableVertexAttribArray(i); gl.activeTexture(gl.TEXTURE0);
  const lit = has.lava ? P.lava : P.lights[1], LD = norm(view === 'talk' ? [-.30,.50,.81] : [.05,.66,.75]), U = Q => { gl.useProgram(Q.p); gl.uniformMatrix4fv(Q.VP, false, new Float32Array(cam.VP)); gl.uniform3fv(Q.eye, cam.eye); if (Q.L) { gl.uniform3fv(Q.L, LD); gl.uniform3fv(Q.cr, cam.x); gl.uniform3f(Q.l0, lit[0], lit[1]+16, lit[2]+14); gl.uniform3fv(Q.c0, has.lava ? [.55,.18,.10] : [.34,.20,.08]); gl.uniform3f(Q.l1, P.mon[0]-8, P.mon[1]+20, P.mon[2]+40); gl.uniform3f(Q.c1, .08, .30, .30); gl.uniform1f(Q.fog0, 520); } };
  U(P0); gl.uniform3fv(P0.fc, hx(night ? 'n3' : 's3')); gl.uniform1f(P0.nt, night ? 1 : 0); gl.uniform1i(P0.tx, 0);
  const kick = max(lv, beat == null ? 0 : max(0, 1-beat*2.4)), PRP = {}; draw(P.stat, null, PRP); keys(P, (s.keys || []).map(n => n|0)); draw(P.keys, null, {rim:0}); draw(P.screen, null, {e:1+(+s.dust || 0)*.5});
  const on = beat == null ? (t/500|0)%2 : beat < .5 ? 0 : 1; for (const i of [0,1]) draw(P.bl[i], null, {e:on === i ? 1 : .42});
  const mt = P.mast, ph = (t/260|0)%5; draw(DY.beacon, T(...mt), {e:t%1000 < 620 ? 1.1 : .5}); for (let n = 0; n < 3; n++) if (n <= ph) draw(DY.arc[n], T(mt[0], mt[1], mt[2]+n+2), {e:ph === n ? 1.25 : .8});
  const cone = (m, x, y, z, r) => draw(DY.cone, chain(m, T(x, y, z), S(r, r, r*(1+kick*.9))), {rim:.3}); if (wide || view !== 'talk') { const R = min(15, P.pod[1]*.42), m = T(P.pod[0], 0, P.pod[2]); for (const q of [-1,1]) cone(m, q*18, P.pod[1]*.5, 25.3, R*(1+kick*.03)); const n = chain(T(P.tall[0], 0, P.tall[2]), RY(P.tall[3])); cone(n, 0, 20, 17.3, 15); cone(n, 0, 47, 17.3, 9); }
  monitor(t, beat); draw(DY.mon, chain(T(...P.mon.slice(0,3)), RY(P.mon[3]), S(P.mon[4])), {t:mon.t});
  { const q = P.printer, m = chain(T(q[0], q[1], q[2]), RY(q[3]), S(q[4])), h = min(9, (t/90)%260/26); draw(DY.part, chain(m, T(0, 9, 1), S(1, max(.2, h), 1))); draw(DY.rail, chain(m, T(0, 15+h, -1))); draw(DY.nozzle, chain(m, T(sin(t/210)*7, 13+h, 1.6))); }
  if (has.turntable) { const q = P.tt, m = chain(T(q[0], q[1], q[2]), RY(q[3]), S(q[4])); draw(DY.ttb, m); draw(DY.disc, chain(m, T(-6, 8.4, 0), RY(-t/1000*PI*1.1))); draw(DY.tarm, chain(m, T(19, 8, -11), RY(-.12+sin(t/900)*.03))); }
  if (has.lava) { const q = P.lava, m = chain(T(q[0], q[1], q[2]), S(q[3])); draw(DY.lbase, m); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); draw(DY.glass, m); gl.disable(gl.CULL_FACE); for (let k = 0; k < 5; k++) { const a = t/(2300+k*700)+k*1.7, r = [3.5,2.8,2.3,1.9,1.7][k]; draw(DY.blob, chain(m, T(sin(a*1.7+k)*2, 21+cos(a)*9, 0), S(r, r*(1.1+sin(a)*.2), r))); } }
  if (has.plant) { const q = P.plant, m = chain(T(q[0], q[1], q[2]), S(q[3])), sw = still ? 0 : sin(t/1100)*.05; if (q[4]) { const g = chain(m, T(0, 52, 0), RZ(sw*.8), T(0, -52, 0)); draw(DY.potH, g); draw(DY.leafH, g); } else { draw(DY.pot, m); draw(DY.leaf, chain(m, RZ(sw))); } }
  if (has.poster) { const q = P.poster; draw(DY.poster, chain(T(q.x, q.y, q.z), RY(q.wall ? PI/2 : 0), S(q.w, q.h, 1)), {t:poster.t}); }
  if (has.disco) { const q = P.disco; draw(DY.disco, chain(T(q[0], q[1], q[2]), RY(t/900), S(q[3]))); draw(DY.rail, chain(T(q[0], q[1]+q[3], q[2]), S(.03, 40, .3))); }
  if (has.cat) { const q = P.cat, m = chain(T(q[0], q[1], q[2]), RY(-.35), S(q[3])), b = still ? 0 : sin(t/700)*.012; draw(DY.catb, chain(m, S(1, 1+b, 1))); draw(DY.tail, chain(m, T(8, 3, 2), RY(-.4), RZ(sin(t/620)*.3))); draw(t%5200 < 170 || mood === 'happy' || mood === 'proud' ? DY.cath2 : DY.cath, chain(m, T(0, 27+b*30-(beat != null && beat < .3 ? 1 : 0), 2.4), RY((+s.look || 0)*.4), RZ(sin(t/2100)*.06))); }
  const bk = t%3900, blink = bk < 130 || (bk > 300 && bk < 390 && (t/3900|0)%3 === 1); let mouth = 0; if (s.talking) { const h = hash(t/100|0); mouth = h < .3 ? 1 : h < .5 ? 2 : h < .8 ? 3 : h < .88 ? 4 : 0; }
  const fq = clamp(round(fk*pxs(W)), 2, 8), fc = faces[fq] || (faces[fq] = new Face(fq)); gl.uniform1f(P0.nt, night ? .35 : 0); marlowe(root, s, {t, mood, view, beat, lv, blink, mouth, face:fc, k:L.k});
  // glows and blob shadows: no depth, no ids
  U(P3); gl.enable(gl.BLEND); gl.depthMask(false); gl.colorMask(true, true, true, false); const fx = (b, m, e, sh) => { bindM(b); gl.uniformMatrix4fv(P3.M, false, new Float32Array(m)); gl.uniform1f(P3.E, e); gl.uniform1f(P3.sh, sh || 0); gl.drawArrays(gl.TRIANGLES, 0, b.n); tris += 2; };
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const hop = 0; fx(DY.shadow, chain(T(M0[0], M0[1]+.9, M0[2]+2), S((30-hop*6)*L.k, 1, (20-hop*4)*L.k)), 1, 1); for (const q of [[M0[0], M0[2]+4, 53, 40],[P.kb.x, P.kb.z+6, P.kb.w*.56, 30],[P.mon[0], P.mon[2]+6, 38, 28]]) if (q[2] !== 53 || L.wide) fx(DY.shadow, chain(T(q[0], 1.2, q[1]), S(q[2], 1, q[3])), 1, 1);
  gl.blendFunc(gl.ONE, gl.ONE); const F4 = [cam.x[0],cam.x[1],cam.x[2],0, cam.y[0],cam.y[1],cam.y[2],0, cam.z[0],cam.z[1],cam.z[2],0, 0,0,0,1], halo = (c, x, y, z, r, e) => fx(DY.halo[c], chain(T(x, y, z), F4, S(r)), e);
  for (const b of P.bulbs) if (b[4] === on) halo(b[3], b[0], b[1], b[2]-2, 13, .55); halo('red', mt[0], mt[1], mt[2]-1, 26, t%1000 < 620 ? .7 : .2); if (has.lava) halo('lit2', P.lava[0], P.lava[1]+24, P.lava[2]-4, 44, .75);
  halo('cyan', P.mon[0], P.mon[1]+16, P.mon[2]+22, 40, .28); for (const n of s.keys || []) { const K = P.kb, q = floor((n-36)/12)*7 + [0,.5,1,1.5,2,3,3.5,4,4.5,5,5.5,6][((n%12)+12)%12]; halo(n < 60 ? 'cyan' : 'lit2', K.x-K.w/2+4+(q+.5)*(K.w-8)/36, K.y+11, K.z+8, 15, 1); }
  if (has.disco) for (let i = 0; i < 12; i++) halo(['lilac','pink','cyan','lit'][i%4], P.disco[0]+sin(t/2600+i*.9)*110, P.disco[1]-20-(i*53%90)*(L.wide ? 1 : .3), -110+(i*37%5)*10, 8, .6);
  gl.colorMask(true, true, true, true); gl.depthMask(true); gl.disable(gl.BLEND);
  inkPass();
  if (gl.isContextLost()) { dead = true; return false; }
  blit(ctx, glc, true); api.tris = tris; return true;
}
/* drop the supersampling if the frames come slowly */
/* picture quality: [lines on screen / 240, lines drawn / 240]. More is drawn than shown, then averaged down, which is what smooths the edges */
const QUAL = {classic:[2,4], '720p':[3,6], '1080p':[4.5,9], retina:[6,10]}; let Q = 9, top = 9, ss = 2, pl = 0, pn = 0, pa = 0;
function quality(name) { const q = QUAL[name] || QUAL['1080p']; G.SCENE_RES = q[0]; Q = top = q[1]; pn = pa = 0; return q; }
/* if frames keep arriving late, draw less until they do not */
function pace() { const n = performance.now(), d = n-pl; pl = n; if (d < 4000 && api.auto) { pa += d; if (++pn >= 45 || pa > 4000 && pn > 4) { if (pa/pn > 56 && Q > 4) Q = Q > 7 ? 7 : Q > 5.5 ? 5.5 : 4; pn = pa = 0; } } }
const pxs = W => gl ? min(Q, floor(gl.getParameter(gl.MAX_TEXTURE_SIZE)/W)) : Q;
function blit(ctx, c, smooth) { ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled = smooth; ctx.drawImage(c, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }
let flat = null;
const E3 = {T, S, RX, RY, RZ, chain, mul, xf, sub, add, norm, cross, lerp3, mix, clamp, hx, mixc, dim, rng, hash, soft, Mesh, mk, bake, draw, tex, up, canvasTex, PR, DY, MM, marlowe, camLook, size, ensure, inkPass, blit, pace, keys, monitor, paint, Face, faces, bindM, PAL, reach, FID, fidget, chat,
  get gl() { return gl; }, get P0() { return P0; }, get P1() { return P1; }, get P3() { return P3; }, get quadB() { return quadB; }, get fbo() { return fbo; }, get rw() { return rw; }, get rh() { return rh; }, get px() { return pxs; }, get Q() { return Q; }, get ss() { return ss; }, get tris() { return tris; }, get mon() { return mon; }, get poster() { return poster; }, get stars() { return ST4; }, newFrame() { tris = 0; curT = null; }, fxT() { curT = null; }};
const api = {E:E3, motion:SP, auto:true, reset() { ST.t = -1e9; }, tris:0, error:null, get active() { return !dead; }};
G.WORLD3D = api; G.SCENE_RES = 4.5; G.SCENE_QUALITY = quality; G.SCENE_QUALITIES = Object.keys(QUAL);
let want = true; // s.three === false asks for the 2D scene
G.drawScene = function (ctx, W, H, s) { want = !(s && s.three === false); if (!dead && want) try { if (scene3(ctx, W, H, s) !== false) return; } catch (e) { dead = true; api.error = String(e && e.message || e); if (G.console) console.warn('world3d: back to 2D,', api.error); } if (ctx.canvas.height <= H) return D2.scene(ctx, W, H, s); if (!flat || flat.width !== W) { flat = document.createElement('canvas'); flat.width = W; flat.height = H; } D2.scene(flat.getContext('2d'), W, H, s); blit(ctx, flat, false); };
G.BOARD = function (W, H) { return D2.board(W, H); };
/* 2D fallback: only the portrait box is known there */
G.FACES = Object.keys(EXPR); G.WARDROBE = WARDROBE; G.lookFits = lookFits; G.LOOK_THUMB = function (look, big) { if (!dead) try { return lookThumb(look, big); } catch (e) { api.error = String(e && e.message || e); } return D2.fit ? D2.fit('track') : ''; };
G.HITS = function (W, H) { if (!dead && want) try { return hits(W, H || 240); } catch (e) { dead = true; api.error = String(e && e.message || e); }
  const f = D2.face(W, H || 240), o = {}; for (const n of ['hair','headphones','face','hand','badge','body','speaker','mic','turntable','cat','lava','plant','disco','poster','keyboard','monitor']) o[n] = null; o.hair = [f.x, f.y, f.s, f.s]; o.face = [round(f.x+f.s*.28), round(f.y+f.s*.42), round(f.s*.44), round(f.s*.36)]; return o; };
G.FACE = function (W, H) { if (dead || !want) return D2.face(W, H); const L = setup(W|0), q = EZ/(EZ-L.mz), s = round(90*L.k*q), cx = W/2 + L.ex + (L.mx-L.ex)*q, cy = L.fy - (L.ey + (L.my+(HC+4)*L.k-L.ey)*q); return {x:max(0, round(cx-s/2)), y:max(0, round(cy-s/2)), s}; };
})(typeof window !== 'undefined' ? window : this);
