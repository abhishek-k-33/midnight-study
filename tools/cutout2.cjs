// Cut a sheet of rounded yellow tiles (separated by white gaps) into transparent PNGs.
const { chromium } = require(process.argv[2] + '/node_modules/playwright');
const fs = require('fs');
const [, , pw, exe, sheet, outDir, namesCsv, wmTile] = process.argv;
const names = namesCsv.split(',');
(async () => {
  const b = await chromium.launch({ executablePath: exe });
  const p = await b.newPage();
  await p.setContent('<canvas></canvas>');
  const src = 'data:image/png;base64,' + fs.readFileSync(sheet).toString('base64');
  const res = await p.evaluate(async ({ src, names, wmTile }) => {
    const img = new Image(); img.src = src; await img.decode();
    const W = img.width, H = img.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const full = x.getImageData(0, 0, W, H).data;
    const white = i => full[i] > 232 && full[i + 1] > 232 && full[i + 2] > 232;
    const colWhite = X => { let n = 0; for (let Y = 0; Y < H; Y += 3) if (white((Y * W + X) * 4)) n++; return n / (H / 3); };
    const rowWhite = Y => { let n = 0; for (let X = 0; X < W; X += 3) if (white((Y * W + X) * 4)) n++; return n / (W / 3); };
    const spans = (len, f) => { const s = []; let start = -1; for (let i = 0; i < len; i++) { const g = f(i) > 0.8; if (!g && start < 0) start = i; if (g && start >= 0) { if (i - start > 100) s.push([start, i]); start = -1; } } if (start >= 0 && len - start > 100) s.push([start, len]); return s; };
    const xs = spans(W, colWhite), ys = spans(H, rowWhite);
    const out = []; let k = 0;
    for (const [y0, y1] of ys) for (const [x0, x1] of xs) {
      const tw = x1 - x0, th = y1 - y0;
      const tc = document.createElement('canvas'); tc.width = tw; tc.height = th;
      const t = tc.getContext('2d'); t.drawImage(c, x0, y0, tw, th, 0, 0, tw, th);
      const id = t.getImageData(0, 0, tw, th), d = id.data;
      // background colour sampled inside the tile, away from the rounded corner
      const si = (Math.floor(th / 2) * tw + 6) * 4; const BG = [d[si], d[si + 1], d[si + 2]];
      const dd = i => Math.hypot(d[i] - BG[0], d[i + 1] - BG[1], d[i + 2] - BG[2]);
      const isW = i => d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225;
      const removed = new Uint8Array(tw * th); const st = [];
      for (let X = 0; X < tw; X++) st.push(X, (th - 1) * tw + X);
      for (let Y = 0; Y < th; Y++) st.push(Y * tw, Y * tw + tw - 1);
      while (st.length) { const q = st.pop(); if (removed[q]) continue; const i = q * 4; if (!(dd(i) < 70 || isW(i) || (d[i] > 228 && d[i + 1] > 188 && d[i + 2] > 70))) continue; removed[q] = 1;
        const X = q % tw, Y = (q / tw) | 0; if (X > 0) st.push(q - 1); if (X < tw - 1) st.push(q + 1); if (Y > 0) st.push(q - tw); if (Y < th - 1) st.push(q + tw); }
      // remove the AI watermark sparkle (light grey, low saturation) from the bottom-right corner of the named tile
      if (names[k] === wmTile) {
        // mark light-grey watermark pixels in the lower-right area (they only stay grey where they cover the cat)
        const wm = new Uint8Array(tw * th);
        const y0 = Math.floor(th * 0.6), x0 = Math.floor(tw * 0.66);
        for (let Y = y0; Y < th; Y++) for (let X = x0; X < tw; X++) {
          const q = Y * tw + X, i = q * 4; if (removed[q]) continue;
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
          if (mx > 78 && mx - mn < 45) wm[q] = 1;
        }
        // grow the mark by 2px to catch its soft edge
        const grown = wm.slice();
        for (let Y = y0; Y < th; Y++) for (let X = x0; X < tw; X++) if (wm[Y * tw + X])
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = X + dx, yy = Y + dy; if (xx >= 0 && yy >= 0 && xx < tw && yy < th) grown[yy * tw + xx] = 1; }
        // watermark pixels are grey only where they sit on the cat: repaint them as plain fur,
        // with a dark outline where they touch the transparent background
        for (let Y = y0; Y < th; Y++) for (let X = x0; X < tw; X++) {
          const q = Y * tw + X; if (!grown[q] || removed[q]) continue;
          let edge = false;
          for (let dy = -3; dy <= 3 && !edge; dy++) for (let dx = -3; dx <= 3; dx++) { const xx = X + dx, yy = Y + dy; if (xx >= 0 && yy >= 0 && xx < tw && yy < th && removed[yy * tw + xx] && !grown[yy * tw + xx]) { edge = true; break; } }
          const i = q * 4; const col = edge ? [22, 21, 20] : [60, 59, 57];
          d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
        }
      }
      for (let q = 0; q < tw * th; q++) {
        const i = q * 4;
        if (removed[q]) { d[i + 3] = 0; continue; }
        const X = q % tw, Y = (q / tw) | 0; let near = false;
        for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = X + dx, yy = Y + dy; if (xx >= 0 && yy >= 0 && xx < tw && yy < th && removed[yy * tw + xx]) { near = true; break; } }
        if (!near) continue;
        const a = Math.min(1, dd(i) / 150);
        if (a < 1) { for (let ch = 0; ch < 3; ch++) d[i + ch] = Math.max(0, Math.min(255, (d[i + ch] - (1 - a) * BG[ch]) / Math.max(a, 0.05))); d[i + 3] = Math.round(a * 255); }
      }
      t.putImageData(id, 0, 0);
      let minX = tw, minY = th, maxX = 0, maxY = 0;
      for (let Y = 0; Y < th; Y++) for (let X = 0; X < tw; X++) if (d[(Y * tw + X) * 4 + 3] > 20) { if (X < minX) minX = X; if (X > maxX) maxX = X; if (Y < minY) minY = Y; if (Y > maxY) maxY = Y; }
      const m = 14; minX = Math.max(0, minX - m); minY = Math.max(0, minY - m); maxX = Math.min(tw - 1, maxX + m); maxY = Math.min(th - 1, maxY + m);
      const oc = document.createElement('canvas'); oc.width = maxX - minX + 1; oc.height = maxY - minY + 1;
      oc.getContext('2d').drawImage(tc, minX, minY, oc.width, oc.height, 0, 0, oc.width, oc.height);
      out.push({ name: names[k++], w: oc.width, h: oc.height, url: oc.toDataURL('image/png') });
    }
    return { xs, ys, out };
  }, { src, names, wmTile });
  fs.mkdirSync(outDir, { recursive: true });
  for (const r of res.out) fs.writeFileSync(`${outDir}/${r.name}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
  console.log('tiles', JSON.stringify(res.xs), JSON.stringify(res.ys));
  console.log(res.out.map(r => `${r.name} ${r.w}x${r.h}`).join('\n'));
  const cells = res.out.map(r => `<figure><img src="${r.name}.png"><figcaption>${r.name}</figcaption></figure>`).join('');
  fs.writeFileSync(`${outDir}/preview.html`, `<!doctype html><html><head><style>
    body{margin:0;background:radial-gradient(circle at 15% 6%,rgba(242,184,75,.38),rgba(201,128,58,.12) 25%,transparent 55%),linear-gradient(#18203A,#0E1424);width:1600px;height:1500px;font-family:Georgia,serif}
    .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;padding:30px 30px 0}
    figure{margin:0;height:320px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
    img{max-height:270px;max-width:360px;filter:drop-shadow(-2px -1px 0 rgba(242,184,75,.55)) drop-shadow(0 0 14px rgba(242,184,75,.12))}
    figcaption{color:#8B8676;font-size:13px;letter-spacing:2px;text-transform:uppercase;margin-top:8px}
    h1{color:#EDE3CC;font-weight:400;font-size:20px;letter-spacing:2px;margin:24px 30px 0}
  </style></head><body><h1>THE CAT · 16 POSES ON THE NIGHT ROOM (preview)</h1><div class=grid>${cells}</div></body></html>`);
  const pv = await b.newPage({ viewport: { width: 1600, height: 1500 } });
  await pv.goto('file://' + outDir + '/preview.html'); await pv.waitForTimeout(300);
  await pv.screenshot({ path: `${outDir}/preview.png` });
  await b.close();
})();
