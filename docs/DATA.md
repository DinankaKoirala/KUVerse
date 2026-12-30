# Campus data

The supplied TOPOGRAPHICMAP.pdf is the layout reference. A JPEG rendering of the full sheet sits under the map overlay. scripts/import.mjs contains the manually traced page coordinates, with an origin at (745, 740) on a 1600 px wide rendering and 2.156 pixels per metre from the 100 m grid. Positive x runs east, positive z south. public/data/provenance.json records registration and the source PDF digest.

The trace contains 45 building footprints, 172 road and path segments, and 22 land-cover areas. The two hostel courts are holes in the building polygons. The mapped amphitheatre centre and lower garden water point are separate. Minor structures, widths and boundary corners are estimates at this resolution. Names for destinations describe nearby landmarks and do not establish official entrances.

Run `npm.cmd run import` to rebuild world.json and provenance.json from the trace. To re-render the map JPEG from the supplied matching PDF, install Poppler with pdftoppm on PATH and run the following.

```powershell
npm.cmd run import -- "$HOME\Downloads\TOPOGRAPHICMAP.pdf"
```

The importer checks the original digest before rendering. It does not rewrite the PDF. A different survey would need new registration and tracing.

Generalized contour samples in src/terrain.ts form a 2.5 m terrain grid, graded for building pads, the pitch, the courts and the library terrace. Model heights, repeated façade details, tree locations and stairs are interpretations. The two drone surveys and [selected photographs](REFERENCES.md) provided visual context. No off-campus environment or network map is loaded.
