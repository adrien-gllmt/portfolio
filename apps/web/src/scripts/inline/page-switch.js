(() => {
  const root = document.documentElement;
  const stored = (key, take) => {
    try {
      const value = sessionStorage.getItem(key);
      if (take) sessionStorage.removeItem(key);
      return value;
    } catch {
      return null;
    }
  };
  const store = (key, value) => {
    try {
      sessionStorage.setItem(key, value);
    } catch {}
  };
  const pageOf = (url) => url.pathname + url.search;
  const seen = (el) => {
    const box = el?.getBoundingClientRect();
    return !!box && box.width > 0 && box.bottom > 0 && box.top < innerHeight;
  };
  const after = (t, done) => t.finished.then(done, done);
  const name = (el, t) => {
    el.style.viewTransitionName = 'project-cover';
    after(t, () => el.style.removeProperty('view-transition-name'));
  };
  const flag = (className, t) => {
    root.classList.add(className);
    after(t, () => root.classList.remove(className));
  };
  // Only a known place earlier in history counts: an unknown one (index -1) is not going back
  const back = (nav) =>
    nav?.navigationType === 'traverse' && !!nav.from && nav.entry.index >= 0 && nav.entry.index < nav.from.index;
  const cardFor = (path) => {
    for (const card of document.querySelectorAll('[data-project-card]')) {
      const link = card.querySelector('a[href]');
      if (link && new URL(link.href).pathname === path) return card.querySelector('.picture');
    }
    return null;
  };
  let card = null;
  addEventListener('click', (e) => (card = e.target.closest?.('[data-project-card]') ?? null), true);
  addEventListener('pageswap', (e) => {
    const t = e.viewTransition;
    const nav = e.activation;
    if (!t || !nav) return;
    const to = new URL(nav.entry.url);
    const picture = card?.querySelector('.picture');
    const link = card?.querySelector('a[href]');
    if (nav.navigationType === 'push' && link && to.pathname === new URL(link.href).pathname && seen(picture)) {
      name(picture, t);
      store('project-cover', to.pathname);
      return;
    }
    const cover = document.getElementById('project-cover');
    // page-back: set by a back link that could not go back in history (scripts/inline/back-link.js)
    if (seen(cover) && (back(nav) || stored('page-back') === pageOf(to))) {
      name(cover, t);
      store('project-cover', location.pathname);
    }
  });
  addEventListener('pagereveal', (e) => {
    const t = e.viewTransition;
    const project = stored('project-cover', true);
    const backTo = stored('page-back', true);
    if (!t) return;
    if (back(window.navigation?.activation) || backTo === pageOf(location)) flag('page-back', t);
    if (!project) return;
    const target = project === location.pathname ? document.getElementById('project-cover') : cardFor(project);
    if (seen(target)) name(target, t);
    else flag('cover-alone', t);
  });
})();
