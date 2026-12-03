// Normalizes the mushroom sprites from the provided asset pack.
//
// The source PNGs were sliced from one sprite atlas with an offset grid, so
// most stages contain a sliver of the neighbouring sprite on one edge and are
// missing a sliver of their own art on the other. This script re-assembles the
// atlas, separates sprites by connected artwork (not by grid cell), and places
// every sprite on an identical canvas: same scale, horizontally centred on its
// visible artwork, bottom-aligned to a shared baseline. No pixels are redrawn.
//
// Usage: node scripts/normalize-sprites.mjs <source fungi dir> <output fungi dir>
// (source = the `fungi/` folder from attack-on-fungi-nightfall-25-assets.zip, with its
// species folders named by the current species IDs in `lib/assets.ts`)

import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const [srcDir, outDir] = process.argv.slice(2);
if (!srcDir || !outDir) {
  console.error("Usage: node scripts/normalize-sprites.mjs <source fungi dir> <output fungi dir>");
  process.exit(1);
}

const CELL = 512;
const OUT = 512;
const ALPHA_MIN = 10; // pixels at or below this alpha are invisible noise
const PAD = 0.03; // canvas padding on each side, as a fraction of canvas size

// Row order matters only where art crosses rows: duskwing sits directly above moonveil.
const ROWS = ["embercap", "hollowpuff", "hexlings", "duskwing", "moonveil"];
const STAGES = ["0-spore.png", "1-bud.png", "2-young.png", "3-mature.png"];

const W = CELL * STAGES.length;
const H = CELL * ROWS.length;
const atlas = new Uint8ClampedArray(W * H * 4);

for (let r = 0; r < ROWS.length; r++) {
  for (let c = 0; c < STAGES.length; c++) {
    const file = path.join(srcDir, ROWS[r], STAGES[c]);
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (info.width !== CELL || info.height !== CELL) throw new Error(`${file}: unexpected size`);
    for (let y = 0; y < CELL; y++) {
      const src = y * CELL * 4;
      const dst = ((r * CELL + y) * W + c * CELL) * 4;
      atlas.set(data.subarray(src, src + CELL * 4), dst);
    }
  }
}

// Label 8-connected components of visible pixels.
const labels = new Int32Array(W * H).fill(-1);
const stack = new Int32Array(W * H);
const components = []; // { pixels: number[] }
for (let start = 0; start < W * H; start++) {
  if (labels[start] !== -1 || atlas[start * 4 + 3] <= ALPHA_MIN) continue;
  const id = components.length;
  const pixels = [];
  let top = 0;
  stack[top++] = start;
  labels[start] = id;
  while (top > 0) {
    const p = stack[--top];
    pixels.push(p);
    const x = p % W;
    const y = (p - x) / W;
    for (let dy = -1; dy <= 1; dy++) {
      const ny = y + dy;
      if (ny < 0 || ny >= H) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        if (nx < 0 || nx >= W) continue;
        const q = ny * W + nx;
        if (labels[q] === -1 && atlas[q * 4 + 3] > ALPHA_MIN) {
          labels[q] = id;
          stack[top++] = q;
        }
      }
    }
  }
  let maxAlpha = 0;
  for (const p of pixels) maxAlpha = Math.max(maxAlpha, atlas[p * 4 + 3]);
  // Skip near-invisible specks (the largest in the pack is 16px at alpha 20/255);
  // left in, they skew the bounding box used for centring.
  if (pixels.length < 50 || maxAlpha < 32) continue;
  components.push({ pixels });
}

// Assign each component to the grid cell holding most of its pixels.
const sprites = ROWS.flatMap((species, r) => STAGES.map((stage, c) => ({ species, stage, r, c, pixels: [] })));
for (const comp of components) {
  const counts = new Map();
  for (const p of comp.pixels) {
    const x = p % W;
    const y = (p - x) / W;
    const cell = Math.floor(y / CELL) * STAGES.length + Math.floor(x / CELL);
    counts.set(cell, (counts.get(cell) ?? 0) + 1);
  }
  const cell = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  for (const p of comp.pixels) sprites[cell].pixels.push(p);
}

for (const s of sprites) {
  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (const p of s.pixels) {
    const x = p % W;
    const y = (p - x) / W;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  Object.assign(s, { minX, minY, maxX, maxY, w: maxX - minX + 1, h: maxY - minY + 1 });
}

// One shared canvas size so every sprite keeps the same scale.
const largest = Math.max(...sprites.map((s) => Math.max(s.w, s.h)));
const C = Math.ceil(largest / (1 - 2 * PAD));
const padPx = Math.round(C * PAD);

for (const s of sprites) {
  const canvas = new Uint8ClampedArray(C * C * 4);
  const offX = Math.round(C / 2 - (s.minX + s.maxX + 1) / 2);
  const offY = C - padPx - 1 - s.maxY;
  for (const p of s.pixels) {
    const x = p % W;
    const y = (p - x) / W;
    const dst = ((y + offY) * C + (x + offX)) * 4;
    canvas.set(atlas.subarray(p * 4, p * 4 + 4), dst);
  }
  const outFile = path.join(outDir, s.species, s.stage);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  await sharp(Buffer.from(canvas.buffer), { raw: { width: C, height: C, channels: 4 } })
    .resize(OUT, OUT, { kernel: "lanczos3" })
    .png({ compressionLevel: 9 })
    .toFile(outFile);
  console.log(`${s.species}/${s.stage}  art ${s.w}x${s.h}`);
}
console.log(`canvas ${C}px -> ${OUT}px, ${components.length} components`);
