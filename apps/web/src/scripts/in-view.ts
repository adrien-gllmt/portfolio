const waiting = document.querySelectorAll('[data-play="off"]');

if (waiting.length) {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute('data-play', 'on');
        seen.unobserve(target);
      }
    },
    // In pixels: a shape that runs off the screen never shows a set share of itself
    { rootMargin: '0px 0px -160px' },
  );
  waiting.forEach((shape) => seen.observe(shape));
}
