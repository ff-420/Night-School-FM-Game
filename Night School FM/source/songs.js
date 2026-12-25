/* ---------- The record shelf: songs before, beside and after the Satie. Needs core.js (toMidi). ----------
   Playable notes are public-domain music checked against the score named in `source`, or exercises written for this game.
   The "cousins" are copyright records: what you play there is an original groove study on generic chords, never their tune.
   tracks: R / L, plus R2 / L2 when one hand holds a note under or over others. Each entry is [[notes], beats, [fingers]]; [] is a rest. */
var SONGS,songSteps,songsMenu;
(()=>{
/* "F#4:1/3  G2+B3:1.5/5,2  r:1" -> [[notes],beats,[fingers]]; "|" is only for the eye */
const P=s=>s.split(/\s+/).filter(x=>x&&x!=='|').map(x=>{const [n,q]=x.split(':'),[d,f]=q.split('/');return n==='r'?[[],+d,[]]:[n.split('+'),+d,f?f.split(',').map(Number):[]]});
const rep=(s,n)=>Array(n).fill(s).join(' ');
/* Bach: one half bar, played twice. l = two held left-hand notes, r = three rolled right-hand notes */
const bach=[['C4 E4','4,2','G4 C5 E5','1,3,5'],['C4 D4','3,2','A4 D5 F5','1,3,5'],['B3 D4','4,2','G4 D5 F5','1,4,5'],['C4 E4','4,2','G4 C5 E5','1,3,5'],['C4 E4','4,2','A4 E5 A5','1,3,5'],['C4 D4','3,2','F#4 A4 D5','2,3,5'],
  ['B3 D4','4,2','G4 D5 G5','1,3,5'],['B3 C4','3,2','E4 G4 C5','1,2,5'],['A3 C4','4,2','E4 G4 C5','1,2,5'],['D3 A3','5,1','D4 F#4 C5','1,2,5'],['G3 B3','4,2','D4 G4 B4','1,3,5']].map(([l,lf,r,rf])=>{
    const a=l.split(' '),b=lf.split(','),c=r.split(' '),d=rf.split(','),x=c.map((n,i)=>`${n}:.25/${d[i]}`).join(' ');
    return {L:rep(`${a[0]}:2/${b[0]}`,2),L2:rep(`r:.25 ${a[1]}:1.75/${b[1]}`,2),R:rep(`r:.5 ${x} ${x}`,2)}});
const G='B3+D4+F#4',D='A3+C#4+F#4';
const M='https://www.mutopiaproject.org/ftp/';

SONGS=[
/* ---- before ---- */
{id:'s-ode',shelf:'before',title:'Ode to Joy',by:'Ludwig van Beethoven',year:'1824',level:1,keySig:2,beats:4,bpm:80,hands:'R',
  tracks:{R:P(`F#4:1/3 F#4:1/3 G4:1/4 A4:1/5 | A4:1/5 G4:1/4 F#4:1/3 E4:1/2 | D4:1/1 D4:1/1 E4:1/2 F#4:1/3 | F#4:1.5/3 E4:.5/2 E4:2/2 |
    F#4:1/3 F#4:1/3 G4:1/4 A4:1/5 | A4:1/5 G4:1/4 F#4:1/3 E4:1/2 | D4:1/1 D4:1/1 E4:1/2 F#4:1/3 | E4:1.5/2 D4:.5/1 D4:2/1`)},
  say:['Right thumb on D4, then one finger per step: D, E, F#, G, A. The hand never moves.','Finger 3 lives on the black key, F#4. The first phrase of the Satie comes to rest on that same F#.','Bars 4 and 8 have a long note then a short one. Count one, two, and: the short one is on the and.'],
  why:'Beethoven wrote this tune in D major. Two sharps, F# and C#: the same key signature you will read in the Satie.',
  learn:'Five fingers in D, with F# under finger 3',art:'sun',source:M+'BeethovenLv/ode/ode.ly (soprano, first 8 bars, moved from G to D)'},
{id:'s-lune',shelf:'before',title:'Au clair de la lune',by:'French traditional',year:'18th century',level:1,keySig:1,beats:4,bpm:84,hands:'R',
  tracks:{R:P(`G4:1/3 G4:1/3 G4:1/3 A4:1/4 | B4:2/5 A4:2/4 | G4:1/3 B4:1/5 A4:1/4 A4:1/4 | G4:4/3 |
    A4:1/4 A4:1/4 A4:1/4 A4:1/4 | E4:2/1 E4:2/1 | A4:1/5 G4:1/4 F#4:1/3 E4:1/2 | D4:4/1 |
    G4:1/3 G4:1/3 G4:1/3 A4:1/4 | B4:2/5 A4:2/4 | G4:1/3 B4:1/5 A4:1/4 A4:1/4 | G4:4/3`)},
  say:['Start with finger 3 on G4, so the thumb sits over E4.','Bar 7 is the only move: the whole hand slides down one white key. A4 is now finger 5, D4 the thumb.','In bar 9 the hand slides back up. Use the long D4 before it to get ready.'],
  why:'Eight bars out, four bars home: the last line is the first line again. You can learn twelve bars by learning eight.',
  learn:'Moving the hand during a held note',art:'moon',source:'https://fr.wikisource.org/wiki/Chansons_et_rondes_enfantines/Au_clair_de_la_lune'},
{id:'s-row',shelf:'before',title:'Lightly Row',by:'German traditional',year:'18th century',level:2,keySig:0,beats:4,bpm:76,hands:'LR',
  tracks:{R:P(`G4:1/5 E4:1/3 E4:2/3 | F4:1/4 D4:1/2 D4:2/2 | C4:1/1 D4:1/2 E4:1/3 F4:1/4 | G4:1/5 G4:1/5 G4:2/5 |
    G4:1/5 E4:1/3 E4:2/3 | F4:1/4 D4:1/2 D4:2/2 | C4:1/1 E4:1/3 G4:1/5 G4:1/5 | C4:4/1 |
    D4:1/2 D4:1/2 D4:1/2 D4:1/2 | D4:1/2 E4:1/3 F4:2/4 | E4:1/3 E4:1/3 E4:1/3 E4:1/3 | E4:1/3 F4:1/4 G4:2/5 |
    G4:1/5 E4:1/3 E4:2/3 | F4:1/4 D4:1/2 D4:2/2 | C4:1/1 E4:1/3 G4:1/5 G4:1/5 | C4:4/1`),
    L:P('C3:4/5 G3:4/1 C3:4/5 G3:4/1 C3:4/5 G3:4/1 C3:4/5 C3:4/5 G3:4/1 G3:4/1 C3:4/5 C3:4/5 C3:4/5 G3:4/1 C3:4/5 C3:4/5')},
  say:['Left hand first: little finger on C3, thumb on G3. One note per bar, held for all four beats.','Right thumb on C4, one finger per white key up to G4. Neither hand moves in the whole piece.','Do not let the left note go early because the right hand is busy. That is the actual exercise.'],
  why:'The left hand is only root and fifth, C and G. Two notes are enough to make the tune sound like it leaves and comes back.',
  learn:'A held left hand under a moving right',art:'boat',source:'https://www.red-bean.com/doc/texlive-doc/latex/liederbuch/liederbuch-demo-project/TestLiederbuchSnippets/haenschenKlein.ly (tune; the left hand is ours)'},
{id:'s-waltz',shelf:'before',title:'The Widening Waltz',by:'Night School warm-up',year:'new',level:2,keySig:2,beats:3,bpm:66,hands:'L',
  tracks:{L:P(`${rep('D3:1/5 F#3+A3:1/3,1 F#3+A3:1/3,1',2)} | ${rep('A2:1/5 E3+G3:1/2,1 E3+G3:1/2,1',2)} | ${rep('G2:1/5 G3+B3+D4:2/5,3,1',2)} | ${rep('D2:1/5 F#3+A3+D4:2/4,2,1',2)}
    | G2:1/5 ${G}:2/4,2,1 | D2:1/5 ${D}:2/4,2,1 | G2:1/5 ${G}:2/4,2,1 | D2+A2+D3:3/5,2,1`)},
  names:['D','D','A7','A7','G','G','D','D','Gmaj7','Dmaj7','Gmaj7','D'],
  say:['Low note on beat 1, chord after it. Every two bars the gap gets wider: 4 half steps, 7, 12, 16.','Bars 1 to 4 fit under the hand. From bar 5 the whole arm has to travel sideways.','Bars 9 and 10 are bars 1 and 2 of the Satie. You were going to meet them anyway.'],
  why:'Bass on 1 and chord on 2 is a waltz with the last beat left ringing. Satie took the dance out and kept the floor.',
  learn:'The left-hand jump, one size at a time',art:'stairs',source:'written for this game'},
/* ---- cousins: original groove studies ---- */
{id:'s-flowers',shelf:'cousins',study:true,title:'Groove study: Flowers',by:'after Sweet Female Attitude',year:'2000',level:3,keySig:2,beats:4,bpm:92,hands:'LR',
  tracks:{L:P(rep('G2:1.5/5 r:1 G2:.5/5 r:1 | D2:1.5/5 r:1 D2:.5/5 r:1',4)),R:P(rep(`r:.5 ${G}:.5/1,2,4 r:.5 ${G}:1/1,2,4 r:1 ${G}:.5/1,2,4 | r:.5 ${D}:.5/1,2,4 r:.5 ${D}:1/1,2,4 r:1 ${D}:.5/1,2,4`,4))},
  names:['Gmaj7','Dmaj7','Gmaj7','Dmaj7','Gmaj7','Dmaj7','Gmaj7','Dmaj7'],
  say:['The two chords from bars 1 and 2, in four, with the stabs between the beats. An exercise, not the record.','Count one and two and. Bass lands on one; the right hand lives on the ands.','In FL Studio: sixteenth hats, nudge the swing up, then move the chord stabs until they answer the snare.'],
  why:'Songfacts and Wikipedia say it shares its chord sequence with the Gymnopédies. The credited writers are Mike Powell and Martin Green.',
  listen:'Play the Sunship mix, near 132 bpm. How long do the chords last, and how much room do they leave the sub?',
  learn:'Gmaj7 and Dmaj7 without looking',art:'flower',source:'original exercise; chords from bars 1 and 2 of the Satie'},
{id:'s-lover',shelf:'cousins',study:true,title:'Groove study: Someone to Call My Lover',by:'after Janet Jackson',year:'2001',level:2,keySig:2,beats:4,bpm:88,hands:'LR',
  tracks:{L:P(rep(`G2:1/5 ${G}:2/4,2,1 ${G}:1/4,2,1 | D2:1/5 ${D}:2/4,2,1 ${D}:1/4,2,1`,4)),R:P(rep('r:2 D5:2/3 | r:2 C#5:2/2',4))},
  names:['Gmaj7','Dmaj7','Gmaj7','Dmaj7','Gmaj7','Dmaj7','Gmaj7','Dmaj7'],
  say:['Satie in three: bass, chord, hold. Here it is in four, so the bar needs one more chord on beat 4.','The right hand adds one long note on beat 3. It is a half-step move: D5, then C#5. It is not the tune.','In FL Studio: write any three-beat loop, stretch it to four, and listen to which beat feels added.'],
  why:'The chorus loop is reported as an interpolation of Gymnopédie No. 1, moved from 3/4 to 4/4. The guitar riff is from Ventura Highway.',
  listen:'Wait for the chorus and find the Satie line. Which layer carries it, and what is the bass doing underneath?',
  learn:'The Satie jump, on a four-beat grid',art:'blocks',source:'original exercise; chords from bars 1 and 2 of the Satie'},
{id:'s-ventura',shelf:'cousins',study:true,title:'Groove study: Ventura Highway',by:'after America',year:'1972',level:2,keySig:2,beats:4,bpm:92,hands:'LR',
  tracks:{L:P(rep('G2:4/5 D2:4/5',4)),R:P(rep('B3+D4+G4:1.5/1,2,5 B3+D4+G4:.5/1,2,5 r:1 B3+D4+G4:1/1,2,5 | A3+C#4+F#4:1.5/1,2,4 A3+C#4+F#4:.5/1,2,4 r:1 A3+C#4+F#4:1/1,2,4',4))},
  names:['G','Dmaj7','G','Dmaj7','G','Dmaj7','G','Dmaj7'],
  say:['Plain G this time, then Dmaj7. All three right-hand notes step down: B to A, D to C#, G to F#.','Leave beat 3 empty. The silence is part of the pattern, so count it.','In FL Studio: duplicate the chord clip, move one note of the G down to F#, and compare G with Gmaj7.'],
  why:'Chord charts give this song G to Dmaj7 in D major. I found no source tying it to Satie; Janet Jackson used its riff.',
  listen:'Two guitars share the riff. Listen for where they split, and how little the chords underneath have to do.',
  learn:'Voice leading: three small steps, not a jump',art:'road',source:'original exercise; generic G and Dmaj7 shapes'},
{id:'s-bst',shelf:'cousins',study:true,title:'Groove study: Variations on a Theme',by:'after Blood, Sweat & Tears',year:'1968',level:3,keySig:2,beats:4,bpm:80,hands:'LR',
  tracks:{L:P(rep('G2:4/5 D2:4/5',4)),R:P(rep('B3:.5/1 D4:.5/2 F#4:.5/4 D4:.5/2 B3:.5/1 D4:.5/2 F#4:1/4 | A3:.5/1 C#4:.5/2 F#4:.5/4 C#4:.5/2 A3:.5/1 C#4:.5/2 F#4:1/4',4))},
  names:['Gmaj7','Dmaj7','Gmaj7','Dmaj7','Gmaj7','Dmaj7','Gmaj7','Dmaj7'],
  say:['The same two chords, one note at a time: up, down, up, and rest on F#.','Finger 4 stays near F#4 throughout. Only the thumb and finger 2 change between bars.','In FL Studio: put the held bass and this pattern on separate channels, then pan and filter only the pattern.'],
  why:'This one is openly Satie: adapted from the Trois Gymnopédies by Dick Halligan. It won a Grammy at the 1970 ceremony.',
  listen:'An arranger got no new chords to work with. List what was added, then what was left empty.',
  learn:'Chord shapes, broken into single notes',art:'curves',source:'original exercise; chords from bars 1 and 2 of the Satie'},
/* ---- after ---- */
{id:'s-gym3',shelf:'after',title:'Gymnopédie No. 3, opening',by:'Erik Satie',year:'1888',level:3,keySig:0,flats:true,beats:3,bpm:60,hands:'LR',
  tracks:{L:P('A2:3/5 D2:3/5 A2:3/5 D2:3/5 A2:3/5 C3:3/5 G2:3/5 D2:3/5 A2:3/5 E2:3/5 G2:3/5 D2:3/5 G2:3/5'),
    L2:P(['C4+E4+A4','B3+E4+G4','C4+E4+A4','B3+E4+G4','C4+E4+A4','C4+E4+A4','A#3+D4+G4','A3+D4+F4','A3+C4+E4','G3+B3+E4','D3+G3+B3','A3+C4+F4','D3+G3+B3'].map(c=>`r:1 ${c}:2/4,2,1`).join(' ')),
    R:P('r:12 | A5:3/5 | G5:1/4 F5:1/3 E5:1/2 | D5:1/1 E5:1/2 F5:1/3 | E5:1/3 D5:1/2 C5:1/1 | E5:3/3 | G5:2/5 G5:1/5 | D5:9/5'),R2:P('r:31 F4+A4:2/1,3 r:4 F4+A4:2/1,3')},
  names:['Am','Em/D','Am','Em/D','Am','Am/C','Gm','Dm','Am','Em','G9','Dm7','G9'],
  say:['Same machine as No. 1: low note, chord on beat 2, four bars before anyone sings. The notes are nearly all white.','Bar 7 has the one black key, written B flat. Your keyboard labels it A#. Left hand, finger 4.','Bars 11 and 13: hold D5 with finger 5 and slip F4 and A4 in underneath on beat 2.'],
  why:'It opens A minor to E minor over D, where No. 1 had two major sevenths. Same left hand, less light. We stop on an open chord.',
  learn:'Uses your Satie left hand on new chords',art:'moons',source:M+'SatieE/gymnopedie_3/gymnopedie_3.ly (bars 1 to 13)'},
{id:'s-gnoss',shelf:'after',title:'Gnossienne No. 1, opening',by:'Erik Satie',year:'1890',level:4,keySig:-4,beats:4,bpm:72,hands:'LR',
  tracks:{L:P(rep('F2:4/5',6)+' C3:4/5 F2:4/5 F2:4/5'),L2:P(rep('r:1 G#3+C4+F4:2/4,2,1 G#3+C4+F4:1/4,2,1',6)+' r:1 D#3+G3+C4:2/4,2,1 D#3+G3+C4:1/4,2,1 '+rep('r:1 G#3+C4+F4:2/4,2,1 G#3+C4+F4:1/4,2,1',2)),
    R:P(`r:1 C5:.5/2 D#5:.5/4 D5:1/3 C5:1/2 | B4:2/1 B4:2/1 | r:1 C5:.5/2 D#5:.5/4 D5:1/3 C5:1/2 | F5:2/5 F5:2/5 |
      r:1 C5:.5/3 D#5:.5/5 D5:1/4 C5:1/3 | B4:2/2 G4:2/1 | G4:1/1 G4:2.5/1 r:.5 | G4:1/2 F4:7/1`)},
  names:['Fm','Fm','Fm','Fm','Fm','Fm','Cm','Fm','Fm'],
  say:['The staff says A flat and E flat. Your keyboard labels them G# and D#. Same keys, different spelling.','Bass on 1, chord on 2, chord again on 4. The left hand hardly changes for nine bars.','Satie adds tiny crushed notes before many of the long ones. They are left out here; learn the bones first.','In bars 8 and 9 both hands want F4. Let the left thumb take it and keep the right hand light.'],
  why:'F minor with a B natural instead of B flat. That raised fourth is the colour bar 7 of No. 1 hinted at, turned dark.',
  learn:'Uses the jump, plus eighth notes and flats',art:'maze',source:M+'SatieE/Gnossienne/no_1/no_1.ly (first 9 bars, grace notes left out)'},
{id:'s-bach',shelf:'after',title:'Prelude in C, opening',by:'J. S. Bach',year:'1722',level:4,keySig:0,beats:4,bpm:46,hands:'LR',split:'hand',ahead:4,
  tracks:{L:P(bach.map(b=>b.L).join(' ')),L2:P(bach.map(b=>b.L2).join(' ')),R:P(bach.map(b=>b.R).join(' '))},
  names:['C','Dm7/C','G7/B','C','Am/C','D7/C','G/B','Cmaj7/B','Am7','D7','G'],
  say:['Eleven chords, one per bar, each rolled the same way. Learn them as chords first, all five notes at once.','Left hand plays two notes and holds them. Right hand rolls three notes, twice, then it all repeats.','Even is better than fast. Bar 8 is Cmaj7 with the B at the bottom: a half step you can feel.'],
  why:'For nine bars the bass only holds or steps: C, B or A. The chords change above it. Your Satie chords moved the same way.',
  learn:'Uses chord shapes, now as rolling sixteenths',art:'waves',source:M+'BachJS/BWV846/wtk1-prelude1/wtk1-prelude1.ly (bars 1 to 11)'},
{id:'s-elise',shelf:'after',title:'Für Elise, first theme',by:'Ludwig van Beethoven',year:'1810',level:4,keySig:0,beats:3,bpm:96,hands:'LR',split:'hand',
  tracks:{R:P(`r:2 E5:.5/5 D#5:.5/4 | E5:.5/5 D#5:.5/4 E5:.5/5 B4:.5/2 D5:.5/4 C5:.5/3 | A4:1/1 r:.5 C4:.5/1 E4:.5/2 A4:.5/5 | B4:1/5 r:.5 E4:.5/1 G#4:.5/3 B4:.5/5 | C5:1/5 r:.5 E4:.5/1 E5:.5/5 D#5:.5/4 |
      E5:.5/5 D#5:.5/4 E5:.5/5 B4:.5/2 D5:.5/4 C5:.5/3 | A4:1/1 r:.5 C4:.5/1 E4:.5/2 A4:.5/5 | B4:1/5 r:.5 E4:.5/1 C5:.5/5 B4:.5/4 | A4:2/3 r:1`),
    L:P(`r:3 | r:3 | A2:.5/5 E3:.5/2 A3:.5/1 r:1.5 | E2:.5/5 E3:.5/2 G#3:.5/1 r:1.5 | A2:.5/5 E3:.5/2 A3:.5/1 r:1.5 | r:3 | A2:.5/5 E3:.5/2 A3:.5/1 r:1.5 | E2:.5/5 E3:.5/2 G#3:.5/1 r:1.5 | A2:.5/5 E3:.5/2 A3:.5/1 r:1.5`)},
  names:['','','Am','E','Am','','Am','E','Am'],
  say:['Printed copies use 3/8. Here every note is written twice as long, in 3/4, so it is easier to read. Same music.','E5 and D#5 with fingers 5 and 4, back and forth. Keep the wrist loose or it will seize up by bar 6.','The hands take turns: left hand plays three notes up, right hand answers with three. They rarely overlap.'],
  why:'D# is a half step under E. Leaning on it twice before the first chord arrives is why you know the piece from two notes.',
  learn:'Uses wide left-hand reaches, now broken up',art:'letter',source:M+'BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.ly (pickup and first 8 bars)'}
];

/* ---------- song -> steps, in the shape build() gives. bars = printed bar numbers to keep, in order (default: all) ---------- */
songSteps=(song,hands='LR',bars)=>{
  const M=song.beats||3,ev=[];let end=0;
  for(const k in song.tracks){let t=0;for(const [ns,d,fs] of song.tracks[k]){if(ns.length&&hands.includes(k[0]))ns.forEach((n,i)=>ev.push({t,m:toMidi(n),d,h:k[0],f:(fs&&fs[i])||0}));t+=d}end=Math.max(end,t)}
  const all=bars||Array.from({length:Math.ceil(end/M-1e-6)},(_,i)=>i+1),by=new Map();
  all.forEach((b,ix)=>{const t0=(b-1)*M;for(const e of ev){if(e.t<t0-1e-6||e.t>=t0+M-1e-6)continue;const t=Math.round((ix*M+e.t-t0)*1000)/1000;
    by.has(t)||by.set(t,{t,bar:b,ix,notes:[]});const s=by.get(t),o=s.notes.find(n=>n.m===e.m);
    if(o){o.d=Math.max(o.d,e.d);if(e.h==='R'){o.h='R';o.f=e.f}}else s.notes.push({...e,t,bar:b,ix})}});
  const out=[...by.values()].sort((a,b)=>a.t-b.t);out.forEach(s=>s.notes.sort((a,b)=>a.m-b.m));
  /* hints that Strip.setSteps and Highway.setSteps read straight off the list */
  return Object.assign(out,{keySig:song.keySig,flats:!!song.flats,beats:M,split:song.split,ahead:song.ahead,names:song.names||[]});
};

/* ---------- sleeve art: 24 x 24 blocks, all drawn here ---------- */
const C={i:'#120c26',n:'#1c1636',c:'#2d2458',r:'#3b2f70',w:'#fff4e0',y:'#ffcc3d',g:'#4fd96b',t:'#e2482d',b:'#3b82e0',p:'#8a3f7a',o:'#f08a4b'};
const q=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C[c]}"/>`;
const disc=(cx,cy,r,c)=>{let s='';for(let y=-r;y<r;y++){const w=Math.round(Math.sqrt(r*r-(y+.5)**2));s+=q(cx-w,cy+y,2*w,1,c)}return s};
const N=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const ART={
  sun:()=>q(0,0,24,24,'t')+disc(12,14,8,'y')+N(4,i=>q(0,14+i*2,24,1,'t'))+q(0,21,24,3,'i'),
  moon:()=>q(0,0,24,24,'b')+disc(14,9,6,'w')+disc(17,7,5,'b')+q(4,5,1,1,'w')+q(7,13,1,1,'w')+q(3,10,1,1,'y')+N(3,i=>q(2+i*8,17-i%2*2,5,7,'n')+q(3+i*8,19-i%2*2,1,1,'y')),
  boat:()=>q(0,0,24,24,'g')+q(11,4,1,11,'i')+N(7,i=>q(12,5+i,1+i,1,'w'))+q(5,15,14,2,'t')+q(7,17,10,1,'t')+q(0,18,24,6,'b')+N(4,i=>q(1+i*6,20+i%2*2,3,1,'w')),
  stairs:()=>q(0,0,24,24,'p')+N(5,i=>q(1+i*4+i,20-i*4,4,4+i*4,i===4?'y':'r')+q(1+i*4+i,20-i*4,4,1,'w')),
  flower:()=>q(0,0,24,24,'n')+N(12,i=>q(i*2,24-[3,5,8,4,6,9,7,4,8,5,3,6][i],1,9,'g'))+[[12,5],[7,9],[17,9],[9,14],[15,14]].map(p=>disc(p[0],p[1],3,'t')).join('')+disc(12,10,3,'y'),
  blocks:()=>q(0,0,24,24,'b')+N(3,i=>q(2+i*7,4,6,6,'y'))+N(4,i=>q(2+i*5,14,4,6,i===3?'t':'w')),
  road:()=>q(0,0,24,24,'o')+disc(12,11,6,'y')+q(0,12,24,12,'p')+N(12,i=>q(11-i*.75,12+i,2+i*1.5,1,'i'))+N(3,i=>q(11.5,14+i*4,1,2,'w')),
  curves:()=>q(0,0,24,24,'y')+N(3,j=>N(24,i=>q(i,Math.round(5+j*6+2.6*Math.sin(i/3.4+j)),1,2,['t','i','b'][j]))),
  moons:()=>q(0,0,24,24,'r')+disc(5,12,3,'w')+disc(12,12,3,'w')+disc(19,12,4,'y')+disc(6,11,2,'r')+q(0,20,24,1,'b')+q(0,22,24,1,'b'),
  maze:()=>q(0,0,24,24,'t')+N(5,i=>q(2+i*2,2+i*2,20-i*4,1,'i')+q(21-i*2,2+i*2,1,20-i*4,'i')+q(2+i*2,21-i*2,20-i*4,1,'i')+q(2+i*2,4+i*2,1,18-i*4,'i'))+q(11,11,2,2,'y'),
  waves:()=>q(0,0,24,24,'c')+N(2,j=>N(8,i=>q(1+i*3,3+j*11+[8,6,4,2,0,4,2,0][i],2,2,i<2?'b':'g'))),
  letter:()=>q(0,0,24,24,'g')+q(3,6,18,13,'i')+q(4,7,16,11,'w')+N(8,i=>q(4+i,7+i*.75,1,1,'i')+q(19-i,7+i*.75,1,1,'i'))+disc(12,13,2,'t')
};
const art=k=>`<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${(ART[k]||ART.sun)()}</svg>`;

const CSS=`.s-root{--k:#120c26;font-family:'Pixelify Sans','Trebuchet MS',Verdana,sans-serif;color:#fff4e0;font-size:16px;line-height:1.2;max-width:1320px;margin:0 auto}
.s-root *{box-sizing:border-box}
.s-shelf{margin:0 0 26px}
.s-hd{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px;margin:0 0 10px}
.s-hd h2{margin:0;font:700 24px/1.1 'Pixelify Sans','Trebuchet MS',sans-serif;color:var(--a)}
.s-hd p{margin:0;font-size:16px;color:#d9ccf5}
.s-crate{position:relative;padding:12px 12px 26px;background:#1c1636;border:4px solid var(--k);box-shadow:inset 0 0 0 3px #3b2f70,0 5px 0 var(--k)}
.s-crate::after{content:'';position:absolute;left:-4px;right:-4px;bottom:-4px;height:20px;background:linear-gradient(var(--a) 0 4px,#3b2f70 4px);border:4px solid var(--k);pointer-events:none}
.s-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.s-card{position:relative;display:grid;grid-template-columns:92px 1fr;gap:14px;align-items:start;width:100%;min-height:132px;padding:10px;text-align:left;font:inherit;color:inherit;background:#2d2458;border:3px solid var(--k);border-radius:0;box-shadow:0 4px 0 var(--k);cursor:pointer}
.s-card:hover{background:#3b2f70}
.s-card:focus-visible,.s-card:focus{outline:4px solid #ffcc3d;outline-offset:0;background:#3b2f70}
.s-art{position:relative;width:92px;height:92px}
.s-art svg{position:relative;z-index:1;display:block;width:92px;height:92px;border:3px solid var(--k)}
.s-art i{position:absolute;top:5px;right:0;width:82px;height:82px;border-radius:50%;background:radial-gradient(circle,var(--a) 0 13px,#120c26 14px 24px,#3b2f70 25px 26px,#120c26 27px 34px,#3b2f70 35px 36px,#120c26 37px);transition:transform .16s steps(4)}
.s-card:hover .s-art i,.s-card:focus .s-art i{transform:translateX(11px)}
.s-tx{min-width:0;display:flex;flex-direction:column;gap:4px}
.s-t{font-size:18px;font-weight:700;line-height:1.08;overflow-wrap:break-word}
.s-by{font-size:14px;color:#d9ccf5}
.s-tag{align-self:flex-start;font-size:14px;line-height:1;padding:3px 6px;background:var(--k);color:#4fd96b}
.s-b{font-size:14px;color:#fff4e0}.s-b b{color:var(--a);font-weight:700}
.s-ft{display:flex;flex-direction:column;gap:6px;margin-top:7px}
.s-lv,.s-ln{display:flex;gap:4px;justify-content:center}
.s-lv i{width:10px;height:10px;background:var(--k);box-shadow:inset 0 0 0 2px #6d5fa8}.s-lv i.on{background:var(--a);box-shadow:none}
.s-ln svg{width:18px;height:22px}
@media (prefers-reduced-motion:reduce){.s-art i{transition:none}}`;
const lantern=on=>`<svg viewBox="0 0 9 11" shape-rendering="crispEdges"><path fill="#120c26" d="M3 0h3v1h2v9H1V1h2z"/><path fill="${on?'#ffcc3d':'#3b2f70'}" d="M2 3h5v5H2z"/><path fill="${on?'#fff4e0':'#2d2458'}" d="M4 4h1v3H4z"/><path fill="${on?'#e2482d':'#6d5fa8'}" d="M2 2h5v1H2zM2 8h5v1H2z"/></svg>`;
const SHELF=[['before','#4fd96b','Play these first','Small pieces that teach one Satie skill each.'],['cousins','#ff8a63','Same chords, other rooms','Groove studies for real records. Play the study, then put the record on.'],['after','#7db4ff','Where to go next','You have the left hand now. These all want it.']];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

songsMenu=(panel,{songs=SONGS,onPick}={})=>{
  if(!document.getElementById('s-css')){const e=document.createElement('style');e.id='s-css';e.textContent=CSS;document.head.append(e)}
  if(panel._menuOff){panel._menuOff();panel._menuOff=null}
  let first=true;
  const card=s=>{const n=Math.max(0,Math.min(3,Math.floor(+s.stars)||0)),t=s.title.replace(/^Groove study: /,''),f=first?' data-first':'';first=false;
    return `<button type="button" class="s-card" data-id="${esc(s.id)}"${f} aria-label="${esc(`${s.title}, ${s.by}, ${s.year}. Level ${s.level} of 5. Builds: ${s.learn}. ${n} of 3 lanterns lit`)}">
<span><span class="s-art" style="display:block"><i></i>${art(s.art)}</span><span class="s-ft"><span class="s-lv">${N(5,i=>`<i class="${i<s.level?'on':''}"></i>`)}</span><span class="s-ln">${N(3,i=>lantern(i<n))}</span></span></span>
<span class="s-tx"><span class="s-t">${esc(t)}</span><span class="s-by">${esc(s.by)}, ${esc(s.year)}</span>${s.study?'<span class="s-tag">Groove study</span>':''}<span class="s-b"><b>Builds:</b> ${esc(s.learn)}</span></span></button>`};
  panel.innerHTML=`<div class="s-root">${SHELF.map(([id,a,h,p])=>{const L=songs.filter(s=>s.shelf===id);return L.length?`<section class="s-shelf" style="--a:${a}" aria-label="${h}"><div class="s-hd"><h2>${h}</h2><p>${p}</p></div><div class="s-crate"><div class="s-row">${L.map(card).join('')}</div></div></section>`:''}).join('')}</div>`;
  panel.scrollTop=0;
  panel.onclick=e=>{const b=e.target.closest('.s-card');if(b&&onPick)onPick(b.dataset.id)};
  if(typeof gridNav==='function')gridNav(panel);
  const f=panel.querySelector('[data-first]');if(f)f.focus({preventScroll:true});
};
})();
