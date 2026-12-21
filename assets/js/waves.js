// Draw only the moving water. All distances are in the print's coordinates.
const canvas = document.querySelector('.waves');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const { sin, cos, PI } = Math;
const day = { swell: '#0e515e', water: '#479498', foam: '#fff0cc', glint: '#fff7d9' };
const night = { swell: '#01192b', water: '#19516a', foam: '#efc785', glint: '#ffdf9c' };

// Follow the two lines of breakers in the print. The nearer one has less
// room to travel before it reaches the beach.
const breakers = [
  { start: 24, end: 1110, travel: 85, line: x => 282 - .16 * x + 5 * sin(x / 94) },
  { start: 310, end: 1020, travel: 52, line: x => 415 - .236 * x }
];

// Tapered brush marks follow the curve of the breaking wave.
function stroke(x, y, width, height) {
  ctx.beginPath();
  ctx.moveTo(x - width, y);
  ctx.quadraticCurveTo(x, y - height * .6, x + width, y + height);
  ctx.quadraticCurveTo(x, y + height * .38, x - width, y);
  ctx.fill();
}

function breakWave({ start, end, line, travel }, phase, ink) {
  const strength = sin(PI * phase);
  const angle = phase * 2 * PI;
  for (let x = start; x < end; x += 3) {
    const depth = (1200 - x) / 1100 + .32;
    const taper = Math.min(1, (x - start) / 130, (end - x) / 150);
    const curl = sin(x / 39 + angle) + .5 * cos(x / 14 - angle);
    const rise = depth * (12 + 4 * curl) * strength;
    const drift = depth * travel * (phase - .24);
    const crest = line(x) + drift - rise + sin(x / 8 + angle) * 1.5;
    const foam = (1 + curl * .58 + .22 * sin(x / 9 - angle)) * (2 + phase * rise);
    const grain = sin(x * 87.1) * cos(x * 2.8);

    ctx.globalAlpha = taper * strength * .4;
    ctx.fillStyle = ink.swell;
    stroke(x + 9, crest, 14, rise * (1.65 + grain * .3));
    ctx.fillStyle = ink.water;
    stroke(x + 8, crest + rise * .7, 12, rise * (.68 + grain * .32));
    ctx.globalAlpha = taper * strength * (.72 + grain * .2);
    ctx.fillStyle = ink.foam;
    stroke(x - 4, crest + grain * 3, 8 + grain * 3, foam * (1.15 + .45 * grain));
    stroke(x + phase * 6, crest + foam * (1 + .83 * grain), 6 + grain * 4, 2.5);
    ctx.fillRect(x + 3, crest + foam * (1.28 + grain), 2.2, 1.6);
  }
}

// Short horizontal strokes catch the light across the bay and its reflection.
// Fixed seeds keep the same flecks of light when the reader scrolls back.
function glints(time, ink) {
  for (let i = 0; i < 195; i++) {
    const reflection = i < 95;
    const x = reflection ? 1030 + 50 * sin(13 * i) : 660 + 345 * cos(7 * i);
    const y = 22 + (i * 73 % (reflection ? 100 : 118));
    if (x > 776 && x < 876 && y < 83) continue; // Sailboat
    const phase = i * 3.1 + time * 12;
    const light = (1 + sin(phase)) / 2;
    ctx.globalAlpha = light * light * (reflection ? .84 : .42);
    ctx.fillStyle = reflection ? ink.glint : ink.foam;
    ctx.fillRect(x + 9 * cos(phase), y + 3 * sin(phase), 2 + 17 * light * light, 1.6);
  }
}

let pending = false;
function paint() {
  pending = false;
  const bottom = canvas.getBoundingClientRect().bottom;
  if (bottom <= 0) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (reduced.matches || scrollY <= 0) return;

  canvas.style.opacity = Math.min(1, scrollY / 55);
  const ink = document.documentElement.dataset.theme === 'night' ? night : day;
  // Anchor the tide to the scroll position, so backtracking retraces each crest.
  const time = 2.7 * scrollY / (scrollY + bottom);
  breakWave(breakers[0], time % 1, ink);
  breakWave(breakers[1], (time + .48) % 1, ink);
  glints(time, ink);
}

function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(paint);
}

function syncMotion() {
  if (reduced.matches) {
    window.removeEventListener('scroll', schedule);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  } else {
    window.addEventListener('scroll', schedule, { passive: true });
    schedule();
  }
}

if (ctx) {
  syncMotion();
  reduced.addEventListener('change', syncMotion);
  window.addEventListener('resize', schedule);
  new MutationObserver(schedule).observe(document.documentElement, { attributeFilter: ['data-theme'] });
}
