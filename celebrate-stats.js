/* Rose Rewind — random listening stats for the celebration card subtext.
   Turns the live /stats snapshot into short, friendly stat lines like
   "60% of Tami's music is listened to on stream". */
(function () {
  'use strict';

  var WEEKDAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  function fmtNum(n) { return Number(n || 0).toLocaleString('en-US'); }
  function fmtHour(h) {
    h = Number(h);
    if (isNaN(h) || h < 0) return '';
    if (h === 0) return '12 AM';
    if (h === 12) return '12 PM';
    return h > 12 ? (h - 12) + ' PM' : h + ' AM';
  }
  function possessive(name) {
    name = String(name || 'Tami').trim() || 'Tami';
    return /s$/i.test(name) ? name + "'" : name + "'s";
  }

  function build(data, owner) {
    data = data || {};
    owner = String(owner || 'Tami').trim() || 'Tami';
    var facts = [];
    var total = Number(data.totalPlays) || 0;
    if (total <= 0) return facts;
    var ownerPoss = possessive(owner);

    function pct(part) {
      var p = Math.round((Number(part) || 0) / total * 100);
      return Math.max(0, Math.min(100, p));
    }

    // On stream / off stream shares
    var stream = data.stream || {};
    var offstream = data.offstream || {};
    var streamPlays = Number(stream.totalPlays) || 0;
    var offPlays = Number(offstream.totalPlays) || 0;
    if (streamPlays > 0) facts.push(pct(streamPlays) + '% of ' + ownerPoss + ' music is listened to on stream');
    if (offPlays > 0) facts.push(pct(offPlays) + '% of ' + ownerPoss + ' music is played off stream');
    var streamSec = Number(stream.totalSeconds) || 0;
    var totalSec = Number(data.totalSeconds) || 0;
    if (streamSec > 0 && totalSec > 0) facts.push(Math.round(streamSec / totalSec * 100) + '% of ' + ownerPoss + ' listening time happens on stream');
    if (Number(offstream.totalSeconds) > 0 && totalSec > 0) facts.push(Math.round(Number(offstream.totalSeconds) / totalSec * 100) + '% of ' + ownerPoss + ' listening time happens off stream');

    var topGenre = data.topGenre;
    if (topGenre && topGenre.name && Number(topGenre.plays) > 0) {
      facts.push(pct(topGenre.plays) + '% of ' + ownerPoss + ' music is ' + topGenre.name);
    }

    var topArtist = data.topArtist;
    if (topArtist && topArtist.name && Number(topArtist.plays) > 0) {
      facts.push(topArtist.name + ' is ' + pct(topArtist.plays) + '% of ' + ownerPoss + ' plays (' + fmtNum(topArtist.plays) + ' plays)');
    }

    var topSong = data.topSong;
    if (topSong && topSong.title && topSong.artist && Number(topSong.plays) > 0) {
      facts.push(ownerPoss + ' repeat song is "' + topSong.title + '" by ' + topSong.artist + ' (' + fmtNum(topSong.plays) + ' plays)');
    }

    var topAlbum = data.topAlbum;
    if (topAlbum && topAlbum.album && topAlbum.artist && Number(topAlbum.plays) > 0) {
      facts.push(ownerPoss + ' most played album is ' + topAlbum.album + ' by ' + topAlbum.artist);
    }

    var uniqueArtists = Number(data.uniqueArtists) || 0;
    var uniqueSongs = Number(data.uniqueSongs) || 0;
    if (uniqueArtists > 0) facts.push(ownerPoss + ' library spans ' + fmtNum(uniqueArtists) + ' different artists');
    if (uniqueArtists > 0 && uniqueSongs > 0) {
      facts.push(fmtNum(uniqueSongs) + ' songs across ' + fmtNum(uniqueArtists) + ' artists - ' + (uniqueSongs / uniqueArtists).toFixed(1) + ' songs per artist');
    }

    var uniqueAlbums = Number(data.uniqueAlbums) || 0;
    if (uniqueAlbums > 0) facts.push(ownerPoss + ' collection spans ' + fmtNum(uniqueAlbums) + ' albums');

    if (totalSec > 0) {
      var hours = totalSec / 3600;
      facts.push(ownerPoss + ' music has added up to ' + hours.toFixed(1) + ' hours of listening');
    }

    var activeDays = Number(data.activeDays) || 0;
    if (activeDays > 0) facts.push(ownerPoss + ' averages ' + (total / activeDays).toFixed(1) + ' songs per active day');

    var artists = Array.isArray(data.artists) ? data.artists : [];
    if (artists.length >= 3) {
      var top3 = artists.slice(0, 3);
      var playSum = top3.reduce(function (sum, a) { return sum + (Number(a.plays) || 0); }, 0);
      if (playSum > 0) facts.push(ownerPoss + ' top 3 artists make up ' + pct(playSum) + '% of all plays');
    }

    var genres = Array.isArray(data.genres) ? data.genres : [];
    if (genres.length >= 3) {
      var g3 = genres.slice(0, 3);
      var gSum = g3.reduce(function (sum, g) { return sum + (Number(g.plays) || 0); }, 0);
      if (gSum > 0) facts.push('The top 3 genres make up ' + pct(gSum) + '% of ' + ownerPoss + ' music');
    }

    var sources = data.sources || {};
    var phonePlays = (Number(sources.iphone && sources.iphone.plays) || 0) + (Number(sources.android && sources.android.plays) || 0);
    if (phonePlays > 0) facts.push(pct(phonePlays) + '% of ' + ownerPoss + ' plays come from a phone');

    var busiestHour = Number(data.busiestHour);
    if (busiestHour >= 0 && Number(data.busiestHourPlays) > 0) {
      var vibe = '';
      if (busiestHour >= 22 || busiestHour < 5) vibe = ' - night owl hours';
      else if (busiestHour >= 5 && busiestHour < 12) vibe = ' - morning music';
      else if (busiestHour >= 17 && busiestHour <= 21) vibe = ' - prime evening listening';
      facts.push(ownerPoss + ' peak listening hour is ' + fmtHour(busiestHour) + vibe);
    }

    var busiestWeekday = Number(data.busiestWeekday);
    if (busiestWeekday >= 0 && busiestWeekday < 7 && Number(data.busiestWeekdayPlays) > 0) {
      facts.push(WEEKDAYS_LONG[busiestWeekday] + ' is ' + ownerPoss + ' biggest music day');
    }

    return facts;
  }

  function pick(data, owner) {
    var facts = build(data, owner);
    if (!facts.length) return '';
    return facts[Math.floor(Math.random() * facts.length)];
  }

  window.RoseRewindCelebrateStats = {
    build: build,
    pick: pick
  };
})();
