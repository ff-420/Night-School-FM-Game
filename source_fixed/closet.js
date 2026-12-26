/* ---------- Closet: every outfit in one place. The shop, her room and Hang out all use this. Load before modes.js ----------
   Ready-made outfits come from OUTFITS (art.js). A saved mix lives in S.set.looks, the one being worn in S.set.look.
   Swim kits are KITS below; the last one worn is S.set.swim. The player's own outfits come from MY_CLOTHES (clothes.js).
   Ids: 'track', 'base'... for ready-made, 'kit:lane'... for swim kits, 'my:<id>' for the player's own, 'mix:0'... for saved mixes, 'custom' for a worn mix that is not saved. */
const CLOSET=(()=>{
const same=(a,b)=>{const f=typeof lookFits==='function'?lookFits:x=>x;return JSON.stringify(f(a||{}))===JSON.stringify(f(b||{}))};
const looks=S=>Array.isArray(S.set.looks)?S.set.looks:(S.set.looks=[]);
const KITS=[
  ['classic','Classic one-piece','Scoop neck, white piping. The one from the holiday photos.'],
  ['racer','Racing suit','Racerback, side panels. She has never raced anyone.'],
  ['shorty','Shorty wetsuit','Zip front, short sleeves. For when the heater is off.'],
  ['surf','Retro surf suit','Long sleeves and sunset stripes. No surf for ninety miles.'],
  ['splash','Splash one-piece','Turquoise and yellow. You can see her from space.'],
  ['sunset','Sunset one-piece','Coral with pink sides. The sky did it first.'],
  ['board','Swimsuit and board shorts','Scoop-neck suit under bright shorts. Has a pocket.']
].map(([id,name,blurb])=>({id:'kit:'+id,name,blurb,price:0,own:true}));
/* the player's own colours and outfits. Anything wrong is skipped with a warning; nothing in clothes.js may break the page */
const MINE=(()=>{const out=[],bad=(k,i,e,why)=>{let n='';try{n=e&&typeof e==='object'&&e.id!=null?` ("${String(e.id).slice(0,40)}")`:''}catch(x){}console.warn(`clothes.js: skipped ${k} ${i+1}${n}: ${why}`)};
  if(typeof WARDROBE==='undefined')return out;
  let my;try{my=typeof MY_CLOTHES==='undefined'?null:MY_CLOTHES}catch(e){my=null}
  if(!my||typeof my!=='object'){console.warn('clothes.js: MY_CLOTHES is missing, so none of your own clothes were added. Look for a typo in that file.');return out}
  const okId=v=>typeof v==='string'&&/^[\w-]{1,24}$/.test(v),okName=v=>typeof v==='string'&&v.trim()&&v.length<=40,ids=a=>a.map(o=>o.id).join(', ');
  const each=(k,one,max,f)=>{let a;try{a=my[k]}catch(e){}if(a==null)return;if(!Array.isArray(a))return console.warn(`clothes.js: ${k} must be a list, in [ ]. All of it was skipped.`);
    for(let i=0,n=0;i<a.length;i++){const e=a[i];try{const why=!e||typeof e!=='object'?'it must be written in { }':n>=max?`only ${max} fit`:!okId(e.id)?'id must be 1 to 24 letters, numbers, - or _':!okName(e.name)?'name must be 1 to 40 characters in quotes':f(e);if(why)bad(one,i,e,why);else n++}catch(x){bad(one,i,e,String(x&&x.message||x))}}};
  each('colours','color',12,c=>{if(WARDROBE.colours.some(o=>o.id===c.id))return 'that id is already taken';if(typeof c.hex!=='string'||!/^#[0-9a-f]{6}$/i.test(c.hex))return "hex must look like '#ffb088'";WARDROBE.colours.push({id:c.id,name:c.name.trim(),hex:c.hex.toLowerCase()})});
  const K=['top','topLen','sleeve','bottom','bottomLen','legs','shoes','extra','c1','c2','c3'],isC=k=>/^c\d$/.test(k);
  each('outfits','outfit',24,o=>{const l={};if(out.some(x=>x.id==='my:'+o.id))return 'that id is already taken';if(o.blurb!=null&&typeof o.blurb!=='string')return 'blurb must be text in quotes';
    for(const k in o)if(!K.includes(k)&&!['id','name','blurb'].includes(k))return `there is no field called "${k}"`;
    for(const k of K){if(o[k]==null){if(k==='top'||k==='bottom')return `${k} is missing`;continue}const a=isC(k)?WARDROBE.colours:WARDROBE[k];if(!a.some(q=>q.id===o[k]))return `${k} "${o[k]}" is not one of: ${ids(a)}`;l[k]=o[k]}
    out.push({id:'my:'+o.id,name:o.name.trim(),blurb:(o.blurb||'One of your own, from clothes.js.').slice(0,140),price:0,own:true,mine:true,look:typeof lookFits==='function'?lookFits(l):l})});
  return out})();
const mixes=S=>looks(S).map((l,i)=>({id:'mix:'+i,name:nameOf(l),blurb:'One of your mixes.',price:0,own:true,look:l}));
/* her own softer, more hippie outfits, made from the same pieces */
const SETS=typeof WARDROBE==='undefined'?[]:[
  ['flower','Flower market','Tie-dye tee, wide jeans, flower crown. Smells faintly of incense.',{top:'tiedye',topLen:'waist',sleeve:'elbow',bottom:'wide',bottomLen:'full',legs:'bare',shoes:'loafers',extra:'flowers',c1:'mustard',c2:'denim',c3:'pink'}],
  ['meadow','Canal boat Sunday','Big cardigan, long skirt, daisies. Borrowed off her mum in 2009.',{top:'cardigan',topLen:'hip',sleeve:'full',bottom:'aline',bottomLen:'maxi',legs:'bare',shoes:'boots',extra:'flowers',c1:'cream',c2:'rust',c3:'lilac'}]
].map(([id,name,blurb,l])=>({id:'set:'+id,name,blurb,price:0,own:true,look:typeof lookFits==='function'?lookFits(l):l}));
/* comfy clothes. She changes into these when she is at home and back again when you go out */
const HOME=typeof WARDROBE==='undefined'?[]:[
  ['butterfly','Butterfly lounge set','Ribbed top with a lace butterfly, soft piped shorts, thick socks.',null],
  ['bigtee','Big tee and joggers','The tee is two sizes up. The joggers have given up. Perfect.',{top:'band',topLen:'hip',sleeve:'elbow',bottom:'jogger',bottomLen:'full',shoes:'sliders',extra:'none',c1:'lilac',c2:'plum',c3:'pink'}],
  ['hoodie','Hoodie and socks','Hoodie, shorts, knee socks. Not leaving the flat until something is on fire.',{top:'hoodie',topLen:'hip',sleeve:'full',bottom:'shorts',bottomLen:'midthigh',legs:'socks',shoes:'sliders',extra:'none',c1:'cream',c2:'teal',c3:'mustard'}],
  ['cardi','Slouchy cardigan','Long cardigan and leggings. Pockets for toast.',{top:'cardigan',topLen:'hip',sleeve:'full',bottom:'shorts',bottomLen:'midthigh',legs:'leggings',shoes:'sliders',extra:'none',c1:'rust',c2:'ink',c3:'cream'}],
  ['tiedye','Tie-dye and wide trousers','Sunday, all day.',{top:'tiedye',topLen:'waist',sleeve:'short',bottom:'wide',bottomLen:'cropped',legs:'bare',shoes:'sliders',extra:'none',c1:'mint',c2:'lilac',c3:'mustard'}]
].map(([id,name,blurb,l])=>({id:'home:'+id,name,blurb,price:0,own:true,comfy:true,...(l?{look:typeof lookFits==='function'?lookFits(l):l}:{})}));
const atHome=()=>{try{return LIFE.place()==='studio'&&SCENE_EXTRA.view==='explore'}catch(e){return false}};
/* what she has on at home: an outfit id, a look, or null when she stays in what you picked for her */
function comfy(S){if(S.set.comfyOn===false)return null;const h=HOME.find(h=>h.id===S.set.comfy)||HOME[0];return h?h.look||h.id:null}
const named=S=>[...SETS,...MINE,...mixes(S)];
const in3d=()=>typeof LOOK_THUMB==='function'&&typeof WORLD3D!=='undefined'&&WORLD3D.active;
/* "Hoodie and cargos" */
function nameOf(l){const n=k=>((WARDROBE[k]||[]).find(o=>o.id===l[k])||{name:''}).name;return typeof WARDROBE==='undefined'?'Your mix':n('top')+' and '+n('bottom').toLowerCase()}
const owned=(S,o)=>!o.price||(S.owned||[]).includes('fit-'+o.id);
function list(S){const a=OUTFITS.map(o=>({id:o.id,name:in3d()&&o.name3||o.name,blurb:in3d()&&o.blurb3||o.blurb||'',price:o.price||0,own:owned(S,o)}));
  if(typeof WARDROBE!=='undefined'&&S.set.studio3d!==false){const n=named(S);if(in3d())a.push(...KITS,...HOME);a.push(...n);
    if(S.set.outfit==='custom'&&S.set.look&&!n.some(o=>same(o.look,S.set.look)))a.push({id:'custom',name:nameOf(S.set.look),blurb:'Your latest mix. It is not saved yet.',price:0,own:true,look:S.set.look})}
  return a}
function on(S){if(atHome()&&comfy(S))return(HOME.find(h=>h.id===S.set.comfy)||HOME[0]).id;if(S.set.outfit!=='custom')return S.set.outfit||'track';/* two entries can hold the same look: the one last put on wins */const m=S.set.look?named(S).filter(o=>same(o.look,S.set.look)):[];return m.length?(m.find(o=>o.id===S.set.lookId)||m[0]).id:'custom'}
/* what she wears to the pool: the kit last worn, or the first one */
function swim(S){return(KITS.find(k=>k.id===(S&&S.set&&S.set.swim))||KITS[0]).id}
function thumb(o,big){try{return in3d()?LOOK_THUMB(o.look||o.id,big):OUTFIT_THUMB(o.id)}catch(e){return ''}}
/* put it on, buying it first if need be. Returns {ok, bought, short} */
function wear(S,id){const o=list(S).find(o=>o.id===id);if(!o)return{ok:false,short:0};
  if(!o.own){if((S.coins||0)<o.price)return{ok:false,short:o.price-(S.coins||0),o};S.coins-=o.price;(S.owned||(S.owned=[])).push('fit-'+o.id)}
  if(o.comfy){S.set.comfy=o.id;S.set.comfyOn=true;return{ok:true,bought:false,o}}if(atHome()&&!/^kit:/.test(id))S.set.comfyOn=false;
  if(o.look){S.set.look={...o.look};S.set.outfit='custom';S.set.lookId=o.id}else{S.set.outfit=o.id;if(/^kit:/.test(o.id))S.set.swim=o.id}return{ok:true,bought:!o.own,o}}
function keep(S,l){const a=looks(S);if(a.some(x=>same(x,l)))return 'have';if(a.length>=8)return 'full';a.push({...l});return 'ok'}
function drop(S,i){looks(S).splice(i,1)}
return{comfy,list,on,swim,thumb,wear,keep,drop,nameOf,same,tab:'fits'}})();
