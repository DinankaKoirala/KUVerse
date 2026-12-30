# Local visual preview

## Pass 1

src/daylight.ts builds a 256 × 128 half-float equirectangular sky. Its spherical harmonics drive diffuse illumination. The same panorama appears behind the scene. Direct light comes from a warm directional source with filtered real-time shadows. The local contact shadow follows the character and fades in the air. The terrain, architecture and canopy shaders estimate exponential haze from distance and mean ray altitude, avoiding a volumetric rendering pass.

## Pass 2

src/surfaces.ts shares a single 256 × 256 mipmapped texture across terrain and architecture. Its channels encode height variation, two slopes and cavity occlusion. The Standard materials reuse mapped surface colours, vertex colours and procedural mortar. Procedural wear varies roughness and dust. Cutout leaves, character rigs and other lightweight elements retain their previous materials. There are no new reflection or post-processing passes.

## Traversal

src/roads.ts grades roads along their original centre lines. src/stairs.ts interprets 13 mapped stair segments as 15 stretches of stone steps or shallow landings. The interpolated grade controls height, and nearly level areas get a low landing. Treads, terrain cutouts, collision, side walls and the camera use a shared model. Dimensions and individual step counts are estimates.

For consistent comparisons, leave camera position, graphics preset and resolution fixed while changing the two switches in Settings. Auto quality may adjust the resolution on slow machines. Local browser measurements are indicative only. Physical mobile hardware has not been profiled.
