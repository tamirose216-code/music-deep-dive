/* Rose Rewind — highly customizable theme studio.
   Loaded in <head> so the saved theme applies before the page paints.
   - 6 theme presets
   - 6 custom color slots, each with a full-spectrum HSV picker (2D saturation/brightness
     square + rainbow hue slider + hex input + quick swatches)
   - Saves in localStorage and works across the dashboard, PC vs Mobile, and guide page. */
(function () {
  'use strict';

  var STORAGE_KEY = 'roseRewindThemeV1';
  var PRESETS = [
    { id: 'neon-rose', name: 'Neon Rose', bg: '#070914', pink: '#ff3ea5', purple: '#9d7bff', cyan: '#62ecff', teal: '#4fffd0', light: '#c9b6ff' },
    { id: 'cotton-candy', name: 'Cotton Candy', bg: '#130a1f', pink: '#ff6fcf', purple: '#c38bff', cyan: '#7be7ff', teal: '#7fffe0', light: '#c9b6ff' },
    { id: 'midnight-ocean', name: 'Midnight Ocean', bg: '#04111c', pink: '#ff5c8a', purple: '#4d8dff', cyan: '#38e8ff', teal: '#44ffd2', light: '#b8dcff' },
    { id: 'grape-soda', name: 'Grape Soda', bg: '#0c0718', pink: '#ff5ccf', purple: '#b06bff', cyan: '#8cecff', teal: '#62ffd0', light: '#c9b6ff' },
    { id: 'emerald-grove', name: 'Emerald Grove', bg: '#04140f', pink: '#ff5cc8', purple: '#6f8cff', cyan: '#3ff0b0', teal: '#a7ff5c', light: '#b8dcff' },
    { id: 'spotify-cyan', name: 'Spotify Cyan', bg: '#031019', pink: '#18e2ff', purple: '#2f8cff', cyan: '#7df9ff', teal: '#3cffd0', light: '#a9f3ff' }
  ];
  var DEFAULT_THEME = PRESETS[0];
  var COLOR_KEYS = ['bg', 'pink', 'purple', 'cyan', 'teal', 'light'];
  var COLOR_LABELS = {
    bg: 'Background',
    pink: 'Rose (Primary)',
    purple: 'Violet (Secondary)',
    cyan: 'Cyan (Accent)',
    teal: 'Teal (Glow)',
    light: 'Text Tint'
  };
  var SWATCHES = [
    '#ff2d55', '#b6ff3b', '#34ff8a', '#1fffd0',
    '#2ad6ff', '#4f8dff', '#7b61ff', '#b06bff', '#ff5bd6', '#ff3ea5',
    '#ff8fa3', '#8ef0ff', '#c9b6ff'
  ];

  function isHex(v) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v); }
  function cloneTheme(t) {
    return { id: t.id, name: t.name, bg: t.bg, pink: t.pink, purple: t.purple, cyan: t.cyan, teal: t.teal, light: t.light };
  }
  function copyColors(t) {
    return { id: 'custom', name: 'Custom', bg: t.bg, pink: t.pink, purple: t.purple, cyan: t.cyan, teal: t.teal, light: t.light };
  }
  function sameColors(a, b) {
    for (var i = 0; i < COLOR_KEYS.length; i++) {
      var k = COLOR_KEYS[i];
      if (String(a[k] || '').toLowerCase() !== String(b[k] || '').toLowerCase()) return false;
    }
    return true;
  }

  // ---------- color conversion helpers ----------
  function hexToRgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  }
  function rgbToHex(r, g, b) {
    function h(n) { var s = Math.max(0, Math.min(255, Math.round(n))).toString(16); return s.length < 2 ? '0' + s : s; }
    return '#' + h(r) + h(g) + h(b);
  }
  function mixHex(a, b, weightB) {
    var A = hexToRgb(a), B = hexToRgb(b), w = Math.max(0, Math.min(1, weightB));
    return rgbToHex(A[0] + (B[0] - A[0]) * w, A[1] + (B[1] - A[1]) * w, A[2] + (B[2] - A[2]) * w);
  }
  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0;
    if (d > 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return { h: h, s: max === 0 ? 0 : d / max, v: max };
  }
  function hsvToHex(h, s, v) {
    h = ((h % 360) + 360) % 360;
    var c = v * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = v - c;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  function hexToHsv(hex) { var c = hexToRgb(hex); return rgbToHsv(c[0], c[1], c[2]); }
  function normalizeHexInput(raw) {
    var v = String(raw || '').trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(v)) v = v[0] + v[0] + v[1] + v[1] + v[2] + v[2];
    if (/^[0-9a-fA-F]{6}$/.test(v)) return '#' + v.toLowerCase();
    return null;
  }

  function isSafeThemeColor(hex) {
    var hsv = hexToHsv(hex);
    return !(hsv.v >= 0.9 && hsv.s < 0.16) && !(hsv.h >= 18 && hsv.h <= 68 && hsv.s >= 0.18);
  }

  // ---------- state ----------
  var state = cloneTheme(DEFAULT_THEME);

  function normalizeTheme(t, fallbackId) {
    if (!t || typeof t !== 'object') return null;
    var out = { id: t.id || fallbackId || 'custom', name: t.name || 'Custom' };
    var changed = false;
    for (var i = 0; i < COLOR_KEYS.length; i++) {
      var k = COLOR_KEYS[i];
      if (k === 'light' && t[k] === undefined) { out[k] = DEFAULT_THEME.light; continue; }
      if (!isHex(t[k])) return null;
      out[k] = t[k].toLowerCase();
      if (!isSafeThemeColor(out[k])) { out[k] = DEFAULT_THEME[k]; changed = true; }
    }
    if (changed) { out.id = 'custom'; out.name = 'Custom'; }
    return out;
  }

  function applyTheme(t) {
    var root = document.documentElement;
    var styles = {
      '--t-bg': t.bg,
      '--t-bg2': mixHex(t.bg, t.purple, 0.14),
      '--t-pink': t.pink,
      '--t-purple': t.purple,
      '--t-cyan': t.cyan,
      '--t-teal': t.teal,
      '--t-light': t.light
    };
    for (var k in styles) { if (Object.prototype.hasOwnProperty.call(styles, k)) root.style.setProperty(k, styles[k]); }
    root.dataset.theme = t.id || 'custom';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.bg);
  }

  function loadTheme() {
    var savedFound = false;
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var stored = JSON.parse(raw);
        var saved = normalizeTheme(stored, 'custom');
        if (saved) {
          for (var i = 0; i < PRESETS.length; i++) {
            if (sameColors(PRESETS[i], saved)) { saved = cloneTheme(PRESETS[i]); break; }
          }
          state = saved;
          savedFound = true;
          if (!sameColors(saved, stored)) saveTheme();
        }
      }
    } catch (e) {}
    // Pages can ask for their own preset (e.g. the Spotify page uses cyan instead of rose)
    // unless the visitor already saved a different custom theme in this browser.
    var pagePresetId = document.documentElement.getAttribute('data-page-theme');
    if (pagePresetId) {
      for (var p = 0; p < PRESETS.length; p++) {
        if (PRESETS[p].id === pagePresetId) {
          var usingDefaultRose = savedFound && (state.id === DEFAULT_THEME.id || sameColors(state, DEFAULT_THEME));
          if (!savedFound || usingDefaultRose) state = cloneTheme(PRESETS[p]);
          break;
        }
      }
    }
    applyTheme(state);
  }

  function saveTheme() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function setTheme(t) {
    var safe = normalizeTheme(t, 'custom');
    if (!safe) return;
    state = cloneTheme(safe);
    applyTheme(state);
    saveTheme();
    if (activePickerKey) { pickerHsv = hexToHsv(state[activePickerKey]); }
    syncUI();
    drawPicker();
  }

  function setCustomColor(key, value, fromPicker) {
    if (COLOR_KEYS.indexOf(key) < 0 || !isHex(value)) return;
    if (!isSafeThemeColor(value)) {
      if (activePickerKey === key) pickerHsv = hexToHsv(state[key]);
      return false;
    }
    var next = copyColors(state);
    next[key] = value.toLowerCase();
    for (var i = 0; i < PRESETS.length; i++) {
      if (sameColors(PRESETS[i], next)) { next = cloneTheme(PRESETS[i]); break; }
    }
    state = next;
    applyTheme(state);
    saveTheme();
    if (activePickerKey && !fromPicker) { pickerHsv = hexToHsv(state[activePickerKey]); }
    syncUI();
    if (activePickerKey) drawPicker();
    return true;
  }

  function resetTheme() {
    state = cloneTheme(DEFAULT_THEME);
    applyTheme(state);
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    if (activePickerKey) { pickerHsv = hexToHsv(state[activePickerKey]); }
    syncUI();
    drawPicker();
  }

  // ---------- UI + full-spectrum picker ----------
  var els = null;
  var activePickerKey = null;
  var pickerHsv = { h: 0, s: 0, v: 0 };
  var dragMode = null;

  function buildUI() {
    if (document.getElementById('md-theme-fab')) return;

    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'md-theme-fab';
    fab.className = 'theme-fab';
    fab.setAttribute('data-royal-feature', '');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'md-theme-panel');
    fab.title = 'Change the site colors and theme';
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a2 2 0 0 1 0-4h3.4A4.6 4.6 0 0 0 21 7.4C21 5 16.8 3 12 3Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="8.5" r="1"/></svg><span>Change Theme</span>';

    var panel = document.createElement('div');
    panel.id = 'md-theme-panel';
    panel.className = 'theme-panel';
    panel.setAttribute('data-royal-feature', '');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Theme and colors');
    panel.hidden = true;

    var presetsHtml = PRESETS.map(function (p) {
      return '<button type="button" class="theme-preset" data-preset="' + p.id + '"><span>' + p.name + '</span><span class="theme-swatches">' +
        '<i class="theme-swatch" style="background:' + p.bg + '"></i><i class="theme-swatch" style="background:' + p.pink + '"></i><i class="theme-swatch" style="background:' + p.purple + '"></i><i class="theme-swatch" style="background:' + p.cyan + '"></i><i class="theme-swatch" style="background:' + p.teal + '"></i><i class="theme-swatch" style="background:' + p.light + '"></i>' +
        '</span></button>';
    }).join('');

    var rowsHtml = COLOR_KEYS.map(function (k) {
      return '<button type="button" class="theme-color-row" data-color-row="' + k + '" aria-label="Edit ' + COLOR_LABELS[k] + ' color">' +
        '<span class="theme-row-swatch" data-color-swatch="' + k + '"></span>' +
        '<span class="theme-row-name">' + COLOR_LABELS[k] + '</span>' +
        '<span class="theme-row-hex" data-color-hex="' + k + '"></span>' +
        '<span class="theme-row-chevron" aria-hidden="true">›</span></button>';
    }).join('');

    var swatchesHtml = SWATCHES.map(function (c) {
      return '<button type="button" class="t-swatch" data-swatch="' + c + '" style="background:' + c + '" title="' + c.toUpperCase() + '" aria-label="Use color ' + c.toUpperCase() + '"></button>';
    }).join('');

    panel.innerHTML =
      '<div class="theme-panel-head"><div><strong>Theme studio</strong><span class="theme-panel-sub">Pick a preset or custom color. Orange, yellow, and near-white colors are blocked.</span></div>' +
      '<button type="button" class="theme-close" id="md-theme-close" aria-label="Close theme panel">×</button></div>' +
      '<a class="theme-studio-link" data-royal-feature href="fireworks-studio.html"><span class="theme-studio-link-title">Fireworks Studio</span><span class="theme-studio-link-sub">Customize the milestone shows →</span></a>' +
      '<div class="theme-section-label">Presets</div><div class="theme-presets" id="md-theme-presets">' + presetsHtml + '</div>' +
      '<div class="theme-section-label">Custom colors <span class="theme-section-hint">tap a color to open its picker</span></div>' +
      '<div class="theme-color-list" id="md-theme-colors">' + rowsHtml + '</div>' +
      '<div class="theme-picker" id="md-theme-picker" hidden>' +
        '<div class="theme-picker-head"><span id="md-theme-picker-title">Editing color</span><button type="button" class="theme-picker-close" id="md-theme-picker-close" aria-label="Close color picker">×</button></div>' +
        '<div class="t-sv" id="md-t-sv" role="slider" aria-label="Saturation and brightness" tabindex="0"><span class="t-sv-cursor" id="md-t-sv-cursor"></span></div>' +
        '<div class="t-hue" id="md-t-hue" role="slider" aria-label="Hue" tabindex="0"><span class="t-hue-cursor" id="md-t-hue-cursor"></span></div>' +
        '<div class="t-picker-bottom"><span class="t-preview" id="md-t-preview"></span>' +
          '<input type="text" class="t-hex" id="md-t-hex" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Hex color value" />' +
          '<button type="button" class="t-done" id="md-t-done">Done</button></div>' +
        '<div class="t-swatch-label">Quick picks</div><div class="t-swatches" id="md-t-swatches">' + swatchesHtml + '</div>' +
      '</div>' +
      '<div class="theme-panel-actions"><button type="button" class="theme-btn ghost" id="md-theme-reset">Reset to Neon Rose</button>' +
      '<button type="button" class="theme-btn" id="md-theme-done">Done</button></div>';

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    els = {
      fab: fab,
      panel: panel,
      presetWrap: panel.querySelector('#md-theme-presets'),
      colorRows: Array.prototype.slice.call(panel.querySelectorAll('.theme-color-row')),
      picker: panel.querySelector('#md-theme-picker'),
      pickerTitle: panel.querySelector('#md-theme-picker-title'),
      sv: panel.querySelector('#md-t-sv'),
      svCursor: panel.querySelector('#md-t-sv-cursor'),
      hue: panel.querySelector('#md-t-hue'),
      hueCursor: panel.querySelector('#md-t-hue-cursor'),
      preview: panel.querySelector('#md-t-preview'),
      hex: panel.querySelector('#md-t-hex'),
      swatchWrap: panel.querySelector('#md-t-swatches')
    };

    function openPanel() {
      panel.hidden = false;
      fab.setAttribute('aria-expanded', 'true');
      syncUI();
    }
    function closePanel() {
      panel.hidden = true;
      fab.setAttribute('aria-expanded', 'false');
      closePicker();
    }

    fab.addEventListener('click', function () {
      if (panel.hidden) openPanel(); else closePanel();
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-open]'), function (btn) {
      btn.addEventListener('click', function (ev) { ev.preventDefault(); openPanel(); });
    });
    panel.querySelector('#md-theme-close').addEventListener('click', closePanel);
    panel.querySelector('#md-theme-done').addEventListener('click', closePanel);
    panel.querySelector('#md-theme-picker-close').addEventListener('click', closePicker);
    panel.querySelector('#md-t-done').addEventListener('click', closePicker);
    panel.querySelector('#md-theme-reset').addEventListener('click', function () { resetTheme(); });

    els.presetWrap.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('.theme-preset') : null;
      if (!btn) return;
      var id = btn.getAttribute('data-preset');
      for (var i = 0; i < PRESETS.length; i++) {
        if (PRESETS[i].id === id) { setTheme(PRESETS[i]); break; }
      }
    });

    els.colorRows.forEach(function (row) {
      row.addEventListener('click', function () {
        var key = row.getAttribute('data-color-row');
        if (!key) return;
        if (activePickerKey === key && !els.picker.hidden) { closePicker(); return; }
        openPicker(key);
      });
    });

    els.swatchWrap.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('.t-swatch') : null;
      if (!btn || !activePickerKey) return;
      setCustomColor(activePickerKey, btn.getAttribute('data-swatch'), false);
      drawPicker();
    });

    els.hex.addEventListener('input', function () {
      if (!activePickerKey) return;
      var hex = normalizeHexInput(els.hex.value);
      if (!hex) return;
      setCustomColor(activePickerKey, hex, false);
      drawPicker();
    });
    els.hex.addEventListener('change', function () {
      if (!activePickerKey) return;
      var hex = normalizeHexInput(els.hex.value);
      if (hex) { setCustomColor(activePickerKey, hex, false); }
      drawPicker();
    });
    els.hex.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); els.hex.blur(); }
    });

    // Drag handlers for the 2D saturation/brightness square.
    function svFromEvent(ev) {
      var r = els.sv.getBoundingClientRect();
      var x = Math.max(0, Math.min(r.width, ev.clientX - r.left));
      var y = Math.max(0, Math.min(r.height, ev.clientY - r.top));
      pickerHsv.s = r.width ? x / r.width : 0;
      pickerHsv.v = r.height ? 1 - y / r.height : 0;
      applyPickerColor();
    }
    els.sv.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      dragMode = 'sv';
      try { els.sv.setPointerCapture(ev.pointerId); } catch (e) {}
      svFromEvent(ev);
    });
    els.sv.addEventListener('pointermove', function (ev) { if (dragMode === 'sv') svFromEvent(ev); });

    // Drag handlers for the rainbow hue bar.
    function hueFromEvent(ev) {
      var r = els.hue.getBoundingClientRect();
      var x = Math.max(0, Math.min(r.width, ev.clientX - r.left));
      pickerHsv.h = r.width ? (x / r.width) * 360 : 0;
      applyPickerColor();
    }
    els.hue.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      dragMode = 'hue';
      try { els.hue.setPointerCapture(ev.pointerId); } catch (e) {}
      hueFromEvent(ev);
    });
    els.hue.addEventListener('pointermove', function (ev) { if (dragMode === 'hue') hueFromEvent(ev); });

    function endDrag(ev) {
      if (!dragMode) return;
      dragMode = null;
      try { els.sv.releasePointerCapture(ev.pointerId); } catch (e) {}
      try { els.hue.releasePointerCapture(ev.pointerId); } catch (e) {}
    }
    els.sv.addEventListener('pointerup', endDrag);
    els.sv.addEventListener('pointercancel', endDrag);
    els.hue.addEventListener('pointerup', endDrag);
    els.hue.addEventListener('pointercancel', endDrag);

    function applyPickerColor() {
      if (!activePickerKey) return;
      var hex = hsvToHex(pickerHsv.h, pickerHsv.s, pickerHsv.v);
      if (!setCustomColor(activePickerKey, hex, true)) pickerHsv = hexToHsv(state[activePickerKey]);
      drawPicker();
    }

    // Keyboard support for the pickers (arrow keys).
    els.sv.addEventListener('keydown', function (ev) {
      if (!activePickerKey) return;
      var step = ev.shiftKey ? 0.1 : 0.02, handled = true;
      if (ev.key === 'ArrowLeft') pickerHsv.s = Math.max(0, pickerHsv.s - step);
      else if (ev.key === 'ArrowRight') pickerHsv.s = Math.min(1, pickerHsv.s + step);
      else if (ev.key === 'ArrowUp') pickerHsv.v = Math.min(1, pickerHsv.v + step);
      else if (ev.key === 'ArrowDown') pickerHsv.v = Math.max(0, pickerHsv.v - step);
      else handled = false;
      if (handled) { ev.preventDefault(); applyPickerColor(); }
    });
    els.hue.addEventListener('keydown', function (ev) {
      if (!activePickerKey) return;
      var step = ev.shiftKey ? 10 : 2, handled = true;
      if (ev.key === 'ArrowLeft') pickerHsv.h = (pickerHsv.h - step + 360) % 360;
      else if (ev.key === 'ArrowRight') pickerHsv.h = (pickerHsv.h + step) % 360;
      else handled = false;
      if (handled) { ev.preventDefault(); applyPickerColor(); }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !panel.hidden) closePanel();
    });
    document.addEventListener('click', function (ev) {
      if (panel.hidden) return;
      if (panel.contains(ev.target) || fab.contains(ev.target)) return;
      if (ev.target && ev.target.closest && ev.target.closest('[data-theme-open]')) return;
      closePanel();
    });
    document.addEventListener('pointerdown', function (ev) {
      if (panel.hidden) return;
      if (panel.contains(ev.target) || fab.contains(ev.target)) return;
      if (ev.target && ev.target.closest && ev.target.closest('[data-theme-open]')) return;
      closePanel();
    });

    syncUI();
    if (new URLSearchParams(window.location.search).get('workshop') === 'theme') openPanel();
  }

  function openPicker(key) {
    if (!els || COLOR_KEYS.indexOf(key) < 0) return;
    activePickerKey = key;
    pickerHsv = hexToHsv(state[key]);
    els.panel.hidden = false;
    els.fab.setAttribute('aria-expanded', 'true');
    els.picker.hidden = false;
    syncUI();
    drawPicker();
    // Bring the picker into view inside the scrollable panel when it opens.
    if (els.panel) els.panel.scrollTop = els.panel.scrollHeight;
  }
  function closePicker() {
    activePickerKey = null;
    dragMode = null;
    if (els && els.picker) els.picker.hidden = true;
    syncUI();
  }

  function drawPicker() {
    if (!els || !activePickerKey) return;
    var key = activePickerKey;
    var hex = hsvToHex(pickerHsv.h, pickerHsv.s, pickerHsv.v);
    els.pickerTitle.textContent = 'Editing: ' + COLOR_LABELS[key];
    els.sv.style.backgroundColor = 'hsl(' + pickerHsv.h.toFixed(1) + ',100%,50%)';
    els.svCursor.style.left = (pickerHsv.s * 100) + '%';
    els.svCursor.style.top = ((1 - pickerHsv.v) * 100) + '%';
    els.hueCursor.style.left = ((pickerHsv.h / 360) * 100) + '%';
    els.preview.style.background = hex;
    if (document.activeElement !== els.hex) els.hex.value = hex.toUpperCase();
    Array.prototype.forEach.call(els.swatchWrap.querySelectorAll('.t-swatch'), function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-swatch').toLowerCase() === hex.toLowerCase());
    });
  }

  function syncUI() {
    if (!els) return;
    if (els.presetWrap) {
      Array.prototype.forEach.call(els.presetWrap.querySelectorAll('.theme-preset'), function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-preset') === state.id);
      });
    }
    els.colorRows.forEach(function (row) {
      var k = row.getAttribute('data-color-row');
      if (!k) return;
      var sw = row.querySelector('[data-color-swatch]');
      var hx = row.querySelector('[data-color-hex]');
      if (sw) sw.style.background = state[k];
      if (hx) hx.textContent = String(state[k]).toUpperCase();
      row.classList.toggle('active', k === activePickerKey);
    });
    if (activePickerKey) {
      els.picker.hidden = false;
      drawPicker();
    } else if (els.picker) {
      els.picker.hidden = true;
    }
  }

  loadTheme();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildUI);
  } else {
    buildUI();
  }

  window.RoseRewindTheme = {
    presets: PRESETS,
    get: function () { return cloneTheme(state); },
    set: function (t) { var n = normalizeTheme(t, 'custom'); if (n) setTheme(n); },
    setPreset: function (id) {
      for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) { setTheme(PRESETS[i]); return true; }
      return false;
    },
    setColor: function (key, value) {
      var h = normalizeHexInput(value);
      if (h) setCustomColor(key, h, false);
    },
    reset: resetTheme
  };
})();

/* ---------- Header nav drop-downs (Stats, Phone Setup) ---------- */
(function () {
  function initTopnav() {
    var groups = Array.prototype.slice.call(document.querySelectorAll('.topnav-group'));
    if (!groups.length) return;

    function closeGroup(group) {
      if (!group) return;
      var btn = group.querySelector('.topnav-toggle');
      var menu = group.querySelector('.topnav-menu');
      group.classList.remove('open');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      if (menu) menu.hidden = true;
    }

    function closeAll(except) {
      groups.forEach(function (group) {
        if (group !== except) closeGroup(group);
      });
    }

    groups.forEach(function (group) {
      var btn = group.querySelector('.topnav-toggle');
      var menu = group.querySelector('.topnav-menu');
      if (!btn || !menu) return;

      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        var willOpen = menu.hidden;
        closeAll(group);
        menu.hidden = !willOpen;
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        group.classList.toggle('open', willOpen);
      });

      btn.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowDown' && menu.hidden) {
          ev.preventDefault();
          btn.click();
          var first = menu.querySelector('.topnav-menu-item');
          if (first) first.focus();
        }
      });

      menu.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') {
          closeGroup(group);
          btn.focus();
        }
      });
    });

    document.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.topnav-group')) return;
      closeAll();
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') closeAll();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTopnav);
  } else {
    initTopnav();
  }
})();
