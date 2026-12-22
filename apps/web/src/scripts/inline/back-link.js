(() => {
  const script = document.currentScript;
  const link = script.previousElementSibling;
  const { label, home, homeLabel, others } = script.dataset;
  let last = null;
  try {
    const saved = document.referrer || sessionStorage.getItem('last-page');
    const url = saved && new URL(saved, location.href);
    if (url && url.origin === location.origin) last = url;
  } catch {}
  if (!link || !last || last.pathname === location.pathname) return;
  if (others && JSON.parse(others).includes(last.pathname)) return;
  if (last.pathname !== new URL(link.href).pathname) {
    link.querySelector('.draw-line').textContent = last.pathname === home ? homeLabel : label;
  }
  const to = last.pathname + last.search;
  link.href = to;
  link.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const entries = window.navigation?.entries() ?? [];
    const here = window.navigation?.currentEntry?.index ?? 0;
    // This page's own anchors sit between it and the page before
    for (let i = here - 1; i >= 0; i--) {
      const url = entries[i].url && new URL(entries[i].url);
      if (!url || url.origin !== location.origin) break;
      if (url.pathname === location.pathname) continue;
      if (url.pathname + url.search !== to) break;
      e.preventDefault();
      history.go(i - here);
      return;
    }
    try {
      sessionStorage.setItem('page-back', to);
    } catch {}
  });
})();
