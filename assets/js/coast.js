const root = document.documentElement;
const switches = document.querySelectorAll('.theme, .orb');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
let themeOverride = root.dataset.theme;

function syncTheme() {
  showTheme(themeOverride ? themeOverride === 'night' : systemDark.matches);
}

function showTheme(night) {
  const scheme = night ? 'only dark' : 'only light';
  root.dataset.theme = night ? 'night' : 'day';
  root.style.colorScheme = scheme;
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', scheme);
  for (const button of switches) {
    button.setAttribute('aria-pressed', String(night));
    button.title = night ? 'Switch to day' : 'Switch to night';
  }
  // Flush custom-property invalidation synchronously (prevents stale text colors in view transitions).
  if (document.body) void getComputedStyle(document.body).color;
}

async function changeTheme(event) {
  if (root.classList.contains('switching')) return;
  if (this.classList.contains('orb') && event?.detail > 0) this.blur();
  const night = root.dataset.theme !== 'night';
  const apply = () => {
    showTheme(night);
    window.__coastWaveSyncTheme?.(true);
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
    const orbRect = orb?.getBoundingClientRect();
    const orbVisible = orbRect && orbRect.width > 0 && orbRect.bottom > 0 && orbRect.top < window.innerHeight;
    const { x, y, width, height } = orbVisible ? orbRect : this.getBoundingClientRect();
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
