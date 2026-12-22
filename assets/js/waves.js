// Full-site interactive coastal ocean for the homepage.
// Calm and breathing in ambient mode; accelerates and ripples as you browse.
// Adapts seamlessly between day (light) and night (dark) themes.

const canvas = document.querySelector('.ocean');
const ctx = canvas?.getContext('2d', { alpha: false });
const orb = document.querySelector('.orb');
const headingEl = document.querySelector('.intro-content h1');
const contactsEl = document.querySelector('.intro-content .contacts');
const mastEl = document.querySelector('.mast');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const systemDark = matchMedia('(prefers-color-scheme: dark)');

const { sin, cos, exp, min, max, abs, pow, hypot, PI } = Math;
const TAU = PI * 2;

const LAYER_COUNT = 12;

// Palettes tailored to Tanner's coastal editorial identity in both light and dark modes.
const DAY = {
  skyTop: [253, 248, 236],       // #fdf8ec warm cream paper sky
  skyMid: [252, 237, 209],       // #fcedd1 sunlit coastal ivory
  skyHorizon: [248, 217, 173],   // #f8d9ad golden coastal horizon mist
  sunCore: [240, 96, 44],        // #f0602c warm terracotta sun
  sunEdge: [215, 62, 22],        // #d73e16 sunset vermilion edge
  haloInner: [255, 202, 126],    // #ffca7e warm solar bloom
  haloOuter: [253, 233, 192],    // #fde9c0 soft outer glow
  cloud: [240, 178, 118],        // warm sunlit horizon wisps
  // Ocean ramps: [horizon, upperMid, lowerMid, foreground]
  crest: [
    [226, 238, 233],             // sunlit horizon sea-mist
    [176, 214, 213],             // coastal sea-glass aqua
    [104, 172, 182],             // vibrant Pacific turquoise
    [46, 118, 134],              // lush foreground Pacific teal
  ],
  trough: [
    [194, 218, 216],             // misty bay trough
    [126, 182, 187],             // mid-sea depth
    [58, 128, 142],              // rich turquoise shadow
    [20, 72, 88],                // deep coastal slate-teal
  ],
  foam: [255, 251, 240],         // warm cream seafoam
  rim: [255, 250, 238],          // sunlit crest sheen
  contour: [253, 246, 228],      // woodblock swell contours
  glintWarm: [246, 132, 62],     // sunset coral-gold reflection
  glintHot: [255, 246, 220],     // liquid gold specular highlight
  wake: [255, 251, 240],         // sunlit wake sparkle
};

const NIGHT = {
  skyTop: [4, 16, 27],           // #04101b deep midnight
  skyMid: [7, 26, 42],           // #071a2a pelagic night sky
  skyHorizon: [13, 45, 68],      // #0d2d44 moonlit horizon haze
  sunCore: [255, 246, 218],      // #fff6da luminous ivory moon
  sunEdge: [240, 194, 118],      // #f0c276 warm amber rim
  haloInner: [255, 206, 128],    // #ffce80 warm lunar corona
  haloOuter: [54, 112, 144],     // #367090 cool night atmosphere
  cloud: [118, 150, 166],        // faint moonlit cloud wisps
  crest: [
    [15, 50, 74],                // moonlit horizon swell
    [21, 68, 96],                // mid-bay nocturnal teal
    [28, 86, 118],               // pelagic moonlit crest
    [24, 78, 110],               // foreground night swell
  ],
  trough: [
    [9, 32, 49],                 // deep horizon trough
    [10, 38, 57],                // midnight bay shadow
    [11, 44, 67],                // deep Pacific indigo
    [5, 20, 33],                 // abyssal foreground shadow
  ],
  foam: [170, 218, 230],         // moonlit silver-aqua foam
  rim: [138, 196, 214],          // soft lunar crest sheen
  contour: [118, 178, 200],      // nocturnal current contours
  glintWarm: [255, 174, 98],     // warm amber moonpath (matches --accent)
  glintHot: [255, 244, 214],     // liquid silver-gold moon shimmer
  wake: [152, 228, 236],         // delicate coastal bioluminescent wake
};

// Fixed deterministic stars for the night sky
const STARS = Array.from({ length: 48 }, (_, i) => {
  const s1 = sin(i * 127.1 + 311.7) * 43758.5453;
  const s2 = sin(i * 269.5 + 183.3) * 43758.5453;
  const s3 = sin(i * 419.2 + 74.7) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const r2 = s2 - Math.floor(s2);
  const r3 = s3 - Math.floor(s3);
  return {
    x: r1,
    y: 0.04 + r2 * 0.84,
    size: 0.65 + r3 * 1.25,
    phase: r3 * TAU,
    rate: 0.55 + r1 * 1.15,
    bright: 0.35 + r2 * 0.65,
  };
});

// Subtle drifting coastal cloud streaks
const CLOUDS = [
  { x: 0.48, y: 0.34, w: 0.24, h: 0.011, speed: 0.0020, alpha: 0.22 },
  { x: 0.64, y: 0.56, w: 0.30, h: 0.012, speed: 0.0015, alpha: 0.26 },
  { x: 0.34, y: 0.72, w: 0.22, h: 0.009, speed: 0.0024, alpha: 0.18 },
  { x: 0.78, y: 0.80, w: 0.25, h: 0.010, speed: 0.0013, alpha: 0.20 },
];

// Per-layer physical parameters (horizon 0 -> foreground LAYER_COUNT - 1)
const LAYERS = Array.from({ length: LAYER_COUNT }, (_, i) => {
  const t = i / (LAYER_COUNT - 1);
  const depth = pow(t, 1.54);
  return {
    i,
    t,
    depth,
    wavelength: 210 + depth * 645,
    baseAmp: 3.2 + depth * 20.5,
    speed1: 0.52 + depth * 1.05,
    speed2: 0.40 + depth * 0.80,
    speed3: 0.76 + depth * 1.18,
    speed4: 1.12 + depth * 1.58,
    seed1: i * 1.93 + 0.4,
    seed2: i * 3.17 + 1.1,
    seed3: i * 4.71 + 2.3,
    seed4: i * 6.29 + 0.7,
    breathPhase: i * 0.58,
    dir: i % 3 === 1 ? -0.9 : 1,
  };
});

function isNightTheme() {
  const explicit = document.documentElement.dataset.theme;
  if (explicit === 'night') return true;
  if (explicit === 'day') return false;
  return systemDark.matches;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function mixRGB(c1, c2, t) {
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * t),
    Math.round(c1[1] + (c2[1] - c1[1]) * t),
    Math.round(c1[2] + (c2[2] - c1[2]) * t),
  ];
}

function sampleRamp(ramp, depth) {
  const scaled = max(0, min(1, depth)) * (ramp.length - 1);
  const idx = Math.floor(scaled);
  const next = min(ramp.length - 1, idx + 1);
  return mixRGB(ramp[idx], ramp[next], scaled - idx);
}

function rgba(rgb, a = 1) {
  if (a >= 0.999) return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;
}

// Tiny cached coastal-paper grain pattern
function createGrainPattern(context) {
  const tile = document.createElement('canvas');
  tile.width = 96;
  tile.height = 96;
  const gctx = tile.getContext('2d');
  if (!gctx) return null;
  const img = gctx.createImageData(96, 96);
  const data = img.data;
  let seed = 1337;
  for (let p = 0; p < data.length; p += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = seed & 255;
    data[p] = v;
    data[p + 1] = v;
    data[p + 2] = v;
    data[p + 3] = 10;
  }
  gctx.putImageData(img, 0, 0);
  return context.createPattern(tile, 'repeat');
}

if (canvas && ctx) {
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = min(window.devicePixelRatio || 1, 2);

  // Pre-allocated curve sample buffers
  let samples = 112;
  let xs = new Float32Array(samples + 1);
  let ys = new Float32Array(samples + 1);
  let peaks = new Float32Array(samples + 1);
  let stirs = new Float32Array(samples + 1);
  let baseYs = new Float32Array(LAYER_COUNT);

  const grainPattern = createGrainPattern(ctx);

  // Continuous physics state
  let themeMix = isNightTheme() ? 1 : 0;
  let targetThemeMix = themeMix;

  let energy = 0;            // 0 = pure ambient calm, 1 = brisk lively browsing surf
  let energyImpulse = 0;     // accumulates browsing activity smoothly
  let scrollSurge = 0;       // gentle signed scroll momentum
  let phase = 0;             // monotonic integrated wave phase (never jumps on speed change)
  let ripplePhase = 0;       // capillary & glint phase
  let ambientTime = 0;       // steady ambient breathing clock
  let waveMode = 'ambient';

  let lastScrollY = window.scrollY;
  let smoothScrollY = window.scrollY;
  let pointerX = -9999;
  let pointerY = -9999;
  let pointerActive = false;
  let pointerTrailDist = 0;
  let lastWakeTime = 0;

  // Propagating interactive wave packets (pointer wake + click plunge ripples)
  const ripples = [];
  const MAX_RIPPLES = 24;

  // Measured hero layout metrics (computed on resize/load so orb & horizon never collide with text)
  let restHorizonY = height * 0.34;
  let restCelestialX = width * 0.785;
  let restCelestialY = height * 0.22;
  let celestialR = 64;

  // Live scrolled geometry
  let horizonY = restHorizonY;
  let celestialX = restCelestialX;
  let celestialY = restCelestialY;

  function measureHeroLayout() {
    const sy = window.scrollY;
    const desktop = width >= 832;
    const tablet = width >= 640;

    const mastBottom = mastEl ? mastEl.getBoundingClientRect().bottom + sy : (desktop ? 104 : 78);
    const h1Rect = headingEl?.getBoundingClientRect();
    const contactsRect = contactsEl?.getBoundingClientRect();
    const h1Right = h1Rect ? h1Rect.right : width * 0.55;
    const contactsBottom = contactsRect ? contactsRect.bottom + sy : height * 0.44;

    celestialR = max(32, min(80, min(width, height) * (desktop ? 0.086 : 0.092)));
    restCelestialX = width * (desktop ? 0.79 : 0.77);

    // Can the sun/moon sit comfortably to the right of the hero display title?
    const sideBySideClear = desktop && (restCelestialX - celestialR > h1Right + 32);

    if (sideBySideClear) {
      restHorizonY = height * 0.345;
      const clearTop = mastBottom + celestialR + 12;
      restCelestialY = max(clearTop, restHorizonY - celestialR * 1.12);
      // Ensure horizon stays just beneath the lower edge of the sun/moon
      restHorizonY = max(restHorizonY, restCelestialY + celestialR * 1.08);
    } else {
      // Narrow desktop, tablet, and mobile: float the sun/moon cleanly BELOW
      // the hero action row and ABOVE the ocean horizon so it never overlaps text or icons.
      const gapBelowContacts = tablet ? 24 : 20;
      restCelestialY = contactsBottom + gapBelowContacts + celestialR;
      restHorizonY = max(
        height * (tablet ? 0.52 : 0.54),
        restCelestialY + celestialR * 1.06
      );
    }
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    samples = max(72, min(152, Math.round(width / 11)));
    xs = new Float32Array(samples + 1);
    ys = new Float32Array(samples + 1);
    peaks = new Float32Array(samples + 1);
    stirs = new Float32Array(samples + 1);
    const pad = 28;
    const span = width + pad * 2;
    for (let s = 0; s <= samples; s++) {
      xs[s] = -pad + (s / samples) * span;
    }
    measureHeroLayout();
  }

  function layerIndexForY(clientY) {
    const oceanSpan = max(160, height - horizonY);
    const rel = max(0, min(1, (clientY - horizonY) / oceanSpan));
    return pow(rel, 1 / 1.54) * (LAYER_COUNT - 1);
  }

  function addRipple(x, y, { strength, isClick = false } = {}) {
    if (y < horizonY - 40 && !isClick) return;
    const clampedY = max(horizonY + 8, y);
    const layerF = layerIndexForY(clampedY);
    const depth = pow(layerF / (LAYER_COUNT - 1), 1.54);
    if (ripples.length >= MAX_RIPPLES) ripples.shift();
    ripples.push({
      x,
      layerF,
      strength: strength * (0.48 + depth * 0.95),
      age: 0,
      decay: isClick ? 1.6 : 0.98,
      maxAge: isClick ? 4.4 : 2.7,
      speed: (isClick ? 225 : 150) * (0.65 + depth * 0.65),
      k: (isClick ? 0.036 : 0.046) / (0.65 + depth * 0.55),
      width: (isClick ? 58 : 40) * (0.7 + depth * 0.6),
      isClick,
    });
  }

  function boostBrowsing(amount, surgeDelta = 0) {
    energyImpulse = min(3.8, energyImpulse + amount);
    if (surgeDelta) {
      scrollSurge = max(-1.8, min(1.8, scrollSurge + surgeDelta));
    }
  }

  // --- Browsing & direct water interaction listeners ---

  window.addEventListener('scroll', () => {
    const sy = window.scrollY;
    const dy = sy - lastScrollY;
    lastScrollY = sy;
    const mag = abs(dy);
    if (mag > 0.5) {
      boostBrowsing(min(0.75, mag * 0.0054), Math.sign(dy) * min(0.5, mag * 0.0034));
    }
  }, { passive: true });

  window.addEventListener('wheel', (event) => {
    const mag = abs(event.deltaY) + abs(event.deltaX) * 0.5;
    if (mag > 1) {
      boostBrowsing(min(0.46, mag * 0.0031), Math.sign(event.deltaY) * min(0.3, mag * 0.002));
    }
  }, { passive: true });

  window.addEventListener('pointermove', (event) => {
    const x = event.clientX;
    const y = event.clientY;
    if (pointerActive) {
      const dist = hypot(x - pointerX, y - pointerY);
      if (dist > 1) {
        boostBrowsing(min(0.36, dist * 0.0027));
        pointerTrailDist += dist;
        const now = performance.now();
        if (pointerTrailDist > 24 && now - lastWakeTime > 46) {
          pointerTrailDist = 0;
          lastWakeTime = now;
          const wakeStrength = min(14, 3.6 + dist * 0.15);
          addRipple(x, y, { strength: wakeStrength, isClick: false });
        }
      }
    }
    pointerX = x;
    pointerY = y;
    pointerActive = true;
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    pointerActive = false;
  }, { passive: true });

  window.addEventListener('pointerdown', (event) => {
    boostBrowsing(0.38);
    addRipple(event.clientX, event.clientY, { strength: 20, isClick: true });
  }, { passive: true });

  // Sympathetic subtle lift when hovering links, buttons, or article cards
  document.addEventListener('pointerover', (event) => {
    const target = event.target?.closest?.('a, button, .story');
    if (!target) return;
    boostBrowsing(0.13);
    const rect = target.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = max(horizonY + 12, rect.top + rect.height * 0.55);
    addRipple(cx, cy, { strength: 6, isClick: false });
  }, { passive: true });

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Tab', 'Home', 'End'].includes(event.key)) {
      boostBrowsing(0.28);
    }
  }, { passive: true });

  function updateGeometry() {
    // Gentle vertical parallax as the reader browses down the homepage:
    // the horizon glides smoothly upward near the top edge so living swells
    // fill the viewport behind Latest writing and the footer, while the sun/moon
    // scrolls cleanly above the top edge so it never crowds scrolled headings.
    const maxHorizonRise = max(0, restHorizonY - height * 0.025);
    const horizonRise = min(maxHorizonRise, smoothScrollY * 0.48);
    horizonY = restHorizonY - horizonRise;

    celestialX = restCelestialX;
    celestialY = restCelestialY - smoothScrollY * 0.88;

    if (orb) {
      const visible = celestialY + celestialR > 0 && celestialY - celestialR < height;
      const d = celestialR * 2;
      orb.style.width = `${d.toFixed(1)}px`;
      orb.style.height = `${d.toFixed(1)}px`;
      orb.style.transform = `translate3d(${(celestialX - celestialR).toFixed(1)}px, ${(celestialY - celestialR).toFixed(1)}px, 0)`;
      orb.style.pointerEvents = visible ? 'auto' : 'none';
      orb.tabIndex = visible ? 0 : -1;
    }

    const oceanSpan = max(height * 0.55, height - horizonY);
    for (let i = 0; i < LAYER_COUNT; i++) {
      baseYs[i] = horizonY + 2 + LAYERS[i].depth * oceanSpan * 0.96;
    }
  }

  function drawSky(tMix) {
    const skyTop = mixRGB(DAY.skyTop, NIGHT.skyTop, tMix);
    const skyMid = mixRGB(DAY.skyMid, NIGHT.skyMid, tMix);
    const skyHor = mixRGB(DAY.skyHorizon, NIGHT.skyHorizon, tMix);

    const gradBottom = max(horizonY + 20, 44);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, gradBottom);
    skyGrad.addColorStop(0, rgba(skyTop));
    skyGrad.addColorStop(0.56, rgba(skyMid));
    skyGrad.addColorStop(1, rgba(skyHor));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle stars in night mode
    if (tMix > 0.03 && horizonY > 36) {
      const starMaxY = horizonY - 8;
      for (let s = 0; s < STARS.length; s++) {
        const st = STARS[s];
        const sx = st.x * width;
        const sy = st.y * starMaxY;
        const distMoon = hypot(sx - celestialX, sy - celestialY);
        if (distMoon < celestialR * 1.9) continue;
        const horFade = min(1, (horizonY - sy) / 72);
        const twinkle = 0.52 + 0.48 * sin(ambientTime * st.rate + st.phase);
        const alpha = tMix * st.bright * twinkle * horFade * 0.78;
        if (alpha < 0.02) continue;
        ctx.fillStyle = `rgba(255, 245, 220, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, st.size, 0, TAU);
        ctx.fill();
      }
    }

    // Celestial atmospheric halo + Sun / Moon disc
    if (celestialY + celestialR * 4.5 > 0) {
      const haloInner = mixRGB(DAY.haloInner, NIGHT.haloInner, tMix);
      const haloOuter = mixRGB(DAY.haloOuter, NIGHT.haloOuter, tMix);
      const haloR = celestialR * 3.9;
      const halo = ctx.createRadialGradient(
        celestialX, celestialY, celestialR * 0.4,
        celestialX, celestialY, haloR
      );
      halo.addColorStop(0, rgba(haloInner, mix(0.46, 0.34, tMix)));
      halo.addColorStop(0.42, rgba(haloOuter, mix(0.24, 0.14, tMix)));
      halo.addColorStop(1, rgba(haloOuter, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, haloR, 0, TAU);
      ctx.fill();

      const core = mixRGB(DAY.sunCore, NIGHT.sunCore, tMix);
      const edge = mixRGB(DAY.sunEdge, NIGHT.sunEdge, tMix);
      const discGrad = ctx.createRadialGradient(
        celestialX - celestialR * 0.24, celestialY - celestialR * 0.26, celestialR * 0.1,
        celestialX, celestialY, celestialR * 1.15
      );
      discGrad.addColorStop(0, rgba(core));
      discGrad.addColorStop(1, rgba(edge));

      ctx.save();
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, celestialR, 0, TAU);
      ctx.fillStyle = discGrad;
      ctx.fill();

      // Soft feathered atmospheric shading on the moon (no hard circular edges)
      if (tMix > 0.05) {
        ctx.clip();
        const softSpots = [
          [-0.24, -0.10, 0.62, 0.16],
          [0.26, 0.20, 0.56, 0.14],
          [0.10, -0.34, 0.42, 0.10],
          [-0.08, 0.36, 0.48, 0.11],
        ];
        for (const [ox, oy, sr, sa] of softSpots) {
          const sx = celestialX + celestialR * ox;
          const sy = celestialY + celestialR * oy;
          const rad = celestialR * sr;
          const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
          sg.addColorStop(0, `rgba(182, 138, 76, ${(tMix * sa).toFixed(3)})`);
          sg.addColorStop(0.55, `rgba(182, 138, 76, ${(tMix * sa * 0.45).toFixed(3)})`);
          sg.addColorStop(1, 'rgba(182, 138, 76, 0)');
          ctx.fillStyle = sg;
          ctx.fillRect(celestialX - celestialR, celestialY - celestialR, celestialR * 2, celestialR * 2);
        }
        // Gentle luminous top-left crescent rim sheen
        const sheen = ctx.createRadialGradient(
          celestialX - celestialR * 0.35, celestialY - celestialR * 0.35, 0,
          celestialX, celestialY, celestialR * 1.1
        );
        sheen.addColorStop(0, `rgba(255, 252, 238, ${(tMix * 0.28).toFixed(3)})`);
        sheen.addColorStop(0.65, 'rgba(255, 252, 238, 0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(celestialX - celestialR, celestialY - celestialR, celestialR * 2, celestialR * 2);
      }
      ctx.restore();
    }

    // Whisper-soft coastal cloud streaks drifting lazily across the sky
    if (horizonY > 48) {
      const cloudColor = mixRGB(DAY.cloud, NIGHT.cloud, tMix);
      for (let c = 0; c < CLOUDS.length; c++) {
        const cl = CLOUDS[c];
        const drift = (cl.x + ambientTime * cl.speed) % 1.34 - 0.17;
        const cx = drift * width;
        const cy = horizonY * cl.y;
        const cw = cl.w * width;
        const ch = max(4, horizonY * cl.h);
        const cg = ctx.createLinearGradient(cx - cw * 0.5, cy, cx + cw * 0.5, cy);
        const a = cl.alpha * mix(0.82, 0.42, tMix);
        cg.addColorStop(0, rgba(cloudColor, 0));
        cg.addColorStop(0.28, rgba(cloudColor, a));
        cg.addColorStop(0.72, rgba(cloudColor, a * 0.9));
        cg.addColorStop(1, rgba(cloudColor, 0));
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, cw * 0.5, ch, 0, 0, TAU);
        ctx.fill();
      }
    }

    // Soft glowing horizon mist blending sky seamlessly into distant swells
    const horGlow = ctx.createLinearGradient(0, horizonY - 28, 0, horizonY + 22);
    horGlow.addColorStop(0, rgba(skyHor, 0));
    horGlow.addColorStop(0.55, rgba(skyHor, mix(0.62, 0.40, tMix)));
    horGlow.addColorStop(1, rgba(skyHor, 0));
    ctx.fillStyle = horGlow;
    ctx.fillRect(0, horizonY - 28, width, 50);
  }

  function drawOcean(tMix) {
    const foamColor = mixRGB(DAY.foam, NIGHT.foam, tMix);
    const rimColor = mixRGB(DAY.rim, NIGHT.rim, tMix);
    const contourColor = mixRGB(DAY.contour, NIGHT.contour, tMix);
    const glintWarm = mixRGB(DAY.glintWarm, NIGHT.glintWarm, tMix);
    const glintHot = mixRGB(DAY.glintHot, NIGHT.glintHot, tMix);
    const wakeColor = mixRGB(DAY.wake, NIGHT.wake, tMix);

    const energyAmpBoost = 1 + energy * 0.42;
    const chopWeight = 0.05 + energy * 0.15;
    const activeRipples = ripples.length;

    for (let i = 0; i < LAYER_COUNT; i++) {
      const L = LAYERS[i];
      const depth = L.depth;
      const baseY = baseYs[i];

      // Natural slow wave-set breathing even in complete ambient stillness
      const setBreath = 1 + 0.13 * sin(ambientTime * 0.40 + L.breathPhase)
                          + 0.07 * sin(ambientTime * 0.24 - L.breathPhase * 0.7);
      const amp = L.baseAmp * energyAmpBoost * setBreath;

      const k1 = TAU / L.wavelength;
      const k2 = k1 * 0.618034;
      const k3 = k1 * 1.73205;
      const k4 = k1 * 3.4142;

      const p1 = phase * L.speed1 * L.dir + L.seed1;
      const p2 = -phase * L.speed2 * 0.74 + L.seed2;
      const p3 = phase * L.speed3 * 1.16 + L.seed3;
      const p4 = ripplePhase * L.speed4 + L.seed4;

      let minY = height + 100;

      // 1. Evaluate trochoidal swell + propagating interactive ripples
      for (let s = 0; s <= samples; s++) {
        const x = xs[s];
        const th1 = x * k1 + p1;
        const w1 = sin(th1) + 0.27 * sin(2 * th1 - 0.36) + 0.065 * sin(3 * th1 - 0.72);
        const th2 = x * k2 + p2;
        const w2 = 0.45 * (sin(th2) + 0.18 * sin(2 * th2 + 0.25));
        const w3 = 0.20 * sin(x * k3 + p3);
        const w4 = chopWeight * sin(x * k4 + p4);

        let rippleDisp = 0;
        let stir = 0;
        for (let r = 0; r < activeRipples; r++) {
          const rp = ripples[r];
          const dLayer = i - rp.layerF;
          const layerSigma = rp.isClick ? 3.8 : 1.7;
          const lw = exp(-(dLayer * dLayer) / layerSigma);
          if (lw < 0.03) continue;
          const effAge = rp.age - abs(dLayer) * 0.042;
          if (effAge <= 0) continue;
          const dist = abs(x - rp.x);
          const front = rp.speed * effAge;
          const delta = dist - front;
          const packet = exp(-(delta * delta) / (2 * rp.width * rp.width));
          if (packet < 0.02) continue;
          const env = min(1, effAge / 0.08) * exp(-effAge / rp.decay);
          const disp = rp.strength * lw * env * packet * cos(delta * rp.k);
          rippleDisp += disp;
          stir += abs(disp);
        }

        const y = baseY - (w1 + w2 + w3 + w4) * amp + rippleDisp;
        ys[s] = y;
        peaks[s] = w1 * 0.72 + w2 * 0.38 + w3 * 0.28;
        stirs[s] = stir;
        if (y < minY) minY = y;
      }

      // 2. Sculpted vertical gradient fill for the wave body
      const dayCrest = sampleRamp(DAY.crest, depth);
      const nightCrest = sampleRamp(NIGHT.crest, depth);
      const crestCol = mixRGB(dayCrest, nightCrest, tMix);

      const dayTrough = sampleRamp(DAY.trough, depth);
      const nightTrough = sampleRamp(NIGHT.trough, depth);
      const troughCol = mixRGB(dayTrough, nightTrough, tMix);

      const fillBottom = i < LAYER_COUNT - 1
        ? min(height + 6, baseYs[i + 1] + LAYERS[i + 1].baseAmp * 3.4 + 46)
        : height + 6;

      const grad = ctx.createLinearGradient(0, minY, 0, max(minY + 26, fillBottom));
      grad.addColorStop(0, rgba(crestCol));
      grad.addColorStop(0.32, rgba(mixRGB(crestCol, troughCol, 0.42)));
      grad.addColorStop(1, rgba(troughCol));

      ctx.beginPath();
      ctx.moveTo(xs[0], ys[0]);
      for (let s = 1; s <= samples; s++) {
        ctx.lineTo(xs[s], ys[s]);
      }
      ctx.lineTo(xs[samples], fillBottom);
      ctx.lineTo(xs[0], fillBottom);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // 3. Soft liquid sun/moon reflection wash clipped smoothly inside this swell
      const coneHalf = celestialR * (0.82 + depth * 2.95);
      const bandH = max(10, (i < LAYER_COUNT - 1 ? baseYs[i + 1] - baseY : height - baseY));

      ctx.save();
      ctx.clip();

      // Warm/golden reflection pool glowing softly on the upper slope beneath sun/moon
      const washGrad = ctx.createRadialGradient(
        celestialX, baseY + bandH * 0.12, 4,
        celestialX, baseY + bandH * 0.22, coneHalf * 1.9
      );
      const washAlpha = mix(0.22, 0.24, tMix) * (0.55 + depth * 0.45);
      washGrad.addColorStop(0, rgba(glintWarm, washAlpha));
      washGrad.addColorStop(0.55, rgba(glintWarm, washAlpha * 0.35));
      washGrad.addColorStop(1, rgba(glintWarm, 0));
      ctx.fillStyle = washGrad;
      ctx.fillRect(celestialX - coneHalf * 2.1, minY - 4, coneHalf * 4.2, bandH + 64);

      // Subtle internal woodblock water contours following the wave flow
      if (i >= 2) {
        const contourAlpha = mix(0.085, 0.115, tMix) * (0.4 + depth * 0.6);
        ctx.strokeStyle = rgba(contourColor, contourAlpha);
        ctx.lineWidth = 0.75 + depth * 0.65;
        for (let line = 1; line <= 2; line++) {
          const offsetY = max(7, bandH * (line === 1 ? 0.30 : 0.64));
          ctx.beginPath();
          let started = false;
          for (let s = 0; s <= samples; s++) {
            const waveMask = sin(xs[s] * 0.0085 + phase * 0.45 + i * 1.4 + line * 2.1);
            if (waveMask > -0.2) {
              const cy = ys[s] + offsetY + sin(xs[s] * 0.015 + p1 * 0.6) * (1.2 + depth * 2.0);
              if (!started) {
                ctx.moveTo(xs[s], cy);
                started = true;
              } else {
                ctx.lineTo(xs[s], cy);
              }
            } else {
              started = false;
            }
          }
          ctx.stroke();
        }
      }

      // Silky wave-hugging specular reflection ribbons (continuous strokes — zero stair-stepping!)
      const coneMinX = celestialX - coneHalf * 2.0;
      const coneMaxX = celestialX + coneHalf * 2.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const ribbonOffsets = i < 4 ? [0.06] : [0.04, 0.22, 0.44];
      for (let rb = 0; rb < ribbonOffsets.length; rb++) {
        const yOff = 1.8 + min(bandH * ribbonOffsets[rb], 28);
        const rbPhase = rb * 2.15 + i * 1.7;
        for (let s = 1; s < samples - 1; s++) {
          const x = xs[s];
          if (x < coneMinX || x > coneMaxX) continue;
          const slope = (ys[s + 1] - ys[s - 1]) / (xs[s + 1] - xs[s - 1]);
          const dx = (x - celestialX) + slope * (34 + depth * 82);
          const coneFalloff = exp(-(dx * dx) / (2 * coneHalf * coneHalf));
          if (coneFalloff < 0.08) continue;

          // Smooth organic shimmer envelope along the wave crest
          const shimmer = 0.5 + 0.5 * sin(x * (0.026 - depth * 0.011) - ripplePhase * (1.35 + rb * 0.35) + rbPhase);
          const crestBias = max(0, min(1, 0.58 + peaks[s] * 0.38 - abs(slope) * 0.85));
          const stirBoost = min(0.5, stirs[s] * 0.075);
          const intensity = coneFalloff * (0.25 + shimmer * 0.75) * (crestBias + stirBoost) * (1 - rb * 0.22);
          if (intensity < 0.14) continue;

          // Draw smooth contour-aligned segment following the wave's exact tangent
          const warmAlpha = min(0.76, intensity * mix(0.68, 0.82, tMix));
          ctx.strokeStyle = rgba(glintWarm, warmAlpha);
          ctx.lineWidth = (1.35 + depth * 2.45) * (0.65 + intensity * 0.65);
          ctx.beginPath();
          ctx.moveTo(xs[s - 1], ys[s - 1] + yOff);
          ctx.lineTo(xs[s], ys[s] + yOff);
          ctx.lineTo(xs[s + 1], ys[s + 1] + yOff);
          ctx.stroke();

          if (intensity > 0.36 && rb < 2) {
            ctx.strokeStyle = rgba(glintHot, min(0.88, (intensity - 0.24) * 1.15));
            ctx.lineWidth = max(0.85, (0.75 + depth * 1.25) * intensity);
            ctx.beginPath();
            ctx.moveTo(xs[s - 1] * 0.4 + xs[s] * 0.6, ys[s - 1] * 0.4 + ys[s] * 0.6 + yOff - 0.3);
            ctx.lineTo(xs[s] * 0.6 + xs[s + 1] * 0.4, ys[s] * 0.6 + ys[s + 1] * 0.4 + yOff - 0.3);
            ctx.stroke();
          }
        }
      }

      ctx.restore();

      // 4. Delicate whisper rim highlight along the wave crest (subtle — never a flat wire)
      const rimAlpha = mix(0.24, 0.16, tMix) * (0.28 + depth * 0.72) + energy * 0.10;
      ctx.beginPath();
      ctx.moveTo(xs[0], ys[0]);
      for (let s = 1; s <= samples; s++) {
        ctx.lineTo(xs[s], ys[s]);
      }
      ctx.strokeStyle = rgba(rimColor, min(0.55, rimAlpha));
      ctx.lineWidth = 0.75 + depth * 1.0;
      ctx.stroke();

      // 5. Dynamic organic seafoam ribbons blooming along steeper crests as waves speed up
      if (i >= 2) {
        const foamThreshold = 0.68 - energy * 0.28 - depth * 0.08;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let s = 1; s < samples; s++) {
          const pVal = peaks[s] + stirs[s] * 0.07;
          if (pVal <= foamThreshold) continue;
          const strength = min(1, (pVal - foamThreshold) / 0.56);
          const fAlpha = strength * (0.30 + energy * 0.48) * (0.42 + depth * 0.58);
          if (fAlpha < 0.04) continue;

          ctx.strokeStyle = rgba(foamColor, min(0.88, fAlpha));
          ctx.lineWidth = (1.1 + depth * 3.0) * (0.55 + strength * 0.7);
          ctx.beginPath();
          ctx.moveTo(xs[s - 1], ys[s - 1] + 0.5);
          ctx.lineTo(xs[s], ys[s] + 0.3);
          ctx.lineTo(xs[s + 1], ys[s + 1] + 0.5);
          ctx.stroke();
        }
      }

      // 6. Interactive cursor wake / click ripple surface luminescence
      if (activeRipples > 0) {
        ctx.lineCap = 'round';
        for (let s = 1; s < samples; s++) {
          const st = stirs[s];
          if (st < 1.0) continue;
          const wAlpha = min(0.76, (st - 0.9) * 0.082) * mix(0.72, 0.92, tMix);
          ctx.strokeStyle = rgba(wakeColor, wAlpha);
          ctx.lineWidth = 1.2 + depth * 1.75;
          ctx.beginPath();
          ctx.moveTo(xs[s - 1], ys[s - 1]);
          ctx.lineTo(xs[s], ys[s]);
          ctx.stroke();
        }
      }
    }

    // Ultra-subtle coastal paper grain texture across the whole frame
    if (grainPattern) {
      ctx.save();
      ctx.globalAlpha = mix(0.26, 0.16, tMix);
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  function renderFrame() {
    updateGeometry();
    drawSky(themeMix);
    drawOcean(themeMix);
  }

  let rafId = 0;
  let lastTs = 0;

  function tick(ts) {
    rafId = 0;
    const dt = lastTs ? min(0.05, max(0.001, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;

    // Smooth scroll parallax tracking
    smoothScrollY += (window.scrollY - smoothScrollY) * (1 - exp(-dt * 12));

    // Smooth theme color interpolation when theme changes without View Transition
    if (abs(targetThemeMix - themeMix) > 0.001) {
      themeMix += (targetThemeMix - themeMix) * (1 - exp(-dt * 5.2));
    } else {
      themeMix = targetThemeMix;
    }

    // Browsing energy envelope: brisk responsive attack, smooth oceanic coast-down
    const targetEnergy = 1 - exp(-energyImpulse * 1.5);
    energyImpulse *= exp(-dt * 2.65);
    const rate = targetEnergy > energy ? 7.6 : 0.64;
    energy += (targetEnergy - energy) * (1 - exp(-dt * rate));
    if (energy < 0.001 && energyImpulse < 0.001) energy = 0;

    const nextMode = energy > 0.14 ? 'active' : 'ambient';
    if (nextMode !== waveMode) {
      waveMode = nextMode;
      canvas.dataset.mode = waveMode;
    }

    scrollSurge *= exp(-dt * 2.3);

    // Continuous integrated wave phase:
    // Ambient mode = calm breathing 1.0x swell; active browsing accelerates smoothly up to ~4.8x
    const speedMultiplier = 1 + energy * 3.8;
    const baseRate = 0.48;
    phase += dt * baseRate * speedMultiplier + dt * scrollSurge * 0.48;
    ripplePhase += dt * (0.88 + energy * 3.8);
    ambientTime += dt;

    // Advance & prune propagating interactive ripples
    for (let r = ripples.length - 1; r >= 0; r--) {
      ripples[r].age += dt;
      if (ripples[r].age > ripples[r].maxAge) {
        ripples.splice(r, 1);
      }
    }

    renderFrame();

    if (!reduced.matches && !document.hidden) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function start() {
    if (reduced.matches) {
      stop();
      smoothScrollY = window.scrollY;
      themeMix = targetThemeMix;
      renderFrame();
      return;
    }
    if (!rafId && !document.hidden) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function syncTheme(immediate = false) {
    targetThemeMix = isNightTheme() ? 1 : 0;
    if (immediate || reduced.matches) {
      themeMix = targetThemeMix;
      renderFrame();
    }
  }

  // Hook for coast.js View Transition so the new theme paints synchronously before snapshot
  window.__coastWaveSyncTheme = syncTheme;

  // Read-only telemetry for debugging & verification
  Object.defineProperty(window, '__coastWaveState', {
    get() {
      return {
        mode: waveMode,
        energy: Number(energy.toFixed(3)),
        speedMultiplier: Number((1 + energy * 3.8).toFixed(2)),
        phase: Number(phase.toFixed(3)),
        themeMix: Number(themeMix.toFixed(3)),
        ripples: ripples.length,
        running: rafId !== 0,
      };
    },
  });

  canvas.dataset.mode = waveMode;
  resize();
  syncTheme(true);
  start();

  // Re-measure hero layout once web fonts finish loading so orb clearance stays exact
  document.fonts?.ready?.then(() => {
    measureHeroLayout();
    renderFrame();
  });

  window.addEventListener('resize', () => {
    resize();
    renderFrame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  reduced.addEventListener('change', () => {
    start();
  });

  systemDark.addEventListener('change', () => syncTheme(false));

  new MutationObserver(() => syncTheme(false)).observe(document.documentElement, {
    attributeFilter: ['data-theme'],
  });
}
