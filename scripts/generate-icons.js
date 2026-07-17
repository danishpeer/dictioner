/**
 * Generates PNG icons for the extension from an inline SVG.
 * Run: node scripts/generate-icons.js
 *
 * Uses a canvas-less approach: creates minimal valid PNGs with
 * a purple "D" letter brand icon.
 */

import { writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "public", "icons");
mkdirSync(outDir, { recursive: true });

const sizes = [16, 32, 48, 128];

function createPNG(size) {
  const canvas = [];
  const bg = [108, 92, 231]; // #6c5ce7
  const fg = [255, 255, 255]; // white

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cx = size / 2;
      const cy = size / 2;
      const r = size * 0.45;
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);

      if (dist <= r) {
        const letterLeft = size * 0.3;
        const letterRight = size * 0.62;
        const letterTop = size * 0.22;
        const letterBottom = size * 0.78;
        const barWidth = size * 0.14;
        const curveRadius = size * 0.22;

        const inVerticalBar =
          x >= letterLeft &&
          x <= letterLeft + barWidth &&
          y >= letterTop &&
          y <= letterBottom;

        const curveCenter = { x: letterLeft + barWidth, y: cy };
        const curveDist = Math.sqrt(
          (x - curveCenter.x) ** 2 + (y - curveCenter.y) ** 2,
        );
        const inCurve =
          x >= letterLeft + barWidth &&
          x <= letterRight &&
          curveDist >= curveRadius - barWidth * 0.6 &&
          curveDist <= curveRadius + barWidth * 0.6 &&
          y >= letterTop &&
          y <= letterBottom;

        const inTopBar =
          x >= letterLeft &&
          x <= letterLeft + barWidth + 2 &&
          y >= letterTop &&
          y <= letterTop + barWidth;

        const inBottomBar =
          x >= letterLeft &&
          x <= letterLeft + barWidth + 2 &&
          y >= letterBottom - barWidth &&
          y <= letterBottom;

        if (inVerticalBar || inCurve || inTopBar || inBottomBar) {
          canvas.push(fg[0], fg[1], fg[2], 255);
        } else {
          canvas.push(bg[0], bg[1], bg[2], 255);
        }
      } else {
        canvas.push(0, 0, 0, 0);
      }
    }
  }

  return encodePNG(size, size, canvas);
}

function encodePNG(width, height, rgba) {
  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c = (c >>> 8) ^ crcTable[(c ^ buf[i]) & 0xff];
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[n] = c;
  }

  function adler32(data) {
    let a = 1,
      b = 0;
    for (let i = 0; i < data.length; i++) {
      a = (a + data[i]) % 65521;
      b = (b + a) % 65521;
    }
    return ((b << 16) | a) >>> 0;
  }

  const rawData = [];
  for (let y = 0; y < height; y++) {
    rawData.push(0); // filter none
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      rawData.push(rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]);
    }
  }

  const raw = new Uint8Array(rawData);

  const blockSize = 65535;
  const blocks = Math.ceil(raw.length / blockSize);
  const deflateData = [];

  for (let i = 0; i < blocks; i++) {
    const last = i === blocks - 1;
    const start = i * blockSize;
    const end = Math.min(start + blockSize, raw.length);
    const len = end - start;

    deflateData.push(last ? 0x01 : 0x00);
    deflateData.push(len & 0xff, (len >> 8) & 0xff);
    deflateData.push(~len & 0xff, (~len >> 8) & 0xff);
    for (let j = start; j < end; j++) {
      deflateData.push(raw[j]);
    }
  }

  const adler = adler32(raw);
  const zlibData = [
    0x78,
    0x01,
    ...deflateData,
    (adler >> 24) & 0xff,
    (adler >> 16) & 0xff,
    (adler >> 8) & 0xff,
    adler & 0xff,
  ];

  const chunks = [];

  // Signature
  chunks.push(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  chunks.push(makeChunk("IHDR", ihdr));

  // IDAT
  chunks.push(makeChunk("IDAT", Buffer.from(zlibData)));

  // IEND
  chunks.push(makeChunk("IEND", Buffer.alloc(0)));

  return Buffer.concat(chunks);

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeB = Buffer.from(type, "ascii");
    const body = Buffer.concat([typeB, data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body), 0);
    return Buffer.concat([len, body, crc]);
  }
}

for (const size of sizes) {
  const png = createPNG(size);
  const path = join(outDir, `icon-${size}.png`);
  writeFileSync(path, png);
  console.log(`Generated ${path} (${png.length} bytes)`);
}
