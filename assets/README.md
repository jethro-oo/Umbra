# Game assets

Umbra includes the files it needs for offline play. Keep this folder beside `index.html`.

| File | How the game uses it | Source |
| --- | --- | --- |
| `three.min.js` | Draws the 3D scene in WebGL. | Three.js r160, [MIT License](Three-LICENSE.txt) |
| `nunito.ttf` | Displays the menus, controls and tutorial. | The Nunito Project Authors, [SIL Open Font License 1.1](Nunito-OFL.txt) |
| `sounds.js` | Stores three MP3 clips for water, falls and the exit ring. | Generated with OpenAI Sound |
| [play.svg](play.svg) | Opens the game from the project README. | Uses the shadow cat icon from [index.html](../index.html) |

[The audio code](../js/audio.js) loops the tide, plays a splash when the cat falls and plays the portal sound at the ring. It creates the other effects with Web Audio.

The cat and islands are built in [models.js](../js/models.js) and [isles.js](../js/isles.js). The screenshots show the game running.
