// Renders the door picture of the home page: a still of the Study's hero, cut to
// DOOR_CROP (lib/home/door.ts), and the whole hero frame for the walk in
// (components/chrome/passage.ts). No browser: the room's own SVG components are turned
// into markup and drawn by sharp. Run it again after a change to RoomArt.tsx,
// WorldArt.tsx (the envelope), Mero or the portrait.
//
//   node tools/render-door.cjs            writes assets/room/door-{840,300}.{avif,webp} and hero-1920.avif
//   node tools/render-door.cjs out.png    also writes a large PNG to look at
//
// Left out on purpose: the handwritten notes and floating code words (web fonts, live
// HTML in the Study, unreadable at this size).
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
// sharp comes with Next (pnpm keeps it out of node_modules/), so ask from there
const sharp = Module.createRequire(require.resolve("next/package.json", { paths: [root] }))("sharp");

/* ---------- load the .ts / .tsx sources ---------- */
for (const ext of [".ts", ".tsx"]) {
  Module._extensions[ext] = (mod, file) =>
    mod._compile(
      ts.transpileModule(fs.readFileSync(file, "utf8"), {
        fileName: file,
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
          esModuleInterop: true,
        },
      }).outputText,
      file,
    );
}
const resolve = Module._resolveFilename;
Module._resolveFilename = function (id, ...rest) {
  return resolve.call(this, id.startsWith("@/") ? path.join(root, id.slice(2)) : id, ...rest);
};

const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { ROOM, RoomFrameArt, RoomFront } = require("../components/room/RoomArt.tsx");
const { WorldDefs } = require("../components/room/WorldArt.tsx");
const { FRAME } = require("../lib/room/world.ts");
const { DOOR_CROP, DOOR_SIZES } = require("../lib/home/door.ts");

const inner = (component) =>
  renderToStaticMarkup(createElement(component)).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
const picture = (file) =>
  `data:image/png;base64,${fs.readFileSync(path.join(root, "assets", file)).toString("base64")}`;

(async () => {
  const { portrait: P, mero } = ROOM;
  // Mero asleep: the numbers of components/cat/Mero.tsx
  const cat = await sharp(path.join(root, "assets/mero/sleeping.png")).metadata();
  const k = 200 / 466;
  const cw = cat.width * k;
  const ch = cat.height * k;

  const svg = (scale, { x, y, w, h }) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
    width="${w * scale}" height="${h * scale}" viewBox="${x} ${y} ${w} ${h}">
    ${inner(WorldDefs)}
    <defs>
      <clipPath id="d-oval"><ellipse cx="${P.cx}" cy="${P.cy}" rx="${P.w / 2}" ry="${P.h / 2}"/></clipPath>
      <linearGradient id="d-shade"><stop offset="0" stop-color="#0D1326" stop-opacity=".42"/><stop offset=".55" stop-color="#0D1326" stop-opacity=".08"/><stop offset="1" stop-color="#0D1326" stop-opacity="0"/></linearGradient>
      <radialGradient id="d-warm" cx="1" cy=".7" r="1"><stop offset="0" stop-color="#F6C566" stop-opacity=".16"/><stop offset=".6" stop-color="#F6C566" stop-opacity="0"/></radialGradient>
    </defs>
    ${inner(RoomFrameArt)}
    <use href="#sc-envelope" x="${-FRAME.x}" y="${-FRAME.y}"/>
    <g clip-path="url(#d-oval)">
      <image href="${picture("art/engraving.png")}" x="${P.cx - P.w / 2}" y="${P.cy - P.h / 2}" width="${P.w}" height="${P.h}" preserveAspectRatio="xMidYMid slice"/>
      <rect x="${P.cx - P.w / 2}" y="${P.cy - P.h / 2}" width="${P.w}" height="${P.h}" fill="url(#d-shade)"/>
      <rect x="${P.cx - P.w / 2}" y="${P.cy - P.h / 2}" width="${P.w}" height="${P.h}" fill="url(#d-warm)"/>
    </g>
    <ellipse cx="${P.cx}" cy="${P.cy}" rx="${P.w / 2}" ry="${P.h / 2}" fill="none" stroke="#1E1813" stroke-width="2"/>
    <ellipse cx="${mero.x - 11}" cy="${mero.y - 2}" rx="107" ry="10" fill="#070B16" fill-opacity=".45"/>
    <image href="${picture("mero/sleeping.png")}" x="${mero.x - cw / 2}" y="${mero.y - ch + 30 * k}" width="${cw}" height="${ch}"/>
    ${inner(RoomFront)}
  </svg>`;

  // drawn large, then scaled down: cleaner thin ink lines
  const master = await sharp(Buffer.from(svg(2.5, DOOR_CROP)), { unlimited: true }).flatten({ background: "#0D1326" }).png().toBuffer();
  if (process.argv[2]) fs.writeFileSync(process.argv[2], master);
  const dir = path.join(root, "assets/room");
  fs.mkdirSync(dir, { recursive: true });
  for (const { width, height } of DOOR_SIZES) {
    const at = sharp(master).resize(width, height, { fit: "fill", kernel: "lanczos3" });
    for (const [ext, img] of [
      ["avif", at.clone().avif({ quality: 58, effort: 7, chromaSubsampling: "4:4:4" })],
      ["webp", at.clone().webp({ quality: 80, effort: 6, smartSubsample: true })],
    ]) {
      const { size } = await img.toFile(path.join(dir, `door-${width}.${ext}`));
      console.log(`door-${width}.${ext}`, `${width}x${height}`, `${(size / 1024).toFixed(1)} KB`);
    }
  }
  // at rest a screen of any shape shows a part of the hero frame, never more (viewFor cover-fits it)
  const hero = await sharp(Buffer.from(svg(2, { x: 0, y: 0, w: FRAME.w, h: FRAME.h })), { unlimited: true })
    .flatten({ background: "#0D1326" })
    .resize(1920, 1200, { kernel: "lanczos3" })
    .avif({ quality: 55, effort: 7, chromaSubsampling: "4:4:4" })
    .toFile(path.join(dir, "hero-1920.avif"));
  console.log("hero-1920.avif", `${(hero.size / 1024).toFixed(1)} KB`);
})();
