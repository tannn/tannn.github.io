// Draw the shimmer over the static ocean. All distances are in the print's coordinates.
const canvas = document.querySelector('.waves');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const { sin, cos } = Math;
const day = { bay: '#fff0cc', glint: '#fff7d9' };
const night = { bay: '#efc785', glint: '#ffdf9c' };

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
    ctx.fillStyle = reflection ? ink.glint : ink.bay;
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
  const time = 2.7 * scrollY / (scrollY + bottom);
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
