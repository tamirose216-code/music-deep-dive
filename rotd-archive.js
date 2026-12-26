/* ROSE ReWIND — ROTD Archive: every saved day's ReWIND of the Day. */
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var SNAPSHOT = window.ROSE_REWIND_ROTD_SNAPSHOT === true;
  var API = SNAPSHOT ? 'rotd-archive.json' : '/rotd-archive';
  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function fmtNum(n) { return (Number(n) || 0).toLocaleString('en-US'); }

  function parseDayKey(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function dayKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function weekStart(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - x.getDay());
    return x;
  }
  function shortDate(d) {
    try { return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); } catch (e) { return ''; }
  }
  function weekLabel(start) {
    var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return 'Week of ' + shortDate(start) + ' \u2013 ' + shortDate(end);
  }

  function cardHtml(d) {
    var isToday = d.isToday === true;
    var isYesterday = d.isYesterday === true && !isToday;
    var tag = isToday ? 'Today' : (isYesterday ? 'Yesterday' : 'ROTD');
    var cls = 'ra-card' + (isToday ? ' today' : (isYesterday ? ' yesterday' : ''));
    var ts = d.topSong;
    var ta = d.topArtist;
    var tg = d.topGenre;
    var minutes = Math.round((Number(d.totalSeconds) || 0) / 60);
    var hi = [];
    if (ts && ts.title) {
      hi.push('<div class="ra-hi"><span class="lbl">Top song</span><span class="val">' + esc(ts.title) + '</span><span class="sub">' + esc(ts.artist || '') + ' \u00b7 ' + fmtNum(ts.plays) + ' ' + (Number(ts.plays) === 1 ? 'play' : 'plays') + '</span></div>');
    }
    if (ta && ta.name) {
      hi.push('<div class="ra-hi"><span class="lbl">Top artist</span><span class="val">' + esc(ta.name) + '</span><span class="sub">' + fmtNum(ta.plays) + ' plays</span></div>');
    }
    if (tg && tg.name) {
      hi.push('<div class="ra-hi"><span class="lbl">Top genre</span><span class="val">' + esc(tg.name) + '</span><span class="sub">' + fmtNum(tg.sharePct) + '% of the day</span></div>');
    }
    if (!hi.length) {
      hi.push('<div class="ra-hi"><span class="lbl">Rewind</span><span class="val">' + esc(d.dateLabel || d.date || '') + '</span></div>');
    }
    return '<article class="' + cls + '">' +
      '<div class="ra-card-head"><span class="ra-tag">' + tag + '</span><span class="ra-date">' + esc(d.dateLabel || d.date || '') + '</span></div>' +
      '<div class="ra-stats">' +
        '<div><b>' + fmtNum(d.totalPlays) + '</b><span>songs</span></div>' +
        '<div><b>' + fmtNum(minutes) + '</b><span>minutes</span></div>' +
        '<div><b>' + fmtNum(d.uniqueArtists) + '</b><span>artists</span></div>' +
      '</div>' +
      '<div class="ra-highlights">' + hi.join('') + '</div>' +
      '<a class="ra-watch" href="rotd.html?date=' + encodeURIComponent(d.date || '') + '">\u25b6 Watch this rewind</a>' +
    '</article>';
  }

  function groupWeeks(list) {
    var currentKey = dayKey(weekStart(new Date()));
    var map = {};
    var keys = [];
    list.forEach(function (d) {
      var dt = parseDayKey(d.date);
      if (!dt) return;
      var wk = dayKey(weekStart(dt));
      if (!map[wk]) { map[wk] = { key: wk, start: weekStart(dt), days: [] }; keys.push(wk); }
      map[wk].days.push(d);
    });
    keys.sort().reverse();
    var current = map[currentKey] ? map[currentKey].days : [];
    var past = keys.filter(function (k) { return k !== currentKey; }).map(function (k) { return map[k]; });
    return { current: current, past: past };
  }

  function render(days) {
    var list = (Array.isArray(days) ? days : []).filter(function (d) { return d && (Number(d.totalPlays) || 0) > 0; });
    list.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    var wrap = $('ra-days');
    var weeksEl = $('ra-weeks');
    var empty = $('ra-empty');
    if (!list.length) {
      wrap.innerHTML = '';
      if (weeksEl) { weeksEl.innerHTML = ''; weeksEl.hidden = true; }
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    var groups = groupWeeks(list);
    wrap.innerHTML = groups.current.map(cardHtml).join('');
    if (weeksEl) {
      weeksEl.innerHTML = groups.past.map(function (g) {
        var plays = g.days.reduce(function (sum, d) { return sum + (Number(d.totalPlays) || 0); }, 0);
        return '<details class="ra-week">' +
          '<summary>' +
            '<span class="ra-week-name">' + esc(weekLabel(g.start)) + '</span>' +
            '<span class="ra-week-meta">' + g.days.length + ' ' + (g.days.length === 1 ? 'day' : 'days') + ' \u00b7 ' + fmtNum(plays) + ' songs</span>' +
            '<span class="ra-week-caret" aria-hidden="true"></span>' +
          '</summary>' +
          '<div class="ra-grid">' + g.days.map(cardHtml).join('') + '</div>' +
        '</details>';
      }).join('');
      weeksEl.hidden = !groups.past.length;
    }
  }

  async function load() {
    try {
      var res = await fetch(API + '?ts=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var json = await res.json();
      var days = Array.isArray(json) ? json : (json.days || []);
      render(days);
    } catch (e) {
      $('ra-days').innerHTML = '';
      var empty = $('ra-empty');
      empty.innerHTML = '<b>Could not load the archive</b>Check that the local ROSE ReWIND server is running, then reload this page.';
      empty.hidden = false;
    }
  }

  load();
  if (!SNAPSHOT) setInterval(load, 30000);
})();
