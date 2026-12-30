import { pictureWidths } from '@portfolio/shared/pictures';
import { slugify } from '@portfolio/shared/slug';

export interface Point {
  x: number;
  y: number;
}
export interface Size {
  width: number;
  height: number;
}

const WIDEST = Math.max(...pictureWidths);
const STEPS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3];
export const CLOSEST = Math.max(...STEPS);

export function splitName(file: string): [name: string, extension: string] {
  const dot = file.lastIndexOf('.');
  return dot > 0 ? [file.slice(0, dot), file.slice(dot)] : [file, ''];
}

const slugOf = (file: string) => slugify(splitName(file)[0]);

export const hashOf = (files: string[], i: number) => ['#image', i + 1, slugOf(files[i])].filter(Boolean).join('-');

export function pictureAt(files: string[], hash: string): number {
  const [, number, slug = ''] = /^#image-([1-9]\d*)(?:-(.+))?$/.exec(hash) ?? [];
  if (!number) return -1;
  const given = Number(number) - 1;
  const slugs = files.map(slugOf);
  if (slugs[given] === slug) return given;
  // The link may date from before the pictures moved, or come from the other language, where the names differ
  const moved = slugs.indexOf(slug);
  if (moved >= 0) return moved;
  return given < files.length ? given : -1;
}

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const fittedZoom = (own: Size, room: Size) =>
  Math.min(1, WIDEST / own.width, room.width / own.width, room.height / own.height);

export const isCloser = (zoom: number, than: number) => zoom > than + 0.001;
export const nextStep = (zoom: number) => STEPS.find((s) => isCloser(s, zoom)) ?? CLOSEST;
export const previousStep = (zoom: number, fitted: number) =>
  STEPS.findLast((s) => isCloser(zoom, s) && isCloser(s, fitted)) ?? fitted;

// On a phone, the picture's own size is many times the screen: a tap stops halfway
export const pressedZoom = (fitted: number, touch: boolean) =>
  touch ? STEPS.find((s) => s >= 2 * fitted)! : Math.max(1, nextStep(fitted));

export function held(offset: number, size: number, room: number): number {
  const most = Math.max(0, (size - room) / 2);
  return clamp(offset, -most, most);
}
