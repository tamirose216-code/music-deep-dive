/* Rose Rewind — dashboard reminder banner for Relive Your Past (Rose Memories). */
(function () {
  'use strict';

  var el = document.getElementById('memory-reminder');
  if (!el) return;
  var params = new URLSearchParams(location.search);
  if (params.get('demo') === '1' || params.get('demo') === 'true') return;
  var SNAPSHOT = window.ROSE_REWIND_SNAPSHOT === true;
  var API = SNAPSHOT ? 'memories.json' : '/memories';

  fetch(API + '?ts=' + Date.now(), { cache: 'no-store' })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (m) {
      if (!m || !Array.isArray(m.reminders) || !m.reminders.length) return;
      var r = m.reminders[0];
      var kicker = document.getElementById('memory-reminder-kicker');
      var title = document.getElementById('memory-reminder-title');
      var text = document.getElementById('memory-reminder-text');
      if (kicker) kicker.textContent = r.kicker || 'From your past';
      if (title) title.textContent = r.title || '';
      if (text) text.textContent = r.text || '';
      el.href = r.watchHref || r.href || 'memories.html';
      el.classList.remove('hidden');
    })
    .catch(function () {});
})();
