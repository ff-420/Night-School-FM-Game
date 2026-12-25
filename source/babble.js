/* Marlowe's own voice: a tiny formant synthesiser that babbles each line in rhythm, like characters in handheld games, through a cheap radio.
   It wraps the `voice` object from cloud.js, so the rest of the game keeps calling voice.say / voice.stop.
   S.set.voiceKind: 'babble' (default) | 'mac' (this computer's own voices, real words) | 'claude' */
const Babble=(()=>{
  let ac=null,out=null,noise=null,live=[];
  /* first three resonances of each vowel, in Hz, for a warm adult woman */
  const V={a:[850,1250,2800],e:[600,1950,2650],i:[380,2350,3000],o:[520,950,2600],u:[380,1050,2500],y:[340,2400,3050]};
  const HISS={s:6200,z:5200,f:4200,v:3000,t:4600,d:3000,k:2200,g:1700,c:2600,x:5000,p:1300,b:700,h:1800,j:3200,q:2200},SOFT='mnlrw';
  function setup(){if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume().catch(()=>{});if(out)return;
    /* the "radio": thin out lows and highs, add a little warmth */
    const hp=ac.createBiquadFilter(),lp=ac.createBiquadFilter(),sh=ac.createWaveShaper();hp.type='highpass';hp.frequency.value=260;lp.type='lowpass';lp.frequency.value=5200;
    sh.curve=Float32Array.from({length:257},(_,i)=>Math.tanh((i/128-1)*1.8)/Math.tanh(1.8));out=ac.createGain();out.gain.value=.55;hp.connect(sh);sh.connect(lp);lp.connect(out);out.connect(ac.destination);out.input=hp;
    const b=ac.createBuffer(1,ac.sampleRate/2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise=b}
  /* text -> syllables: [consonant, vowel] with a rest at punctuation */
  function parse(t){const r=[];for(const w of t.toLowerCase().replace(/#/g,' sharp ').replace(/\d/g,d=>' '+['oh','one','two','three','four','five','six','seven','eight','nine'][d]+' ').match(/[a-z']+|[.,!?:;]/g)||[]){
      if(/[.,!?:;]/.test(w)){r.push({rest:/[.!?]/.test(w)?.34:.17,q:w==='?'});continue}
      const s=w.replace(/e$/,(m,i)=>i>2?'':m).match(/[^aeiouy']*[aeiouy]+/g)||[w[0]+'u'];s.forEach((x,i)=>{const v=x.match(/[aeiouy]+$/);r.push({c:x[0],v:(v?v[0]:'u'),end:i===s.length-1})})}
    return r}
  function syllable(p,at,len,f0,vol,sultry){const g=ac.createGain(),o=ac.createOscillator(),soft=SOFT.includes(p.c),h=HISS[p.c],on=at+(h?.028:soft?.012:0),off=at+len;
    o.type='sawtooth';o.frequency.setValueAtTime(f0*1.03,on);o.frequency.linearRampToValueAtTime(f0*.96,off);
    g.gain.setValueAtTime(0,on);g.gain.linearRampToValueAtTime(vol,on+(sultry?.032:.016));g.gain.setValueAtTime(vol,Math.max(on+.017,off-.03));g.gain.linearRampToValueAtTime(0,off);
    const a=V[p.v[0]]||V.a,b=V[p.v[p.v.length-1]]||a;
    a.forEach((f,i)=>{const q=ac.createBiquadFilter(),k=ac.createGain();q.type='bandpass';q.Q.value=[7,10,12][i];q.frequency.setValueAtTime(soft?f*.7:f,on);q.frequency.linearRampToValueAtTime(f,on+.03);q.frequency.linearRampToValueAtTime(b[i],off);k.gain.value=[1.5,1,.55][i];o.connect(q);q.connect(k);k.connect(g)});
    g.connect(out.input);o.start(on);o.stop(off+.02);live.push(o);
    if(sultry){const n=ac.createBufferSource(),q=ac.createBiquadFilter(),k=ac.createGain();n.buffer=noise;q.type='bandpass';q.frequency.value=1400;q.Q.value=.7;k.gain.setValueAtTime(0,on);k.gain.linearRampToValueAtTime(vol*.16,on+.04);k.gain.linearRampToValueAtTime(0,off);n.connect(q);q.connect(k);k.connect(out.input);n.start(at,Math.random()*.3,len+.05);live.push(n)}
    if(h){const n=ac.createBufferSource(),q=ac.createBiquadFilter(),k=ac.createGain();n.buffer=noise;q.type='bandpass';q.frequency.value=h;q.Q.value=1.4;k.gain.setValueAtTime(vol*('szfx'.includes(p.c)?.5:.75),at);k.gain.exponentialRampToValueAtTime(.001,at+('szfx'.includes(p.c)?.055:.03));n.connect(q);q.connect(k);k.connect(out.input);n.start(at,Math.random()*.3,.08);live.push(n)}}
  let turn=0;
  /* resolves true when the line is over, false if it was cut off */
  function say(text,{pitch='mid',rate='normal',sultry=false}={}){setup();stop();const me=++turn,sy=parse(text),base=(({low:158,mid:188,high:235})[pitch]||208)*(sultry?.92:1),L=(({slow:.135,normal:.122,quick:.092})[rate]||.108)*(sultry?1.2:1);let t=ac.currentTime+.04,k=0;
    const lead=sy.map((p,i)=>{let j=i;while(j<sy.length&&!sy[j].rest)j++;return{left:j-i,q:!!(sy[j]&&sy[j].q)}});
    sy.forEach((p,i)=>{if(p.rest){t+=p.rest;k=0;return}
      /* melody of speech: start high, drift down, lift at the end of a question, small bounce between syllables */
      const fall=Math.max(-.16,-.018*k),lift=lead[i].q&&lead[i].left<=2?.24:lead[i].left===1?-.07:0,b=(k%2?.05:-.02)+(Math.sin(i*2.4)*.045),len=L*(p.v.length>1?1.25:1)*(p.end?1.12:1);
      syllable(p,t,len,base*2**(.12+fall+lift+b),.5,sultry);t+=len+(p.end?(sultry?.05:.022):.004);k++});
    const ms=(t-ac.currentTime)*1000+60;return new Promise(r=>setTimeout(()=>r(me===turn),ms))}
  function stop(){turn++;for(const n of live)try{n.stop()}catch(e){}live=[]}
  return{say,stop,parse}
})();
/* Kokoro: a free neural voice (82M parameters, Apache licence) that runs on this computer. The model comes down once from Hugging Face, about 90 MB,
   and speech is made in a worker so the game never stutters. Only possible where the page may reach those hosts: the USB copy, not inside Claude. */
const Natural=(()=>{
  const SRC=`let t;
self.onmessage=async e=>{const d=e.data;try{if(d.load){const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');const seen={};t=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm',progress_callback:p=>{if(p.total){seen[p.file]=[p.loaded||0,p.total];let a=0,b=0;for(const k in seen){a+=seen[k][0];b+=seen[k][1]}self.postMessage({progress:a/b,mb:a/1e6})}}});self.postMessage({ready:true})}
else{const r=await t.generate(d.text,{voice:d.voice,speed:d.speed});const a=r.audio.slice();self.postMessage({id:d.id,audio:a,rate:r.sampling_rate},[a.buffer])}}catch(x){self.postMessage({id:d.id,error:String(x&&x.message||x)})}}`;
  let w=null,state='off',pct=0,ac=null,n=0,turn=0,node=null,boot=null;const wait=new Map(),cache=new Map();
  const allowed=()=>location.protocol==='file:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  function load(){if(boot)return boot;state='loading';boot=new Promise(ok=>{const bad=m=>{state='failed';N.error=m;boot=null;if(w)w.terminate();w=null;for(const f of wait.values())f(null);wait.clear();ok(false)};
      try{w=new Worker(URL.createObjectURL(new Blob([SRC],{type:'text/javascript'})))}catch(e){return bad(String(e))}
      w.onerror=e=>bad(e.message||'the voice could not be downloaded');
      w.onmessage=e=>{const d=e.data;if(d.progress!=null){pct=d.progress;N.mb=d.mb}else if(d.ready){state='ready';ok(true)}else if(d.id==null&&d.error)bad(d.error);else{const f=wait.get(d.id);wait.delete(d.id);if(f)f(d.error?null:d)}};w.postMessage({load:1})});return boot}
  const make=(text,voice,speed)=>{const k=voice+speed+text;if(cache.has(k))return cache.get(k);const p=new Promise(r=>{const id=++n;wait.set(id,r);w.postMessage({id,text,voice,speed})});cache.set(k,p);p.then(r=>{if(!r)cache.delete(k)});if(cache.size>80)cache.delete(cache.keys().next().value);return p};
  /* one sentence at a time, the next one prepared while the last one plays */
  async function say(text,{voice='bf_emma',speed=1}={}){stop();const me=++turn;if(state!=='ready')return false;ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')await ac.resume().catch(()=>{});
    const parts=(text.replace(/([A-G])#(\d?)/g,'$1 sharp $2').replace(/\bmaj7\b/gi,' major seven').match(/[^.!?]+[.!?]*\s*/g)||[text]).map(x=>x.trim()).filter(Boolean),q=[make(parts[0],voice,speed)];
    for(let i=0;i<parts.length;i++){if(i+1<parts.length)q[i+1]=make(parts[i+1],voice,speed);const r=await q[i];if(me!==turn)return false;if(!r)return false;
      const b=ac.createBuffer(1,r.audio.length,r.rate);b.copyToChannel(r.audio,0);await new Promise(done=>{const s=node=ac.createBufferSource();s.buffer=b;s.connect(ac.destination);s.onended=done;s.start()});if(me!==turn)return false}
    return true}
  function stop(){turn++;if(node)try{node.stop()}catch(e){}node=null}
  const N={allowed,load,say,stop,get state(){return state},get pct(){return pct},mb:0,error:'',voices:[['bf_emma','Emma'],['bf_isabella','Isabella'],['bf_alice','Alice'],['bf_lily','Lily']]};return N})();
/* The most realistic option: Qwen3-TTS running on this Mac in a small helper (marlowe-voice.sh). Free, no account. USB copy only. */
const Studio=(()=>{const URL0='http://127.0.0.1:8777';let ac=null,node=null,turn=0,info=null,busy=null;const cache=new Map();
  const check=()=>busy||(busy=(async()=>{try{const c=new AbortController(),t=setTimeout(()=>c.abort(),2500);const r=await fetch(URL0+'/health',{signal:c.signal});clearTimeout(t);info=await r.json()}catch(e){info=null}busy=null;return info})());
  const make=(text,voice,t)=>{const k=voice+'|'+text;if(cache.has(k))return cache.get(k);const p=(async()=>{try{const r=await fetch(URL0+'/say',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,voice,turn:t})});if(!r.ok)return null;return await ac.decodeAudioData(await r.arrayBuffer())}catch(e){info=null;return null}})();cache.set(k,p);p.then(b=>{if(!b)cache.delete(k)});if(cache.size>60)cache.delete(cache.keys().next().value);return p};
  /* a short first piece so she answers fast, then longer pieces so the melody of the speech stays natural */
  const split=t=>{const a=(t.replace(/([A-G])#(\d?)/g,'$1 sharp $2').replace(/\bmaj7\b/gi,' major seven').match(/[^.!?]+[.!?]*\s*/g)||[t]).map(x=>x.trim()).filter(x=>/[a-z0-9]/i.test(x)),o=[];for(const x of a){const l=o.length-1;if(l>=0&&(o[l].length<(l?70:22)||x.length<14)&&o[l].length+x.length<190)o[l]+=' '+x;else o.push(x)}return o};
  async function say(text,{voice='warm',speed=1}={}){stop();const me=++turn,at=Date.now();ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')await ac.resume().catch(()=>{});
    const parts=split(text);if(!parts.length)return false;const q=[make(parts[0],voice,at)];
    for(let i=0;i<parts.length;i++){if(i+1<parts.length)q[i+1]=make(parts[i+1],voice,at);const b=await q[i];if(me!==turn)return false;if(!b)return i?true:null;
      await new Promise(done=>{const s=node=ac.createBufferSource();s.buffer=b;s.playbackRate.value=speed;s.connect(ac.destination);s.onended=done;s.start()});if(me!==turn)return false}
    return true}
  function stop(){turn++;if(node)try{node.stop()}catch(e){}node=null}
  return{check,say,stop,split,voices:[['warm','Warm'],['smoky','Smoky'],['bright','Bright'],['calm','Calm']],get ready(){return !!(info&&info.ready)},get status(){return info?(info.ready?'Her voice is running on this Mac.':info.error?'The voice helper stopped: '+info.error:info.stage+'. The first time takes a while.'):'The voice helper is not running. Open Terminal and run: bash ~/Downloads/marlowe-voice.sh'}}})();
{
const raw={say:voice.say,stop:voice.stop},set=()=>window.TBG&&TBG.S&&TBG.S.set||{},syn=window.speechSynthesis;let n=0;
/* this computer's English voices, British women first */
voice.mac=()=>{let v=[];try{v=syn.getVoices()}catch(e){}const w=/serena|kate|stephanie|martha|fiona|moira|google uk english female|sonia|libby/i,bad=/bad|bells|boing|bubbles|cellos|jester|organ|trinoids|whisper|wobble|zarvox|albert|fred|junior|ralph|superstar|good news/i;
  const sc=x=>(/en.GB/i.test(x.lang)?40:0)+(w.test(x.name)?60:0)+(/premium|enhanced|natural/i.test(x.name)?30:0);return v.filter(x=>/^en/i.test(x.lang)&&!bad.test(x.name)).sort((a,b)=>sc(b)-sc(a)).slice(0,5)};
try{syn&&syn.getVoices()}catch(e){}
/* no choice made yet: real words if this computer has a decent voice, else babble */
voice.kindNow=()=>{const k=set().voiceKind;if(k==='studio')return Natural.allowed()?'studio':'claude';if(k==='natural')return Natural.allowed()?'natural':voice.mac().length?'mac':'babble';if(['mac','claude','babble'].includes(k))return k;return voice.mac().length?'mac':'babble'};
voice.stop=()=>{n++;Babble.stop();Natural.stop();Studio.stop();try{syn&&syn.cancel()}catch(e){}raw.stop();voice.speaking=false};
voice.say=async t=>{t=String(t||'').trim();if(!t||voice.on===false)return false;const k=voice.kindNow();voice.stop();const me=n;
  if(k==='claude')return raw.say(t);
  voice.speaking=true;let ok=false;
  try{let k2=k;const sp=({slow:.94,normal:1,quick:1.06})[set().voiceRate]||1;
    if(k==='studio'){if(!Studio.ready)await Studio.check();if(me!==n)return false;const r=Studio.ready?await Studio.say(t,{voice:set().studioVoice||'warm',speed:sp}):null;if(r!==null){if(me===n)voice.speaking=false;return r}if(me!==n)return false;k2=voice.mac().length?'mac':'babble'}
    if(k==='natural'){if(Natural.state==='off')Natural.load();if(Natural.state==='ready')ok=await Natural.say(t,{voice:set().naturalVoice||'bf_emma',speed:({slow:.88,normal:1,quick:1.15})[set().voiceRate]||1})}
    /* while the voice is still downloading, or if it fails, she uses the next best thing */
    if(k==='natural'&&Natural.state==='ready'){}
    else if(k2==='babble'||(k==='natural'&&!voice.mac().length))ok=await Babble.say(t,{pitch:set().babblePitch,rate:set().voiceRate});
    else{const l=voice.mac(),v=l.find(x=>x.name===set().macVoice)||l[0];if(!v){ok=await Babble.say(t,{pitch:set().babblePitch,rate:set().voiceRate})}else ok=await new Promise(r=>{const u=voice._u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=({slow:.88,normal:1,quick:1.15})[set().voiceRate]||1;u.onend=()=>r(true);u.onerror=()=>r(false);setTimeout(()=>r(false),6000+t.length*140);syn.speak(u)})}}catch(e){}
  if(me===n)voice.speaking=false;return ok};
}
