import { deflateSync } from 'node:zlib';
import { writeFile } from 'node:fs/promises';

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type), len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([len, name, data, crc]);
}
function inside(x, y, points) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i], [c, d] = points[j];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit;
  }
  return hit;
}
function distance(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
export async function makeIcons(dir) {
  const hex = [[50,10],[84,29],[84,69],[50,90],[16,70],[16,30]];
  const f = [[35,72],[35,29],[68,29],[68,36],[43,36],[43,46],[64,46],[64,53],[43,53],[43,72]];
  for (const size of [192, 512]) {
    const pixels = Buffer.alloc((size * 4 + 1) * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const px = x * 100 / size, py = y * 100 / size;
      const edge = hex.some((a, i) => distance(px, py, a, hex[(i + 1) % hex.length]) < 1.5);
      const bright = edge || inside(px, py, f);
      const at = y * (size * 4 + 1) + 1 + x * 4;
      pixels.set(bright ? [Math.round(157 - py * .6), Math.round(245 - py * .8), 245, 255] : [20, 35, 56, 255], at);
    }
    const header = Buffer.alloc(13); header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4);
    header[8] = 8; header[9] = 6;
    const png = Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
      chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
    await writeFile(dir + '/icon-' + size + '.png', png);
  }
}
