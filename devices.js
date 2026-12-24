/* PC vs Mobile device tracker page */
(function () {
  'use strict';

  const DEMO = new URLSearchParams(window.location.search).get('demo') === '1';
  const SNAPSHOT = window.ROSE_REWIND_DEVICE_SNAPSHOT === true && !DEMO;
  const STATS_URL = DEMO ? '' : (SNAPSHOT ? 'devices.json' : '/device-stats');
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');
  const WEEKDAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const PC_ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>';
  const PHONE_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.5 18.4h3"/></svg>';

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
    h = Number(h);
    if (h < 0 || isNaN(h)) return '—';
    if (h === 0) return '12 AM';
    if (h === 12) return '12 PM';
    return h > 12 ? `${h - 12} PM` : `${h} AM`;
  }
  function fmtDate(d) {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function dateKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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

  function ensureDeviceShape(d, id) {
    d = d || {};
    d.id = id;
    d.label = d.label || (id === 'iphone' ? 'Mobile' : 'PC');
    d.shortLabel = d.shortLabel || d.label;
    d.subtitle = d.subtitle || (id === 'iphone' ? 'iPhone + Android via ListenBrainz' : 'Browsers + Apple Music desktop app');
    d.plays = Number(d.plays) || 0;
    d.seconds = Number(d.seconds) || 0;
    d.avgSecondsPerPlay = Number(d.avgSecondsPerPlay) || 0;
    d.activeDays = Number(d.activeDays) || 0;
    d.sharePlaysPct = Number(d.sharePlaysPct) || 0;
    d.shareSecondsPct = Number(d.shareSecondsPct) || 0;
    d.artists = Array.isArray(d.artists) ? d.artists : [];
    d.songs = Array.isArray(d.songs) ? d.songs : [];
    d.recent = Array.isArray(d.recent) ? d.recent : [];
    d.daily = Array.isArray(d.daily) ? d.daily : [];
    return d;
  }

  function renderDeviceCard(id, d, icon) {
    const el = $(id === 'iphone' ? 'device-phone' : 'device-pc');
    const emptyNote = d.plays === 0
      ? (id === 'iphone'
        ? '<div class="device-empty-note">No mobile plays yet. Once FastScrobbler (iPhone) or Pano Scrobbler (Android) sends plays to ListenBrainz, they will appear here automatically.</div>'
        : '<div class="device-empty-note">No PC plays tracked yet.</div>')
      : '';
    const fillPct = d.plays > 0 ? Math.max(2, Math.min(100, d.sharePlaysPct)) : 0;
    const topArtist = d.topArtist ? esc(d.topArtist.name) : '—';
    const topSong = d.topSong ? `${esc(d.topSong.title)} <span style="color:var(--dim)">· ${esc(d.topSong.artist)}</span>` : '—';
    const mini = [
      ['Artists', fmtNum(d.uniqueArtists)],
      ['Songs', fmtNum(d.uniqueSongs)],
      ['Avg / play', d.avgSecondsPerPlay > 0 ? fmtShortTime(d.avgSecondsPerPlay) : '—'],
      ['Active days', fmtNum(d.activeDays)],
      ['Top genre', d.topGenre ? d.topGenre.name : '—'],
      ['Peak hour', d.busiestHour >= 0 ? fmtHour(d.busiestHour) : '—']
    ];
    el.innerHTML = `
      <div class="device-top">
        <div class="device-name-wrap">
          <div class="device-icon">${icon}</div>
          <div>
            <div class="device-name">${esc(d.label)}</div>
            <div class="device-sub">${esc(d.subtitle)}</div>
          </div>
        </div>
        <div class="device-share-pill">${d.sharePlaysPct.toFixed(0)}% of plays</div>
      </div>
      <div class="device-main">
        <div class="device-plays">${fmtNum(d.plays)}<small>plays</small></div>
        <div class="device-time"><b>${fmtTime(d.seconds)}</b><span>${d.shareSecondsPct.toFixed(1)}% of listening time</span></div>
      </div>
      <div class="device-share-track"><div class="device-share-fill" style="width:${fillPct}%"></div></div>
      <div class="device-mini-grid">
        ${mini.map(([lbl, val]) => `<div class="device-mini"><span class="lbl">${esc(lbl)}</span><span class="val" title="${esc(val)}">${esc(val)}</span></div>`).join('')}
      </div>
      <div class="device-fav">Top artist: <b>${topArtist}</b><br>Top song: <b>${topSong}</b></div>
      ${emptyNote}`;
  }

  function renderSplit(data, pc, phone) {
    const el = $('split-card');
    const totalPlays = Math.max(1, Number(data.totalPlays) || 0);
    const totalSeconds = Math.max(1, Number(data.totalSeconds) || 0);
    const rows = [
      { label: 'Plays', pc: pc.plays, phone: phone.plays, total: totalPlays, textPc: `${fmtNum(pc.plays)} · ${pc.sharePlaysPct.toFixed(1)}%`, textPhone: `${fmtNum(phone.plays)} · ${phone.sharePlaysPct.toFixed(1)}%` },
      { label: 'Listening time', pc: pc.seconds, phone: phone.seconds, total: totalSeconds, textPc: `${fmtTime(pc.seconds)} · ${pc.shareSecondsPct.toFixed(1)}%`, textPhone: `${fmtTime(phone.seconds)} · ${phone.shareSecondsPct.toFixed(1)}%` }
    ];
    const totalAll = (Number(data.totalPlays) || 0) + (Number(data.totalSeconds) || 0);
    let html = '<div class="card-head"><h2>The Split</h2><span class="card-hint">PC + Mobile combined</span></div>';
    if (totalAll <= 0) {
      html += '<div class="split-empty">No listening tracked yet.</div>';
    } else {
      html += rows.map((r) => {
        const pPct = Math.max(0, Math.min(100, (r.pc / r.total) * 100));
        const fPct = Math.max(0, Math.min(100, (r.phone / r.total) * 100));
        const seg = (cls, pct, text) => pct > 0 ? `<div class="split-seg ${cls}" style="width:${pct}%" title="${esc(text)}">${pct >= 10 ? esc(text) : ''}</div>` : '';
        return `<div class="split-row">
          <div class="split-label">${esc(r.label)}</div>
          <div class="split-bar">${seg('pc', pPct, r.textPc)}${seg('phone', fPct, r.textPhone)}</div>
        </div>`;
      }).join('');
    }
    el.innerHTML = html;
  }

  function compareRow(label, pcVal, phoneVal, pcNum, phoneNum, html) {
    let pcCls = 'val-pc', phoneCls = 'val-phone';
    if (typeof pcNum === 'number' && typeof phoneNum === 'number' && pcNum !== phoneNum) {
      if (pcNum > phoneNum) pcCls += ' lead-pc'; else phoneCls += ' lead-phone';
    }
    return `<div class="compare-row">
      <div class="compare-label">${esc(label)}</div>
      <div class="compare-val ${pcCls}">${html ? pcVal : esc(pcVal)}</div>
      <div class="compare-val ${phoneCls}">${html ? phoneVal : esc(phoneVal)}</div>
    </div>`;
  }

  function renderCompare(data, pc, phone) {
    const rows = [];
    rows.push('<div class="compare-row head"><div class="compare-label">Metric</div><div class="compare-val val-pc">PC</div><div class="compare-val val-phone">Mobile</div></div>');
    rows.push(compareRow('Plays', fmtNum(pc.plays), fmtNum(phone.plays), pc.plays, phone.plays));
    rows.push(compareRow('Listening time', fmtTime(pc.seconds), fmtTime(phone.seconds), pc.seconds, phone.seconds));
    rows.push(compareRow('Share of plays', `${pc.sharePlaysPct.toFixed(1)}%`, `${phone.sharePlaysPct.toFixed(1)}%`, pc.plays, phone.plays));
    rows.push(compareRow('Share of time', `${pc.shareSecondsPct.toFixed(1)}%`, `${phone.shareSecondsPct.toFixed(1)}%`, pc.seconds, phone.seconds));
    rows.push(compareRow('Avg per play', pc.avgSecondsPerPlay > 0 ? fmtShortTime(pc.avgSecondsPerPlay) : '—', phone.avgSecondsPerPlay > 0 ? fmtShortTime(phone.avgSecondsPerPlay) : '—', pc.avgSecondsPerPlay, phone.avgSecondsPerPlay));
    rows.push(compareRow('Unique artists', fmtNum(pc.uniqueArtists), fmtNum(phone.uniqueArtists), Number(pc.uniqueArtists) || 0, Number(phone.uniqueArtists) || 0));
    rows.push(compareRow('Unique songs', fmtNum(pc.uniqueSongs), fmtNum(phone.uniqueSongs), Number(pc.uniqueSongs) || 0, Number(phone.uniqueSongs) || 0));
    rows.push(compareRow('Unique albums', fmtNum(pc.uniqueAlbums), fmtNum(phone.uniqueAlbums), Number(pc.uniqueAlbums) || 0, Number(phone.uniqueAlbums) || 0));
    rows.push(compareRow('Active days', fmtNum(pc.activeDays), fmtNum(phone.activeDays), pc.activeDays, phone.activeDays));
    const topArtist = (d) => d.topArtist ? `${esc(d.topArtist.name)} <span class="tiny">${fmtNum(d.topArtist.plays)} plays</span>` : '—';
    rows.push(compareRow('Top artist', topArtist(pc), topArtist(phone), null, null, true));
    const topGenre = (d) => d.topGenre ? `${esc(d.topGenre.name)} <span class="tiny">${fmtNum(d.topGenre.plays)} plays</span>` : '—';
    rows.push(compareRow('Top genre', topGenre(pc), topGenre(phone), null, null, true));
    const topSong = (d) => d.topSong ? `${esc(d.topSong.title)} <span class="tiny">${esc(d.topSong.artist)} · ${fmtNum(d.topSong.plays)} plays</span>` : '—';
    rows.push(compareRow('Top song', topSong(pc), topSong(phone), null, null, true));
    const topAlbum = (d) => d.topAlbum ? `${esc(d.topAlbum.album)} <span class="tiny">${esc(d.topAlbum.artist)} · ${fmtNum(d.topAlbum.plays)} plays</span>` : '—';
    rows.push(compareRow('Top album', topAlbum(pc), topAlbum(phone), null, null, true));
    rows.push(compareRow('Peak hour', pc.busiestHour >= 0 ? fmtHour(pc.busiestHour) : '—', phone.busiestHour >= 0 ? fmtHour(phone.busiestHour) : '—', null, null));
    rows.push(compareRow('Busiest weekday', pc.busiestWeekday >= 0 ? WEEKDAYS_LONG[pc.busiestWeekday] : '—', phone.busiestWeekday >= 0 ? WEEKDAYS_LONG[phone.busiestWeekday] : '—', null, null));
    $('compare-table').innerHTML = rows.join('');
  }

  function renderBars(elId, items, kind, emptyText) {
    const el = $(elId);
    if (!items || !items.length) {
      el.innerHTML = `<div class="empty-line">${esc(emptyText)}</div>`;
      return;
    }
    const list = items.slice(0, 8);
    const max = Math.max(1, ...list.map((x) => Number(x.plays) || 0));
    el.innerHTML = list.map((x, i) => {
      const name = kind === 'song' ? `${x.title} · ${x.artist}` : x.name;
      const pct = Math.max(1, Math.round(((Number(x.plays) || 0) / max) * 100));
      const stat = `${fmtNum(x.plays)} plays · ${fmtShortTime(x.seconds)}`;
      return `<div class="bar-row">
        <div class="bar-rank">${i + 1}</div>
        <div class="bar-main">
          <div class="bar-top">
            <div class="bar-name" title="${esc(name)}">${esc(name)}</div>
            <div class="bar-stat">${esc(stat)}</div>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
        <div></div>
      </div>`;
    }).join('');
  }

  function renderRecent(elId, list, emptyText) {
    const el = $(elId);
    if (!list || !list.length) {
      el.innerHTML = `<div class="empty-line">${esc(emptyText)}</div>`;
      return;
    }
    el.innerHTML = list.slice(0, 20).map((r) => `<div class="tl-row">
      ${artBox(r.artUrl)}
      <div class="tl-info">
        <div class="tl-title">${esc(r.title || 'Unknown title')}</div>
        <div class="tl-sub">${esc(r.artist || '')}${r.genre ? ' · ' + esc(r.genre) : ''}${r.source ? ' · ' + esc(r.source) : ''}</div>
      </div>
      <div class="tl-time">${esc(r.ago || fmtDateTime(r.at))}</div>
    </div>`).join('');
  }

  function renderDaily(pc, phone) {
    const el = $('daily-chart');
    const pcDaily = pc.daily || [];
    const phoneDaily = phone.daily || [];
    const byDate = {};
    pcDaily.forEach((d) => { byDate[d.date] = byDate[d.date] || { date: d.date, pc: 0, phone: 0 }; byDate[d.date].pc = Number(d.plays) || 0; });
    phoneDaily.forEach((d) => { byDate[d.date] = byDate[d.date] || { date: d.date, pc: 0, phone: 0 }; byDate[d.date].phone = Number(d.plays) || 0; });
    const days = Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
    const max = Math.max(0, ...days.map((d) => d.pc + d.phone));
    if (!days.length || max <= 0) {
      el.innerHTML = '<div class="empty-line" style="min-width:0">No plays in the last 14 days yet.</div>';
      return;
    }
    const todayKey = dateKey(new Date());
    el.innerHTML = days.map((d) => {
      const total = d.pc + d.phone;
      const labelDate = new Date(`${d.date}T12:00:00`);
      const label = d.date === todayKey ? 'Today' : labelDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const pcPct = total > 0 ? (d.pc / max) * 100 : 0;
      const phonePct = total > 0 ? (d.phone / max) * 100 : 0;
      return `<div class="day-col${d.date === todayKey ? ' today' : ''}" title="${esc(label)}: ${fmtNum(d.pc)} PC plays, ${fmtNum(d.phone)} mobile plays">
        <div class="day-total">${total > 0 ? fmtNum(total) : ''}</div>
        <div class="day-stack">
          ${d.pc > 0 ? `<div class="day-seg pc" style="height:${pcPct.toFixed(1)}%"></div>` : ''}
          ${d.phone > 0 ? `<div class="day-seg phone" style="height:${phonePct.toFixed(1)}%"></div>` : ''}
        </div>
        <div class="day-label">${esc(label)}</div>
      </div>`;
    }).join('');
  }

  function buildDemo() {
    function daily(pcBase, phoneBase, mult) {
      const out = [];
      const now = new Date();
      for (let i = 29; i >= 0; i--) {
        const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12);
        const date = dateKey(dt);
        const wave = Math.max(0, Math.round((Math.sin((29 - i) * 0.7) + 1) * 0.5));
        const pc = Math.round((pcBase * wave + (i % 5 === 0 ? 6 : 0)) * mult);
        const phone = Math.round((phoneBase * (1 - wave * 0.5) + (i % 3 === 0 ? 4 : 0)) * mult);
        out.push({ date, label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), plays: pc + phone, pc, phone, seconds: (pc + phone) * 210 });
      }
      return out;
    }
    const pcArtists = [
      ['Loote', 34, 6040], ['Taylor Swift', 28, 5320], ['Sabrina Carpenter', 22, 4100], ['The Weeknd', 19, 3800],
      ['Dua Lipa', 17, 3400], ['Tate McRae', 15, 2900], ['Nelly', 12, 2740], ['Will Smith', 11, 2500]
    ].map(([name, plays, seconds]) => ({ name, plays, seconds, songCount: Math.max(1, Math.round(plays / 4)) }));
    const phoneArtists = [
      ['Olivia Rodrigo', 14, 3100], ['Chappell Roan', 12, 2700], ['Billie Eilish', 10, 2250], ['Loote', 9, 1560],
      ['Gracie Abrams', 8, 1750], ['Ariana Grande', 7, 1500]
    ].map(([name, plays, seconds]) => ({ name, plays, seconds, songCount: Math.max(1, Math.round(plays / 4)) }));
    const looteArt = 'https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/93/79/ca/9379cafb-2eb6-0f2b-2337-167551c00960/19UMGIM49896.rgb.jpg/300x300bb.jpg';
    const pcSongs = [
      ["She's All Yours", 'Loote', 'lost - EP', 14, 2420, looteArt], ['High Without Your Love', 'Loote', 'High Without Your Love', 12, 2080],
      ['Espresso', 'Sabrina Carpenter', "Short n' Sweet", 11, 1920], ['Cruel Summer', 'Taylor Swift', 'Lover', 10, 2350],
      ['Blinding Lights', 'The Weeknd', 'After Hours', 9, 1800], ['Hot in Herre', 'Nelly', 'Nellyville', 8, 1830]
    ].map(([title, artist, album, plays, seconds, artUrl]) => ({ title, artist, album, plays, seconds, genre: 'Pop', artUrl: artUrl || '' }));
    const phoneSongs = [
      ['vampire', 'Olivia Rodrigo', 'GUTS', 8, 2150], ['Good Luck, Babe!', 'Chappell Roan', 'Good Luck, Babe!', 7, 1750],
      ['BIRDS OF A FEATHER', 'Billie Eilish', 'HIT ME HARD AND SOFT', 6, 1450], ["She's All Yours", 'Loote', 'lost - EP', 6, 1040, looteArt],
      ['That’s So True', 'Gracie Abrams', 'The Secret of Us', 5, 1400]
    ].map(([title, artist, album, plays, seconds, artUrl]) => ({ title, artist, album, plays, seconds, genre: 'Pop', artUrl: artUrl || '' }));
    const nowIso = new Date().toISOString();
    const mkRecent = (songs, source) => songs.slice(0, 6).map((s, i) => ({
      title: s.title, artist: s.artist, album: s.album, genre: s.genre, artUrl: s.artUrl || '',
      at: new Date(Date.now() - (i + 1) * 37 * 60000).toISOString(), ago: `${(i + 1) * 37}m ago`, live: i % 3 === 0, source
    }));
    const pcRaw = {
      id: 'pc', label: 'PC', shortLabel: 'PC', subtitle: 'Browsers + Apple Music desktop app',
      plays: 760, seconds: 168400, activeDays: 24, uniqueArtists: 96, uniqueSongs: 310, uniqueAlbums: 84,
      topArtist: pcArtists[0], topGenre: { name: 'Pop', plays: 390, seconds: 86000 }, topSong: pcSongs[0], topAlbum: { album: 'Lover', artist: 'Taylor Swift', plays: 42, seconds: 9800 },
      busiestHour: 21, busiestWeekday: 4, artists: pcArtists, songs: pcSongs, recent: mkRecent(pcSongs, 'Opera GX'),
      daily: daily(16, 0, 1).map((d) => ({ date: d.date, label: d.label, plays: d.pc, seconds: d.seconds }))
    };
    const phoneRaw = {
      id: 'iphone', label: 'Mobile', shortLabel: 'Mobile', subtitle: 'iPhone + Android via ListenBrainz',
      plays: 240, seconds: 52600, activeDays: 19, uniqueArtists: 41, uniqueSongs: 118, uniqueAlbums: 33,
      topArtist: phoneArtists[0], topGenre: { name: 'Pop', plays: 150, seconds: 33000 }, topSong: phoneSongs[0], topAlbum: { album: 'GUTS', artist: 'Olivia Rodrigo', plays: 21, seconds: 5600 },
      busiestHour: 8, busiestWeekday: 1, artists: phoneArtists, songs: phoneSongs, recent: mkRecent(phoneSongs, 'iPhone (ListenBrainz)'),
      daily: daily(0, 10, 1).map((d) => ({ date: d.date, label: d.label, plays: d.phone, seconds: d.seconds }))
    };
    const totalPlays = pcRaw.plays + phoneRaw.plays;
    const totalSeconds = pcRaw.seconds + phoneRaw.seconds;
    pcRaw.sharePlaysPct = 100 * pcRaw.plays / totalPlays;
    phoneRaw.sharePlaysPct = 100 * phoneRaw.plays / totalPlays;
    pcRaw.shareSecondsPct = 100 * pcRaw.seconds / totalSeconds;
    phoneRaw.shareSecondsPct = 100 * phoneRaw.seconds / totalSeconds;
    return {
      generatedAt: nowIso, trackingSince: '2026-12-21T20:28:19-06:00', totalPlays, totalSeconds,
      devices: { pc: pcRaw, iphone: phoneRaw }
    };
  }

  function render(data) {
    const devices = data.devices || {};
    const pc = ensureDeviceShape(devices.pc, 'pc');
    const phone = ensureDeviceShape(devices.iphone, 'iphone');
    document.body.classList.toggle('snapshot-mode', SNAPSHOT);
    $('snapshot-badge').classList.toggle('hidden', !SNAPSHOT);

    const since = data.trackingSince ? fmtDate(new Date(data.trackingSince)) : '';
    $('device-tracking-since').textContent = since ? `Tracking since ${since}.` : 'Tracking starts with your first play.';
    const stamp = fmtDateTime((SNAPSHOT ? (data.snapshotAt || data.generatedAt) : data.generatedAt));
    if (SNAPSHOT) {
      $('device-updated').textContent = `Public snapshot${stamp ? ' · updated ' + stamp : ''}`;
      $('device-footer-note').textContent = `Public snapshot${stamp ? ' · updated ' + stamp : ''}`;
      $('device-footer-links').innerHTML = '<a href="./">Full ROSE ReWIND</a> · <a href="./devices.html">Reload page</a> · <a href="?demo=1">Demo preview</a> · <a href="contact.html">Contact</a>';
    } else {
      $('device-updated').textContent = `Live local tracker${stamp ? ' · updated ' + stamp : ''}`;
    }

    renderDeviceCard('pc', pc, PC_ICON);
    renderDeviceCard('iphone', phone, PHONE_ICON);
    renderSplit(data, pc, phone);
    renderCompare(data, pc, phone);
    renderBars('pc-artists', pc.artists, 'artist', 'No PC plays yet.');
    renderBars('phone-artists', phone.artists, 'artist', 'No mobile plays yet. Connect FastScrobbler (iPhone) or Pano Scrobbler (Android) to ListenBrainz and they will show up here.');
    renderBars('pc-songs', pc.songs, 'song', 'No PC plays yet.');
    renderBars('phone-songs', phone.songs, 'song', 'No mobile plays yet.');
    renderDaily(pc, phone);
    renderRecent('pc-recent', pc.recent, 'No PC plays yet.');
    renderRecent('phone-recent', phone.recent, 'No mobile plays yet. Connect FastScrobbler (iPhone) or Pano Scrobbler (Android) to ListenBrainz and plays will show up here automatically.');
  }

  async function refresh() {
    try {
      if (DEMO) {
        render(buildDemo());
        return;
      }
      const res = await fetch(STATS_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      render(data);
    } catch (e) {
      console.warn('[music-devices] refresh failed:', e);
    }
  }

  refresh();
  setInterval(refresh, SNAPSHOT ? 60000 : 5000);

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((e) => console.warn('[music-devices] service worker registration failed:', e));
    });
  }
})();
