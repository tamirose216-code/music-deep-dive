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

  function render(days) {
    var list = (Array.isArray(days) ? days : []).filter(function (d) { return d && (Number(d.totalPlays) || 0) > 0; });
    list.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    var wrap = $('ra-days');
    var empty = $('ra-empty');
    if (!list.length) {
      wrap.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    wrap.innerHTML = list.map(function (d) {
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
        hi.push('<div class="ra-hi"><span class="lbl">Top song</span><span class="val">' + esc(ts.title) + '</span><span class="sub">' + esc(ts.artist || '') + ' · ' + fmtNum(ts.plays) + ' ' + (Number(ts.plays) === 1 ? 'play' : 'plays') + '</span></div>');
      }
      if (ta && ta.name) {
        hi.push('<div class="ra-hi"><span class="lbl">Top artist</span><span class="val">' + esc(ta.name) + '</span><span class="sub">' + fmtNum(ta.plays) + ' plays</span></div>');
      }
      if (tg && tg.name) {
        hi.push('<div class="ra-hi"><span class="lbl">Top genre</span><span class="val">' + esc(tg.name) + '</span><span class="sub">' + fmtNum(tg.sharePct) + '% of the day</span></div>');
      }
      if (!hi.length) {
        hi.push('<div class="ra-hi"><span class="lbl">ReWIND</span><span class="val">' + esc(d.dateLabel || d.date || '') + '</span></div>');
      }
      return '<article class="' + cls + '">' +
        '<div class="ra-card-head"><span class="ra-tag">' + tag + '</span><span class="ra-date">' + esc(d.dateLabel || d.date || '') + '</span></div>' +
        '<div class="ra-stats">' +
          '<div><b>' + fmtNum(d.totalPlays) + '</b><span>songs</span></div>' +
          '<div><b>' + fmtNum(minutes) + '</b><span>minutes</span></div>' +
          '<div><b>' + fmtNum(d.uniqueArtists) + '</b><span>artists</span></div>' +
        '</div>' +
        '<div class="ra-highlights">' + hi.join('') + '</div>' +
        '<a class="ra-watch" href="rotd.html?date=' + encodeURIComponent(d.date || '') + '">▶ Watch this rewind</a>' +
      '</article>';
    }).join('');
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
