(() => {
  const cms = document.currentScript.dataset.cms;
  const host = window.opener ?? (window.parent !== window ? window.parent : null);
  host?.postMessage({ type: 'payload-live-preview', ready: true }, cms);
  let timer;
  addEventListener('message', (e) => {
    if (e.origin !== cms || e.data?.type !== 'payload-document-event') return;
    clearTimeout(timer);
    timer = setTimeout(() => location.reload(), 300);
  });
})();
