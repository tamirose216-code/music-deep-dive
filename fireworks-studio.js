/* Fireworks Studio — live editor for the milestone fireworks config. */
(function () {
  'use strict';

  var FW = window.MusicFireworks;
  if (!FW) return;

  var PATTERN_KEYS = ['flower', 'willow', 'ring', 'double', 'peony'];
  var COLOR_KEYS = ['primary', 'secondary', 'accent'];
  var COLOR_LABELS = { primary: 'Primary', secondary: 'Secondary', accent: 'Accent' };
  var FW_SWATCHES = [
    '#ff2d55', '#ff7a18', '#ffd60a', '#b6ff3b', '#34ff8a', '#1fffd0',
    '#2ad6ff', '#4f8dff', '#7b61ff', '#b06bff', '#ff5bd6', '#ff3ea5',
    '#ff8fa3', '#8ef0ff', '#d8ccff', '#ffb86b'
  ];

  var PRESETS = [
    {
      id: 'neon-rose', name: 'Neon Rose', useDefaultPatterns: true,
      colors: { primary: '#2eecff', secondary: '#ff48ec', accent: '#ac5cff' },
      effects: { trail: 0.885, size: 1, gravity: 1, glitter: 1, core: 1 }
    },
    {
      id: 'flower-power', name: 'Flower Power',
      colors: { primary: '#ff5bd6', secondary: '#b388ff', accent: '#62ecff' },
      effects: { trail: 0.90, size: 1.05, gravity: 0.95, glitter: 1.35, core: 1.1 },
      patterns: { flower: 62, willow: 14, ring: 10, double: 6, peony: 8 }
    },
    {
      id: 'ocean-storm', name: 'Ocean Storm',
      colors: { primary: '#2eecff', secondary: '#4f8dff', accent: '#4fffd0' },
      effects: { trail: 0.90, size: 1.0, gravity: 1.05, glitter: 1.2, core: 1.0 },
      patterns: { flower: 8, willow: 46, ring: 18, double: 12, peony: 16 }
    },
    {
      id: 'gold-rush', name: 'Gold Rush',
      colors: { primary: '#ffd166', secondary: '#ff9f1c', accent: '#ff4d6d' },
      effects: { trail: 0.90, size: 1.08, gravity: 1.0, glitter: 1.25, core: 1.15 },
      patterns: { flower: 20, willow: 52, ring: 10, double: 8, peony: 10 }
    },
    {
      id: 'fire-ice', name: 'Fire & Ice',
      colors: { primary: '#62ecff', secondary: '#4f8dff', accent: '#ff4d6d' },
      effects: { trail: 0.89, size: 1.05, gravity: 1.0, glitter: 1.15, core: 1.1 },
      patterns: { flower: 38, willow: 26, ring: 12, double: 12, peony: 12 }
    },
    {
      id: 'galaxy', name: 'Galaxy',
      colors: { primary: '#b388ff', secondary: '#ff5bd6', accent: '#38e8ff' },
      effects: { trail: 0.91, size: 1.0, gravity: 0.9, glitter: 1.5, core: 1.0 },
      patterns: { flower: 32, willow: 30, ring: 14, double: 12, peony: 12 }
    },
    {
      id: 'emerald', name: 'Emerald',
      colors: { primary: '#3ff0b0', secondary: '#a7ff5c', accent: '#62ecff' },
      effects: { trail: 0.89, size: 1.0, gravity: 1.0, glitter: 1.15, core: 1.0 },
      patterns: { flower: 20, willow: 42, ring: 12, double: 12, peony: 14 }
    },
    {
      id: 'candy-pop', name: 'Candy Pop',
      colors: { primary: '#ff6fcf', secondary: '#7be7ff', accent: '#ffd166' },
      effects: { trail: 0.90, size: 1.1, gravity: 0.95, glitter: 1.45, core: 1.1 },
      patterns: { flower: 48, willow: 16, ring: 16, double: 10, peony: 10 }
    }
  ];

  var SHOW_CONTROLS = [
    { key: 'duration', label: 'Show length', min: 2, max: 20, step: 0.5, fmt: function (v) { return v.toFixed(1) + 's'; }, hint: 'How long the main barrage keeps launching.' },
    { key: 'rate', label: 'Launch rate', min: 0.5, max: 10, step: 0.1, fmt: function (v) { return v.toFixed(1) + ' / sec'; }, hint: 'Launch events per second.' },
    { key: 'volley', label: 'Shells per launch', min: 1, max: 4, step: 1, fmt: function (v) { return v + ' shell' + (v === 1 ? '' : 's'); }, hint: 'Shells fired at once each launch event.' },
    { key: 'finale', label: 'Finale shells', min: 0, max: 24, step: 1, fmt: function (v) { return String(v); }, hint: 'Extra rapid-fire shells at the end.' },
    { key: 'particles', label: 'Sparks per shell', min: 20, max: 260, step: 2, fmt: function (v) { return String(v); }, hint: 'Higher = denser bursts.' },
    { key: 'radius', label: 'Burst size', min: 0.05, max: 0.40, step: 0.005, fmt: function (v) { return (v * 100).toFixed(1) + '%'; }, hint: 'Burst radius relative to the shorter screen edge.' },
    { key: 'children', label: 'Child bursts', min: 0, max: 4, step: 0.05, fmt: function (v) { return v.toFixed(2); }, hint: 'Average secondary bursts spawned per shell.' },
    { key: 'flower', label: 'Flower bursts', min: 0, max: 100, step: 1, hint: 'Five-petal blooms.' },
    { key: 'willow', label: 'Willow bursts', min: 0, max: 100, step: 1, hint: 'Long-falling sparkling showers.' },
    { key: 'ring', label: 'Ring bursts', min: 0, max: 100, step: 1, hint: 'Clean circular rings.' },
    { key: 'double', label: 'Double bursts', min: 0, max: 100, step: 1, hint: 'Tilted inner ring inside an outer ring.' },
    { key: 'peony', label: 'Peony bursts', min: 0, max: 100, step: 1, hint: 'Classic wide round bursts.' }
  ];

  var EFFECT_CONTROLS = [
    { key: 'trail', label: 'Trail glow', min: 0.80, max: 0.97, step: 0.005, fmt: function (v) { return Math.round((v - 0.80) / 0.17 * 100) + '%'; }, hint: 'Higher = longer glowing trails.' },
    { key: 'size', label: 'Spark size', min: 0.5, max: 2, step: 0.05, fmt: function (v) { return v.toFixed(2) + '×'; }, hint: 'Thickness of sparks and rocket streaks.' },
    { key: 'gravity', label: 'Gravity / fall', min: 0.4, max: 2, step: 0.05, fmt: function (v) { return v.toFixed(2) + '×'; }, hint: 'Higher = faster fall; lower = floaty fireworks.' },
    { key: 'glitter', label: 'Glitter amount', min: 0.4, max: 2.5, step: 0.05, fmt: function (v) { return v.toFixed(2) + '×'; }, hint: 'Slow twinkling glitter around each burst.' },
    { key: 'core', label: 'Core flash', min: 0.4, max: 2, step: 0.05, fmt: function (v) { return v.toFixed(2) + '×'; }, hint: 'Bright white-hot center pop.' }
  ];

  // ---------- color helpers (same HSV picker behavior as Theme Studio) ----------
  function hexToRgb(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]; }
  function rgbToHex(r, g, b) {
    function h(n) { var s = Math.max(0, Math.min(255, Math.round(n))).toString(16); return s.length < 2 ? '0' + s : s; }
    return '#' + h(r) + h(g) + h(b);
  }
  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0;
    if (d > 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    return { h: h, s: max === 0 ? 0 : d / max, v: max };
  }
  function hsvToHex(h, s, v) {
    h = ((h % 360) + 360) % 360;
    var c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  function hexToHsv(hex) { var c = hexToRgb(hex); return rgbToHsv(c[0], c[1], c[2]); }
  function normalizeHexInput(raw) {
    var v = String(raw || '').trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(v)) v = v[0] + v[0] + v[1] + v[1] + v[2] + v[2];
    if (/^[0-9a-fA-F]{6}$/.test(v)) return '#' + v.toLowerCase();
    return null;
  }

  var cfg = FW.getConfig();
  var activeShow = 'hundred';
  var picker = { key: null, hsv: { h: 0, s: 0, v: 0 }, drag: null };

  var els = {};
  var showCtrls = {};
  var effectCtrls = {};
  var cardPreviewTimer = 0;
  var obsCardSyncTimer = 0;
  var studioStats = null;
  var studioStatsLoading = false;

  function $(id) { return document.getElementById(id); }
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function patternTotal(show) {
    var total = 0;
    for (var i = 0; i < PATTERN_KEYS.length; i++) total += Math.max(0, Number(show[PATTERN_KEYS[i]]) || 0);
    return total;
  }

  function fmtControlValue(def, type) {
    var val;
    if (type === 'show') {
      val = cfg.shows[activeShow][def.key];
      if (PATTERN_KEYS.indexOf(def.key) >= 0) {
        var show = cfg.shows[activeShow];
        var total = patternTotal(show) || 1;
        return Math.round((Math.max(0, Number(show[def.key]) || 0) / total) * 100) + '% mix';
      }
    } else {
      val = cfg.effects[def.key];
    }
    return def.fmt(val);
  }

  function setSaveStatus(text) {
    if (!els.saveStatus) return;
    els.saveStatus.textContent = text || 'Saved automatically';
  }

  function syncCardToObs() {
    clearTimeout(obsCardSyncTimer);
    obsCardSyncTimer = setTimeout(function () {
      try {
        fetch('http://localhost:8780/api/fireworks-card', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cards: cfg.cards })
        }).catch(function () {});
      } catch (e) {}
    }, 250);
  }

  function loadObsCardConfig() {
    try {
      fetch('http://localhost:8780/fireworks-card.json?ts=' + Date.now(), { cache: 'no-store' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (!data || !data.cards) return;
          cfg = FW.setConfig({ colors: cfg.colors, effects: cfg.effects, shows: cfg.shows, cards: data.cards });
          updateAllLabels();
        })
        .catch(function () {});
    } catch (e) {}
  }

  function applyConfig() {
    cfg = FW.setConfig(cfg);
    updateColorUI();
    updateAllLabels();
    refreshPresetActive();
    syncCardToObs();
    setSaveStatus('Saved ✓');
  }

  function buildPresets() {
    els.presets.innerHTML = PRESETS.map(function (p) {
      return '<button type="button" class="fs-preset" data-preset="' + p.id + '">' +
        '<span>' + p.name + '</span>' +
        '<span class="theme-swatches"><i class="theme-swatch" style="background:' + p.colors.primary + '"></i><i class="theme-swatch" style="background:' + p.colors.secondary + '"></i><i class="theme-swatch" style="background:' + p.colors.accent + '"></i></span>' +
        '</button>';
    }).join('');
    els.presets.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('.fs-preset') : null;
      if (!btn) return;
      applyPreset(btn.getAttribute('data-preset'));
    });
  }

  function applyPreset(id) {
    var preset = null;
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) { preset = PRESETS[i]; break; }
    if (!preset) return;
    cfg.colors = { primary: preset.colors.primary, secondary: preset.colors.secondary, accent: preset.colors.accent };
    cfg.effects = {
      trail: preset.effects.trail != null ? preset.effects.trail : FW.defaults.effects.trail,
      size: preset.effects.size != null ? preset.effects.size : FW.defaults.effects.size,
      gravity: preset.effects.gravity != null ? preset.effects.gravity : FW.defaults.effects.gravity,
      glitter: preset.effects.glitter != null ? preset.effects.glitter : FW.defaults.effects.glitter,
      core: preset.effects.core != null ? preset.effects.core : FW.defaults.effects.core
    };
    ['hundred', 'thousand'].forEach(function (t) {
      var source = preset.useDefaultPatterns ? FW.defaults.shows[t] : preset.patterns;
      for (var k = 0; k < PATTERN_KEYS.length; k++) cfg.shows[t][PATTERN_KEYS[k]] = source[PATTERN_KEYS[k]];
    });
    applyConfig();
    syncAllControls();
    closePicker();
  }

  function approx(a, b) { return Math.abs(Number(a) - Number(b)) < 0.0001; }
  function presetMatches(p) {
    for (var i = 0; i < COLOR_KEYS.length; i++) {
      var ck = COLOR_KEYS[i];
      if (String(cfg.colors[ck]).toLowerCase() !== p.colors[ck].toLowerCase()) return false;
    }
    var ekeys = Object.keys(FW.defaults.effects);
    for (var j = 0; j < ekeys.length; j++) {
      var ek = ekeys[j];
      var target = p.effects[ek] != null ? p.effects[ek] : FW.defaults.effects[ek];
      if (!approx(cfg.effects[ek], target)) return false;
    }
    for (var s = 0; s < 2; s++) {
      var t = s === 0 ? 'hundred' : 'thousand';
      var src = p.useDefaultPatterns ? FW.defaults.shows[t] : p.patterns;
      for (var k = 0; k < PATTERN_KEYS.length; k++) {
        var pk = PATTERN_KEYS[k];
        if (!approx(cfg.shows[t][pk], src[pk])) return false;
      }
    }
    return true;
  }
  function refreshPresetActive() {
    var btns = els.presets.querySelectorAll('.fs-preset');
    for (var i = 0; i < btns.length; i++) {
      var id = btns[i].getAttribute('data-preset');
      var p = null;
      for (var j = 0; j < PRESETS.length; j++) if (PRESETS[j].id === id) p = PRESETS[j];
      btns[i].classList.toggle('active', !!(p && presetMatches(p)));
    }
  }

  function buildControls() {
    function make(def, container, type, map) {
      var wrap = document.createElement('label');
      wrap.className = 'fs-control';
      wrap.innerHTML = '<div class="fs-control-head"><span class="fs-control-name">' + def.label + '</span><span class="fs-control-val"></span></div>' +
        '<input class="fs-range" type="range" min="' + def.min + '" max="' + def.max + '" step="' + def.step + '" aria-label="' + def.label + '">' +
        '<div class="fs-hint">' + def.hint + '</div>';
      container.appendChild(wrap);
      var input = wrap.querySelector('input');
      var valEl = wrap.querySelector('.fs-control-val');
      input.addEventListener('input', function () {
        var v = parseFloat(input.value);
        if (type === 'show') cfg.shows[activeShow][def.key] = v;
        else cfg.effects[def.key] = v;
        applyConfig();
      });
      map[def.key] = { def: def, input: input, valEl: valEl, type: type };
    }
    SHOW_CONTROLS.forEach(function (def) { make(def, els.showControls, 'show', showCtrls); });
    EFFECT_CONTROLS.forEach(function (def) { make(def, els.effects, 'effect', effectCtrls); });
  }

  function updateAllLabels() {
    Object.keys(showCtrls).forEach(function (k) {
      var c = showCtrls[k];
      c.input.value = cfg.shows[activeShow][k];
      c.valEl.textContent = fmtControlValue(c.def, 'show');
    });
    Object.keys(effectCtrls).forEach(function (k) {
      var c = effectCtrls[k];
      c.input.value = cfg.effects[k];
      c.valEl.textContent = fmtControlValue(c.def, 'effect');
    });
    var isHundred = activeShow === 'hundred';
    $('fw-tab-hundred').classList.toggle('active', isHundred);
    $('fw-tab-thousand').classList.toggle('active', !isHundred);
    $('fw-tab-hundred').setAttribute('aria-selected', isHundred ? 'true' : 'false');
    $('fw-tab-thousand').setAttribute('aria-selected', isHundred ? 'false' : 'true');
    var cardTabH = $('fw-card-tab-hundred'), cardTabT = $('fw-card-tab-thousand');
    if (cardTabH) { cardTabH.classList.toggle('active', isHundred); cardTabH.setAttribute('aria-selected', isHundred ? 'true' : 'false'); }
    if (cardTabT) { cardTabT.classList.toggle('active', !isHundred); cardTabT.setAttribute('aria-selected', isHundred ? 'false' : 'true'); }
    $('fw-copy-other').textContent = isHundred ? 'Copy 1,000th → 100th' : 'Copy 100th → 1,000th';
    $('fw-show-sub').textContent = isHundred
      ? 'Editing the regular 100th on-stream song show.'
      : 'Editing the huge 1,000th on-stream song show.';
    var cc = cfg.cards && cfg.cards[activeShow] ? cfg.cards[activeShow] : FW.defaults.cards[activeShow];
    var kickerInput = $('fw-card-kicker'), subInput = $('fw-card-sub'), secInput = $('fw-card-seconds'), subModeSel = $('fw-card-submode');
    if (kickerInput) { kickerInput.value = cc.kicker; kickerInput.placeholder = FW.defaults.cards[activeShow].kicker; }
    if (subInput) {
      subInput.value = cc.sub;
      subInput.disabled = !!cc.subRandom;
      subInput.placeholder = cc.subRandom ? 'Random listening stat is picked each time the card flashes' : FW.defaults.cards[activeShow].sub;
    }
    if (subModeSel) subModeSel.value = cc.subRandom ? 'random' : 'custom';
    if (secInput) secInput.value = cc.seconds;
    var cardLabel = $('fw-card-show-label');
    if (cardLabel) cardLabel.textContent = isHundred ? 'Editing the 100th on-stream milestone card.' : 'Editing the 1,000th on-stream milestone card.';
    updateCardPreviewLine();
  }

  function fetchStudioStats() {
    if (studioStats || studioStatsLoading) return;
    studioStatsLoading = true;
    fetch('/stats?ts=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { studioStats = d; updateCardPreviewLine(); })
      .catch(function () {
        fetch('stats.json?ts=' + Date.now(), { cache: 'no-store' })
          .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
          .then(function (d) { studioStats = d; updateCardPreviewLine(); })
          .catch(function () {});
      })
      .then(function () { studioStatsLoading = false; });
  }

  function pickStudioStat() {
    if (!window.RoseRewindCelebrateStats) return '';
    var owner = (typeof window.ROSE_REWIND_OWNER_NAME === 'string' && window.ROSE_REWIND_OWNER_NAME.trim()) ? window.ROSE_REWIND_OWNER_NAME.trim() : 'Tami';
    if (studioStats) return window.RoseRewindCelebrateStats.pick(studioStats, owner);
    return '';
  }

  function cardSubText(cc) {
    if (cc.subRandom) return pickStudioStat() || '60% of Tami\'s music is listened to on stream';
    return cc.sub || '';
  }

  function updateCardPreviewLine() {
    var el = $('fw-card-preview');
    if (!el) return;
    var cc = cfg.cards && cfg.cards[activeShow] ? cfg.cards[activeShow] : FW.defaults.cards[activeShow];
    var countLabel = activeShow === 'thousand' ? '1,000' : '100';
    var subText = cardSubText(cc);
    el.innerHTML = '<span class="fs-cp-label">Card preview \u00b7 ' + (activeShow === 'thousand' ? '1,000th' : '100th') + ' on-stream song' + (cc.subRandom ? ' \u00b7 random stat' : '') + '</span>' +
      (cc.kicker ? '<span class="mb-kicker">' + escHtml(cc.kicker) + '</span>' : '') +
      '<strong>' + countLabel + '</strong>' +
      (subText ? '<span class="mb-sub">' + escHtml(subText) + '</span>' : '') +
      '<span class="fs-cp-time">Flashes for ' + escHtml(String(cc.seconds)) + ' seconds</span>';
  }

  function flashCardPreview() {
    var banner = $('milestone-banner');
    if (!banner) return;
    var huge = activeShow === 'thousand';
    var cc = cfg.cards && cfg.cards[activeShow] ? cfg.cards[activeShow] : FW.defaults.cards[activeShow];
    var label = huge ? '1,000' : '100';
    var subText = cardSubText(cc);
    banner.className = 'milestone-banner' + (huge ? ' huge' : '');
    banner.innerHTML =
      (cc.kicker ? '<span class="mb-kicker">' + escHtml(cc.kicker) + '</span>' : '') +
      '<strong>' + label + '</strong>' +
      (subText ? '<span class="mb-sub">' + escHtml(subText) + '</span>' : '');
    void banner.offsetWidth;
    banner.classList.add('show');
    clearTimeout(cardPreviewTimer);
    var secs = Math.max(1, Math.min(30, Number(cc.seconds) || 5.5));
    cardPreviewTimer = setTimeout(function () { banner.classList.remove('show'); }, Math.round(secs * 1000));
    updateCardPreviewLine();
  }

  function syncAllControls() {
    updateAllLabels();
    updateColorUI();
    drawPicker();
  }

  function updateColorUI() {
    COLOR_KEYS.forEach(function (k) {
      var sw = document.querySelector('[data-fw-swatch="' + k + '"]');
      var hx = document.querySelector('[data-fw-hex="' + k + '"]');
      var row = document.querySelector('[data-fw-color="' + k + '"]');
      if (sw) sw.style.background = cfg.colors[k];
      if (hx) hx.textContent = String(cfg.colors[k]).toUpperCase();
      if (row) row.classList.toggle('active', picker.key === k);
    });
  }

  // ---------- color picker ----------
  function buildSwatches() {
    els.swatches.innerHTML = FW_SWATCHES.map(function (c) {
      return '<button type="button" class="t-swatch" data-swatch="' + c + '" style="background:' + c + '" title="' + c.toUpperCase() + '" aria-label="Use color ' + c.toUpperCase() + '"></button>';
    }).join('');
    els.swatches.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('.t-swatch') : null;
      if (!btn || !picker.key) return;
      setPickerColor(btn.getAttribute('data-swatch'));
    });
  }
  function openPicker(key) {
    if (COLOR_KEYS.indexOf(key) < 0) return;
    picker.key = key;
    picker.hsv = hexToHsv(cfg.colors[key]);
    els.picker.hidden = false;
    updateColorUI();
    drawPicker();
    if (els.picker.scrollIntoView) els.picker.scrollIntoView({ block: 'nearest' });
  }
  function closePicker() {
    picker.key = null;
    picker.drag = null;
    els.picker.hidden = true;
    updateColorUI();
  }
  function drawPicker() {
    if (!picker.key) return;
    var hex = hsvToHex(picker.hsv.h, picker.hsv.s, picker.hsv.v);
    els.pickerTitle.textContent = 'Editing: ' + COLOR_LABELS[picker.key];
    els.sv.style.backgroundColor = 'hsl(' + picker.hsv.h.toFixed(1) + ',100%,50%)';
    els.svCursor.style.left = (picker.hsv.s * 100) + '%';
    els.svCursor.style.top = ((1 - picker.hsv.v) * 100) + '%';
    els.hueCursor.style.left = ((picker.hsv.h / 360) * 100) + '%';
    els.preview.style.background = hex;
    if (document.activeElement !== els.hex) els.hex.value = hex.toUpperCase();
    var swatches = els.swatches.querySelectorAll('.t-swatch');
    for (var i = 0; i < swatches.length; i++) swatches[i].classList.toggle('active', swatches[i].getAttribute('data-swatch').toLowerCase() === hex.toLowerCase());
  }
  function setPickerColor(hex, fromPicker) {
    if (!picker.key) return;
    var h = normalizeHexInput(hex);
    if (!h) return;
    if (!fromPicker) picker.hsv = hexToHsv(h);
    cfg.colors[picker.key] = h;
    applyConfig();
    drawPicker();
  }
  function applyPickerDrag() {
    if (!picker.key) return;
    setPickerColor(hsvToHex(picker.hsv.h, picker.hsv.s, picker.hsv.v), true);
  }

  function buildPicker() {
    COLOR_KEYS.forEach(function (k) {
      var row = document.querySelector('[data-fw-color="' + k + '"]');
      row.addEventListener('click', function () {
        if (picker.key === k && !els.picker.hidden) closePicker(); else openPicker(k);
      });
    });
    els.pickerClose.addEventListener('click', closePicker);
    els.pickerDone.addEventListener('click', closePicker);
    els.hex.addEventListener('input', function () {
      if (!picker.key) return;
      var h = normalizeHexInput(els.hex.value);
      if (h) setPickerColor(h, false);
    });
    els.hex.addEventListener('change', function () {
      if (!picker.key) return;
      var h = normalizeHexInput(els.hex.value);
      if (h) setPickerColor(h, false); else drawPicker();
    });
    els.hex.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); els.hex.blur(); } });

    function svFromEvent(ev) {
      var r = els.sv.getBoundingClientRect();
      var x = Math.max(0, Math.min(r.width, ev.clientX - r.left));
      var y = Math.max(0, Math.min(r.height, ev.clientY - r.top));
      picker.hsv.s = r.width ? x / r.width : 0;
      picker.hsv.v = r.height ? 1 - y / r.height : 0;
      applyPickerDrag();
    }
    els.sv.addEventListener('pointerdown', function (ev) {
      ev.preventDefault(); picker.drag = 'sv';
      try { els.sv.setPointerCapture(ev.pointerId); } catch (e) {}
      svFromEvent(ev);
    });
    els.sv.addEventListener('pointermove', function (ev) { if (picker.drag === 'sv') svFromEvent(ev); });

    function hueFromEvent(ev) {
      var r = els.hue.getBoundingClientRect();
      var x = Math.max(0, Math.min(r.width, ev.clientX - r.left));
      picker.hsv.h = r.width ? (x / r.width) * 360 : 0;
      applyPickerDrag();
    }
    els.hue.addEventListener('pointerdown', function (ev) {
      ev.preventDefault(); picker.drag = 'hue';
      try { els.hue.setPointerCapture(ev.pointerId); } catch (e) {}
      hueFromEvent(ev);
    });
    els.hue.addEventListener('pointermove', function (ev) { if (picker.drag === 'hue') hueFromEvent(ev); });
    function endDrag(ev) {
      if (!picker.drag) return;
      picker.drag = null;
      try { els.sv.releasePointerCapture(ev.pointerId); } catch (e) {}
      try { els.hue.releasePointerCapture(ev.pointerId); } catch (e) {}
    }
    els.sv.addEventListener('pointerup', endDrag);
    els.sv.addEventListener('pointercancel', endDrag);
    els.hue.addEventListener('pointerup', endDrag);
    els.hue.addEventListener('pointercancel', endDrag);

    els.sv.addEventListener('keydown', function (ev) {
      if (!picker.key) return;
      var step = ev.shiftKey ? 0.1 : 0.02, handled = true;
      if (ev.key === 'ArrowLeft') picker.hsv.s = Math.max(0, picker.hsv.s - step);
      else if (ev.key === 'ArrowRight') picker.hsv.s = Math.min(1, picker.hsv.s + step);
      else if (ev.key === 'ArrowUp') picker.hsv.v = Math.min(1, picker.hsv.v + step);
      else if (ev.key === 'ArrowDown') picker.hsv.v = Math.max(0, picker.hsv.v - step);
      else handled = false;
      if (handled) { ev.preventDefault(); applyPickerDrag(); }
    });
    els.hue.addEventListener('keydown', function (ev) {
      if (!picker.key) return;
      var step = ev.shiftKey ? 10 : 2, handled = true;
      if (ev.key === 'ArrowLeft') picker.hsv.h = (picker.hsv.h - step + 360) % 360;
      else if (ev.key === 'ArrowRight') picker.hsv.h = (picker.hsv.h + step) % 360;
      else handled = false;
      if (handled) { ev.preventDefault(); applyPickerDrag(); }
    });
  }

  function randomizeColors() {
    var hue = Math.random() * 360;
    var h2 = (hue + 105 + Math.random() * 45) % 360;
    var h3 = (hue + 220 + Math.random() * 45) % 360;
    cfg.colors = {
      primary: hsvToHex(hue, 0.82 + Math.random() * 0.16, 0.96 + Math.random() * 0.04),
      secondary: hsvToHex(h2, 0.80 + Math.random() * 0.18, 0.95 + Math.random() * 0.05),
      accent: hsvToHex(h3, 0.76 + Math.random() * 0.2, 0.97 + Math.random() * 0.03)
    };
    applyConfig();
    if (picker.key) { picker.hsv = hexToHsv(cfg.colors[picker.key]); drawPicker(); }
  }

  function playShow(which) {
    FW.setConfig(cfg);
    FW.stop();
    if (which === 'hundred') FW.startHundred(100); else FW.startThousand(1000);
    setSaveStatus('Playing preview…');
    setTimeout(function () { setSaveStatus('Saved automatically'); }, 1800);
  }

  function resetAll() {
    cfg = FW.resetConfig();
    activeShow = 'hundred';
    closePicker();
    syncAllControls();
    refreshPresetActive();
    syncCardToObs();
    setSaveStatus('Reset to Neon Rose');
    setTimeout(function () { setSaveStatus('Saved automatically'); }, 1800);
  }

  function syncCelebrationsUI() {
    var celebs = window.RoseRewindCelebrations;
    var off = !!(celebs && celebs.isOff());
    var card = $('fw-celebrations-card');
    var btn = $('fw-toggle-celebrations');
    var state = $('fw-celebrations-state');
    var hint = $('fw-celebrations-hint');
    if (card) card.classList.toggle('is-off', off);
    if (btn) {
      btn.textContent = off ? 'Turn celebrations / fireworks back on' : 'Turn off celebrations / fireworks';
      btn.classList.toggle('is-off', off);
      btn.setAttribute('aria-pressed', off ? 'true' : 'false');
    }
    if (state) {
      state.textContent = off ? 'OFF' : 'ON';
      state.classList.toggle('off', off);
    }
    if (hint) {
      hint.textContent = off
        ? 'Fireworks and on-stream milestone pop-ups are OFF on the dashboard. Test previews below still work.'
        : 'Fireworks and on-stream milestone pop-ups are ON for the dashboard.';
    }
  }

  function toggleCelebrations() {
    var celebs = window.RoseRewindCelebrations;
    if (!celebs) return;
    var turnOff = !celebs.isOff();
    celebs.markPrompted();
    celebs.setOff(turnOff);
    if (turnOff) FW.stop();
    syncCelebrationsUI();
    setSaveStatus(turnOff ? 'Celebrations turned off' : 'Celebrations turned back on');
    setTimeout(function () { setSaveStatus('Saved automatically'); }, 1800);
  }

  function init() {
    els = {
      presets: $('fw-presets'),
      picker: $('fw-picker'),
      pickerTitle: $('fw-picker-title'),
      pickerClose: $('fw-picker-close'),
      pickerDone: $('fw-picker-done'),
      sv: $('fw-sv'),
      svCursor: $('fw-sv-cursor'),
      hue: $('fw-hue'),
      hueCursor: $('fw-hue-cursor'),
      preview: $('fw-preview'),
      hex: $('fw-hex'),
      swatches: $('fw-swatches'),
      effects: $('fw-effects'),
      showControls: $('fw-show-controls'),
      saveStatus: $('fw-save-status')
    };
    buildPresets();
    buildSwatches();
    buildPicker();
    buildControls();
    updateColorUI();
    updateAllLabels();
    refreshPresetActive();

    $('fw-randomize-colors').addEventListener('click', randomizeColors);
    $('fw-test-100').addEventListener('click', function () { playShow('hundred'); });
    $('fw-test-1000').addEventListener('click', function () { playShow('thousand'); });
    $('fw-stop').addEventListener('click', function () { FW.stop(); setSaveStatus('Stopped'); setTimeout(function () { setSaveStatus('Saved automatically'); }, 1200); });
    $('fw-toggle-celebrations').addEventListener('click', toggleCelebrations);
    window.addEventListener('rose:celebrations', syncCelebrationsUI);
    window.addEventListener('storage', function (ev) {
      if (ev.key === (window.RoseRewindCelebrations && window.RoseRewindCelebrations.OFF_KEY)) syncCelebrationsUI();
    });
    syncCelebrationsUI();
    $('fw-reset').addEventListener('click', resetAll);
    $('fw-copy-other').addEventListener('click', function () {
      var other = activeShow === 'hundred' ? 'thousand' : 'hundred';
      cfg.shows[activeShow] = JSON.parse(JSON.stringify(cfg.shows[other]));
      applyConfig();
      syncAllControls();
    });
    // Celebration card editor (the card that flashes with the fireworks)
    function syncCardFromInputs() {
      if (!cfg.cards) cfg.cards = JSON.parse(JSON.stringify(FW.defaults.cards));
      if (!cfg.cards[activeShow]) cfg.cards[activeShow] = JSON.parse(JSON.stringify(FW.defaults.cards[activeShow]));
    }
    $('fw-card-kicker').addEventListener('input', function () {
      syncCardFromInputs();
      cfg.cards[activeShow].kicker = this.value;
      applyConfig();
      updateCardPreviewLine();
    });
    $('fw-card-sub').addEventListener('input', function () {
      syncCardFromInputs();
      cfg.cards[activeShow].sub = this.value;
      applyConfig();
      updateCardPreviewLine();
    });
    $('fw-card-seconds').addEventListener('input', function () {
      var v = parseFloat(this.value);
      if (!isFinite(v)) return;
      v = Math.max(1, Math.min(30, v));
      syncCardFromInputs();
      cfg.cards[activeShow].seconds = v;
      applyConfig();
    });
    $('fw-card-seconds').addEventListener('change', function () {
      var v = parseFloat(this.value);
      if (!isFinite(v)) v = FW.defaults.cards[activeShow].seconds;
      v = Math.max(1, Math.min(30, v));
      this.value = v;
      syncCardFromInputs();
      cfg.cards[activeShow].seconds = v;
      applyConfig();
    });
    $('fw-card-submode').addEventListener('change', function () {
      syncCardFromInputs();
      cfg.cards[activeShow].subRandom = this.value === 'random';
      applyConfig();
      updateCardPreviewLine();
    });
    $('fw-card-preview-btn').addEventListener('click', flashCardPreview);
    fetchStudioStats();
    loadObsCardConfig();
    ['hundred', 'thousand'].forEach(function (type) {
      $('fw-tab-' + type).addEventListener('click', function () {
        activeShow = type;
        updateAllLabels();
        refreshPresetActive();
      });
      var cardTab = $('fw-card-tab-' + type);
      if (cardTab) {
        cardTab.addEventListener('click', function () {
          activeShow = type;
          updateAllLabels();
          refreshPresetActive();
        });
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
