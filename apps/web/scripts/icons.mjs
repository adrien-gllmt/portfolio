import fs from 'node:fs';
import sharp from 'sharp';

// marigold-400, Day's logo: these files can't follow the colour scheme, and it reads on light and dark
const LOGO = '#f6ad3b';
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
const svg = fs.readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const logo = Buffer.from(
  svg.replace(/<style>[\s\S]*?<\/style>/, '').replace(/fill="#[0-9A-Fa-f]{6}"/, `fill="${LOGO}"`),
);

const icon = (size, margin = 0) =>
  sharp(logo, { density: 600 })
    .resize({ width: size - 2 * margin, height: size - 2 * margin, fit: 'contain', background: CLEAR })
    .extend({ top: margin, right: margin, bottom: margin, left: margin, background: CLEAR })
    .png({ compressionLevel: 9 })
    .toBuffer();

const out = (name) => new URL(`../public/${name}`, import.meta.url);
// iOS puts it on a black tile with rounded corners, so the logo stays clear of the edges
fs.writeFileSync(out('apple-touch-icon.png'), await icon(180, 30));
fs.writeFileSync(out('icon-192.png'), await icon(192));
fs.writeFileSync(out('icon-512.png'), await icon(512));

const sizes = [16, 32];
const pngs = await Promise.all(sizes.map((size) => icon(size)));
const header = Buffer.alloc(6 + 16 * pngs.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(pngs.length, 4);
let offset = header.length;
pngs.forEach((png, i) => {
  const at = 6 + 16 * i;
  header.writeUInt8(sizes[i], at);
  header.writeUInt8(sizes[i], at + 1);
  header.writeUInt16LE(1, at + 4); // colour planes
  header.writeUInt16LE(32, at + 6); // bits per pixel
  header.writeUInt32LE(png.length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += png.length;
});
fs.writeFileSync(out('favicon.ico'), Buffer.concat([header, ...pngs]));
console.log('icons written');
