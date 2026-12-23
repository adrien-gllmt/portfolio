import { media } from '@/lib/media';

const header = document.querySelector<HTMLElement>('[data-site-header]');
const button = header?.querySelector<HTMLButtonElement>('[data-menu-button]');
const menu = header && document.getElementById(button!.getAttribute('aria-controls')!);
const scrim = document.querySelector<HTMLElement>('[data-menu-scrim]');
const behind = () => document.querySelectorAll<HTMLElement>('main, footer');

function measure() {
  const box = header!.getBoundingClientRect();
  const b = button!.getBoundingClientRect();
  const x = b.left + b.width / 2 - box.left;
  const y = b.top + b.height / 2 - box.top;
  header!.style.setProperty('--panel-x', `${x}px`);
  header!.style.setProperty('--panel-y', `${y}px`);
  header!.style.setProperty('--panel-r0', `${Math.min(b.width, b.height) / 2}px`);
  header!.style.setProperty('--panel-r', `${Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y))}px`);
  fitRings(b.left + b.width / 2, b.top + b.height / 2);
}

function fitRings(cx: number, cy: number) {
  const GAP = 12;
  const range = document.createRange();
  let near = Infinity;
  menu!.querySelectorAll<HTMLElement>('.menu-link, .menu-tools button, .menu-tools summary').forEach((el) => {
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    if (!r.width) return;
    const [tx = 0, ty = 0] = (el.closest('li') ? getComputedStyle(el.closest('li')!).translate : 'none')
      .split(' ')
      .map((v) => parseFloat(v) || 0);
    const left = r.left - tx;
    const right = r.right - tx;
    const top = r.top - ty;
    const bottom = r.bottom - ty;
    const dx = Math.max(left - cx, 0, cx - right);
    const dy = Math.max(top - cy, 0, cy - bottom);
    near = Math.min(near, Math.hypot(dx, dy));
  });
  // the outer ring's radius is 49.5 of the drawing's 100
  if (near < Infinity) header!.style.setProperty('--rings-fit', `${(2 * Math.max(0, near - GAP) * 100) / 99}px`);
}

async function setOpen(open: boolean, returnFocus = true) {
  if (!header || !button || !menu) return;
  const wasOpen = header.hasAttribute('data-open');
  header.toggleAttribute('data-open', open);
  header.toggleAttribute('data-closing', !open && wasOpen);
  if (open) measure();
  button.setAttribute('aria-expanded', String(open));
  if (open) menu.querySelector<HTMLElement>('a, button')?.focus();
  else if (returnFocus) button.focus();
  if (open === wasOpen) return;
  const playing = [...header.getAnimations({ subtree: true }), ...(scrim?.getAnimations() ?? [])];
  await Promise.allSettled(playing.map((a) => a.finished));
  if (header.hasAttribute('data-open') !== open) return;
  header.removeAttribute('data-closing');
  // Last, as it restyles the whole page: done first, it holds the menu back by a tenth of a second on a phone
  behind().forEach((el) => (el.inert = open));
}

button?.addEventListener('click', () => setOpen(!header!.hasAttribute('data-open')));
scrim?.addEventListener('click', () => setOpen(false));
menu?.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
  if (!link) return;
  const elsewhere = e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === '_blank';
  if (elsewhere || e.defaultPrevented) {
    setOpen(false, false);
    return;
  }
  e.preventDefault();
  setOpen(false, false).then(() => location.assign(link.href));
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && header?.hasAttribute('data-open')) setOpen(false);
});
addEventListener('resize', () => header?.hasAttribute('data-open') && measure());

matchMedia(media('tablet-up')).addEventListener('change', (e) => {
  if (e.matches && header?.hasAttribute('data-open')) setOpen(false, false);
});
