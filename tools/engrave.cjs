// Turn a photo into a line-engraving portrait in an oval frame (ink on cream).
// args: playwrightDir chromePath photo out.png cropX cropY cropW cropH
const { chromium } = require(process.argv[2] + '/node_modules/playwright');
const fs = require('fs');
const [, , pw, exe, photo, outPng, cx, cy, cw, ch, mouthArg] = process.argv;
const MOUTH_IN = (mouthArg || '0.51,0.555,0.11,0.035').split(',').map(Number);
const SEP_IN = Number(process.argv[11] || 0.06);
// optional: FADE = JSON polygon [[x,y],...] in crop fractions that is pushed to the background; GAMMA = tone curve
const FADE_IN = process.env.FADE ? JSON.parse(process.env.FADE) : null;
const GAMMA_IN = Number(process.env.GAMMA || 1.55);
(async () => {
  const b = await chromium.launch({ executablePath: exe });
  const p = await b.newPage();
  await p.setContent('<canvas></canvas>');
  const url = await p.evaluate(async ({ src, crop, MOUTH, SEP, FADE, GAMMA }) => {
    const img = new Image(); img.src = src; await img.decode();
    const [X0, Y0, CW, CH] = crop;
    const S = 2;                                   // output scale
    const W = CW * S, H = CH * S;
    // 1. greyscale, slightly blurred source at output size
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.filter = 'grayscale(1) blur(1.4px)';
    x.drawImage(img, X0, Y0, CW, CH, 0, 0, W, H);
    const g = x.getImageData(0, 0, W, H).data;
    // sharp copy (no blur) used only for the mouth
    x.filter = 'grayscale(1)';
    x.drawImage(img, X0, Y0, CW, CH, 0, 0, W, H);
    const sharpRaw = x.getImageData(0, 0, W, H).data;
    const lum = new Float32Array(W * H);
    let lo = 255, hi = 0;
    for (let i = 0; i < W * H; i++) { const v = g[i * 4]; lum[i] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
    // 2. subject weighting: keep the head + shoulders strong, fade the busy background
    const head = { x: W * 0.5, y: H * 0.33, rx: W * 0.30, ry: H * 0.30 };
    // histogram-equalise using the face area only, so a night photo still shows the features
    const face = { x: W * 0.5, y: H * 0.44, rx: W * 0.17, ry: H * 0.17 };
    const hist = new Float64Array(256); let n = 0;
    for (let py = 0; py < H; py += 2) for (let px = 0; px < W; px += 2) if (((px - face.x) / face.rx) ** 2 + ((py - face.y) / face.ry) ** 2 < 1) { hist[Math.round(lum[py * W + px])]++; n++; }
    const cdf = new Float64Array(256); let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; cdf[v] = acc / n; }
    for (let i = 0; i < W * H; i++) lum[i] = cdf[Math.round(lum[i])] * 255;
    lo = 0; hi = 255;
    // edge strength (Sobel) to ink the main contours: jaw, glasses, eyes, nose, mouth
    const edge = new Float32Array(W * H);
    for (let py = 1; py < H - 1; py++) for (let px = 1; px < W - 1; px++) {
      const L = (dx, dy) => lum[(py + dy) * W + px + dx];
      const gx = -L(-1,-1) - 2*L(-1,0) - L(-1,1) + L(1,-1) + 2*L(1,0) + L(1,1);
      const gy = -L(-1,-1) - 2*L(0,-1) - L(1,-1) + L(-1,1) + 2*L(0,1) + L(1,1);
      edge[py * W + px] = Math.hypot(gx, gy);
    }
    const body = { x: W * 0.5, y: H * 0.95, rx: W * 0.55, ry: H * 0.40 };
    // point-in-polygon for the fade area (busy background next to the subject)
    // FADE may be one polygon or a list of polygons
    const polys = FADE ? (typeof FADE[0][0] === 'number' ? [FADE] : FADE).map(pg => pg.map(([a, b]) => [a * W, b * H])) : [];
    const inPoly = (poly, px, py) => { let ins = false;
      for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) { const [xa, ya] = poly[a], [xb, yb] = poly[b];
        if ((ya > py) !== (yb > py) && px < (xb - xa) * (py - ya) / (yb - ya) + xa) ins = !ins; } return ins; };
    const inFade = (px, py) => polys.some(pg => inPoly(pg, px, py));
    const inE = (e, px, py) => ((px - e.x) / e.rx) ** 2 + ((py - e.y) / e.ry) ** 2;
    // mouth: local contrast stretch on the sharp copy
    const mouth = { x: W * MOUTH[0], y: H * MOUTH[1], rx: W * MOUTH[2], ry: H * MOUTH[3] };
    const inMouth = (px, py) => ((px - mouth.x) / mouth.rx) ** 2 + ((py - mouth.y) / mouth.ry) ** 2;
    let mlo = 255, mhi = 0;
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) if (inMouth(px, py) < 1) { const v = sharpRaw[(py * W + px) * 4]; if (v < mlo) mlo = v; if (v > mhi) mhi = v; }
    // 3. oval frame
    const ov = { x: W / 2, y: H / 2, rx: W * 0.46, ry: H * 0.46 };
    const out = x.createImageData(W, H), d = out.data;
    const paper = [237, 227, 204], ink = [29, 26, 22];
    const s = 5.5;                                   // line spacing (px at output scale)
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const i = py * W + px, o = i * 4;
      const r = inE(ov, px, py);
      let dark = 0;
      if (r < 1) {
        let t = 1 - (lum[i] - lo) / (hi - lo);     // 0 light .. 1 dark
        t = Math.pow(t, GAMMA);
        let w = Math.min(1, Math.max(0, 1.6 - Math.min(inE(head, px, py), inE(body, px, py)) * 0.9));
        const faded = inFade(px, py);
        if (faded) { w = 0; t = Math.min(t, 0.35) * 0.5; }
        t *= 0.25 + 0.75 * w;                       // background fades
        t *= Math.min(1, (1 - r) * 6);              // soft vignette at the oval edge
        // engraved lines: gently waving horizontal lines plus a crossing set in the darkest areas
        const yy = py + 3.2 * Math.sin(px / 38 + py / 210);
        const v1 = Math.abs(((yy % s) + s) % s / s - 0.5) * 2;           // 0 at line centre .. 1 between
        let line = v1 < t * 1.05 ? 1 : 0;
        if (t > 0.62) { const zz = (px + py) * 0.7071; const v2 = Math.abs(((zz % s) + s) % s / s - 0.5) * 2; if (v2 < (t - 0.62) * 1.6) line = 1; }
        // ink strong contours inside the subject (head + shoulders) only
        if (w > 0.55 && edge[i] > 260) line = 1;
        // mouth: teeth stay clean paper, gaps/gums/lips are solid ink, with a soft blend at the edge
        const mr = inMouth(px, py);
        if (mr < 1) {
          const mv = (sharpRaw[i * 4] - mlo) / Math.max(1, mhi - mlo);   // 0 dark .. 1 bright
          // very dark (gaps between teeth, mouth corners) = solid ink; mid tones = dense engraving lines;
          // bright teeth = clean paper
          const blend = Math.min(1, (1 - mr) * 2.5);
          if (blend > 0.5) {
            if (mv < 0.22) line = 1;
            else if (mv < 0.5) { const yy2 = py; const v3 = Math.abs(((yy2 % 3) + 3) % 3 / 3 - 0.5) * 2; line = v3 < (0.5 - mv) * 3 ? 1 : 0; }
            else {
              // faint tooth separations: a thin, broken line where the sharp copy dips darker than
              // the teeth either side (a horizontal local minimum)
              const sv = k => sharpRaw[(py * W + px + k) * 4];
              const c0 = sv(0), dip = (sv(-5) + sv(5)) / 2 - c0;
              line = (dip > (mhi - mlo) * SEP && c0 <= sv(-1) && c0 <= sv(1) && py % 3 !== 0) ? 1 : 0;
            }
          }
        }
        dark = line;
      }
      // frame rings
      const ring = Math.abs(Math.sqrt(r) - 1.0);
      const ring2 = Math.abs(Math.sqrt(r) - 1.035);
      if (ring < 0.004 || ring2 < 0.0022) dark = 1;
      const col = dark ? ink : paper;
      d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
    x.filter = 'none';
    x.putImageData(out, 0, 0);
    return c.toDataURL('image/png');
  }, { src: 'data:image/jpeg;base64,' + fs.readFileSync(photo).toString('base64'), crop: [cx, cy, cw, ch].map(Number), MOUTH: MOUTH_IN, SEP: SEP_IN, FADE: FADE_IN, GAMMA: GAMMA_IN });
  fs.writeFileSync(outPng, Buffer.from(url.split(',')[1], 'base64'));
  await b.close();
})();
