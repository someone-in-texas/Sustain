# Sustain on TeleOS

Sustain plays offline with TeleOS for Mac or TeleOS Universal. You can also [play in your browser on ChatGPT Sites](https://sustain.q32.chatgpt.site) without installing anything. The console and your browser each keep their own walk.

## Install

1. In TeleOS, choose **Add Game → From GitHub** in windowed mode.
2. Enter `https://github.com/someone-in-texas/Sustain`. Check the repository and the cartridge ID `games.sustain` before confirming.
3. Choose **Sustain** on Home. Press **A** to start the tape.

For a local copy, use **Add Game → Choose Local** and select the folder that contains [cartridge.xml](../cartridge.xml). Keep that folder together. The playable files are included. TeleOS needs no build step or development server.

If the game is already in **MyCartridges**, use **All Games → Refresh Library**. Install one copy per library so the save always belongs to the same cartridge.

## At the piano

Tap **A** five times on the wood. Leave a little space between the taps if you like. The recorder keeps the pauses. You can listen back or try again with **X → My tape**.

Play at least eight notes before taking the train. Press **Y** to stop recording at that point or play on. The tape holds 24 notes. Hold **B** until the gold line fills to stand up. Let go early to stay at the piano.

| On the controller | In the game |
| --- | --- |
| Left stick or D-pad | Walk after standing up, turn, or choose an item in a menu |
| A | Use the object nearby, play a note, or confirm |
| Hold B for 2 seconds | Stand up, step away or leave a room |
| Tap B | Close a menu. Give a new bench or departure choice one second to open. |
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

Progress saves automatically. Return from Home and choose **Resume**, or choose **Continue** after closing and reopening the game. **Play as guest** starts a separate walk without saving progress or changing your preferences. Choose **Back to title** in Pause or at the credits to end the guest session.

To start over with a controller, choose **New playthrough** or **Start over**. Wait three seconds. Choose **Start a new walk** and press **A**, then choose **Replace this walk** and press **A** again. Both prompts start on **Keep this walk**. The first finished tape stays with you.

### Move your tape

With TeleOS Universal Saves 1, **Settings → Save Data** shows one **Cassette**. It contains the current walk and the first finished recording, including your timing. Export that file to take both to another computer. Controller rumble, volume and other device preferences stay on this computer. Use a mouse or keyboard in a window for file transfers or deletion. Check the destination before replacing anything.

On first launch TeleOS can offer to copy your existing walk. In TeleOS 3.0.2, review the walk and first finished recording together. Later changes to the originals can go into pinned Save History. The originals stay in place. If you decline on that first visit or use an older console without the save service, progress continues in local game storage.

On a controller or in full screen, starting over updates the current walk inside the same cassette. It leaves no separate copy in Save History. Export the cassette first if you want to keep an unfinished walk. In a window, restarting with a mouse or keyboard uses TeleOS confirmation and puts the previous managed cassette in Save History.

## Rebuild the cartridge

The checked-in [play](play) folder runs directly in TeleOS. For development, start in the repository root with Node 22.12 or later.

```sh
npm ci
npx tsc -p TeleOS --noEmit
node --import tsx --test TeleOS/*.test.ts
node TeleOS/build.mjs
```

Keep `<updatePolicy>version</updatePolicy>` in the cartridge. A README or development commit leaves the cartridge version, date and playable entry alone. Raise the cartridge version for each playable update. A save schema changes only when the cassette format needs it.

The [cartridge build](build.mjs) reads the same game sources as the browser edition. It connects the [controller](controller.ts) and [rumble](rumble.ts) modules plus the [cassette adapter](portable.ts) in memory, copies the developer log and replaces the generated `TeleOS/play/` folder. Make changes to the sources above that folder. The usual web build has no dependency on this directory.

The Home screenshot shows Sustain beside the bundled Comet Run. See the [TeleOS media notice](NOTICE) for the console artwork and [Sustain credits](../public/credits.txt) for the game.
