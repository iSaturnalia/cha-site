export const duration = 5400;

const width = 332;
const height = 400;
const timingUrl = new URL('./assets/cha-calligraphy-timing.png', import.meta.url);
let timing;

function loadTiming() {
  return timing ??= (async () => {
    const image = new Image();
    image.src = timingUrl.href;
    await image.decode();

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, width, height).data;
  })();
}

export async function createCalligraphy(mark) {
  const canvas = mark.querySelector('canvas');
  const final = mark.querySelector('img');
  const context = canvas.getContext('2d');
  const [source] = await Promise.all([loadTiming(), final.decode()]);
  const output = context.createImageData(width, height);
  let previous;

  // Preserve the approved per-pixel start times, coverage and 35 ms ink ramp.
  return function render(time) {
    if (time === previous) return;
    previous = time;
    final.hidden = time < duration;
    canvas.hidden = time >= duration;
    if (time >= duration) return;

    const pixels = output.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const at = source[i] * 256 + source[i + 1];
      const progress = Math.max(0, Math.min(1, (time - at) / 35));
      pixels[i] = 244;
      pixels[i + 1] = 239;
      pixels[i + 2] = 230;
      pixels[i + 3] = source[i + 2] * progress * progress * (3 - 2 * progress);
    }
    context.putImageData(output, 0, 0);
  };
}
