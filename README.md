# Night School FM

## Play it
- **Night School FM fixed.html**: the whole game in one file, up to date. Open it in Chrome. Use Chrome for the USB piano and the realistic voice.
- **Night School FM test.html**: the build we try changes in. Right now it is the same as the one above.
- **Night School FM.html** and **source/**: your own older version. Left as it was.
- **marlowe-voice.sh**: the free realistic voice. In Terminal run `bash marlowe-voice.sh` from this folder, leave the window open, then in the game choose More, Settings, Voice type, Realistic. Everything it installs goes in `~/NightSchoolVoice`, except the `uv` installer tool in `~/.local/bin`.

Your progress is saved in Chrome, not in this folder.

## Change it
- **source_fixed/**: every file of the current game. Open `source_fixed/index.html` in Chrome to run it straight from source.
- **tools/bundle.py**: turns the source back into one file. In Terminal, from this folder:
  `python3 tools/bundle.py source_fixed "Night School FM fixed.html"`
- **source_fixed/clothes.js**: made for you. Add your own outfits and colours here.
- **backup_working/before this update/**: the last version, in case you want to go back.
- Press the backtick key (`) in the game for the debug menu.

## Where things live
| What | File |
|---|---|
| Marlowe: body, face, expressions, outfits | world3d.js |
| Her flat and rooftop, the camera | places3d.js |
| The pool | pool3d.js |
| Her place: buttons, camera menu, how often she talks | room.js |
| Things to do with her | company.js |
| Her things, plants, light switches, backstory | her.js |
| Couch, ashtray, table, desk | den.js |
| Friendship levels and XP | bond.js |
| Her lines, and other ways to say them | lines.js |
| What she is up to by day and time, and events | days.js |
| Outfit list, swimwear, comfy clothes | closet.js |
| Room sounds | ambience.js |
| The 3D opening menu | menu3d.js |
| Other menus and results | menus.js, results.js |
| Lessons, songs, note highway, notation | lessons.js, songs.js, highway.js, staff.js |
| Game modes | modes.js, games.js, playstyles.js, station.js |
| Hang out | hang.js |
| Listening to the piano, audio, voices | core.js, sound.js, babble.js |
| Saves, AI chat, mic and USB | cloud.js |
| 2D drawing | art.js |
| The page that ties it together, and its look | game.js, index.html, skin.css |
| Debug menu | debug.js |
