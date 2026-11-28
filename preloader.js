import { createCalligraphy, duration } from './calligraphy.js';

const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

async function playPreloader() {
  const overlay = document.querySelector('.cha-preloader');
  const mark = overlay.querySelector('.calligraphy-mark');
  let frame;

  function finish() {
    cancelAnimationFrame(frame);
    reducedMotion.removeEventListener('change', finish);
    window.removeEventListener('pagehide', finish);
    root.classList.remove('cha-loading', 'cha-revealing');
  }

  reducedMotion.addEventListener('change', finish);
  window.addEventListener('pagehide', finish);

  try {
    const render = await createCalligraphy(mark);
    if (!root.classList.contains('cha-loading')) return finish();

    render(0);
    const start = performance.now();
    function tick(now) {
      if (!root.classList.contains('cha-loading')) return finish();
      const time = Math.min(duration, Math.max(0, now - start));
      render(time);
      if (time < duration) {
        frame = requestAnimationFrame(tick);
        return;
      }

      root.classList.add('cha-revealing');
      overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 480,
        easing: 'ease-in-out',
        fill: 'forwards',
      }).finished.then(finish, finish);
    }
    frame = requestAnimationFrame(tick);
  } catch {
    finish();
  }
}

if (root.classList.contains('cha-loading')) playPreloader();
