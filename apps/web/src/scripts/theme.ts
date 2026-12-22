type Theme = 'night' | 'day';

const root = document.documentElement;
const current = (): Theme => (root.dataset.theme === 'day' ? 'day' : 'night');

function label() {
  const next = current() === 'night' ? 'toDay' : 'toNight';
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((b) => {
    const text = next === 'toDay' ? b.dataset.toDay! : b.dataset.toNight!;
    const visible = b.querySelector('[data-theme-label]');
    if (visible) visible.textContent = text;
    else b.setAttribute('aria-label', text);
  });
}

// Reading site data throws when the browser blocks it
function saved(): string | null {
  try {
    return localStorage.getItem('theme');
  } catch {
    return null;
  }
}

function apply(theme: Theme, save: boolean) {
  root.dataset.theme = theme;
  if (save) {
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // Blocked site data: the choice lasts for this page only
    }
  }
  label();
}

// While a spread runs, the page is a picture the browser draws over it: clicks land on <html>, not on
// the button, so `hit` tells whether one falls on the button
let running: { blob: Animation | null; back: boolean; hit: (x: number, y: number) => boolean } | null = null;

let pointer = { x: -1, y: -1 };
addEventListener('pointermove', (e) => (pointer = { x: e.clientX, y: e.clientY }), { passive: true });

function cursorAt(x: number, y: number) {
  root.style.cursor = running?.hit(x, y) ? 'pointer' : '';
}

// The pictures also cover what the page can't: on a phone, the room the address bar takes. `theme-corner`
// (global.css) tells where the page starts in them.
function placeBlob(pageX: number, pageY: number) {
  const corner = new DOMMatrix(getComputedStyle(root, '::view-transition-group(theme-corner)').transform);
  const picture = getComputedStyle(root, '::view-transition-group(root)');
  const x = pageX + corner.e;
  const y = pageY + corner.f;
  const right = (parseFloat(picture.width) || innerWidth) - x;
  const bottom = (parseFloat(picture.height) || innerHeight) - y;
  root.style.setProperty('--blob-x', `${x}px`);
  root.style.setProperty('--blob-y', `${y}px`);
  root.style.setProperty('--blob-r', `${Math.hypot(Math.max(x, right), Math.max(y, bottom))}px`);
}

function turnBack() {
  if (!running) return;
  running.back = !running.back;
  running.blob?.reverse();
}

function spread(theme: Theme, from: Element) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || still) return apply(theme, true);
  const previous = current();
  const r = from.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  root.classList.add('theme-blob');
  const t = document.startViewTransition(() => apply(theme, true));
  const state: NonNullable<typeof running> = {
    blob: null,
    back: false,
    hit: (px, py) => px >= r.left && px <= r.right && py >= r.top && py <= r.bottom,
  };
  running = state;
  cursorAt(pointer.x, pointer.y);
  const follow = (e: PointerEvent) => cursorAt(e.clientX, e.clientY);
  addEventListener('pointermove', follow, { passive: true });

  t.ready.then(
    () => {
      placeBlob(x, y);
      const of = (pseudo: string) =>
        document.getAnimations().find((a) => (a.effect as KeyframeEffect | null)?.pseudoElement === pseudo);
      const blob = of('::view-transition-new(root)');
      // The old picture's long, still animation holds the transition open until the circle settles (global.css)
      const hold = of('::view-transition-old(root)');
      if (!blob || !hold) {
        if (state.back) apply(previous, true);
        return t.skipTransition();
      }
      state.blob = blob;
      if (state.back) blob.reverse();
      blob.addEventListener('finish', () => {
        if (state.back) apply(previous, true);
        hold.finish();
      });
    },
    () => {},
  );
  const guard = setTimeout(() => {
    if (state.back) apply(previous, true);
    t.skipTransition();
  }, 5000);

  t.finished.finally(() => {
    clearTimeout(guard);
    running = null;
    removeEventListener('pointermove', follow);
    root.style.removeProperty('cursor');
    root.classList.remove('theme-blob');
    ['--blob-x', '--blob-y', '--blob-r'].forEach((p) => root.style.removeProperty(p));
    if (!root.getAttribute('style')) root.removeAttribute('style');
  });
}

document.addEventListener('click', (e) => {
  const button = (e.target as Element).closest('[data-theme-toggle]');
  if (running) {
    if (button || (e.target === root && running.hit(e.clientX, e.clientY))) turnBack();
    return;
  }
  if (!button) return;
  spread(current() === 'night' ? 'day' : 'night', button);
});

matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
  if (!saved()) apply(e.matches ? 'day' : 'night', false);
});

label();

export {};
