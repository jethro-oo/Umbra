# Umbra

**Move the lantern. Walk on light.**

[![Play Game](assets/play.svg)](https://jethro-oo.github.io/Umbra-Moonlit-Isles/)

Umbra is a single-player 3D puzzle platformer built with **JavaScript, Three.js and WebGL** for Lab 3. Move the lantern to build a path across floating islands and guide the shadow cat to the glowing ring.

[How to play](#getting-started) · [Controls](#controls) · [Levels](#level-design) · [Game structure](#game-structure) · [Implementation](#implementation) · [Testing](#testing)

![Umbra title screen with the shadow cat, lantern and floating islands](screenshots/moonlit-isles.png)

## Getting started

Choose **Tutorial** to learn the first three levels. In **First Light**, drag the lantern left to the dotted circle, jump onto the stone with a purple diamond and cross the golden bridge to the ring.

**To play offline**, extract the full game project and open `index.html` in a browser with WebGL enabled. Keep the folders together. No server is required.

## Controls

| Action | Keyboard or mouse | Touchscreen |
| --- | --- | --- |
| Move left or right | A / D or ← / → | Left / right arrows |
| Move away from or toward the camera | W / S or ↑ / ↓ | Up / down arrows |
| Jump | Space | Gold jump button |
| Move the lantern | Drag or use I, J, K, L | Drag in the scene |
| Undo a lantern move | Z | Pause → Undo lantern move |
| Rotate the camera | Q / E, then C to reset | Cube button |
| Get a hint | H | Light bulb |
| Restart the level | R | Circular arrow |
| Pause or resume | Esc or P | Pause / Resume |

Hold **Shift** with the lantern keys for finer control. **T** toggles the timer and **M** toggles sound.

## Level design

| Classic level | Main challenge |
| --- | --- |
| 01 · First Light | Extend a bridge to the next island. |
| 02 · Sunset Steps | Tilt the bridge and jump from the high end. |
| 03 · Drifting Stone | Ride a moving lift across the water. |
| 04 · Switchback | Redirect two bridges to cross both gaps. |
| 05 · Last Ember | Use a ramp and a lift in the same crossing. |
| 06 · Midnight Crossing | Travel left and collect all three stars to open the ring. |

Finish all six Classic levels to unlock **Mirror mode**. Collect all 15 stars in the first five Classic levels to earn the cat’s crown.

<img src="screenshots/bridge.png" alt="The cat crossing the light bridge in First Light" width="48%"> <img src="screenshots/mirror-leap.png" alt="The cat jumping left toward the landing marker in Mirror mode" width="48%">

*First Light in Classic mode (left) and Mirror mode (right).*

## Game structure

The game rules run separately from the graphics. This lets the browser and the automated tests use the same movement and collision code.

| Part | Project files | Purpose |
| --- | --- | --- |
| Interface | [`index.html`](index.html), [`style.css`](style.css) | Set up the game screen, menus and touch controls. |
| Game loop | [`js/main.js`](js/main.js) | Read input, update the game and save progress. |
| Game rules | [`js/game.js`](js/game.js) | Define levels, calculate platforms and check collisions, stars and exits. |
| 3D objects | [`js/isles.js`](js/isles.js), [`js/models.js`](js/models.js) | Build the islands, cat, lantern and ring. |
| Rendering | [`js/world.js`](js/world.js), [`js/atmosphere.js`](js/atmosphere.js) | Draw the 3D scene, lighting, sky and water. |
| Player feedback | [`js/art.js`](js/art.js), [`js/audio.js`](js/audio.js) | Show tutorial guides and landing markers, and play sound effects. |
| Resources | [`assets/`](assets/), [`screenshots/`](screenshots/) | Store Three.js, the font, sounds and README images. |
| Tests | [`tests/playthrough.cjs`](tests/playthrough.cjs) | Play through each level in both modes without loading the graphics. |

## Implementation

**Graphics and collision checks use the same platform data.** When you tilt a bridge, Three.js draws the new slope with WebGL. The movement code uses that slope to position the cat’s feet.

### Level data and the game loop

In **First Light**, `[672, 838, 567, 'cast']` describes the middle stone. The numbers mark the left edge, right edge and distance from the top. `'cast'` marks a bridge source. `mirrorLevel()` reverses horizontal positions and hint directions while keeping the controls unchanged.

In [main.js](js/main.js), `requestAnimationFrame()` schedules each frame. Before drawing it, the loop updates movement in small steps.

```js
remaining += dt;
while (remaining >= STEP) {
  game.step(STEP);
  remaining -= STEP;
}
```

`dt` is the time since the last frame. Each `STEP` advances the game by **1/120 of a second**. At 60 frames per second, the loop usually runs twice per frame. This keeps jump timing consistent across displays.

### From a lantern drag to a bridge

When you drag the lantern, `aimFromScreen()` converts your pointer position into a target in the 3D scene. In **First Light**, dragging left closes a gap of about 204 game units.

The bridge extends away from the lantern. In [game.js](js/game.js), `surfaces()` calculates how high the far end should be.

```js
const slope = clamp((250 - L.y) * 0.00255, -0.51, 0.36);
let tip = Math.min(728, stone.y + slope * length);
```

**Why does dragging down raise the bridge?** The lantern’s vertical position, `L.y`, increases downward. At `250`, the bridge is level. Dragging lower makes the slope negative, so the far end rises. `clamp()` limits the tilt.

If the slope is gentle and the tip nearly reaches a ledge, the tip snaps into place. `fitBridge()` rotates and stretches the visible bridge to match.

<details>
<summary>See how the test checks the bridge in First Light</summary>

This excerpt from [playthrough.cjs](tests/playthrough.cjs) moves the lantern to the tutorial target and advances the game by 96 steps, or 0.8 seconds.

```js
const demo = new Game(0);
demo.aim(413, 297);
for (let i = 0; i < 96; i++) demo.step(STEP);
const bridge = demo.platforms.find((s) => s.kind === 'beam');
assert.equal(bridge.b, 1210);
assert.equal(bridge.end, 522);
```

The last island begins at **1210** and its surface is **522** units from the top. The two checks confirm that the bridge reaches both the correct edge and the correct height.

</details>

### Movement, collision and landing

| Situation | How the game handles it |
| --- | --- |
| Jumping | Gravity pulls the cat down after takeoff. You can press jump up to 0.14 seconds before landing or about 0.09 seconds after leaving an edge. |
| Landing on a ramp | `over()` checks the platform’s length and width. `groundHeight()` finds the slope’s height under the cat. Its feet must cross that height from above. |
| Riding a lift | Dragging down and left moves the lift up and right. The cat follows the lift’s sideways movement and surface height. |
| Shortening a bridge | The cat falls if the bridge retracts past its feet. Undo restores one of the last 12 lantern positions without rewinding the cat’s movement. |

`predictLanding()` simulates up to 1.2 seconds ahead on a copy of the cat and lantern. [art.js](js/art.js) draws the blue landing marker. Steering changes the prediction. The preview cannot award stars or play sounds.

### WebGL graphics and animation

The game groups fixed objects by material so WebGL can draw them together. The cat’s parts move independently. Its feet follow each stride, and its body briefly squashes on landing.

A spotlight follows the lantern. A second camera captures the islands’ reflection. Small graphics programs called *shaders* add water ripples and a glow under the cat’s feet. On slower devices, the game can lower the 3D resolution while keeping the 2D guides sharp.

### Sound, scoring and saved progress

When the cat touches a star, `game.js` marks it as collected and sends a `star` event. `main.js` updates the score and releases sparks. [audio.js](js/audio.js) plays a chime through the Web Audio API.

Falling preserves stars and the lantern position. Restarting clears the attempt. After each finish, `localStorage` holds separate records for Classic and Mirror. Best times, star counts and finishes without falls update independently, so a faster run with fewer stars keeps your best star count.

## Testing

Drag the lantern to the tutorial circle. The bridge should reach the last island. Release the lantern and press **Z**. The bridge should shorten again.

To run the automated tests, open a terminal in the project folder with Node.js installed.

```bash
node tests/playthrough.cjs
```

Each of the 12 routes should print `3/3 stars`, covering all 36 stars. The tests also check landing predictions, undo, falls and restarts. Verify graphics and sound in the browser.

## Credits

**Jethro Hinayon** · CCC181 · IT3N.1 · Lab 3

OpenAI Codex assisted with development and testing. See the [MIT License](LICENSE.txt) and [asset credits](assets/README.md).
