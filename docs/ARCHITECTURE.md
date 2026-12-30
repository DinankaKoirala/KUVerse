# Runtime

React handles the loading screen, start menu, controls and map overlay. Zustand validates preferences and restores local settings. The offline entry embeds the sheet, world data, cover, assets and license text. The web build reads the same data from public/data.

The Three.js scene builds the ground from a contour grid and paints roads and land cover inside the KU boundary. Terrain height queries interpolate the same triangle diagonals seen on screen. Site generation grades foundations, reserves clear routes and places vegetation deterministically. Building batches supply three detail levels. Bounds and viewing distance limit visible geometry.

The controller accumulates elapsed time into fixed 60 Hz updates. High speeds subdivide movement and try sliding along blocked edges. The player cannot cross the perimeter, buildings, tree trunks, pools or marked obstacles. Camera probes shorten a third-person view when a wall intervenes. Avatar gait follows actual travel and blends into idle, sprint and airborne poses.

The game starts with the dog on a fresh profile. Changing character keeps the current position. A successful teleport clears movement and jumping, turns toward the selected place and enters free roam. Restart activates the selected course. Time records use a separate key per course and require ordinary speed.
