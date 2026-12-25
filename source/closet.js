/* ---------- Closet: every outfit in one place. The shop, her room and Hang out all use this. Load before modes.js ----------
   Ready-made outfits come from OUTFITS (art.js). A saved mix lives in S.set.looks, the one being worn in S.set.look.
   Ids: 'track', 'base'... for ready-made, 'mix:0'... for saved mixes, 'custom' for a worn mix that is not saved. */
const CLOSET=(()=>{
const same=(a,b)=>{const f=typeof lookFits==='function'?lookFits:x=>x;return JSON.stringify(f(a||{}))===JSON.stringify(f(b||{}))};
const looks=S=>Array.isArray(S.set.looks)?S.set.looks:(S.set.looks=[]);
const in3d=()=>typeof LOOK_THUMB==='function'&&typeof WORLD3D!=='undefined'&&WORLD3D.active;
/* "Hoodie and cargos" */
function nameOf(l){const n=k=>((WARDROBE[k]||[]).find(o=>o.id===l[k])||{name:''}).name;return typeof WARDROBE==='undefined'?'Your mix':n('top')+' and '+n('bottom').toLowerCase()}
const owned=(S,o)=>!o.price||(S.owned||[]).includes('fit-'+o.id);
function list(S){const a=OUTFITS.map(o=>({id:o.id,name:in3d()&&o.name3||o.name,blurb:in3d()&&o.blurb3||o.blurb||'',price:o.price||0,own:owned(S,o)}));
  if(typeof WARDROBE!=='undefined'&&S.set.studio3d!==false){looks(S).forEach((l,i)=>a.push({id:'mix:'+i,name:nameOf(l),blurb:'One of your mixes.',price:0,own:true,look:l}));
    if(S.set.outfit==='custom'&&S.set.look&&!looks(S).some(l=>same(l,S.set.look)))a.push({id:'custom',name:nameOf(S.set.look),blurb:'Your latest mix. It is not saved yet.',price:0,own:true,look:S.set.look})}
  return a}
function on(S){if(S.set.outfit!=='custom')return S.set.outfit||'track';const i=looks(S).findIndex(l=>same(l,S.set.look));return i<0?'custom':'mix:'+i}
function thumb(o,big){try{return in3d()?LOOK_THUMB(o.look||o.id,big):OUTFIT_THUMB(o.id)}catch(e){return ''}}
/* put it on, buying it first if need be. Returns {ok, bought, short} */
function wear(S,id){const o=list(S).find(o=>o.id===id);if(!o)return{ok:false,short:0};
  if(!o.own){if((S.coins||0)<o.price)return{ok:false,short:o.price-(S.coins||0),o};S.coins-=o.price;(S.owned||(S.owned=[])).push('fit-'+o.id)}
  if(o.look){S.set.look={...o.look};S.set.outfit='custom'}else S.set.outfit=o.id;return{ok:true,bought:!o.own,o}}
function keep(S,l){const a=looks(S);if(a.some(x=>same(x,l)))return 'have';if(a.length>=8)return 'full';a.push({...l});return 'ok'}
function drop(S,i){looks(S).splice(i,1)}
return{list,on,thumb,wear,keep,drop,nameOf,same,tab:'fits'}})();
