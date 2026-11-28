(() => {
  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  root.classList.add('cha-scroll-ink');
  // Restore access if the player or an asset cannot load.
  setTimeout(() => root.classList.remove('cha-loading', 'cha-scroll-ink'), 10000);
  const key = 'cha-preloader-played';
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    const navigation = performance.getEntriesByType('navigation')[0];
    const siteRoot = new URL('.', document.currentScript.src).href;
    if (document.referrer.startsWith(siteRoot) || navigation?.type !== 'navigate') return;
  }

  root.classList.add('cha-loading');
})();
