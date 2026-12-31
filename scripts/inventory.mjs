import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";

const [, , out, ...inputs] = process.argv;
mkdirSync(out, { recursive: true });
const rows = ["Model\tTriangles\tSkins\tAnimations"];
function inspect(name, bytes) {
  const glb = bytes.toString("ascii", 0, 4) === "glTF";
  const doc = JSON.parse(
    glb
      ? bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12))
      : bytes.toString(),
  );
  let tris = 0;
  for (const mesh of doc.meshes ?? [])
    for (const p of mesh.primitives) {
      const n = doc.accessors[p.indices ?? p.attributes.POSITION].count;
      tris += (p.mode ?? 4) === 4 ? n / 3 : [5, 6].includes(p.mode) ? n - 2 : 0;
    }
  const clips = doc.animations?.map((a, i) => a.name || "Clip " + i).join(", ");
  rows.push(
    [basename(name), tris, doc.skins?.length ?? 0, clips || "—"].join("\t"),
  );
  writeFileSync(join(out, basename(name)), bytes);
}
for (const file of inputs) {
  if (!file.endsWith(".zip")) {
    inspect(file, readFileSync(file));
    continue;
  }
  const entries = execFileSync("tar", ["-tf", file], {
    encoding: "utf8",
  }).split(/\r?\n/);
  for (const entry of entries.filter((n) => /\.gl(tf|b)$/i.test(n)))
    inspect(
      entry,
      execFileSync("tar", ["-xOf", file, entry], {
        maxBuffer: 64 * 1024 * 1024,
      }),
    );
}
writeFileSync(join(out, "models.tsv"), "\ufeff" + rows.join("\n") + "\n");
console.table(rows.slice(1).map((r) => r.split("\t").slice(0, 3)));
