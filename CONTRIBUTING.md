# Contributing to KUVerse

Fork the repository, create a focused branch from main and use Node 22.18+.
Run `npm ci` and `npm run dev`. Start with [HANDOFF.md](HANDOFF.md) to locate the subsystem.

## Campus changes

- Include a map pin and the viewing direction in a location report. A screenshot from ground level helps distinguish elevation errors from camera perspective.
- Edit survey traces in `scripts/import.mjs`. Run `npm run import` and review the generated diff. Keep visual geometry, support heights, camera collisions and travel destinations aligned.
- For new artwork, document the source, rights, modifications and attribution in `public/NOTICES.txt`. Only contribute files you can redistribute. Keep raw downloads and private reference material out of Git.
- Preserve the dog spawn, both timed routes, free roam and touch controls.

## Before a pull request

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`.
Use `npm run replay` with Chromium installed. Set KUVERSE_BROWSER to the executable if needed. Check the offline file with networking disabled for changes to assets or loading.

Describe the change, tests, remaining limitations and any new dependencies. Include before and after screenshots for visual work and compare frame times on the same device. Changes merged to main deploy automatically.

Contribute original code under the [MIT license](LICENSE). Third-party materials retain their own terms.
