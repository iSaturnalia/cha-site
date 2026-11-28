import { createCalligraphy, duration } from './calligraphy.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value) => Math.min(1, Math.max(0, value));

const scenes = [...document.querySelectorAll('[data-ink-stage]')].map((element) => {
  const { inkOrigin, inkStart, inkEnd, inkPoint, inkBeforeEnd, inkMinStart, inkMinSpan } = element.dataset;
  return {
    element,
    fromPageTop: inkOrigin === 'page',
    startAt: Number(inkStart ?? 0),
    endAt: Number(inkEnd),
    point: Number(inkPoint ?? 0),
    beforeEnd: Number(inkBeforeEnd ?? 0),
    minStart: Number(inkMinStart ?? 0),
    minSpan: Number(inkMinSpan ?? 0),
    signature: element.querySelector('[data-signature]'),
    fill: element.querySelector('[data-ink-fill]'),
    paths: [...element.querySelectorAll('[data-ink-path]')].map((path) => ({
      path,
      previous: 1,
    })),
  };
});

let frame = 0;
let layoutDirty = true;
let listeners;

function measureScenes() {
  const height = window.innerHeight;
  const top = window.scrollY;
  const limit = document.documentElement.scrollHeight - height;
  for (const scene of scenes) {
    const rect = scene.element.getBoundingClientRect();
    scene.visibleFrom = top + rect.top - height;
    scene.visibleUntil = top + rect.bottom;
    if (scene.fromPageTop) {
      scene.start = scene.startAt * height;
      scene.end = scene.endAt * height;
      continue;
    }
    const anchor = top + rect.top + rect.height * scene.point;
    scene.start = Math.max(scene.minStart * height, anchor - scene.startAt * height);
    scene.end = Math.max(scene.start + scene.minSpan * height, anchor - scene.endAt * height);
    if (scene.beforeEnd) {
      scene.end = Math.min(scene.end, limit - scene.beforeEnd);
      scene.start = Math.min(scene.start, scene.end - Math.min(120, limit / 2));
    }
  }
  layoutDirty = false;
}

function paint(scene, progress) {
  scene.render?.(progress * duration);
  if (scene.fill && progress !== scene.previousFill) {
    scene.fill.setAttribute('height', Number(scene.fill.dataset.inkFill) * progress);
    scene.previousFill = progress;
  }
  for (const segment of scene.paths) {
    if (progress === segment.previous) continue;
    segment.path.setAttribute('stroke-dashoffset', 1 - progress);
    if (!progress || !segment.previous) segment.path.setAttribute('visibility', progress ? 'visible' : 'hidden');
    segment.previous = progress;
  }
}

function update() {
  frame = 0;
  if (layoutDirty) measureScenes();
  const top = window.scrollY;
  for (const scene of scenes) {
    if (top < scene.visibleFrom || top > scene.visibleUntil) continue;
    paint(scene, clamp((top - scene.start) / Math.max(1, scene.end - scene.start)));
  }
}

function schedule() {
  if (listeners && !frame) frame = requestAnimationFrame(update);
}

function layoutChanged() {
  layoutDirty = true;
  schedule();
}

const layoutObserver = 'ResizeObserver' in window ? new ResizeObserver(layoutChanged) : null;

function stop() {
  listeners?.abort();
  listeners = undefined;
  layoutObserver?.disconnect();
  cancelAnimationFrame(frame);
  frame = 0;
}

function start() {
  stop();
  if (reducedMotion.matches) {
    for (const scene of scenes) paint(scene, 1);
    return;
  }

  for (const scene of scenes) {
    if (scene.signature && !scene.loading) {
      scene.loading = createCalligraphy(scene.signature).then((render) => {
        scene.render = render;
        render(reducedMotion.matches ? duration : 0);
        schedule();
      }).catch(() => {
        // Keep the original mark available when the timing map is unavailable.
      }).finally(() => {
        scene.signature.dataset.inkReady = '';
      });
    }
  }
  listeners = new AbortController();
  const { signal } = listeners;
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', layoutChanged, { signal });
  window.addEventListener('load', layoutChanged, { once: true, signal });
  layoutObserver?.observe(document.body);
  for (const { element } of scenes) layoutObserver?.observe(element);
  layoutDirty = true;
  update();
}

window.addEventListener('pagehide', stop);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) start();
});
reducedMotion.addEventListener('change', start);
start();
