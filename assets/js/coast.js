const root = document.documentElement;
const switches = document.querySelectorAll('.theme, .orb');
const scenery = new URL('../images/coast/', document.currentScript.src);
const systemDark = matchMedia('(prefers-color-scheme: dark)');
let themeOverride = root.dataset.theme;

function syncTheme() {
  showTheme(themeOverride ? themeOverride === 'night' : systemDark.matches);
}

function showTheme(night) {
  root.dataset.theme = night ? 'night' : 'day';
  for (const button of switches) {
    button.setAttribute('aria-pressed', String(night));
    button.title = night ? 'Switch to day' : 'Switch to night';
  }
}

async function changeTheme() {
  if (root.classList.contains('switching')) return;
  const night = root.dataset.theme !== 'night';
  const apply = () => {
    showTheme(night);
    // Switching back to the current system theme restores automatic changes.
    themeOverride = night === systemDark.matches ? null : root.dataset.theme;
    try {
      if (themeOverride) localStorage.setItem('coast-theme', themeOverride);
      else localStorage.removeItem('coast-theme');
    } catch {}
  };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return apply();
  }
  root.classList.add('switching');
  try {
    const orb = document.querySelector('.orb');
    if (orb) {
      // Decode the print before the browser takes the second snapshot.
      const image = new Image();
      image.src = new URL(night ? 'night.webp' : 'day.webp', scenery);
      await image.decode().catch(() => {});
    }
    const { x, y, width, height } = (orb || this).getBoundingClientRect();
    root.style.setProperty('--origin', (x + width / 2) + 'px ' + (y + height / 2) + 'px');
    await document.startViewTransition(apply).finished;
  } finally {
    root.classList.remove('switching');
  }
}

syncTheme();
systemDark.addEventListener('change', syncTheme);
for (const button of switches) {
  button.hidden = false;
  button.addEventListener('click', changeTheme);
}
function restoreTheme() {
  try {
    const theme = localStorage.getItem('coast-theme');
    themeOverride = theme === 'day' || theme === 'night' ? theme : null;
  } catch {}
  syncTheme();
}
window.addEventListener('pageshow', restoreTheme);
window.addEventListener('storage', event => {
  if (event.key === 'coast-theme' || event.key === null) restoreTheme();
});

const search = document.querySelector('.search');
if (search) {
  const input = search.querySelector('input');
  const rows = Array.from(document.querySelectorAll('.writing-list li'));
  // Match word beginnings so "AI" doesn't return "reclaim".
  function words(text) {
    return text.toLowerCase().replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
  }
  const index = rows.map(row => words(row.textContent + ' ' + row.dataset.topics));
  function filter() {
    const query = words(input.value);
    rows.forEach((row, i) => {
      row.hidden = !query.every(term => index[i].some(word => word.startsWith(term)));
    });
    document.querySelector('.empty').hidden = rows.some(row => !row.hidden);
  }
  search.hidden = false;
  input.addEventListener('input', filter);
  window.addEventListener('pageshow', filter);
}

const contact = document.querySelector('#contact');
if (contact.showModal) {
  const status = contact.querySelector('.copy-status');
  for (const link of document.querySelectorAll('[data-contact]')) {
    link.addEventListener('click', event => {
      event.preventDefault();
      status.textContent = '';
      contact.showModal();
    });
  }
  if (navigator.clipboard) {
    const copy = contact.querySelector('.copy');
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(contact.querySelector('.address a').textContent);
        status.textContent = 'Email address copied';
      } catch {
        status.textContent = 'Select the address above to copy it.';
      }
    });
  }
}

const lightbox = document.querySelector('.lightbox');
if (lightbox?.showModal) {
  for (const image of document.querySelectorAll('.prose img')) {
    if (image.closest('a')) continue;
    const zoom = document.createElement('button');
    zoom.className = 'zoom';
    zoom.setAttribute('aria-label', 'Enlarge image — ' + image.alt);
    image.before(zoom);
    zoom.append(image);
    zoom.addEventListener('click', () => {
      const enlarged = lightbox.querySelector('img');
      enlarged.src = image.src;
      enlarged.alt = image.alt;
      lightbox.showModal();
    });
  }
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}
