# KUVerse · Campus exploration

**[Published release on GitHub Pages](https://dinankakoirala.github.io/KUVerse/)**

Explore Kathmandu University in Dhulikhel as a dog, walk with a student, fly with twin jetpacks, or race the clock on two campus routes.

For offline play, build the project as described below and open **dist/Play KUVerse.html** directly in a browser that supports WebGL 2. This offline file includes the game, fonts, map and credits. No account, server or drone files are needed.

Start as the dog outside KU Library. Press **M → Block 8 · DOCE** to visit the Computer Engineering entrance. Use **K** to adjust speed and jump height. Select **Restart course** from the map to race, or open **?area=grounds** for the Campus climb menu.

| Control | Action |
| --- | --- |
| W A S D, Shift, Space | Move, sprint, jump |
| Drag, left/right arrows, wheel | Look around, turn, zoom |
| V | Cycle third person, first person and overhead |
| C | Choose Dog, Student or Jetpack |
| Speed or + / − | Adjust movement from 0.5× to 12× |
| M or minimap | Open the campus atlas, switch to Survey, locate yourself, zoom and pan |
| Space / X in flight | Climb / descend. Release to hover and hold Shift to boost |
| K | Pick Classic, Anime, Sunset or Mist, enable pedestrians or reset settings |
| R | Reset the active course to its start |
| Esc | Close a panel |

On touchscreens, use the left stick, drag the view and tap the run and jump controls. Landscape gives the map more room. Scroll the destination list for additional stops.

A numbered pin or place name moves you directly to one of 20 destinations. To pick another spot, click open ground and select **Teleport here**. Zoom in for more precision. Teleporting ends the current attempt and starts free roam. Only runs completed without flight at 1× speed and jump height qualify for best times. Browser storage remembers your movement and graphics settings when available. Reset settings restores the dog, Anime lighting and default movement. Increase jump height up to 24× to reach rooftops. Try **M → Hall pool** for the fenced pool or **M → Administration** for the raised front steps.

## Preview the visual changes

Open **dist/Play KUVerse.html** from this folder for the local preview. The published link runs the same build after deployment. Select Free roam, open Settings and keep Low, Medium or High selected. The two graphics switches persist locally.

1. Disable both switches for the previous lighting and Lambert shading.
2. Enable **Daylight and haze** for the daylight panorama, directional sunlight and atmospheric depth.
3. Enable **Detailed surfaces** for roughness, surface relief and material occlusion on roads, ground, roofs, masonry and stairs. This also works independently.

Basic overrides both switches. Open **M → Field steps** and walk straight ahead to try the climb. The map gives the paths, and the interpolated terrain determines approximate stair dimensions. See [rendering notes](docs/VISUALS.md) for details.

Choose **C → Student** to play as Shino, Fumi or classic Matt with a German Shepherd companion. The dog follows your route, stops and idles with you. Press C to switch to direct control of the dog. The original Quaternius CC0 rigs are embedded in the offline game. Campus pedestrians are optional under Settings.

## Map and models

The campus uses a manual trace of the supplied KU topographic sheet. The atlas draws roads, trees, terrain shading and buildings from the game. Choose Survey to see the original sheet. Key exteriors were rebuilt using [reference photographs and prototype renders](docs/REFERENCES.md). The drone models guided architectural details. The game contains no drone mesh. Terrain, vegetation and building details are approximate. The buildings have closed interiors.

## Development

Use Node.js 22.18 or newer with npm. Run the following from the project root.

```powershell
npm.cmd ci
npm.cmd run dev
```

To check and package a release, use the following in order.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run replay
```

The build regenerates dist, including the offline file. Run `npm.cmd run preview` to serve the web version locally. Replay and prototype renders use an installed Chromium browser. Set KUVERSE_BROWSER to the executable path if detection fails. To render the nine models separately, set KUVERSE_SHOTS to your output directory and run `npm.cmd run prototypes`.

See [map data](docs/DATA.md), [runtime](docs/ARCHITECTURE.md), [module contracts](docs/CONTRACTS.md), [test results](docs/PERFORMANCE.md), [remaining work](docs/TASKS.md) and [credits](public/NOTICES.txt).

## GitHub Pages

Push to `main` to run the [Pages workflow](.github/workflows/pages.yml). It checks types, lint and tests, then publishes the self-contained game as `index.html`. This keeps the map and textures available at the project URL. The deployment job only runs after the build succeeds.

To replay both routes against the live site from PowerShell, run the following after installing dependencies.

```powershell
$env:KUVERSE_URL = "https://dinankakoirala.github.io/KUVerse/"
npm.cmd run replay
Remove-Item Env:KUVERSE_URL
```

## Contributing and license

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [HANDOFF.md](HANDOFF.md) for setup, module ownership and pending checks. Original KUVerse code is available under the [MIT license](LICENSE). Third-party models, textures, maps, fonts and dependencies retain their own terms. See [asset notices](public/NOTICES.txt). The MIT license does not grant rights to the KU survey or university marks.
