# Umbra — Moonlit Isles

**Move the lantern. Walk on light.**

[![Play Game](assets/play.svg)](https://jethro-oo.github.io/Umbra-Moonlit-Isles/)

Umbra is a single-player 3D puzzle game made with WebGL for Lab 3. Guide a small shadow cat across six islands. Use your lantern to build bridges of light over the water, collect stars and step into the glowing ring.

![Umbra title screen with the shadow cat, a lantern and two menu buttons](screenshots/moonlit-isles.png)

## Play

[Open Umbra in your browser](https://jethro-oo.github.io/Umbra-Moonlit-Isles/) and choose **Tutorial** for a guided run through the first three levels. Choose **Play** or **Continue** to play on your own. The game needs WebGL. On a phone, turn the screen sideways.

**Offline play** — Select **Code → Download ZIP** on GitHub. Extract the ZIP and open `index.html`. Keep the folders together. No server is needed.

On the first island, drag the lantern left to the dotted circle. Run right and jump near the edge. Land on the stone with a purple diamond, then walk across the light bridge to reach the ring.

![First Light with the cat standing on the light bridge between the marked stone and the ring](screenshots/bridge.png)

## Controls

| Action | Keyboard or mouse | Touchscreen |
| --- | --- | --- |
| Walk left or right | A or D, or left and right arrows | Left or right arrow |
| Move away from or toward the camera | W or S, or up and down arrows | Up or down arrow |
| Jump | Space | Gold jump button |
| Move the lantern | Drag in the scene or use I, J, K, L | Drag in the scene |
| Turn the camera | Q or E, then C to reset | Cube button |
| Aim slowly | Hold Shift with I, J, K or L | Drag slowly |
| Undo a lantern move | Z | Pause → Undo lantern move |
| Show or hide the timer | T | Pause → Timer |
| Get a hint | H | Light bulb |
| Restart | R | Circular arrow |
| Pause | Esc or P | Pause button |
| Mute or unmute | M | Speaker |
| Adjust the volume | Pause → Volume | Pause → Volume |
| Fullscreen | F | Fullscreen button when available |

The lantern keys are **I** for up, **J** for left, **K** for down and **L** for right. Select the level name to replay an unlocked level. After your first win, you can also open Levels from the title screen.

The game pauses when you switch windows during a run. Press P or choose **Resume** to continue. To reduce background movement and particle effects, turn on reduced motion in your device settings.

## How to cross

- **Bridge** — A marked stone projects a light bridge away from the lantern. Move the lantern farther to the side to make the bridge longer.
- **Ramp** — Lower the lantern to tilt the bridge upward. Run up the slope and jump from the high end.
- **Lift** — Land on the platform of light under a crystal. Drag the lantern left to ride right or down to ride up.
- **Landing** — A blue circle shows where you will land if you keep holding the same keys. The marker moves when you steer or change the lantern.
- **Undo** — Restore up to 12 previous lantern positions. Each drag or group of held lantern keys counts as one move. Your time, stars and position stay in play.
- **Depth** — Stay near the middle of a narrow bridge. In later levels, move toward or away from the camera to line up with the ring.

## Levels

| Level | Goal |
| --- | --- |
| 01 · First Light | Stretch a bridge across the gap. |
| 02 · Sunset Steps | Build a ramp to a higher island. |
| 03 · Drifting Stone | Ride a moving lift. |
| 04 · Switchback | Change the direction of two bridges. |
| 05 · Last Ember | Use a ramp and a lift together. |
| 06 · Midnight Crossing | Travel left and collect all three stars to open the ring. |

Completing a level unlocks the next one. Stars are optional in the first five levels. Find all 15 there to unlock the cat’s crown. There are 18 stars in Classic mode.

Finish Midnight Crossing to unlock **Mirror** in Levels. All six routes face the other way, including the ramps, rings and lifts. Mirror starts at level 1 and has its own 18 stars and times. Choose **Classic** to return to the original routes.

![In Mirror mode the cat jumps left toward the blue landing marker, with the light bridge leading to the ring](screenshots/mirror-leap.png)

A gold diamond next to a level means you finished it without falling. The results screen also shows the number of falls and marks a new best time.

Falling returns the cat to the start and keeps the stars and lamp position for that run. Restarting clears the run. The timer starts with your first move, jump or lantern adjustment. When local storage is available, the browser saves the best time and star count for each completed level for both modes. It also keeps your gold diamonds, volume and timer settings.

## How it works

Three.js draws the islands, cat, lantern and bridges in 3D. The menus and tutorial markers are 2D. The lantern casts warm light that fades with distance. A second camera draws the reflections on the water.

The golden ribbon is solid. Its edges show where the cat can walk. It lights up under the cat’s feet and casts a warm glow on the water. The game calculates each bridge from the lantern position and the marked stone. It uses the same length, height and width for the 3D model and collision checks. This keeps the cat on the bridge as it tilts.

| File | Purpose |
| --- | --- |
| `index.html` and `style.css` | Title screen, menus and controls |
| `js/game.js` | Levels, movement, light bridges and collisions |
| `js/models.js` and `js/isles.js` | Cat, lantern, ring, trees and islands |
| `js/world.js` and `js/atmosphere.js` | Camera, animation, bridge lighting, sky and water |
| `js/art.js` and `js/main.js` | Tutorial, input, game loop and saved progress |
| `js/audio.js` and `assets/sounds.js` | Sound effects and water ambience |

## Test the game

With Node.js installed, run `node tests/playthrough.cjs` in the project folder. The test plays all six levels in both modes and checks all 36 stars. It also checks landing predictions, lantern undo, slow aiming, falls and restarts.

## License

See [game assets and credits](assets/README.md) for the Three.js and Nunito licenses and the sources of the sound effects.

This project's original code is licensed under the MIT License.
See [LICENSE](LICENSE.txt) for details.

Copyright (c) 2026 Jethro Hinayon

## Student information

- **Name** — Jethro Hinayon
- **Subject** — CCC181
- **Section** — IT3N.1
