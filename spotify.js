/* Spotify page — top tracks/artists, recently played, now playing, and first-run sign-in. */
(function () {
  'use strict';

  const PARAMS = new URLSearchParams(window.location.search);
  const DEMO = PARAMS.get('demo') === '1';
  const SNAPSHOT = window.ROSE_REWIND_SPOTIFY_SNAPSHOT === true && !DEMO;
  const STATS_URL = DEMO ? '' : (SNAPSHOT ? 'spotify.json' : '/spotify-stats');
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');

  let currentData = null;
  let currentRange = 'short_term';
  let justConnected = PARAMS.get('connected') === '1' && !SNAPSHOT && !DEMO;
  let errorBanner = '';
  let connectedTimer = null;

  const ERROR_MESSAGES = {
    access_denied: 'Spotify Premium sign-in was cancelled. Click Sign in with Spotify Premium whenever you are ready.',
    invalid_state: 'That sign-in link expired. Click Sign in with Spotify Premium to try again.',
    state_expired: 'That sign-in link took too long. Click Sign in with Spotify Premium to try again.',
    missing_code: 'Spotify Premium did not send a login code. Click Sign in with Spotify Premium to try again.',
    not_configured: 'Add your Spotify Premium Client ID and Client Secret first, then sign in.',
    token_exchange_failed: 'Spotify Premium did not accept the login. Double-check the Client ID, Client Secret and redirect URI in your Spotify Premium app settings.',
    token_exchange_failed_invalid_client: 'Spotify Premium rejected the Client ID or Client Secret. Copy them again from your Spotify Premium app settings.',
    token_exchange_failed_invalid_grant: 'The login code expired. Click Sign in with Spotify Premium to try again.',
    token_exchange_failed_redirect_uri: 'The redirect URI does not match. It must be exactly http://127.0.0.1:8790/spotify-callback'
  };

  const NOTE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v12"/><ellipse cx="6.5" cy="18" rx="2.6" ry="2"/><ellipse cx="16.5" cy="16" rx="2.6" ry="2"/></svg>';
  const PREMIUM_ACK_KEY = 'roseRewindSpotifyPremiumAck';

  function fmtDuration(ms) {
    const total = Math.round((Number(ms) || 0) / 1000);
    if (total <= 0) return '';
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }
  function fmtDateTime(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    } catch (e) { return ''; }
  }
  function fmtTime(iso) {
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    } catch (e) { return ''; }
  }
  function fmtDay(iso) {
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      const now = new Date();
      const sameYear = d.getFullYear() === now.getFullYear();
      return d.toLocaleDateString('en-US', sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) { return ''; }
  }
  function artBox(url, cls) {
    const c = cls || 'spot-art';
    const img = url ? `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()">` : '';
    return `<div class="${c}">${img}</div>`;
  }
  function showAlert(html, kind) {
    const el = $('spotify-alert');
    el.className = 'spot-alert' + (kind ? ' ' + kind : '');
    el.innerHTML = html;
  }
  function hideAlert() {
    const el = $('spotify-alert');
    el.className = 'spot-alert hidden';
    el.innerHTML = '';
  }

  // ---------- status card (not configured / sign in / error) ----------
  function renderStatusCard(status, data) {
    const el = $('spotify-status');
    let html = '';
    if (status === 'not_configured') {
      if (SNAPSHOT) {
        html = `<div class="spot-status-icon">${NOTE_ICON}</div>
          <h2>Spotify Premium stats coming soon</h2>
          <p>Spotify Premium isn't connected yet — check back after the next snapshot.</p>`;
      } else {
        html = `<div class="spot-status-icon">${NOTE_ICON}</div>
          <h2>Use Spotify Premium? Click here instead!</h2>
          <p>Connect your Spotify Premium account to see your top tracks, top artists, recently played and what's on right now. One tiny setup step first.</p>
          <div class="spot-form" id="spot-form">
            <p class="spot-form-title">Paste your Spotify Premium app keys</p>
            <p class="spot-form-sub">In the <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener">Spotify Premium Developer Dashboard</a>, create an app with redirect URI <code>http://127.0.0.1:8790/spotify-callback</code>, then paste its Client ID and Client Secret here.</p>
            <div class="spot-form-row">
              <div class="spot-field"><label for="spot-client-id">Client ID</label><input id="spot-client-id" type="text" autocomplete="off" spellcheck="false" placeholder="Client ID" /></div>
              <div class="spot-field"><label for="spot-client-secret">Client Secret</label><input id="spot-client-secret" type="password" autocomplete="off" spellcheck="false" placeholder="Client Secret" /></div>
            </div>
            <div class="spot-form-actions">
              <a class="spot-link-btn" href="#setup" id="spot-open-guide">How do I get these? See setup steps ↓</a>
              <button type="button" class="spot-btn" id="spot-save-connect">Save &amp; Sign in with Spotify Premium</button>
            </div>
            <p class="spot-form-error hidden" id="spot-form-error"></p>
          </div>
          <p class="spot-status-small">Saved only on this PC · spotify-config.json · never published</p>`;
      }
    } else if (status === 'not_connected') {
      if (SNAPSHOT) {
        html = `<div class="spot-status-icon">${NOTE_ICON}</div>
          <h2>Spotify Premium stats coming soon</h2>
          <p>Spotify Premium isn't connected yet — check back after the next snapshot.</p>`;
      } else {
        html = `<div class="spot-status-icon">${NOTE_ICON}</div>
          <h2>Use Spotify Premium? Click here instead!</h2>
          <p>Spotify Premium is ready. Sign in to see your top tracks, top artists and recently played.</p>
          <div class="spot-status-actions">
            <a class="spot-btn" href="/spotify-login" id="spot-signin-link">Sign in with Spotify Premium →</a>
          </div>
          <p class="spot-status-small">You'll go to Spotify Premium to log in and approve read-only access, then come straight back here.</p>`;
      }
    } else {
      if (SNAPSHOT) {
        html = `<div class="spot-status-icon">${NOTE_ICON}</div>
          <h2>Spotify Premium stats aren't available right now</h2>
          <p>Check back after the next snapshot.</p>`;
      } else {
        const msg = data.message || 'Something went wrong while talking to Spotify Premium.';
        html = `<div class="spot-status-icon">${NOTE_ICON}</div>
          <h2>Spotify Premium needs a quick refresh</h2>
          <p>${esc(msg)}</p>
          <div class="spot-status-actions">
            <a class="spot-btn" href="/spotify-login">Sign in with Spotify Premium again →</a>
            <button type="button" class="spot-btn ghost" id="spot-recheck">Try again</button>
          </div>
          <p class="spot-status-small">If this keeps happening, check the Client ID, Client Secret and redirect URI in your Spotify Premium app settings.</p>`;
      }
    }
    el.innerHTML = html;
    el.hidden = false;
    wireStatusEvents(status);
  }

  function wireStatusEvents(status) {
    const signIn = document.getElementById('spot-signin-link');
    if (signIn) signIn.addEventListener('click', () => { errorBanner = ''; });
    const saveBtn = document.getElementById('spot-save-connect');
    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        const idEl = $('spot-client-id');
        const secretEl = $('spot-client-secret');
        const errEl = $('spot-form-error');
        const clientId = (idEl.value || '').trim();
        const clientSecret = (secretEl.value || '').trim();
        if (!clientId || !clientSecret) {
          errEl.textContent = 'Paste both the Client ID and the Client Secret from your Spotify Premium app settings.';
          errEl.classList.remove('hidden');
          return;
        }
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving…';
        errEl.classList.add('hidden');
        try {
          const res = await fetch('/spotify-config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clientId, clientSecret })
          });
          const out = await res.json();
          if (!res.ok || !out.ok) throw new Error(out.error || ('HTTP ' + res.status));
          saveBtn.textContent = 'Opening Spotify Premium sign-in…';
          errorBanner = '';
          window.location.href = '/spotify-login';
        } catch (e) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save & Sign in with Spotify Premium';
          errEl.textContent = 'Could not save those keys. Is the local Rose Rewind server running?';
          errEl.classList.remove('hidden');
        }
      });
    }
    const guideLink = document.getElementById('spot-open-guide');
    if (guideLink) {
      guideLink.addEventListener('click', () => {
        const d = $('setup-details');
        if (d) d.open = true;
      });
    }
    const recheck = document.getElementById('spot-recheck');
    if (recheck) recheck.addEventListener('click', () => refresh(true));
  }

  // ---------- live stats ----------
  function renderNowPlaying(np) {
    const el = $('np-card');
    if (!np || !np.title) {
      el.innerHTML = `<div class="np-idle">
        ${artBox('', 'np-art')}
        <div>
          <div class="np-idle-title">Nothing playing on Spotify Premium right now</div>
          <div class="np-idle-sub">Start a song in Spotify Premium and it will show up here.</div>
        </div>
      </div>`;
      return;
    }
    const playing = !!np.isPlaying;
    const label = playing ? 'Now Playing' : 'Paused on Spotify Premium';
    const dur = Number(np.durationMs) || 0;
    const prog = Math.max(0, Math.min(dur, Number(np.progressMs) || 0));
    const pct = dur > 0 ? Math.max(0, Math.min(100, (prog / dur) * 100)) : 0;
    const titleHtml = np.url ? `<a href="${esc(np.url)}" target="_blank" rel="noopener">${esc(np.title)}</a>` : esc(np.title);
    el.innerHTML = `<div class="np-inner">
      ${artBox(np.albumArt, 'np-art')}
      <div class="np-meta">
        <div class="np-label ${playing ? 'playing' : 'paused'}"><span class="np-dot"></span>${label}</div>
        <div class="np-title">${titleHtml}</div>
        <div class="np-artist">${esc(np.artist || '')}</div>
        ${np.album ? `<div class="np-album">${esc(np.album)}</div>` : ''}
        ${dur > 0 ? `<div class="np-progress"><div class="np-progress-fill" style="width:${pct.toFixed(1)}%"></div></div>
        <div class="np-times"><span>${esc(fmtDuration(prog))}</span><span>${esc(fmtDuration(dur))}</span></div>` : ''}
      </div>
    </div>`;
  }

  function renderProfile(data) {
    const el = $('profile-card');
    const p = data.profile || {};
    const name = p.displayName || 'Spotify Premium listener';
    const initial = (name.trim().charAt(0) || '♪').toUpperCase();
    const avatar = `<div class="profile-avatar"><span>${esc(initial)}</span>${p.image ? `<img src="${esc(p.image)}" alt="" onerror="this.remove()">` : ''}</div>`;
    const top = data.top || {};
    const allArtists = ((top.artists || {}).long_term) || [];
    const shortTracks = ((top.tracks || {}).short_term) || [];
    const bestArtist = allArtists[0] ? allArtists[0].name : '';
    const bestTrack = shortTracks[0] ? shortTracks[0].title : '';
    const bestTrackArtist = shortTracks[0] ? (shortTracks[0].artist || '') : '';
    const recentCount = (data.recentlyPlayed || []).length;
    const stamp = fmtDateTime(data.generatedAt);
    const nameHtml = p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name);
    const monthVal = bestTrack
      ? `${esc(bestTrack)}${bestTrackArtist ? ` <small>· ${esc(bestTrackArtist)}</small>` : ''}`
      : '—';
    el.innerHTML = `<div class="profile-head">
      ${avatar}
      <div>
        <div class="profile-name">${nameHtml}</div>
        <div class="profile-tag">${SNAPSHOT ? 'Public snapshot' : 'Spotify Premium connected'}${stamp ? ' · synced ' + esc(stamp) : ''}</div>
      </div>
    </div>
    <div class="profile-facts">
      <div class="profile-fact"><span class="lbl">#1 Artist · All Time</span><span class="val" title="${esc(bestArtist || '—')}">${bestArtist ? esc(bestArtist) : '—'}</span></div>
      <div class="profile-fact"><span class="lbl">#1 Track · Last 4 Weeks</span><span class="val" title="${esc((bestTrack + (bestTrackArtist ? ' · ' + bestTrackArtist : '')) || '—')}">${monthVal}</span></div>
      <div class="profile-fact"><span class="lbl">Recently Played</span><span class="val">${fmtNum(recentCount)} <small>tracks in the latest batch</small></span></div>
    </div>
    <a class="profile-link" href="${esc(p.url || 'https://open.spotify.com/')}" target="_blank" rel="noopener">Open Spotify Premium ↗</a>`;
  }

  function trackRow(t, i, showRank) {
    const title = esc(t.title || 'Unknown title');
    const subParts = [];
    if (t.artist) subParts.push(t.artist);
    if (t.album) subParts.push(t.album);
    const sub = subParts.map(esc).join(' · ');
    const dur = fmtDuration(t.durationMs);
    const inner = `${showRank ? `<span class="spot-rank">${i + 1}</span>` : ''}${artBox(t.albumArt, 'spot-art')}
      <div class="spot-row-meta">
        <div class="spot-row-title">${title}</div>
        <div class="spot-row-sub">${sub || 'Track'}</div>
      </div>
      ${dur && showRank ? `<span class="spot-dur">${esc(dur)}</span>` : ''}
      <span class="spot-open" aria-hidden="true">↗</span>`;
    return t.url
      ? `<a class="spot-row ${showRank ? ('top' + (i + 1)) : ''}" href="${esc(t.url)}" target="_blank" rel="noopener" title="Open in Spotify Premium">${inner}</a>`
      : `<div class="spot-row ${showRank ? ('top' + (i + 1)) : ''}">${inner}</div>`;
  }

  function artistRow(a, i) {
    const name = esc(a.name || 'Unknown artist');
    const genres = (a.genres || []).slice(0, 3);
    const sub = genres.length
      ? `<div class="spot-genres">${genres.map((g) => `<span class="spot-genre">${esc(g)}</span>`).join('')}</div>`
      : `<div class="spot-row-sub">Artist</div>`;
    const inner = `<span class="spot-rank">${i + 1}</span>${artBox(a.image, 'spot-art round')}
      <div class="spot-row-meta">
        <div class="spot-row-title">${name}</div>
        ${sub}
      </div>
      <span class="spot-open" aria-hidden="true">↗</span>`;
    return a.url
      ? `<a class="spot-row top${i + 1}" href="${esc(a.url)}" target="_blank" rel="noopener" title="Open in Spotify Premium">${inner}</a>`
      : `<div class="spot-row top${i + 1}">${inner}</div>`;
  }

  function renderTop() {
    const top = (currentData && currentData.top) || {};
    const tracks = ((top.tracks || {})[currentRange]) || [];
    const artists = ((top.artists || {})[currentRange]) || [];
    const tracksEl = $('top-tracks');
    const artistsEl = $('top-artists');
    if (tracks.length) {
      tracksEl.innerHTML = tracks.slice(0, 10).map((t, i) => trackRow(t, i, true)).join('');
    } else {
      tracksEl.innerHTML = '<div class="spot-empty">No top tracks for this time range yet. Play a little Spotify Premium first!</div>';
    }
    if (artists.length) {
      artistsEl.innerHTML = artists.slice(0, 10).map((a, i) => artistRow(a, i)).join('');
    } else {
      artistsEl.innerHTML = '<div class="spot-empty">No top artists for this time range yet. Play a little Spotify Premium first!</div>';
    }
    Array.prototype.forEach.call(document.querySelectorAll('.range-tab'), (btn) => {
      const on = btn.getAttribute('data-range') === currentRange;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function renderRecent(list) {
    const el = $('recent-list');
    if (!list || !list.length) {
      el.innerHTML = '<div class="spot-empty">No recently played tracks from Spotify Premium yet.</div>';
      const hint = $('recent-hint');
      if (hint) hint.textContent = 'latest first';
      return;
    }
    const hint = $('recent-hint');
    if (hint) hint.textContent = `${fmtNum(list.length)} tracks · latest first`;
    el.innerHTML = list.slice(0, 50).map((r) => {
      const time = fmtTime(r.playedAt) || '';
      const day = fmtDay(r.playedAt) || '';
      const inner = `${artBox(r.albumArt, 'spot-art')}
        <div class="spot-row-meta">
          <div class="spot-row-title">${esc(r.title || 'Unknown title')}</div>
          <div class="spot-row-sub">${esc([r.artist, r.album].filter(Boolean).join(' · ') || 'Track')}</div>
        </div>
        <span class="spot-when" title="${esc(fmtDateTime(r.playedAt))}"><b>${esc(time)}</b>${esc(day)}</span>
        <span class="spot-open" aria-hidden="true">↗</span>`;
      return r.url
        ? `<a class="spot-row" href="${esc(r.url)}" target="_blank" rel="noopener" title="Open in Spotify Premium">${inner}</a>`
        : `<div class="spot-row">${inner}</div>`;
    }).join('');
  }

  function updateHeader(data, live) {
    const stamp = fmtDateTime(SNAPSHOT ? (data.snapshotAt || data.generatedAt) : data.generatedAt);
    if (SNAPSHOT) {
      $('snapshot-badge').classList.remove('hidden');
      $('spotify-updated').innerHTML = `Public snapshot${stamp ? ' · updated <b>' + esc(stamp) + '</b>' : ''}`;
      $('spotify-footer-note').textContent = `Public snapshot${stamp ? ' · updated ' + stamp : ''}`;
      $('spotify-footer-links').innerHTML = '<a href="./">Full Rose Rewind</a> · <a href="./spotify.html">Reload page</a> · <a href="?demo=1">Demo preview</a> · <a href="contact.html">Contact</a>';
    } else {
      $('snapshot-badge').classList.add('hidden');
      if (live) {
        $('spotify-updated').innerHTML = `Live from Spotify Premium${stamp ? ' · synced <b>' + esc(stamp) + '</b>' : ''}`;
      } else {
        $('spotify-updated').textContent = 'Spotify Premium is not connected yet.';
      }
    }
  }

  function render(data) {
    currentData = data || {};
    const status = currentData.status || 'ok';
    const live = status === 'ok' || status === 'stale' || DEMO;
    document.body.classList.toggle('snapshot-mode', SNAPSHOT);
    $('snapshot-badge').classList.toggle('hidden', !SNAPSHOT);
    const statusEl = $('spotify-status');
    const liveEl = $('spotify-live');
    statusEl.hidden = live;
    liveEl.classList.toggle('hidden', !live);
    updateHeader(currentData, live);

    if (!live) {
      hideAlert();
      if (errorBanner) showAlert(esc(errorBanner), '');
      renderStatusCard(status, currentData);
      const d = $('setup-details');
      if (d && !SNAPSHOT) d.open = (status === 'not_configured');
      return;
    }

    if (SNAPSHOT) {
      $('setup-details').open = false;
    }
    renderNowPlaying(currentData.nowPlaying);
    renderProfile(currentData);
    renderTop();
    renderRecent(currentData.recentlyPlayed);

    const warn = [];
    if (status === 'stale') warn.push(currentData.warning || 'Showing the last good Spotify Premium data.');
    if (Array.isArray(currentData.warnings) && currentData.warnings.length) warn.push(...currentData.warnings);
    if (justConnected) {
      showAlert('<b>Spotify Premium connected!</b> Your stats are now live below.', 'ok');
      justConnected = false;
      if (connectedTimer) clearTimeout(connectedTimer);
      connectedTimer = setTimeout(() => { if (currentData && (currentData.status === 'ok' || currentData.status === 'stale')) hideAlert(); }, 6000);
    } else if (warn.length) {
      showAlert('<b>Heads up:</b> ' + esc(warn.join(' ')), 'warn');
    } else if (errorBanner) {
      showAlert(esc(errorBanner), '');
    } else {
      hideAlert();
    }
  }

  // ---------- demo data ----------
  function buildDemo() {
    const now = Date.now();
    const looteArt = 'https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/93/79/ca/9379cafb-2eb6-0f2b-2337-167551c00960/19UMGIM49896.rgb.jpg/300x300bb.jpg';
    const mkTrack = (title, artist, album, ms, albumArt) => ({ id: '', title, artist, artists: [artist], album, albumArt: albumArt || '', url: 'https://open.spotify.com/', durationMs: ms, explicit: false });
    const mkArtist = (name, genres) => ({ id: '', name, image: '', url: 'https://open.spotify.com/', genres });
    const rotate = (arr, n) => arr.slice(n).concat(arr.slice(0, n));
    const tracks = [
      mkTrack("She's All Yours", 'Loote', 'lost - EP', 162000, looteArt),
      mkTrack('Espresso', 'Sabrina Carpenter', "Short n' Sweet", 175000),
      mkTrack('Cruel Summer', 'Taylor Swift', 'Lover', 178000),
      mkTrack('Blinding Lights', 'The Weeknd', 'After Hours', 200000),
      mkTrack('vampire', 'Olivia Rodrigo', 'GUTS', 219000),
      mkTrack('Good Luck, Babe!', 'Chappell Roan', 'Good Luck, Babe!', 218000),
      mkTrack('BIRDS OF A FEATHER', 'Billie Eilish', 'HIT ME HARD AND SOFT', 220000),
      mkTrack("That's So True", 'Gracie Abrams', 'The Secret of Us', 166000),
      mkTrack('Hot in Herre', 'Nelly', 'Nellyville', 229000),
      mkTrack('High Without Your Love', 'Loote', 'High Without Your Love', 193000),
      mkTrack('Paint The Town Red', 'Doja Cat', 'Scarlet', 231000),
      mkTrack('greedy', 'Tate McRae', 'THINK LATER', 131000)
    ];
    const artists = [
      mkArtist('Loote', ['pop', 'electropop']),
      mkArtist('Taylor Swift', ['pop', 'dance pop']),
      mkArtist('Sabrina Carpenter', ['pop', 'dance pop']),
      mkArtist('The Weeknd', ['pop', 'r&b']),
      mkArtist('Olivia Rodrigo', ['pop', 'alt z']),
      mkArtist('Chappell Roan', ['pop', 'synthpop']),
      mkArtist('Billie Eilish', ['pop', 'electropop']),
      mkArtist('Gracie Abrams', ['pop', 'indie pop']),
      mkArtist('Dua Lipa', ['pop', 'dance pop']),
      mkArtist('Tate McRae', ['pop', 'dance pop']),
      mkArtist('Doja Cat', ['pop', 'rap']),
      mkArtist('Nelly', ['rap', 'hip hop']),
      mkArtist('Ariana Grande', ['pop', 'r&b']),
      mkArtist('Ava Max', ['pop', 'dance pop'])
    ];
    const recent = tracks.slice(0, 10).map((t, i) => ({
      playedAt: new Date(now - (i * 11 + 2) * 60000).toISOString(),
      id: t.id, title: t.title, artist: t.artist, artists: t.artists, album: t.album,
      albumArt: t.albumArt, url: t.url, durationMs: t.durationMs
    }));
    return {
      status: 'ok', configured: true, connected: true, generatedAt: new Date(now).toISOString(),
      profile: { id: 'demo', displayName: 'Tami', image: '', url: 'https://open.spotify.com/' },
      nowPlaying: Object.assign({}, tracks[0], { isPlaying: true, progressMs: 74000, type: 'track' }),
      recentlyPlayed: recent,
      top: {
        tracks: {
          short_term: tracks.slice(0, 10),
          medium_term: rotate(tracks, 2).slice(0, 10),
          long_term: rotate(tracks, 4).slice(0, 10)
        },
        artists: {
          short_term: artists.slice(0, 10),
          medium_term: rotate(artists, 2).slice(0, 10),
          long_term: rotate(artists, 4).slice(0, 10)
        }
      },
      warnings: []
    };
  }

  // ---------- fetching + events ----------
  async function refresh(force) {
    try {
      if (DEMO) { render(buildDemo()); return; }
      const sep = STATS_URL.indexOf('?') >= 0 ? '&' : '?';
      const url = STATS_URL + sep + (force && !SNAPSHOT ? 'refresh=1&' : '') + 'ts=' + Date.now();
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      render(data);
    } catch (e) {
      console.warn('[music-spotify] refresh failed:', e);
      if (!currentData) showAlert('Could not load Spotify Premium stats right now. Check that the Rose Rewind server is running and try again.', 'warn');
    }
  }

  // Clean the one-time OAuth query params from the address bar.
  if ((justConnected || PARAMS.get('spotify_error')) && window.history && window.history.replaceState) {
    try { window.history.replaceState({}, document.title, window.location.pathname); } catch (e) {}
  }
  if (PARAMS.get('spotify_error') && !SNAPSHOT && !DEMO) {
    const errKey = PARAMS.get('spotify_error');
    errorBanner = ERROR_MESSAGES[errKey] || ('Spotify Premium sign-in failed (' + errKey + '). Click Sign in with Spotify Premium to try again.');
  }

  Array.prototype.forEach.call(document.querySelectorAll('.range-tab'), (btn) => {
    btn.addEventListener('click', () => {
      const r = btn.getAttribute('data-range');
      if (!r || r === currentRange) return;
      currentRange = r;
      renderTop();
    });
  });

  const refreshBtn = $('spotify-refresh');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      refreshBtn.disabled = true;
      refreshBtn.textContent = 'Refreshing…';
      refresh(true).finally(() => {
        refreshBtn.disabled = false;
        refreshBtn.textContent = 'Refresh now';
      });
    });
  }
  const disconnectBtn = $('spotify-disconnect');
  if (disconnectBtn) {
    disconnectBtn.addEventListener('click', async () => {
      if (!window.confirm('Disconnect Spotify Premium from Rose Rewind? You can sign in again anytime.')) return;
      try { await fetch('/spotify-disconnect', { method: 'POST' }); } catch (e) {}
      currentData = null;
      refresh(true);
    });
  }

  // ---------- "WAIT! Do you have Spotify Premium?" pop-up ----------
  const premiumModal = $('premium-modal');
  function showPremiumModal() {
    if (!premiumModal) return;
    const alt = $('premium-alt');
    const body = $('premium-body');
    const yesActs = $('premium-actions-yes');
    const noActs = $('premium-actions-no');
    if (alt) alt.classList.add('hidden');
    if (body) body.classList.remove('hidden');
    if (yesActs) yesActs.classList.remove('hidden');
    if (noActs) noActs.classList.add('hidden');
    premiumModal.hidden = false;
    document.body.classList.add('premium-lock');
    const yesBtn = $('premium-yes');
    if (yesBtn) { setTimeout(() => { try { yesBtn.focus(); } catch (e) {} }, 30); }
  }
  function hidePremiumModal() {
    if (!premiumModal) return;
    premiumModal.hidden = true;
    document.body.classList.remove('premium-lock');
    try { sessionStorage.setItem(PREMIUM_ACK_KEY, '1'); } catch (e) {}
  }
  if (premiumModal) {
    let premiumAcked = false;
    try { premiumAcked = sessionStorage.getItem(PREMIUM_ACK_KEY) === '1'; } catch (e) {}
    if (!premiumAcked) showPremiumModal();
    const yesBtn = $('premium-yes');
    if (yesBtn) yesBtn.addEventListener('click', hidePremiumModal);
    const anywayBtn = $('premium-anyway');
    if (anywayBtn) anywayBtn.addEventListener('click', hidePremiumModal);
    const noBtn = $('premium-no');
    if (noBtn) {
      noBtn.addEventListener('click', () => {
        const body = $('premium-body');
        const alt = $('premium-alt');
        const yesActs = $('premium-actions-yes');
        const noActs = $('premium-actions-no');
        if (body) body.classList.add('hidden');
        if (alt) alt.classList.remove('hidden');
        if (yesActs) yesActs.classList.add('hidden');
        if (noActs) noActs.classList.remove('hidden');
        const dlg = premiumModal.querySelector('.premium-dialog');
        if (dlg) dlg.scrollTop = 0;
      });
    }
    const whyBtn = $('premium-ribbon-btn');
    if (whyBtn) whyBtn.addEventListener('click', showPremiumModal);
  }

  // Copy buttons inside the setup guide.
  document.addEventListener('click', (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest('.copy-btn') : null;
    if (!btn) return;
    const target = document.getElementById(btn.getAttribute('data-copy-target'));
    if (!target) return;
    const text = target.textContent;
    function done() {
      const old = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = old; }, 1600);
    }
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
  });

  document.addEventListener('visibilitychange', () => { if (!document.hidden && !DEMO) refresh(false); });

  refresh(false);
  setInterval(() => { if (!document.hidden && !DEMO) refresh(false); }, SNAPSHOT || DEMO ? 60000 : 15000);

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((e) => console.warn('[music-spotify] service worker registration failed:', e));
    });
  }
})();
