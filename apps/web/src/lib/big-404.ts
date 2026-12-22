import { OUTLINES } from './big-404-outlines';
import { G_RADIUS, G_RINGS } from './brand';

const { w, h, base, zeroCentre, zeroHalf, error } = OUTLINES;
const ERROR_SCALE = 0.27;
const ERROR_GAP = 56;
const top = -Math.round(ERROR_GAP + error.h * ERROR_SCALE);
const rings = G_RINGS.map((r) => +((r / G_RADIUS) * zeroHalf[1]).toFixed(1));
const depth = h - top;
const ratio = (n: number) => +n.toFixed(4);

export const BIG_404 = {
  digits: [...OUTLINES.four, OUTLINES.zero],
  error: { d: error.d, transform: `translate(0 ${top}) scale(${ERROR_SCALE})` },
  centre: zeroCentre,
  rings,
  width: w,
  top,
  depth,
  ratio: ratio(w / depth),
  room: ratio(Math.max(base - top, base - zeroCentre[1] + Math.max(...rings)) / w),
  sink: ratio((h - base) / w),
};
