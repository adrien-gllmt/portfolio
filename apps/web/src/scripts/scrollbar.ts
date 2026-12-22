const bar = document.querySelector<HTMLElement>('[data-scrollbar]');

if (bar) {
  const root = document.documentElement;
  const rail = bar.querySelector<HTMLElement>('[data-rail]')!;
  const thumb = bar.querySelector<HTMLElement>('[data-thumb]')!;
  // The same query as the class set before first paint in layouts/BaseLayout.astro
  const fits = matchMedia('(hover: hover) and (pointer: fine) and (not (forced-colors: active))');
  const STEP = 48;
  const MIN_THUMB = 32;

  const go = (y: number) => window.scrollTo({ top: y, behavior: 'instant' });
  let room = 0;
  let max = 0;
  let queued = false;

  const draw = () => {
    queued = false;
    const vh = root.clientHeight;
    max = root.scrollHeight - vh;
    const off = !fits.matches || max < 1 || getComputedStyle(root).overflowY === 'hidden';
    bar.toggleAttribute('data-off', off);
    if (off) return;
    const rh = rail.clientHeight;
    const size = Math.max(MIN_THUMB, (rh * vh) / root.scrollHeight);
    room = rh - size;
    thumb.style.height = `${size}px`;
    thumb.style.transform = `translateY(${room * Math.min(1, scrollY / max)}px)`;
  };
  const queue = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(draw);
    }
  };
  const apply = () => {
    root.classList.toggle('own-scrollbar', fits.matches);
    draw();
  };

  fits.addEventListener('change', apply);
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  new ResizeObserver(queue).observe(document.body);
  new MutationObserver(queue).observe(root, {
    attributes: true,
    subtree: true,
    attributeFilter: ['data-open', 'data-closing'],
  });

  thumb.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    thumb.setPointerCapture(e.pointerId);
    thumb.toggleAttribute('data-drag', true);
    const y0 = e.clientY;
    const s0 = scrollY;
    const move = (m: PointerEvent) => go(s0 + ((m.clientY - y0) * max) / Math.max(1, room));
    const end = () => {
      thumb.removeEventListener('pointermove', move);
      thumb.removeAttribute('data-drag');
    };
    thumb.addEventListener('pointermove', move);
    thumb.addEventListener('pointerup', end, { once: true });
    thumb.addEventListener('pointercancel', end, { once: true });
  });

  rail.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target === thumb) return;
    e.preventDefault();
    const above = e.clientY < thumb.getBoundingClientRect().top;
    go(scrollY + (above ? -1 : 1) * root.clientHeight * 0.9);
  });

  bar.querySelectorAll<HTMLButtonElement>('button[data-step]').forEach((b) => {
    let wait = 0;
    let beat = 0;
    const stop = () => {
      clearTimeout(wait);
      clearInterval(beat);
    };
    b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const step = () => go(scrollY + Number(b.dataset.step) * STEP);
      step();
      wait = window.setTimeout(() => (beat = window.setInterval(step, 50)), 300);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => b.addEventListener(t, stop));
  });

  apply();
  // Running: BaseLayout's head script keeps the browser's bar hidden only once this is set
  bar.toggleAttribute('data-ready', true);
}

export {};
