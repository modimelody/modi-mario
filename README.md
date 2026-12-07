# Running From Responsibilities: ModiJi Edition

A satirical endless runner built with plain HTML and JavaScript. You play a pixel-art caricature of ModiJi, in a white beard, glasses and a saffron "Modi jacket", running from a storm cloud of the **responsibilities ModiJi runs from**. How long can he avoid a press conference?

## How to play

[Click Here to Play](https://modimelody.github.io/modi-mario)


### Playing on a phone

Phones can't open a file from your computer directly, so serve the folder over your Wi-Fi:

1. On your computer, in this folder, run:
   ```sh
   python3 -m http.server 8000
   ```
2. Find your computer's local IP address. On a Mac, run `ipconfig getifaddr en0`; you'll get something like `192.168.1.23`.
3. On a phone connected to the same Wi-Fi, open `http://192.168.1.23:8000` (using your own IP).

To play from anywhere, upload the folder to any static host (GitHub Pages, Netlify and so on).

**Mobile features:**
- Big **JUMP** and **DUCK** thumb buttons. You can also tap anywhere on the game to jump.
- **Landscape** gives the game the whole screen, with the buttons floating at the bottom corners.
- **Portrait** shows a "rotate your phone" tip. Tap *Play in portrait anyway* to keep playing with the buttons below the game.
- **Pause**, **mute** and **full screen** buttons in the top-left corner of the game. Full screen also locks to landscape on Android. iPhone Safari has no full screen, so use **Share → Add to Home Screen** for a full-screen app instead.
- Pinch-zoom, double-tap zoom, scrolling, text selection and long-press menus are blocked, so stray taps don't move the page.
- The game pauses automatically if you switch apps, lock the phone or get a call.
- The phone vibrates when you get hit or caught, on phones that support it (most Android phones; iPhones don't).
- The audio clips are unlocked on your first tap, so they play on iPhone too.
- The game-over screen ignores taps for 0.7 seconds, so a panicked jump doesn't restart the game straight away.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Jump (press again mid-air to double jump) | `Space`, `↑` or `W` | **JUMP** button, or tap anywhere on the game |
| Duck (drops you faster in mid-air) | `↓` or `S` | Hold the **DUCK** button |
| Pause or resume | `P` | ⏸ button (tap the game to resume) |
| Mute or unmute | `M` | 🔊 button |
| Full screen | none | ⛶ button (Android) |
| Start or restart | `Space` | Tap |

## Rules

- **"Responsibilities ModiJi runs from"** is a dark cloud that slowly creeps in from the left. If it catches him, the game is over.
- **Ground obstacles**: jump over 🎤 Press Conference, ⛽ Fuel Prices, 📉 Unemployment, 🧅 Onion Prices, 🏛️ Parliament Debate, 📋 RTI Request and 🌾 Farmers' Demands.
- **Flying obstacles**: duck under ❓ Journalist's Question, 📢 Opposition, 📊 GDP Data, 💸 Inflation and 🗞️ Tough Interview.
- **Getting hit** doesn't end the game, but it knocks you back toward the cloud and plays `sounds/hit.mp3`.
- **Dodging** sometimes pops up a line like *"Mitron... next question!"* or *"Previous government's fault!"*
- **Power-ups** (each one also plays `sounds/powerup.mp3`):
  - 🍵 **Chai**: a chai-powered sprint that pushes the cloud back
  - 🍬 **Melody**: +5 points ("Melodi!")
  - 🗳️ **EVM**: a 5-second shield; obstacles bounce off you
  - 👜 **Jhola** (rare): *"Jhola utha ke chal diya!"* It clears every obstacle ahead of you (+2 points each) and pushes the cloud back
- The **Freedom** bar shows how far ahead of the cloud you are. A low warning beep plays when it gets too close.
- The game speeds up over time, and bigger obstacles start to appear.

## Scoring

**Score = days dodged + melody points**

- You earn **days dodged** for distance travelled.
- You earn **melody points** for each obstacle you dodge, for each 🍬 you collect, and for each obstacle a 👜 clears.

Your best score and your mute setting are saved in the browser's `localStorage`.

## Sound effects

### Meme voice lines

| When | Line | Optional clip |
| --- | --- | --- |
| You collect any power-up | *"Mitron!"* | `sounds/powerup.mp3` |
| You hit an obstacle | your hit clip | `sounds/hit.mp3` |
| Game over | *"Lavde bhojyam!"* | `sounds/gameover.mp3` |

The game plays the clips in `sounds/`. If a clip is missing, it falls back:

- `powerup.mp3` and `gameover.mp3`: the browser's built-in text-to-speech says the line, using a Hindi voice when your system has one.
- `hit.mp3`: the built-in chiptune crash plays instead.

### Chiptune effects

All other sounds are generated live with the Web Audio API, so they need no files. You'll hear sounds for:

- starting a game
- jumping and double jumping
- dodging an obstacle
- getting hit (only when `hit.mp3` is missing)
- picking up each power-up
- blocking a hit while the EVM shield is active
- the danger warning beep
- pausing
- game over
- a new high score

Browsers only allow sound after you interact with the page, so the first sound plays when you press Space or tap.

## Files

```
index.html   page layout, responsive and mobile styles, touch buttons and the canvas
game.js      game loop, physics, pixel-art sprites, sound effects, spawning, collisions and rendering
sounds/      audio clips: powerup.mp3, hit.mp3 and gameover.mp3
README.md    this file
```

## Customizing

Open `game.js` to change any of these:

- **Obstacles**: edit the `GROUND_OBS` and `AIR_OBS` arrays.
- **Pop-up messages**: edit `HIT_QUIPS` (shown when you're hit) and `DODGE_QUIPS` (shown when you dodge).
- **Game-over lines**: edit the `FATES` array.
- **Clips**: edit the `VOICE` object (clip path and optional fallback text-to-speech line).
- **Sounds**: edit the `SFX` object. Each sound is a few `tone()`, `noise()` or `arp()` calls.
- **Character colors**: edit the `PAL` palette. The sprite shapes are in `FRAMES`.
- **Difficulty**: change `s.speed` and the `s.chaserX` creep rate in `update()`.

## Disclaimer

This is political satire and parody, made for fun. The character is an original pixel-art caricature. It isn't an official product and isn't affiliated with or endorsed by any person, party or government.
