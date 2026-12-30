import { splitName } from '@/lib/viewer';

interface Named {
  el: HTMLElement;
  name: string;
  original: { src: string };
}

export function createControls(dialog: HTMLDialogElement, pictures: Named[]) {
  const part = <T extends HTMLElement = HTMLElement>(name: string) => dialog.querySelector<T>(`[data-${name}]`)!;
  const [plate, file, fileName, now] = ['what', 'file', 'file-name', 'now'].map((name) => part(name));
  const strip = dialog.querySelector<HTMLElement>('[data-strip]');
  const thumbs = [...dialog.querySelectorAll('[data-go]')];
  const tips = [...dialog.querySelectorAll<HTMLElement>('.tip')];
  const percent = new Intl.NumberFormat(dialog.dataset.region, { style: 'percent' });
  const turnOff = (button: string, isOff: boolean) =>
    dialog.querySelector(`[data-${button}]`)!.setAttribute('aria-disabled', String(isOff));

  function measureName() {
    const cut = Math.ceil(fileName.offsetWidth - file.clientWidth);
    file.toggleAttribute('data-cut', cut > 0);
    file.style.setProperty('--cut', String(Math.max(0, cut)));
  }

  function measureStrip() {
    if (!strip) return;
    const before = strip.scrollLeft > 1 && 'before';
    const after = strip.scrollLeft < strip.scrollWidth - strip.clientWidth - 1 && 'after';
    strip.dataset.more = [before, after].filter(Boolean).join(' ');
  }

  let saidTimer: number | undefined;
  function clearSaid() {
    clearTimeout(saidTimer);
    plate.removeAttribute('data-said');
  }

  async function copy(link: string) {
    let outcome = 'copied';
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      outcome = 'failed';
    }
    clearSaid();
    plate.dataset.outcome = outcome;
    plate.setAttribute('data-said', '');
    now.textContent = part(outcome).textContent;
    saidTimer = window.setTimeout(clearSaid, 2000);
  }

  part('share').addEventListener('click', async () => {
    const link = location.href;
    if (!matchMedia('(hover: none)').matches || !navigator.share) return copy(link);
    try {
      await navigator.share({ title: document.title, url: link });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') copy(link);
    }
  });

  for (const tip of tips) {
    for (const leaving of ['pointerleave', 'blur']) {
      tip.parentElement!.addEventListener(leaving, () => plate.removeAttribute('data-quiet'));
    }
  }

  strip?.addEventListener('scroll', measureStrip, { passive: true });
  strip?.addEventListener('wheel', (e) => !e.deltaX && strip.scrollBy({ left: e.deltaY }), { passive: true });
  new ResizeObserver(() => {
    measureName();
    measureStrip();
  }).observe(plate);

  return {
    say(n: number) {
      const { el } = pictures[n];
      const description = document.createElement('span');
      description.textContent = el.getAttribute('aria-label');
      if (el.lang) description.lang = el.lang;
      const place = now.dataset.text?.replace('{n}', String(n + 1));
      now.replaceChildren(place ? `${place}, ` : '', description);
    },
    sayZoom() {
      now.textContent = part('percent').textContent;
    },
    hideTip() {
      const isShown = tips.some((tip) => {
        const { display, visibility } = getComputedStyle(tip);
        return display !== 'none' && visibility === 'visible';
      });
      if (isShown) plate.setAttribute('data-quiet', '');
      return isShown;
    },
    show(n: number, behavior: ScrollBehavior = 'auto') {
      const { name, original } = pictures[n];
      clearSaid();
      [fileName.textContent, part('extension').textContent] = splitName(name);
      Object.assign(part('download'), { href: original.src, download: name });
      measureName();
      if (!strip) return;
      part('number').textContent = String(n + 1);
      turnOff('step="-1"', n === 0);
      turnOff('step="1"', n === pictures.length - 1);
      thumbs.forEach((thumb, i) => thumb.setAttribute('aria-current', String(i === n)));
      strip.style.setProperty('--now', String(n));
      const thumb = thumbs[n].getBoundingClientRect();
      const box = strip.getBoundingClientRect();
      strip.scrollBy({ left: thumb.x + thumb.width / 2 - (box.x + box.width / 2), behavior });
      measureStrip();
    },
    showZoom(zoom: number, isFitted: boolean, isClosest: boolean) {
      part('percent').textContent = percent.format(zoom);
      turnOff('zoom="out"', isFitted);
      turnOff('zoom="in"', isClosest);
    },
  };
}
