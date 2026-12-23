/* Rose Rewind - private personal dashboard */
(function () {
  'use strict';

  const DEMO = new URLSearchParams(window.location.search).get('demo') === '1';
  // Public GitHub Pages copies set window.ROSE_REWIND_SNAPSHOT = true and read
  // stats.json next to the page instead of hitting the private local /stats API.
  const SNAPSHOT = window.ROSE_REWIND_SNAPSHOT === true && !DEMO;
  const STATS_URL = SNAPSHOT ? 'stats.json' : '/stats';
  const $ = (id) => document.getElementById(id);
  const PALETTE = ['#ff4fc4', '#62ecff', '#9d7bff', '#ff8f5c', '#4fffd0', '#6e8bff', '#ffd35c', '#ff6b8b', '#b6ff6b', '#c38bff'];

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');

  function fmtTime(sec) {
    sec = Math.max(0, Number(sec) || 0);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (h > 0) return `${fmtNum(h)}h ${m}m`;
    if (m > 0) return `${m}m ${Math.floor(sec % 60)}s`;
    return `${Math.floor(sec)}s`;
  }

  function fmtShortTime(sec) {
    sec = Math.max(0, Number(sec) || 0);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m`;
    return `${Math.floor(sec)}s`;
  }

  function fmtHour(h) {
    if (h < 0) return '—';
    if (h === 0) return '12 AM';
    if (h === 12) return '12 PM';
    return h > 12 ? `${h - 12} PM` : `${h} AM`;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) { return ''; }
  }

  function fmtDateTime(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  function artBox(url) {
    const img = url ? `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()">` : '';
    return `<div class="art-box"><span class="ph">♪</span>${img}</div>`;
  }

  const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const WEEKDAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  function renderFaves(s, data) {
    const p = s.profile || {};
    const favArtist = p.favoriteArtist || '—';
    const favGenre = p.favoriteGenre || '—';
    const iphone = data && data.sources && data.sources.iphone ? Number(data.sources.iphone.plays) || 0 : 0;
    const android = data && data.sources && data.sources.android ? Number(data.sources.android.plays) || 0 : 0;
    $('faves').innerHTML =
      `<span class="fave-chip"><span class="dot"></span>Favorite band: <b>${esc(favArtist)}</b></span>` +
      `<span class="fave-chip genre"><span class="dot"></span>Favorite genre: <b>${esc(favGenre)}</b></span>` +
      (s.totalPlays > 0 ? `<span class="fave-chip"><span class="dot" style="background:var(--t-purple);box-shadow:0 0 12px var(--t-purple)"></span>Tracked: <b>${fmtNum(s.totalPlays)}</b> listens</span>` : '') +
      (iphone > 0 ? `<span class="fave-chip"><span class="dot" style="background:var(--t-teal);box-shadow:0 0 12px var(--t-teal)"></span>From iPhone: <b>${fmtNum(iphone)}</b> listens</span>` : '') +
      (android > 0 ? `<span class="fave-chip"><span class="dot" style="background:var(--t-cyan);box-shadow:0 0 12px var(--t-cyan)"></span>From Android: <b>${fmtNum(android)}</b> listens</span>` : '');
  }

  function renderKPIs(s) {
    const total = Number(s.totalPlays) || 0;
    const scope = MODES[activeMode] ? MODES[activeMode].noun : '';
    $('kpi-songs').textContent = fmtNum(total);
    $('kpi-songs-sub').textContent = total > 0
      ? `${fmtNum(s.activeDays)} active day${s.activeDays === 1 ? '' : 's'}${scope ? ' · ' + scope : ''}`
      : (scope ? `total plays ${scope}` : 'total plays tracked');

    $('kpi-time').textContent = fmtTime(s.totalSeconds);
    $('kpi-time-sub').textContent = total > 0 ? `≈ ${fmtShortTime(s.totalSeconds / Math.max(1, total))} per song` : 'with your music';

    const topArtist = s.topArtist;
    const topGenre = s.topGenre;
    const favArtist = topArtist ? topArtist.name : ((s.profile || {}).favoriteArtist || '—');
    const favGenre = topGenre ? topGenre.name : ((s.profile || {}).favoriteGenre || '—');
    $('kpi-fav-artist').textContent = favArtist;
    $('kpi-fav-artist-sub').textContent = topArtist ? `${fmtNum(topArtist.plays)} plays · top artist so far` : 'your favorite band';
    $('kpi-fav-genre').textContent = favGenre;
    $('kpi-fav-genre-sub').textContent = topGenre ? `${fmtNum(topGenre.plays)} plays · top genre so far` : 'your favorite genre';

    $('kpi-artists').textContent = fmtNum(s.uniqueArtists);
    $('kpi-artists-sub').textContent = s.uniqueArtists > 0 ? 'artists discovered' : 'artists discovered';

    $('kpi-library').textContent = fmtNum(s.uniqueSongs);
    $('kpi-library-sub').textContent = `${fmtNum(s.uniqueAlbums)} album${s.uniqueAlbums === 1 ? '' : 's'}`;
  }

  function renderSpotlights(s) {
    const total = Number(s.totalPlays) || 0;
    const topArtist = s.topArtist;
    const topGenre = s.topGenre;
    const topSong = s.topSong;
    const profile = s.profile || {};

    if (topArtist) {
      const share = total > 0 ? (topArtist.plays / total) * 100 : 0;
      $('spot-artist').textContent = topArtist.name;
      $('spot-artist-meta').textContent = `${fmtNum(topArtist.plays)} plays · ${fmtTime(topArtist.seconds)} listened`;
      $('spot-artist-bar').style.width = `${Math.min(100, Math.max(3, share))}%`;
      $('spot-artist-foot').textContent = `${share.toFixed(1)}% of your plays · ${topArtist.songCount} song${topArtist.songCount === 1 ? '' : 's'} played`;
    } else {
      $('spot-artist').textContent = profile.favoriteArtist || '—';
      $('spot-artist-meta').textContent = 'No tracked plays yet';
      $('spot-artist-bar').style.width = '0%';
      $('spot-artist-foot').textContent = 'Your top artist will build itself automatically';
    }

    if (topGenre) {
      const share = total > 0 ? (topGenre.plays / total) * 100 : 0;
      $('spot-genre').textContent = topGenre.name;
      $('spot-genre-meta').textContent = `${fmtNum(topGenre.plays)} plays · ${share.toFixed(1)}% of your music`;
      $('spot-genre-bar').style.width = `${Math.min(100, Math.max(3, share))}%`;
      $('spot-genre-foot').textContent = `${topGenre.artists} artist${topGenre.artists === 1 ? '' : 's'} in this genre`;
    } else {
      $('spot-genre').textContent = profile.favoriteGenre || '—';
      $('spot-genre-meta').textContent = 'No tracked plays yet';
      $('spot-genre-bar').style.width = '0%';
      $('spot-genre-foot').textContent = 'Genres are filled in from the Apple Music catalog';
    }

    if (topSong) {
      $('spot-song-art').innerHTML = artBox(topSong.artUrl);
      $('spot-song').textContent = topSong.title || 'Unknown title';
      $('spot-song-meta').textContent = `${topSong.artist || 'Unknown artist'}${topSong.genre ? ' · ' + topSong.genre : ''}`;
      $('spot-song-foot').textContent = `${fmtNum(topSong.plays)} plays · ${fmtTime(topSong.seconds)} listened`;
    } else {
      $('spot-song-art').innerHTML = artBox('');
      $('spot-song').textContent = '—';
      $('spot-song-meta').textContent = 'No tracked plays yet';
      $('spot-song-foot').textContent = 'Your most played song will show up here';
    }
  }

  function renderTopArtists(s) {
    const list = (s.artists || []).slice(0, 10);
    const el = $('top-artists');
    if (!list.length) {
      el.innerHTML = '<div class="empty-line">Play some music to see your top artists.</div>';
      return;
    }
    const max = Math.max(1, ...list.map((a) => Number(a.plays) || 0));
    el.innerHTML = list.map((a, i) => {
      const pct = Math.max(4, ((Number(a.plays) || 0) / max) * 100);
      return `<div class="bar-row">
        <div class="bar-rank">${i + 1}</div>
        <div class="bar-main">
          <div class="bar-top">
            <span class="bar-name">${esc(a.name)}</span>
            <span class="bar-stat">${fmtNum(a.plays)} plays · ${fmtTime(a.seconds)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
        <div></div>
      </div>`;
    }).join('');
  }

  function renderGenres(s) {
    const list = s.genres || [];
    const donut = $('genre-donut');
    const legend = $('genre-legend');
    const total = Number(s.totalPlays) || 0;
    if (!list.length || total <= 0) {
      donut.style.background = 'conic-gradient(rgba(157,123,255,0.18) 0 100%)';
      $('donut-top').textContent = '—';
      legend.innerHTML = '<div class="empty-line">Your genre breakdown appears after your first plays.</div>';
      return;
    }
    const top = list.slice(0, 8);
    const topPlays = top.reduce((sum, g) => sum + (Number(g.plays) || 0), 0);
    let acc = 0;
    const stops = [];
    top.forEach((g, i) => {
      const pct = (Number(g.plays) || 0) / total * 100;
      stops.push(`${PALETTE[i % PALETTE.length]} ${acc.toFixed(2)}% ${(acc + pct).toFixed(2)}%`);
      acc += pct;
    });
    if (topPlays < total) {
      stops.push(`rgba(157,123,255,0.22) ${acc.toFixed(2)}% 100%`);
    }
    donut.style.background = `conic-gradient(${stops.join(', ')})`;
    $('donut-top').textContent = list[0].name;

    legend.innerHTML = list.slice(0, 10).map((g, i) => {
      const pct = (Number(g.plays) || 0) / total * 100;
      return `<div class="legend-row">
        <span class="legend-dot" style="background:${PALETTE[i % PALETTE.length]}"></span>
        <span class="legend-name">${esc(g.name)}</span>
        <span class="legend-val">${pct.toFixed(1)}% · ${fmtNum(g.plays)} plays</span>
      </div>`;
    }).join('');
  }

  function renderHourChart(s) {
    const hourly = Array.isArray(s.hourly) && s.hourly.length === 24 ? s.hourly : new Array(24).fill(0);
    const max = Math.max(1, ...hourly.map((v) => Number(v) || 0));
    const busiest = Number(s.busiestHour);
    const el = $('hour-chart');
    let html = '';
    for (let h = 0; h < 24; h++) {
      const v = Number(hourly[h]) || 0;
      const pct = max > 0 && v > 0 ? Math.max(4, (v / max) * 100) : 3;
      const isMax = h === busiest && v > 0;
      const label = h % 3 === 0 ? fmtHour(h).replace(' ', '') : '';
      html += `<div class="vbar-col" title="${fmtHour(h)} — ${fmtNum(v)} play${v === 1 ? '' : 's'}">
        <div class="vbar-wrap"><div class="vbar ${v === 0 ? 'zero' : ''} ${isMax ? 'max' : ''}" style="height:${pct}%"></div></div>
        <div class="vbar-label">${label}</div>
      </div>`;
    }
    el.innerHTML = html;
  }

  function renderWeekdayChart(s) {
    const weekday = Array.isArray(s.weekday) && s.weekday.length === 7 ? s.weekday : new Array(7).fill(0);
    const max = Math.max(1, ...weekday.map((v) => Number(v) || 0));
    const busiest = Number(s.busiestWeekday);
    const el = $('weekday-chart');
    let html = '';
    for (let d = 0; d < 7; d++) {
      const v = Number(weekday[d]) || 0;
      const pct = max > 0 && v > 0 ? Math.max(4, (v / max) * 100) : 3;
      const isMax = d === busiest && v > 0;
      html += `<div class="vbar-col" title="${WEEKDAYS_LONG[d]} — ${fmtNum(v)} play${v === 1 ? '' : 's'}">
        <div class="vbar-wrap"><div class="vbar ${v === 0 ? 'zero' : ''} ${isMax ? 'max' : ''}" style="height:${pct}%"></div></div>
        <div class="vbar-label">${WEEKDAYS[d]}</div>
      </div>`;
    }
    el.innerHTML = html;
  }

  function renderSongs(s) {
    const list = (s.songs || []).slice(0, 15);
    const el = $('top-songs');
    if (!list.length) {
      el.innerHTML = '<div class="empty-line">No songs yet — go play something good.</div>';
      return;
    }
    el.innerHTML = list.map((song, i) => `<div class="song-row">
      <div class="song-rank">${i + 1}</div>
      ${artBox(song.artUrl)}
      <div class="song-info">
        <div class="song-title">${esc(song.title || 'Unknown title')}</div>
        <div class="song-artist">${esc(song.artist || 'Unknown artist')}</div>
      </div>
      <span class="song-genre">${esc(song.genre || 'Unknown')}</span>
      <div class="song-plays"><b>${fmtNum(song.plays)}</b><span>${fmtShortTime(song.seconds)}</span></div>
    </div>`).join('');
  }

  function renderFacts(s, mode) {
    const el = $('fun-facts');
    const total = Number(s.totalPlays) || 0;
    if (total <= 0) {
      el.innerHTML = '<div class="empty-line">Your fun facts will show up here.</div>';
      return;
    }
    const scope = MODES[mode] && MODES[mode].noun ? ' ' + MODES[mode].noun : '';
    const facts = [];
    facts.push(['♪', `You've listened to <b>${fmtNum(total)}</b> songs${scope} across <b>${fmtNum(s.uniqueArtists)}</b> artists and <b>${fmtNum(s.uniqueSongs)}</b> different tracks.`]);
    if (s.topArtist) {
      const pct = total > 0 ? (s.topArtist.plays / total) * 100 : 0;
      facts.push(['★', `Your #1 artist is <b>${esc(s.topArtist.name)}</b> with <b>${fmtNum(s.topArtist.plays)}</b> plays — ${pct.toFixed(1)}% of everything you listen to.`]);
    }
    if (s.topGenre) {
      const pct = total > 0 ? (s.topGenre.plays / total) * 100 : 0;
      facts.push(['♫', `Your favorite genre is <b>${esc(s.topGenre.name)}</b> — <b>${pct.toFixed(1)}%</b> of your plays.`]);
    }
    if (s.topSong) {
      facts.push(['♥', `Your most played song is <b>${esc(s.topSong.title)}</b> by <b>${esc(s.topSong.artist)}</b> with <b>${fmtNum(s.topSong.plays)}</b> plays.`]);
    }
    if (s.topAlbum) {
      facts.push(['▣', `Most played album: <b>${esc(s.topAlbum.album)}</b> by <b>${esc(s.topAlbum.artist)}</b> (${fmtNum(s.topAlbum.plays)} plays).`]);
    }
    if (Number(s.busiestHour) >= 0) {
      facts.push(['◷', `Your peak listening hour is <b>${fmtHour(Number(s.busiestHour))}</b> — that's when you press play the most.`]);
    }
    if (Number(s.busiestWeekday) >= 0 && Number(s.busiestWeekday) < 7) {
      facts.push(['☀', `<b>${WEEKDAYS_LONG[Number(s.busiestWeekday)]}</b> is your biggest music day of the week.`]);
    }
    const hours = Number(s.totalSeconds) / 3600;
    const avg = total / Math.max(1, Number(s.activeDays) || 1);
    facts.push(['∞', `You've spent <b>${fmtTime(s.totalSeconds)}</b> (${hours.toFixed(1)} hours) with your music${scope}, averaging <b>${avg.toFixed(1)}</b> songs per active day.`]);

    el.innerHTML = facts.map(([ico, text]) => `<div class="fact"><span class="fact-ico">${ico}</span><div>${text}</div></div>`).join('');
  }

  function renderAlbums(s) {
    const list = (s.albums || []).slice(0, 8);
    const el = $('top-albums');
    if (!list.length) {
      el.innerHTML = '<div class="empty-line">Albums you play will collect here.</div>';
      return;
    }
    el.innerHTML = list.map((al) => `<div class="album-card">
      ${artBox(al.artUrl)}
      <div class="album-name" title="${esc(al.album)}">${esc(al.album)}</div>
      <div class="album-artist" title="${esc(al.artist)}">${esc(al.artist)}</div>
      <div class="album-plays">${fmtNum(al.plays)} plays · ${fmtShortTime(al.seconds)}</div>
    </div>`).join('');
  }

  function renderRecent(s) {
    const list = (s.recent || []).slice(0, 30);
    const el = $('recent-plays');
    if (!list.length) {
      el.innerHTML = '<div class="empty-line">Your listening history will appear here.</div>';
      return;
    }
    el.innerHTML = list.map((r) => `<div class="tl-row">
      ${artBox(r.artUrl)}
      <div class="tl-info">
        <div class="tl-title">${esc(r.title || 'Unknown title')}</div>
        <div class="tl-sub">${esc(r.artist || '')}${r.genre ? ' · ' + esc(r.genre) : ''}${r.source ? ' · ' + esc(r.source) : ''}</div>
      </div>
      <div class="tl-time">${esc(r.ago || fmtDate(r.at))}</div>
    </div>`).join('');
  }

  function renderNow(s, data) {
    const card = $('now-card');
    const cur = s.current;
    card.classList.remove('is-playing', 'is-paused');
    if (cur && cur.active && (cur.title || cur.artist)) {
      $('now-art').innerHTML = artBox(cur.artUrl);
      $('now-title').textContent = cur.title || 'Unknown title';
      $('now-artist').textContent = cur.artist || '';
      $('now-genre').textContent = cur.genre || '';
      if (cur.playing) {
        card.classList.add('is-playing');
        const liveNow = data && data.liveOnTwitch === true;
        $('now-label-text').textContent = SNAPSHOT
          ? 'PLAYING AT SNAPSHOT'
          : (DEMO ? 'LISTENING NOW' : (liveNow ? 'LIVE NOW ON STREAM' : 'LISTENING NOW'));
      } else {
        card.classList.add('is-paused');
        $('now-label-text').textContent = SNAPSHOT ? 'PAUSED AT SNAPSHOT' : 'PAUSED';
      }
      $('now-genre').textContent = [cur.genre, cur.source].filter(Boolean).join(' · ');
      const extras = Array.isArray(data && data.nowPlaying) ? data.nowPlaying.slice(1) : [];
      $('now-more').innerHTML = extras.map((x) => `<div class="now-more-row"><span class="now-more-src">${esc(x.source || 'Apple Music')}</span> ${esc(x.title || 'Unknown title')}${x.artist ? ' — ' + esc(x.artist) : ''}${x.playing ? '' : ' <em>(paused)</em>'}</div>`).join('');
    } else {
      $('now-art').innerHTML = artBox('');
      $('now-label-text').textContent = 'IDLE';
      $('now-title').textContent = 'Nothing playing';
      $('now-artist').textContent = 'Play Apple Music in any browser or the desktop app';
      $('now-genre').textContent = '';
      $('now-more').innerHTML = '';
    }
  }

  const MODES = {
    stream: {
      badge: 'ON STREAM',
      noun: 'on stream',
      desc: (live) => (live ? 'LIVE NOW on stream — songs played while Tami is live on Twitch.' : 'On stream — songs played while Tami was live on Twitch.'),
      kicker: 'Off-stream curiosity',
      title: "Wanna see Tami's off-stream stats?",
      sub: "The songs she plays when the stream is off — just between her and Apple Music.",
      btn: 'Show off-stream stats'
    },
    offstream: {
      badge: 'OFF STREAM',
      noun: 'off stream',
      desc: () => 'Off stream — what Tami listens to when she is not live.',
      kicker: "You're viewing",
      title: "Tami's off-stream stats",
      sub: 'The songs she plays when the stream is off — just between her and Apple Music.',
      btn: '← Back to on-stream stats'
    },
    all: {
      badge: 'ALL PLAYS',
      noun: '',
      desc: () => 'All plays — on stream and off stream combined.',
      kicker: "You're viewing",
      title: 'Everything Tami has listened to',
      sub: 'Every tracked play, whether the stream was on or off.',
      btn: '← Back to on-stream stats'
    }
  };
  let activeMode = 'stream';
  let latestData = null;

  function statsForMode(data, mode) {
    if (!data) return null;
    if (DEMO) return data;
    if (mode === 'stream' && data.stream) return data.stream;
    if (mode === 'offstream' && data.offstream) return data.offstream;
    return data;
  }

  function applyModeChrome(mode, rawData) {
    const meta = MODES[mode] || MODES.stream;
    const liveNow = !SNAPSHOT && rawData && rawData.liveOnTwitch === true;
    document.body.dataset.statsMode = mode;
    const modeToggle = $('mode-badge');
    const modeLabel = $('mode-badge-label');
    if (modeLabel) modeLabel.textContent = meta.badge;
    else if (modeToggle) modeToggle.textContent = meta.badge;
    if (modeToggle) {
      modeToggle.dataset.mode = mode;
      if (modeToggle.tagName === 'BUTTON') {
        const isStream = mode === 'stream';
        const isOff = mode === 'offstream';
        modeToggle.setAttribute('aria-checked', isStream ? 'true' : 'false');
        modeToggle.setAttribute('aria-label', isStream
          ? 'On Stream stats showing. Switch to Off Stream stats.'
          : (isOff ? 'Off Stream stats showing. Switch to On Stream stats.' : 'All Plays stats showing. Switch to On Stream stats.'));
        modeToggle.title = isOff
          ? 'Off Stream is on — click to switch back to On Stream'
          : (isStream ? 'On Stream is on — click to switch to Off Stream' : 'All Plays is showing — click to switch to On Stream');
      }
    }
    $('scope-desc').textContent = typeof meta.desc === 'function' ? meta.desc(liveNow) : meta.desc;
    for (const m of ['stream', 'offstream', 'all']) {
      const tab = $('tab-' + m);
      if (!tab) continue;
      const on = m === mode;
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    }
  }

  function setMode(mode) {
    if (!MODES[mode]) return;
    activeMode = mode;
    if (latestData) renderStats(latestData);
    else applyModeChrome(mode, null);
  }

  function initModeControls() {
    ['stream', 'offstream', 'all'].forEach((m) => {
      const tab = $('tab-' + m);
      if (tab) tab.addEventListener('click', () => setMode(m));
    });
    const modeToggle = $('mode-badge');
    if (modeToggle && modeToggle.tagName === 'BUTTON') {
      modeToggle.addEventListener('click', () => {
        setMode(activeMode === 'stream' ? 'offstream' : 'stream');
      });
    }
    applyModeChrome(activeMode, null);
  }

  function renderStats(data) {
    latestData = data;
    const mode = activeMode;
    const s = statsForMode(data, mode);
    document.body.classList.toggle('demo-mode', DEMO);
    document.body.classList.toggle('snapshot-mode', SNAPSHOT);
    $('demo-badge').classList.toggle('hidden', !DEMO);
    $('snapshot-badge').classList.toggle('hidden', !SNAPSHOT);
    if (SNAPSHOT) {
      const snapAt = fmtDateTime(data.snapshotAt || data.updatedAt);
      $('footer-note').innerHTML = `Public snapshot${snapAt ? ' · updated ' + esc(snapAt) : ''}`;
      $('footer-links').innerHTML = '<a href="./">Refresh snapshot</a> · <a href="?demo=1">Demo preview</a> · <a href="contact.html">Contact</a>';
    }
    applyModeChrome(mode, data);

    const since = fmtDate(s.trackingSince);
    $('tracking-since').textContent = since ? `Tracking since ${since}.` : 'Tracking starts with your first play.';

    const isEmpty = (Number(data.totalPlays) || 0) <= 0;
    $('empty-banner').classList.toggle('hidden', DEMO || !isEmpty);

    renderFaves(s, data);
    renderKPIs(s);
    renderSpotlights(s);
    renderTopArtists(s);
    renderGenres(s);
    renderHourChart(s);
    renderWeekdayChart(s);
    renderSongs(s);
    renderFacts(s, mode);
    renderAlbums(s);
    renderRecent(s);
    renderNow(s, data);
    if (window.RoseRewindMusicFacts) {
      window.RoseRewindMusicFacts.maybeShow(data, {
        enabled: SNAPSHOT || DEMO,
        owner: (typeof window.ROSE_REWIND_OWNER_NAME === 'string' && window.ROSE_REWIND_OWNER_NAME.trim()) || 'Tami',
        downloadUrl: (typeof window.ROSE_REWIND_DOWNLOAD_URL === 'string' && window.ROSE_REWIND_DOWNLOAD_URL.trim()) ||
          (SNAPSHOT ? 'download.html' : 'https://tamirose216-code.github.io/rose-rewind/download.html')
      });
    }
  }

  function buildDemo() {
    const songs = [
      ['I Love You', 'Loote', 'single', 'Pop', 68, 17340],
      ['High Without Your Love', 'Loote', 'High Without Your Love', 'Pop', 54, 13932],
      ['This Is How U Feel', 'Loote', 'This Is How U Feel', 'Pop', 47, 12690],
      ['No Good', 'Loote', 'No Good', 'Pop', 39, 9048],
      ['Backseat', 'Loote', 'Backseat', 'Pop', 33, 7590],
      ['All The Time', 'Loote', 'All The Time', 'Pop', 29, 6786],
      ['Cruel Summer', 'Taylor Swift', 'Lover', 'Pop', 26, 7020],
      ['Espresso', 'Sabrina Carpenter', 'Short n\' Sweet', 'Pop', 24, 5688],
      ['greedy', 'Tate McRae', 'Think Later', 'Pop', 21, 4662],
      ['Levitating', 'Dua Lipa', 'Future Nostalgia', 'Pop', 19, 5909],
      ['Blinding Lights', 'The Weeknd', 'After Hours', 'Pop', 17, 5474],
      ['Flowers', 'Miley Cyrus', 'Endless Summer Vacation', 'Pop', 15, 4500]
    ].map(([title, artist, album, genre, plays, seconds], i) => ({
      title, artist, album, genre, artUrl: '', plays, seconds,
      durationSec: Math.round(seconds / plays),
      lastPlayedAt: new Date(Date.now() - i * 3600 * 1000).toISOString()
    }));

    const artists = [
      ['Loote', 212, 54820, 6],
      ['Taylor Swift', 164, 44280, 18],
      ['Sabrina Carpenter', 121, 31240, 12],
      ['Dua Lipa', 98, 26430, 11],
      ['Tate McRae', 76, 19320, 9],
      ['The Weeknd', 58, 16310, 8],
      ['Miley Cyrus', 41, 11380, 6],
      ['Ariana Grande', 34, 9020, 5]
    ].map(([name, plays, seconds, songCount]) => ({ name, plays, seconds, songCount }));

    const genres = [
      ['Pop', 812, 91, 207600],
      ['Dance Pop', 196, 41, 38200],
      ['Electro Pop', 124, 26, 18400],
      ['R&B', 74, 18, 10760],
      ['Indie Pop', 51, 14, 7400],
      ['Synth-pop', 27, 9, 3200]
    ].map(([name, plays, artists, seconds]) => ({ name, plays, artists, seconds }));
    const topGenreDemo = { name: genres[0].name, plays: genres[0].plays, seconds: genres[0].seconds, artists: genres[0].artists };

    const albums = [
      ['I Love You', 'Loote', 'Pop', 112, 24700],
      ['High Without Your Love', 'Loote', 'Pop', 86, 18300],
      ['Lover', 'Taylor Swift', 'Pop', 64, 17840],
      ['Short n\' Sweet', 'Sabrina Carpenter', 'Pop', 58, 13920],
      ['Future Nostalgia', 'Dua Lipa', 'Dance Pop', 47, 13110],
      ['Think Later', 'Tate McRae', 'Pop', 39, 9420],
      ['After Hours', 'The Weeknd', 'R&B', 33, 9880],
      ['Endless Summer Vacation', 'Miley Cyrus', 'Pop', 28, 7820]
    ].map(([album, artist, genre, plays, seconds]) => ({ album, artist, genre, artUrl: '', plays, seconds }));

    const recent = [];
    for (let i = 0; i < 16; i++) {
      const song = songs[i % songs.length];
      const minutesAgo = i === 0 ? 2 : i * 17 + 3;
      recent.push({
        title: song.title, artist: song.artist, album: song.album, genre: song.genre, artUrl: '',
        at: new Date(Date.now() - minutesAgo * 60000).toISOString(),
        ago: minutesAgo < 60 ? `${minutesAgo}m ago` : `${Math.floor(minutesAgo / 60)}h ago`
      });
    }

    const hourly = [4, 2, 1, 0, 0, 1, 3, 8, 14, 19, 26, 32, 38, 44, 36, 30, 27, 35, 48, 61, 74, 66, 42, 17];
    const weekday = [148, 162, 171, 186, 224, 246, 147];
    const daily = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      const plays = [18, 24, 12, 0, 29, 31, 22, 16, 27, 34, 21, 19, 25, 30, 0, 14, 28, 36, 23, 17, 26, 33, 20, 15, 29, 37, 24, 18, 32, 27][29 - i];
      daily.push({
        date: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        plays, seconds: plays * 208
      });
    }

    return {
      totalPlays: 1284,
      totalSeconds: 268560,
      uniqueArtists: 86,
      uniqueSongs: 214,
      uniqueAlbums: 38,
      activeDays: 92,
      trackingSince: '2026-09-20T12:00:00.0000000-06:00',
      updatedAt: new Date().toISOString(),
      profile: { favoriteArtist: 'Loote', favoriteGenre: 'Pop' },
      topArtist: artists[0],
      topGenre: topGenreDemo,
      topSong: songs[0],
      topAlbum: albums[0],
      busiestHour: 20,
      busiestHourPlays: 74,
      busiestWeekday: 4,
      busiestWeekdayPlays: 224,
      artists,
      genres,
      albums,
      songs,
      recent,
      daily,
      hourly,
      weekday,
      current: {
        active: true, playing: true, title: 'I Love You', artist: 'Loote',
        album: 'I Love You', genre: 'Pop', artUrl: '', position: 42, duration: 173
      }
    };
  }

  const DEMO_DATA = DEMO ? buildDemo() : null;

  // ---------- Milestone fireworks (every 100th, BIG TIME HUGE every 1,000th) ----------
  let lastTotalPlays = null;
  let milestoneBannerTimer = 0;

  // Work out which milestone a play-count update crossed. Only the biggest one
  // is celebrated when several songs arrive between two polls (e.g. 99 -> 101
  // is the 100th; 999 -> 1,001 is the huge 1,000th, not the 1,000th plus 100th).
  function milestoneCrossed(prevTotal, currTotal) {
    const prev = Number(prevTotal);
    const curr = Number(currTotal);
    if (!Number.isFinite(prev) || !Number.isFinite(curr) || curr <= prev) return null;

    const prevThousands = Math.floor(prev / 1000);
    const currThousands = Math.floor(curr / 1000);
    if (currThousands > prevThousands) {
      return { count: currThousands * 1000, huge: true };
    }

    const prevHundreds = Math.floor(prev / 100);
    const currHundreds = Math.floor(curr / 100);
    if (currHundreds > prevHundreds) {
      return { count: currHundreds * 100, huge: false };
    }
    return null;
  }

  function showMilestoneBanner(milestone) {
    const banner = $('milestone-banner');
    if (!banner) return;
    const huge = !!milestone.huge;
    const label = fmtNum(milestone.count);
    let cardCfg = null;
    if (window.MusicFireworks && window.MusicFireworks.getConfig) {
      try {
        const cards = window.MusicFireworks.getConfig().cards;
        if (cards) cardCfg = cards[huge ? 'thousand' : 'hundred'];
      } catch (e) {}
    }
    const defaultKicker = huge ? '★ BIG TIME HUGE MILESTONE ★' : '♪ Song Milestone ♪';
    const defaultSub = huge ? 'SONGS LISTENED — WHAT A MASSIVE ACHIEVEMENT!' : 'songs listened — keep the music going!';
    const kicker = cardCfg && typeof cardCfg.kicker === 'string' ? cardCfg.kicker : defaultKicker;
    let sub = cardCfg && typeof cardCfg.sub === 'string' ? cardCfg.sub : defaultSub;
    if (cardCfg && cardCfg.subRandom && window.RoseRewindCelebrateStats) {
      const owner = (typeof window.ROSE_REWIND_OWNER_NAME === 'string' && window.ROSE_REWIND_OWNER_NAME.trim()) ? window.ROSE_REWIND_OWNER_NAME.trim() : 'Tami';
      const stat = window.RoseRewindCelebrateStats.pick(latestData, owner);
      if (stat) sub = stat;
    }
    let seconds = huge ? 11 : 5.5;
    if (cardCfg && Number(cardCfg.seconds) >= 1) seconds = Math.min(30, Number(cardCfg.seconds));
    banner.className = 'milestone-banner' + (huge ? ' huge' : '');
    banner.innerHTML =
      (kicker ? `<span class="mb-kicker">${esc(kicker)}</span>` : '') +
      `<strong>${esc(label)}</strong>` +
      (sub ? `<span class="mb-sub">${esc(sub)}</span>` : '');
    // Restart the pop-in animation even if a previous banner is still on screen.
    void banner.offsetWidth;
    banner.classList.add('show');
    clearTimeout(milestoneBannerTimer);
    milestoneBannerTimer = setTimeout(() => banner.classList.remove('show'), Math.round(seconds * 1000));
  }

  function celebrateMilestone(milestone) {
    if (!milestone) return;
    if (window.RoseRewindCelebrations && window.RoseRewindCelebrations.isOff()) return;
    const fw = window.MusicFireworks;
    if (fw) {
      if (milestone.huge) fw.startThousand(milestone.count);
      else fw.startHundred(milestone.count);
    }
    showMilestoneBanner(milestone);
    window.dispatchEvent(new CustomEvent('music:milestone', { detail: { count: milestone.count, huge: !!milestone.huge } }));
  }

  function trackTotalPlays(total) {
    const curr = Number(total);
    if (!Number.isFinite(curr)) return;
    if (lastTotalPlays === null) {
      // First load only sets the baseline so opening the page on 1,000 or 1,284
      // doesn't replay an old milestone.
      lastTotalPlays = curr;
      return;
    }
    if (curr > lastTotalPlays) {
      const milestone = milestoneCrossed(lastTotalPlays, curr);
      if (milestone) celebrateMilestone(milestone);
    }
    lastTotalPlays = curr;
  }

  function initDemoControls() {
    const controls = $('demo-controls');
    if (controls) controls.classList.toggle('hidden', !DEMO || SNAPSHOT);
    const test100 = $('preview-100');
    const test1000 = $('preview-1000');
    if (test100) test100.addEventListener('click', () => celebrateMilestone({ count: 100, huge: false }));
    if (test1000) test1000.addEventListener('click', () => celebrateMilestone({ count: 1000, huge: true }));
  }

  window.MusicStatsMilestones = {
    crossed: milestoneCrossed,
    celebrate: celebrateMilestone
  };

  async function refresh() {
    try {
      if (DEMO) {
        renderStats(DEMO_DATA);
        return;
      }
      const res = await fetch(STATS_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      trackTotalPlays(data.totalPlays);
      renderStats(data);
    } catch (e) {
      console.warn('[music-stats] refresh failed:', e);
    }
  }

  initDemoControls();
  initModeControls();
  refresh();
  setInterval(refresh, SNAPSHOT ? 60000 : 4000);

  // Installable phone app (PWA). Works on GitHub Pages (HTTPS) and localhost.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((e) => console.warn('[music-stats] service worker registration failed:', e));
    });
  }
})();
