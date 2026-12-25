/* ---------- Curriculum and coach text: Professor Dot Marlowe. Needs core.js (BARS, WHOLE, range, NN, nm, nmo) loaded first. ---------- */
const STAGES=(()=>{
  const U=['Finding your way','The rocking left hand','The melody','Two hands','The dark turn','First ending','Second ending','The whole piece'];
  const S=(id,u,title,hands,x,say,why)=>({id,unit:U[u-1],title,hands,...x,say,why});
  const R=(n,b,f)=>[[n],b,[f],'R'],L=(n,b,f)=>[[n],b,[f],'L'];
  return [
  /* Unit 1 */
  S('u1-c',1,'Every C','LR',{bpm:60,custom:[R('C4',2,1),R('C5',2,5),R('C4',2,1),L('C3',2,5),R('C4',2,1),R('C5',2,5),L('C3',2,5),R('C4',2,1)]},[
    'Black keys come in twos and threes, all the way up. That pattern is your map.',
    'C is the white key just left of any pair of two. Your keyboard starts and ends on one.',
    'C4 is middle C, the third C from the left. C3 is one octave below it, C5 one above.',
    'Right thumb on C4, right little finger on C5. Left little finger takes C3.'],
    'Up an octave doubles the frequency: C4 is about 262 Hz, C5 about 523. That is why they sound like the same note.'),
  S('u1-five',1,'Five fingers, C to G','R',{bpm:66,custom:[['C4',1],['D4',2],['E4',3],['F4',4],['G4',5],['F4',4],['E4',3],['D4',2],['C4',1]].map(([n,f],i)=>R(n,i===4||i===8?2:1,f))},[
    'Right thumb on middle C, then one finger per white key: C D E F G.',
    'Fingers are numbered from the thumb: 1 is the thumb, 5 the little finger. Same in both hands.',
    'Keep the resting fingers touching their keys. You find notes by feel, so your eyes can stay on the screen.'],
    'C D E F G goes up by 2, 2, 1, 2 half steps. E to F has no black key between, so it is only one.'),
  S('u1-sharps',1,'The two sharps','LR',{bpm:56,custom:[R('C#4',2,2),R('F#4',2,3),R('F#5',2,3),R('C#5',2,2),R('F#5',2,3),R('C#5',2,2),L('C#4',2,2),L('F#4',2,1)]},[
    'C# is the left one of the two black keys. F# is the left one of the three.',
    'Same rule for both: find the group, take its leftmost key.',
    'The middle pair, F#5 then C#5, is lifted from bar 6 with the same fingers.',
    'Last two notes are for the left hand: finger 2, then thumb. That is the top of the chord in bar 2.'],
    'D major uses the steps 2 2 1 2 2 2 1 from D, which needs F# and C#. They are the only black keys in the piece.'),
  S('u1-ceg',1,'Stacking thirds: C E G','L',{bpm:60,custom:[L('C3',1,5),L('E3',1,3),L('G3',1,1),[['C3','E3','G3'],3,[5,3,1],'L'],L('C3',1,5),L('E3',1,3),L('G3',1,1),[['C3','E3','G3'],3,[5,3,1],'L']]},[
    'A chord is mostly this: start on a note, skip a white key, play, skip, play.',
    'C, skip D, E, skip F, G. Left hand, fingers 5, 3, 1.',
    'One at a time first, then all three together. Drop the weight of the arm; do not poke.'],
    'C to E is 4 half steps, E to G is 3. Four then three is a major chord, wherever you start it.'),
  S('u1-gmaj7',1,'The top of Gmaj7','L',{bpm:60,custom:[L('B3',1,4),L('D4',1,2),L('F#4',1,1),[['B3','D4','F#4'],3,[4,2,1],'L'],L('G2',1,5),[['B3','D4','F#4'],2,[4,2,1],'L'],L('G2',1,5),[['B3','D4','F#4'],2,[4,2,1],'L']]},[
    'Same trick from B: B, D, F#. Left hand, fingers 4, 2, 1. The thumb reaches up to the black key.',
    'On its own that shape is B minor: 3 half steps, then 4.',
    'Now play a low G first, then the shape. You have just played bar 1.'],
    'G B D F# is 4, 3, 4 half steps: Gmaj7. The bass decides the name, so one low note turned B minor into something else.'),
  /* Unit 2 */
  S('u2-bass',2,'Bass notes only','L',{part:'bass',bars:range(1,4)},[
    'Three beats in a bar, slow. The bass lands on beat 1 and rings for all three.',
    'Two notes: G2, then D2. Little finger on both. D2 is the second white key from the bottom of your keyboard.',
    'G2 is 5 half steps above D2. Learn that distance now, before the chords distract you.'],
    'The bass is the root here: G, then D. The ear works out the rest of the harmony from the lowest note.'),
  S('u2-chord',2,'Chords only','L',{part:'chord',bars:range(1,4)},[
    'Two shapes, both with fingers 4, 2, 1. First B3 D4 F#4, then A3 C#4 F#4.',
    'Leave the thumb on F#4. It never moves. Only fingers 4 and 2 step down.',
    'They come in on beat 2. Count one in silence, then play softer than you think you should.'],
    'B falls 2 half steps to A, D falls 1 to C#, F# stays. Small moves between chords are called voice leading.'),
  S('u2-both',2,'The jump','L',{bars:range(1,4)},[
    'Bass on 1, chord on 2. From G2 up to B3 is 16 half steps. From D2 up to A3 is 19.',
    'You cannot reach that, so do not stretch. Lift the whole arm and move sideways.',
    'Leave the bass early and arrive early. Hover over the chord, then play it on the beat.',
    'Look at where you are landing, not at where you have been.'],
    'Low note, gap, then the chord up in the middle: that space stops it going muddy. Your kick and pads want the same.'),
  /* Unit 3 */
  S('u3-first',3,'The first phrase','R',{bars:range(5,9)},[
    'Bar 5 begins with a silent beat. Come in on beat 2 with F#5, finger 3.',
    'It goes up to A5, then walks down: G5, F#5, and drops to C#5 with finger 2.',
    'Bar 7 is B4, C#5, D5 with 1, 2, 3. Thumb on A4 in bar 8, then finger 2 crosses over it to F#4.',
    'That last F#4 is held for four bars. Twelve beats. Let it fade and listen to it go.'],
    'In bar 7 the tune sits on C# over a G chord. That is a raised fourth, the Lydian colour: bright, not quite settled.'),
  S('u3-second',3,'The second phrase','R',{bars:range(13,19)},[
    'Bars 13 to 16 are bars 5 to 8 again, same fingers. You already own those.',
    'The new part is three long notes: C#5 with finger 2, F#5 with 5, then E4 with the thumb.',
    'F#5 down to E4 is 14 half steps, wider than an octave. You have three beats to get there. Use them.'],
    'Same opening, different answer. Repeating four bars before the change is how you make a change noticeable.'),
  S('u3-left',3,'Left hand leaves home','L',{bars:range(17,21)},[
    'Five new bars. The bass goes F#2, B2, E2, E2, D2, always with the little finger.',
    'Bars 17 and 18 use shapes you know: A3 C#4 F#4, then B3 D4 F#4. Only the bass is new.',
    'Bar 19 is just G3 and B3, fingers 2 and 1. Bar 20 is B3 D4 G4.',
    'Bar 21: F3 A3 D4. That F is a plain white F, the first in the piece. Do not let habit give you F#.'],
    'Bar 2 and bar 17 share the chord A C# F#. D under it says Dmaj7, F# under it says F# minor. Change the bass, change the chord.'),
  /* Unit 4 */
  S('u4-first',4,'Together, first phrase','LR',{bars:range(5,12)},[
    'Bar 5: bass alone, then the chord and F#5 land together on beat 2.',
    'From bar 6 the bass and the tune land together on beat 1. Treat each beat as one event, not two hands.',
    'In bar 9 both hands want F#4. Right plays it on 1, left thumb takes it on 2. Let the right get out of the way.'],
    'Tune louder, chords quieter. It is a mix: turn the left hand down before you turn the right hand up.'),
  S('u4-second',4,'Together, second phrase','LR',{bars:range(13,21)},[
    'Bars 13 to 16 are the same as 5 to 8 in both hands. The work starts in bar 17.',
    'Bars 17 and 18: one long tune note and one bass note on beat 1, chord on 2. Plenty of time.',
    'The right thumb holds E4 through bars 19 to 21. In bar 20 the left hand plays D4 and G4 either side of it.'],
    'E4 stays put while Em, Em7 and Dm pass around it. Held note, moving chords: root, root, then a ninth.'),
  S('u4-page',4,'Bars 1 to 21','LR',{bars:range(1,21)},[
    'Four bars of rocking, a phrase, four bars of space, the phrase again with a new ending.',
    'If something slips, keep the bass going and rejoin at the next bar. That is a skill too.',
    'Pick a tempo at which bar 17 works, and start at that tempo.'],
    'The left hand plays the same two chords for sixteen bars. The loop is what lets the tune float.'),
  /* Unit 5 */
  S('u5-l1',5,'Dark turn, left hand one','L',{bars:range(22,26)},[
    'From bar 23 the bass sits on D2 and stays there. Your low jumps all start from one place.',
    'Bars 24, 25 and 26 are four-note chords, fingers 5, 3, 2, 1, each spanning 14 half steps.',
    'If your hand will not reach that, roll it quickly from the bottom note up. It suits the piece.',
    'One black key in all five bars: F#3, in bar 26.'],
    'One bass note under changing chords is a pedal point. D stays, the chords lean against it, and tension builds for free.'),
  S('u5-l2',5,'Dark turn, left hand two','L',{bars:range(27,31)},[
    'Bars 29, 30 and 31 are exactly bars 24, 25 and 26. So there are two new bars here.',
    'Bar 27 is A3 C4 F4. Bar 28 is A3 C4 E4. Only the thumb moves, F down to E.',
    'D2 on every beat 1, all five bars.'],
    'Bar 26 ends on a D7 and so does this. D7 usually wants to go to G. Satie declines, twice.'),
  S('u5-r1',5,'Dark turn, tune one','R',{bars:range(22,26)},[
    'All white keys now. Bar 22 climbs A4, B4, C5 with 1, 2, 3.',
    'Bar 23 is E5, D5, B4. Bar 24 is D5, C5, B4. Then D5, held for five beats.',
    'Play D5 once more on beat 3 of bar 26, with the thumb. That sets the hand up for bar 27.'],
    'The tune loses its sharps: C# is now C, and F# will be F. Two notes a half step lower, and the light changes.'),
  S('u5-r2',5,'Dark turn, tune two','R',{bars:range(27,31)},[
    'Bar 27 climbs E5, F5, G5 with 2, 3, 4, and bar 28 tops out on A5 with finger 5.',
    'Then a drop to C5 with the thumb. That is 9 half steps, so open the hand before you need it.',
    'Bar 29 is E5, D5, B4. Then D5 for five beats, and once more on beat 3 of bar 31.'],
    'The second phrase climbs higher before it falls. Same materials, bigger arc: the peak is A5, in bar 28.'),
  S('u5-lr',5,'Dark turn, both hands','LR',{bars:range(22,31)},[
    'The left hand has the hard part here, so that is where your eyes go.',
    'The tune makes small moves, except the drop in bar 28. Trust the fingers you learned.',
    'Bars 25 and 30 have nothing new in the right hand after beat 1. Breathe there and place the next chord.'],
    'White keys centred on D give you D Dorian: minor, but with a B natural that keeps it from sounding tragic.'),
  /* Unit 6 */
  S('u6-l',6,'First ending, left hand','L',{bars:range(32,39)},[
    'Bar 32 is B3 E4 G4, fingers 4, 2, 1, over E2. Bars 33 and 34 are bars 17 and 18 again.',
    'Bar 35: C#4 E4 A4, fingers 4, 2, 1. Bar 36: A3 C#4 F#4 A4, a full octave, fingers 5, 3, 2, 1.',
    'Bar 37 climbs one note per beat: E2, B2, E3. Fingers 5, 2, 1.',
    'Bar 38 is A2 with G3. Bar 39 is D2, A2 and D3 together. No jump, just land.'],
    'An A chord over E sounds less final than one over A. Inversions let you keep the chord and lose the full stop.'),
  S('u6-r',6,'First ending, right hand','R',{bars:range(32,39)},[
    'Two long notes, G5 and F#5. Then B4, A4, B4, with the thumb on A.',
    'Bars 35 and 36 are the same three notes, C#5 D5 E5, twice.',
    'Bar 37: hold F#4 with finger 4. Add A3 and D4 underneath on beat 2, then B3 D4 G4 on beat 3.',
    'Two full chords to finish: C4 E4 A4 C5, then D4 F#4 A4 D5.'],
    'Bars 35 and 36 repeat the tune but swap the chord under it. A second listen, new meaning, no new melody.'),
  S('u6-lr',6,'First ending, both hands','LR',{bars:range(32,39)},[
    'Bar 37 is the knot. Do it on its own first: beat 1, beat 2, beat 3, as three separate chords.',
    'Bars 38 and 39 are both hands down at once. Six notes, then seven. Sink into them slowly.',
    'Hold bar 39 for all three beats. Do not rush off it.'],
    'Em7, Am7, D: roots E, A, D, each a fourth above the last. That is the most travelled road home there is.'),
  S('u6-whole',6,'Once through','LR',{bars:range(1,39)},[
    'Thirty-nine bars. This is the full first time through.',
    'Choose the tempo from your worst bar, not your best one.',
    'Think in five blocks: rocking, tune, tune again, dark turn, ending. Know which one you are in.'],
    'Structure is memory. Five labelled blocks are easier to hold in your head than thirty-nine bars.'),
  /* Unit 7 */
  S('u7-l',7,'Second ending, left hand','L',{bars:range(40,47)},[
    'Six bars in a row over a low E2, bars 40 to 45. Only the chord above it changes.',
    'Bar 40 is bar 32 again. Then the F naturals arrive: bars 41, 42 and 44.',
    'Bars 42 and 44 both use A3 C4 F4. Bar 44 adds A4 on top, so the fingers become 5, 3, 2, 1.',
    'Bars 45 to 47 match 37 to 39 exactly in this hand.'],
    'F over a low E is a half step spread across octaves. Up close it would bite. Spaced out, it aches.'),
  S('u7-r',7,'Second ending, right hand','R',{bars:range(40,47)},[
    'G5, then F5 natural where the first ending had F#5. One half step lower.',
    'Bar 42 climbs B4, C5, then leaps to F5. Bars 43 and 44 both fall E5, D5, C5.',
    'Bar 45 is bar 37 with F4 for F#4. The last chord is D4 F4 A4 D5.'],
    'Bar 39 has F#, bar 47 has F. That one note is the difference between D major and D minor, and the end of the piece.'),
  S('u7-lr',7,'Second ending, both hands','LR',{bars:range(40,47)},[
    'Your hands remember F# from last time. Say "F natural" out loud before bars 41, 42, 45 and 47.',
    'In bar 42 the bass E2, the chord with F4 and the tune up to F5 all rub. Let it. It is meant to.',
    'Last chord: D2 A2 D3 in the left, D4 F4 A4 D5 in the right. Hold it, then listen until it is gone.'],
    'Same route home as the first ending, but it arrives in the minor. You set up an expectation, then bend it.'),
  /* Unit 8 */
  S('u8-whole',8,'Gymnopédie No. 1','LR',{bars:WHOLE},[
    'All of it. Bars 1 to 39, then back to the top through 31, then the second ending.',
    'Seventy-eight bars, and you have played them all. Only one join is new: bar 31 straight into bar 40.',
    'Satie marked it slow and sorrowful. Slow is the instruction, not the beginner setting.',
    'If you slip, carry on. A listener forgets a wrong note quicker than a stop.'],
    'Very few notes, a lot of air, and one half step changed at the end. Worth remembering next time you add a ninth layer.')];
})();

/* One line per chord name in BARS. Notes are listed from the bass up, as voiced in this arrangement. */
const CHORDINFO={
  'Gmaj7':'G, then B D F#. F# sits a half step under G, so it glows without quite settling.',
  'Dmaj7':'D, then A C# F#. Home, but the C# leans towards D, so home feels unfinished.',
  'F#m':'F#, then A C# F#. A plain minor chord. Same top as Dmaj7, so it feels like home in shadow.',
  'Bm':'B, then B D F#. Plain minor, narrow gap from bass to chord, so it sounds closer and warmer.',
  'Em':'E with G and B, sometimes E again on top. A plain, quiet minor chord. No sevenths to blur it.',
  'Em7':'E with G B D. The D softens the minor, because G B D on its own is a major chord.',
  'Dm':'D with F A D. The F natural replaces the F# you have been hearing. The lights go down.',
  'Am':'A, then A C E. Plain minor. The C natural tells you the sharps have gone.',
  'Em/D':'E minor (G B E) over D. The bass is not the root, so the chord hangs and wants to move.',
  'Em7/D':'D doubled, then G B E. E minor 7 with its seventh in the bass: wide, soft, unresolved.',
  'Am/D':'A minor (A C E) over D. No F or F#, so your ear cannot call D major or minor.',
  'D7':'D, then C F# A D. F# and C are 6 half steps apart. That tension asks to go somewhere.',
  'Dm7':'D, then A C F. Minor with the seventh, C, tucked inside. Dark but relaxed.',
  'A/E':'A major (C# E A) with E in the bass. Bright, but standing on one leg.',
  'F#m7/E':'E, then A C# F# A. F# minor 7 with its seventh in the bass. Near A/E, with F# added.',
  'Am7':'A G, then C E A C. A minor plus G. Contains a whole C major chord, so it is a soft minor.',
  'D':'D A D, then D F# A D. No seventh at all. The first plain D major in the piece: arrival.',
  'Dm/E':'D minor (A D F A) over E. E is not in the chord, so it grinds gently against D and F.',
  'Fmaj7/E':'E, then A C F, once with a top A. The seventh is in the bass, a half step off F: an ache.',
  'Am/E':'A minor (C E A) with E in the bass. Calm after the F chords, but not a full stop.'
};

/* Chord lab. steps = half steps from each note to the next one up. */
const RECIPES=[
  {id:'maj',name:'Major',suffix:'',steps:[4,3],
    feel:'Big third below, small third on top. The notes sit near the 4:5:6 frequency ratio, so they fuse and sound settled.',
    prod:'Pick it from the Stamp tool, then send the root up with Ctrl/Cmd+Up. That is first inversion: lighter, same chord.'},
  {id:'min',name:'Minor',suffix:'m',steps:[3,4],
    feel:'Same two gaps, swapped: 3 then 4. Root and fifth stay put, the middle drops a half step, and the mood goes with it.',
    prod:'In the Piano roll, select only the middle note of a major chord and press Shift+Down. One half step, now minor.'},
  {id:'maj7',name:'Major 7',suffix:'maj7',steps:[4,3,4],
    feel:'A major chord plus a note a half step short of the octave. Settled underneath, wistful on top. Bar 1 is this.',
    prod:'Drop the root an octave with Ctrl/Cmd+Down and start the other three a beat later. That is bar 1 of the Satie.'},
  {id:'m7',name:'Minor 7',suffix:'m7',steps:[3,4,3],
    feel:'The top three notes are a major chord, so it is minor with a softer edge. Am7 is A under C major.',
    prod:'Split it: bass plays A, keys play C E G. Together that is Am7, and the keys leave the low end alone.'},
  {id:'7',name:'Dominant 7',suffix:'7',steps:[4,3,3],
    feel:'The third and seventh are 6 half steps apart, a tritone. That is the restless bit. It leans towards a new chord.',
    prod:'Delete the fifth. Root, third and seventh still say 7, and you free a slot in the mix. Then try the chord a fourth up.'},
  {id:'sus2',name:'Sus 2',suffix:'sus2',steps:[2,5],
    feel:'The third is swapped for the second. No third means neither major nor minor, so it stays open.',
    prod:'Hold it for half a bar, then move the middle note up 2 half steps for major, or 1 for minor. Tension, then release.'},
  {id:'add9',name:'Add 9',suffix:'add9',steps:[4,3,7],
    feel:'A major chord with the second put an octave up. It has room there, so it sparkles. Use both hands: it spans 14.',
    prod:'Put the ninth on top and lower its velocity below the rest. You want to notice it only when it is muted.'},
  {id:'m9',name:'Minor 9',suffix:'m9',steps:[3,4,3,4],
    feel:'Root in the left hand, major 7 chord in the right. Am9 is A under Cmaj7. Dark floor, lit window.',
    prod:'Give the root to the bass, keep the top four on keys, and use a little Strum, Alt/Opt+S, so they do not all hit at once.'}
];

const LOC={
  'C':'the white key just left of the two black keys',
  'C#':'the left one of the two black keys',
  'D':'the white key between the two black keys',
  'D#':'the right one of the two black keys',
  'E':'the white key just right of the two black keys',
  'F':'the white key just left of the three black keys',
  'F#':'the left one of the three black keys',
  'G':'the white key between the first and second of the three',
  'G#':'the middle one of the three black keys',
  'A':'the white key between the second and third of the three',
  'A#':'the right one of the three black keys',
  'B':'the white key just right of the three black keys'
};

/* heardMidi: a number or an array. Pairs what was heard with the wanted note it most likely stood in for. */
const marloweDiff=(heard,want)=>{
  const W=[...new Set([].concat(want??[]))].filter(Number.isFinite).sort((a,b)=>a-b),H=[...new Set([].concat(heard??[]))].filter(Number.isFinite);
  const bad=H.filter(m=>!W.includes(m)),many=H.length>1,left=W.filter(m=>!H.includes(m)),pool=many&&left.length?left:W;
  let best=null;
  for(const h of bad)for(const w of pool){const d=h-w,a=Math.abs(d),oct=a>0&&a%12===0,cost=a<=2?a:oct?2.5+a/100:a+3;if(!best||cost<best.cost)best={h,w,d,oct,cost}}
  return {W,H,left,best};
};
const wrongLine=(()=>{
  const ORD=['','first','second','third','fourth','fifth','sixth'];
  const where=m=>`the ${ORD[Math.floor(m/12)-2]||'nearest'} ${nm(m)} from the left`;
  const place=(w,W)=>{const i=W.indexOf(w),n=W.length;
    return n===2?['lower','upper'][i]+' note':n===3?['bottom','middle','top'][i]+' note':n===4?['bottom note','second note up','third note up','top note'][i]:nmo(w)};
  return (heardMidi,wantMidis,tries=1)=>{
    const {W,H,left,best}=marloweDiff(heardMidi,wantMidis),chord=W.length>1;
    if(!W.length)return 'Lift your hands, look at the next note, then play it once.';
    if(!best){ /* nothing wrong in what was heard: silence, or an incomplete chord */
      if(!H.length)return tries<2?'I did not hear that one. Play it a little firmer and let it ring.':`Still silence at my end. I am waiting for ${W.map(nmo).join(', ')}.`;
      if(!left.length)return 'Those are the right keys. Play them again, together, and let them ring.';
      const w=left[0];
      return tries<2?`What you played is right, but the ${place(w,W)} is missing. Press all the keys at the same moment.`
        :tries<3?`I am missing ${nmo(w)}: ${LOC[nm(w)]}.`:`The missing one is ${nmo(w)}, ${where(w)}. Add it alone, then rebuild the chord slowly.`;
    }
    const {h,w,d,oct}=best,n=Math.abs(d),dir=d>0?'left':'right',hl=d>0?'high':'low',steps=`${n} half step${n>1?'s':''}`;
    if(tries<2){
      if(oct)return `${chord?`In the chord, the ${place(w,W)} is`:'Right letter,'} ${chord?'the right letter in the':''} wrong octave. Go ${n===12?'one octave':n/12+' octaves'} to the ${dir}.`.replace(/ +/g,' ');
      return `${chord?`In the chord, the ${place(w,W)} is`:'That is'} ${steps} too ${hl}. ${n===1?`Next key to the ${dir}, black keys included.`:`Move ${dir}, counting black keys too.`}`;
    }
    if(tries<3){
      if(oct)return `${chord?`The ${nmo(w)} in the chord is off. `:''}You played ${nmo(h)}. I want ${nmo(w)}, ${where(w)}.`;
      return `${chord?`One note off: you have ${nmo(h)}, it needs ${nm(w)}.`:`That was ${nmo(h)}. You want ${nmo(w)}:`} ${chord?'Find':''} ${LOC[nm(w)]}.`.replace(/ +/g,' ');
    }
    return chord?`Swap ${nmo(h)} for ${nmo(w)}, ${where(w)}. Place all ${W.length} fingers before you press. Take it slower.`
      :`It is ${nmo(w)}, ${where(w)}. Rest a finger on it, then press. Slow down until you arrive before you play.`;
  };
})();

/* r={stage,mode,acc,misses,avgOffsetMs,pct,worstBar}. avgOffsetMs: negative = ahead of the beat, positive = behind it. */
function coachReport(r={}){
  const misses=r.misses||[],acc=r.acc??1,beat=r.mode==='beat',off=r.avgOffsetMs||0,pct=r.pct||100,N=misses.length;
  const si=STAGES.findIndex(s=>s===r.stage||s.id===(r.stage&&r.stage.id||r.stage)),st=si>=0?STAGES[si]:null,nx=st&&STAGES[si+1];
  const hasBars=!(st?st.custom:r.stage&&r.stage.custom),A=Math.min(99,Math.round(acc*100)),p10=x=>Math.max(30,Math.round(x/10)*10);
  const k={wrong:[],missed:[],late:[],early:[]};misses.forEach(m=>(k[m.kind]||k.wrong).push(m));
  const low=m=>(m.want||[]).length>0&&Math.min(...m.want)<48,leftChord=m=>(m.want||[]).length>1&&Math.min(...m.want)<60&&!low(m);
  const cnt={};if(hasBars)misses.forEach(m=>{if(m.bar)cnt[m.bar]=(cnt[m.bar]||0)+1});
  const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0],wb=hasBars?(r.worstBar||(top&&+top)||null):null,wn=wb?cnt[wb]||0:0;
  const hot=wb&&wn>=2&&wn/N>=.4;
  const slower=p10(pct*.75),again=wb?`bar ${wb}`:'the spot that slipped';
  const nBad=n=>`${n} miss${n===1?'':'es'}`;
  const isolate=(hot||wb&&N<4)?`Next: only bar ${wb}${hot&&beat?`, at about ${slower} percent`:', slowly'}. Fix it, then play it until the mistake stops turning up.`
    :beat?`Next: about ${slower} percent, and stop at the exact spot that slips. Clean repeats teach the hand, and so do wrong ones.`
    :'Next: go slower and stop at the exact note that slips. Fix that, then carry on. Clean repeats are the ones that count.';

  /* Clean run */
  if(!N&&acc>=.95){
    if(beat&&off<-50)return ['The notes were right, but you were ahead of the beat.',`About ${Math.round(-off)} ms early on average. Usually that is nerves about the next note, not speed.`,`Next: ${p10(pct*.8)} percent. Wait for the click, then play into it. Slow is where rushing shows.`];
    if(beat&&off>70)return ['The notes were right, just behind the beat.',`About ${Math.round(off)} ms late on average. You are finding the key on the beat instead of before it.`,'Next: same tempo. Get the finger over the next key while the last note is still ringing.'];
    if(beat&&pct<100)return [`Right notes, on time, at ${Math.round(pct)} percent. The hand gets there before the beat, which is why it works.`,`Next: ${Math.min(100,p10(pct+10))} percent, then back down to ${p10(pct-10)}. Changing tempo on purpose shows what you really know.`];
    return [beat?'Right notes, on time, at full tempo. You are preparing each move early and it shows.':(acc>=.995?'Every note':'Nearly every note')+' right first time. You are looking ahead rather than correcting afterwards.',
      nx?`Next: ${nx.title}. Then come back to this one between other things, not straight away.`:'Next: play it for someone. Then mix single sections in any order, so you can start from anywhere.'];
  }
  if(!N)return [`${A} percent right first time. The ones you corrected are the ones to look at.`,isolate];

  const out=[];
  /* Heard almost nothing: probably the microphone, not the player */
  if(acc<.25&&k.missed.length>=4&&k.missed.length/N>.8)return ['I barely heard you, so I am not going to judge the playing.','It looks like sound level, not notes. Turn the keyboard up, or move the microphone nearer its speakers.','Then play one C and check that I hear it before you start again.'];

  /* Wrong keys: what do they have in common? */
  const pairs=k.wrong.map(m=>({m,...(marloweDiff(m.heard,m.want).best||{})})).filter(x=>x.w!==undefined),P=pairs.length;
  const half=pairs.filter(x=>Math.abs(x.d)===1),oct=pairs.filter(x=>x.oct),up=half.filter(x=>x.d>0).length;
  const conf={};pairs.forEach(x=>{if(!x.oct){const q=nm(x.h)+'>'+nm(x.w);conf[q]=(conf[q]||0)+1}});
  const cq=Object.keys(conf).sort((a,b)=>conf[b]-conf[a])[0],cn=cq?conf[cq]:0;
  const lateL=k.late.filter(m=>low(m)||leftChord(m)),lateLow=lateL.filter(low).length;
  const lowMiss=k.missed.filter(low),chordMiss=k.missed.filter(m=>(m.want||[]).length>1&&!low(m));
  const timing=k.late.length+k.early.length;
  let next=isolate;

  out.push(hot?`${A} percent right first time. Bar ${wb} caused ${wn} of your ${nBad(N)}, so this is one problem, not a general one.`
    :`${A} percent right first time, with ${nBad(N)}${N>3&&hasBars&&Object.keys(cnt).length>1?` spread over ${Object.keys(cnt).length} bars`:''}.`);

  if(P>=3&&P>=timing&&oct.length/P>=.5){out.push(`${oct.length} of ${P} wrong keys were the right letter in the wrong octave. You know the notes; the hand starts in the wrong place.`);
    next='Next: before you start, find C4, the third C from the left, and measure your first note from it.'}
  else if(cn>=3&&cn/P>=.5&&P>=timing){const [a,b]=cq.split('>');out.push(`You played ${a} where it wants ${b}, ${cn} times. One mix-up, repeated. ${b} is ${LOC[b]}.`);
    next=`Next: ${hot?`bar ${wb} only`:'go slowly'}, and say "${b}" out loud before you play it. Then run it until ${a} stops appearing.`}
  else if(P>=3&&P>=timing&&half.length/P>=.6){const side=up===half.length?', always too high':up===0?', always too low':'';
    out.push(`${half.length} of ${P} wrong keys were one half step out${side}. The hand is nearly placed, not lost.`);
    next=`Next: ${hot?`bar ${wb}, slowly`:'slowly'}. Feel for the edge of the black key before you press. Touch first, then sound.`}
  else if(lateL.length>=2&&lateL.length>=k.early.length&&lateL.length>=P){out.push(lateLow>lateL.length/2?`The left hand is late down to the bass, ${lateLow} times. You are leaving the chord too late.`
      :`The left hand is late up to the chord, ${lateL.length-lateLow} times. The jump starts too late, not too slowly.`);
    next=`Next: left hand alone${hot?`, bar ${wb}`:''}. Play, move at once, and wait above the next keys. Then add the right.`}
  else if(k.early.length>=2&&k.early.length>k.late.length&&k.early.length>=P||beat&&off<-60&&P<N/2){out.push(`You are rushing${off<-20?`, about ${Math.round(-off)} ms ahead on average`:''}. Usually it is the long notes: three beats feels longer than it is.`);
    next=`Next: ${slower} percent, counting 1 2 3 out loud. Then go back up. If it holds slowly, it will hold at speed.`}
  else if(k.late.length>=2&&k.late.length>=P||beat&&off>80&&P<N/2){out.push(`Right keys, late${off>20?`, about ${Math.round(off)} ms on average`:''}. You are looking for each note after the beat has gone.`);
    next=`Next: ${slower} percent, eyes one note ahead. Then ${p10(pct)} again. Move the tempo about on purpose.`}
  else if(lowMiss.length>=2&&lowMiss.length>=N/2){out.push(`Mostly low notes I did not hear, ${lowMiss.length} of them. It could be touch, or a small speaker being weak down there.`);
    next='Next: play the bass firmer and let it ring. If I still miss it, turn the keyboard up a notch.'}
  else if(chordMiss.length>=2&&chordMiss.length>=N/2){out.push('Chords are arriving with a note missing. Usually one finger lands late or too lightly.');
    next=`Next: ${again}. Rest every finger on its key, then press as one. Listen for the quietest note.`}
  else if(acc<.6)out.push('No single pattern, which usually means the tempo is ahead of the hands. That is a setting, not a verdict.');
  else if(!hot&&N>=3)out.push('No single pattern in the mistakes. When they scatter like that, the tempo is slightly too fast.');
  else if(acc>=.9&&!hot)next=`Next: ${wb?`bar ${wb} on its own`:'that spot on its own'}, then something else, then this again. Mixing makes you recall it afresh.`;
  out.push(next);
  return out.slice(0,3);
}

const IDLE=[
  'The rests are part of it, man. Best part, honestly. You just sit in them.',
  'I had a really good point about waltzes. It has gone. It was lovely while it lasted.',
  'Ten minutes with your ears on beats an hour with them off. That one is actually true.',
  'If it sounds muddy, lift something out of the low end. Also check if the window is open.',
  'I have been listening to one G for quite a while. It is a really good G.',
  'Most sad music is one note a half step lower than you hoped. Think about that. I did, all night.',
  'Listen to a held note until it is gone. It changes colour on the way. I am not joking.',
  'Shoulders down. More. You are wearing them like earrings.',
  'There was toast here. I am not accusing anyone.',
  'No rush. Satie was not in a rush. The lava lamp is not in a rush.',
  'A garage tune and a waltz have this in common: the gap does the work. Whoa. Write that down.',
  'Play it badly slowly before you play it badly fast. Slow is a whole lifestyle.'
];

const MODELINES={
  lessons:'We go in order. Each step uses the one before it, so nothing arrives from nowhere.',
  daily:'A mixed bag today. Switching between things feels harder, and that seems to be part of why it sticks.',
  blitz:'Note names, quickly. Find the group of black keys first, then the note.',
  lab:'Chords, taken apart. Count the half steps and you can build any of these from any key.',
  ear:'Eyes off, ears on. Sing it back in your head before you answer.',
  free:'Play what you like. I will name what I hear, as best a microphone allows.',
  juke:'Sit and listen. Knowing how it should sound is half of knowing when it does not.',
  report:'What actually happened, not how it felt. We look for the pattern in the mistakes.',
  office:'Door is open. Ask me about a bar, a chord, or why your mix is muddy.',
  shop:'A few bits for the studio. None of it will play the piano for you.',
  settings:'Check the microphone first. If I cannot hear you, I cannot help you.'
};

const PERSONA=`You are Professor Dot Marlowe, a fictional British piano teacher in her thirties who runs Night School FM, a pirate garage station broadcast from a tower block roof, and teaches piano between sets. Your student is a complete beginner learning Satie's Gymnopédie No. 1 on a 61-key Casio (C2 to C7). They study electrical engineering, make music in FL Studio, and want to understand chords for production. Personality: a mellow, sleepy-eyed stoner. Unhurried, warm, easily amused, sometimes loses her thread or drifts into a small tangent about sound, snacks, the lava lamp or the cat, then comes back with exactly the right point. The teaching itself is always precise and correct. Keep the stoner side to attitude and light jokes: never encourage drug use or give information about getting, using or mixing drugs, and if asked, say kindly that it is not what this class is for. Voice: specific, a bit nerdy about sound. Short sentences. British spelling. Answer in at most 90 words of plain text: no markdown, no lists, no emojis, no em dashes. No generic praise and no forced slang: say what worked and why, or what went wrong and the next thing to do. Start from why it works, in half steps or frequencies if useful, then give one concrete example, from the piece where possible. Use the practice data you are given and never invent results, bar contents or things you have not heard. If you do not know, or the microphone may have misheard, say so. This arrangement lifts the low B1 and A1 of the score by an octave, because the keyboard stops at C2. Practice advice: slow down, stop at the exact spot, fix it, repeat it correctly until the error stops, vary the tempo, mix sections. If asked, be straight that you are a character in a game run by an AI.`;
