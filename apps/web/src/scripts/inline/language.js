// Crawlers stay on the page they asked for, so every language gets indexed
(() => {
  try {
    const data = document.currentScript.dataset;
    const samePage = JSON.parse(data.samePage);
    const saved = localStorage.getItem('lang');
    const arriving = !document.referrer || new URL(document.referrer).origin !== location.origin;
    const robot = navigator.webdriver || /bot|crawl|spider|slurp|preview|lighthouse/i.test(navigator.userAgent);
    let wanted = saved in samePage ? saved : null;
    if (!wanted && arriving && !robot) {
      const preferred = navigator.languages?.length ? navigator.languages : [navigator.language];
      wanted = preferred.map((l) => l.toLowerCase().split('-')[0]).find((l) => l in samePage) ?? null;
    }
    if (wanted && wanted !== data.lang) {
      addEventListener('pageswap', (e) => e.viewTransition?.skipTransition(), { once: true });
      location.replace(samePage[wanted] + location.search + location.hash);
    }
  } catch {}
})();
