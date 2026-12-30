import {
  CLOSEST,
  clamp,
  fittedZoom,
  held,
  isCloser,
  nextStep,
  type Point,
  pressedZoom,
  previousStep,
  type Size,
} from '@/lib/viewer';

interface PictureFile {
  src: string;
  width: number;
}

export interface Shown {
  el: HTMLElement;
  own: Size;
  files: PictureFile[];
  original: PictureFile;
  standIn: () => string | undefined;
  asked: number;
}

interface Events {
  zoomed: () => void;
  swiped: (side: 1 | -1) => void;
  hasNeighbour: (side: 1 | -1) => boolean;
  pressed: () => void;
  pressedAround: () => void;
}

const SWIPE = 48;
const SLIDE = 48;
const STILL = 4;

const still = matchMedia('(prefers-reduced-motion: reduce)');
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const duration = (name: string) => {
  const value = token(name);
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
};
const timing = (length: string, easing = '--ease-out') => ({
  duration: duration(length),
  easing: token(easing),
});

function pictureOf(src: string, decoding: 'sync' | 'async' = 'async') {
  const img = new Image();
  Object.assign(img, { alt: '', draggable: false, decoding, src });
  return img;
}

async function load(shown: Shown, width: number, isZoomed = false) {
  const { el, files, original, standIn } = shown;
  if (el.childElementCount === 0) {
    const src = standIn();
    if (src) el.append(pictureOf(src, 'sync'));
  }
  const widest = files.at(-1)!;
  const enough = files.find((f) => f.width >= width * devicePixelRatio);
  // The original can weigh several megabytes: only for who looks closer than the widest file goes
  const file = enough ?? (isZoomed && original.width > widest.width ? original : widest);
  if (file.width <= shown.asked) return;
  const before = shown.asked;
  shown.asked = file.width;
  const img = pictureOf(file.src);
  await img.decode().catch(() => {});
  if (shown.asked !== file.width) return;
  if (!img.naturalWidth) {
    shown.asked = before;
    return;
  }
  const isFirst = el.childElementCount === 0;
  el.replaceChildren(img);
  if (isFirst) img.animate({ opacity: [0, 1] }, timing('--duration-base'));
}

export function createStage(stage: HTMLElement, room: HTMLElement, on: Events) {
  let shown: Shown;
  let fitted = 1;
  let zoom = 1;
  let laidOut = 1;
  let x = 0;
  let y = 0;
  let glide: Animation | undefined;

  const isZoomed = () => isCloser(zoom, fitted);
  const middleOf = (r: DOMRect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
  const snapped = (n: number) => Math.round(n * devicePixelRatio) / devicePixelRatio;
  const placedAt = (r: DOMRect) => `translate(${r.x}px, ${r.y}px) scale(${r.width / (shown.own.width * laidOut)})`;

  // While fingers move it, the picture is scaled; at rest it is laid out at its size, which every browser draws sharp
  function draw(isMoving = false) {
    const { el, own } = shown;
    const box = room.getBoundingClientRect();
    const width = own.width * zoom;
    const height = own.height * zoom;
    x = held(x, width, box.width);
    y = held(y, height, box.height);
    if (!isMoving) {
      laidOut = zoom;
      el.style.width = `${width}px`;
      el.style.height = `${height}px`;
    }
    const left = snapped(box.x + (box.width - width) / 2 + x);
    const top = snapped(box.y + (box.height - height) / 2 + y);
    el.style.transform = `translate(${left}px, ${top}px) scale(${zoom / laidOut})`;
    stage.toggleAttribute('data-zoomed', isZoomed());
    on.zoomed();
    return isMoving ? undefined : load(shown, width, isZoomed());
  }

  function glideFrom(from: DOMRect, how: KeyframeAnimationOptions = timing('--duration-slow')) {
    glide?.cancel();
    draw();
    glide = shown.el.animate({ transform: [placedAt(from), shown.el.style.transform] }, how);
  }

  function zoomTo(next: number, at: Point = middleOf(room.getBoundingClientRect())) {
    const from = shown.el.getBoundingClientRect();
    aim(next, at, at, { zoom, x, y });
    glideFrom(from);
  }

  // What was under `from` comes under `to`
  function aim(next: number, from: Point, to: Point, start: { zoom: number } & Point) {
    const centre = middleOf(room.getBoundingClientRect());
    zoom = clamp(next, fitted, CLOSEST);
    const by = zoom / start.zoom;
    x = to.x - centre.x - (from.x - centre.x - start.x) * by;
    y = to.y - centre.y - (from.y - centre.y - start.y) * by;
  }

  function fit() {
    const { width, height } = room.getBoundingClientRect();
    const wasFitted = !isZoomed();
    fitted = fittedZoom(shown.own, { width, height });
    if (wasFitted) zoom = fitted;
  }

  const fingers = new Map<number, Point>();
  let grip: ({ zoom: number; at: Point; spread: number } & Point) | undefined;
  let trail: ({ time: number } & Point)[] = [];
  let slid = 0;
  let hasMoved = false;
  let lastPress = 0;

  const middle = (): Point => {
    const all = [...fingers.values()];
    return {
      x: all.reduce((sum, p) => sum + p.x, 0) / all.length,
      y: all.reduce((sum, p) => sum + p.y, 0) / all.length,
    };
  };
  const spread = () => {
    const [a, b] = fingers.values();
    return b ? Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) : 0;
  };
  const slideTo = (n: number) => {
    slid = n;
    shown.el.style.translate = n ? `${n}px 0` : '';
  };

  function grab() {
    if (glide?.playState === 'running') {
      const now = shown.el.getBoundingClientRect();
      const centre = middleOf(room.getBoundingClientRect());
      const seen = middleOf(now);
      glide.cancel();
      zoom = clamp(now.width / shown.own.width, fitted, CLOSEST);
      x = seen.x - centre.x;
      y = seen.y - centre.y;
      draw(true);
    }
    grip = { zoom, x, y, at: middle(), spread: spread() };
    trail = [];
  }

  function follow(time: number) {
    if (!grip) return;
    const at = middle();
    if (fingers.size === 1 && !isZoomed()) {
      const by = at.x - grip.at.x;
      slideTo(on.hasNeighbour(by < 0 ? 1 : -1) ? by : by / 5);
      return;
    }
    if (slid) slideTo(0);
    aim(fingers.size > 1 ? (grip.zoom * spread()) / grip.spread : grip.zoom, grip.at, at, grip);
    draw(true);
    trail = [...trail.filter((t) => time - t.time < 100), { time, ...at }];
  }

  function letGo(time: number, isCancelled: boolean) {
    grip = undefined;
    stage.removeAttribute('data-held');
    if (slid) {
      const side = slid < 0 ? 1 : -1;
      if (!isCancelled && Math.abs(slid) > SWIPE && on.hasNeighbour(side)) {
        on.swiped(side);
        return;
      }
      const back = [`${slid}px 0`, '0 0'];
      slideTo(0);
      shown.el.animate({ translate: back }, timing('--duration-slow'));
      return;
    }
    const from = shown.el.getBoundingClientRect();
    const [first, last] = [trail[0], trail.at(-1)];
    if (isZoomed() && first && last && last.time > first.time && time - last.time < 50 && !still.matches) {
      const lasted = last.time - first.time;
      x += ((last.x - first.x) / lasted) * 160;
      y += ((last.y - first.y) / lasted) * 160;
      glideFrom(from, { duration: 450, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' });
    } else {
      draw();
    }
  }

  function press(e: MouseEvent, isTouch: boolean) {
    const isSecondOfTwo = e.timeStamp - lastPress < 300;
    lastPress = e.timeStamp;
    if (isSecondOfTwo) return;
    const at = { x: e.clientX, y: e.clientY };
    const { left, right, top, bottom } = shown.el.getBoundingClientRect();
    if (at.x < left || at.x > right || at.y < top || at.y > bottom) on.pressedAround();
    else {
      zoomTo(isZoomed() ? fitted : pressedZoom(fitted, isTouch), at);
      on.pressed();
    }
  }

  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || fingers.size === 2) return;
    hasMoved = fingers.size > 0;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    grab();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!grip || !fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const at = middle();
    if (!hasMoved && fingers.size === 1 && Math.hypot(at.x - grip.at.x, at.y - grip.at.y) < STILL) return;
    if (!hasMoved) stage.setAttribute('data-held', '');
    if (!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId);
    hasMoved = true;
    follow(e.timeStamp);
  });
  const lift = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return;
    if (fingers.size) grab();
    else if (hasMoved) letGo(e.timeStamp, e.type === 'pointercancel');
    else {
      grip = undefined;
      if (e.type === 'pointerup' && e.pointerType !== 'mouse') press(e, true);
    }
  };
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);

  // Chrome makes no click of a tap that comes just after a quick swipe: taps are read above, and give none
  stage.addEventListener('touchend', (e) => {
    if (e.cancelable) e.preventDefault();
  });
  stage.addEventListener('click', (e) => {
    if (!hasMoved) press(e, false);
  });

  let resting: number | undefined;
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const turned = e.deltaY * (e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : 33);
      // A pinch on a touchpad arrives as a wheel with Ctrl
      const by = e.ctrlKey ? clamp(turned, -50, 50) * 0.01 : turned * 0.002;
      const next = zoom * Math.exp(-by);
      const at = { x: e.clientX, y: e.clientY };
      clearTimeout(resting);
      if (Math.abs(turned) >= 50) {
        zoomTo(next, at);
        return;
      }
      glide?.cancel();
      aim(next, at, at, { zoom, x, y });
      draw(true);
      resting = window.setTimeout(() => draw(), 150);
    },
    { passive: false },
  );

  new ResizeObserver(() => {
    if (!shown || shown.el.hidden || !room.clientWidth) return;
    fit();
    draw();
  }).observe(room);

  function leave(el: HTMLElement, side: 1 | -1) {
    const from = parseFloat(getComputedStyle(el).translate) || 0;
    el.animate({ translate: [`${from}px 0`, `${from - side * SLIDE}px 0`] }, timing('--duration-slow'));
    const fading = el.animate({ opacity: 0 }, { ...timing('--duration-fast'), fill: 'forwards' });
    fading.finished.then(
      () => {
        el.hidden = true;
        el.style.translate = '';
        fading.cancel();
      },
      () => {},
    );
  }
  function enter(el: HTMLElement, side: 1 | -1) {
    for (const a of el.getAnimations()) a.cancel();
    el.animate({ translate: [`${side * SLIDE}px 0`, '0 0'] }, timing('--duration-slow'));
    el.animate({ opacity: [0, 1] }, { ...timing('--duration-base'), delay: 60, fill: 'backwards' });
  }

  return {
    show(next: Shown, side: 1 | -1 | 0) {
      if (side) leave(shown.el, side);
      clearTimeout(resting);
      glide = undefined;
      shown = next;
      zoom = fitted = 0;
      x = y = 0;
      slideTo(0);
      shown.el.hidden = false;
      fit();
      const isSharp = draw();
      if (side) enter(shown.el, side);
      return isSharp;
    },
    prepare(next: Shown) {
      load(next, next.own.width * fittedZoom(next.own, room.getBoundingClientRect()));
    },
    fly(place: HTMLElement, isLeaving = false) {
      const here = shown.el.getBoundingClientRect();
      const there = place.getBoundingClientRect();
      glide?.cancel();
      const corner = parseFloat(getComputedStyle(place).borderTopLeftRadius);
      const frames = [
        { transform: placedAt(there), borderRadius: `${(corner * shown.own.width * laidOut) / there.width}px` },
        { transform: placedAt(here), borderRadius: getComputedStyle(shown.el).borderRadius },
      ];
      glide = shown.el.animate(isLeaving ? frames.reverse() : frames, {
        ...timing('--duration-slow'),
        fill: isLeaving ? 'forwards' : 'none',
      });
    },
    fade() {
      shown.el.animate({ opacity: 0 }, { ...timing('--duration-fast'), fill: 'forwards' });
    },
    move(by: Point) {
      const from = shown.el.getBoundingClientRect();
      x += by.x;
      y += by.y;
      glideFrom(from);
    },
    zoomIn: () => zoomTo(nextStep(zoom)),
    zoomOut: () => zoomTo(previousStep(zoom, fitted)),
    zoomBack: () => zoomTo(fitted),
    get zoom() {
      return zoom;
    },
    get isZoomed() {
      return isZoomed();
    },
    get isClosest() {
      return !isCloser(CLOSEST, zoom);
    },
  };
}
