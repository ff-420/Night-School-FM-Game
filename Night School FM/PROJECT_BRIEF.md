# Night School FM: project brief

Read this before touching the code. It describes a working game, not a plan.

## What it is
A browser game that teaches a complete beginner to play Satie's Gymnopédie No. 1 on a real 61-key keyboard (Casio CTK-2400, C2 to C7). It hears the piano through the mic or USB MIDI, shows the notes live, and scrolls them down a rhythm-game highway while a character, Professor Dot Marlowe, teaches and reacts. It is a personal, single-player project, played on a Mac with keyboard and mouse. It is not touch-first.

## Design direction
- Early-2010s handheld console look: low-resolution 3D, cel shading, dark ink outlines, dusk purples with teal, orange and pink. One screen.
- Art style only: no fake handheld shell, no second screen, no copied characters or menus.
- Play mode should feel like Guitar Hero. Her place should feel like a small life sim.
- A little parallax is fine; a lot is not.
- Real gameplay depth matters more than extra menus.

## The character
Dot Marlowe is an original character: a British woman in her thirties who runs a pirate garage station from a tower block roof and teaches piano between sets.
- Look: big copper curls, freckles, green eyes, cream and green headphones, gold hoops, teal track jacket, teal nails. Clothes are mix-and-match.
- Personality: mellow, sleepy-eyed, dry, nerdy about sound, a stoner in attitude only. She never encourages drug use.
- Teaching: precise. Says why something works, then gives a concrete example. British spelling, short sentences, no generic praise.
- Role: teacher and friend. The game as built has no romantic or sexual content, and she is not modelled on a real person or an existing character.

## Tech
- Plain JavaScript, HTML and CSS. No framework, no build step, no libraries. 2D canvas plus hand-written WebGL1.
- Files are ordinary scripts sharing globals, so **load order in `index.html` matters**.
- It runs in two forms from the same source: a private multi-file claude.ai artifact, and a single local HTML file.
- Chrome is needed for USB MIDI. The realistic voice works only from the local file.
- Rebuild the single file: `python3 tools/bundle.py source "Night School FM.html"`

### Files, in load order
| File | Job |
|---|---|
| core.js | The score (`BARS`), pitch detection (`Ear`), note checking (`Judge`, `Follower`) |
| lessons.js | `STAGES`, coach lines, and `PERSONA`, the AI chat prompt |
| art.js | 2D scene art, palette (`PAL`), icons, 2D fallback for Marlowe |
| world3d.js | WebGL engine, cel shader, the studio, Marlowe's body, hands, clothes and poses |
| places3d.js | Her room and the rooftop, walking, camera, gestures (`LIFE`) |
| sound.js | All audio, synthesised with Web Audio |
| staff.js, highway.js | Notation, and the note highway with on-screen keys |
| closet.js | `CLOSET`: every outfit, saved mix, price and picture. The shop, her room and Hang out all use it |
| menus.js, modes.js | Menus; chord lab, note blitz, ear test, free play, jukebox, wardrobe and shop, settings |
| songs.js | The record shelf |
| results.js | Grading and what to practise next |
| cloud.js | Saves, voice hookup, AI chat, mic and MIDI input |
| games.js, station.js, playstyles.js | Minigames, the radio station that grows with practice, ways to play a stage |
| babble.js | Marlowe's voices, wrapping `voice` from cloud.js |
| hang.js | The older hang-out screen; defines `SCENE_EXTRA` |
| company.js, room.js | Things to do with her, and the page for her place |
| game.js | The shell: navigation, lesson engine, main draw loop |
| skin.css | All styling |

### Contracts to keep
- `drawScene(ctx, W, H, state)` draws everything. world3d.js replaces the art.js version; places3d.js handles `view:'explore'`. If WebGL is missing or throws, it falls back to 2D, so a silent switch to 2D means a 3D error.
- `SCENE_EXTRA` is merged into every `drawScene` call (`act`, `actT`, `mood`, `beat`).
- `LIFE` drives her place: `go`, `walkTo`, `spots`, `gesture(name, how)`, `lookAt`, `give`, `cam`, `lights`, `theme`.
- Gestures live in `GEST` in places3d.js. A move can set hand shape (`hL`, `hR`), hand direction (`dL`, `dR`) and palm facing (`nL`, `nR`). Shapes are in `HP` in world3d.js: relax, open, flat, fist, hold, cup, hip, point, peace, thumb, keysA, keysB.
- `window.TBG` is the handle for testing: `TBG.S` is the save, plus `go(view)`, `home()`, `openStage(id)`, `start(kind)`, `noteOn`, `noteOff`.
- Saves use browser storage key `tbg1`, and the artifact database when online. New save fields must tolerate old saves.
- world3d.js and places3d.js must be updated together.

## What is in the game
- **Lessons:** 27 stages in 8 units, from finding C to the whole piece. Bars 1 to 39 are the first time through, 40 to 47 the second ending. B1 and A1 are raised an octave because a 61-key board stops at C2.
- **Songs:** Ode to Joy, Au clair de la lune, Lightly Row, Gymnopédie No. 3, Gnossienne No. 1, Bach's Prelude in C and Für Elise, plus four groove studies about modern songs with related chords.
- **Modes:** chord lab, note blitz, ear test, free play, jukebox, minigames, report card, wardrobe and shop.
- **Her place:** a room and a rooftop. She walks around, uses things, takes gifts, tells stories, remembers some answers, changes outfits at her wardrobe, and plays rock paper scissors, catch and a staring contest.
- **Voices:** a babble synth, Mac voices, Claude voices (artifact only), Kokoro, and a free local Qwen3-TTS voice installed by `marlowe-voice.sh`, which serves `http://127.0.0.1:8777`.

## Copyright rule
Playable notes come only from public-domain scores or are written for the game. The groove studies teach the idea behind a modern song without copying its melody or lyrics.

## Tested, and not
- **Tested in an automated browser:** lessons with simulated MIDI and simulated mic audio, room and rooftop, the hang-out activities, falling back when the voice helper stops.
- **Not tested:** the real Casio by mic or USB, 3D smoothness on the Mac, the Qwen voice or its installer on a Mac, live AI chat.
- **Known gaps:** she can pass behind poles; the guitar is mimed; her hands at the piano keys have not been checked up close.

## Next ideas
1. She brings up things the player told her, and running jokes build over time.
2. More places: record shop, café, night bus, park.
3. More clothing options: jacket open over a tee, rolled sleeves, hood up, pins.

## How to work on it
- Change the smallest thing that works. Do not add a framework or rewrite it.
- Keep it one screen, mouse and keyboard, and free to run.
- After any change, check the browser console, one lesson, and her place in 3D.
- Say plainly what was and was not tested.
