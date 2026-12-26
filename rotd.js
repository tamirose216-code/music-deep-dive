/* ROSE REWIND - ReWIND of the Day (ROTD) slideshow widget.
   Cycles through today's listening recap: cover, day vs day, top song, top 5 artists,
   top genre + album, top 5 songs, listening clock, day's vibe, and outro.
   Works as an OBS browser source or a standalone page. */
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var DEMO = params.get('demo') === '1' || params.get('demo') === 'true';
  var SNAPSHOT = window.ROSE_REWIND_ROTD_SNAPSHOT === true && !DEMO;
  var CLEAN = params.get('clean') === '1';
  var BOX_MODE = params.get('box') === '1';
  var TRIGGER_MODE = !DEMO && !SNAPSHOT && (params.get('trigger') === '1' || (CLEAN && params.get('autoplay') !== '1'));
  var TRIGGER_DELAY_MS = 2000;
  var TRIGGER_POLL_MS = 400;
  var DATE_PARAM = params.get('date') || '';
  var OWNER = params.get('owner') || (typeof window.ROSE_REWIND_OWNER_NAME === 'string' && window.ROSE_REWIND_OWNER_NAME.trim()) || 'Tami';
  var API = params.get('api') || (SNAPSHOT ? 'rotd.json' : '/rotd');
  var rawInterval = parseInt(params.get('interval'), 10);
  var urlInterval = (isFinite(rawInterval) && rawInterval >= 1500) ? Math.min(60000, rawInterval) : 0;
  var SPEED_KEY = 'roseRewindSlideSpeed';
  function savedInterval() { try { var sv = parseInt(localStorage.getItem(SPEED_KEY), 10); return (isFinite(sv) && sv >= 1500 && sv <= 60000) ? sv : 0; } catch (e) { return 0; } }
  var INTERVAL = urlInterval || savedInterval() || 7000;
  var rawSlide = parseInt(params.get('slide'), 10);
  var REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var $ = function (id) { return document.getElementById(id); };
  var stage = $('rotd-slides');
  var dotsEl = $('rotd-dots');
  var dateEl = $('rotd-date');
  var progressFill = $('rotd-progress-fill');
  var pauseBtn = $('rotd-pause');
  var modeEl = $('rotd-mode');
  var speedEl = $('rotd-speed');
  var glowEl = $('rotd-glow');

  var slides = [];
  var current = 0;
  var timer = 0;
  var paused = false;
  var data = null;
  var factStats = null;
  var factStatsAt = 0;
  var lastSig = '';
  var triggerPlaying = false;
  var triggerLoading = false;
  var triggerDelayTimer = 0;
  var triggerPollBusy = false;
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
  function fmtTrackDuration(sec) {
    var s = Math.round(Number(sec) || 0);
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function hourShort(h) {
    if (h === 0) return '12a';
    if (h < 12) return h + 'a';
    if (h === 12) return '12p';
    return (h - 12) + 'p';
  }
  function art(url, cls) {
    var img = url ? '<img src="' + esc(url) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' : '';
    return '<div class="' + cls + '">' + img + '</div>';
  }
  function signed(n) {
    var v = Number(n) || 0;
    return (v > 0 ? '+' : '') + fmtNum(v);
  }
  function vibeLabel(d) {
    var plays = Number(d.totalPlays) || 0;
    var ts = d.topSong;
    var tg = d.topGenre;
    var bh = Number(d.busiestHour);
    var artists = Number(d.uniqueArtists) || 0;
    if (ts && Number(ts.plays) >= 3 && plays > 0 && Number(ts.plays) / plays >= 0.05) return 'On Repeat';
    if (bh >= 21 || (bh >= 0 && bh <= 3 && d.busiestHourLabel)) return 'Night Owl';
    if (tg && Number(tg.sharePct) >= 50) return 'Creature of Habit';
    if (artists >= 30 || (tg && Number(tg.sharePct) < 20 && artists > 15)) return 'Genre Hopper';
    if (bh >= 4 && bh <= 8 && d.busiestHourLabel) return 'Early Bird';
    return 'Daily Mixer';
  }

  function buildDemoData() {
    var now = new Date();
    var weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
    var dateLabel = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    var looteArt = 'https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/93/79/ca/9379cafb-2eb6-0f2b-2337-167551c00960/19UMGIM49896.rgb.jpg/300x300bb.jpg';
    return {
      date: now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0'),
      dateLabel: dateLabel,
      weekday: weekday,
      totalPlays: 42,
      totalSeconds: 8280,
      minutes: 138,
      uniqueArtists: 27,
      uniqueSongs: 36,
      topSong: { title: "She's All Yours", artist: 'Loote', album: 'lost - EP', artUrl: looteArt, plays: 6, seconds: 1240 },
      topArtist: { name: 'Loote', plays: 12, seconds: 2810 },
      topGenre: { name: 'Pop', plays: 27, seconds: 5310, sharePct: 64 },
      topAlbum: { album: 'High Without Your Love', artist: 'Loote', artUrl: '', plays: 8, seconds: 1620 },
      topSongs: [
        { title: "She's All Yours", artist: 'Loote', album: 'lost - EP', artUrl: looteArt, plays: 6, seconds: 1240 },
        { title: 'High Without Your Love', artist: 'Loote', album: 'High Without Your Love', artUrl: '', plays: 5, seconds: 980 },
        { title: 'Espresso', artist: 'Sabrina Carpenter', album: "Short n' Sweet", artUrl: '', plays: 4, seconds: 700 },
        { title: 'Cruel Summer', artist: 'Taylor Swift', album: 'Lover', artUrl: '', plays: 3, seconds: 560 },
        { title: 'Feather', artist: 'Sabrina Carpenter', album: "Emails I Can't Send", artUrl: '', plays: 3, seconds: 510 }
      ],
      topArtists: [
        { name: 'Loote', plays: 12, seconds: 2810 },
        { name: 'Taylor Swift', plays: 8, seconds: 1930 },
        { name: 'Sabrina Carpenter', plays: 6, seconds: 1050 },
        { name: 'Dua Lipa', plays: 4, seconds: 820 },
        { name: 'Chappell Roan', plays: 3, seconds: 610 }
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
      prevDayPlays: 35,
      prevDaySeconds: 6900,
      hourly: [0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 2, 1, 2, 3, 1, 0, 2, 4, 5, 9, 4, 3, 1],
      genresTouched: 6,
      longestTrack: { title: 'High Without Your Love', artist: 'Loote', durationSec: 214 },
      allTimePlays: 1284
    };
  }

  function buildFactSlide() {
    var mf = window.RoseRewindMusicFacts;
    if (!mf || !factStats) return '';
    var facts = mf.buildFacts(factStats, OWNER);
    if (!facts.length) return '';
    var fact = mf.pickFact(facts, mf.dayKey(new Date()));
    if (!fact) return '';
    return '<div class="rotd-slide rotd-slide-fotd">' +
      '<div class="rt-kicker">Fact of the Day · FOTD</div>' +
      '<div class="rt-fotd-rose" aria-hidden="true">' +
        '<span class="rt-fotd-spark s1">✦</span>' +
        '<span class="rt-fotd-spark s2">✦</span>' +
        '<span class="rt-fotd-spark s3">✦</span>' +
        '<span class="rt-fotd-spark s4">✦</span>' +
        '<span class="rt-fotd-spark s5">✦</span>' +
        '<svg viewBox="0 0 24 24" class="rt-fotd-rose-svg">' +
          '<defs><linearGradient id="rt-fotd-rose-grad" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#ff8bd4"/><stop offset="0.5" stop-color="#c9b6ff"/><stop offset="1" stop-color="#62ecff"/>' +
          '</linearGradient></defs>' +
          '<path fill="url(#rt-fotd-rose-grad)" d="m17.988 5.141l.002.001l-.435 3.04l-.106.55a5.65 5.65 0 0 1-3.406 3.883c-.451.176-.572.186-1.043.295v2.366c.83-.579 1.697-1.045 2.66-1.367c.376-.126.782-.245 1.183-.235c.417.011.81.195 1.027.565c.559.951-.544 1.872-1.188 2.389l-.821.598A9.2 9.2 0 0 1 13 18.461V21c-.047.822-.946 1.326-1.626.781c-.245-.197-.357-.473-.374-.781v-.761l-.224-.429c-.249-.457-.516-.849-.895-1.204a4.47 4.47 0 0 1-2.827-.2c-1.299-.547-3.026-2.624-2.169-4.107c.849-1.471 3.522-1.022 4.64-.173c.673.51 1.152 1.199 1.475 1.97V12.91c-.471-.109-.593-.119-1.043-.295c-1.923-.752-3.174-2.421-3.513-4.433l-.434-3.04a2.43 2.43 0 0 1 1.471-2.583c1.171-.501 2.512-.271 3.714-.038a6 6 0 0 1 1.618-.527c1.799-.308 4.889.132 5.195 2.391c.044.329.014.424-.02.756"/>' +
          '<path class="rt-fotd-chase glow" pathLength="100" d="m17.988 5.141l.002.001l-.435 3.04l-.106.55a5.65 5.65 0 0 1-3.406 3.883c-.451.176-.572.186-1.043.295v2.366c.83-.579 1.697-1.045 2.66-1.367c.376-.126.782-.245 1.183-.235c.417.011.81.195 1.027.565c.559.951-.544 1.872-1.188 2.389l-.821.598A9.2 9.2 0 0 1 13 18.461V21c-.047.822-.946 1.326-1.626.781c-.245-.197-.357-.473-.374-.781v-.761l-.224-.429c-.249-.457-.516-.849-.895-1.204a4.47 4.47 0 0 1-2.827-.2c-1.299-.547-3.026-2.624-2.169-4.107c.849-1.471 3.522-1.022 4.64-.173c.673.51 1.152 1.199 1.475 1.97V12.91c-.471-.109-.593-.119-1.043-.295c-1.923-.752-3.174-2.421-3.513-4.433l-.434-3.04a2.43 2.43 0 0 1 1.471-2.583c1.171-.501 2.512-.271 3.714-.038a6 6 0 0 1 1.618-.527c1.799-.308 4.889.132 5.195 2.391c.044.329.014.424-.02.756"/>' +
          '<path class="rt-fotd-chase c1" pathLength="100" d="m17.988 5.141l.002.001l-.435 3.04l-.106.55a5.65 5.65 0 0 1-3.406 3.883c-.451.176-.572.186-1.043.295v2.366c.83-.579 1.697-1.045 2.66-1.367c.376-.126.782-.245 1.183-.235c.417.011.81.195 1.027.565c.559.951-.544 1.872-1.188 2.389l-.821.598A9.2 9.2 0 0 1 13 18.461V21c-.047.822-.946 1.326-1.626.781c-.245-.197-.357-.473-.374-.781v-.761l-.224-.429c-.249-.457-.516-.849-.895-1.204a4.47 4.47 0 0 1-2.827-.2c-1.299-.547-3.026-2.624-2.169-4.107c.849-1.471 3.522-1.022 4.64-.173c.673.51 1.152 1.199 1.475 1.97V12.91c-.471-.109-.593-.119-1.043-.295c-1.923-.752-3.174-2.421-3.513-4.433l-.434-3.04a2.43 2.43 0 0 1 1.471-2.583c1.171-.501 2.512-.271 3.714-.038a6 6 0 0 1 1.618-.527c1.799-.308 4.889.132 5.195 2.391c.044.329.014.424-.02.756"/>' +
          '<path class="rt-fotd-chase c2" pathLength="100" d="m17.988 5.141l.002.001l-.435 3.04l-.106.55a5.65 5.65 0 0 1-3.406 3.883c-.451.176-.572.186-1.043.295v2.366c.83-.579 1.697-1.045 2.66-1.367c.376-.126.782-.245 1.183-.235c.417.011.81.195 1.027.565c.559.951-.544 1.872-1.188 2.389l-.821.598A9.2 9.2 0 0 1 13 18.461V21c-.047.822-.946 1.326-1.626.781c-.245-.197-.357-.473-.374-.781v-.761l-.224-.429c-.249-.457-.516-.849-.895-1.204a4.47 4.47 0 0 1-2.827-.2c-1.299-.547-3.026-2.624-2.169-4.107c.849-1.471 3.522-1.022 4.64-.173c.673.51 1.152 1.199 1.475 1.97V12.91c-.471-.109-.593-.119-1.043-.295c-1.923-.752-3.174-2.421-3.513-4.433l-.434-3.04a2.43 2.43 0 0 1 1.471-2.583c1.171-.501 2.512-.271 3.714-.038a6 6 0 0 1 1.618-.527c1.799-.308 4.889.132 5.195 2.391c.044.329.014.424-.02.756"/>' +
          '<path class="rt-fotd-chase c3" pathLength="100" d="m17.988 5.141l.002.001l-.435 3.04l-.106.55a5.65 5.65 0 0 1-3.406 3.883c-.451.176-.572.186-1.043.295v2.366c.83-.579 1.697-1.045 2.66-1.367c.376-.126.782-.245 1.183-.235c.417.011.81.195 1.027.565c.559.951-.544 1.872-1.188 2.389l-.821.598A9.2 9.2 0 0 1 13 18.461V21c-.047.822-.946 1.326-1.626.781c-.245-.197-.357-.473-.374-.781v-.761l-.224-.429c-.249-.457-.516-.849-.895-1.204a4.47 4.47 0 0 1-2.827-.2c-1.299-.547-3.026-2.624-2.169-4.107c.849-1.471 3.522-1.022 4.64-.173c.673.51 1.152 1.199 1.475 1.97V12.91c-.471-.109-.593-.119-1.043-.295c-1.923-.752-3.174-2.421-3.513-4.433l-.434-3.04a2.43 2.43 0 0 1 1.471-2.583c1.171-.501 2.512-.271 3.714-.038a6 6 0 0 1 1.618-.527c1.799-.308 4.889.132 5.195 2.391c.044.329.014.424-.02.756"/>' +
        '</svg>' +
      '</div>' +
      '<div class="rt-fact-badge" aria-hidden="true">FOTD</div>' +
      '<h2 class="rt-fact-heading">Did you know?</h2>' +
      '<blockquote class="rt-fact-quote">' + fact + '</blockquote>' +
    '</div>';
  }

  function buildSlides(d, factSlide) {
    var out = [];
    var owner = OWNER;
    var plays = Number(d.totalPlays) || 0;
    var minutes = fmtMinutes(d.totalSeconds);
    var longMinutes = fmtLongMinutes(d.totalSeconds);
    var weekday = d.weekday || '';
    var dateLabel = d.dateLabel || '';
    var ts = d.topSong;
    var ta = d.topArtist;
    var tg = d.topGenre;
    var tal = d.topAlbum;

    if (plays <= 0) {
      var emptyHeading = d.isToday === false ? 'No music on this day' : 'No music yet today';
      var emptySub = d.isToday === false ? 'There were no tracked plays on this day — check the archive for another rewind.' : 'Press play in your music app and check back — today\'s rewind will show up here.';
      out.push(
        '<div class="rotd-slide">' +
          '<div class="rt-cover-badge">ROTD</div>' +
          '<div class="rt-cover-name">' + esc(owner) + '\'s ' + (d.isYesterday ? "RƎWIND of the Day \u00b7 Yesterday" : 'RƎWIND of the Day') + '</div>' +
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
        '<div class="rt-cover-name">' + esc(owner) + '\'s ' + (d.isYesterday ? "RƎWIND of the Day \u00b7 Yesterday" : 'RƎWIND of the Day') + '</div>' +
        '<h1 class="rt-huge rt-grad">' + esc(weekday || 'Today') + ' in Music</h1>' +
        '<p class="rt-sub">' + esc(dateLabel) + '</p>' +
        '<div class="rt-chips">' +
          '<span class="rt-chip"><b class="rt-count" data-count="' + plays + '">' + fmtNum(plays) + '</b> songs</span>' +
          '<span class="rt-chip"><b>' + esc(longMinutes) + '</b> listened</span>' +
          '<span class="rt-chip pink"><b class="rt-count" data-count="' + (Number(d.uniqueArtists) || 0) + '">' + fmtNum(d.uniqueArtists) + '</b> artists</span>' +
        '</div>' +
      '</div>'
    );

    // 2 — Day vs Day (today vs the day before)
    var prevPlays = Number(d.prevDayPlays) || 0;
    var prevSeconds = Number(d.prevDaySeconds) || 0;
    var curSeconds = Number(d.totalSeconds) || 0;
    var hasPrev = prevPlays > 0 || prevSeconds > 0;
    var prevWord = d.isToday ? 'yesterday' : 'the day before';
    var songDelta = plays - prevPlays;
    var minDelta = Math.round(curSeconds / 60) - Math.round(prevSeconds / 60);
    var maxPlays = Math.max(plays, prevPlays, 1);
    var maxSecs = Math.max(curSeconds, prevSeconds, 1);
    var curMin = Math.round(curSeconds / 60);
    var prevMin = Math.round(prevSeconds / 60);
    var pctCurPlays = Math.max(4, Math.round(100 * plays / maxPlays));
    var pctPrevPlays = hasPrev ? Math.max(prevPlays > 0 ? 4 : 0, Math.round(100 * prevPlays / maxPlays)) : 0;
    var pctCurMins = Math.max(4, Math.round(100 * curSeconds / maxSecs));
    var pctPrevMins = hasPrev ? Math.max(prevSeconds > 0 ? 4 : 0, Math.round(100 * prevSeconds / maxSecs)) : 0;
    var deltaClass = function (v) { return v > 0 ? 'up' : (v < 0 ? 'down' : 'flat'); };
    var vsHead = hasPrev
      ? 'vs ' + prevWord
      : 'No plays recorded ' + prevWord;
    out.push(
      '<div class="rotd-slide">' +
        '<div class="rt-kicker">Day vs Day</div>' +
        '<h2 class="rt-big rt-grad">' + (hasPrev ? signed(songDelta) + ' songs' : fmtNum(plays) + ' songs') + '</h2>' +
        '<p class="rt-sub-soft">' + esc(vsHead) + (hasPrev ? ' · ' + (minDelta === 0 ? 'same listening time' : signed(minDelta) + ' min') : '') + '</p>' +
        '<div class="rt-compare">' +
          '<div class="rt-cmp-row">' +
            '<div class="rt-cmp-head"><span>Songs</span>' + (hasPrev ? '<span class="rt-cmp-delta ' + deltaClass(songDelta) + '">' + signed(songDelta) + '</span>' : '') + '</div>' +
            '<div class="rt-cmp-line"><span class="rt-cmp-name">This day</span><div class="rt-cmp-track"><div class="rt-bar-fill" style="--w:' + pctCurPlays + '%;--d:0.05s"></div></div><b class="rt-cmp-num rt-count" data-count="' + plays + '">' + fmtNum(plays) + '</b></div>' +
            (hasPrev ? '<div class="rt-cmp-line prev"><span class="rt-cmp-name">' + (d.isToday ? 'Yesterday' : 'Day before') + '</span><div class="rt-cmp-track"><div class="rt-bar-fill pink" style="--w:' + pctPrevPlays + '%;--d:0.18s"></div></div><b class="rt-cmp-num">' + fmtNum(prevPlays) + '</b></div>' : '') +
          '</div>' +
          '<div class="rt-cmp-row">' +
            '<div class="rt-cmp-head"><span>Minutes</span>' + (hasPrev ? '<span class="rt-cmp-delta ' + deltaClass(minDelta) + '">' + signed(minDelta) + '</span>' : '') + '</div>' +
            '<div class="rt-cmp-line"><span class="rt-cmp-name">This day</span><div class="rt-cmp-track"><div class="rt-bar-fill" style="--w:' + pctCurMins + '%;--d:0.1s"></div></div><b class="rt-cmp-num rt-count" data-count="' + curMin + '">' + fmtNum(curMin) + '</b></div>' +
            (hasPrev ? '<div class="rt-cmp-line prev"><span class="rt-cmp-name">' + (d.isToday ? 'Yesterday' : 'Day before') + '</span><div class="rt-cmp-track"><div class="rt-bar-fill pink" style="--w:' + pctPrevMins + '%;--d:0.24s"></div></div><b class="rt-cmp-num">' + fmtNum(prevMin) + '</b></div>' : '') +
          '</div>' +
        '</div>' +
      '</div>'
    );

    // 3 — Top Song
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
              '<div class="rt-plays-pill"><b class="rt-count" data-count="' + (Number(ts.plays) || 0) + '">' + fmtNum(ts.plays) + '</b> ' + (Number(ts.plays) === 1 ? 'play' : 'plays') + ' today</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    // 4 — Top Artist + Top 5 artists bar chart
    if (ta && ta.name) {
      var allArtists = (Array.isArray(d.topArtists) ? d.topArtists : []).slice(0, 5);
      var maxArtistPlays = 1;
      allArtists.forEach(function (a) { if (Number(a.plays) > maxArtistPlays) maxArtistPlays = Number(a.plays); });
      var artistRows = allArtists.map(function (a, i) {
        var w = Math.max(4, Math.round(100 * (Number(a.plays) || 0) / maxArtistPlays));
        return '<div class="rt-rank-row' + (i === 0 ? ' top' : '') + '">' +
          '<span class="rt-rank-num">' + (i + 1) + '</span>' +
          '<span class="rt-rank-name">' + esc(a.name) + '</span>' +
          '<div class="rt-rank-track"><div class="rt-bar-fill" style="--w:' + w + '%;--d:' + (i * 0.09 + 0.05).toFixed(2) + 's"></div></div>' +
          '<span class="rt-rank-val">' + fmtNum(a.plays) + ' plays</span>' +
        '</div>';
      }).join('');
      out.push(
        '<div class="rotd-slide">' +
          '<div class="rt-kicker">Top Artist Today</div>' +
          '<h2 class="rt-big rt-grad">' + esc(ta.name) + '</h2>' +
          '<div class="rt-chips">' +
            '<span class="rt-chip pink"><b class="rt-count" data-count="' + (Number(ta.plays) || 0) + '">' + fmtNum(ta.plays) + '</b> plays</span>' +
            '<span class="rt-chip"><b>' + esc(fmtLongMinutes(ta.seconds)) + '</b> listened</span>' +
          '</div>' +
          (artistRows ? '<div class="rt-rank-list">' + artistRows + '</div>' : '') +
        '</div>'
      );
    }

    // 5 — Top Genre + Top Album
    if (tg || tal) {
      var cells = '';
      if (tg) {
        var otherGenres = (Array.isArray(d.topGenres) ? d.topGenres : []).slice(1, 3);
        var genreChips = otherGenres.map(function (g) {
          return '<span class="rt-chip"><b>' + esc(g.name) + '</b> ' + fmtNum(g.plays) + '</span>';
        }).join('');
        var shareW = Math.max(4, Math.min(100, Number(tg.sharePct) || 0));
        cells +=
          '<div class="rt-duo-cell">' +
            '<div class="rt-kicker">Top Genre</div>' +
            '<h2 class="rt-big rt-grad">' + esc(tg.name) + '</h2>' +
            '<p class="rt-sub-soft">' + fmtNum(tg.sharePct) + '% of today\'s plays · ' + fmtNum(tg.plays) + ' plays</p>' +
            '<div class="rt-share-track"><div class="rt-bar-fill" style="--w:' + shareW + '%;--d:0.12s"></div></div>' +
            (genreChips ? '<div class="rt-genres-row">' + genreChips + '</div>' : '') +
          '</div>';
      }
      if (tal) {
        cells +=
          '<div class="rt-duo-cell">' +
            '<div class="rt-kicker">Top Album</div>' +
            art(tal.artUrl, 'rt-art rt-album-art') +
            '<h3 class="rt-big rt-grad" style="font-size:clamp(22px,3vw,46px);max-width:100%">' + esc(tal.album) + '</h3>' +
            '<p class="rt-sub-soft rt-album-meta">' + esc(tal.artist || '') + ' · ' + fmtNum(tal.plays) + ' plays</p>' +
          '</div>';
      }
      out.push(
        '<div class="rotd-slide">' +
          '<div class="rt-kicker">Today\'s Favorites</div>' +
          '<div class="rt-duo">' + cells + '</div>' +
        '</div>'
      );
    }

    // 6 — Top 5 Songs
    var top5 = (Array.isArray(d.topSongs) ? d.topSongs : []).slice(0, 5);
    if (top5.length) {
      var rows = top5.map(function (s, i) {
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
          '<div class="rt-kicker">Today\'s Top ' + top5.length + ((top5.length === 1) ? ' Song' : ' Songs') + '</div>' +
          '<div class="rt-top3">' + rows + '</div>' +
        '</div>'
      );
    }

    // 7 — Listening Clock
    var hourly = Array.isArray(d.hourly) && d.hourly.length === 24 ? d.hourly.map(function (v) { return Number(v) || 0; }) : [];
    var hourTotal = 0;
    hourly.forEach(function (v) { hourTotal += v; });
    if (hourly.length === 24 && hourTotal > 0) {
      var maxH = Math.max.apply(null, hourly) || 1;
      var peakH = Number(d.busiestHour);
      var clockBars = hourly.map(function (v, h) {
        var pct = v > 0 ? Math.max(6, Math.round(100 * v / maxH)) : 0;
        var cls = 'rt-clock-col' + (h === peakH ? ' peak' : '');
        var lbl = (h % 3 === 0) ? hourShort(h) : '';
        return '<div class="' + cls + '" title="' + hourShort(h) + ': ' + v + ' plays">' +
          '<div class="rt-clock-bar-wrap"><div class="rt-clock-bar" style="--h:' + pct + '%;--d:' + (h * 0.02).toFixed(2) + 's"></div></div>' +
          '<span class="rt-clock-lbl">' + lbl + '</span>' +
        '</div>';
      }).join('');
      var clockChips = '';
      if (d.busiestHourLabel) clockChips += '<span class="rt-chip pink"><b>' + esc(d.busiestHourLabel) + '</b> peak' + (d.busiestHourPlays ? ' · ' + fmtNum(d.busiestHourPlays) + ' plays' : '') + '</span>';
      if (d.firstPlayAt) clockChips += '<span class="rt-chip"><b>' + esc(d.firstPlayAt) + '</b> first play</span>';
      if (d.lastPlayAt) clockChips += '<span class="rt-chip"><b>' + esc(d.lastPlayAt) + '</b> last play</span>';
      out.push(
        '<div class="rotd-slide">' +
          '<div class="rt-kicker">Listening Clock</div>' +
          '<div class="rt-clock" role="img" aria-label="Plays by hour of day">' + clockBars + '</div>' +
          '<div class="rt-chips">' + clockChips + '</div>' +
        '</div>'
      );
    }

    // 8 — Day's Vibe / Superlatives
    var vibe = vibeLabel(d);
    var sup = [];
    if (ts && ts.title) sup.push({ lbl: 'Most replayed', val: ts.title, sub: fmtNum(ts.plays) + (Number(ts.plays) === 1 ? ' play' : ' plays') });
    if (d.longestTrack && d.longestTrack.title) sup.push({ lbl: 'Longest track', val: d.longestTrack.title, sub: fmtTrackDuration(d.longestTrack.durationSec) + (d.longestTrack.artist ? ' · ' + d.longestTrack.artist : '') });
    if (Number(d.genresTouched) > 0) sup.push({ lbl: 'Genres touched', val: fmtNum(d.genresTouched), sub: 'in one day' });
    var sample = Number(d.recentSampleCount) || 0;
    var liveSum = (Number(d.livePlays) || 0) + (Number(d.offstreamPlays) || 0);
    if (sample > 0 && liveSum > 0) {
      var livePct = Math.round(100 * (Number(d.livePlays) || 0) / liveSum);
      sup.push({ lbl: 'On stream', val: livePct + '%', sub: fmtNum(d.livePlays) + ' of ' + fmtNum(sample) + ' sampled plays' });
    }
    if (sup.length) {
      var supCards = sup.map(function (c) {
        return '<div class="rt-num-card small rt-vibe-card"><span class="lbl">' + esc(c.lbl) + '</span><span class="val rt-vibe-val">' + esc(c.val) + '</span><span class="rt-vibe-sub">' + esc(c.sub) + '</span></div>';
      }).join('');
      out.push(
        '<div class="rotd-slide">' +
          '<div class="rt-kicker">The Day\'s Vibe</div>' +
          '<h2 class="rt-big rt-grad">' + esc(vibe) + '</h2>' +
          '<p class="rt-sub-soft">' + esc(owner) + '\'s listening personality for ' + (d.isToday ? 'today' : esc(dateLabel)) + '</p>' +
          '<div class="rt-vibe-grid">' + supCards + '</div>' +
        '</div>'
      );
    }

    // 9 — Outro
    out.push(
      '<div class="rotd-slide">' +
        '<div class="rt-cover-badge outro" aria-hidden="true">♪</div>' +
        '<div class="rt-cover-name">ROSE RƎWIND · ROTD</div>' +
        '<h2 class="rt-big rt-grad">' + (d.isYesterday ? 'That was ' : 'That\'s ') + esc(owner) + '\'s RƎWIND of the Day!</h2>' +
        '<p class="rt-sub">' + esc(dateLabel) + '</p>' +
        '<div class="rt-chips">' +
          '<span class="rt-chip"><b>' + fmtNum(plays) + '</b> songs</span>' +
          '<span class="rt-chip"><b>' + esc(longMinutes) + '</b> listened</span>' +
          '<span class="rt-chip pink"><b>' + fmtNum(d.uniqueArtists) + '</b> artists</span>' +
        '</div>' +
        '<div class="rt-outro-sub">See you tomorrow · ROSE RƎWIND · ROTD</div>' +
      '</div>'
    );

    // 10 — Fact of the Day (FOTD) end slide with sparkly rose
    if (factSlide) out.push(factSlide);

    return out;
  }

  function countUp(root) {
    if (!root) return;
    var els = root.querySelectorAll('.rt-count[data-count]');
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        if (REDUCED_MOTION || !target) { el.textContent = fmtNum(target); return; }
        var dur = 900;
        var start = null;
        function step(ts) {
          if (start === null) start = ts;
          var p = Math.min(1, (ts - start) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = fmtNum(Math.round(target * eased));
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = fmtNum(target);
        }
        el.textContent = '0';
        requestAnimationFrame(step);
      })(els[i]);
    }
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
    fetch('http://localhost:8780/api/rotd-finished', {
      method: 'POST',
      cache: 'no-store'
    }).catch(function () {});
  }

  function onRotdTrigger() {
    clearTimeout(timer);
    clearTimeout(triggerDelayTimer);
    triggerPlaying = false;
    setIdle(true);
    triggerDelayTimer = setTimeout(startTriggeredPlayback, TRIGGER_DELAY_MS);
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

  async function pollRotdTrigger() {
    if (triggerPollBusy) return;
    triggerPollBusy = true;
    try {
      var res = await fetch('http://localhost:8780/api/alerts?after=999999999&ts=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        var st = await res.json();
        if (st && st.rotdActive && !triggerPlaying && !triggerDelayTimer) onRotdTrigger();
      }
    } catch (e) {
    } finally {
      triggerPollBusy = false;
    }
  }

  function startTriggerWatch() {
    setIdle(true);
    pollRotdTrigger();
    setInterval(pollRotdTrigger, TRIGGER_POLL_MS);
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
    countUp(nodes[current]);
    startProgress();
    schedule();
  }

  function render(resetToFirst) {
    if (!data) return;
    if (TRIGGER_MODE && !triggerLoading) return;
    var factSlide = buildFactSlide();
    var sig = JSON.stringify([
      data.date, data.totalPlays, data.totalSeconds, data.uniqueArtists, data.uniqueSongs,
      data.topSong, data.topArtist, data.topGenre, data.topAlbum, data.topSongs, data.topArtists,
      data.topGenres, data.busiestHourLabel, data.firstPlayAt, data.lastPlayAt,
      data.livePlays, data.offstreamPlays, data.pcPlays, data.phonePlays,
      data.prevDayPlays, data.prevDaySeconds, data.hourly, data.genresTouched, data.longestTrack,
      data.isToday, data.isYesterday, factSlide
    ]);
    if (sig === lastSig && !resetToFirst) return;
    var changed = sig !== lastSig;
    lastSig = sig;
    if (changed) current = 0;
    if (dateEl) dateEl.textContent = data.dateLabel || '';
    if (glowEl) {
      var glowUrl = (data.topAlbum && data.topAlbum.artUrl) || (data.topSong && data.topSong.artUrl) || '';
      if (glowUrl) {
        glowEl.style.backgroundImage = 'url("' + String(glowUrl).replace(/"/g, '\\"') + '")';
        glowEl.classList.add('on');
      } else {
        glowEl.style.backgroundImage = '';
        glowEl.classList.remove('on');
      }
    }
    slides = buildSlides(data, factSlide);
    stage.innerHTML = slides.join('');
    dotsEl.innerHTML = slides.map(function (_, i) {
      return '<button type="button" class="rotd-dot" data-slide="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>';
    }).join('');
    var target = 0;
    if (isFinite(rawSlide) && rawSlide >= 1 && rawSlide <= slides.length) target = rawSlide - 1;
    else if (!resetToFirst && current < slides.length) target = current;
    showSlide(target);
    if (modeEl) modeEl.textContent = paused ? 'Paused' : (slides.length > 1 ? 'Auto-play' : (slides.length === 1 ? 'ROTD' : 'Auto-play'));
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

  async function fetchFactStats(fallback) {
    if (factStats && Date.now() - factStatsAt < 60000) return factStats;
    try {
      factStats = await fetchJson(SNAPSHOT ? 'stats.json?ts=' + Date.now() : '/stats?ts=' + Date.now());
      factStatsAt = Date.now();
      return factStats;
    } catch (e) {
      if (!factStats) { factStats = fallback; factStatsAt = Date.now(); }
      return factStats;
    }
  }

  async function load() {
    if (DEMO) {
      data = buildDemoData();
      factStats = data;
      factStatsAt = Date.now();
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
          if (found) { data = found; factStats = await fetchFactStats(found); render(false); return; }
        }
        data = await fetchJson(API + '?ts=' + Date.now());
        factStats = await fetchFactStats(data);
        render(false);
        return;
      }
      var url = API + (API.indexOf('?') >= 0 ? '&' : '?') + (DATE_PARAM ? 'date=' + encodeURIComponent(DATE_PARAM) + '&' : '') + 'ts=' + Date.now();
      data = await fetchJson(url);
      factStats = await fetchFactStats(data);
      render(false);
    } catch (e) {
      if (!data) {
        data = buildDemoData();
        factStats = data;
        factStatsAt = Date.now();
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
    if (modeEl) modeEl.textContent = paused ? 'Paused' : (slides.length > 1 ? 'Auto-play' : (slides.length === 1 ? 'ROTD' : 'Auto-play'));
    if (!paused && slides.length > 1) { startProgress(); schedule(); }
  }
  if (speedEl) {
    applySpeed(INTERVAL, false);
    speedEl.addEventListener('change', function () {
      var ms = parseInt(speedEl.value, 10);
      if (isFinite(ms) && ms >= 1500 && ms <= 60000) applySpeed(ms, true);
    });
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

  if (TRIGGER_MODE) startTriggerWatch();
  load();
  if (!DEMO) setInterval(load, SNAPSHOT ? 60000 : 15000);
})();
