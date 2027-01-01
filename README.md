[![Sustain. A girl at an upright piano on a mountain railway platform at sunset. A stuffed rabbit leans against her backpack.](media/Sustain-Poster.png)](#teaser)

[Watch the teaser · 15 seconds](#teaser) &nbsp; · &nbsp; [Walkthrough](#walkthrough) &nbsp; · &nbsp; [Download the game](https://github.com/someone-in-texas/Sustain/releases/download/v1.4.0/Sustain-site.zip)

# Sustain

**[Play Sustain in your browser](https://sustain.q32.chatgpt.site)**

The game is public on ChatGPT Sites. No sign-in or download required.

Bellweather, Colorado. Summer of 1997. Your train is running late.

There’s a cassette recorder on the station piano. Choose **Start the tape** and knock five times on the wood. Leave a long gap somewhere in the middle if you like.

The short walk takes about ten minutes. For the long way round, head past the motel. The road keeps going.

## Teaser

https://github.com/user-attachments/assets/97d5b689-2269-4dac-a5d7-e43e04bf19ac

## Play on your computer

Download [Sustain-site.zip](https://github.com/someone-in-texas/Sustain/releases/download/v1.4.0/Sustain-site.zip), unzip it and open a terminal in the folder with `index.html`. If you have Python 3, run

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open [the station](http://127.0.0.1:4173/). To stop the server, press Control-C.

Returning to the station? Choose **Continue** to pick up where you left off. **Play as guest** starts a separate walk without saving progress or changes to settings. To replace your current walk with a controller, choose **New playthrough**, wait three seconds and confirm twice. Your first finished visit stays in that browser at that address. The recorder remembers your timing and the keys you play. It never uses a microphone.

## At the piano

| | Keys | Standard controller |
| --- | --- | --- |
| Walk | ← → or A D | Left stick or D-pad |
| Use what’s nearby | E or Enter | A |
| Play a key | 1–8 or E | D-pad ← → to choose, A to play |
| Stop recording after eight notes | S | Y |
| Listen or try again | T | X, then My tape |
| Let it ring | Hold Space | Shoulder or trigger |
| Get up, step away or leave a room | Q | Hold B for 2 seconds |
| Places and choices | C | X |
| Walk hands-free | W | Y while standing |
| Move along the time slider when it appears | [ and ] | D-pad ← → |
| Hint | H | Press left stick |
| Pause and settings | Esc | Menu |

You can also click or tap. Play eight notes before taking the train. **Stop recording** then appears beside **My tape**. The tape stops on its own at 24 notes. You can keep playing, listen back or try either part again.

Try holding the pedal at the lake.

Pause to change the walking speed, switch to tap-to-hold, reduce motion or turn on sound captions. Captions come on automatically when the sound is muted. Press F for help with the rhythm or the telescope. The cassette can take you back to the story from anywhere.

## Walkthrough

Two minutes with Sustain, narrated and captioned. The film leaves the ending for you.

[Read the transcript with picture and sound descriptions for both films](media/Sustain-Transcript.md)

https://github.com/user-attachments/assets/eaa9b1fb-38c9-4842-8925-8f44b86d1a06

[Download in 1080p with captions](https://github.com/someone-in-texas/Sustain/releases/download/v1.4.0/Sustain-Walkthrough-Captioned.mp4) &nbsp; · &nbsp; [Narrated version](https://github.com/someone-in-texas/Sustain/releases/download/v1.4.0/Sustain-Walkthrough.mp4) &nbsp; · &nbsp; [Subtitle file](https://github.com/someone-in-texas/Sustain/releases/download/v1.4.0/Sustain-Walkthrough.srt) &nbsp; · &nbsp; [Teaser in 1080p](https://github.com/someone-in-texas/Sustain/releases/download/v1.4.0/Sustain-Teaser.mp4)

## Build from source

Use Node.js 22.12 or later and npm. Run these commands from the repository root.

```sh
npm ci
npm test
npm run dev
```

Open the address Vite prints. Run `npm run build` for a static copy in `dist/`, or `npm run preview` to serve an existing build.

The game draws its pixel art on a 640 × 360 canvas. The score responds to your playing through Web Audio. All sounds ship with the game.

| Folder | What’s inside |
| --- | --- |
| [src/art](src/art) | The town, the people and the paths out of town |
| [src/audio](src/audio) | The score, instruments and playback |
| [src/game](src/game) | The walk, the tape and the choices you make |
| [src/ui](src/ui) | Controls, captions and descriptions |
| [src/view](src/view) | Camera and lighting |
| [tests](tests) | Game and accessibility checks |

## Credits

Made with GPT-6.3 Astra. The walkthrough voice, a bowed harmonic in the score and several sound effects were made with ElevenLabs. The instrument recordings include material from Versilian Studios.

See [credits and third-party notices](public/credits.txt). The recordings are included for use in the game and films. This release grants no general license to reuse the original work.

## TeleOS compatibility

TeleOS is optional. [Play Sustain directly in your browser on ChatGPT Sites](https://sustain.q32.chatgpt.site) without signing in, or [set up the offline cartridge](TeleOS/README.md).

<img src="TeleOS/home.png" width="420" alt="Sustain selected on the TeleOS Home menu, with the girl at the station piano on its cover.">
