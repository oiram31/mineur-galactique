// Génère les icônes PNG (192, 512, Apple 180) sans dépendance : astéroïde sur fond étoilé.
// Usage : node tools/icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) raw.set(pixel(x / size, y / size), y * (size * 4 + 1) + 1 + x * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const craters = [[0.42, 0.45, 0.07], [0.6, 0.58, 0.05], [0.5, 0.66, 0.04], [0.58, 0.38, 0.035]];
const starsList = Array.from({ length: 40 }, (_, k) => [((k * 37) % 100) / 100, ((k * 61) % 100) / 100]);
function pixel(u, v) {
  const dx = u - 0.5, dy = v - 0.5, d = Math.hypot(dx, dy);
  const wobble = 0.3 + 0.02 * Math.sin(Math.atan2(dy, dx) * 7);
  if (d < wobble) {
    // astéroïde gris-bleu, éclairé en haut à gauche
    const light = 1 - Math.hypot(u - 0.38, v - 0.36) * 1.6;
    let r = 120 + light * 90, g = 125 + light * 85, b = 150 + light * 80;
    for (const [cx, cy, cr] of craters) if (Math.hypot(u - cx, v - cy) < cr) { r *= 0.7; g *= 0.7; b *= 0.72; }
    return [r, g, b, 255].map(x => Math.max(0, Math.min(255, x)));
  }
  // anneau doré (orbite des drones)
  const ring = Math.abs(Math.hypot(dx, dy * 2.6) - 0.42);
  if (ring < 0.012 && !(dy < 0 && d < 0.32)) return [255, 201, 74, 255];
  for (const [sx, sy] of starsList) if (Math.hypot(u - sx, v - sy) < 0.006) return [255, 255, 255, 255];
  const t = d * 1.4;
  return [11 + 30 * (1 - t), 11 + 10 * (1 - t), 30 + 50 * (1 - t), 255].map(x => Math.max(0, x));
}

for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(new URL(`../icons/${name}`, import.meta.url), png(size, pixel));
}
console.log('Icônes générées dans icons/');
