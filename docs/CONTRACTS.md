# Module contracts

- scripts/import.mjs owns the manual survey trace. Edit the trace there and regenerate public/data/world.json.
- src/types.ts defines Blueprint, Place, World and the two ordered checkpoint routes. World coordinates use metres. A route starts at index zero and the first target is index one.
- src/site.ts exposes terrain, height, clear, blocks, trees and raycast. Both travel and collision checks use the same boundary and footprint rings. Keep stair dimensions synchronized with the corresponding models.
- src/library.ts and src/blocks.ts emit geometry into Batch in campus x/z with local y. src/world.ts applies the foundation elevation and selects a detail level. src/ground.ts and src/trees.ts build surfaces and vegetation.
- src/physics.ts advances one fixed step per call. A rejected teleport leaves the controller unchanged. src/engine.ts owns the renderer, avatar animation, checkpoint logic and camera. A checkpoint value of zero indicates free roam.
- src/Map.tsx converts pointer positions into registered x/z coordinates. src/main.tsx submits the selected place to the engine and displays rejected moves. src/settings.ts owns bounds and persistence.
- tests/replay.mjs drives the offline browser build using player controls and reads the scene canvas data-frame attribute. Run it after rebuilding.
