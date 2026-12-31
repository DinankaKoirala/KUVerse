# KUVerse handoff

## Run and publish

Use Node 22.18+ and npm. Run `npm ci`, then `npm run dev`. The default entry starts a dog in free roam by KU Library. Append `?area=grounds` or `?area=library` for the route menus. Run `npm run build` to generate `dist/Play KUVerse.html`. Open it directly or use `npm run preview` for the web build.

The Pages workflow publishes the offline bundle as index.html from main. Check Actions for the commit before diagnosing stale browser caches. Never edit dist directly.

## Where to edit

| Task | Source and behavior |
| --- | --- |
| Survey | scripts/import.mjs generates public/data/world.json. Horizontal coordinates are x east and z south in metres. Height is y. |
| Locations | src/types.ts holds places, look targets and timed routes. Keep place order stable because pins use array indices. |
| Map | src/campusAtlas.ts caches a shaded plan per site. src/Map.tsx handles pan, zoom, survey switching, pin selection and the minimap. Update district labels separately from pins. |
| Terrain | src/terrain.ts, precinct.ts, roads.ts and stairs.ts control grades. src/site.ts owns height, support and clearance queries. |
| Geometry | src/world.ts builds the scene. src/batch.ts batches meshes. See administration.ts, library.ts, block8.ts, boundary.ts and fountain.ts for local details. |
| Movement | src/engine.ts runs controls and simulation. src/physics.ts tests foot clearance and landings. src/roofs.ts samples rendered roof triangles. Teleport destinations require clear ground. |
| Characters | src/companions.ts selects the player and follower. rig.ts, student.ts and trail.ts handle movement. jetpack.ts builds paired packs. pedestrians.ts manages the crowd. |
| UI | src/main.tsx, style.css and interface.css define panels and HUD. Add persisted options to the type, defaults and validation in settings.ts. src/input.ts handles movement. |
| Rendering | src/daylight.ts and surfaces.ts manage lighting and materials. engine.ts applies palettes and quality settings. |

## Implemented and verified

The campus has perimeter walls with gate openings, pale department paving, Block 8 access and parking, a guarded hall pool and a raised Administration and Library precinct. The shared base sits about 4.5 m above the approach road. Jump height reaches 24×. Use C for Jetpack, Space to rise and X to descend. Flight excludes best times. K exposes pedestrians, four palettes and reset. M opens the atlas with the original survey available.

Run the checks in [CONTRIBUTING.md](CONTRIBUTING.md). The 27 automated tests include a Library roof landing and jetpack motion. `node scripts/links.mjs` checks stair connections. Desktop and simulated touch replays passed on both courses at approximately 30 FPS locally. Run `node tests/flight.mjs` after building to visit Hall pool, fly with the dog and test settings. This is a local result, not a hardware guarantee.

## Remaining work

- Survey heights, access points, pool fencing and individual facades need on-site confirmation. The atlas is a rendered plan. Buildings have no playable interiors.
- Check complex roof seams, narrow parapets and follower placement on more buildings. The Library test does not cover every footprint.
- Test the jetpack touch controls on physical phones and profile crowded scenes. Low and Basic disable crowds. Enabling pedestrians from those presets switches to Custom.
- Keep source licensing separate from asset permissions. See public/NOTICES.txt before redistributing assets. The jetpack silhouette was informed by [rocket belt diagrams](https://rocketbelts.americanrocketman.com/patents.html).
