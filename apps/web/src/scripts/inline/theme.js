// The site's scrollbar replaces the browser's before first paint, or the browser's would show for a moment and
// narrow the page. Should scripts/scrollbar.ts not run, the browser's comes back once the page has loaded.
(() => {
  const colours = document.currentScript.dataset;
  const root = document.documentElement;
  let saved = null;
  try {
    saved = localStorage.getItem('theme');
  } catch {}
  const day = saved ? saved === 'day' : matchMedia('(prefers-color-scheme: light)').matches;
  root.dataset.theme = day ? 'day' : 'night';
  if (matchMedia('(hover: hover) and (pointer: fine) and (not (forced-colors: active))').matches) {
    root.classList.add('own-scrollbar');
    addEventListener('load', () => {
      if (document.querySelector('[data-scrollbar]:not([data-ready])')) root.classList.remove('own-scrollbar');
    });
  }
  const bar = document.querySelector('meta[name="theme-color"]');
  const paint = () => bar?.setAttribute('content', root.dataset.theme === 'day' ? colours.day : colours.night);
  paint();
  new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
})();
