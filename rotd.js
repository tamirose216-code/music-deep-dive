/* Rose Rewind — Rewind of the Day (ROTD) slideshow widget.
   Cycles through today's listening recap: cover, top song, top artist, top genre + album,
   numbers, and top 3 songs. Works as an OBS browser source or a standalone page. */
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var DEMO = params.get('demo') === '1' || params.get('demo') === 'true';
  var SNAPSHOT = window.ROSE_REWIND_ROTD_SNAPSHOT === true && !DEMO;
  var CLEAN = params.get('clean') === '1';
  var DATE_PARAM = params.get('date') || '';
  var OWNER = params.get('owner') || (typeof window.ROSE_REWIND_OWNER_NAME === 'string' && window.ROSE_REWIND_OWNER_NAME.trim()) || 'Tami';
  var API = params.get('api') || (SNAPSHOT ? 'rotd.json' : '/rotd');
  var rawInterval = parseInt(params.get('interval'), 10);
  var INTERVAL = (isFinite(rawInterval) && rawInterval >= 1500) ? Math.min(60000, rawInterval) : 7000;
  var rawSlide = parseInt(params.get('slide'), 10);

  var $ = function (id) { return document.getElementById(id); };
  var stage = $('rotd-slides');
  var dotsEl = $('rotd-dots');
  var dateEl = $('rotd-date');
  var progressFill = $('rotd-progress-fill');
  var pauseBtn = $('rotd-pause');
  var modeEl = $('rotd-mode');

  var slides = [];
  var current = 0;
  var timer = 0;
  var paused = false;
  var data = null;
  var lastSig = '';
  if (CLEAN) document.body.classList.add('rotd-clean');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function fmtNum(n) { return (Number(n) || 0).toLocaleString('en-US'); }
  function fmtMinutes(seconds) {
    var m = Math.round((Number(seconds) || 0) / 60);
    return fmtNum(m);
  }
  function fmtLongMinutes(seconds) {
    var m = Math.round((Number(seconds) || 0) / 60);
    if (m >= 60) {
      var h = Math.floor(m / 60);
      var rest = m % 60;
      return h + 'h ' + rest + 'm';
    }
    return m + 'm';
  }
  function art(url, cls) {
    var img = url ? '<img src="' + esc(url) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' : '';
    return '<div class="' + cls + '">' + img + '</div>';
  }

  function buildDemoData() {
    var now = new Date();
    var weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
    var dateLabel = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    return {
      date: now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0'),
      dateLabel: dateLabel,
      weekday: weekday,
      totalPlays: 42,
      totalSeconds: 8280,
      minutes: 138,
      uniqueArtists: 27,
      uniqueSongs: 36,
      topSong: { title: 'I Love You', artist: 'Loote', album: 'single', artUrl: '', plays: 6, seconds: 1240 },
      topArtist: { name: 'Loote', plays: 12, seconds: 2810 },
      topGenre: { name: 'Pop', plays: 27, seconds: 5310, sharePct: 64 },
      topAlbum: { album: 'High Without Your Love', artist: 'Loote', artUrl: '', plays: 8, seconds: 1620 },
      topSongs: [
        { title: 'I Love You', artist: 'Loote', album: 'single', artUrl: '', plays: 6, seconds: 1240 },
        { title: 'High Without Your Love', artist: 'Loote', album: 'High Without Your Love', artUrl: '', plays: 5, seconds: 980 },
        { title: 'Espresso', artist: 'Sabrina Carpenter', album: "Short n' Sweet", artUrl: '', plays: 4, seconds: 700 }
      ],
      topArtists: [
        { name: 'Loote', plays: 12, seconds: 2810 },
        { name: 'Taylor Swift', plays: 8, seconds: 1930 },
        { name: 'Sabrina Carpenter', plays: 6, seconds: 1050 }
      ],
      topGenres: [
        { name: 'Pop', plays: 27, sharePct: 64 },
        { name: 'Dance Pop', plays: 9, sharePct: 21 },
        { name: 'Electropop', plays: 6, sharePct: 15 }
      ],
      topAlbums: [],
      busiestHour: 20,
      busiestHourLabel: '8 PM',
      busiestHourPlays: 9,
      firstPlayAt: '9:14 AM',
      lastPlayAt: '11:42 PM',
      livePlays: 26,
      offstreamPlays: 16,
      pcPlays: 30,
      phonePlays: 12,
      recentSampleCount: 42,
      allTimePlays: 1284
    };
  }

  function buildSlides(d) {
    var out = [];
    var owner = OWNER;
    var plays = Number(d.totalPlays) || 0;
    var minutes = fmtMinutes(d.totalSeconds);
    var longMinutes = fmtLongMinutes(d.totalSeconds);
    var weekday = d.weekday || '';
    var dateLabel = d.dateLabel || '';

    if (plays <= 0) {
      var emptyHeading = d.isToday === false ? 'No music on this day' : 'No music yet today';
      var emptySub = d.isToday === false ? 'There were no tracked plays on this day — check the archive for another rewind.' : 'Press play in your music app and check back — today\'s rewind will show up here.';
      out.push(
        '<div class="rotd-slide">' +
          '<div class="rt-cover-badge">ROTD</div>' +
          '<div class="rt-cover-name">' + esc(owner) + '\'s ' + (d.isYesterday ? "Rewind of the Day \u00b7 Yesterday" : 'Rewind of the Day') + '</div>' +
          '<h2 class="rt-huge rt-grad rt-empty-title">' + emptyHeading + '</h2>' +
          '<p class="rt-sub">' + emptySub + '</p>' +
          '<div class="rt-chips"><span class="rt-chip"><b>' + esc(dateLabel) + '</b></span><span class="rt-chip pink"><b>ROTD</b> ready when you are</span></div>' +
        '</div>'
      );
      return out;
    }

    // 1 — Cover
    out.push(
      '<div class="rotd-slide">' +
        '<div class="rt-cover-badge" aria-hidden="true">ROTD</div>' +
        '<div class="rt-cover-name">' + esc(owner) + '\'s ' + (d.isYesterday ? "Rewind of the Day \u00b7 Yesterday" : 'Rewind of the Day') + '</div>' +
        '<h1 class="rt-huge rt-grad">' + esc(weekday || 'Today') + ' in Music</h1>' +
        '<p class="rt-sub">' + esc(dateLabel) + '</p>' +
        '<div class="rt-chips">' +
          '<span class="rt-chip"><b>' + fmtNum(plays) + '</b> songs</span>' +
          '<span class="rt-chip"><b>' + esc(longMinutes) + '</b> listened</span>' +
          '<span class="rt-chip pink"><b>' + fmtNum(d.uniqueArtists) + '</b> artists</span>' +
        '</div>' +
      '</div>'
    );

    // 2 — Top Song
    var ts = d.topSong;
    if (ts && ts.title) {
      out.push(
        '<div class="rotd-slide">' +
          '<div class="rt-kicker">Top Song Today</div>' +
          '<div class="rt-song-wrap">' +
            art(ts.artUrl, 'rt-art') +
            '<div class="rt-song-info">' +
              '<h2 class="rt-big rt-grad">' + esc(ts.title) + '</h2>' +
              '<p class="rt-sub">' + esc(ts.artist || 'Unknown artist') + '</p>' +
              (ts.album ? '<p class="rt-sub-soft">' + esc(ts.album) + '</p>' : '') +
              '<div class="rt-plays-pill"><b>' + fmtNum(ts.plays) + '</b> ' + (Number(ts.plays) === 1 ? 'play' : 'plays') + ' today</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    // 3 — Top Artist
    var ta = d.topArtist;
    if (ta && ta.name) {
      var moreArtists = (Array.isArray(d.topArtists) ? d.topArtists : []).slice(1, 3);
      var artistRows = moreArtists.map(function (a, i) {
        return '<span class="rt-artist-item"><span class="rank">#' + (i + 2) + '</span><span class="name">' + esc(a.name) + '</span><span class="plays">' + fmtNum(a.plays) + ' plays</span></span>';
      }).join('');
      out.push(
        '<div class="rotd-slide">' +
          '<div class="rt-kicker">Top Artist Today</div>' +
          '<h2 class="rt-huge rt-grad">' + esc(ta.name) + '</h2>' +
          '<div class="rt-chips">' +
            '<span class="rt-chip pink"><b>' + fmtNum(ta.plays) + '</b> plays</span>' +
            '<span class="rt-chip"><b>' + esc(fmtLongMinutes(ta.seconds)) + '</b> listened</span>' +
          '</div>' +
          (artistRows ? '<div class="rt-artist-list">' + artistRows + '</div>' : '') +
        '</div>'
      );
    }

    // 4 — Top Genre + Top Album
    var tg = d.topGenre;
    var tal = d.topAlbum;
    if (tg || tal) {
      var cells = '';
      if (tg) {
        var otherGenres = (Array.isArray(d.topGenres) ? d.topGenres : []).slice(1, 3);
        var genreChips = otherGenres.map(function (g) {
          return '<span class="rt-chip"><b>' + esc(g.name) + '</b> ' + fmtNum(g.plays) + '</span>';
        }).join('');
        cells +=
          '<div class="rt-duo-cell">' +
            '<div class="rt-kicker">Top Genre</div>' +
            '<h2 class="rt-big rt-grad">' + esc(tg.name) + '</h2>' +
            '<p class="rt-sub-soft">' + fmtNum(tg.sharePct) + '% of today\'s plays · ' + fmtNum(tg.plays) + ' plays</p>' +
            (genreChips ? '<div class="rt-genres-row">' + genreChips + '</div>' : '') +
          '</div>';
      }
      if (tal) {
        cells +=
          '<div class="rt-duo-cell">' +
            '<div class="rt-kicker">Top Album</div>' +
            art(tal.artUrl, 'rt-art rt-album-art') +
            '<h3 class="rt-big" style="font-size:clamp(22px,3vw,46px);max-width:100%">' + esc(tal.album) + '</h3>' +
            '<p class="rt-sub-soft">' + esc(tal.artist || '') + ' · ' + fmtNum(tal.plays) + ' plays</p>' +
          '</div>';
      }
      out.push(
        '<div class="rotd-slide">' +
          '<div class="rt-kicker">Today\'s Favorites</div>' +
          '<div class="rt-duo">' + cells + '</div>' +
        '</div>'
      );
    }

    // 5 — Today by the Numbers
    var cards = [];
    cards.push('<div class="rt-num-card hot"><span class="lbl">Songs played</span><span class="val">' + fmtNum(plays) + '</span></div>');
    cards.push('<div class="rt-num-card"><span class="lbl">Minutes listened</span><span class="val">' + esc(minutes) + '</span></div>');
    cards.push('<div class="rt-num-card"><span class="lbl">Different artists</span><span class="val">' + fmtNum(d.uniqueArtists) + '</span></div>');
    cards.push('<div class="rt-num-card"><span class="lbl">Different songs</span><span class="val">' + fmtNum(d.uniqueSongs) + '</span></div>');
    if (d.busiestHourLabel) {
      cards.push('<div class="rt-num-card small"><span class="lbl">Peak hour</span><span class="val">' + esc(d.busiestHourLabel) + '</span></div>');
    }
    if (d.firstPlayAt || d.lastPlayAt) {
      cards.push('<div class="rt-num-card small"><span class="lbl">First play</span><span class="val">' + esc(d.firstPlayAt || '—') + '</span></div>');
      cards.push('<div class="rt-num-card small"><span class="lbl">Last play</span><span class="val">' + esc(d.lastPlayAt || '—') + '</span></div>');
    }
    if (Number(d.recentSampleCount) > 0 && (Number(d.livePlays) + Number(d.offstreamPlays)) > 0) {
      cards.push('<div class="rt-num-card small"><span class="lbl">On stream / off stream</span><span class="val">' + fmtNum(d.livePlays) + ' / ' + fmtNum(d.offstreamPlays) + '</span></div>');
    }
    if ((Number(d.pcPlays) + Number(d.phonePlays)) > 0) {
      cards.push('<div class="rt-num-card small"><span class="lbl">Where you listened</span><span class="val">' + fmtNum(d.pcPlays) + ' PC · ' + fmtNum(d.phonePlays) + ' phone</span></div>');
    }
    out.push(
      '<div class="rotd-slide">' +
        '<div class="rt-kicker">Today by the Numbers</div>' +
        '<div class="rt-numbers-grid">' + cards.join('') + '</div>' +
      '</div>'
    );

    // 6 — Top 3 songs + outro
    var top3 = (Array.isArray(d.topSongs) ? d.topSongs : []).slice(0, 3);
    if (top3.length) {
      var rows = top3.map(function (s, i) {
        return '<div class="rt-top3-row">' +
          '<span class="rt-top3-rank">' + (i + 1) + '</span>' +
          art(s.artUrl, 'rt-top3-art') +
          '<div class="rt-top3-info">' +
            '<div class="rt-top3-title">' + esc(s.title) + '</div>' +
            '<div class="rt-top3-artist">' + esc(s.artist || '') + (s.album ? ' · ' + esc(s.album) : '') + '</div>' +
          '</div>' +
          '<span class="rt-top3-plays">' + fmtNum(s.plays) + ' ' + (Number(s.plays) === 1 ? 'play' : 'plays') + '</span>' +
        '</div>';
      }).join('');
      out.push(
        '<div class="rotd-slide">' +
          '<div class="rt-kicker">Today\'s Top 3</div>' +
          '<div class="rt-top3">' + rows + '</div>' +
          '<div class="rt-outro-line">' + (d.isYesterday ? 'That was ' : 'That\'s ') + esc(owner) + '\'s Rewind of the Day!</div>' +
          '<div class="rt-outro-sub">See you tomorrow · Rose Rewind · ROTD</div>' +
        '</div>'
      );
    }

    return out;
  }

  function schedule() {
    clearTimeout(timer);
    if (paused || slides.length <= 1) return;
    timer = setTimeout(function () {
      showSlide(current + 1);
    }, INTERVAL);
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
    if (!data) return;
    var sig = JSON.stringify([
      data.date, data.totalPlays, data.totalSeconds, data.uniqueArtists, data.uniqueSongs,
      data.topSong, data.topArtist, data.topGenre, data.topAlbum, data.topSongs, data.topArtists,
      data.topGenres, data.busiestHourLabel, data.firstPlayAt, data.lastPlayAt,
      data.livePlays, data.offstreamPlays, data.pcPlays, data.phonePlays
    ]);
    if (sig === lastSig && !resetToFirst) return;
    var changed = sig !== lastSig;
    lastSig = sig;
    if (changed) current = 0;
    if (dateEl) dateEl.textContent = data.dateLabel || '';
    var pillText = document.getElementById('rotd-pill-text');
    if (pillText) pillText.textContent = data.isYesterday ? "Yesterday's Rewind" : 'Rewind of the Day';
    slides = buildSlides(data);
    stage.innerHTML = slides.join('');
    dotsEl.innerHTML = slides.map(function (_, i) {
      return '<button type="button" class="rotd-dot" data-slide="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>';
    }).join('');
    var target = 0;
    if (isFinite(rawSlide) && rawSlide >= 1 && rawSlide <= slides.length) target = rawSlide - 1;
    else if (!resetToFirst && current < slides.length) target = current;
    showSlide(target);
    if (modeEl) modeEl.textContent = paused ? 'Paused' : (slides.length > 1 ? 'Auto-play · ' + (INTERVAL / 1000).toFixed(INTERVAL % 1000 ? 1 : 0) + 's' : 'ROTD');
  }

  function setPaused(next) {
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
      data = buildDemoData();
      if (dateEl && !data.dateLabel) dateEl.textContent = data.date || '';
      render(true);
      return;
    }
    try {
      if (SNAPSHOT) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(DATE_PARAM)) {
          var arch = await fetchJson('rotd-archive.json?ts=' + Date.now()).catch(function () { return null; });
          var days = arch && Array.isArray(arch.days) ? arch.days : [];
          var found = null;
          for (var i = 0; i < days.length; i++) { if (days[i] && days[i].date === DATE_PARAM) { found = days[i]; break; } }
          if (found) { data = found; render(false); return; }
        }
        data = await fetchJson(API + '?ts=' + Date.now());
        render(false);
        return;
      }
      var url = API + (API.indexOf('?') >= 0 ? '&' : '?') + (DATE_PARAM ? 'date=' + encodeURIComponent(DATE_PARAM) + '&' : '') + 'ts=' + Date.now();
      data = await fetchJson(url);
      render(false);
    } catch (e) {
      if (!data) {
        data = buildDemoData();
        render(true);
      }
    }
  }

  // Controls
  $('rotd-prev').addEventListener('click', function () { showSlide(current - 1); });
  $('rotd-next').addEventListener('click', function () { showSlide(current + 1); });
  if (pauseBtn) pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  dotsEl.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('.rotd-dot') : null;
    if (!btn) return;
    var i = parseInt(btn.getAttribute('data-slide'), 10);
    if (isFinite(i)) showSlide(i);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); showSlide(current - 1); }
    else if (ev.key === 'ArrowRight') { ev.preventDefault(); showSlide(current + 1); }
    else if (ev.key === ' ') { ev.preventDefault(); setPaused(!paused); }
  });

  load();
  if (!DEMO) setInterval(load, SNAPSHOT ? 60000 : 15000);
})();
