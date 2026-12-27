# Umbra — Moonlit Isles

**Move the lantern. Walk on light.**

[![Play Game](assets/play.svg)](https://jethro-oo.github.io/Umbra-Moonlit-Isles/)

Umbra is a single-player 3D puzzle game made with **WebGL and Three.js** for Lab 3. Guide a small shadow cat across six islands. Move the lantern to form bridges, ramps and lifts. Reach the glowing ring to finish each level.

[How to play](#how-to-play) · [How the game was made](#how-the-game-was-made) · [Controls](#controls) · [Levels](#levels) · [Testing](#testing)

![Umbra title screen with the shadow cat, lantern, Play button and Tutorial button](screenshots/moonlit-isles.png)

## How to play

1. Drag the lantern left to the dotted circle. Watch the golden bridge stretch toward the ring.
2. Hold **D** or **→** to run right. Press **Space** near the edge to jump onto the stone marked with a purple diamond.
3. Walk across the light bridge and enter the ring. You can come back for missed stars later.

## How the game was made

The game runs in a JavaScript loop. For each frame, it reads your input, updates the cat and platforms, then draws the scene and the controls.

### Building the islands and the cat

[game.js](js/game.js) stores each level as a set of JavaScript values. These define the islands, the cat’s starting point, the lantern, the stars and the exit ring.

<details>
<summary>See the three islands in the code for First Light</summary>

```js
land: [
  [-550, 489, 608],
  [672, 838, 567, 'cast'],
  [1210, 2150, 522],
],
```

Each row describes one island. The first two numbers mark its left and right edges. The third gives its distance from the top of the play area, so a smaller number means a higher island. The word `'cast'` tells the middle island to project a light bridge.

</details>

[isles.js](js/isles.js) builds the islands from layers of stone, then adds trees, grass and crystals. [models.js](js/models.js) combines simple 3D shapes to make the cat, lantern and ring. The cat’s feet move faster as it runs. Its body stretches when it jumps and squashes slightly when it lands.

### Turning light into a bridge

The islands stay fixed. A marked stone projects a bridge away from the lantern.

| What you do | What the game changes |
| --- | --- |
| Move the lantern to the left of the stone | The bridge extends to the right. |
| Move the lantern farther to one side | The bridge grows longer until it reaches its limit. |
| Lower the lantern | The far end rises, turning the bridge into a ramp. |
| Move the lantern down and left while riding a lift | The lift carries the cat up and right. |

In **First Light**, the bridge starts too short. When the lantern reaches the dotted circle, the far end lines up with the edge of the last island.

The `surfaces()` function in [game.js](js/game.js) calculates both ends of the bridge and its width. The `fitBridge()` function in [world.js](js/world.js) uses these values to draw the path. The movement code uses them to check whether the cat is still on it. If you shorten the bridge past the cat’s feet, the cat falls.

![The cat standing on the light bridge in First Light. The bridge reaches the island with the glowing ring.](screenshots/bridge.png)

### Moving, jumping and landing

[main.js](js/main.js) reads the keyboard, mouse and touchscreen. When you drag the lantern, the game converts your pointer position into a point in the 3D scene. The lantern moves smoothly toward that point.

The game updates movement in steps of **1/120 of a second** to keep jumps consistent across different screen refresh rates. Jumping gives the cat an upward push. Gravity pulls it back down. To land, the cat’s feet must cross the top of a platform while the cat is within its edges. Even if the cat looks level with a bridge, walking too far toward the camera can cause a fall.

During a jump, `predictLanding()` simulates the next part of the jump using a copy of the cat and lantern. The blue circle shows where the cat will land if you keep moving in the same direction.

### Drawing the scene

- **3D graphics.** Three.js uses WebGL to draw the world from a camera’s point of view. A warm spotlight follows the lantern. The light and shadows move as you drag it.
- **Water and glow.** A second camera draws a reflected view of the islands. Small graphics programs called *shaders* add ripples to the water and a glow under the cat’s feet on the bridge. See [world.js](js/world.js) and [atmosphere.js](js/atmosphere.js).
- **2D controls.** [index.html](index.html) and [style.css](style.css) place the menus and buttons over the game. [art.js](js/art.js) draws the tutorial guide and landing circle on a separate 2D canvas. On slower devices, the game can lower the 3D resolution while keeping the controls sharp.

### Sound and saved progress

[audio.js](js/audio.js) uses the browser’s Web Audio API. It plays different footsteps on stone and light. Falling triggers a splash, and reaching the ring plays a portal sound.

The browser saves your best times, stars, runs without falls, volume and timer settings in `localStorage`. Classic and Mirror have separate records. Your progress stays in the browser you used to play.

## Controls

| Action | Keyboard or mouse | Touchscreen |
| --- | --- | --- |
| Move left or right | A / D or ← / → | Left / right arrows |
| Move away from or toward the camera | W / S or ↑ / ↓ | Up / down arrows |
| Jump | Space | Gold jump button |
| Move the lantern | Drag, or use I ↑, J ←, K ↓, L → | Drag in the scene |
| Aim slowly | Hold Shift with a lantern key | Drag slowly |
| Undo a lantern move | Z | Pause → Undo lantern move |
| Turn the camera | Q / E, then C to reset | Cube button |
| Get a hint | H | Light bulb |
| Restart the level | R | Circular arrow |
| Pause or resume | Esc or P | Pause / Resume |
| Show or hide the timer | T | Pause → Timer |
| Mute or unmute | M | Speaker |
| Adjust the volume | Pause → Volume | Pause → Volume |
| Fullscreen | F | Fullscreen button, if available |

**Undo** restores up to 12 lantern positions. Falling sends the cat back to the start but keeps the stars and lantern position for that run. Restarting resets the run. The timer starts with your first move, jump or lantern adjustment. Switching windows pauses an active run.

Turn on **Reduce Motion** in your device settings to limit camera movement and particle effects.

## Levels

| Classic level | Main challenge |
| --- | --- |
| 01 · First Light | Extend the bridge across the gap. |
| 02 · Sunset Steps | Make a ramp and jump from the high end. |
| 03 · Drifting Stone | Ride the moving light platform. |
| 04 · Switchback | Change the direction of two bridges. |
| 05 · Last Ember | Use a ramp and a lift in the same crossing. |
| 06 · Midnight Crossing | Travel left and collect all three stars to open the ring. |

Each level unlocks the next. Select the level name to replay an unlocked level. Collect all 15 stars in the first five Classic levels to earn the cat’s crown. A gold diamond marks a level you finished without falling.

Finish **Midnight Crossing** to unlock **Mirror**. The game reverses the horizontal positions of the islands, stars, lantern and ring. The controls stay the same. Each mode has 18 stars, for a total of 36.

![In Mirror mode, the cat jumps left toward the blue landing marker. The exit ring is on the left island.](screenshots/mirror-leap.png)

## Testing

**In the browser**, choose **Tutorial** and drag the lantern to the circle. The bridge should reach the last island. Press **Z** to move the lantern back. The bridge should become shorter again.

**To run the automated tests**, install Node.js and open a terminal in the folder containing `index.html`. Run this command.

```bash
node tests/playthrough.cjs
```

The [test script](tests/playthrough.cjs) plays all six levels in both modes and checks all 36 stars. It also checks jumping, landing predictions, undo, falls and restarts. Each successful route prints `Passed` and `3/3 stars`. Check the graphics and sound separately in the browser.

If you see **WebGL could not start**, enable graphics acceleration in your browser, restart it and reopen the game.

## License and credits

The original game code uses the [MIT License](LICENSE.txt). OpenAI Codex assisted with development and testing. See [game assets and credits](assets/README.md) for Three.js, the Nunito font and sound effects.

Copyright (c) 2026 Jethro Hinayon

## Student information

- **Name** — Jethro Hinayon
- **Subject** — CCC181
- **Section** — IT3N.1
