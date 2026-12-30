# Verification for KUVerse 0.5

Type checking, lint, all 20 automated tests, production build and offline browser replay passed. The standalone HTML is 5,188,394 bytes. The web build reports a Vite size warning for the bundled JavaScript, which includes Three.js. The offline page intentionally embeds its dependencies.

## Desktop replay

Playwright drove the offline game in headless Brave at 1366 × 768 with the default low preset, auto quality enabled and a 30 fps cap. Values are sampled from the game's own telemetry during a scripted normal-speed sprint. The times measure game time.

| Course | Time | Mean fps | Mean triangles | Peak draw calls sampled |
| --- | ---: | ---: | ---: | ---: |
| Campus climb | 27.35 s | 29.96 | 307,869 | 32 |
| Library circuit | 9.50 s | 30.00 | 315,692 | 34 |

The browser replay checked jumping, course completion and restart, persistence of a best time after reload, character changes, all three camera modes, zoom, quality controls, 12× movement, returning to 1×, map list and pin travel, rejection outside campus and custom travel to the field.

## Touch and simulation

An 844 × 390 emulated touchscreen exercised the stick and run toggle, selection of all characters, camera and quality changes, speed settings, map controls and travel to the library. The two movement samples each reported 30 fps. Device thermals, sustained mobile performance and physical touch accuracy remain unverified.

The controller tests traversed both courses at 2.8, 5.7 and 68.4 m/s, checked 13 destinations, tested invalid landings and maximum-speed wall collision, and walked all seven north steps of Administration. Geometry tests check finite vertices and colours at three detail levels. These checks cover gameplay and geometry integrity. Architectural fidelity was assessed separately through the [prototype review](REFERENCES.md).
