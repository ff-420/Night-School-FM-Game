# Night School FM

- **Night School FM.html**: the whole game in one file. Open it in Chrome. Use this one for USB and the realistic voice.
- **marlowe-voice.sh**: the free realistic voice. In Terminal run `bash ~/Downloads/marlowe-voice.sh` (put your own path if it is elsewhere), leave the window open, then in the game choose More, Settings, Voice type, Realistic. Everything it installs goes in `~/NightSchoolVoice`, except the `uv` installer tool in `~/.local/bin`.
- **source/**: every file. Open `source/index.html` in Chrome to run it from source.
- **tools/bundle.py**: rebuilds the single file: `python3 tools/bundle.py source "Night School FM.html"`

## Where things live
core.js mic and note checking; lessons.js the stages and her teaching lines; songs.js the songs; art.js 2D drawing and clothes; world3d.js the 3D studio and Marlowe; places3d.js her room and the rooftop; room.js the page for her place; company.js things to do with her; closet.js outfits for the shop and her room; hang.js Hang out; babble.js voices; modes.js, games.js, playstyles.js, station.js the game modes; highway.js the note highway; staff.js notation; sound.js audio; cloud.js saves, AI chat, mic and USB; menus.js, results.js, game.js the shell.
