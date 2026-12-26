/* ---------- Days: what Marlowe is up to at this hour, small things that happen on a visit, and the live finale ----------
   Mostly data. Needs bond.js for the friendship rank (BOND.lvl, 0 to 5); everything else is optional.
   DAYS.now(date)                    the block she is in: {id, name, doing, spot, lights, lines:[[minRank, maxRank, text]]}
   DAYS.EVENTS                       scenes in the shape company.js uses in DO, plus thing, at, place and when(date, S)
   DAYS.visit(S, date)               call when the player comes in: starts a new visit
   DAYS.pick(S, date, place, rng)    an event for this visit, or null. It marks the event as seen, so save S afterwards
   DAYS.onair                        the finale: ready(S), stage, when(date), intro, outro, done(S, accuracy)
   S.set.days = {seen:{id:1}, last:id, t:ms of last pick, open, hand, tried:[places], used, air:{n, best, last}} */
const DAYS=(()=>{
const CAT='Maureen';   /* her cat, a she. Change the name here only */
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const D=d=>{const x=d instanceof Date?d:new Date(d==null?Date.now():d);return isNaN(x)?new Date():x};
const hour=d=>{const x=D(d);return x.getHours()+x.getMinutes()/60};
/* is it between a and b o'clock; b may be past midnight, so (18, 2) is six in the evening to two in the morning */
const hrs=(d,a,b)=>{const h=hour(d);return a<=b?h>=a&&h<b:h>=a||h<b};
/* her day runs from 5 in the morning to 5 in the morning, so one o'clock on Saturday still belongs to Friday's show */
const nightOf=d=>{const x=D(d),h=hour(x);return h<5?{day:(x.getDay()+6)%7,h:h+24}:{day:x.getDay(),h}};
const rank=S=>{try{const r=Math.floor(+BOND.lvl(S));return r>=0?Math.min(5,r):0}catch(e){return 0}};

/* ---------- the blocks of her day ---------- */
const BLOCKS={
sleep:{name:'Sleeping in',doing:'asleep on the sofa under two jumpers',spot:'sofa',lights:'cosy',lines:[
 [0,1,'Mm. Hello. Is it morning? It is always morning somewhere. Come in.'],
 [0,2,'I finished late. This is the middle of my night. It has a very bright ceiling.'],
 [0,5,'Five more minutes. I say five. I have never once meant five.'],
 [0,5,'I was having a dream about a lift. It went sideways. Very smooth.'],
 [1,4,'If the kettle is going, I am awake. If it is not, this is still a dream.'],
 [2,5,'Sit anywhere. I am not getting up, but I am very pleased you are here.'],
 [3,5,'Pass me that jumper. No, the other one. No. I am wearing it. As you were.'],
 [4,5,'You can put a record on. Quietly. Something with no drums before eleven.']]},
breakfast:{name:'Late breakfast',doing:'making toast, for the second time',spot:'toaster',lights:'bright',lines:[
 [0,1,'You are just in time for breakfast. It is the first meal of the day. The clock can think what it likes.'],
 [0,2,'There is toast. There is also some toast I forgot about. That one is more of a tile.'],
 [0,5,'Marmalade or butter? The answer is both. I was only being polite.'],
 [0,5,'I do not talk well until the second cup. This is the first cup. Bear with me.'],
 [1,4,'Mrs Quill has had her lunch by now. She likes me to know.'],
 [2,5,'I have worked it out. If you eat breakfast at noon, tea arrives much sooner.'],
 [3,5,'Yours is the plate with the chip in it. It is the best one. It sits flat.'],
 [4,5,'I did two slices without thinking. One of them was for you, it turns out.']]},
piano:{name:'Her hour at the keys',doing:'playing slow scales with her eyes shut',spot:'keyboard',lights:'bright',lines:[
 [0,1,'This is my hour at the keys. Nobody hears it. Well, you do now.'],
 [0,2,'Scales. Still. You never finish them. It is like washing up.'],
 [0,5,'I am playing the same four bars until my left hand stops having opinions.'],
 [0,5,'The trick is to stop while it still sounds good. I am bad at that part.'],
 [1,4,'I went wrong in the same place yesterday. So today I started there.'],
 [2,5,'Sit by the speaker. It is warmer, and you can hear the low G in your knees.'],
 [3,5,'I practise the easy bits too. People skip them, and then they are not easy.'],
 [4,5,'You can hear me get this wrong. I would not do that in front of everybody.']]},
market:{name:'Back from the market',doing:'unpacking one bag very slowly',spot:'fridge',lights:'bright',lines:[
 [0,1,'I have been to the market. I went for onions. I have come back with a lamp.'],
 [0,2,'One peach, one record, no onions. The list was in my other coat.'],
 [0,5,'The man on the fruit stall says next week. He says it about everything.'],
 [0,5,'I carried this up the stairs. The lift was thinking.'],
 [1,4,'There was a box of old sleeves with no records in them. I only stood there for twenty minutes.'],
 [2,5,'I saw a jumper in your sort of colour. I do not know what I mean by that. It was, though.'],
 [3,5,'Hold this. And this. That is you helping. Thank you.'],
 [4,5,'I got two peaches. It is not a big thing. It is a peach.']]},
tidy:{name:'Tidying',doing:'moving a pile from one place to another',spot:'crates',lights:'bright',lines:[
 [0,1,'I am tidying. It gets worse before it gets better. This is the worse part.'],
 [0,2,'Step over that. And that. That one is a system.'],
 [0,5,'I have found four pens and a door key. We have not got that door.'],
 [0,5,'Every cable in this drawer is important. I could not tell you to what.'],
 [1,4,'I started with the crates. Then I read a sleeve. That was an hour ago.'],
 [2,5,'There are two piles, keep and think about it. The second one is winning.'],
 [3,5,'I found your crisp packet from last time. I have filed it. Under the bin.'],
 [4,5,'Do not help. If you help, we will finish, and then what will I do tomorrow?']]},
feet:{name:'Feet up',doing:'having her tea and looking at nothing',spot:'sofa',lights:'cosy',lines:[
 [0,1,'You have caught me with my feet up. This is a scheduled stop. Sit down.'],
 [0,2,'This is the hour when nothing is wanted. I guard it with a cushion.'],
 [0,5,'Listen. Everybody is getting in. Doors, keys, kettles. The building is tuning up.'],
 [0,5,'I have soup. It started as a different soup.'],
 [1,4,'Mr Thrale has his radio on early. He pretends it is for the weather.'],
 [2,5,'I am not asleep. I am resting my face for later.'],
 [3,5,'Good day or long day? You can have either. I have got biscuits for both.'],
 [4,5,'I like it when you turn up at this bit. I do not have to be anybody yet.']]},
prep:{name:'Set prep',doing:'pulling records for tonight',spot:'decks',lights:'cosy',lines:[
 [0,1,'I am picking tonight. Forty records go up the stairs. I will play eleven.'],
 [0,2,'The first record is the hard one. It has to sound like somebody opening a door.'],
 [0,5,'This goes into that. In theory. They have never met.'],
 [0,5,'I write the running order on my hand. Then I wash up. So we make it up.'],
 [1,4,'Pass me the one with the bent corner. No, the other bent corner.'],
 [2,5,'Tell me if this drags. You have good ears, and you make a face. I watch for the face.'],
 [3,5,'You choose the third one. The third is where they stop doing the dishes and listen.'],
 [4,5,'I still get nervous before a show. I count the sleeves twice. Once. Twice. There.']]},
show:{name:'The show',doing:'on air from the roof',spot:'roofdecks',lights:'party',lines:[
 [0,1,'We are on air. It is all right, that microphone is down. That one is not. Hello, everyone.'],
 [0,2,'Red light means live. Come in quietly. Or loudly, but in time.'],
 [0,5,'I have got four minutes until this one ends. That is an entire conversation.'],
 [0,5,'A taxi just flashed its lights. That is one listener. I count them.'],
 [1,4,'Stand here, out of the wind. If the needle jumps, it was the wind. It was not me.'],
 [2,5,'Mind that cable. It is the show. All of the show is that cable.'],
 [3,5,'You can do the next fade. Slowly. Slower than that. There. Nobody knew.'],
 [4,5,'It goes better when you are about. I talk less rubbish. I talk better rubbish.']]},
signoff:{name:'Sign-off',doing:'saying good night to the city',spot:'mic',lights:'cosy',lines:[
 [0,1,'That is nearly it for tonight. This is the quiet end. You are allowed in for the quiet end.'],
 [0,2,'I always say good night twice. Some people are in the kitchen for the first one.'],
 [0,5,'My ears are still going. It sounds like the sea, if the sea was in four.'],
 [0,5,'Whoever is still up, this is for them. It is mostly nurses and one fox.'],
 [1,4,'I write down one good thing from every show. Tonight it is a man who asked for a song about soup.'],
 [2,5,'Talk low. It is not for the microphone. It is just that sort of hour.'],
 [3,5,'You stayed for the end. Hardly anyone sees the end. It is me, winding up a cable.'],
 [4,5,'This used to be the lonely part. I do not know when it stopped. I have an idea.']]},
liein:{name:'The weekend lie-in',doing:'asleep, officially this time',spot:'sofa',lights:'cosy',lines:[
 [0,1,'It is the weekend. I am allowed to be this shape until noon.'],
 [0,2,'Shh. Come in, though. Shh, and come in.'],
 [0,5,'I sleep better at the weekend. Nobody drills. They all think about drilling.'],
 [0,5,'I have found the warm bit. I will not be taking questions from the warm bit.'],
 [1,4,'Is it late? It smells late. Somebody on eight has got bacon on.'],
 [2,5,'You are up early. Or you never went to bed. I do not judge. I am horizontal.'],
 [3,5,'There is a blanket on the back of that chair. We can both be no use.'],
 [4,5,'I heard you on the stairs and I did not even open an eye. I knew it was you.']]},
brunch:{name:'The big Saturday breakfast',doing:'using every pan she owns, both of them',spot:'sink',lights:'bright',lines:[
 [0,1,'Saturday breakfast. I do it properly. There is a mushroom.'],
 [0,2,'Eggs are timing. I count them in. One, two, three, out.'],
 [0,5,'I have burned one side so that the other side looks better.'],
 [0,5,'Everyone in the building is frying something. The stairs smell like a holiday.'],
 [1,4,'Desmond had two helpings last week and then mended the lift. I think those are connected.'],
 [2,5,'You are on beans. Stir them now and then. Look interested.'],
 [3,5,'You get the good egg. I get the one that had an accident. That is manners.'],
 [4,5,'I do a bit extra on Saturdays now. In case of you.']]},
laundry:{name:'Washing day on the roof',doing:'hanging out socks in no order',spot:'washing',lights:'bright',lines:[
 [0,1,'It is washing day. If you find a wet sleeve, watch it. They slap.'],
 [0,2,'I peg by colour. That is a lie. I peg by whichever one is on top.'],
 [0,5,'There were eight socks. There are seven socks. I am not going to ask the machine.'],
 [0,5,'If it rains, that is just a second rinse.'],
 [1,4,'Mrs Quill can do a double sheet on her own in a gale. I have seen it. I clapped.'],
 [2,5,'Take the other end. Now walk towards me. That is folding. It is basically a line dance.'],
 [3,5,'You could learn a lot about me from my washing. It is mainly hoodies.'],
 [4,5,'I like this job more with two. It takes twice as long. That is what I like.']]},
bigprep:{name:'Getting ready for the long one',doing:'packing records for the Saturday show',spot:'decks',lights:'party',lines:[
 [0,1,'Saturday is the long show. Six hours. I am packing like I am leaving the country.'],
 [0,2,'Sixty records, two flasks, spare socks. That is the whole kit.'],
 [0,5,'The early part is for people getting ready. The late part is for people getting home.'],
 [0,5,'I need something for one in the morning. It has to be silly and also perfect.'],
 [1,4,'Mr Thrale asked what time we start. He said it was so he could complain. He has bought biscuits.'],
 [2,5,'Try the headphones. Left ear is tonight, right ear is last week. Hear the difference?'],
 [3,5,'You carry the light crate. I carry the heavy one, until the first landing. Then we discuss it.'],
 [4,5,'Pick me one I would never pick. I will play it at midnight and act like it was my idea.']]},
longshow:{name:'The long Saturday show',doing:'somewhere in the middle of six hours',spot:'roofdecks',lights:'party',lines:[
 [0,1,'Long show tonight. You can come and go. Everyone does. It is like a kitchen.'],
 [0,2,'Saturday people ring up all at once. It is mostly shouting. Nice shouting.'],
 [0,5,'That thump is not us. That is somebody downstairs, joining in.'],
 [0,5,'I have a flask of tea and a flask of soup. They look the same. It has been an exciting night.'],
 [1,4,'Somebody has asked for the same tune four times. They think I do not know their voice.'],
 [2,5,'Watch the windows. When the good one comes on, they light up in a row.'],
 [3,5,'Take the headphones a minute. I need to eat a sandwich without telling the city about it.'],
 [4,5,'Six hours goes very quickly with company. On my own it was about nine.']]},
sunbreak:{name:'Sunday, slowly',doing:'reading the back of a cereal box',spot:'kettle',lights:'bright',lines:[
 [0,1,'Sunday. We do not do anything on a Sunday. We do it very thoroughly.'],
 [0,2,'I am on my third tea. I am not counting. The cups are counting.'],
 [0,5,'There is a puzzle on this cereal box. I have been stuck on it since last Sunday.'],
 [0,5,'You can hear how empty the road is. It is like somebody has turned the city down.'],
 [1,4,'Mrs Quill does a roast. By two o\'clock the lift smells magnificent.'],
 [2,5,'No plans. If you have a plan, put it by the door. You can have it back when you go.'],
 [3,5,'You can just be here, you know. You do not need to bring a reason.'],
 [4,5,'Sundays used to go on a bit. They are about the right length now.']]},
mending:{name:'Mending things',doing:'cleaning records and sewing a button on',spot:'crates',lights:'bright',lines:[
 [0,1,'Sunday is for mending. Buttons, plugs, sleeves. Whatever fell off in the week.'],
 [0,2,'You clean a record by going round, not across. Slowly. It is like stroking a very flat cat.'],
 [0,5,'That crackle was a crumb. I have been blaming the band for six years.'],
 [0,5,'I have sewn this button on to the wrong jumper. It looks quite good.'],
 [1,4,'Glue needs ten minutes. So do I.'],
 [2,5,'Hold your finger on that knot. There. You are a tool now. It is a compliment.'],
 [3,5,'If anything of yours needs a stitch, bring it up. I only have orange thread.'],
 [4,5,'I like things that have been mended. You can see where somebody bothered.']]},
roofsit:{name:'Sunday on the roof',doing:'in a deckchair with a blanket and a flask',spot:'deckchair2',lights:'cosy',lines:[
 [0,1,'I like a sit on the roof before the Sunday show. One of the chairs is not broken. It is broken a bit.'],
 [0,2,'This is me getting ready. It looks a lot like sitting.'],
 [0,5,'Everyone\'s windows are coming on. One, two. There. That one is always third.'],
 [0,5,'You can hear the aerial humming. That is a G. It is keeping my place.'],
 [1,4,'Keith and Keith have fallen out. They are on different ends of the wall. It will pass.'],
 [2,5,'Have half the blanket. The half with the hole. It is for looking through.'],
 [3,5,'I do not look forward to Monday, but I like that it is over there and we are here.'],
 [4,5,'You are good at this. Most people talk when it gets dark. You just get comfortable.']]},
line:{name:'Waiting for the Sunday phone',doing:'near the phone, pretending not to be',spot:'mic',lights:'cosy',lines:[
 [0,1,'I keep the phone line clear on a Sunday evening. No reason. Well. There is a reason.'],
 [0,2,'I am not waiting. I am standing near a phone and thinking about a phone.'],
 [0,5,'The slow piece is out of its sleeve already. I like to have it ready.'],
 [0,5,'If it rings, I might stop halfway through a sentence. It is not you.'],
 [1,4,'It is never quite the same time. I have stopped guessing. I guess a bit.'],
 [2,5,'It is odd, looking forward to somebody when you do not know who they are.'],
 [3,5,'I practise saying hello. It comes out differently every week. I am going for normal.'],
 [4,5,'It helps, having you here for this bit. I would only dust the phone.']]},
slowshow:{name:'The slow Sunday show',doing:'playing quiet records, with gaps',spot:'roofdecks',lights:'cosy',lines:[
 [0,1,'Sunday show. It is the slow one. Nobody has to dance. You can lie on the floor.'],
 [0,2,'I leave gaps on a Sunday. People ring up and ask if we are broken.'],
 [0,5,'Everything tonight is under seventy beats a minute. That is a resting heart, about.'],
 [0,5,'You can see them turning the lights off, one flat at a time. I play to the ones left.'],
 [1,4,'This one has a cough on it, at two minutes in. I always say, bless you.'],
 [2,5,'I turn myself down as well. This is my Sunday voice. It is mostly breath.'],
 [3,5,'Stay for this next one. It does nothing for three minutes. It does it beautifully.'],
 [4,5,'I think this is the show I would keep, if I could only keep one.']]},
sunsign:{name:'The early Sunday sign-off',doing:'turning things off in the right order',spot:'mic',lights:'cosy',lines:[
 [0,1,'We finish early on a Sunday. People have school. Some of them are teachers.'],
 [0,2,'There is an order to this. Lamp, desk, amp. If you do the amp first, it says a rude word.'],
 [0,5,'Good night, city. Bins are tomorrow. I put that at the end, so it is useful.'],
 [0,5,'I leave the lava lamp on. It would only worry.'],
 [1,4,'That was a soft one. Even the wrong number stayed for a song.'],
 [2,5,'You can hear the fridge again. That is how I know the week is done.'],
 [3,5,'Have you got everything for tomorrow? I never have. I just ask people.'],
 [4,5,'See you in the week. I do not say, if you are about, any more. I just say, see you.']]}
};
/* [hour it ends, block], counted from 5 in the morning; 26 is two the next morning. WEEK starts on Sunday, like getDay() */
const PLAIN=[[11,'sleep'],[13,'breakfast'],[15,'piano'],[17,'tidy'],[19,'feet'],[22,'prep'],[26,'show'],[28,'signoff'],[29,'sleep']];
const MARKET=PLAIN.map(x=>x[1]==='piano'?[15,'market']:x);
const WEEK=[
 [[12,'liein'],[14,'sunbreak'],[17,'mending'],[19,'roofsit'],[21,'line'],[24,'slowshow'],[25,'sunsign'],[29,'sleep']],
 PLAIN,MARKET,PLAIN,MARKET,PLAIN,
 [[12,'liein'],[14,'brunch'],[17,'laundry'],[19,'feet'],[21,'bigprep'],[27,'longshow'],[29,'signoff']]];
function now(date){const n=nightOf(date),id=(WEEK[n.day].find(x=>n.h<x[0])||[0,'sleep'])[1];return{id,...BLOCKS[id]}}

/* ---------- small things that happen. Visitors stay on the stairs, off camera, and she tells you what they say ---------- */
const EVENTS=[
{id:'thrale_umbrella',name:'Mr Thrale on the stairs',thing:'the business with the umbrella',at:0,place:'studio',when:d=>hrs(d,12,20),b:[
 {walk:/^roofdoor$/},['Hang on. Two knocks, then a cough. That is Mr Thrale, from flat 14.','headphones','think'],
 ['He has brought his umbrella. He says there is a drip in his hall. He says he is not accusing anybody.','facepalm','wince'],
 {ask:[['Is something leaking?','I have just looked. Nothing. Dry as toast. He says that is what I said last time.','shrug','wince'],
  ['Offer him some tea','He says no thank you. He says it again. He has sat down on the top step. That is a yes.','laugh','happy'],
  ['Tell him it is a nice umbrella','He has gone a bit pink. He has just opened it to show us. Indoors. On the stairs.','clap','proud']]},
 ['He has gone down to check. He is shouting up. It was his own tap. He sounds quite pleased with it.','groove','happy'],
 ['He left the umbrella. I think that is just him saying hello, with a handle on it.','heart','proud']]},
{id:'quill_radio',name:'Mrs Quill\'s radio',thing:'the repair on Mrs Quill\'s radio',at:1,place:'studio',when:d=>hrs(d,11,19),b:[
 {walk:/^roofdoor$/},['It is Mrs Quill, from nine. She has carried her radio all the way up here in a tea towel. Like a loaf.','heart','proud'],
 {walk:/^desk$/},['She says we have gone crackly. She says she is not cross, she is only telling me. What do we try first?','think','think'],
 {ask:[['Check the batteries','One of them is in backwards. We do not say that out loud. We say, tricky one, this.','peace','happy'],
  ['Give the dial a wiggle','There. Hear that? Crackle, crackle, us. It is dust. Turn it back and forth, and it cleans itself.','clap','proud','You fixed the crackle on Mrs Quill\'s radio'],
  ['Pull the aerial out','It was folded down. She had put a doily on it. So she has been getting us through a doily.','laugh','happy']]},
 ['Listen to that. Clear as a bell. She says it is louder than she remembers. She says it like a complaint.','headphones','happy'],
 ['She has paid us in shortbread. She counted it out. You got one more than me.','shrug','wince']]},
{id:'desmond_bolt',name:'Desmond and the lift',thing:'the lift test with Desmond',at:2,place:'studio',when:d=>hrs(d,12,20)&&D(d).getDay()!==0,b:[
 ['Hear that? Humming, in the lift shaft. That is Desmond. He mends it. He hums until something hums back.','headphones','happy'],
 {walk:/^roofdoor$/},['He is shouting up. He wants us to jump, both together, on the landing. He says it is a test.','jump','happy'],
 {ask:[['Jump','One, two, three. Good. He says something rattled. He sounds thrilled.','jump','happy'],
  ['Ask what it is testing','He says, trust. Then he laughed for quite a long time. It echoes, that shaft.','laugh','happy'],
  ['Hum back at him','You did a low one. He has stopped. He says, do that again. He says that is the bolt.','clap','proud','You hummed at the lift and Desmond said you found the bolt']]},
 ['And it is moving. Slowly. It has gone past where he wanted it. It is off on its own. Nobody asked it to do that.','shrug','think'],
 ['He says that is it fixed. He says give it a week. I do love an honest tradesman.','thumbsup','proud']]},
{id:'powercut',name:'The power cut',thing:'the power cut',at:1,place:'studio',when:d=>hrs(d,18,2),b:[
 {lights:'cosy'},['Oh. Did you hear that? Everything stopped. The fridge, the hum, all of it. That is the mains gone.','jump','wince'],
 ['Do not move yet. Let your eyes catch up. The torch is in the drawer. The torch is always in the other drawer.','think','think'],
 {ask:[['Is the station off?','For now. There is just a hiss where we were. Somebody out there is tapping their radio.','think','neutral'],
  ['I like it','Me too. You can hear the lava lamp cooling down. It ticks. I never knew it ticked.','heart','proud'],
  ['Look out of the window','Whole street is out. You can see much more sky. It has been there the entire time.','point','happy']]},
 ['Somebody is singing on the stairs. I think it is six. They all come out on the landing when this happens.','headphones','happy'],
 {ask:[['Sing back','Nice. A bit low. They have gone up to meet you. That is harmony. In a stairwell. In the dark.','sway','proud'],
  ['Knock on the pipe','Tap, tap. Wait for it. Tap, tap, tap. That is nine. She has got the spoon out.','clap','happy'],
  ['Just listen','Yeah. Just listen. It is not often a whole building is this quiet on purpose.','','neutral']]},
 {lights:'bright'},['And it is back. Oh, that is loud. Was the fridge always that loud?','facepalm','wince'],
 {lights:'cosy'},['Leave the big light off. It was nicer the other way.','stretch','happy']]},
{id:'wrong_number',name:'A wrong number',thing:'the wrong number',at:0,place:'studio',when:()=>true,b:[
 {walk:/^mic$/},['Phone. Hello, Night School FM. No. No, this is not the carpet warehouse.','think','think'],
 ['He says am I sure. I have had a look round. I am fairly sure.','shrug','happy'],
 {ask:[['Ask what carpet he wants','Green. For the stairs. He has been set on it ever since his wife said beige.','laugh','happy'],
  ['Play him a song','He says go on, then. He was expecting to be on hold anyway. We are his hold music. I have never been so proud.','groove','proud'],
  ['Give him the right number','I read him the one off a card on the fridge. That was drains. He was very nice about it.','facepalm','wince']]},
 ['He asked what we do here. I said, records, mostly, and a bit of piano. He said, that is nice, is it not.','heart','proud'],
 ['He wrote down where we are on the dial. So that is one more. You never know who is in a wrong number.','thumbsup','happy']]},
{id:'cat_hunt',name:`Where is ${CAT}?`,thing:`the hunt for ${CAT}`,at:0,place:'studio',when:()=>true,b:[
 [`Have you seen ${CAT}? She was here. Then I blinked. It was a long blink, I will be honest.`,'think','wince'],
 {walk:/^closet$/},['She is not in the wardrobe. There is a jacket in here that is quite warm, though. Suspicious.','nails','think'],
 {ask:[['Rattle something','That was the biscuit tin. That would fetch me from three floors away. She has not even answered.','shrug','think'],
  ['Think like a cat','Right. I am a cat. I am warm. I am busy. I do not care that I am being looked for. Oh, that is quite freeing.','stretch','happy'],
  ['Check the sofa','I found a spoon, a pound and a plectrum. No cat. Good shop, that sofa.','laugh','happy']]},
 {walk:/^cat$/},[`Oh, ${CAT}. She is just there. She has been there the whole time, watching us look.`,'facepalm','wince'],
 ['She is not even sorry. Look at that face. Best show she has seen all week.','heart','happy']]},
{id:'new_leaf',name:'Something on the fern',thing:'the new leaf',at:1,place:'studio',when:()=>true,b:[
 {walk:/^fern$/},['Come and look at this. Quietly. There. That little curled-up bit. That is new.','point','proud'],
 {ask:[['It looks like a question mark','It does. It is asking what we are all doing here. Good question, small leaf.','think','happy'],
  ['It looks like a violin','The end of a violin. It does. It has grown a scroll. Nobody told it about violins.','clap','proud'],
  ['Is it meant to do that?','That is how they come out. All rolled up. Then they undo themselves, a bit at a time. No rushing it.','nails','proud']]},
 ['I have not done anything different. I watered it. I moved it once, and I said sorry.','shrug','neutral'],
 ['I think it was working on that for ages and just did not mention it. I know a few people like that.','heart','proud']]},
{id:'floor',name:'Listen to the building',thing:'the quiet quarter of an hour',at:3,place:'studio',when:d=>hrs(d,17,5),b:[
 ['I had a long one today. I am going to stand still for a minute. If you want to lie on the rug, I will not say anything.','yawn','neutral'],
 {lights:'cosy'},['Listen down. Not to me. To the building. There is a whole night going on under us.','headphones','think'],
 {ask:[['I can hear a washing machine','Eight. That is a spin cycle. It is in three. Nobody ever believes me about that.','sway','happy'],
  ['I can hear someone laughing','Yeah. That is nice, that. We do not need to know what it was about.','heart','proud'],
  ['I had a long one too','Then that is two of us. We do not have to fix it. You can tell me, or we can just listen to the pipes.','heart','neutral']]},
 ['I used to put a record on at this point. To cover it up. I do not know why. It is a perfectly good noise.','think','proud'],
 {ask:[['Stay a bit longer','Good. Nobody is timing it. I said a minute. It might be a slow one.','','proud'],
  ['That will do me','Me too. There is only so much listening you can do before you need a biscuit.','stretch','happy']]},
 ['Right. I feel like somebody has turned the gain down. That did me good.','neck','proud']]},
{id:'sunday_phone',name:'The Sunday call',thing:'the Sunday call',at:3,place:'studio',when:d=>{const n=nightOf(d);return n.day===0&&n.h>=17&&n.h<24},b:[
 {lights:'cosy'},{walk:/^mic$/},['That is the phone. It is Sunday. Hold on. Hold on, I have to do my normal hello.','headphones','think'],
 ['Hello, Night School FM. Yes. Yes, of course. The slow one. I have it here.','think','proud'],
 {ask:[['Was that them?','That was them. Same as ever. No name. Just, the slow piece, please.','shrug','proud'],
  ['Say nothing, and wait','They have not hung up. You can hear a room. They leave the line open while it plays.','headphones','neutral'],
  ['How did they sound?','Pleased, I think. You can hear it when somebody sits down to listen.','heart','proud']]},
 ['I put it on, and I do not talk over the end. I talk over everything. I do not talk over that.','','neutral'],
 {ask:[['Do you want to know who it is?','Some weeks. Then I think, they know where I am. If they want to say, they will say.','think','neutral'],
  ['It is a kind thing you do','It is a few minutes and a record. But I would notice if they stopped ringing. I would notice a lot.','heart','proud']]},
 ['There. The click. They always wait for the last note to go. Hardly anyone does that.','bow','proud']]},
{id:'sleeve_note',name:'Writing on a sleeve',thing:'the writing in the record sleeve',at:4,place:'studio',when:d=>hrs(d,11,2),b:[
 {walk:/^crates$/},['I have had this one for years, and I have only just seen there is writing inside. Look. Biro. Very small.','think','think'],
 ['It says, to Jean, for the kitchen. That is all. No date. So this was a kitchen record.','heart','proud'],
 {ask:[['What did Jean cook?','Something with onions. It is that sort of record. You could cry to it and say it was the onions.','laugh','happy'],
  ['How did it end up here?','Off a stall, probably. Somebody moved, and things got carried about. I try not to make it sad.','shrug','neutral'],
  ['We should write in one','Oh. Yes. We should. Somebody finds it in forty years and has to work us out.','clap','proud','You had the idea to write in a record sleeve for someone to find']]},
 ['I am going to play it on the show. I will say, this is for the kitchen. If you are Jean, you will know.','airkeys','proud'],
 ['I am putting it back just as it was. It is still hers, a bit. I am only minding it.','heart','proud']]},
{id:'storm',name:'Weather on the aerial',thing:'the storm on the aerial',at:2,place:'roof',when:d=>hrs(d,16,3),b:[
 {walk:/^mast$/},['Feel that? That is not a breeze. That has got shoulders. Listen to the aerial. It has gone up to an A.','headphones','wince'],
 ['We do not climb it. That is the rule up here in weather. We stay low, and we see to the rope.','point','neutral'],
 {ask:[['Tie it off','Round twice, and under. Pull. That is a good knot. That is much better than mine. Mine was a bow.','clap','proud','You tied a good knot on the aerial in the wind'],
  ['Hold the torch','Lovely. Down a bit. That is my face. Down a bit more. There. Now I can see what I did wrong last time.','laugh','happy'],
  ['Should we go in?','In one minute, yes. Good question to ask early. We do this knot, and then we are gone.','thumbsup','neutral']]},
 ['It is swaying, but it is meant to. If it could not bend, it would have gone years ago.','sway','proud'],
 {ask:[['Is the signal still up?','Red light is on. So somebody out there has us on in the warm, and has no idea. Good.','heart','happy'],
  ['My ears are cold','Mine are not. I have been telling people about these headphones for years.','headphones','happy']]},
 ['Right. That will hold. Inside, before Keith asks to come in with us.','point','happy']]},
{id:'ringed_pigeon',name:'A pigeon with a ring on',thing:'the visiting pigeon',at:1,place:'roof',when:d=>hrs(d,8,20),b:[
 {walk:/^loft$/},['Hold on. That is not one of ours. Look at his leg. He has got a little ring on, with a number.','point','think'],
 ['He is a racer. He is meant to be somewhere. He has stopped for a sit-down.','laugh','happy'],
 {ask:[['Give him some water','Good. That is the right thing. A drink, a rest, and leave him be. They mostly set off again on their own.','thumbsup','proud'],
  ['What is his name?','It just says a number. The other Keiths have had a look at him. So he is Keith. It was a short meeting.','shrug','happy'],
  ['Is he lost?','I do not think so. I think he knows exactly where home is. He is just not there yet.','heart','proud']]},
 ['If he is still here tomorrow, I will ring somebody about the number. There will be a person stood in a garden, looking up.','think','neutral'],
 ['He has shut one eye. He is resting half of himself. I did not know you could do halves.','yawn','happy']]},
{id:'runaway_sheet',name:'The runaway sheet',thing:'the rescue of the sheet',at:0,place:'roof',when:d=>hrs(d,10,19),b:[
 {walk:/^washing$/},['There were two sheets on this line. There is one sheet. Do not panic. I am panicking.','facepalm','wince'],
 {ask:[['Where did it go?','Not over the edge. I have checked. It is on the water tank. It has wrapped itself round. The tank looks like a bride.','laugh','happy'],
  ['Which way is the wind?','That way. So it went that way. That is proper detective work. It is on the tank. It is wearing the tank.','point','happy'],
  ['Whose sheet is it?','Mr Thrale\'s. I said I would do his with mine. I said, what could go wrong. Out loud. And it is on the tank.','facepalm','wince']]},
 ['One corner each. Gently. And, down. Bit of gravel on it. Bit of Keith. It will have to go round again.','shrug','happy'],
 {ask:[['More pegs this time','Four a side. Look at that. That is not a sheet any more, that is a building.','thumbsup','proud'],
  ['Fold it and say nothing','I like how you think. No. He will know. He always knows. I will take him a cake with it.','think','wince']]},
 ['That is the most exercise I have had since the lift broke. Good catch, team.','highfive','happy']]},
{id:'missed_star',name:'The one we missed',thing:'the wait for a shooting star',at:0,place:'roof',when:d=>hrs(d,21,4),b:[
 {walk:/^deckchair$/},['There. Did you. No. It has gone. That was a shooting star. Or I moved my eye.','point','happy'],
 ['We wait for the next one now. That is how it works. You look at one bit of sky and you do not check your pockets.','think','proud'],
 {ask:[['How long do we wait?','Until one of us gets cold. Then ten more minutes. That is the traditional amount.','shrug','happy'],
  ['Was that one?','That was a plane. Very steady. You can tell, it is the one going to work.','laugh','happy'],
  ['Say nothing and look up','','','']]},
 ['Nothing. Still nothing. This is quite good nothing, though. I have paid for worse.','stretch','happy'],
 ['We will say we saw it. Between us, that makes about half of one each.','peace','proud']]},
{id:'quill_basket',name:'The basket from nine',thing:'the biscuit basket',at:2,place:'roof',when:d=>hrs(d,13,21),b:[
 {walk:/^edge$/},['There is a rope moving. Stand back a bit from the wall. That is Mrs Quill. She has got a basket. She does this when the lift is off.','point','happy'],
 ['And, up. Gently. It is heavier than last time. There is a note on the top. It says, not for the pigeons.','laugh','happy'],
 {ask:[['What is in it?','Ginger biscuits, still warm. And a list of our records from the last show, with marks out of ten. We got a seven.','clap','proud'],
  ['Send something back','Good. What have we got? A satsuma and a cassette. She will like one of those. We do not get to know which.','thumbsup','happy','You sent Mrs Quill something back in the basket'],
  ['Keith is looking at it','He can read, that is the trouble. Keep it shut. Look casual. He is looking casual as well.','crossarms','wince']]},
 ['All that way on a rope, and not one biscuit broken. I have had deliveries by van that were worse.','bow','proud'],
 ['Tug twice, so she knows. There. She tugged back. That is the whole conversation. I liked it.','heart','proud']]},
{id:'the_note',name:'The note from the aerial',thing:'the look at the old note',at:4,place:'roof',when:d=>hrs(d,17,4),b:[
 {walk:/^mast$/},['I want to show you something. I keep it in a sandwich bag, in my pocket. It was on the aerial when I found it.','think','proud'],
 ['Please keep it warm. That is all of it. I know what it says. I still take it out and read it.','heart','proud'],
 {ask:[['What do you think they meant?','The transmitter, I thought. They like to be warm. Then I thought, maybe not the transmitter.','think','proud'],
  ['Were they coming back?','I used to think so. I kept a spare mug out for the first year. It got used. People turned up. Just other people.','shrug','neutral'],
  ['You have kept it warm','I have had help. Buckets, biscuits, somebody on the stairs. You, lately. I would not put just my name on it.','heart','proud']]},
 ['One day I will leave it for somebody else. Same note. I would not change a word. I might add, mind the cable.','laugh','happy'],
 ['Back in the bag, then. It has done a lot of winters, that bit of paper.','tuck','proud']]},
{id:'first_bus',name:'The gap before the first bus',thing:'the wait for the first bus',at:2,place:'roof',when:d=>hrs(d,2,5),b:[
 {walk:/^edge$/},['This is the thin bit of the night. The last bus has gone and the first one has not come. Nobody owns this bit.','','neutral'],
 {ask:[['It is so quiet','It is. If you wait, you get one bird. He is always early. Nobody has ever told him.','headphones','happy'],
  ['Who is awake now?','Bakers. Somebody with a baby. The top floor over there, with the lamp. And us, for no good reason.','think','proud'],
  ['You should be in bed','I should. So should you. We are both setting a terrible example to a pigeon.','laugh','happy']]},
 ['There. Hear it? Way off. Diesel, in second gear. That is tomorrow, coming up the hill.','point','proud'],
 ['Right. That is my signal. I like to hear it in, and then I can sleep. Go gently on the stairs.','yawn','happy']]}
];

/* ---------- which one, and when ---------- */
function state(S){
  if(!obj(S))S={};if(!obj(S.set))S.set={};
  let s=S.set.days;if(!obj(s))s=S.set.days={};
  if(!obj(s.seen))s.seen={};if(!Array.isArray(s.tried))s.tried=[];
  if(typeof s.last!=='string')s.last='';if(!Number.isFinite(s.t))s.t=0;
  return s}
const begin=(s,t)=>{s.open=true;s.tried=[];s.used=false;s.t=t};
function visit(S,date){const s=state(S);s.hand=true;begin(s,D(date).getTime())}
const fits=(e,d,S)=>{try{return !!e.when(d,S)}catch(x){return false}};
/* could it still come up in the week ahead? If not, it must not hold up the others */
const soon=(e,d,S)=>{for(let i=0;i<168;i++)if(fits(e,new Date(d.getTime()+i*36e5),S))return true;return false};
const GAP=15*6e4,FIRST=.3,LATER=.13;
/* One roll for each place reached in a visit: 3 in 10 at the first, about 1 in 8 at the next. That is 30 percent of visits that stay in one place and
   up to 39 percent of visits to both, so roughly one in three. Never more than one event in a visit.
   An event stays out until everything else open to her at that place and rank has been seen.
   If visit() is never called, a gap of 15 minutes between calls counts as a new visit */
function pick(S,date,place,rng=Math.random){
  if(!obj(S))S={};
  const s=state(S),d=D(date),t=d.getTime(),roll=()=>{let v=NaN;try{v=+rng()}catch(e){}return v>=0&&v<1?v:.999};
  if(!s.open||!s.hand&&Math.abs(t-s.t)>GAP)begin(s,t);s.t=t;
  if(place!=='studio'&&place!=='roof'||s.used===true||s.tried.includes(place))return null;
  const chance=s.tried.length?LATER:FIRST;s.tried.push(place);
  if(roll()>=chance)return null;
  const r=rank(S),all=EVENTS.filter(e=>e.place===place&&e.at<=r),can=all.filter(e=>fits(e,d,S));
  let l=can.filter(e=>!s.seen[e.id]);
  if(!l.length&&can.length&&!all.some(e=>!s.seen[e.id]&&soon(e,d,S))){
    /* all seen: start again, but not with the one that has only just happened */
    for(const e of all)delete s.seen[e.id];
    l=can.filter(e=>e.id!==s.last);if(!l.length&&all.length===1)l=can}
  if(!l.length)return null;
  const e=l[Math.floor(roll()*l.length)];s.seen[e.id]=1;s.last=e.id;s.used=true;return e}

/* ---------- the finale: the whole Gymnopedie, live, for the Sunday caller ----------
   Which stage means "the whole piece": u8-whole, the last entry in STAGES. It is the only one built on WHOLE from core.js, all 78 bars with the
   repeat and the second ending. u6-whole ("Once through") stops at bar 39, so it does not count.
   What counts as completed: results.js recordRun writes S.stars[id] = {n: lanterns, acc, last} after ANY run, good or bad, so the entry existing proves nothing.
   grade() gives n >= 1 only when 80 percent of all the steps were right, and steps never reached count as missed. So n >= 1 is a completed piece.
   Drills never write there, and game.js puts the old value back after an easier style, so neither can open this early. */
const STAGE='u8-whole',num=v=>Number.isFinite(+v)?+v:0;
const onair={
stage:STAGE,
ready(S){try{return rank(S)>=5&&obj(S.stars)&&obj(S.stars[STAGE])&&num(S.stars[STAGE].n)>=1}catch(e){return false}},
/* optional: the evening it belongs to. The scenes never claim it is Sunday, so they also work without this */
when:d=>{const n=nightOf(d);return n.day===0&&n.h>=17},
intro:{id:'onair_intro',name:'Live for the Sunday caller',thing:'the live one',at:5,place:'studio',b:[
 {lights:'cosy'},{walk:/^mic$/},['The phone is lit. It is our Sunday caller. The one who asks for the slow piece.','headphones','think'],
 ['I had the record in my hand. And then I looked at you. And I put it back in the sleeve.','heart','proud'],
 {ask:[['You want me to play it','I do. The whole thing, both endings. You have played it through. I am not asking for anything you have not done.','point','proud'],
  ['What did you tell them?','I said, would you mind if it was live this time? There was a bit of a gap. Then they said, I would like that.','think','proud'],
  ['I might get it wrong','You might get some of it wrong. So does everybody, live. They asked for the piece. They did not ask for a perfect one.','heart','proud']]},
 {walk:/^keyboard$/},['This is you. I have moved the microphone. Sit how you normally sit. If the stool is going to squeak, get that over with now.','point','happy'],
 {ask:[['Do I say anything?','You can say hello. Or let the low G say it. That is how it always starts anyway.','shrug','happy'],
  ['Will you stay in the room?','I am going to be right here with one hand on the fader. I will not talk. I know. Watch me.','crossarms','proud'],
  ['Give me a second','Have two. It is radio. They will think it is the piece.','','happy']]},
 ['If something slips, leave it behind and keep going. The next bar does not know about it.','','neutral'],
 ['This is Night School FM. Somebody rang for the slow one. This time it is live, and it is my friend playing. Breathe out. Off you go.','bow','proud']]},
outro:{id:'onair_outro',name:'After the live one',thing:'the live one',at:5,place:'studio',b:[
 {walk:/^mic$/},['Fader is down. We are off air. You can breathe in again. You can scratch your nose.','stretch','happy'],
 {ask:[['Did they say who they were?','No. And I did not ask. It did not seem like the time for it.','shrug','proud'],
  ['My hands are shaking','Shake them out. That is only the show leaving. Mine still go, every time. Look.','heart','proud'],
  ['Were you nervous?','For you? Terribly. I have twisted this cable into a bow.','laugh','happy']]},
 ['Every time they have rung, I have played them a record. This time there was somebody in the room.','think','proud'],
 ['I write one line down about each show. This one just says, my friend played it. I do not think it needs any more.','heart','proud'],
 ['Right. Toast. I am doing the butter. You are not lifting a thing.','clap','happy']]},
/* after the stage: play done(S, accuracy) as a scene, then outro. {id, name, pct, b, lines}; b and lines are the same beats. pct is null if no usable number came in */
done(S,accuracy){
  const ok=typeof accuracy==='number'&&Number.isFinite(accuracy),a=ok?Math.max(0,Math.min(1,accuracy)):0,pct=ok?Math.floor(a*100+1e-6):null;
  const id=pct>=90?'clear':pct>=75?'carried':'open',b=OUT[id].b(pct);
  try{const s=state(S),p=obj(s.air)?s.air:{};s.air={n:Math.max(0,num(p.n))+1,best:Math.max(num(p.best),a),last:id}}catch(e){}
  return{id,name:OUT[id].name,pct,b,lines:b}}
};
/* 90 percent and up; 75 percent, which is also what station.js calls a broadcast; and anything under that */
const OUT={
clear:{name:'It went out clear',b:p=>[
 ['Do not move. Let it go. Wait for it. There. That is the end of it.','','neutral'],
 [p>=100?'A hundred percent. Every note I was listening for, I heard. I was listening quite hard.':`${p} percent of it landed clean. The odd note went astray. You kept going, and so did the piece.`,'clap','proud'],
 ['They were still there at the end. I heard them breathe out. Then they said, thank you, that was the one.','heart','proud'],
 ['They did not ask me to put the record on after. I want you to know that. They always have the record.','bow','proud']]},
carried:{name:'It carried',b:p=>[
 ['There. Leave your hands a second. That is it. That went out.','','neutral'],
 [`${p} percent landed clean. So some of it slipped, and you will know where better than I do. The piece was still the piece.`,'thumbsup','proud'],
 ['The line stayed open the whole time. They said, it was nice to hear somebody\'s hands. A record does not have hands.','heart','proud'],
 ['I am not going to say it was spotless. I am going to say somebody asked for it, and you played it for them.','bow','proud']]},
open:{name:'The line stayed open',b:p=>[
 ['All right. Hands down. Come and stand here a minute.','','neutral'],
 [p===null?'I did not get a proper reading on that one, so I will not make up a number. I can only tell you what the phone did.':p<1?'I did not hear any of it land clean. That might be the microphone. It might be the night. I will not pretend either way.':`That was a bumpy one. ${p} percent landed clean, and the rest slipped or never got to me. I am not going to tell you different.`,'think','neutral'],
 ['Here is the other thing that happened. The light on the phone never went out. They did not hang up.','point','proud'],
 ['I asked if they wanted the record. They said yes, please. And then they said, will your friend be on again? I said I would ask you.','heart','proud'],
 ['So I am asking. There is always another Sunday. It is the best thing about them.','shrug','happy']]}
};
return{now,EVENTS,pick,visit,onair,BLOCKS}})();
