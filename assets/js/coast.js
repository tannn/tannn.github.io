const root = document.documentElement;
const switches = document.querySelectorAll('.theme, .orb');
const scenery = new URL('../images/coast/', document.currentScript.src);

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
    try { localStorage.setItem('coast-theme', root.dataset.theme); } catch {}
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

showTheme(root.dataset.theme === 'night');
for (const button of switches) {
  button.hidden = false;
  button.addEventListener('click', changeTheme);
}
window.addEventListener('pageshow', () => {
  try { showTheme(localStorage.getItem('coast-theme') === 'night'); } catch {}
});

const clock = document.querySelector('.local-time');
if (clock) {
  const pacific = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles'
  });
  function tick() {
    const now = new Date();
    const time = clock.querySelector('time');
    time.dateTime = now.toISOString();
    time.textContent = pacific.format(now);
    setTimeout(tick, 60000 - now.getTime() % 60000);
  }
  tick();
  clock.hidden = false;
}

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

// Two overlapping swells of filtered noise, synthesized only after a tap.
function makeSurf(audio) {
  const noise = audio.createBuffer(2, audio.sampleRate * 6, audio.sampleRate);
  for (let channel = 0; channel < noise.numberOfChannels; channel++) {
    const samples = noise.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const volume = audio.createGain();
  volume.gain.value = 0;
  volume.connect(audio.destination);
  for (const [frequency, period] of [[440, 9], [1250, 13]]) {
    const source = audio.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    filter.Q.value = -4;
    const wash = audio.createGain();
    wash.gain.value = frequency === 440 ? .45 : .2;
    const cycle = audio.createOscillator();
    cycle.frequency.value = 1 / period;
    const depth = audio.createGain();
    depth.gain.value = wash.gain.value * .75;
    cycle.connect(depth).connect(wash.gain);
    source.connect(filter).connect(wash).connect(volume);
    cycle.start();
    source.start(0, period % 6);
  }
  return volume;
}

const surf = document.querySelector('.surf');
if (surf && window.AudioContext) {
  let audio, volume, pause;
  function play(enabled) {
    clearTimeout(pause);
    if (enabled) {
      audio ??= new AudioContext();
      audio.resume();
      volume ??= makeSurf(audio);
    } else {
      pause = setTimeout(() => audio.suspend(), 700);
    }
    volume.gain.setTargetAtTime(enabled ? .6 : 0, audio.currentTime, enabled ? .35 : .08);
    surf.setAttribute('aria-pressed', String(enabled));
    surf.title = enabled ? 'Pause ocean sounds' : 'Play ocean sounds';
  }
  surf.hidden = false;
  surf.addEventListener('click', () => play(surf.getAttribute('aria-pressed') !== 'true'));
  window.addEventListener('pagehide', () => { if (audio) play(false); });
}
