// Package the original sheet, the trace and the game in a self-contained local HTML file.
import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
const uri = (path, mime) =>
  "data:" + mime + ";base64," + readFileSync("dist/" + path).toString("base64");
let html = read("index.html").replace(
  "</head>",
  `<link rel="icon" href="${uri("ku.svg", "image/svg+xml")}"></head>`,
);
const js = read(html.match(/src="\/(assets\/[^"]+.js)"/)[1]).replace(
  /<\/script/gi,
  "<\\/script",
);
const css = read(html.match(/href="\/(assets\/[^"]+.css)"/)[1]).replace(
  /url\(\/(assets\/[^)]+woff2)\)/g,
  (_, path) => "url(" + uri(path, "font/woff2") + ")",
);
html = html
  .replace(
    /<script type="module"[^>]+><\/script>/,
    () => '<script type="module">' + js + "</script>",
  )
  .replace(/<link rel="stylesheet"[^>]+>/, () => "<style>" + css + "</style>")
  .replaceAll(
    "/data/topographic.jpg",
    uri("data/topographic.jpg", "image/jpeg"),
  )
  .replaceAll("/data/cover.png", uri("data/cover.png", "image/png"))
  .replace(
    "</body>",
    () =>
      '<script type="application/json" id="campus">' +
      read("data/world.json").replaceAll("<", "\\u003c") +
      "</script></body>",
  );
const notices = read("NOTICES.txt").replaceAll("<", "&lt;");
html = html.replace(
  "</body>",
  () => '<template id="notices"><pre>' + notices + "</pre></template></body>",
);
writeFileSync("dist/Play KUVerse.html", html);
console.log("Offline entry built", Buffer.byteLength(html), "bytes");
