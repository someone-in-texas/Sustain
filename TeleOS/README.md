# Sustain on TeleOS

Sustain plays offline on a Mac with TeleOS. You can also [play in your browser on ChatGPT Sites](https://sustain.q32.chatgpt.site) without installing anything. The console and your browser each keep their own walk.

## Install

1. In TeleOS, choose **Add Game → From GitHub** in windowed mode.
2. Enter `https://github.com/someone-in-texas/Sustain`. Check the repository and the cartridge ID `games.sustain` before confirming.
3. Choose **Sustain** on Home. Press **A** to start the tape.

For a local copy, use **Add Game → Choose Local** and select the folder that contains [cartridge.xml](../cartridge.xml). Keep that folder together. The playable files are included. TeleOS needs no build step or development server.

If the game is already in **MyCartridges**, use **All Games → Refresh Library**. Install one copy per library so the save always belongs to the same cartridge.

## At the piano

Tap **A** five times on the wood. Leave a little space between the taps if you like. The recorder keeps the pauses. You can listen back or try again with **X → My tape**.

Play at least eight notes before taking the train. Press **Y** to stop recording at that point or play on. The tape holds 24 notes. **B** gets you up from the piano before you walk.

| On the controller | In the game |
| --- | --- |
| Left stick or D-pad | Walk after standing up, turn, or choose an item in a menu |
| A | Use the object nearby, play a note, or confirm |
| B | Stand up, step away, or close a menu |
| X | Open the cassette |
| Y | Stop recording after eight notes, or start and stop walking hands-free while standing |
| D-pad ← → | Move between moments when the time slider appears |
| Shoulder or trigger | Hold the sustain pedal |
| D-pad ← → | Choose a piano key while seated. Up and down or the right stick work too. |
| Press the right stick | Return to the tune |
| Press the left stick | Get a hint |
| Menu or + | Pause, change settings, or manage controllers |
| Home | Suspend and return to TeleOS |

Use the letters printed on a Switch-style controller. The [keyboard and pointer controls](../README.md) still work. To hear a sample of the five knocks, select the cover on Home and choose **Details → Developer Log**. On a keyboard, press **L**.

On supported controllers you can feel the knocks, the pedal and the train. **Pause → Settings → Controller rumble** changes this independently of the sound. Rumble starts off with reduced motion and stays optional. The game works without a vibration motor.

Progress saves automatically. Return from Home and choose **Resume**, or choose **Continue** after closing and reopening the game. Use the D-pad and A to choose **New playthrough** on the title screen. You’ll be asked before your save is replaced.

## Rebuild the cartridge

The checked-in [play](play) folder runs directly in TeleOS. For development, start in the repository root with Node 22.12 or later.

```sh
npm ci
npx tsc -p TeleOS --noEmit
node --import tsx --test TeleOS/controller.test.ts
node TeleOS/build.mjs
```

The [cartridge build](build.mjs) reads the same game sources as the browser edition. It connects the [controller](controller.ts) and [rumble](rumble.ts) modules in memory, copies the developer log and replaces the generated `TeleOS/play/` folder. Make changes to the sources above that folder. The usual web build has no dependency on this directory.

Tested with TeleOS 1.5.0, Node 25.8.1 and npm 11.19.1. The Home screenshot shows Sustain beside the bundled Comet Run. See the [TeleOS media notice](NOTICE) for the console artwork and [Sustain credits](../public/credits.txt) for the game.
