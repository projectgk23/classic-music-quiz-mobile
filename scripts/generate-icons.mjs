import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT_DIR = path.resolve(import.meta.dirname, '..', 'public', 'icons');
fs.mkdirSync(OUT_DIR, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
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

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderIcon(size, maskable = false) {
  const buf = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.72 : 0.88;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;

      // Rich classic navy-blue gradient background
      const t = Math.min(1, Math.max(0, (u * 0.4 + v * 0.85)));
      let r = Math.round(14 + (0 - 14) * t + (18 * (1 - t)));
      let g = Math.round(62 + (95 - 62) * (1 - t) + 16);
      let b = Math.round(140 + (195 - 140) * (1 - t));
      let a = 255;

      // Rounded rect mask for standard icon
      if (!maskable) {
        const rad = 0.22;
        const dx = Math.max(rad - u, 0, u - (1 - rad));
        const dy = Math.max(rad - v, 0, v - (1 - rad));
        const dist = Math.hypot(dx, dy);
        if (dist > rad) {
          a = 0;
        }
      }

      // Normalized coordinates centered at (0.5, 0.5)
      const cx = (u - 0.5) / scale;
      const cy = (v - 0.5) / scale;

      // Subtle concentric golden vinyl/staff ring
      const ringDist = Math.hypot(cx, cy);
      if (ringDist > 0.37 && ringDist < 0.405) {
        r = 212;
        g = 175;
        b = 85;
      }

      // Beamed eighth note (♫) geometry in crisp warm white/gold
      const inLeftHead = Math.hypot((cx + 0.145) / 0.105, (cy - 0.21) / 0.08) <= 1.0;
      const inRightHead = Math.hypot((cx - 0.145) / 0.105, (cy - 0.15) / 0.08) <= 1.0;
      const inLeftStem = cx >= -0.08 && cx <= -0.035 && cy >= -0.23 && cy <= 0.21;
      const inRightStem = cx >= 0.205 && cx <= 0.25 && cy >= -0.28 && cy <= 0.15;

      // Slanted top beam connecting stems
      const beamTopY = -0.22 - (cx + 0.08) * 0.18;
      const inBeam =
        cx >= -0.08 && cx <= 0.25 && cy >= beamTopY - 0.065 && cy <= beamTopY + 0.015;
      const inBeam2 =
        cx >= -0.08 && cx <= 0.25 && cy >= beamTopY + 0.045 && cy <= beamTopY + 0.105;

      if (inLeftHead || inRightHead || inLeftStem || inRightStem || inBeam || inBeam2) {
        r = 252;
        g = 249;
        b = 242;
      }

      const idx = (y * size + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }
  return encodePng(size, size, buf);
}

fs.writeFileSync(path.join(OUT_DIR, 'icon-192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(OUT_DIR, 'icon-512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(OUT_DIR, 'icon-maskable-512.png'), renderIcon(512, true));
console.log('Generated PWA icons in public/icons/');
