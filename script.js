/* Rose Rewind - private personal dashboard */
(function () {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const DEMO = params.get('demo') === '1';
  const SALES_PREVIEW = params.get('preview') === '1';
  let SALES_TIER = SALES_PREVIEW && params.get('tier')?.toLowerCase() === 'free' ? 'free' : 'royal';
  // Public GitHub Pages copies set window.ROSE_REWIND_SNAPSHOT = true and read
  // stats.json next to the page instead of hitting the private local /stats API.
  const SNAPSHOT = window.ROSE_REWIND_SNAPSHOT === true && !DEMO;
  const STATS_URL = SNAPSHOT ? 'stats.json' : '/stats';
  const $ = (id) => document.getElementById(id);
  const PALETTE = ['#ff4fc4', '#62ecff', '#9d7bff', '#ff8bd4', '#4fffd0', '#6e8bff', '#b8dcff', '#ff6b8b', '#b6ff6b', '#c38bff'];

  if (SALES_PREVIEW) {
    const controls = $('sales-preview-controls');
    const brand = $('sales-preview-brand');
    const tierButtons = controls ? Array.from(controls.querySelectorAll('[data-sales-tier]')) : [];
    window.ROSE_REWIND_SALES_TIER = SALES_TIER;
    document.body.classList.add('sales-preview');
    if (controls) controls.hidden = false;
    if (brand) brand.hidden = false;
    tierButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.salesTier === SALES_TIER));
      button.addEventListener('click', () => {
        SALES_TIER = button.dataset.salesTier === 'free' ? 'free' : 'royal';
        window.ROSE_REWIND_SALES_TIER = SALES_TIER;
        document.body.classList.toggle('sales-preview-free', SALES_TIER === 'free');
        if (SALES_TIER === 'free') {
          const themePanel = $('md-theme-panel');
          if (themePanel && !themePanel.hidden) themePanel.querySelector('#md-theme-close')?.click();
        }
        tierButtons.forEach((tierButton) => {
          tierButton.setAttribute('aria-pressed', String(tierButton.dataset.salesTier === SALES_TIER));
        });
        const url = new URL(window.location.href);
        url.searchParams.set('tier', SALES_TIER);
        window.history.replaceState(null, '', url);
      });
    });
    document.body.classList.toggle('sales-preview-free', SALES_TIER === 'free');
  }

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

  let androidWhyOpen = false;
  function androidHidden() {
    try { return window.localStorage.getItem('rr-hide-android') === '1'; } catch (e) { return false; }
  }

  function renderFaves(s, data) {
    const p = s.profile || {};
    const favArtist = p.favoriteArtist || '—';
    const favGenre = p.favoriteGenre || '—';
    const iphone = data && data.sources && data.sources.iphone ? Number(data.sources.iphone.plays) || 0 : 0;
    const android = data && data.sources && data.sources.android ? Number(data.sources.android.plays) || 0 : 0;
    const hideAndroid = androidHidden();
    const androidWhy = DEMO
      ? 'On this demo page the Android figure is sample data, just to show the feature. On a real dashboard Android listens only come from an Android scrobbler connected to ListenBrainz (like Pano Scrobbler) - PC and iPhone plays never count as Android.'
      : 'Android listens come from ListenBrainz when an Android scrobbler (like Pano Scrobbler) is connected. PC and iPhone plays never count as Android. Hide this chip if you do not use an Android device.';
    $('faves').innerHTML =
      `<a class="fave-chip" href="#top-artists"><span class="dot"></span>Favorite band: <b>${esc(favArtist)}</b></a>` +
      `<a class="fave-chip genre" href="#genre-mix"><span class="dot"></span>Favorite genre: <b>${esc(favGenre)}</b></a>` +
      (s.totalPlays > 0 ? `<a class="fave-chip" href="#top-songs"><span class="dot"></span>Tracked: <b>${fmtNum(s.totalPlays)}</b> listens</a>` : '') +
      (iphone > 0 ? `<a class="fave-chip" href="#insight-source-mix" data-royal-feature><span class="dot"></span>From iPhone: <b>${fmtNum(iphone)}</b> listens (${pctText(pctOf(iphone, s.totalPlays))})</a>` : '') +
      (android > 0 && !hideAndroid ? `<span class="fave-chip"><span class="dot"></span>From Android: <b>${fmtNum(android)}</b> listens (${pctText(pctOf(android, s.totalPlays))}) <button type="button" class="fave-mini" data-android-why>Why is this here?</button><button type="button" class="fave-mini" data-android-hide>Hide</button></span>` : '') +
      (android > 0 && hideAndroid ? `<button type="button" class="fave-chip fave-show-android" data-android-show>Show Android stat</button>` : '') +
      (android > 0 ? `<div class="fave-why-note"${androidWhyOpen ? '' : ' hidden'}>${androidWhy}</div>` : '');
    const why = $('faves').querySelector('[data-android-why]');
    const hide = $('faves').querySelector('[data-android-hide]');
    const show = $('faves').querySelector('[data-android-show]');
    const note = $('faves').querySelector('.fave-why-note');
    if (why && note) why.addEventListener('click', () => {
      androidWhyOpen = !androidWhyOpen;
      note.hidden = !androidWhyOpen;
    });
    if (hide) hide.addEventListener('click', () => {
      androidWhyOpen = false;
      try { window.localStorage.setItem('rr-hide-android', '1'); } catch (e) {}
      renderFaves(s, data);
    });
    if (show) show.addEventListener('click', () => {
      try { window.localStorage.removeItem('rr-hide-android'); } catch (e) {}
      renderFaves(s, data);
    });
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
    $('kpi-fav-artist-sub').textContent = topArtist ? `${fmtNum(topArtist.plays)} plays (${pctText(pctOf(topArtist.plays, total))}) · top artist so far` : 'your favorite band';
    $('kpi-fav-genre').textContent = favGenre;
    $('kpi-fav-genre-sub').textContent = topGenre ? `${fmtNum(topGenre.plays)} plays (${pctText(pctOf(topGenre.plays, total))}) · top genre so far` : 'your favorite genre';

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
      $('spot-artist-meta').textContent = `${fmtNum(topArtist.plays)} plays (${share.toFixed(1)}%) · ${fmtTime(topArtist.seconds)} listened`;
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
      $('spot-song-foot').textContent = `${fmtNum(topSong.plays)} plays (${pctText(pctOf(topSong.plays, total))}) · ${fmtTime(topSong.seconds)} listened`;
    } else {
      $('spot-song-art').innerHTML = artBox('');
      $('spot-song').textContent = '—';
      $('spot-song-meta').textContent = 'No tracked plays yet';
      $('spot-song-foot').textContent = 'Your most played song will show up here';
    }
  }

  function renderTopArtists(s) {
    const list = (s.artists || []).slice(0, 15);
    const el = $('top-artists');
    if (!list.length) {
      el.innerHTML = '<div class="empty-line">Play some music to see your top artists.</div>';
      return;
    }
    const max = Math.max(1, ...list.map((a) => Number(a.plays) || 0));
    const total = Number(s.totalPlays) || 0;
    el.innerHTML = list.map((a, i) => {
      const pct = Math.max(4, ((Number(a.plays) || 0) / max) * 100);
      return `<div class="bar-row">
        <div class="bar-rank">${i + 1}</div>
        <div class="bar-main">
          <div class="bar-top">
            <span class="bar-name">${esc(a.name)}</span>
            <span class="bar-stat">${fmtNum(a.plays)} plays (${pctText(pctOf(a.plays, total))}) · ${fmtTime(a.seconds)}</span>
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
    const list = (s.songs || []).slice(0, 25);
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
      <div class="song-plays"><b>${fmtNum(song.plays)}</b><span>${fmtShortTime(song.seconds)} · ${pctText(pctOf(song.plays, s.totalPlays))}</span></div>
    </div>`).join('');
  }

  const ROSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><defs><linearGradient id="fact-rose-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8bd4"/><stop offset="0.5" stop-color="#c9b6ff"/><stop offset="1" stop-color="#62ecff"/></linearGradient></defs><path fill="url(#fact-rose-gradient)" d="m17.988 5.141l.002.001l-.435 3.04l-.106.55a5.65 5.65 0 0 1-3.406 3.883c-.451.176-.572.186-1.043.295v2.366c.83-.579 1.697-1.045 2.66-1.367c.376-.126.782-.245 1.183-.235c.417.011.81.195 1.027.565c.559.951-.544 1.872-1.188 2.389l-.821.598A9.2 9.2 0 0 1 13 18.461V21c-.047.822-.946 1.326-1.626.781c-.245-.197-.357-.473-.374-.781v-.761l-.224-.429c-.249-.457-.516-.849-.895-1.204a4.47 4.47 0 0 1-2.827-.2c-1.299-.547-3.026-2.624-2.169-4.107c.849-1.471 3.522-1.022 4.64-.173c.673.51 1.152 1.199 1.475 1.97V12.91c-.471-.109-.593-.119-1.043-.295c-1.923-.752-3.174-2.421-3.513-4.433l-.434-3.04a2.43 2.43 0 0 1 1.471-2.583c1.171-.501 2.512-.271 3.714-.038a6 6 0 0 1 1.618-.527c1.799-.308 4.889.132 5.195 2.391c.044.329.014.424-.02.756"/></svg>';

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
      const pct = total > 0 ? (s.topSong.plays / total) * 100 : 0;
      facts.push([ROSE_ICON, `Your most played song is <b>${esc(s.topSong.title)}</b> by <b>${esc(s.topSong.artist)}</b> with <b>${fmtNum(s.topSong.plays)}</b> plays — ${pct.toFixed(1)}% of your plays.`]);
    }
    if (s.topAlbum) {
      const pct = total > 0 ? (s.topAlbum.plays / total) * 100 : 0;
      facts.push(['▣', `Most played album: <b>${esc(s.topAlbum.album)}</b> by <b>${esc(s.topAlbum.artist)}</b> (${fmtNum(s.topAlbum.plays)} plays — ${pct.toFixed(1)}% of your plays).`]);
    }
    if (Number(s.busiestHour) >= 0) {
      const hrPlays = Number(s.busiestHourPlays) || 0;
      const pct = total > 0 ? (hrPlays / total) * 100 : 0;
      facts.push(['◷', `Your peak listening hour is <b>${fmtHour(Number(s.busiestHour))}</b> — ${hrPlays > 0 ? `<b>${fmtNum(hrPlays)}</b> plays (${pct.toFixed(1)}% of all plays)` : "that's when you press play the most"}.`]);
    }
    if (Number(s.busiestWeekday) >= 0 && Number(s.busiestWeekday) < 7) {
      const dayPlays = Number(s.busiestWeekdayPlays) || 0;
      const pct = total > 0 ? (dayPlays / total) * 100 : 0;
      facts.push(['☀', `<b>${WEEKDAYS_LONG[Number(s.busiestWeekday)]}</b> is your biggest music day of the week${dayPlays > 0 ? ` — <b>${fmtNum(dayPlays)}</b> plays (${pct.toFixed(1)}% of the week)` : ''}.`]);
    }
    const hours = Number(s.totalSeconds) / 3600;
    const avg = total / Math.max(1, Number(s.activeDays) || 1);
    facts.push(['∞', `You've spent <b>${fmtTime(s.totalSeconds)}</b> (${hours.toFixed(1)} hours) with your music${scope}, averaging <b>${avg.toFixed(1)}</b> songs per active day.`]);

    el.innerHTML = facts.map(([ico, text]) => `<div class="fact"><span class="fact-ico">${ico}</span><div>${text}</div></div>`).join('');
  }

  function renderAlbums(s) {
    const list = (s.albums || []).slice(0, 12);
    const el = $('top-albums');
    if (!list.length) {
      el.innerHTML = '<div class="empty-line">Albums you play will collect here.</div>';
      return;
    }
    el.innerHTML = list.map((al) => `<div class="album-card">
      ${artBox(al.artUrl)}
      <div class="album-name" title="${esc(al.album)}">${esc(al.album)}</div>
      <div class="album-artist" title="${esc(al.artist)}">${esc(al.artist)}</div>
      <div class="album-plays">${fmtNum(al.plays)} plays (${pctText(pctOf(al.plays, s.totalPlays))}) · ${fmtShortTime(al.seconds)}</div>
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

  // ---------- Deep Stats Vault (tabs: Deep Stats / Habits / Records / Trends) ----------
  let activeInsightsTab = 'deep';

  function sumNums(list) {
    return (Array.isArray(list) ? list : []).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }
  function pctOf(part, total) {
    return total > 0 ? ((Number(part) || 0) / total) * 100 : 0;
  }
  function clampPct(n) {
    return Math.max(0, Math.min(100, Number(n) || 0));
  }
  function pctText(n) {
    return `${(Number(n) || 0).toFixed(1)}%`;
  }
  function withArticle(label) {
    const text = String(label || '').toLowerCase();
    return `${/^[aeiou]/i.test(text) ? 'an' : 'a'} ${text}`;
  }
  function miniStat(label, value, sub) {
    return `<div class="mini-stat">
      <div class="mini-stat-label">${esc(label)}</div>
      <div class="mini-stat-value">${esc(value)}</div>
      <div class="mini-stat-sub">${sub || ''}</div>
    </div>`;
  }
  function insightBars(items, opts) {
    opts = opts || {};
    if (!items || !items.length) return `<div class="empty-line">${esc(opts.empty || 'Play some music to see this.')}</div>`;
    const max = Math.max(1, ...items.map((it) => Number(it.value) || 0));
    return items.map((it, i) => {
      const raw = it.pct != null ? Number(it.pct) : ((Number(it.value) || 0) / max) * 100;
      const width = clampPct(raw);
      const color = it.color || PALETTE[i % PALETTE.length];
      return `<div class="insight-bar-row">
        <div class="insight-bar-top">
          <span class="insight-bar-name">${esc(it.label)}</span>
          <span class="insight-bar-val">${it.right || ''}</span>
        </div>
        <div class="insight-bar-track"><div class="insight-bar-fill" style="width:${Math.max(width, (Number(it.value) || 0) > 0 ? 3 : 0)}%;background:linear-gradient(90deg, ${color}, color-mix(in srgb, ${color} 60%, var(--t-cyan-soft)))"></div></div>
        ${it.sub ? `<div class="insight-bar-sub">${it.sub}</div>` : ''}
      </div>`;
    }).join('');
  }
  function getDaily(s) {
    return (Array.isArray(s && s.daily) ? s.daily : []).filter((d) => d && (d.date || d.label));
  }
  function dayTitle(d) {
    if (!d) return '';
    return d.label || fmtDate(d.date) || d.date || '';
  }
  function hourSegments(hourly) {
    const arr = Array.isArray(hourly) && hourly.length === 24 ? hourly.map((v) => Number(v) || 0) : new Array(24).fill(0);
    const range = (a, b) => { let sum = 0; for (let h = a; h <= b; h++) sum += arr[h] || 0; return sum; };
    const late = range(22, 23) + range(0, 4);
    const morning = range(5, 11);
    const afternoon = range(12, 16);
    const evening = range(17, 21);
    return { arr, late, morning, afternoon, evening, total: late + morning + afternoon + evening };
  }

  function renderPersona(s) {
    const total = Number(s.totalPlays) || 0;
    const archetypeEl = $('insight-archetype');
    const pillEl = $('insight-archetype-pill');
    const copyEl = $('insight-persona-copy');
    const metersEl = $('insight-persona-meters');
    if (!archetypeEl) return;
    if (total <= 0) {
      archetypeEl.textContent = 'Waiting for your first play';
      if (pillEl) pillEl.textContent = 'Your music DNA';
      if (copyEl) copyEl.textContent = 'Play some music and your listening personality will appear here.';
      if (metersEl) metersEl.innerHTML = '';
      return;
    }
    const genres = Array.isArray(s.genres) ? s.genres : [];
    const artists = Array.isArray(s.artists) ? s.artists : [];
    const topArtist = s.topArtist;
    const topGenre = s.topGenre;
    const uniqueSongs = Number(s.uniqueSongs) || 0;
    const uniqueArtists = Number(s.uniqueArtists) || 0;
    const repeats = Math.max(0, total - uniqueSongs);
    const repeatRate = pctOf(repeats, total);
    const seg = hourSegments(s.hourly);
    const segTotal = seg.total || total;
    const nightShare = pctOf(seg.late, segTotal);
    const morningShare = pctOf(seg.morning, segTotal);
    const eveningShare = pctOf(seg.evening, segTotal);
    const topArtistShare = topArtist ? pctOf(topArtist.plays, total) : 0;
    const topGenreShare = topGenre ? pctOf(topGenre.plays, total) : 0;
    const artistsPer100 = pctOf(uniqueArtists, total);

    const timeLabel = nightShare >= 30 ? 'Night Owl'
      : morningShare >= 30 ? 'Early Bird'
      : eveningShare >= 32 ? 'Evening Listener'
      : afternoonShare(s.hourly) >= 32 ? 'Afternoon Groover'
      : 'All-Day Listener';
    const tasteLabel = genres.length >= 8 ? 'Genre Explorer'
      : genres.length >= 4 ? 'Taste Adventurer'
      : 'Genre Loyalist';
    const habitLabel = repeatRate >= 25 ? 'Comfort Listener'
      : artistsPer100 >= 40 ? 'Discovery Seeker'
      : 'Balanced Listener';

    archetypeEl.textContent = `${timeLabel} · ${tasteLabel}`;
    if (pillEl) pillEl.textContent = habitLabel;
    if (copyEl) {
      copyEl.textContent = `You listen most like ${withArticle(timeLabel)} with ${genres.length} genre${genres.length === 1 ? '' : 's'} in rotation` +
        (topGenre ? ` (${topGenre.name} leads at ${topGenreShare.toFixed(1)}%)` : '') +
        `. ${repeatRate.toFixed(1)}% of plays are repeats, so you're ${withArticle(habitLabel)}.`;
    }
    if (metersEl) {
      const meters = [
        { label: 'Top artist focus', value: topArtistShare, right: pctText(topArtistShare), sub: topArtist ? `${esc(topArtist.name)} leads your rotation` : '' },
        { label: 'Repeat rate', value: repeatRate, right: pctText(repeatRate), sub: `${fmtNum(repeats)} repeat play${repeats === 1 ? '' : 's'}` },
        { label: 'Night-owl share', value: nightShare, right: pctText(nightShare), sub: '10 PM - 5 AM listening' },
        { label: 'Artist variety', value: clampPct(artistsPer100), right: `${fmtNum(uniqueArtists)} artists`, sub: `${artistsPer100.toFixed(1)} artists per 100 plays` },
        { label: 'Genre spread', value: clampPct((genres.length / 12) * 100), right: `${genres.length} genre${genres.length === 1 ? '' : 's'}`, sub: topGenre ? `${esc(topGenre.name)} is ${topGenreShare.toFixed(1)}% of plays` : 'Genres come from the Apple Music catalog' }
      ];
      metersEl.innerHTML = meters.map((m, i) => {
        const width = clampPct(m.value);
        const color = PALETTE[(i + 1) % PALETTE.length];
        return `<div class="persona-meter">
          <div class="persona-meter-top"><span>${esc(m.label)}</span><b>${esc(m.right)}</b></div>
          <div class="persona-meter-track"><div class="persona-meter-fill" style="width:${Math.max(width, 3)}%;background:linear-gradient(90deg, ${color}, var(--t-pink-soft))"></div></div>
          ${m.sub ? `<div class="persona-meter-sub">${m.sub}</div>` : ''}
        </div>`;
      }).join('');
    }
  }
  function afternoonShare(hourly) {
    const seg = hourSegments(hourly);
    return pctOf(seg.afternoon, seg.total || 1);
  }

  function renderNumbers(s) {
    const el = $('insight-numbers');
    if (!el) return;
    const total = Number(s.totalPlays) || 0;
    if (total <= 0) { el.innerHTML = '<div class="empty-line">Your listening numbers will fill in after your first play.</div>'; return; }
    const activeDays = Math.max(1, Number(s.activeDays) || 1);
    const uniqueSongs = Number(s.uniqueSongs) || 0;
    const uniqueArtists = Number(s.uniqueArtists) || 0;
    const uniqueAlbums = Number(s.uniqueAlbums) || 0;
    const repeats = Math.max(0, total - uniqueSongs);
    const artists = Array.isArray(s.artists) ? s.artists : [];
    const top10Plays = artists.slice(0, 10).reduce((sum, a) => sum + (Number(a.plays) || 0), 0);
    const genres = Array.isArray(s.genres) ? s.genres : [];
    const tiles = [
      miniStat('Avg song length', total > 0 ? fmtShortTime((Number(s.totalSeconds) || 0) / total) : '-', 'per play'),
      miniStat('Plays per active day', (total / activeDays).toFixed(1), `${fmtNum(activeDays)} active day${activeDays === 1 ? '' : 's'}`),
      miniStat('Time per active day', fmtShortTime((Number(s.totalSeconds) || 0) / activeDays), 'with music'),
      miniStat('Repeat plays', fmtNum(repeats), `${pctText(pctOf(repeats, total))} of plays`),
      miniStat('Songs per artist', uniqueArtists > 0 ? (uniqueSongs / uniqueArtists).toFixed(1) : '-', `${fmtNum(uniqueArtists)} artist${uniqueArtists === 1 ? '' : 's'}`),
      miniStat('Top 10 artists', pctText(pctOf(top10Plays, total)), 'of all plays'),
      miniStat('Genres explored', fmtNum(genres.length), genres[0] ? `${esc(genres[0].name)} leads` : 'no genre data yet'),
      miniStat('Unique albums', fmtNum(uniqueAlbums), `${fmtNum(uniqueSongs)} unique tracks`)
    ];
    el.innerHTML = tiles.join('');
  }

  function renderSongLengths(s) {
    const el = $('insight-lengths');
    const hint = $('insight-lengths-hint');
    if (!el) return;
    const songs = Array.isArray(s.songs) ? s.songs : [];
    const buckets = [
      { label: 'Under 2:00', min: 0, max: 120, color: '#4fffd0' },
      { label: '2:00 - 3:00', min: 120, max: 180, color: '#62ecff' },
      { label: '3:00 - 4:00', min: 180, max: 240, color: '#9d7bff' },
      { label: '4:00 - 5:00', min: 240, max: 300, color: '#ff8bd4' },
      { label: '5:00 and up', min: 300, max: Infinity, color: '#ff4fc4' }
    ].map((b) => ({ ...b, plays: 0, tracks: 0 }));
    let knownPlays = 0;
    songs.forEach((song) => {
      const dur = Number(song.durationSec) || 0;
      const plays = Number(song.plays) || 0;
      if (dur <= 0 || plays <= 0) return;
      const b = buckets.find((x) => dur >= x.min && dur < x.max);
      if (!b) return;
      b.plays += plays;
      b.tracks += 1;
      knownPlays += plays;
    });
    if (knownPlays <= 0) {
      el.innerHTML = '<div class="empty-line">Song lengths will appear after Apple Music metadata is filled in.</div>';
      if (hint) hint.textContent = 'short vs long';
      return;
    }
    if (hint) hint.textContent = `${fmtNum(knownPlays)} plays (${pctText(pctOf(knownPlays, Number(s.totalPlays) || 0))} of all plays) with track length`;
    el.innerHTML = insightBars(buckets.map((b) => ({
      label: b.label,
      value: b.plays,
      pct: pctOf(b.plays, knownPlays),
      color: b.color,
      right: `<b>${fmtNum(b.plays)}</b> plays · ${pctText(pctOf(b.plays, knownPlays))}`,
      sub: `${fmtNum(b.tracks)} track${b.tracks === 1 ? '' : 's'} in this range`
    })), { empty: 'Song lengths will appear after Apple Music metadata is filled in.' });
  }

  function renderDeepGenres(s) {
    const el = $('insight-deep-genres');
    if (!el) return;
    const genres = (Array.isArray(s.genres) ? s.genres : []).slice(0, 8);
    const total = Number(s.totalPlays) || 0;
    if (!genres.length) { el.innerHTML = '<div class="empty-line">Genre details will appear after your first plays.</div>'; return; }
    el.innerHTML = insightBars(genres.map((g, i) => ({
      label: g.name || 'Unknown',
      value: Number(g.plays) || 0,
      color: PALETTE[i % PALETTE.length],
      right: `<b>${fmtNum(g.plays)}</b> plays · ${fmtShortTime(g.seconds)}`,
      sub: `${pctText(pctOf(g.plays, total))} of plays · ${fmtNum(g.artists)} artist${Number(g.artists) === 1 ? '' : 's'}`
    })), { empty: 'Genre details will appear after your first plays.' });
  }

  function renderArtistDepth(s) {
    const el = $('insight-artist-depth');
    if (!el) return;
    const artists = Array.isArray(s.artists) ? s.artists : [];
    if (!artists.length) { el.innerHTML = '<div class="empty-line">Artist depth will build as you listen.</div>'; return; }
    const tiers = [
      { label: 'Superfans', range: '10+ plays', color: '#ff4fc4', count: 0 },
      { label: 'Regulars', range: '5 - 9 plays', color: '#9d7bff', count: 0 },
      { label: 'Rotations', range: '2 - 4 plays', color: '#62ecff', count: 0 },
      { label: 'One-play wonders', range: '1 play', color: '#4fffd0', count: 0 }
    ];
    artists.forEach((a) => {
      const p = Number(a.plays) || 0;
      if (p >= 10) tiers[0].count += 1;
      else if (p >= 5) tiers[1].count += 1;
      else if (p >= 2) tiers[2].count += 1;
      else if (p === 1) tiers[3].count += 1;
    });
    const totalArtists = artists.length;
    const maxCount = Math.max(1, ...tiers.map((t) => t.count));
    el.innerHTML = tiers.map((t) => {
      const share = pctOf(t.count, totalArtists);
      const width = clampPct((t.count / maxCount) * 100);
      return `<div class="tier-card">
        <div class="tier-top"><span class="tier-dot" style="background:${t.color};box-shadow:0 0 10px ${t.color}"></span><strong>${fmtNum(t.count)}</strong><span class="tier-of">of ${fmtNum(totalArtists)}</span></div>
        <div class="tier-label">${esc(t.label)}</div>
        <div class="tier-range">${esc(t.range)} · ${pctText(share)}</div>
        <div class="tier-track"><div class="tier-fill" style="width:${Math.max(width, t.count > 0 ? 4 : 0)}%;background:linear-gradient(90deg, ${t.color}, var(--t-cyan-soft))"></div></div>
      </div>`;
    }).join('');
  }

  function renderSourceMix(data) {
    const el = $('insight-source-mix');
    const note = $('insight-source-note');
    if (!el) return;
    const sources = (data && data.sources) || {};
    const rows = [
      { key: 'pc', label: 'PC', color: '#62ecff' },
      { key: 'iphone', label: 'iPhone', color: '#ff4fc4' },
      { key: 'android', label: 'Android', color: '#4fffd0' }
    ].map((r) => {
      const src = sources[r.key] || {};
      return { ...r, plays: Number(src.plays) || 0, seconds: Number(src.seconds) || 0 };
    });
    const total = rows.reduce((sum, r) => sum + r.plays, 0);
    if (total <= 0) {
      el.innerHTML = '<div class="empty-line">Device stats will show up after your first tracked plays.</div>';
      if (note) note.textContent = 'Connect a phone with ListenBrainz to add mobile plays.';
      return;
    }
    el.innerHTML = insightBars(rows.map((r) => ({
      label: r.label,
      value: r.plays,
      pct: pctOf(r.plays, total),
      color: r.color,
      right: `<b>${fmtNum(r.plays)}</b> plays · ${fmtShortTime(r.seconds)}`,
      sub: `${pctText(pctOf(r.plays, total))} of tracked plays`
    })));
    if (note) {
      const phone = rows[1].plays + rows[2].plays;
      note.textContent = phone > 0
        ? `${fmtNum(phone)} phone play${phone === 1 ? '' : 's'} (${pctText(pctOf(phone, total))} of tracked plays) synced through ListenBrainz.`
        : 'PC-only so far - connect a phone with ListenBrainz to add mobile plays.';
    }
  }

  function renderHabits(s, data) {
    const total = Number(s.totalPlays) || 0;
    const hourly = Array.isArray(s.hourly) && s.hourly.length === 24 ? s.hourly.map((v) => Number(v) || 0) : new Array(24).fill(0);
    const seg = hourSegments(hourly);
    const segTotal = seg.total || total;

    const todEl = $('insight-timeofday');
    const todNote = $('insight-timeofday-note');
    if (todEl) {
      if (segTotal <= 0) {
        todEl.innerHTML = '<div class="empty-line">Your time-of-day pattern will appear after a few plays.</div>';
        if (todNote) todNote.textContent = '';
      } else {
        const rows = [
          { label: 'Morning', range: '5 AM - 11 AM', value: seg.morning, color: '#4fffd0' },
          { label: 'Afternoon', range: '12 PM - 4 PM', value: seg.afternoon, color: '#62ecff' },
          { label: 'Evening', range: '5 PM - 9 PM', value: seg.evening, color: '#9d7bff' },
          { label: 'Late Night', range: '10 PM - 4 AM', value: seg.late, color: '#ff4fc4' }
        ];
        todEl.innerHTML = insightBars(rows.map((r) => ({
          label: r.label,
          value: r.value,
          pct: pctOf(r.value, segTotal),
          color: r.color,
          right: `<b>${fmtNum(r.value)}</b> plays · ${pctText(pctOf(r.value, segTotal))}`,
          sub: r.range
        })));
        if (todNote) {
          const peak = Number(s.busiestHour);
          todNote.textContent = peak >= 0 && Number(s.busiestHourPlays) > 0
            ? `Peak hour: ${fmtHour(peak)} with ${fmtNum(s.busiestHourPlays)} plays (${pctText(pctOf(s.busiestHourPlays, total))} of all plays).`
            : '';
        }
      }
    }

    const weekday = Array.isArray(s.weekday) && s.weekday.length === 7 ? s.weekday.map((v) => Number(v) || 0) : new Array(7).fill(0);
    const workday = weekday.slice(0, 5).reduce((a, b) => a + b, 0);
    const weekend = weekday[5] + weekday[6];
    const weekTotal = workday + weekend;
    const splitEl = $('insight-week-split');
    const weekTopEl = $('insight-week-top');
    if (splitEl) {
      if (weekTotal <= 0) {
        splitEl.innerHTML = '<div class="empty-line">Your weekday vs weekend split will show up here.</div>';
      } else {
        const workPct = pctOf(workday, weekTotal);
        const weekendPct = pctOf(weekend, weekTotal);
        splitEl.innerHTML = `<div class="split-head">
            <div><span>Workday</span><strong>${pctText(workPct)}</strong><small>${fmtNum(workday)} plays · Mon-Fri</small></div>
            <div class="right"><span>Weekend</span><strong>${pctText(weekendPct)}</strong><small>${fmtNum(weekend)} plays · Sat-Sun</small></div>
          </div>
          <div class="split-track" aria-label="Workday ${pctText(workPct)}, weekend ${pctText(weekendPct)}">
            <div class="split-fill work" style="width:${workPct}%"></div>
            <div class="split-fill weekend" style="width:${weekendPct}%"></div>
          </div>
          <div class="split-note">${weekend > workday ? 'Weekends are your music headquarters.' : workday > weekend ? 'Most of your listening happens Monday through Friday.' : 'You split your listening evenly across the week.'}</div>`;
      }
    }
    if (weekTopEl) {
      if (weekTotal <= 0) {
        weekTopEl.innerHTML = '';
      } else {
        const days = weekday.map((plays, i) => ({ label: WEEKDAYS_LONG[i], value: plays, color: PALETTE[(i + 2) % PALETTE.length] }))
          .filter((d) => d.value > 0)
          .sort((a, b) => b.value - a.value)
          .slice(0, 3);
        weekTopEl.innerHTML = insightBars(days.map((d) => ({
          label: d.label,
          value: d.value,
          color: d.color,
          right: `<b>${fmtNum(d.value)}</b> plays · ${pctText(pctOf(d.value, weekTotal))}`,
          sub: d.label === WEEKDAYS_LONG[Number(s.busiestWeekday)] ? 'Your #1 music day' : ''
        })));
      }
    }

    const clockEl = $('insight-clock');
    const topHoursEl = $('insight-top-hours');
    if (clockEl) {
      const maxHour = Math.max(1, ...hourly);
      const peak = Number(s.busiestHour);
      clockEl.innerHTML = hourly.map((v, h) => {
        const ratio = maxHour > 0 ? v / maxHour : 0;
        const cls = 'clock-cell' + (h === peak && v > 0 ? ' is-peak' : '') + (v === 0 ? ' is-zero' : '');
        return `<span class="${cls}" title="${fmtHour(h)} - ${fmtNum(v)} play${v === 1 ? '' : 's'} (${pctText(pctOf(v, total))} of all plays)"><i style="--heat:${ratio.toFixed(2)}"></i></span>`;
      }).join('');
    }
    if (topHoursEl) {
      const top = hourly.map((v, h) => ({ h, v })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 4);
      if (!top.length) {
        topHoursEl.innerHTML = '<div class="empty-line">Your top listening hours will show up here.</div>';
      } else {
        topHoursEl.innerHTML = top.map((x, i) => `<span class="top-hour-chip"><b>#${i + 1}</b> ${fmtHour(x.h)} <em>${fmtNum(x.v)} plays (${pctText(pctOf(x.v, total))})</em></span>`).join('');
      }
    }
  }

  function renderRecords(s, data) {
    const total = Number(s.totalPlays) || 0;
    const daily = getDaily(s);
    const maxDay = daily.reduce((best, d) => (!best || (Number(d.plays) || 0) > (Number(best.plays) || 0) ? d : best), null);
    const maxSecDay = daily.reduce((best, d) => (!best || (Number(d.seconds) || 0) > (Number(best.seconds) || 0) ? d : best), null);
    const songs = Array.isArray(s.songs) ? s.songs : [];
    let longest = null;
    let shortest = null;
    songs.forEach((song) => {
      const dur = Number(song.durationSec) || 0;
      if (dur <= 0) return;
      if (!longest || dur > Number(longest.durationSec)) longest = song;
      if (!shortest || dur < Number(shortest.durationSec)) shortest = song;
    });
    const recordsEl = $('insight-records-grid');
    if (recordsEl) {
      const recs = [
        { label: 'Biggest day', value: maxDay && Number(maxDay.plays) > 0 ? `${fmtNum(maxDay.plays)} plays` : '-', sub: maxDay && Number(maxDay.plays) > 0 ? `${dayTitle(maxDay)} · ${pctText(pctOf(maxDay.plays, total))} of plays · ${fmtShortTime(maxDay.seconds)}` : 'No daily data yet', color: '#ff4fc4' },
        { label: 'Longest day', value: maxSecDay && Number(maxSecDay.seconds) > 0 ? fmtShortTime(maxSecDay.seconds) : '-', sub: maxSecDay && Number(maxSecDay.seconds) > 0 ? `${dayTitle(maxSecDay)} · ${fmtNum(maxSecDay.plays)} plays (${pctText(pctOf(maxSecDay.plays, total))})` : 'No daily data yet', color: '#62ecff' },
        { label: 'Peak hour', value: Number(s.busiestHour) >= 0 && Number(s.busiestHourPlays) > 0 ? fmtHour(Number(s.busiestHour)) : '-', sub: Number(s.busiestHourPlays) > 0 ? `${fmtNum(s.busiestHourPlays)} plays (${pctText(pctOf(s.busiestHourPlays, total))})` : 'No plays yet', color: '#9d7bff' },
        { label: 'Top weekday', value: Number(s.busiestWeekday) >= 0 && Number(s.busiestWeekday) < 7 && Number(s.busiestWeekdayPlays) > 0 ? WEEKDAYS_LONG[Number(s.busiestWeekday)] : '-', sub: Number(s.busiestWeekdayPlays) > 0 ? `${fmtNum(s.busiestWeekdayPlays)} plays (${pctText(pctOf(s.busiestWeekdayPlays, total))})` : 'No plays yet', color: '#4fffd0' },
        { label: 'Top artist', value: s.topArtist && s.topArtist.name ? s.topArtist.name : '-', sub: s.topArtist ? `${fmtNum(s.topArtist.plays)} plays (${pctText(pctOf(s.topArtist.plays, total))}) · ${fmtNum(s.topArtist.songCount)} songs` : 'No plays yet', color: '#ff4fc4' },
        { label: 'Top genre', value: s.topGenre && s.topGenre.name ? s.topGenre.name : '-', sub: s.topGenre ? `${fmtNum(s.topGenre.plays)} plays (${pctText(pctOf(s.topGenre.plays, total))})` : 'No plays yet', color: '#62ecff' },
        { label: 'Top song', value: s.topSong && s.topSong.title ? s.topSong.title : '-', sub: s.topSong ? `${s.topSong.artist} · ${fmtNum(s.topSong.plays)} plays (${pctText(pctOf(s.topSong.plays, total))})` : 'No plays yet', color: '#9d7bff' },
        { label: 'Top album', value: s.topAlbum && s.topAlbum.album ? s.topAlbum.album : '-', sub: s.topAlbum ? `${s.topAlbum.artist} · ${fmtNum(s.topAlbum.plays)} plays (${pctText(pctOf(s.topAlbum.plays, total))})` : 'No plays yet', color: '#4fffd0' },
        { label: 'Longest track', value: longest ? longest.title : '-', sub: longest ? `${longest.artist} · ${fmtShortTime(longest.durationSec)}` : 'No length data yet', color: '#ff8bd4' },
        { label: 'Shortest track', value: shortest ? shortest.title : '-', sub: shortest ? `${shortest.artist} · ${fmtShortTime(shortest.durationSec)}` : 'No length data yet', color: '#6e8bff' }
      ];
      recordsEl.innerHTML = recs.map((r) => `<div class="record-tile" style="--rec-accent:${r.color}">
        <div class="record-label">${esc(r.label)}</div>
        <div class="record-value" title="${esc(r.value)}">${esc(r.value)}</div>
        <div class="record-sub">${esc(r.sub)}</div>
      </div>`).join('');
    }

    const streakEl = $('insight-streaks');
    const meterEl = $('insight-streak-meter');
    if (streakEl) {
      if (!daily.length) {
        streakEl.innerHTML = '<div class="empty-line">Your listening streaks will appear after a few days of plays.</div>';
        if (meterEl) meterEl.innerHTML = '';
      } else {
        let best = 0;
        let run = 0;
        let activeDays = 0;
        daily.forEach((d) => {
          if ((Number(d.plays) || 0) > 0) { activeDays += 1; run += 1; if (run > best) best = run; }
          else run = 0;
        });
        let current = 0;
        for (let i = daily.length - 1; i >= 0; i--) {
          if ((Number(daily[i].plays) || 0) > 0) current += 1;
          else break;
        }
        const consistency = pctOf(activeDays, daily.length);
        streakEl.innerHTML = [
          miniStat('Current streak', `${fmtNum(current)} day${current === 1 ? '' : 's'}`, 'ending today'),
          miniStat('Best streak', `${fmtNum(best)} day${best === 1 ? '' : 's'}`, `${daily.length}-day window`),
          miniStat('Active days', `${fmtNum(activeDays)} / ${fmtNum(daily.length)}`, 'days with a play'),
          miniStat('Consistency', pctText(consistency), 'of the last 30 days')
        ].join('');
        if (meterEl) {
          meterEl.innerHTML = `<div class="streak-meter-top"><span>Listening consistency</span><b>${pctText(consistency)}</b></div>
            <div class="streak-meter-track"><div class="streak-meter-fill" style="width:${clampPct(consistency)}%"></div></div>
            <div class="streak-meter-sub">${fmtNum(activeDays)} of ${fmtNum(daily.length)} days had at least one play · all-time active days: ${fmtNum(s.activeDays)}</div>`;
        }
      }
    }

    const milestonesEl = $('insight-milestones');
    if (milestonesEl) {
      // Milestones count on-stream plays; demo/snapshots without a stream bucket fall back to the shown total.
      const streamTotal = data && data.stream ? Number(data.stream.totalPlays) : NaN;
      const milestoneTotal = Number.isFinite(streamTotal) ? streamTotal : total;
      const next100 = milestoneTotal > 0 ? (Math.floor(milestoneTotal / 100) + 1) * 100 : 100;
      const next1000 = milestoneTotal > 0 ? (Math.floor(milestoneTotal / 1000) + 1) * 1000 : 1000;
      const prev100 = Math.max(0, next100 - 100);
      const prev1000 = Math.max(0, next1000 - 1000);
      const pct100 = milestoneTotal <= 0 ? 0 : clampPct(((milestoneTotal - prev100) / 100) * 100);
      const pct1000 = milestoneTotal <= 0 ? 0 : clampPct(((milestoneTotal - prev1000) / Math.min(1000, next1000)) * 100);
      const since = fmtDate(s.trackingSince);
      const daysTracked = s.trackingSince ? Math.max(1, Math.ceil((Date.now() - new Date(s.trackingSince).getTime()) / 86400000)) : 0;
      milestonesEl.innerHTML = `
        <div class="milestone-item">
          <div class="milestone-top"><span>Next 100 on-stream fireworks</span><b>${fmtNum(next100)}</b></div>
          <div class="milestone-track"><div class="milestone-fill cyan" style="width:${pct100}%"></div></div>
          <div class="milestone-sub">${fmtNum(milestoneTotal)} songs on stream · ${fmtNum(Math.max(0, next100 - milestoneTotal))} to go</div>
        </div>
        <div class="milestone-item">
          <div class="milestone-top"><span>Next huge 1,000 on-stream show</span><b>${fmtNum(next1000)}</b></div>
          <div class="milestone-track"><div class="milestone-fill pink" style="width:${pct1000}%"></div></div>
          <div class="milestone-sub">${fmtNum(milestoneTotal)} songs on stream · ${fmtNum(Math.max(0, next1000 - milestoneTotal))} to go</div>
        </div>
        <div class="milestone-meta">${since ? `Tracking since ${esc(since)}` : 'Tracking starts with your first play'}${daysTracked ? ` · ${fmtNum(daysTracked)} day${daysTracked === 1 ? '' : 's'} tracked` : ''} · ${fmtNum(s.activeDays)} active day${s.activeDays === 1 ? '' : 's'}</div>`;
    }
  }

  function renderTrends(s, data) {
    const daily = getDaily(s);
    const total = Number(s.totalPlays) || 0;

    const chartEl = $('insight-trend-chart');
    const hintEl = $('insight-trend-hint');
    const summaryEl = $('insight-trend-summary');
    if (chartEl) {
      if (!daily.length) {
        chartEl.innerHTML = '<div class="empty-line">Your 30-day trend will appear after a few days of plays.</div>';
        if (hintEl) hintEl.textContent = 'plays per day';
        if (summaryEl) summaryEl.innerHTML = '';
      } else {
        const maxPlays = Math.max(1, ...daily.map((d) => Number(d.plays) || 0));
        let bestDay = null;
        let total30 = 0;
        let sec30 = 0;
        let active30 = 0;
        daily.forEach((d) => {
          const p = Number(d.plays) || 0;
          total30 += p;
          sec30 += Number(d.seconds) || 0;
          if (p > 0) active30 += 1;
          if (!bestDay || p > (Number(bestDay.plays) || 0)) bestDay = d;
        });
        if (hintEl) hintEl.textContent = `${fmtNum(total30)} plays (${pctText(pctOf(total30, total))} of all plays) over ${daily.length} days`;
        chartEl.innerHTML = daily.map((d, i) => {
          const p = Number(d.plays) || 0;
          const h = p > 0 ? Math.max(5, (p / maxPlays) * 100) : 2;
          const isBest = bestDay && d === bestDay && p > 0;
          const isLast = i === daily.length - 1;
          const lbl = d.label || fmtDate(d.date) || '';
          const showLabel = i === 0 || isLast || i % 5 === 0;
          return `<div class="trend-col" title="${esc(lbl)} - ${fmtNum(p)} plays (${pctText(pctOf(p, total))} of all plays) - ${fmtShortTime(d.seconds)}">
            <div class="trend-bar-wrap"><div class="trend-bar ${isBest ? 'best' : ''} ${p === 0 ? 'zero' : ''} ${isLast ? 'today' : ''}" style="height:${h}%"></div></div>
            <div class="trend-label">${showLabel ? esc(lbl) : ''}</div>
          </div>`;
        }).join('');
        if (summaryEl) {
          summaryEl.innerHTML = [
            miniStat('30-day plays', fmtNum(total30), `${fmtNum(active30)} active day${active30 === 1 ? '' : 's'} · ${pctText(pctOf(total30, total))} of all plays`),
            miniStat('30-day time', fmtShortTime(sec30), 'with music'),
            miniStat('Avg per day', (total30 / Math.max(1, daily.length)).toFixed(1), 'plays per calendar day'),
            miniStat('Best day', bestDay && Number(bestDay.plays) > 0 ? `${fmtNum(bestDay.plays)} plays` : '-', bestDay ? `${dayTitle(bestDay)} · ${pctText(pctOf(bestDay.plays, total))} of all plays` : 'No plays yet')
          ].join('');
        }
      }
    }

    const momEl = $('insight-momentum');
    const momTiles = $('insight-momentum-tiles');
    if (momEl) {
      if (daily.length < 14) {
        momEl.innerHTML = '<div class="empty-line">A full two weeks of daily data is needed for momentum.</div>';
        if (momTiles) momTiles.innerHTML = '';
      } else {
        const last7 = daily.slice(-7);
        const prev7 = daily.slice(-14, -7);
        const lastPlays = last7.reduce((sum, d) => sum + (Number(d.plays) || 0), 0);
        const prevPlays = prev7.reduce((sum, d) => sum + (Number(d.plays) || 0), 0);
        const lastSec = last7.reduce((sum, d) => sum + (Number(d.seconds) || 0), 0);
        const prevSec = prev7.reduce((sum, d) => sum + (Number(d.seconds) || 0), 0);
        const delta = lastPlays - prevPlays;
        const change = prevPlays > 0 ? (delta / prevPlays) * 100 : (lastPlays > 0 ? 100 : 0);
        const up = delta > 0;
        const down = delta < 0;
        momEl.innerHTML = `<div class="momentum-big ${up ? 'up' : down ? 'down' : 'flat'}">${up ? '▲' : down ? '▼' : '•'} ${prevPlays > 0 ? pctText(Math.abs(change)) : (lastPlays > 0 ? 'New' : '0%')}</div>
          <div class="momentum-label">${up ? 'more plays than the previous 7 days' : down ? 'fewer plays than the previous 7 days' : 'same pace as the previous 7 days'}</div>`;
        if (momTiles) {
          momTiles.innerHTML = [
            miniStat('Last 7 days', `${fmtNum(lastPlays)} plays`, `${fmtShortTime(lastSec)} · ${pctText(pctOf(lastPlays, total))} of all plays`),
            miniStat('Previous 7 days', `${fmtNum(prevPlays)} plays`, `${fmtShortTime(prevSec)} · ${pctText(pctOf(prevPlays, total))} of all plays`),
            miniStat('7-day average', (lastPlays / 7).toFixed(1), 'plays per day'),
            miniStat('Weekly change', `${delta > 0 ? '+' : ''}${fmtNum(delta)} plays`, prevPlays > 0 ? `${change >= 0 ? '+' : ''}${change.toFixed(0)}% vs prior week` : 'No prior week data')
          ].join('');
        }
      }
    }

    const weeksEl = $('insight-weeks');
    if (weeksEl) {
      if (daily.length < 7) {
        weeksEl.innerHTML = '<div class="empty-line">Weekly totals will appear after a full week of plays.</div>';
      } else {
        const labels = ['Last 7 days', '8-14 days ago', '15-21 days ago', '22-28 days ago'];
        const weeks = [];
        for (let w = 0; w < 4; w++) {
          const end = daily.length - w * 7;
          if (end <= 0) break;
          const start = Math.max(0, end - 7);
          const chunk = daily.slice(start, end);
          const plays = chunk.reduce((sum, d) => sum + (Number(d.plays) || 0), 0);
          const seconds = chunk.reduce((sum, d) => sum + (Number(d.seconds) || 0), 0);
          weeks.push({ label: labels[w], plays, seconds, days: chunk.length });
        }
        weeksEl.innerHTML = insightBars(weeks.map((w, i) => ({
          label: w.label,
          value: w.plays,
          color: PALETTE[(i + 3) % PALETTE.length],
          right: `<b>${fmtNum(w.plays)}</b> plays · ${fmtShortTime(w.seconds)}`,
          sub: `${fmtNum(w.days)} day${w.days === 1 ? '' : 's'} · ${pctText(pctOf(w.plays, total))} of all plays`
        })));
      }
    }

    const topDaysEl = $('insight-top-days');
    if (topDaysEl) {
      const topDays = daily.slice().sort((a, b) => (Number(b.plays) || 0) - (Number(a.plays) || 0)).filter((d) => (Number(d.plays) || 0) > 0).slice(0, 5);
      topDaysEl.innerHTML = insightBars(topDays.map((d, i) => ({
        label: `#${i + 1} · ${dayTitle(d)}`,
        value: Number(d.plays) || 0,
        color: PALETTE[(i + 5) % PALETTE.length],
        right: `<b>${fmtNum(d.plays)}</b> plays · ${fmtShortTime(d.seconds)}`,
        sub: `${pctText(pctOf(d.plays, total))} of all plays`
      })), { empty: 'No listening days in the last 30 days yet.' });
    }
  }

  function renderSkips(s) {
    const el = $('insight-skip-numbers');
    if (!el) return;
    const sk = s.skips || {};
    const total = Number(sk.total) || 0;
    const hint = $('insight-skips-hint');
    const depthEl = $('insight-skip-depth');
    const songsEl = $('insight-skip-songs');
    const footEl = $('insight-skip-foot');
    if (total <= 0) {
      if (hint) hint.textContent = 'who, when & how deep';
      el.innerHTML =
        miniStat('Total skips', '0', 'none tracked yet') +
        miniStat('Average skip point', '-', 'press next early') +
        miniStat('Most skipped song', '-', 'builds as you skip') +
        miniStat('Peak skip hour', '-', 'builds as you skip');
      if (depthEl) depthEl.innerHTML = '<div class="empty-line">Skip stats start building the first time you press next before a song ends on PC.</div>';
      if (songsEl) songsEl.innerHTML = '<div class="empty-line">No skipped songs yet.</div>';
      if (footEl) footEl.textContent = 'Phone listens only sync after a song counts as played, so skips are tracked from PC playback.';
      return;
    }
    const hourly = Array.isArray(sk.hourly) && sk.hourly.length === 24 ? sk.hourly.map((v) => Number(v) || 0) : new Array(24).fill(0);
    const topHours = hourly.map((v, h) => ({ h, v })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 3);
    const topHour = Number(sk.topHour);
    const song = sk.mostSkippedSong;
    const artist = sk.mostSkippedArtist;
    const deepest = sk.deepest;
    const rate = Number(sk.ratePct) || 0;
    const avgPct = Number(sk.avgDepthPct) || 0;
    const avgSec = Number(sk.avgDepthSec) || 0;
    if (hint) hint.textContent = `${fmtNum(total)} skip${total === 1 ? '' : 's'} · ${pctText(rate)} of PC plays`;
    el.innerHTML = [
      miniStat('Total skips', fmtNum(total), `${fmtNum(sk.eligible)} PC plays · ${pctText(rate)} skipped`),
      miniStat('Average skip point', `${avgPct.toFixed(0)}% in`, `about ${fmtShortTime(avgSec)} into a song`),
      miniStat('Most skipped song', song && song.title ? song.title : '-', song ? `${esc(song.artist)} · ${fmtNum(song.skips)} skip${Number(song.skips) === 1 ? '' : 's'} · ${pctText(song.skipRatePct)} of its plays` : 'No skips yet'),
      miniStat('Most skipped artist', artist && artist.name ? artist.name : '-', artist ? `${fmtNum(artist.skips)} skips across ${fmtNum(artist.songs)} song${Number(artist.songs) === 1 ? '' : 's'}` : 'No skips yet'),
      miniStat('Peak skip hour', topHour >= 0 && Number(sk.topHourCount) > 0 ? fmtHour(topHour) : '-', topHour >= 0 && Number(sk.topHourCount) > 0 ? `${fmtNum(sk.topHourCount)} skip${Number(sk.topHourCount) === 1 ? '' : 's'} · ${pctText(pctOf(sk.topHourCount, total))} of skips` : 'No skips yet'),
      miniStat('Deepest skip', deepest ? `${Math.round(Number(deepest.pct) || 0)}% in` : '-', deepest ? `${esc(deepest.title)} — ${esc(deepest.artist)} · ${fmtShortTime(deepest.positionSec)} of ${fmtShortTime(deepest.durationSec)}` : 'No skips yet')
    ].join('');
    const buckets = [
      { label: '0-10% · first few seconds', color: '#4fffd0' },
      { label: '10-25% · barely started', color: '#62ecff' },
      { label: '25-50% · finding its feet', color: '#6e8bff' },
      { label: '50-75% · past the halfway mark', color: '#9d7bff' },
      { label: '75-90% · almost made it', color: '#ff8bd4' },
      { label: '90-100% · right at the end', color: '#ff4fc4' }
    ];
    const counts = Array.isArray(sk.depthBuckets) && sk.depthBuckets.length === 6 ? sk.depthBuckets.map((v) => Number(v) || 0) : new Array(6).fill(0);
    if (depthEl) depthEl.innerHTML = insightBars(buckets.map((b, i) => ({
      label: b.label,
      value: counts[i],
      pct: pctOf(counts[i], total),
      color: b.color,
      right: `<b>${fmtNum(counts[i])}</b> skip${counts[i] === 1 ? '' : 's'} · ${pctText(pctOf(counts[i], total))}`
    })), { empty: 'No skips yet.' });
    const topSongs = Array.isArray(sk.topSongs) ? sk.topSongs.slice(0, 5) : [];
    if (songsEl) songsEl.innerHTML = insightBars(topSongs.map((x, i) => ({
      label: `${x.title || 'Unknown title'} — ${x.artist || 'Unknown artist'}`,
      value: Number(x.skips) || 0,
      color: PALETTE[i % PALETTE.length],
      right: `<b>${fmtNum(x.skips)}</b> skip${Number(x.skips) === 1 ? '' : 's'} · ${pctText(pctOf(x.skips, total))}`,
      sub: `${fmtNum(x.plays)} play${Number(x.plays) === 1 ? '' : 's'} · ${pctText(x.skipRatePct)} of its plays skipped`
    })), { empty: 'No skipped songs yet.' });
    if (footEl) {
      const bits = [];
      if (topHours.length) bits.push('Top skip hours: ' + topHours.map((x) => `${fmtHour(x.h)} (${fmtNum(x.v)})`).join(', '));
      if (sk.topSource && sk.topSource.name) bits.push(`Most skips on ${sk.topSource.name} (${fmtNum(sk.topSource.skips)})`);
      if (Number(sk.lostSeconds) > 0) bits.push(`${fmtShortTime(sk.lostSeconds)} left on the table before skips`);
      footEl.textContent = bits.join(' · ');
    }
  }

  function renderInsights(data, s, mode) {
    if (!s) return;
    renderPersona(s);
    renderNumbers(s);
    renderSongLengths(s);
    renderDeepGenres(s);
    renderArtistDepth(s);
    renderSourceMix(data || {});
    renderSkips(s);
    renderHabits(s, data || {});
    renderRecords(s, data || {});
    renderTrends(s, data || {});
  }

  function initInsightTabs() {
    const tabs = Array.from(document.querySelectorAll('[data-insights-tab]'));
    const panels = Array.from(document.querySelectorAll('[data-insights-panel]'));
    if (!tabs.length) return;
    const insightsTabs = $('insights-tabs');
    const insightsThumb = insightsTabs ? insightsTabs.querySelector('.insights-thumb') : null;
    function placeInsightsThumb() {
      if (!insightsTabs || !insightsThumb) return;
      const active = tabs.find((b) => b.classList.contains('active'));
      if (!active) return;
      const wrapRect = insightsTabs.getBoundingClientRect();
      const btnRect = active.getBoundingClientRect();
      insightsThumb.style.left = (btnRect.left - wrapRect.left - insightsTabs.clientLeft) + 'px';
      insightsThumb.style.width = btnRect.width + 'px';
    }
    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.insightsTab;
        if (!tab) return;
        activeInsightsTab = tab;
        if (insightsTabs) insightsTabs.dataset.tab = tab;
        tabs.forEach((b) => {
          const on = b.dataset.insightsTab === tab;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panels.forEach((panel) => {
          const on = panel.dataset.insightsPanel === tab;
          panel.classList.toggle('active', on);
          panel.hidden = !on;
        });
        placeInsightsThumb();
      });
    });
    placeInsightsThumb();
    window.addEventListener('resize', placeInsightsThumb);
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
    if (modeToggle && modeToggle.classList.contains('mode-seg')) {
      modeToggle.dataset.mode = mode;
      modeToggle.querySelectorAll('.mode-seg-btn').forEach((b) => {
        const on = b.dataset.mode === mode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    } else {
      const modeLabel = $('mode-badge-label');
      if (modeLabel) modeLabel.textContent = meta.badge;
      else if (modeToggle) modeToggle.textContent = meta.badge;
      if (modeToggle) {
        modeToggle.dataset.mode = mode;
        if (modeToggle.tagName === 'BUTTON') {
          const modeNames = { stream: 'On Stream', offstream: 'Off Stream', all: 'All Plays' };
          const nextMode = mode === 'stream' ? 'offstream' : (mode === 'offstream' ? 'all' : 'stream');
          modeToggle.setAttribute('aria-checked', mode === 'stream' ? 'true' : 'false');
          modeToggle.setAttribute('aria-label', modeNames[mode] + ' stats showing. Switch to ' + modeNames[nextMode] + ' stats.');
          modeToggle.title = 'Click to cycle: ' + modeNames[mode] + ' → ' + modeNames[nextMode];
        }
      }
    }
    $('scope-desc').textContent = typeof meta.desc === 'function' ? meta.desc(liveNow) : meta.desc;
    const scopeTabs = $('scope-tabs');
    if (scopeTabs) scopeTabs.dataset.mode = mode;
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
    if (modeToggle && modeToggle.classList.contains('mode-seg')) {
      modeToggle.querySelectorAll('.mode-seg-btn').forEach((b) => {
        b.addEventListener('click', () => setMode(b.dataset.mode));
      });
    } else if (modeToggle && modeToggle.tagName === 'BUTTON') {
      modeToggle.addEventListener('click', () => {
        const order = ['stream', 'offstream', 'all'];
        setMode(order[(order.indexOf(activeMode) + 1) % order.length]);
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
    renderInsights(data, s, mode);
    if (window.RoseRewindMusicFacts && (!SALES_PREVIEW || SALES_TIER !== 'free')) {
      window.RoseRewindMusicFacts.maybeShow(data, {
        enabled: SNAPSHOT || DEMO,
        owner: (typeof window.ROSE_REWIND_OWNER_NAME === 'string' && window.ROSE_REWIND_OWNER_NAME.trim()) || 'Tami',
        downloadUrl: (typeof window.ROSE_REWIND_DOWNLOAD_URL === 'string' && window.ROSE_REWIND_DOWNLOAD_URL.trim()) ||
          (SNAPSHOT ? 'download.html' : 'https://tamirose216-code.github.io/rose-rewind/download.html')
      });
    }
  }

  function buildDemo() {
    const looteArt = 'https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/93/79/ca/9379cafb-2eb6-0f2b-2337-167551c00960/19UMGIM49896.rgb.jpg/300x300bb.jpg';
    const songs = [
      ["She's All Yours", 'Loote', 'lost - EP', 'Pop', 68, 17340, looteArt],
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
    ].map(([title, artist, album, genre, plays, seconds, artUrl], i) => ({
      title, artist, album, genre, artUrl: artUrl || '', plays, seconds,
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
      ['lost - EP', 'Loote', 'Pop', 112, 24700, looteArt],
      ['High Without Your Love', 'Loote', 'Pop', 86, 18300],
      ['Lover', 'Taylor Swift', 'Pop', 64, 17840],
      ['Short n\' Sweet', 'Sabrina Carpenter', 'Pop', 58, 13920],
      ['Future Nostalgia', 'Dua Lipa', 'Dance Pop', 47, 13110],
      ['Think Later', 'Tate McRae', 'Pop', 39, 9420],
      ['After Hours', 'The Weeknd', 'R&B', 33, 9880],
      ['Endless Summer Vacation', 'Miley Cyrus', 'Pop', 28, 7820]
    ].map(([album, artist, genre, plays, seconds, artUrl]) => ({ album, artist, genre, artUrl: artUrl || '', plays, seconds }));

    const recent = [];
    for (let i = 0; i < 16; i++) {
      const song = songs[i % songs.length];
      const minutesAgo = i === 0 ? 2 : i * 17 + 3;
      recent.push({
        title: song.title, artist: song.artist, album: song.album, genre: song.genre, artUrl: song.artUrl || '',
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
      sources: {
        pc: { plays: 1180, seconds: 247000 },
        iphone: { plays: 90, seconds: 18700 },
        android: { plays: 14, seconds: 2860 }
      },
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
        active: true, playing: true, title: "She's All Yours", artist: 'Loote',
        album: 'lost - EP', genre: 'Pop', artUrl: looteArt, position: 42, duration: 162
      },
      skips: {
        total: 83, eligible: 1180, ratePct: 7.0, avgDepthPct: 38.4, avgDepthSec: 71.5, lostSeconds: 6420,
        hourly: [1, 0, 2, 0, 0, 0, 1, 2, 3, 4, 5, 4, 6, 7, 5, 4, 6, 7, 8, 8, 10, 6, 3, 1],
        depthBuckets: [30, 11, 18, 14, 7, 3],
        topHour: 20, topHourCount: 9,
        mostSkippedSong: { title: 'All The Time', artist: 'Loote', skips: 6, plays: 29, skipRatePct: 20.7 },
        mostSkippedArtist: { name: 'Loote', skips: 21, songs: 6 },
        topSource: { name: 'Opera GX', skips: 61 },
        deepest: { title: 'Cruel Summer', artist: 'Taylor Swift', pct: 96.0, positionSec: 165, durationSec: 172, at: new Date().toISOString(), source: 'Opera GX' },
        topSongs: [
          { title: 'All The Time', artist: 'Loote', skips: 6, plays: 29, skipRatePct: 20.7 },
          { title: 'No Good', artist: 'Loote', skips: 5, plays: 39, skipRatePct: 12.8 },
          { title: 'greedy', artist: 'Tate McRae', skips: 5, plays: 21, skipRatePct: 23.8 },
          { title: 'Flowers', artist: 'Miley Cyrus', skips: 4, plays: 15, skipRatePct: 26.7 },
          { title: 'Backseat', artist: 'Loote', skips: 4, plays: 33, skipRatePct: 12.1 }
        ]
      }
    };
  }

  const DEMO_DATA = DEMO ? buildDemo() : null;

  // ---------- On-stream milestone fireworks (every 100th, BIG TIME HUGE every 1,000th while live) ----------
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
    const defaultKicker = huge ? '★ BIG TIME HUGE ON STREAM MILESTONE ★' : '♪ On Stream Milestone ♪';
    const defaultSub = huge ? 'SONGS ON STREAM — WHAT A MASSIVE ACHIEVEMENT!' : 'songs on stream — keep the music going!';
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

  function initMusicArcade() {
    const opener = $('music-arcade-open');
    const modal = $('music-arcade-modal');
    if (!opener || !modal || DEMO || SNAPSHOT) return;

    const closeButton = $('music-arcade-close');
    const awardsTab = $('music-arcade-tab-awards');
    const gemTab = $('music-arcade-tab-gem');
    const awardsPanel = $('music-arcade-panel-awards');
    const gemPanel = $('music-arcade-panel-gem');
    const awardsContent = $('music-arcade-awards-content');
    const gemContent = $('music-arcade-gem-content');
    const rerollButton = $('music-arcade-reroll');
    const tabs = [
      { button: awardsTab, panel: awardsPanel, name: 'awards' },
      { button: gemTab, panel: gemPanel, name: 'gem' }
    ];
    let returnFocus = null;
    let awardsLoading = false;
    let awardsLoaded = false;
    const pickedGems = new Set();

    opener.hidden = false;

    function selectTab(name, moveFocus) {
      const selected = tabs.find((tab) => tab.name === name);
      if (!selected) return;
      tabs.forEach((tab) => {
        const active = tab === selected;
        tab.button.classList.toggle('active', active);
        tab.button.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.button.tabIndex = active ? 0 : -1;
        tab.panel.hidden = !active;
      });
      if (moveFocus) selected.button.focus();
      if (name === 'awards') loadAwards();
    }

    function awardCard(label, value, detail) {
      if (!value) return '';
      return `<article class="music-arcade-award">
        <div class="music-arcade-award-title">${esc(label)}</div>
        <div class="music-arcade-award-value">${esc(value)}</div>
        <div class="music-arcade-award-meta">${esc(detail)}</div>
      </article>`;
    }

    function renderAwards(period) {
      if (!period || Number(period.totalPlays) <= 0) {
        awardsContent.innerHTML = '<div class="music-arcade-empty">No plays were tracked last month. Your awards are waiting for the next encore.</div>';
        return;
      }
      const song = period.topSong || {};
      const artist = period.topArtist || {};
      const genre = period.topGenre || {};
      const cards = [
        awardCard('Loop Legend', song.title, `${song.artist || 'Unknown artist'} · ${fmtNum(song.plays)} plays`),
        awardCard('Artist Takeover', artist.name, `${fmtNum(artist.plays)} plays`),
        awardCard('Genre Era', genre.name, `${fmtNum(genre.plays)} plays`)
      ].filter(Boolean);
      awardsContent.innerHTML =
        `<div class="music-arcade-period">${esc(period.label || 'LAST MONTH')}</div>` +
        (cards.length ? cards.join('') : '<div class="music-arcade-empty">No awards to hand out yet.</div>');
    }

    async function loadAwards() {
      if (awardsLoaded || awardsLoading) return;
      awardsLoading = true;
      awardsContent.innerHTML = '<div class="music-arcade-empty">Opening the envelope…</div>';
      try {
        const res = await fetch('/credits-stats?ts=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        renderAwards(data.lastMonth);
        awardsLoaded = true;
      } catch (e) {
        awardsContent.textContent = 'Could not load the awards right now. Switch tabs and try again.';
      } finally {
        awardsLoading = false;
      }
    }

    function songKey(song) {
      return [song.title, song.artist, song.album].map((part) => String(part || '').trim().toLowerCase()).join('|');
    }

    function showForgottenGem() {
      const songs = Array.isArray(latestData && latestData.songs)
        ? latestData.songs.filter((song) => Number(song.plays) > 0)
        : [];
      if (!songs.length) {
        gemContent.innerHTML = '<div class="music-arcade-empty">No tracked songs yet. Play some music first.</div>';
        return;
      }
      const lessPlayed = songs.slice(25);
      let candidates = (lessPlayed.length ? lessPlayed : songs).filter((song) => !pickedGems.has(songKey(song)));
      if (!candidates.length) candidates = songs.filter((song) => !pickedGems.has(songKey(song)));
      if (!candidates.length) {
        gemContent.innerHTML = '<div class="music-arcade-empty">You found every gem this round. Close and reopen for another spin.</div>';
        return;
      }

      const weights = candidates.map((song) => 1 / Math.max(1, Number(song.plays) || 1));
      let roll = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
      let chosen = candidates[candidates.length - 1];
      for (let i = 0; i < candidates.length; i++) {
        roll -= weights[i];
        if (roll < 0) { chosen = candidates[i]; break; }
      }
      pickedGems.add(songKey(chosen));
      gemContent.innerHTML = `<article class="music-arcade-gem-card">
        ${artBox(chosen.artUrl)}
        <div class="music-arcade-gem-info">
          <div class="music-arcade-gem-title">${esc(chosen.title || 'Unknown title')}</div>
          <div class="music-arcade-gem-artist">${esc(chosen.artist || 'Unknown artist')}</div>
          <div class="music-arcade-gem-meta">${fmtNum(chosen.plays)} tracked play${Number(chosen.plays) === 1 ? '' : 's'} · ${esc(chosen.album || 'Album unknown')}</div>
        </div>
      </article>`;
    }

    function openModal() {
      returnFocus = document.activeElement;
      modal.hidden = false;
      document.body.classList.add('music-arcade-lock');
      awardsLoaded = false;
      pickedGems.clear();
      selectTab('awards', false);
      awardsTab.focus();
    }

    function closeModal() {
      modal.hidden = true;
      document.body.classList.remove('music-arcade-lock');
      pickedGems.clear();
      if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
    }

    opener.addEventListener('click', openModal);
    closeButton.addEventListener('click', closeModal);
    modal.querySelector('[data-music-arcade-close]').addEventListener('click', closeModal);
    rerollButton.addEventListener('click', showForgottenGem);
    awardsTab.addEventListener('click', () => selectTab('awards', false));
    gemTab.addEventListener('click', () => selectTab('gem', false));
    modal.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.target === awardsTab || event.target === gemTab) {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'Home' || event.key === 'End') {
          event.preventDefault();
          const next = event.key === 'Home' ? 'awards'
            : (event.key === 'End' ? 'gem'
              : (event.target === awardsTab ? 'gem' : 'awards'));
          selectTab(next, true);
        }
      }
      if (event.key === 'Tab') {
        const focusable = Array.from(modal.querySelectorAll('button, [role="tabpanel"]'))
          .filter((element) => !element.disabled && !element.closest('[hidden]'));
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) { event.preventDefault(); return; }
        if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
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
      trackTotalPlays(data.stream && data.stream.totalPlays);
      renderStats(data);
    } catch (e) {
      console.warn('[music-stats] refresh failed:', e);
    }
  }

  initDemoControls();
  initModeControls();
  initInsightTabs();
  initMusicArcade();
  refresh();
  setInterval(refresh, SNAPSHOT ? 60000 : 4000);

  // Installable phone app (PWA). Works on GitHub Pages (HTTPS) and localhost.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((e) => console.warn('[music-stats] service worker registration failed:', e));
    });
  }
})();
