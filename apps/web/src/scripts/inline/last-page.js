(() => {
  const note = () => {
    try {
      sessionStorage.setItem('last-page', location.pathname + location.search);
    } catch {}
  };
  note();
  addEventListener('pageshow', note);
  addEventListener('pagehide', note);
})();
