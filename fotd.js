/* Rose Rewind — Fact of the Day (FOTD) slider widget.
   A compact slideshow of today's music fact (first) plus the rest of the fact
   pool from music-fact.js. Has its own /fotd-trigger (separate from ROTD). */
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var DEMO = params.get('demo') === '1' || params.get('demo') === 'true';
  var SNAPSHOT = window.ROSE_REWIND_FOTD_SNAPSHOT === true && !DEMO;
  var CLEAN = params.get('clean') === '1';
  var BOX_MODE = params.get('box') === '1';
  var TRIGGER_MODE = !DEMO && !SNAPSHOT && (params.get('trigger') === '1' || (CLEAN && params.get('autoplay') !== '1'));
  var TRIGGER_DELAY_MS = 2000;
  var TRIGGER_POLL_MS = 400;
  var OWNER = params.get('owner') || (typeof window.ROSE_REWIND_OWNER_NAME === 'string' && window.ROSE_REWIND_OWNER_NAME.trim()) || 'Tami';
  var API = params.get('api') || (SNAPSHOT ? 'stats.json' : '/stats');
  var rawInterval = parseInt(params.get('interval'), 10);
  var urlInterval = (isFinite(rawInterval) && rawInterval >= 1500) ? Math.min(60000, rawInterval) : 0;
  var SPEED_KEY = 'roseRewindSlideSpeed';
  function savedInterval() { try { var sv = parseInt(localStorage.getItem(SPEED_KEY), 10); return (isFinite(sv) && sv >= 1500 && sv <= 60000) ? sv : 0; } catch (e) { return 0; } }
  var INTERVAL = urlInterval || savedInterval() || 7000;
  var rawSlide = parseInt(params.get('slide'), 10);

  var $ = function (id) { return document.getElementById(id); };
  var stage = $('fotd-slides');
  var dotsEl = $('fotd-dots');
  var dateEl = $('fotd-date');
  var dateDrop = $('fotd-date-drop');
  var dateMenu = $('fotd-date-menu');
  var ARCHIVE_API = SNAPSHOT ? 'rotd-archive.json' : '/rotd-archive';
  var archiveLoaded = false;
  var weekTodayIndex = 0;
  var progressFill = $('fotd-progress-fill');
  var pauseBtn = $('fotd-pause');
  var modeEl = $('fotd-mode');
  var speedEl = $('fotd-speed');

  var slides = [];
  var current = 0;
  var timer = 0;
  var paused = false;
  var stats = null;
  var lastSig = '';
  var triggerPlaying = false;
  var triggerLoading = false;
  var triggerDelayTimer = 0;
  var triggerPollBusy = false;
  var lastTriggerSeq = null;

  if (CLEAN) document.body.classList.add('rotd-clean');
  if (BOX_MODE) { document.documentElement.classList.add('rotd-box'); document.body.classList.add('rotd-box'); }

  function setIdle(on) {
    document.documentElement.classList.toggle('rotd-idle', !!on);
    document.body.classList.toggle('rotd-idle', !!on);
    if (on) {
      clearTimeout(timer);
      if (progressFill) progressFill.classList.remove('run', 'paused');
    }
  }

  function dayLabel(d) {
    try {
      return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    } catch (e) { return ''; }
  }

  function mfDayKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function closeDateMenu() {
    if (!dateEl || !dateMenu) return;
    dateMenu.hidden = true;
    dateEl.setAttribute('aria-expanded', 'false');
  }

  function toggleDateMenu() {
    if (!dateEl || !dateMenu) return;
    if (dateMenu.hidden) {
      dateMenu.hidden = false;
      dateEl.setAttribute('aria-expanded', 'true');
      if (!archiveLoaded) loadArchiveMenu();
    } else {
      closeDateMenu();
    }
  }

  async function loadArchiveMenu() {
    if (!dateMenu) return;
    archiveLoaded = true;
    dateMenu.innerHTML = '<span class="rotd-date-empty">Loading...</span>';
    try {
      var json = await fetchJson(ARCHIVE_API + '?ts=' + Date.now());
      var days = (Array.isArray(json) ? json : (json.days || [])).filter(function (d) {
        return d && (Number(d.totalPlays) || 0) > 0;
      });
      days.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
      var currentKey = mfDayKey(weekStart(new Date()));
      var map = {};
      var keys = [];
      days.forEach(function (d) {
        var dt = parseDayKey(d.date);
        if (!dt) return;
        var wk = mfDayKey(weekStart(dt));
        if (!map[wk]) { map[wk] = { key: wk, start: weekStart(dt), days: [] }; keys.push(wk); }
        map[wk].days.push(d);
      });
      keys.sort().reverse();
      function dayItem(d) {
        return '<a class="rotd-date-item" role="menuitem" href="rotd.html?date=' + encodeURIComponent(d.date || '') + '">' +
          '<span>' + escHtml(d.dateLabel || d.date || '') + '</span>' +
          (d.isToday ? '<em>Today</em>' : '') + '</a>';
      }
      var currentDays = map[currentKey] ? map[currentKey].days : [];
      var html = currentDays.map(dayItem).join('');
      keys.filter(function (k) { return k !== currentKey; }).forEach(function (k) {
        var g = map[k];
        html += '<details class="rotd-date-week">' +
          '<summary><span>' + escHtml(weekRangeLabel(g.start)) + '</span><em>' + g.days.length + 'd</em></summary>' +
          '<div class="rotd-date-week-days">' + g.days.map(dayItem).join('') + '</div>' +
        '</details>';
      });
      if (!html) html = '<span class="rotd-date-empty">No archived days yet</span>';
      dateMenu.innerHTML = html + '<a class="rotd-date-item rotd-date-all" role="menuitem" href="rotd-archive.html">All archives &rarr;</a>';
    } catch (e) {
      archiveLoaded = false;
      dateMenu.innerHTML = '<a class="rotd-date-item rotd-date-all" role="menuitem" href="rotd-archive.html">Open archives &rarr;</a>';
    }
  }

  function buildDemoStats() {
    return {
      totalPlays: 1284,
      totalSeconds: 432000,
      activeDays: 45,
      uniqueArtists: 97,
      uniqueSongs: 412,
      uniqueAlbums: 88,
      topArtist: { name: 'Loote', plays: 212, seconds: 54820 },
      topGenre: { name: 'Pop', plays: 642, seconds: 216000 },
      topSong: { title: "She's All Yours", artist: 'Loote', plays: 68, seconds: 17340 },
      topAlbum: { album: 'lost - EP', artist: 'Loote', plays: 112, seconds: 24700 },
      busiestHour: 20,
      busiestHourPlays: 101,
      busiestWeekday: 4,
      busiestWeekdayPlays: 240,
      artists: [
        { name: 'Loote', plays: 212 },
        { name: 'Taylor Swift', plays: 164 },
        { name: 'Sabrina Carpenter', plays: 121 }
      ],
      genres: [
        { name: 'Pop', plays: 642 },
        { name: 'Dance Pop', plays: 230 },
        { name: 'Electropop', plays: 120 }
      ],
      sources: {
        pc: { plays: 1100, seconds: 380000 },
        iphone: { plays: 120, seconds: 40000 },
        android: { plays: 64, seconds: 12000 }
      }
    };
  }

  function parseDayKey(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function weekStart(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - x.getDay());
    return x;
  }

  function weekRangeLabel(start) {
    var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    function fmt(x) {
      try { return x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); } catch (e) { return ''; }
    }
    return 'Week of ' + fmt(start) + ' \u2013 ' + fmt(end);
  }

  function currentWeekDays(now) {
    var start = weekStart(now);
    var days = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      days.push(d);
    }
    return days;
  }

  function buildSlidesFromFacts(facts) {
    var mf = window.RoseRewindMusicFacts;
    var now = new Date();
    weekTodayIndex = now.getDay();
    var todayKey = mf ? mf.dayKey(now) : '';
    var week = currentWeekDays(now);
    return week.map(function (d) {
      var fact = mf ? mf.pickFact(facts, mf.dayKey(d)) : facts[0];
      if (!fact) fact = facts[0] || '';
      var isToday = mf && mf.dayKey(d) === todayKey;
      return '<div class="rotd-slide">' +
        '<div class="rt-kicker">Fact of the Day · FOTD</div>' +
        '<div class="rt-fact-badge" aria-hidden="true">FOTD</div>' +
        '<h2 class="rt-fact-heading">Did you know?</h2>' +
        '<p class="rt-sub-soft fotd-slide-date">' + escHtml(dayLabel(d)) + (isToday ? ' · Today' : '') + '</p>' +
        '<blockquote class="rt-fact-quote">' + fact + '</blockquote>' +
      '</div>';
    });
  }

  function schedule() {
    clearTimeout(timer);
    if (paused) return;
    if (TRIGGER_MODE) {
      if (!triggerPlaying || !slides.length) return;
      if (current >= slides.length - 1) {
        timer = setTimeout(finishTriggeredPlayback, INTERVAL);
        return;
      }
    }
    if (slides.length <= 1) return;
    timer = setTimeout(function () {
      showSlide(current + 1);
    }, INTERVAL);
  }

  function finishTriggeredPlayback() {
    if (!TRIGGER_MODE) return;
    triggerPlaying = false;
    clearTimeout(timer);
    setIdle(true);
  }

  function onFotdTrigger(delay) {
    clearTimeout(timer);
    clearTimeout(triggerDelayTimer);
    triggerPlaying = false;
    setIdle(true);
    var wait = Number(delay);
    if (!isFinite(wait) || wait < 0) wait = TRIGGER_DELAY_MS;
    triggerDelayTimer = setTimeout(startTriggeredPlayback, Math.min(60000, wait));
  }

  async function startTriggeredPlayback() {
    if (!TRIGGER_MODE) return;
    triggerDelayTimer = 0;
    triggerPlaying = true;
    triggerLoading = true;
    setIdle(false);
    lastSig = '';
    try { await load(); } catch (e) {}
    triggerLoading = false;
    if (!slides.length) { finishTriggeredPlayback(); return; }
    showSlide(0);
  }

  async function pollTrigger() {
    if (triggerPollBusy) return;
    triggerPollBusy = true;
    try {
      var res = await fetch('/fotd-trigger?ts=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        var st = await res.json();
        var seq = Number(st && st.seq) || 0;
        if (lastTriggerSeq === null) {
          lastTriggerSeq = seq;
        } else if (seq > lastTriggerSeq) {
          lastTriggerSeq = seq;
          onFotdTrigger(st && st.delayMs);
        }
      }
    } catch (e) {
    } finally {
      triggerPollBusy = false;
    }
  }

  function startTriggerWatch() {
    setIdle(true);
    pollTrigger();
    setInterval(pollTrigger, TRIGGER_POLL_MS);
  }

  function startProgress() {
    if (!progressFill) return;
    progressFill.classList.remove('run', 'paused');
    progressFill.style.animation = 'none';
    progressFill.style.width = '0%';
    void progressFill.offsetWidth;
    progressFill.style.animation = '';
    progressFill.style.animationDuration = INTERVAL + 'ms';
    progressFill.classList.add('run');
    if (paused) progressFill.classList.add('paused');
  }

  function showSlide(index) {
    if (!slides.length) return;
    var n = slides.length;
    current = ((index % n) + n) % n;
    var nodes = stage.children;
    for (var i = 0; i < nodes.length; i++) nodes[i].classList.toggle('active', i === current);
    var dots = dotsEl.children;
    for (var j = 0; j < dots.length; j++) {
      dots[j].classList.toggle('active', j === current);
      dots[j].setAttribute('aria-current', j === current ? 'true' : 'false');
    }
    startProgress();
    schedule();
  }

  function render(resetToFirst) {
    if (!stats) return;
    if (TRIGGER_MODE && !triggerLoading) return;
    var mf = window.RoseRewindMusicFacts;
    if (!mf) return;
    var facts = mf.buildFacts(stats, OWNER);
    if (!facts.length) facts = mf.buildFacts(buildDemoStats(), OWNER);
    if (!facts.length) return;
    var nextSlides = buildSlidesFromFacts(facts);
    var sig = JSON.stringify(nextSlides);
    if (sig === lastSig && !resetToFirst) return;
    var firstRender = !lastSig;
    lastSig = sig;
    slides = nextSlides;
    if (resetToFirst) current = 0;
    if (dateEl) dateEl.textContent = dayLabel(new Date());
    stage.innerHTML = slides.join('');
    dotsEl.innerHTML = slides.map(function (_, i) {
      return '<button type="button" class="rotd-dot" data-slide="' + i + '" aria-label="Fact ' + (i + 1) + '"></button>';
    }).join('');
    var target = weekTodayIndex;
    if (isFinite(rawSlide) && rawSlide >= 1 && rawSlide <= slides.length) target = rawSlide - 1;
    else if (!resetToFirst && !firstRender && current < slides.length) target = current;
    showSlide(target);
    if (modeEl) modeEl.textContent = paused ? 'Paused' : (slides.length > 1 ? 'Auto-play' : (slides.length === 1 ? 'FOTD' : 'Auto-play'));
  }

  function setPaused(next) {
    if (TRIGGER_MODE) return;
    paused = !!next;
    if (pauseBtn) pauseBtn.textContent = paused ? 'Play' : 'Pause';
    if (paused) {
      clearTimeout(timer);
      if (progressFill) progressFill.classList.add('paused');
      if (modeEl) modeEl.textContent = 'Paused';
    } else {
      showSlide(current);
      if (modeEl) modeEl.textContent = 'Auto-play';
    }
  }

  async function fetchJson(url) {
    var res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function load() {
    if (DEMO) {
      stats = buildDemoStats();
      render(true);
      return;
    }
    try {
      stats = await fetchJson(API + (API.indexOf('?') >= 0 ? '&' : '?') + 'ts=' + Date.now());
      render(false);
    } catch (e) {
      if (!stats) {
        stats = buildDemoStats();
        render(true);
      }
    }
  }

  function applySpeed(ms, persist) {
    INTERVAL = ms;
    if (speedEl) {
      var found = false;
      for (var si = 0; si < speedEl.options.length; si++) { if (Number(speedEl.options[si].value) === ms) { found = true; break; } }
      if (!found) {
        var opt = document.createElement('option');
        opt.value = String(ms);
        opt.textContent = (ms / 1000).toFixed(ms % 1000 ? 1 : 0) + 's';
        speedEl.appendChild(opt);
      }
      speedEl.value = String(ms);
    }
    if (persist) { try { localStorage.setItem(SPEED_KEY, String(ms)); } catch (e) {} }
    if (modeEl) modeEl.textContent = paused ? 'Paused' : (slides.length > 1 ? 'Auto-play' : (slides.length === 1 ? 'FOTD' : 'Auto-play'));
    if (!paused && slides.length > 1) { startProgress(); schedule(); }
  }
  if (speedEl) {
    applySpeed(INTERVAL, false);
    speedEl.addEventListener('change', function () {
      var ms = parseInt(speedEl.value, 10);
      if (isFinite(ms) && ms >= 1500 && ms <= 60000) applySpeed(ms, true);
    });
  }

  if (dateEl && dateMenu) {
    dateEl.addEventListener('click', function (ev) { ev.stopPropagation(); toggleDateMenu(); });
    document.addEventListener('click', function (ev) {
      if (dateDrop && !dateDrop.contains(ev.target)) closeDateMenu();
    });
  }

  $('fotd-prev').addEventListener('click', function () { showSlide(current - 1); });
  $('fotd-next').addEventListener('click', function () { showSlide(current + 1); });
  if (pauseBtn) pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  dotsEl.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('.rotd-dot') : null;
    if (!btn) return;
    var i = parseInt(btn.getAttribute('data-slide'), 10);
    if (isFinite(i)) showSlide(i);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closeDateMenu();
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); showSlide(current - 1); }
    else if (ev.key === 'ArrowRight') { ev.preventDefault(); showSlide(current + 1); }
    else if (ev.key === ' ') { ev.preventDefault(); setPaused(!paused); }
  });

  if (TRIGGER_MODE) startTriggerWatch();
  load();
  if (!DEMO) setInterval(load, SNAPSHOT ? 60000 : 15000);
})();
