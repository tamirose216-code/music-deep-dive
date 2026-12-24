/* Rose Rewind — Relive Your Past: memories, throwbacks, anniversaries and milestones. */
(function () {
  'use strict';

  var SNAPSHOT = window.ROSE_REWIND_MEMORIES_SNAPSHOT === true;
  var API = SNAPSHOT ? 'memories.json' : '/memories';
  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function fmtNum(n) { return (Number(n) || 0).toLocaleString('en-US'); }
  function fmtLongMinutes(seconds) {
    var m = Math.round((Number(seconds) || 0) / 60);
    if (m >= 60) return Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
    return m + 'm';
  }
  function roseSvg(size) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true"><use href="#royal-rose"></use></svg>';
  }
  function artImg(url, cls, fallback) {
    var inner = url
      ? '<img src="' + esc(url) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
      : '';
    return '<div class="' + cls + '">' + inner + (url ? '' : fallback) + '</div>';
  }

  function renderPills(d) {
    var el = $('rm-hero-pills');
    if (!el) return;
    var pills = [];
    pills.push('<span class="rm-pill pink"><b>' + esc(d.ageLabel || ('Day ' + d.dayNumber)) + '</b> with Rose Rewind</span>');
    pills.push('<span class="rm-pill"><b>' + fmtNum(d.daysTracked) + '</b> ' + (Number(d.daysTracked) === 1 ? 'day' : 'days') + ' tracked</span>');
    pills.push('<span class="rm-pill"><b>' + fmtNum(d.totalPlays) + '</b> songs</span>');
    pills.push('<span class="rm-pill"><b>' + esc(fmtLongMinutes(d.totalSeconds)) + '</b> listened</span>');
    el.innerHTML = pills.join('');
  }

  function renderReminders(d) {
    var wrap = $('rm-reminders');
    var list = Array.isArray(d.reminders) ? d.reminders : [];
    if (!wrap) return;
    if (!list.length) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = list.map(function (r) {
      var tag = r.watchHref ? 'a' : 'div';
      var hrefAttr = r.watchHref ? ' href="' + esc(r.watchHref) + '"' : '';
      var cls = 'rm-reminder' + (r.kind === 'milestone' ? ' rem-milestone' : '');
      var art = r.artUrl
        ? artImg(r.artUrl, 'rm-rem-art', roseSvg(26))
        : '<div class="rm-rem-art">' + roseSvg(26) + '</div>';
      return '<' + tag + ' class="' + cls + '"' + hrefAttr + '>' +
        art +
        '<div class="rm-rem-body">' +
          '<span class="rm-rem-kicker">' + esc(r.kicker || 'Reminder') + '</span>' +
          '<span class="rm-rem-title">' + esc(r.title || '') + '</span>' +
          '<span class="rm-rem-text">' + esc(r.text || '') + '</span>' +
        '</div>' +
        (r.watchHref ? '<span class="rm-rem-arrow" aria-hidden="true">&rarr;</span>' : '') +
      '</' + tag + '>';
    }).join('');
  }

  function renderStory(d) {
    var wrap = $('rm-story');
    if (!wrap) return;
    var cards = [];
    if (d.firstPlay && d.firstPlay.title) {
      cards.push('<div class="rm-card song">' +
        artImg(d.firstPlay.artUrl, 'rm-art', '&#9834;') +
        '<div class="rm-song-meta">' +
          '<div class="lbl">Your first play</div>' +
          '<div class="big" style="font-size:clamp(15px,1.6vw,20px)">' + esc(d.firstPlay.title) + '</div>' +
          '<div class="sub">' + esc(d.firstPlay.artist || '') + (d.firstPlay.atLabel ? ' &middot; ' + esc(d.firstPlay.atLabel) : '') + '</div>' +
        '</div>' +
      '</div>');
    }
    if (d.topSongAllTime && d.topSongAllTime.title) {
      cards.push('<div class="rm-card song">' +
        artImg(d.topSongAllTime.artUrl, 'rm-art', '&#9834;') +
        '<div class="rm-song-meta">' +
          '<div class="lbl">Top song so far</div>' +
          '<div class="big" style="font-size:clamp(15px,1.6vw,20px)">' + esc(d.topSongAllTime.title) + '</div>' +
          '<div class="sub">' + esc(d.topSongAllTime.artist || '') + ' &middot; ' + fmtNum(d.topSongAllTime.plays) + (Number(d.topSongAllTime.plays) === 1 ? ' play' : ' plays') + '</div>' +
        '</div>' +
      '</div>');
    }
    if (d.topArtistAllTime && d.topArtistAllTime.name) {
      cards.push('<div class="rm-card">' +
        '<div class="lbl">Top artist so far</div>' +
        '<div class="big pink">' + esc(d.topArtistAllTime.name) + '</div>' +
        '<div class="sub">' + fmtNum(d.topArtistAllTime.plays) + ' plays</div>' +
      '</div>');
    }
    if (d.bestDay) {
      var bd = d.bestDay;
      cards.push('<div class="rm-card">' +
        '<div class="lbl">Biggest day so far</div>' +
        '<div class="big">' + fmtNum(bd.plays) + ' songs</div>' +
        '<div class="sub">' + esc(bd.dateLabel || bd.date || '') + (bd.topSong && bd.topSong.title ? ' &middot; top song: <b>' + esc(bd.topSong.title) + '</b>' : '') + '</div>' +
      '</div>');
    }
    if (Number(d.streakDays) > 0) {
      cards.push('<div class="rm-card">' +
        '<div class="lbl">Listening streak</div>' +
        '<div class="big">' + fmtNum(d.streakDays) + ' ' + (Number(d.streakDays) === 1 ? 'day' : 'days') + '</div>' +
        '<div class="sub">in a row with music tracked</div>' +
      '</div>');
    }
    cards.push('<div class="rm-card">' +
      '<div class="lbl">Tracking since</div>' +
      '<div class="big" style="font-size:clamp(15px,1.6vw,20px)">' + esc(d.firstDateLabel || '') + '</div>' +
      '<div class="sub">Day ' + fmtNum(d.dayNumber) + ' &middot; ' + fmtNum(d.totalPlays) + ' songs &middot; ' + esc(fmtLongMinutes(d.totalSeconds)) + ' listened<br>The older your account gets, the more memories you unlock.</div>' +
    '</div>');
    wrap.innerHTML = cards.join('');
  }

  function renderThrowbacks(d) {
    var wrap = $('rm-throwbacks');
    var empty = $('rm-tb-empty');
    var hint = $('rm-tb-hint');
    if (!wrap) return;
    var items = [];
    (Array.isArray(d.onThisDay) ? d.onThisDay : []).forEach(function (o) {
      items.push({ label: o.label, tag: 'year', date: o.date, dateLabel: o.dateLabel, totalPlays: o.totalPlays, totalSeconds: o.totalSeconds, topSong: o.topSong, href: o.href });
    });
    (Array.isArray(d.throwbacks) ? d.throwbacks : []).forEach(function (t) {
      items.push({ label: t.label + ' today', tag: (Number(t.daysAgo) >= 365 ? 'year' : ''), date: t.date, dateLabel: t.dateLabel, totalPlays: t.totalPlays, totalSeconds: t.totalSeconds, topSong: t.topSong, href: t.href });
    });
    if (hint) hint.textContent = items.length ? items.length + (items.length === 1 ? ' memory' : ' memories') : (d.nextMemoryLabel || '');
    if (!items.length) {
      wrap.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        var emptyText = $('rm-tb-empty-text');
        if (emptyText && Number(d.nextMemoryDays) > 0) {
          emptyText.innerHTML = 'Your first throwback unlocks in <b>' + fmtNum(d.nextMemoryDays) + ' ' + (Number(d.nextMemoryDays) === 1 ? 'day.' : 'days.') + '</b> <strong>The longer your account ages, the more memories you get &mdash; come back in a week, a month, and a year.</strong>';
        }
      }
      return;
    }
    if (empty) empty.hidden = true;
    wrap.innerHTML = items.map(function (it) {
      var ts = it.topSong;
      var songLine = ts && ts.title
        ? 'Top song: <b>' + esc(ts.title) + '</b>' + (ts.artist ? ' by ' + esc(ts.artist) : '') + (ts.plays ? ' &middot; ' + fmtNum(ts.plays) + (Number(ts.plays) === 1 ? ' play' : ' plays') : '')
        : 'A day in your listening history.';
      return '<article class="rm-tb">' +
        '<div class="rm-tb-head"><span class="rm-tb-tag ' + it.tag + '">' + esc(it.label) + '</span><span class="rm-tb-date">' + esc(it.dateLabel || it.date || '') + '</span></div>' +
        '<div class="rm-tb-nums">' +
          '<div><b>' + fmtNum(it.totalPlays) + '</b><span>songs</span></div>' +
          '<div><b>' + fmtNum(Math.round((Number(it.totalSeconds) || 0) / 60)) + '</b><span>minutes</span></div>' +
        '</div>' +
        '<div class="rm-tb-song">' + songLine + '</div>' +
        (it.href ? '<a class="rm-watch" href="' + esc(it.href) + '">&#9654; Watch this rewind</a>' : '') +
      '</article>';
    }).join('');
  }

  async function load() {
    try {
      var res = await fetch(API + '?ts=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var d = await res.json();
      renderPills(d);
      renderReminders(d);
      renderStory(d);
      renderThrowbacks(d);
    } catch (e) {
      var wrap = $('rm-reminders');
      if (wrap) wrap.innerHTML = '<div class="rm-error">Could not load your Rose Rewind memories. Check that the local server is running, then reload this page.</div>';
    }
  }

  load();
  if (!SNAPSHOT) setInterval(load, 30000);
})();
