import { hashOf, pictureAt } from '@/lib/viewer';
import { createControls } from '@/scripts/viewer-controls';
import { createStage, type Shown } from '@/scripts/viewer-stage';

const PAN = 80;

const dialog = document.querySelector<HTMLDialogElement>('[data-viewer]')!;
const all = <T extends HTMLElement>(name: string) => [...dialog.querySelectorAll<T>(`[data-${name}]`)];
const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-viewer-link]')];
const thumbs = all('go');
const pictures = all('picture').map((el, n) => ({
  name: el.dataset.name!,
  ...shownFrom(el, links[n], thumbs[n]?.querySelector('img')),
}));
const names = pictures.map((p) => p.name);

function shownFrom(el: HTMLElement, link: HTMLAnchorElement, small?: HTMLImageElement | null): Shown {
  const inPage = link.querySelector('img')!;
  const own = { width: Number(inPage.getAttribute('width')), height: Number(inPage.getAttribute('height')) };
  const files = inPage.srcset
    .split(/,\s+/)
    .map((file) => file.split(' '))
    .map(([src, width]) => ({ src, width: parseInt(width, 10) }));
  return {
    el,
    own,
    files: inPage.srcset ? files : [{ src: inPage.src, width: own.width }],
    original: { src: link.href, width: own.width },
    standIn: () => [inPage, small].find((img) => img?.complete && img.naturalWidth)?.currentSrc,
    asked: 0,
  };
}

let current = 0;
let opener = links[0];
let isClosing = false;

const controls = createControls(dialog, pictures);
const stage = createStage(dialog.querySelector('[data-stage]')!, dialog.querySelector('[data-room]')!, {
  zoomed: () => controls.showZoom(stage.zoom, !stage.isZoomed, stage.isClosest),
  hasNeighbour: (side) => pictures[current + side] !== undefined,
  swiped: (side) => go(current + side),
  pressed: () => controls.sayZoom(),
  pressedAround: () => close(),
});

async function show(n: number, side: 1 | -1 | 0) {
  current = n;
  links.forEach((link, i) => link.toggleAttribute('data-away', i === n));
  const isSharp = stage.show(pictures[n], side);
  controls.show(n, side ? 'auto' : 'instant');
  await isSharp;
  for (const next of [n + 1, n - 1]) if (current === n && pictures[next]) stage.prepare(pictures[next]);
}

function go(n: number) {
  if (n === current || !pictures[n]) return;
  history.replaceState(history.state, '', hashOf(names, n));
  controls.say(n);
  show(n, n > current ? 1 : -1);
}

const isInSight = (link: HTMLElement) => {
  const { top, bottom } = link.getBoundingClientRect();
  return bottom > 0 && top < innerHeight;
};
const bringInSight = (link: HTMLElement) => {
  if (!isInSight(link)) link.scrollIntoView({ block: 'center', behavior: 'instant' });
};

function setCircle(link: HTMLElement) {
  const box = link.getBoundingClientRect();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  dialog.style.setProperty('--x', `${x}px`);
  dialog.style.setProperty('--y', `${y}px`);
  dialog.style.setProperty('--reach', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
}

const browserBar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
let barColour = '';

function open(n: number) {
  opener = links[n];
  bringInSight(opener);
  setCircle(opener);
  controls.say(n);
  // Left lazy, they would wait for the opening circle to reach them
  for (const img of dialog.querySelectorAll('img')) img.loading = 'eager';
  dialog.setAttribute('data-open', '');
  dialog.showModal();
  dialog.focus();
  show(n, 0);
  stage.fly(opener);
  if (!browserBar) return;
  barColour = browserBar.content;
  browserBar.content = getComputedStyle(dialog).getPropertyValue('--color-bg-sunken');
}

function openFromPage(n: number) {
  if (dialog.open) return;
  // Going back, the browser would scroll to a height of its own: the page has not moved
  history.scrollRestoration = 'manual';
  history.pushState({ viewer: true }, '', hashOf(names, n));
  open(n);
}

function leaveAddress() {
  if (history.state?.viewer) history.back();
  else history.replaceState(null, '', location.pathname + location.search);
}

async function close(hasLeftAddress = false) {
  if (!dialog.open || isClosing) return;
  isClosing = true;
  if (!hasLeftAddress) leaveAddress();
  if (isInSight(links[current])) opener = links[current];
  bringInSight(opener);
  setCircle(opener);
  dialog.removeAttribute('data-open');
  dialog.setAttribute('data-closing', '');
  if (opener === links[current]) stage.fly(opener, true);
  else stage.fade();
  await Promise.allSettled(dialog.getAnimations({ subtree: true }).map((a) => a.finished));
  dialog.close();
}

dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  close();
});
// Also comes from a browser that closes it by itself, as on a second Escape
dialog.addEventListener('close', () => {
  if (!isClosing) leaveAddress();
  isClosing = false;
  dialog.removeAttribute('data-open');
  dialog.removeAttribute('data-closing');
  pictures.forEach(({ el }) => {
    for (const a of el.getAnimations()) a.cancel();
    el.hidden = true;
  });
  links.forEach((link) => link.removeAttribute('data-away'));
  opener.focus({ preventScroll: true });
  history.scrollRestoration = 'auto';
  if (browserBar) browserBar.content = barColour;
});

function followAddress() {
  const n = document.getElementById(location.hash.slice(1)) ? -1 : pictureAt(names, location.hash);
  if (n < 0) close(true);
  else if (dialog.open) go(n);
  else open(n);
}
addEventListener('popstate', followAddress);

links.forEach((link, n) => {
  link.setAttribute('role', 'button');
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openFromPage(n);
  });
  link.addEventListener('keydown', (e) => {
    if (e.key !== ' ') return;
    e.preventDefault();
    openFromPage(n);
  });
});

const zooms = { in: stage.zoomIn, out: stage.zoomOut, fit: stage.zoomBack };
function zoom(how: keyof typeof zooms) {
  zooms[how]();
  controls.sayZoom();
}
all('step').forEach((arrow) => arrow.addEventListener('click', () => go(current + Number(arrow.dataset.step))));
all('zoom').forEach((button) => {
  const how = button.dataset.zoom as keyof typeof zooms;
  button.addEventListener('click', () => zoom(how));
});
all('close').forEach((button) => button.addEventListener('click', () => close()));
thumbs.forEach((thumb, n) => thumb.addEventListener('click', () => go(n)));

const keys: Record<string, () => unknown> = {
  ArrowLeft: () => (stage.isZoomed ? stage.move({ x: PAN, y: 0 }) : go(current - 1)),
  ArrowRight: () => (stage.isZoomed ? stage.move({ x: -PAN, y: 0 }) : go(current + 1)),
  ArrowUp: () => stage.isZoomed && stage.move({ x: 0, y: PAN }),
  ArrowDown: () => stage.isZoomed && stage.move({ x: 0, y: -PAN }),
  '+': () => zoom('in'),
  '=': () => zoom('in'),
  '-': () => zoom('out'),
  '0': () => zoom('fit'),
};
dialog.addEventListener('keydown', (e) => {
  // A tooltip covers the top of the picture: it goes first
  if (e.key === 'Escape' && controls.hideTip()) e.preventDefault();
  if (!(e.key in keys) || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  keys[e.key]();
});

followAddress();
