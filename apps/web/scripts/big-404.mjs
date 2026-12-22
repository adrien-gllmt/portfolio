import fs from 'node:fs';
import { createRequire } from 'node:module';
import zlib from 'node:zlib';

const require = createRequire(import.meta.url);
const FONT = require.resolve(
  '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-700-normal.woff',
);
const OUT = new URL('../src/lib/big-404-outlines.ts', import.meta.url);

const TRACK = -40; // between the digits, in font units (1000 to the em): tighter at this size
const TOP = 680;
// The whole counter, in font units (y up): the font's bottom-left and top-right quarters and their mirrors
const COUNTER = [
  [330, 94, 1],
  [373, 94, 0],
  [435, 143, 0],
  [468, 250, 0],
  [468, 335, 1],
  [468, 382, 0],
  [454, 467, 0],
  [422, 535, 0],
  [369, 575, 0],
  [330, 575, 1],
  [291, 575, 0],
  [238, 535, 0],
  [206, 467, 0],
  [192, 382, 0],
  [192, 335, 1],
  [192, 250, 0],
  [225, 143, 0],
  [287, 94, 0],
];
// The font's own points that COUNTER repeats: if one is gone, the zero has changed
const KEPT = [
  [192, 250, 0],
  [225, 143, 0],
  [287, 94, 0],
  [468, 382, 0],
  [454, 467, 0],
  [422, 535, 0],
  [369, 575, 0],
];

function readTables(buf) {
  if (buf.toString('latin1', 0, 4) !== 'wOFF') throw new Error(`${FONT} is not a WOFF 1.0 file`);
  const tables = {};
  for (let i = 0; i < buf.readUInt16BE(12); i++) {
    const at = 44 + i * 20;
    const [offset, stored, length] = [buf.readUInt32BE(at + 4), buf.readUInt32BE(at + 8), buf.readUInt32BE(at + 12)];
    const raw = buf.subarray(offset, offset + stored);
    tables[buf.toString('latin1', at, at + 4)] = stored < length ? zlib.inflateSync(raw) : raw;
  }
  return tables;
}

function glyphIndex(cmap, code) {
  let sub = null;
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const off = cmap.readUInt32BE(8 + i * 8);
    const format = cmap.readUInt16BE(off);
    if (format === 12 || (format === 4 && !sub)) sub = { format, off };
  }
  if (!sub) throw new Error('the font has no Unicode cmap');
  const { format, off } = sub;
  if (format === 12) {
    for (let i = 0; i < cmap.readUInt32BE(off + 12); i++) {
      const at = off + 16 + i * 12;
      const [start, end] = [cmap.readUInt32BE(at), cmap.readUInt32BE(at + 4)];
      if (code >= start && code <= end) return cmap.readUInt32BE(at + 8) + code - start;
    }
    return 0;
  }
  const segX2 = cmap.readUInt16BE(off + 6);
  for (let s = 0; s < segX2 / 2; s++) {
    if (code > cmap.readUInt16BE(off + 14 + 2 * s)) continue;
    const start = cmap.readUInt16BE(off + 16 + segX2 + 2 * s);
    if (code < start) return 0;
    const delta = cmap.readInt16BE(off + 16 + 2 * segX2 + 2 * s);
    const rangeAt = off + 16 + 3 * segX2 + 2 * s;
    const range = cmap.readUInt16BE(rangeAt);
    if (!range) return (code + delta) & 0xffff;
    const g = cmap.readUInt16BE(rangeAt + range + 2 * (code - start));
    return g ? (g + delta) & 0xffff : 0;
  }
  return 0;
}

function contoursOf(font, gid) {
  const [start, end] = [font.loca[gid], font.loca[gid + 1]];
  if (start === end) return [];
  const g = font.glyf.subarray(start, end);
  const count = g.readInt16BE(0);
  if (count < 0) {
    // composite: components moved, never scaled (a scale would need more than an offset)
    const out = [];
    let p = 10;
    let flags;
    do {
      flags = g.readUInt16BE(p);
      const sub = g.readUInt16BE(p + 2);
      p += 4;
      const words = flags & 1;
      const [dx, dy] = words ? [g.readInt16BE(p), g.readInt16BE(p + 2)] : [g.readInt8(p), g.readInt8(p + 1)];
      p += words ? 4 : 2;
      if (!(flags & 2) || flags & (0x08 | 0x40 | 0x80))
        throw new Error(`glyph ${gid}: a scaled or point-matched component`);
      for (const c of contoursOf(font, sub)) out.push(c.map(([x, y, on]) => [x + dx, y + dy, on]));
    } while (flags & 0x20);
    return out;
  }
  const ends = Array.from({ length: count }, (_, i) => g.readUInt16BE(10 + 2 * i));
  let p = 10 + 2 * count;
  p += 2 + g.readUInt16BE(p);
  const n = ends[count - 1] + 1;
  const flags = [];
  while (flags.length < n) {
    const f = g[p++];
    flags.push(f);
    if (f & 8) for (let r = g[p++]; r > 0; r--) flags.push(f);
  }
  // each coordinate is a byte (its sign in a flag), a 16-bit delta, or the same as the last
  const read = (short, same) => {
    let v = 0;
    return flags.map((f) => {
      if (f & short) v += f & same ? g[p++] : -g[p++];
      else if (!(f & same)) {
        v += g.readInt16BE(p);
        p += 2;
      }
      return v;
    });
  };
  const xs = read(2, 16);
  const ys = read(4, 32);
  let s = 0;
  return ends.map((e) => {
    const c = [];
    for (let i = s; i <= e; i++) c.push([xs[i], ys[i], flags[i] & 1]);
    s = e + 1;
    return c;
  });
}

const bounds = (contours) => {
  const pts = contours.flat();
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

function pathAt(contours, dx, top) {
  return contours
    .map((c) => {
      let pts = c.map(([x, y, on]) => [x + dx, top - y, on]);
      const k = pts.findIndex((q) => q[2]);
      pts = [...pts.slice(k), ...pts.slice(0, k)];
      const d = [`M${pts[0][0]} ${pts[0][1]}`];
      const m = pts.length;
      for (let i = 1; i <= m; ) {
        const q = pts[i % m];
        if (q[2]) {
          d.push(`L${q[0]} ${q[1]}`);
          i += 1;
        } else {
          const nx = pts[(i + 1) % m];
          const e = nx[2] ? nx : [(q[0] + nx[0]) / 2, (q[1] + nx[1]) / 2];
          d.push(`Q${q[0]} ${q[1]} ${e[0]} ${e[1]}`);
          i += nx[2] ? 2 : 1;
        }
      }
      return `${d.join(' ')} Z`;
    })
    .join(' ');
}

const t = readTables(fs.readFileSync(FONT));
const numGlyphs = t.maxp.readUInt16BE(4);
const longLoca = t.head.readInt16BE(50) === 1;
const font = {
  glyf: t.glyf,
  loca: Array.from({ length: numGlyphs + 1 }, (_, i) =>
    longLoca ? t.loca.readUInt32BE(4 * i) : 2 * t.loca.readUInt16BE(2 * i),
  ),
};
if (t.head.readUInt16BE(18) !== 1000) throw new Error('the font is no longer 1000 units to the em');
const metrics = t.hhea.readUInt16BE(34);
const glyph = (ch) => {
  const gid = glyphIndex(t.cmap, ch.codePointAt(0));
  const contours = contoursOf(font, gid);
  return { contours, box: bounds(contours), advance: t.hmtx.readUInt16BE(4 * Math.min(gid, metrics - 1)) };
};

const four = glyph('4');
const zero = glyph('0');
const kept = new Set(
  zero.contours
    .slice(1)
    .flat()
    .map((q) => q.join()),
);
if (!KEPT.every((q) => kept.has(q.join()))) throw new Error('the font’s zero has changed: draw its counter again');

const x4 = -four.box[0];
const x0 = x4 + four.advance + TRACK;
const x4b = x0 + zero.advance + TRACK;
const outer = bounds([zero.contours[0]]);

const word = [...'error'].map(glyph);
const wordTop = Math.max(...word.map((g) => g.box[3]));
let x = -word[0].box[0];
const parts = word.map((g) => {
  const d = pathAt(g.contours, x, wordTop);
  x += g.advance;
  return d;
});
const last = word[word.length - 1];

const outlines = {
  w: x4b + four.box[2],
  h: TOP - zero.box[1],
  base: TOP,
  four: [pathAt(four.contours, x4, TOP), pathAt(four.contours, x4b, TOP)],
  zero: pathAt([zero.contours[0], COUNTER], x0, TOP),
  zeroCentre: [x0 + (outer[0] + outer[2]) / 2, TOP - (outer[1] + outer[3]) / 2],
  zeroHalf: [(outer[2] - outer[0]) / 2, (outer[3] - outer[1]) / 2],
  error: {
    d: parts.join(' '),
    w: x - last.advance + last.box[2],
    h: wordTop - Math.min(...word.map((g) => g.box[1])),
    base: wordTop,
  },
};

fs.writeFileSync(
  OUT,
  `/**
 * The outlines of "404" and of the word "error" for the 404 page's big 404 (lib/big-404.ts):
 * Atkinson Hyperlegible Next Bold, the site's font (SIL Open Font License 1.1), in its units (1000
 * to the em). Written by scripts/big-404.mjs from the font file: run it again rather than edit this.
 *
 * "404": tracked ${TRACK / 1000}em; y runs down from the zero's top; the digits stand on y = base.
 * The zero is drawn without the font's slash. "error": x from its first ink, y down from its top;
 * it stands on y = error.base.
 */
export const OUTLINES = ${JSON.stringify(outlines, null, 2)} as const;
`,
);
console.log(
  `wrote src/lib/big-404-outlines.ts: 404 ${outlines.w} × ${outlines.h}, error ${outlines.error.w} × ${outlines.error.h}`,
);
