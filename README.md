# Umbra — Moonlit Isles

**Move the lantern. Walk on light.**

Umbra is a single-player 3D puzzle game made with WebGL for Lab 3. Guide a small shadow cat across six islands. Use your lantern to build bridges of light over the water, collect stars and step into the glowing ring.

![Umbra title screen with the shadow cat, a lantern and two menu buttons](screenshots/moonlit-isles.png)

## Play

1. Extract the ZIP. Keep all files and folders together.
2. Open `index.html` in a browser with WebGL enabled. The game runs offline without a server or extra downloads.
3. Choose **Tutorial** for a guided run through the first three levels. Choose **Play** or **Continue** to play on your own.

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
| Get a hint | H | Light bulb |
| Restart | R | Circular arrow |
| Pause | Esc or P | Pause button |
| Sound | M | Speaker |
| Fullscreen | F | Fullscreen button when available |

The lantern keys are **I** for up, **J** for left, **K** for down and **L** for right. On a phone, turn the screen sideways for a wider view. Tap the level name to replay an unlocked level.

## How to cross

- **Bridge** — A marked stone projects a light bridge away from the lantern. Move the lantern farther to the side to make the bridge longer.
- **Ramp** — Lower the lantern to tilt the bridge upward. Run up the slope and jump from the high end.
- **Lift** — Land on the platform of light under a crystal. Drag the lantern left to ride right or down to ride up.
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

Completing a level unlocks the next one. Stars are optional in the first five levels. Find all 15 there to unlock the cat’s crown. There are 18 stars in total.

Falling returns the cat to the start and keeps the stars and lamp position for that run. Restarting clears the run. The timer starts with your first move, jump or lantern adjustment. When local storage is available, the browser saves the best time and star count for each completed level and your sound setting.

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

With Node.js installed, run `node tests/playthrough.cjs` in the project folder. This optional test uses movement, jumps and lantern changes to finish all six levels. It checks all 18 stars, the ring positions and falls from a ledge.

## License

This project's original code is licensed under the MIT License.
See [LICENSE](LICENSE.txt) for details.

Copyright (c) 2026 Jethro Hinayon
## Student information

- **Name** — Jethro Hinayon
- **Subject** — CCC181
- **Section** — IT3N.1
