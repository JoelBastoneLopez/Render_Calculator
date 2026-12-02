import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

const SIZES = [16, 32, 48, 128, 192, 512];
const OUT_DIRS = ['public-web/icons', 'public-ext/icons'];

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter type 0
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  const out = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return out + inside - r;
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  const srcA = Math.min(1, Math.max(0, a));
  const dstA = buf[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * srcA + buf[idx] * dstA * (1 - srcA)) / outA);
  buf[idx + 1] = Math.round((g * srcA + buf[idx + 1] * dstA * (1 - srcA)) / outA);
  buf[idx + 2] = Math.round((b * srcA + buf[idx + 2] * dstA * (1 - srcA)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function coverage(sd, pxSize) {
  const half = pxSize * 0.75;
  return Math.min(1, Math.max(0, 0.5 - sd / (2 * half)));
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const pxSize = 1 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const idx = (y * size + x) * 4;

      // Subtle atmospheric backdrop squircle for large icons, transparent outside calculator for compact
      const bgSd = sdRoundedBox(u, v, 0.5, 0.5, 0.46, 0.46, 0.14);
      const bgCov = coverage(bgSd, pxSize);
      if (bgCov > 0) {
        const bgR = Math.round(145 - v * 16);
        const bgG = Math.round(176 - v * 14);
        const bgB = Math.round(189 - v * 12);
        blendPixel(rgba, idx, bgR, bgG, bgB, bgCov);
      }

      // Pine calculator chassis
      const bodySd = sdRoundedBox(u, v, 0.5, 0.5, 0.30, 0.40, 0.085);
      const bodyCov = coverage(bodySd, pxSize);
      if (bodyCov > 0) {
        const highlight = Math.max(0, 1 - (v - 0.12) * 3.5) * 18;
        blendPixel(rgba, idx, 24 + highlight, 71 + highlight, 51 + highlight, bodyCov);
      }

      // Top specular rim inside chassis
      if (bodyCov > 0 && v > 0.10 && v < 0.14) {
        const rimCov = bodyCov * 0.28;
        blendPixel(rgba, idx, 255, 255, 255, rimCov);
      }

      // Warm olive-sand LCD screen
      const lcdSd = sdRoundedBox(u, v, 0.5, 0.25, 0.22, 0.075, 0.025);
      const lcdCov = coverage(lcdSd, pxSize);
      if (lcdCov > 0) {
        const shine = u + v < 0.72 ? 10 : 0;
        blendPixel(rgba, idx, 154 + shine, 149 + shine, 123 + shine, lcdCov);
      }

      // LCD segment digit hint (right-aligned dark ink)
      const segSd = sdRoundedBox(u, v, 0.64, 0.25, 0.032, 0.038, 0.008);
      const segCov = coverage(segSd, pxSize);
      if (segCov > 0 && lcdCov > 0) {
        blendPixel(rgba, idx, 23, 28, 24, segCov * 0.85);
      }

      // Signal Orange ON/AC pill key
      const orangeSd = sdRoundedBox(u, v, 0.34, 0.40, 0.06, 0.032, 0.032);
      const orangeCov = coverage(orangeSd, pxSize);
      if (orangeCov > 0) {
        blendPixel(rgba, idx, 242, 106, 33, orangeCov);
      }

      // Secondary top pills
      for (const cx of [0.50, 0.66]) {
        const pillSd = sdRoundedBox(u, v, cx, 0.40, 0.055, 0.032, 0.032);
        const cov = coverage(pillSd, pxSize);
        if (cov > 0) blendPixel(rgba, idx, 43, 100, 75, cov);
      }

      // 3x3 tactile circular keypad
      const cols = [0.34, 0.50, 0.66];
      const rows = [0.53, 0.65, 0.77];
      for (const ry of rows) {
        for (const cx of cols) {
          const dist = Math.hypot(u - cx, v - ry) - 0.048;
          const cov = coverage(dist, pxSize);
          if (cov > 0) blendPixel(rgba, idx, 43, 100, 75, cov);
        }
      }
    }
  }

  return encodePng(size, size, rgba);
}

for (const dir of OUT_DIRS) {
  mkdirSync(resolve(process.cwd(), dir), { recursive: true });
}

for (const size of SIZES) {
  const png = renderIcon(size);
  for (const dir of OUT_DIRS) {
    const outPath = resolve(process.cwd(), dir, `icon-${size}.png`);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, png);
  }
}

console.log(`Generated ${SIZES.length} icon sizes into ${OUT_DIRS.join(' & ')}`);
