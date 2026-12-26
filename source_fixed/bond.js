/* ---------- Bond: XP and levels with Marlowe. Piano and hanging out both count, and it never goes down ----------
   S.set.bond = {xp, n:{'do:tea':times}, nm:{'do:tea':'making tea'}, today, td:{key:times today}, last, news:[ranks reached away from her place], heard}.
   BOND.force = null or a level 1 to 20, for the debug panel: level, lvl and info then report that level. It is never saved, and real XP goes on counting underneath.
   level is 1 to 20; lvl is the friendship rank 0 to 5 that decides what she is ready for. Load before hang.js and company.js */
const BOND=(()=>{
const NAMES=['New neighbour','Familiar face','Regular','Good mate','Part of the furniture','Crew'],RANK=[1,3,6,10,14,18],TOP=20;
const BASE={hey:3,do:20,story:20,game:12,gift:8,place:6,chat:5,wear:2,piano:1};
const cost=l=>30+15*l,day=()=>new Date().toLocaleDateString('en-CA');
const from=l=>{let x=0;for(let i=1;i<l;i++)x+=cost(i);return x};
function get(S){let b=S.set.bond;if(!b||typeof b!=='object'){/* earlier saves keep some credit for time and practice already put in */const h=S.set.life&&+S.set.life.happy||0,st=Object.values(S.stars||{}).reduce((a,s)=>a+(s&&s.n||0),0);b=S.set.bond={xp:Math.min(400,Math.round(h*3+st*8))}}b.n=b.n||{};b.nm=b.nm||{};b.td=b.td||{};b.news=b.news||[];b.xp=+b.xp||0;return b}
let force=null;
const real=S=>{const x=get(S).xp;let l=1;while(l<TOP&&x>=from(l+1))l++;return l},level=S=>force||real(S);
const rank=l=>{let r=0;while(r<5&&l>=RANK[r+1])r++;return r},lvl=S=>rank(level(S));
function info(S){const l=level(S),x=force?0:Math.floor(get(S).xp-from(l)),need=cost(l);return{level:l,rank:rank(l),name:NAMES[rank(l)],xp:l<TOP?x:need,need,pct:l<TOP?Math.min(100,Math.round(x/need*100)):100}}
function add(S,x){const b=get(S),was=real(S);b.xp+=x;const now=real(S),r=rank(now)>rank(was)?rank(now):0;return{gain:Math.round(x),level:now>was?now:0,up:r}}
/* something done together. The first time counts double; the same thing over and over in one day counts less. Piano practice fades far more slowly, because repeating is the point */
function did(S,kind,id,name,k=1){const b=get(S),key=kind+':'+id,d=day();if(b.today!==d){b.today=d;b.td={}}const t=b.td[key]||0,c=b.n[key]=(b.n[key]||0)+1;b.td[key]=t+1;if(name)b.nm[key]=name;const piano=kind==='piano';
  const r=add(S,Math.max(1,(BASE[kind]||1)*k*(c===1&&!piano?2:1)/(piano?1+t*.08:1+t*t*.6)));r.count=c;if(piano){b.heard=(b.heard||0)+1;if(r.up)b.news.push(r.up)}else b.last=Date.now();return r}
/* coming in: a little for the first hello of the day, how long you were away, and whether she heard you practise */
function hello(S){const b=get(S),d=day(),gone=b.last?(Date.now()-b.last)/36e5:null,heard=b.heard||0,news=b.news.pop()||0;b.news=[];b.heard=0;let r={gain:0,level:0,up:0};if(b.hi!==d){b.hi=d;r=add(S,8)}b.last=Date.now();return{...r,gone,heard,up:r.up||news}}
/* what you do together most, once it has happened three times */
function habit(S,kinds=['do','game']){const b=get(S);let k='',n=2;for(const q in b.n)if(kinds.includes(q.split(':')[0])&&b.n[q]>n){n=b.n[q];k=q}return k?{key:k,name:b.nm[k]||'',n}:null}
const count=(S,key)=>get(S).n[key]||0;
/* the little "+20 XP" that floats up */
function pop(host,r,why){if(!host||!r||!r.gain)return;const e=document.createElement('div');e.className='xp-pop'+(r.level?' up':'');e.setAttribute('role','status');e.textContent='+'+r.gain+' XP'+(why?' '+why:'')+(r.level?'. Level '+r.level+'!':'');host.append(e);setTimeout(()=>e.remove(),r.level?4200:2200)}
return{get force(){return force},set force(v){force=v==null||!Number.isFinite(+v)?null:Math.max(1,Math.min(TOP,Math.round(+v)))},NAMES,RANK,TOP,add,get,lvl,level,info,did,hello,habit,count,pop,from,cost}})();
