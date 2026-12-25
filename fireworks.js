// Milestone fireworks for the Rose Rewind dashboard.
//
// Every 100th song played on stream launches a show of cyan, magenta and purple
// fireworks, nudged slightly cooler for on-stream milestones.
// Every 1,000th on-stream song launches a BIG TIME HUGE show: bigger shells, double volleys,
// extra child bursts, a long continuous barrage and a rapid-fire finale.
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const MAX_PARTICLES = 14000;

  // ===== Fireworks Studio config (saved in localStorage; editable in fireworks-studio.html) =====
  const STORAGE_KEY = 'roseRewindFireworksV1';
  const PATTERN_KEYS = ['flower', 'willow', 'ring', 'double', 'peony'];
  const DEFAULT_CONFIG = {
    colors: {
      primary: '#2eecff',
      secondary: '#ff48ec',
      accent: '#ac5cff'
    },
    effects: {
      trail: 0.885,
      size: 1,
      gravity: 1,
      glitter: 1,
      core: 1
    },
    shows: {
      // Pattern values are relative weights (normalized when a shell bursts).
      hundred: { rate: 4.4, particles: 118, radius: 0.158, flower: 0, willow: 58, ring: 15, double: 12, peony: 15, children: 1.35, duration: 8.4, finale: 5, volley: 1 },
      thousand: { rate: 6.2, particles: 184, radius: 0.270, flower: 0, willow: 73, ring: 14, double: 13, peony: 0, children: 2.35, duration: 13.5, finale: 14, volley: 2 }
    },
    cards: {
      // The on-stream celebration card that flashes on screen with the fireworks.
      hundred: { kicker: '\u266a On Stream Milestone \u266a', sub: 'songs on stream \u2014 keep the music going!', subRandom: false, seconds: 5.5 },
      thousand: { kicker: '\u2605 BIG TIME HUGE ON STREAM MILESTONE \u2605', sub: 'SONGS ON STREAM \u2014 WHAT A MASSIVE ACHIEVEMENT!', subRandom: false, seconds: 11 }
    }
  };
  const EFFECT_RANGES = {
    trail: [0.80, 0.97],
    size: [0.5, 2],
    gravity: [0.4, 2],
    glitter: [0.4, 2.5],
    core: [0.4, 2]
  };
  const SHOW_RANGES = {
    rate: [0.5, 10],
    particles: [20, 260],
    radius: [0.05, 0.40],
    flower: [0, 100],
    willow: [0, 100],
    ring: [0, 100],
    double: [0, 100],
    peony: [0, 100],
    children: [0, 4],
    duration: [2, 20],
    finale: [0, 24],
    volley: [1, 4]
  };
  const CORE_COLORS = [[232, 252, 255], [255, 232, 255], [238, 224, 255]];
  const SCHEMES = [
    ['primary', 'secondary'], ['primary', 'secondary'],
    ['secondary', 'accent'], ['secondary', 'accent'],
    ['accent', 'primary'], ['accent', 'primary'],
    ['primary', 'secondary', 'accent'], ['primary', 'secondary', 'accent'], ['primary', 'secondary', 'accent'],
    ['primary'], ['secondary'], ['accent']
  ];

  let canvas = null;
  let ctx = null;
  let W = 1;
  let H = 1;
  let DPR = 1;
  let S = 1; // scale relative to the 1440p design canvas

  let particles = [];
  let rockets = [];
  let pendingBursts = [];
  let exploded = [];
  let show = null;

  let clock = 0; // seconds, monotonic while the animation loop is running
  let rafId = 0;
  let lastTs = 0;
  let tailFrames = 0;

  const rand = Math.random;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function isHex(v) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v); }
  function hexToRgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  }
  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function buildFamily(hex) {
    const base = hexToRgb(hex);
    return [base, mixRgb(base, [0, 0, 0], 0.18), mixRgb(base, [255, 255, 255], 0.34)];
  }
  // On-stream milestones shift the whole palette slightly cooler than the studio colors.
  const STREAM_HUE_SHIFT = -12;
  function shiftHueHex(hex, deg) {
    const rgb = hexToRgb(hex).map(function (v) { return v / 255; });
    const r = rgb[0], g = rgb[1], b = rgb[2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    if (!d) return hex;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : (max === g ? ((b - r) / d + 2) : ((r - g) / d + 4));
    h = ((((h * 60 + deg) % 360) + 360) % 360) / 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = function (t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const toHex = function (v) { return Math.round(v * 255).toString(16).padStart(2, '0'); };
    return '#' + toHex(hue2rgb(h + 1 / 3)) + toHex(hue2rgb(h)) + toHex(hue2rgb(h - 1 / 3));
  }
  function buildFamilies(colors) {
    return {
      primary: buildFamily(shiftHueHex(colors.primary, STREAM_HUE_SHIFT)),
      secondary: buildFamily(shiftHueHex(colors.secondary, STREAM_HUE_SHIFT)),
      accent: buildFamily(shiftHueHex(colors.accent, STREAM_HUE_SHIFT))
    };
  }
  function clampNum(v, lo, hi, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? clamp(n, lo, hi) : fallback;
  }
  function normalizeConfig(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const out = { colors: {}, effects: {}, shows: {}, cards: {} };
    for (const k of ['primary', 'secondary', 'accent']) {
      out.colors[k] = raw.colors && isHex(raw.colors[k]) ? raw.colors[k].toLowerCase() : DEFAULT_CONFIG.colors[k];
    }
    for (const k of Object.keys(EFFECT_RANGES)) {
      out.effects[k] = clampNum(raw.effects && raw.effects[k], EFFECT_RANGES[k][0], EFFECT_RANGES[k][1], DEFAULT_CONFIG.effects[k]);
    }
    for (const type of ['hundred', 'thousand']) {
      const def = DEFAULT_CONFIG.shows[type];
      const src = raw.shows && raw.shows[type];
      const one = {};
      for (const k of Object.keys(SHOW_RANGES)) {
        one[k] = clampNum(src && src[k], SHOW_RANGES[k][0], SHOW_RANGES[k][1], def[k]);
      }
      let patternTotal = 0;
      for (const k of PATTERN_KEYS) patternTotal += one[k];
      if (patternTotal <= 0) { for (const k of PATTERN_KEYS) one[k] = def[k]; }
      out.shows[type] = one;
    }
    for (const type of ['hundred', 'thousand']) {
      const cdef = DEFAULT_CONFIG.cards[type];
      const csrc = raw.cards && raw.cards[type] && typeof raw.cards[type] === 'object' ? raw.cards[type] : {};
      const kicker = typeof csrc.kicker === 'string' ? csrc.kicker.replace(/[\r\n]+/g, ' ').slice(0, 70) : cdef.kicker;
      const sub = typeof csrc.sub === 'string' ? csrc.sub.replace(/[\r\n]+/g, ' ').slice(0, 140) : cdef.sub;
      const subRandom = typeof csrc.subRandom === 'boolean' ? csrc.subRandom : false;
      const seconds = clampNum(csrc.seconds, 1, 30, cdef.seconds);
      out.cards[type] = { kicker: kicker, sub: sub, subRandom: subRandom, seconds: seconds };
    }
    return out;
  }
  function readStoredConfig() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeConfig(JSON.parse(raw));
    } catch (e) {}
    return normalizeConfig(DEFAULT_CONFIG);
  }
  let config = readStoredConfig();
  let COLOR_FAMILIES = buildFamilies(config.colors);
  let shows = config.shows;
  function refreshConfig() {
    config = readStoredConfig();
    COLOR_FAMILIES = buildFamilies(config.colors);
    shows = config.shows;
    return config;
  }

  function normalizeKind(kind) {
    if (kind === true || kind === 'huge' || kind === 'thousand' || Number(kind) >= 1000) return 'thousand';
    return 'hundred';
  }

  function pickColor(keys, primaryBias) {
    let key;
    if (keys.length === 1) {
      key = keys[0];
    } else if (keys.length === 2) {
      key = rand() < (primaryBias == null ? 0.5 : primaryBias) ? keys[0] : keys[1];
    } else {
      const r = rand();
      key = r < 0.4 ? keys[0] : (r < 0.7 ? keys[1] : keys[2]);
    }
    const family = COLOR_FAMILIES[key] || COLOR_FAMILIES.cyan;
    return family[Math.floor(rand() * family.length)];
  }

  function pickScheme() {
    if (!show) return SCHEMES[Math.floor(rand() * SCHEMES.length)];
    const keys = SCHEMES[show.schemeCursor % SCHEMES.length];
    show.schemeCursor = (show.schemeCursor + 1 + Math.floor(rand() * 3)) % SCHEMES.length;
    return keys;
  }

  function resizeCanvas() {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(W * DPR));
    const ch = Math.max(1, Math.round(H * DPR));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    S = Math.min(W, H) / 1440;
  }

  function handleResize() {
    if (!canvas) return;
    if (window.innerWidth === W && window.innerHeight === H) return;
    resizeCanvas();
    particles.length = 0;
    rockets.length = 0;
    pendingBursts.length = 0;
    exploded.length = 0;
    ctx.clearRect(0, 0, W, H);
  }

  function ensureCanvas() {
    if (ctx) return true;
    canvas = document.getElementById('fireworks-canvas');
    if (!canvas) return false;
    ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return false;
    resizeCanvas();
    window.addEventListener('resize', handleResize);
    return true;
  }

  function addParticle(p) {
    if (particles.length >= MAX_PARTICLES) return;
    particles.push(p);
  }

  function spark(x, y, vx, vy, life, size, color, opt) {
    opt = opt || {};
    addParticle({
      x: x, y: y, px: x, py: y,
      vx: vx, vy: vy,
      age: 0, life: life,
      size: size * (config.effects.size || 1),
      r: color[0], g: color[1], b: color[2],
      alpha: opt.alpha == null ? 0.95 : opt.alpha,
      fadePow: opt.fadePow == null ? 1.2 : opt.fadePow,
      gravity: (opt.gravity == null ? 175 * S : opt.gravity) * (config.effects.gravity || 1),
      drag: opt.drag == null ? 2.0 : opt.drag,
      twinkle: opt.twinkle || 0,
      phase: opt.phase || 0,
      core: !!opt.core
    });
  }

  // White-hot centre pop plus tiny slow-twinkling glitter that hangs in the air.
  function spawnCoreAndGlitter(x, y, radius, count, colors) {
    const cores = Math.max(2, Math.round(12 * (config.effects.core || 1)));
    for (let i = 0; i < cores; i++) {
      const angle = rand() * TAU;
      const speed = rand() * radius * 0.5;
      spark(
        x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed,
        0.34 + rand() * 0.34,
        (2.1 + rand() * 2.3) * S,
        CORE_COLORS[Math.floor(rand() * CORE_COLORS.length)],
        { alpha: 0.85, fadePow: 1.35, gravity: 40 * S, drag: 2.6 }
      );
    }

    const glitters = Math.max(3, Math.round(count * 0.3 * (config.effects.glitter || 1)));
    for (let i = 0; i < glitters; i++) {
      const angle = rand() * TAU;
      const speed = radius * (0.45 + rand() * 1.45);
      spark(
        x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed,
        1.5 + rand() * 1.4,
        (0.85 + rand() * 0.85) * S,
        pickColor(colors, 0.5),
        {
          alpha: 0.9,
          fadePow: 1.7,
          gravity: 62 * S,
          drag: 2.4,
          twinkle: 14 + rand() * 20,
          phase: rand() * TAU,
          core: true
        }
      );
    }
  }

  function burstPeony(x, y, radius, colors, count) {
    const K = 2.1;
    const gravity = 175 * S;

    // Wide outer shell.
    const outer = Math.round(count * 0.64);
    for (let i = 0; i < outer; i++) {
      const angle = rand() * TAU;
      const speed = radius * K * (0.42 + 0.6 * Math.sqrt(rand()));
      spark(
        x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed,
        1.25 + rand() * 0.8,
        (1.5 + rand() * 1.3) * S,
        pickColor(colors, 0.58),
        { alpha: 0.95, fadePow: 1.25, gravity: gravity, drag: 2.05 }
      );
    }

    // Denser inner ring for depth.
    const inner = Math.round(count * 0.22);
    for (let i = 0; i < inner; i++) {
      const angle = rand() * TAU;
      const speed = radius * K * 0.47 * (0.9 + rand() * 0.2);
      spark(
        x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed,
        1.0 + rand() * 0.55,
        (1.4 + rand() * 1.1) * S,
        pickColor(colors, 0.4),
        { alpha: 0.9, fadePow: 1.3, gravity: gravity, drag: 2.15 }
      );
    }
  }

  function burstRing(x, y, radius, colors, count) {
    const K = 2.1;
    const gravity = 170 * S;

    const main = Math.round(count * 0.84);
    for (let i = 0; i < main; i++) {
      const angle = rand() * TAU;
      const speed = radius * K * (0.94 + rand() * 0.12);
      spark(
        x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed,
        1.4 + rand() * 0.5,
        (1.6 + rand() * 1.2) * S,
        pickColor(colors, 0.56),
        { alpha: 0.95, fadePow: 1.2, gravity: gravity, drag: 2.05 }
      );
    }

    // A few slower sparks inside the ring.
    const inner = Math.round(count * 0.1);
    for (let i = 0; i < inner; i++) {
      const angle = rand() * TAU;
      const speed = radius * K * 0.42 * (0.8 + rand() * 0.4);
      spark(
        x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed,
        0.95 + rand() * 0.5,
        (1.3 + rand() * 1.0) * S,
        pickColor(colors, 0.5),
        { alpha: 0.85, fadePow: 1.35, gravity: gravity, drag: 2.2 }
      );
    }
  }

  function burstDouble(x, y, radius, colors, count) {
    const K = 2.05;
    const gravity = 165 * S;

    // Outer ring in the primary colour.
    const outer = Math.round(count * 0.48);
    for (let i = 0; i < outer; i++) {
      const angle = rand() * TAU;
      const speed = radius * K * (0.94 + rand() * 0.1);
      spark(
        x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed,
        1.35 + rand() * 0.55,
        (1.6 + rand() * 1.2) * S,
        pickColor(colors, 0.88),
        { alpha: 0.95, fadePow: 1.2, gravity: gravity, drag: 2.0 }
      );
    }

    // Smaller tilted inner ring in the secondary colour.
    const inner = Math.round(count * 0.4);
    const tilt = -0.35 + rand() * 0.7;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    for (let i = 0; i < inner; i++) {
      const angle = rand() * TAU;
      const speed = radius * K * 0.56 * (0.93 + rand() * 0.14);
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      spark(
        x, y,
        vx * cosT - vy * sinT, vx * sinT + vy * cosT,
        1.15 + rand() * 0.5,
        (1.4 + rand() * 1.1) * S,
        pickColor(colors, 0.12),
        { alpha: 0.92, fadePow: 1.25, gravity: gravity, drag: 2.1 }
      );
    }
  }

  // Long-falling sparks: they bloom up and out, then rain down like a shower.
  function burstWillow(x, y, radius, colors, count) {
    const K = 1.6;
    const gravity = 255 * S;

    const streamers = Math.max(4, Math.round(count * 0.1));
    const rain = Math.round(count * 1.04) - streamers;

    for (let i = 0; i < rain; i++) {
      const angle = rand() * TAU;
      const speed = radius * K * (0.5 + 0.5 * Math.sqrt(rand()));
      spark(
        x, y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed * 0.9,
        2.1 + rand() * 1.2,
        (1.55 + rand() * 1.35) * S,
        pickColor(colors, 0.56),
        { alpha: 0.92, fadePow: 0.95, gravity: gravity, drag: 1.55 }
      );
    }

    // A handful of fat, bright streamers with long glowing tails.
    for (let i = 0; i < streamers; i++) {
      const angle = rand() * TAU;
      const speed = radius * K * (0.34 + rand() * 0.48);
      spark(
        x, y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed * 0.85,
        2.7 + rand() * 1.2,
        (2.7 + rand() * 1.7) * S,
        pickColor(colors, 0.6),
        { alpha: 0.96, fadePow: 0.9, gravity: 232 * S, drag: 1.35, core: true }
      );
    }
  }

  // Five-petal flower bloom: curved petal lobes + a layered inner ring.
  function burstFlower(x, y, radius, colors, count) {
    const K = 2.08;
    const gravity = 152 * S;
    const petals = 5;
    const rot = rand() * TAU;

    const outer = Math.round(count * 0.58);
    for (let i = 0; i < outer; i++) {
      const angle = rand() * TAU;
      const lobe = Math.abs(Math.cos((petals / 2) * angle + rot));
      const speed = radius * K * (0.42 + 0.58 * lobe) * (0.92 + rand() * 0.12);
      spark(
        x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed,
        1.45 + rand() * 0.75,
        (1.7 + rand() * 1.25) * S,
        pickColor(colors, 0.64),
        { alpha: 0.95, fadePow: 1.15, gravity: gravity, drag: 1.95 }
      );
    }

    const inner = Math.round(count * 0.25);
    for (let i = 0; i < inner; i++) {
      const angle = rand() * TAU;
      const lobe = Math.abs(Math.cos((petals / 2) * angle + rot + 0.35));
      const speed = radius * K * 0.58 * (0.55 + 0.45 * lobe) * (0.9 + rand() * 0.15);
      spark(
        x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed,
        1.12 + rand() * 0.55,
        (1.5 + rand() * 1.1) * S,
        pickColor(colors, 0.2),
        { alpha: 0.92, fadePow: 1.25, gravity: gravity, drag: 2.1 }
      );
    }
  }

  function spawnBurst(spec) {
    const x = spec.x;
    const y = spec.y;
    const radius = spec.radius;
    const colors = spec.colors;
    const count = spec.count;
    const pattern = spec.pattern;

    if (pattern === 'flower') burstFlower(x, y, radius, colors, count);
    else if (pattern === 'ring') burstRing(x, y, radius, colors, count);
    else if (pattern === 'double') burstDouble(x, y, radius, colors, count);
    else if (pattern === 'willow') burstWillow(x, y, radius, colors, count);
    else burstPeony(x, y, radius, colors, count);

    spawnCoreAndGlitter(x, y, radius, count, colors);
  }

  function scheduleChildren(x, y, radius, colors, children, baseCount) {
    if (!children || children <= 0) return;
    let n = Math.floor(children);
    if (rand() < children - n) n += 1;
    n = Math.min(n, show && show.huge ? 4 : 3);

    for (let i = 0; i < n; i++) {
      const angle = rand() * TAU;
      const dist = radius * (0.55 + rand() * 0.45);
      const cx = clamp(x + Math.cos(angle) * dist, W * 0.06, W * 0.94);
      const cy = clamp(y + Math.sin(angle) * dist * 0.72, H * 0.07, H * 0.58);
      const pattern = show ? pickPattern(show.cfg) : 'willow';
      const childColors = rand() < 0.55 ? colors : pickScheme();
      pendingBursts.push({
        at: clock + 0.3 + i * 0.13 + rand() * 0.26,
        x: cx,
        y: cy,
        radius: radius * (0.46 + rand() * 0.2),
        colors: childColors,
        count: Math.max(22, Math.round(baseCount * (0.36 + rand() * 0.12))),
        pattern: pattern
      });
    }
  }

  function explodeRocket(r) {
    spawnBurst({
      x: r.tx,
      y: r.ty,
      radius: r.radius,
      colors: r.colors,
      count: r.count,
      pattern: r.pattern
    });
    scheduleChildren(r.tx, r.ty, r.radius, r.colors, r.children, r.count);
  }

  function pickPattern(cfg) {
    let total = 0;
    for (let i = 0; i < PATTERN_KEYS.length; i++) total += Math.max(0, Number(cfg[PATTERN_KEYS[i]]) || 0);
    if (total <= 0) return 'peony';
    let r = rand() * total;
    for (let i = 0; i < PATTERN_KEYS.length; i++) {
      r -= Math.max(0, Number(cfg[PATTERN_KEYS[i]]) || 0);
      if (r <= 0) return PATTERN_KEYS[i];
    }
    return 'peony';
  }

  function launchShell(isFinale) {
    if (!show) return;
    const cfg = show.cfg;
    const colors = pickScheme();

    let x;
    let targetY;
    if (isFinale) {
      x = lerp(0.05, 0.95, rand()) * W;
      targetY = lerp(0.10, 0.46, rand()) * H;
    } else if (show.huge) {
      // The huge 1,000th show fills the whole screen, including the centre.
      x = lerp(0.06, 0.94, rand()) * W;
      targetY = lerp(0.09, 0.46, rand()) * H;
    } else {
      // The regular 100th show mostly frames the dashboard instead of covering it.
      const centreShot = rand() < 0.18;
      x = centreShot ? lerp(0.34, 0.66, rand()) * W
        : (rand() < 0.5 ? lerp(0.08, 0.45, rand()) : lerp(0.55, 0.92, rand())) * W;
      targetY = (centreShot ? lerp(0.11, 0.25, rand()) : lerp(0.14, 0.40, rand())) * H;
    }

    const startX = clamp(x + (rand() - 0.5) * 0.09 * W, 0.04 * W, 0.96 * W);
    const startY = H + 6 * S;
    const climb = (H - targetY) / H;
    const dur = (0.58 + 0.42 * climb) * (0.9 + rand() * 0.22) / (1 + (show.huge ? 9 : 6) * 0.012);
    const tilt = (rand() - 0.5) * 0.07 * W;

    rockets.push({
      sx: startX,
      sy: startY,
      tx: x,
      ty: targetY,
      x: startX,
      y: startY,
      px: startX,
      py: startY,
      age: 0,
      dur: dur,
      drift: tilt,
      sparkTimer: 0,
      colors: colors,
      pattern: pickPattern(cfg),
      radius: cfg.radius * Math.min(W, H) * show.boost * (isFinale ? 1.08 : 1) * (0.88 + rand() * 0.24),
      count: Math.round(cfg.particles * (0.9 + rand() * 0.2) * (isFinale ? 1.08 : 1)),
      children: cfg.children * (isFinale ? 0.9 : 1)
    });
  }

  function launchVolley(isFinale) {
    if (!show) return;
    const base = show.cfg.volley || 1;
    // The finale fires a slightly lighter volley so the particle budget lasts.
    const n = Math.max(1, Math.round(isFinale ? base * 0.8 : base));
    for (let i = 0; i < n; i++) launchShell(isFinale);
  }

  function updateShow(dt) {
    if (!show) return;
    const cfg = show.cfg;
    show.elapsed += dt;

    if (show.phase === 'main') {
      show.nextLaunch -= dt;
      let guard = 0;
      while (show.nextLaunch <= 0 && guard++ < 8) {
        launchVolley(false);
        show.nextLaunch += show.interval * (0.78 + rand() * 0.44);
      }
      if (show.elapsed >= show.duration) {
        if (cfg.finale > 0) {
          show.phase = 'finale';
          show.finaleLeft = cfg.finale;
          show.interval = show.huge ? 0.095 : 0.115;
          show.nextLaunch = 0;
        } else {
          show = null;
        }
      }
      return;
    }

    // Rapid-fire finale: more shells all across the screen.
    show.nextLaunch -= dt;
    let guard = 0;
    while (show.nextLaunch <= 0 && show.finaleLeft > 0 && guard++ < 4) {
      launchVolley(true);
      show.finaleLeft -= 1;
      show.nextLaunch += show.interval;
    }
    if (show.finaleLeft <= 0) show = null;
  }

  function update(dt) {
    clock += dt;
    updateShow(dt);

    // Secondary bursts scheduled by earlier shells.
    for (let i = pendingBursts.length - 1; i >= 0; i--) {
      if (pendingBursts[i].at <= clock) {
        const spec = pendingBursts[i];
        pendingBursts[i] = pendingBursts[pendingBursts.length - 1];
        pendingBursts.pop();
        spawnBurst(spec);
      }
    }

    // Rising shells.
    exploded.length = 0;
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.px = r.x;
      r.py = r.y;
      r.age += dt;
      const u = Math.min(1, r.age / r.dur);
      const e = 1 - Math.pow(1 - u, 2.3);
      r.x = r.sx + (r.tx - r.sx) * e + Math.sin(u * Math.PI) * r.drift;
      r.y = r.sy + (r.ty - r.sy) * e;

      // Tiny glittering sparks shed along the way.
      r.sparkTimer -= dt;
      if (r.sparkTimer <= 0) {
        r.sparkTimer += 0.022;
        spark(
          r.x + (rand() - 0.5) * 2.5 * S,
          r.y + rand() * 5 * S,
          (rand() - 0.5) * 50 * S,
          (30 + rand() * 75) * S,
          0.3 + rand() * 0.32,
          (0.8 + rand() * 0.9) * S,
          pickColor(r.colors, 0.7),
          { alpha: 0.8, fadePow: 1.4, gravity: 90 * S, drag: 1.7 }
        );
      }

      if (r.age >= r.dur) {
        rockets[i] = rockets[rockets.length - 1];
        rockets.pop();
        exploded.push(r);
      }
    }
    for (let i = 0; i < exploded.length; i++) explodeRocket(exploded[i]);
    exploded.length = 0;

    // Sparks.
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.px = p.x;
      p.py = p.y;
      p.age += dt;
      if (p.age >= p.life || p.y > H + 140 * S) {
        particles[i] = particles[particles.length - 1];
        particles.pop();
        continue;
      }
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function render(dt) {
    if (!ctx) return;

    // Fade the previous frame instead of wiping it: this is what turns moving
    // sparks and rockets into glowing, fading trails while keeping the overlay
    // background fully transparent.
    const fade = 1 - Math.pow(config.effects.trail || 0.885, dt * 60);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,' + fade.toFixed(4) + ')';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Rockets: coloured streak with a white-hot head.
    for (let i = 0; i < rockets.length; i++) {
      const r = rockets[i];
      const col = COLOR_FAMILIES[r.colors[0]][0];
      ctx.strokeStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.95)';
      ctx.lineWidth = 3.4 * S * (config.effects.size || 1);
      ctx.beginPath();
      ctx.moveTo(r.px, r.py);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 1.3 * S * (config.effects.size || 1);
      ctx.beginPath();
      ctx.moveTo(r.px, r.py);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
    }

    // Sparks.
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const t = p.age / p.life;
      let a = p.alpha * Math.pow(1 - t, p.fadePow);
      if (t < 0.06) a *= t / 0.06;
      if (p.twinkle) a *= 0.42 + 0.58 * Math.abs(Math.sin(p.age * p.twinkle + p.phase));
      if (a <= 0.012) continue;
      if (a > 1) a = 1;

      const r = p.size * (1 - 0.32 * t);
      ctx.strokeStyle = 'rgba(' + p.r + ',' + p.g + ',' + p.b + ',' + (a < 0.995 ? a.toFixed(3) : '1') + ')';
      ctx.lineWidth = r * 2;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      if (p.core && r > 1.05) {
        ctx.strokeStyle = 'rgba(255,246,255,' + (a * 0.42).toFixed(3) + ')';
        ctx.lineWidth = r * 0.85;
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function frame(ts) {
    rafId = 0;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    update(dt);
    render(dt);

    const active = !!show || rockets.length > 0 || pendingBursts.length > 0 || particles.length > 0;
    if (active) {
      tailFrames = 28;
      rafId = requestAnimationFrame(frame);
    } else if (tailFrames > 0) {
      tailFrames -= 1;
      rafId = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, W, H);
    }
  }

  /**
   * Start an on-stream milestone fireworks show.
   *   'hundred' / 100  -> regular every-100th-on-stream-song celebration
   *   'thousand' / 1000 / true -> BIG TIME HUGE every-1,000th-on-stream-song show
   */
  function start(kind, milestone) {
    if (!ensureCanvas()) return null;
    refreshConfig();

    const type = normalizeKind(kind);
    const huge = type === 'thousand';

    // A regular 100th must never downgrade a huge 1,000th show that is mid-burst.
    if (show && show.huge && !huge) {
      return { kind: show.kind, huge: true, level: show.level, boost: show.boost, ignored: true };
    }

    const cfg = config.shows[type];
    const numeric = Number(milestone);
    const safeMilestone = Number.isFinite(numeric) && numeric > 0 ? numeric : (huge ? 1000 : 100);
    const level = huge ? 9 : 6;
    // A tiny boost keeps later milestones (2,000 vs 1,000) feeling even bigger.
    const boost = 1 + Math.min(huge ? 0.16 : 0.08, Math.log10(1 + safeMilestone / (huge ? 1000 : 100)) * 0.08);

    show = {
      kind: type,
      huge: huge,
      level: level,
      cfg: cfg,
      milestone: safeMilestone,
      boost: boost,
      elapsed: 0,
      duration: cfg.duration,
      interval: 1 / cfg.rate,
      nextLaunch: 0.08,
      phase: 'main',
      finaleLeft: 0,
      schemeCursor: Math.floor(rand() * SCHEMES.length)
    };

    if (!rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(frame);
    }

    return { kind: type, huge: huge, level: level, boost: boost };
  }

  function startHundred(milestone) { return start('hundred', milestone); }
  function startThousand(milestone) { return start('thousand', milestone); }

  /** Clear every spark and stop the current show. */
  function stop() {
    show = null;
    rockets.length = 0;
    pendingBursts.length = 0;
    exploded.length = 0;
    particles.length = 0;
    if (ctx) ctx.clearRect(0, 0, W, H);
    tailFrames = 0;
  }

  function isActive() {
    return !!show || rockets.length > 0 || pendingBursts.length > 0 || particles.length > 0;
  }

  function getConfig() {
    refreshConfig();
    return JSON.parse(JSON.stringify(config));
  }
  function setConfig(next) {
    config = normalizeConfig(next);
    COLOR_FAMILIES = buildFamilies(config.colors);
    shows = config.shows;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); } catch (e) {}
    return getConfig();
  }
  function resetConfig() {
    config = normalizeConfig(DEFAULT_CONFIG);
    COLOR_FAMILIES = buildFamilies(config.colors);
    shows = config.shows;
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    return getConfig();
  }

  window.MusicFireworks = {
    start: start,
    startHundred: startHundred,
    startThousand: startThousand,
    stop: stop,
    isActive: isActive,
    getConfig: getConfig,
    setConfig: setConfig,
    resetConfig: resetConfig,
    defaults: JSON.parse(JSON.stringify(DEFAULT_CONFIG)),
    get shows() { return shows; }
  };
})();
