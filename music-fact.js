/* ROSE ReWIND — Music Fact of the Day pop-up.
   Public snapshot visitors (and ?demo=1 previews) get one data-driven music fact
   about the site owner per day, once the tracker has enough listens to know them.
   The fact is generated locally from stats (no AI/API call or internet needed).
   Clicking the CTA sends them to the download page; the pop-up also explains
   that Music Fact of the Day is a feature of ROSE ReWIND. */
(function () {
  'use strict';

  var MIN_PLAYS_DEFAULT = 500;
  var OWNER_DEFAULT = 'Tami';
  var SEEN_KEY = 'roseRewindMusicFactSeen';
  var WEEKDAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  var modal = null;
  var done = false;
  var pending = null;
  var waitingForCelebrations = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function strong(s) { return '<b>' + esc(s) + '</b>'; }
  function fmtNum(n) { return Number(n || 0).toLocaleString('en-US'); }
  function fmtTime(sec) {
    sec = Math.max(0, Number(sec) || 0);
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    if (h > 0) return fmtNum(h) + 'h ' + m + 'm';
    return m + 'm';
  }
  function fmtHour(h) {
    if (h < 0) return '';
    if (h === 0) return '12 AM';
    if (h === 12) return '12 PM';
    return h > 12 ? (h - 12) + ' PM' : h + ' AM';
  }
  function pct(part, total) {
    if (!total) return '0.0%';
    return ((Number(part) || 0) / Number(total) * 100).toFixed(1) + '%';
  }
  function dayKey(d) {
    d = d || new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }
  function dayLabel(d) {
    try {
      return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    } catch (e) { return ''; }
  }
  function hashString(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function write(key, val) {
    try { window.localStorage.setItem(key, val); } catch (e) {}
  }
  function intParam(name) {
    try {
      var v = new URLSearchParams(window.location.search).get(name);
      if (v == null) return 0;
      var n = parseInt(v, 10);
      return isFinite(n) ? n : 0;
    } catch (e) { return 0; }
  }
  function minPlays() {
    var configured = Number(window.ROSE_REWIND_FACT_MIN_PLAYS);
    return configured > 0 ? configured : MIN_PLAYS_DEFAULT;
  }
  function ownerName(opts) {
    if (opts && opts.owner) return String(opts.owner);
    if (typeof window.ROSE_REWIND_OWNER_NAME === 'string' && window.ROSE_REWIND_OWNER_NAME.trim()) {
      return window.ROSE_REWIND_OWNER_NAME.trim();
    }
    return OWNER_DEFAULT;
  }
  function possessive(name) {
    return /s$/i.test(name) ? name + "'" : name + "'s";
  }
  function downloadUrl(opts) {
    if (opts && opts.downloadUrl) return String(opts.downloadUrl);
    if (typeof window.ROSE_REWIND_DOWNLOAD_URL === 'string' && window.ROSE_REWIND_DOWNLOAD_URL.trim()) {
      return window.ROSE_REWIND_DOWNLOAD_URL.trim();
    }
    return 'download.html';
  }

  /* Build a pool of possible facts from the all-time stats. Facts are skipped
     when the data they need is missing, so 500+ listens stays safe. */
  function buildFacts(data, owner) {
    var facts = [];
    var total = Number(data.totalPlays) || 0;
    if (total <= 0) return facts;
    var ownerPoss = possessive(owner);

    var topArtist = data.topArtist;
    if (topArtist && topArtist.name && Number(topArtist.plays) > 0) {
      facts.push(strong(topArtist.name) + ' is ' + ownerPoss + ' #1 artist with ' +
        strong(fmtNum(topArtist.plays)) + ' plays - that is ' +
        strong(pct(topArtist.plays, total)) + ' of every listen.');
    }

    var topGenre = data.topGenre;
    if (topGenre && topGenre.name && Number(topGenre.plays) > 0) {
      facts.push(strong(topGenre.name) + ' is ' + ownerPoss + ' favorite genre, taking up ' +
        strong(pct(topGenre.plays, total)) + ' of all plays (' + fmtNum(topGenre.plays) + ' total).');
    }

    var topSong = data.topSong;
    if (topSong && topSong.title && topSong.artist && Number(topSong.plays) > 0) {
      facts.push(ownerPoss + ' current repeat song is ' + strong(topSong.title) + ' by ' +
        strong(topSong.artist) + ' with ' + strong(fmtNum(topSong.plays)) + ' plays - that is ' +
        strong(pct(topSong.plays, total)) + ' of all plays.');
    }

    var topAlbum = data.topAlbum;
    if (topAlbum && topAlbum.album && topAlbum.artist && Number(topAlbum.plays) > 0) {
      facts.push('The album on heaviest rotation is ' + strong(topAlbum.album) + ' by ' +
        strong(topAlbum.artist) + ' (' + fmtNum(topAlbum.plays) + ' plays - ' +
        strong(pct(topAlbum.plays, total)) + ' of all plays).');
    }

    var busiestHour = Number(data.busiestHour);
    if (busiestHour >= 0 && Number(data.busiestHourPlays) > 0) {
      var vibe = '';
      if (busiestHour >= 22 || busiestHour < 5) vibe = ' - definitely a night owl';
      else if (busiestHour >= 5 && busiestHour < 12) vibe = ' - a morning-music person';
      else if (busiestHour >= 17 && busiestHour <= 21) vibe = ' - prime evening listening';
      facts.push(ownerPoss + ' peak listening hour is ' + strong(fmtHour(busiestHour)) + ' with ' +
        strong(fmtNum(data.busiestHourPlays)) + ' plays (' + strong(pct(data.busiestHourPlays, total)) + ' of all plays)' + vibe + '.');
    }

    var busiestWeekday = Number(data.busiestWeekday);
    if (busiestWeekday >= 0 && busiestWeekday < 7 && Number(data.busiestWeekdayPlays) > 0) {
      facts.push(strong(WEEKDAYS_LONG[busiestWeekday]) + ' is ' + ownerPoss + ' biggest music day with ' +
        strong(fmtNum(data.busiestWeekdayPlays)) + ' plays - ' +
        strong(pct(data.busiestWeekdayPlays, total)) + ' of all plays.');
    }

    var uniqueArtists = Number(data.uniqueArtists) || 0;
    var uniqueSongs = Number(data.uniqueSongs) || 0;
    if (uniqueArtists > 0 && uniqueSongs > 0) {
      facts.push(ownerPoss + ' library runs deep: ' + strong(fmtNum(uniqueArtists)) +
        ' different artists across ' + strong(fmtNum(uniqueSongs)) + ' tracks - that is ' +
        strong((uniqueSongs / uniqueArtists).toFixed(1)) + ' songs per artist.');
    }

    var artists = Array.isArray(data.artists) ? data.artists : [];
    if (artists.length >= 3) {
      var top3Artists = artists.slice(0, 3);
      var top3ArtistPlays = top3Artists.reduce(function (sum, a) { return sum + (Number(a.plays) || 0); }, 0);
      if (top3ArtistPlays > 0) {
        facts.push(ownerPoss + ' top 3 artists - ' + top3Artists.map(function (a) { return strong(a.name); }).join(', ') +
          ' - account for ' + strong(pct(top3ArtistPlays, total)) + ' of all plays.');
      }
    }

    var genres = Array.isArray(data.genres) ? data.genres : [];
    if (genres.length >= 3) {
      var top3Genres = genres.slice(0, 3);
      var top3GenrePlays = top3Genres.reduce(function (sum, g) { return sum + (Number(g.plays) || 0); }, 0);
      if (top3GenrePlays > 0) {
        facts.push('The top 3 genres - ' + top3Genres.map(function (g) { return strong(g.name); }).join(', ') +
          ' - make up ' + strong(pct(top3GenrePlays, total)) + ' of ' + ownerPoss + ' listening.');
      }
    }

    if (Number(data.totalSeconds) > 0) {
      var hours = Number(data.totalSeconds) / 3600;
      facts.push(ownerPoss + ' music has added up to ' + strong(fmtTime(data.totalSeconds)) +
        ' of listening so far - about ' + strong(hours.toFixed(1)) + ' hours.');
    }

    var activeDays = Number(data.activeDays) || 0;
    if (activeDays > 0) {
      facts.push(ownerPoss + ' averaging ' + strong((total / activeDays).toFixed(1)) +
        ' songs per active day across ' + strong(fmtNum(activeDays)) + ' listening ' +
        (activeDays === 1 ? 'day.' : 'days.'));
    }

    var sources = data.sources || {};
    var phonePlays = (Number(sources.iphone && sources.iphone.plays) || 0) +
      (Number(sources.android && sources.android.plays) || 0);
    if (phonePlays > 0) {
      facts.push(strong(fmtNum(phonePlays)) + ' of ' + ownerPoss + ' plays (' + strong(pct(phonePlays, total)) + ') came from a phone through ListenBrainz.');
    }

    var uniqueAlbums = Number(data.uniqueAlbums) || 0;
    if (uniqueAlbums > 0 && total > 0) {
      facts.push(ownerPoss + ' collection already spans ' + strong(fmtNum(uniqueAlbums)) +
        ' different albums so far.');
    }

    return facts;
  }

  function pickFact(facts, dateKey) {
    if (!facts || !facts.length) return '';
    return facts[hashString('rose-rewind-music-fact|' + dateKey) % facts.length];
  }

  function closeModal() {
    if (modal) modal.hidden = true;
    document.body.classList.remove('rr-fact-lock');
  }

  function buildModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'rr-fact-modal';
    modal.className = 'rr-fact-modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'rr-fact-title');
    modal.innerHTML =
      '<div class="rr-fact-backdrop" aria-hidden="true"></div>' +
      '<div class="rr-fact-dialog" role="document">' +
        '<button type="button" class="rr-fact-close" id="rr-fact-close" aria-label="Close music fact of the day">&times;</button>' +
        '<div class="rr-fact-icon" aria-hidden="true">&#9835;</div>' +
        '<div class="rr-fact-kicker"><span id="rr-fact-date">Music fact of the day</span></div>' +
        '<h2 id="rr-fact-title">Did you know?</h2>' +
        '<blockquote class="rr-fact-quote" id="rr-fact-text"></blockquote>' +
        '<div class="rr-fact-feature">' +
          '<span class="rr-fact-feature-pill"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#royal-rose"></use></svg> Royal ROSE Feature</span>' +
          '<strong>Music Fact of the Day is a Royal ROSE Feature of ROSE ReWIND.</strong>' +
          '<p>ROSE ReWIND is going to be for sale soon with free and Royal features - get your own private vs public stats page and a brand-new fact about your listening every day.</p>' +
        '</div>' +
        '<div class="rr-fact-actions">' +
          '<a class="rr-fact-btn primary" id="rr-fact-download" href="download.html">Go to the download page <span aria-hidden="true">&rarr;</span></a>' +
          '<button type="button" class="rr-fact-btn ghost" id="rr-fact-later">Maybe later</button>' +
        '</div>' +
        '<p class="rr-fact-note" id="rr-fact-note"></p>' +
      '</div>';
    document.body.appendChild(modal);
    modal.querySelector('.rr-fact-backdrop').addEventListener('click', closeModal);
    modal.querySelector('#rr-fact-close').addEventListener('click', closeModal);
    modal.querySelector('#rr-fact-later').addEventListener('click', closeModal);
    modal.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); closeModal(); }
    });
    return modal;
  }

  function showFact(data, opts, force) {
    var el = buildModal();
    var owner = ownerName(opts);
    var facts = buildFacts(data, owner);
    if (!facts.length) return false;
    var today = new Date();
    var key = dayKey(today);
    var factHtml = pickFact(facts, key);
    var total = Number(data.totalPlays) || 0;
    var threshold = minPlays();

    el.querySelector('#rr-fact-date').textContent = 'Music fact of the day' + (dayLabel(today) ? ' \u00b7 ' + dayLabel(today) : '');
    el.querySelector('#rr-fact-text').innerHTML = factHtml;
    var download = el.querySelector('#rr-fact-download');
    download.href = downloadUrl(opts);
    var note = el.querySelector('#rr-fact-note');
    note.textContent = (force && total < threshold)
      ? 'Preview - facts start popping up at ' + fmtNum(threshold) + ' listens (' + fmtNum(total) + ' so far).'
      : 'One fact per day, picked from ' + possessive(owner) + ' real listening stats.';
    if (!force) write(SEEN_KEY, key);
    el.hidden = false;
    document.body.classList.add('rr-fact-lock');
    var focusEl = el.querySelector('#rr-fact-download');
    if (focusEl) setTimeout(function () { try { focusEl.focus(); } catch (e) {} }, 60);
    return true;
  }

  function celebrationsVisible() {
    var m = document.getElementById('rr-celebrate-modal');
    return !!(m && !m.hidden);
  }

  function tryShow() {
    if (done || !pending) return;
    if (celebrationsVisible()) {
      if (!waitingForCelebrations) {
        waitingForCelebrations = true;
        window.addEventListener('rose:celebrations-closed', function () {
          waitingForCelebrations = false;
          if (pending && !done) setTimeout(tryShow, 280);
        }, { once: true });
      }
      return;
    }
    var shown = showFact(pending.data, pending.opts, pending.force);
    if (shown) {
      done = true;
      pending = null;
    }
  }

  function scheduleTry(delay) {
    if (!pending || pending.scheduled) return;
    pending.scheduled = true;
    setTimeout(function () {
      if (!pending) return;
      pending.scheduled = false;
      tryShow();
    }, delay);
  }

  /* Called by script.js after stats render (public snapshot or demo preview). */
  function maybeShow(data, opts) {
    if (done || !data) return;
    if (!opts || !opts.enabled) return;
    var force = intParam('fact') === 1;
    var total = Number(data.totalPlays) || 0;
    if (!force && total < minPlays()) return;
    if (!force && read(SEEN_KEY) === dayKey(new Date())) return;

    if (pending) {
      // Keep the newest stats while we wait for the celebration pop-up to close.
      pending.data = data;
      pending.opts = opts || {};
      pending.force = force;
      return;
    }
    pending = { data: data, opts: opts || {}, force: force, scheduled: false };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { scheduleTry(550); }, { once: true });
    } else {
      scheduleTry(750);
    }
  }

  window.RoseRewindMusicFacts = {
    MIN_PLAYS: MIN_PLAYS_DEFAULT,
    SEEN_KEY: SEEN_KEY,
    maybeShow: maybeShow,
    buildFacts: buildFacts,
    pickFact: pickFact,
    dayKey: dayKey
  };
})();
