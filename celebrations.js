/* Rose Rewind celebrations switch + first-visit "Are you a streamer?" pop-up.
   Every 100th / 1,000th song normally starts fireworks and a milestone banner.
   Non-streamers can switch all of that off here; the choice is saved in localStorage
   and can be changed anytime in Fireworks Studio.

   Streamers are sent to the separate Rose Rewind for Streamers site
   ("See your private vs public stats"). Non-streamers see that same option too,
   because they can still get their own Rose Rewind page without being a streamer. */
(function () {
  'use strict';

  var OFF_KEY = 'roseRewindCelebrationsOff';
  var PROMPT_KEY = 'roseRewindCelebrationsPromptedV1';
  var DEFAULT_STREAMER_URL = 'https://tamirose216-code.github.io/rose-rewind-streamers/';
  var modal = null;
  var toastTimer = 0;

  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function write(key, value) {
    try {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    } catch (e) {}
  }

  function isOff() { return read(OFF_KEY) === '1'; }

  function streamerUrl() {
    var configured = '';
    try {
      if (typeof window.ROSE_REWIND_STREAMER_URL === 'string') {
        configured = window.ROSE_REWIND_STREAMER_URL.trim();
      }
    } catch (e) {}
    return configured || DEFAULT_STREAMER_URL;
  }

  function applyBody() {
    if (document.body) document.body.classList.toggle('celebrations-off', isOff());
  }

  function toast(text) {
    var el = document.getElementById('rr-celebrate-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rr-celebrate-toast';
      el.className = 'rr-celebrate-toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 4200);
  }

  function setOff(off) {
    write(OFF_KEY, off ? '1' : null);
    applyBody();
    window.dispatchEvent(new CustomEvent('rose:celebrations', { detail: { off: !!off } }));
  }

  function markPrompted() { write(PROMPT_KEY, '1'); }

  function closeModal() {
    if (modal) modal.hidden = true;
    document.body.classList.remove('rr-celebrate-lock');
    try { window.dispatchEvent(new CustomEvent('rose:celebrations-closed')); } catch (e) {}
  }

  function showStep(stepId) {
    if (!modal) return;
    ['rr-celebrate-step1', 'rr-celebrate-step2', 'rr-celebrate-step3'].forEach(function (id) {
      var el = modal.querySelector('#' + id);
      if (el) el.hidden = id !== stepId;
    });
    var dialog = modal.querySelector('.rr-celebrate-dialog');
    if (dialog) dialog.scrollTop = 0;
  }

  function focusLater(selector) {
    if (!modal) return;
    var el = modal.querySelector(selector);
    if (el) setTimeout(function () { try { el.focus(); } catch (e) {} }, 40);
  }

  function goToStreamerSite() {
    markPrompted();
    var url = streamerUrl();
    try { window.location.assign(url); }
    catch (e) { window.location.href = url; }
  }

  function promoHtml() {
    return '<div class="rr-celebrate-promo">' +
      '<span class="rr-celebrate-promo-kicker">Anyone can have one</span>' +
      '<strong>Want your own Rose Rewind?</strong>' +
      '<span class="rr-celebrate-promo-text">You don\'t have to be a streamer! Keep your own music stats private, and share a public page with friends if you want.</span>' +
      '<a class="rr-celebrate-promo-btn" data-rr-streamer-link href="#" target="_blank" rel="noopener">Get your own Rose Rewind →</a>' +
      '</div>';
  }

  function choose(off, party) {
    markPrompted();
    setOff(off);
    if (off) {
      // Show the "how to turn it back on" instructions + the streamer-site option.
      showStep('rr-celebrate-step2');
      focusLater('#rr-celebrate-gotit');
      return;
    }
    if (party) {
      // Non-streamers who want celebrations still get to see that they can have their own page.
      showStep('rr-celebrate-step3');
      focusLater('#rr-celebrate-party-gotit');
      return;
    }
    closeModal();
  }

  function buildModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'rr-celebrate-modal';
    modal.className = 'rr-celebrate-modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'rr-celebrate-title');
    modal.innerHTML =
      '<div class="rr-celebrate-backdrop" aria-hidden="true"></div>' +
      '<div class="rr-celebrate-dialog" role="document">' +
        '<div class="rr-celebrate-step" id="rr-celebrate-step1">' +
          '<div class="rr-celebrate-icon" aria-hidden="true">✦</div>' +
          '<div class="rr-celebrate-kicker">Quick question</div>' +
          '<h2 id="rr-celebrate-title">Are you a <span class="grad">streamer</span>?</h2>' +
          '<p class="rr-celebrate-lead">Every 100 songs, fireworks go off on this page.</p>' +
          '<p class="rr-celebrate-reassure">You can change fireworks later. ' +
            '<button type="button" class="rr-celebrate-howlink" id="rr-celebrate-howtoggle" aria-expanded="false" aria-controls="rr-celebrate-how1">Here\'s how.</button>' +
          '</p>' +
          '<div class="rr-celebrate-how" id="rr-celebrate-how1" hidden>' +
            '<b>How to change it later:</b>' +
            '<ol>' +
              '<li>Click <strong>Change Theme</strong> (bottom-right).</li>' +
              '<li>Click <strong>Fireworks Studio</strong>.</li>' +
              '<li>Click <strong>Turn celebrations / fireworks on or off</strong>.</li>' +
            '</ol>' +
          '</div>' +
          '<div class="rr-celebrate-actions">' +
            '<button type="button" class="rr-celebrate-btn primary streamer" id="rr-celebrate-streamer">' +
              '<span class="rr-celebrate-btn-main">Yes — I\'m a streamer</span>' +
              '<span class="rr-celebrate-btn-sub">Get your own Rose Rewind →</span>' +
            '</button>' +
            '<button type="button" class="rr-celebrate-btn" id="rr-celebrate-off">No — turn fireworks off</button>' +
            '<button type="button" class="rr-celebrate-btn party" id="rr-celebrate-party">I\'m not a streamer but I want to celebrate!</button>' +
          '</div>' +
          '<p class="rr-celebrate-note">Streamer or not, you can get your own Rose Rewind. ' +
            '<a class="rr-celebrate-promo-link" data-rr-streamer-link href="#" target="_blank" rel="noopener">Get your own →</a>' +
          '</p>' +
        '</div>' +
        '<div class="rr-celebrate-step" id="rr-celebrate-step2" hidden>' +
          '<div class="rr-celebrate-icon off" aria-hidden="true">✓</div>' +
          '<div class="rr-celebrate-kicker">All set</div>' +
          '<h2>Celebrations are <span class="grad">off</span></h2>' +
          '<p class="rr-celebrate-lead">Don\'t worry — you can always turn this back on easily later.</p>' +
          '<div class="rr-celebrate-how">' +
            '<b>How to turn celebrations back on:</b>' +
            '<ol>' +
              '<li>Click <strong>Change Theme</strong> in the bottom-right corner.</li>' +
              '<li>Click <strong>Fireworks Studio</strong> at the top of the panel.</li>' +
              '<li>Click <strong>Turn celebrations / fireworks back on</strong>.</li>' +
            '</ol>' +
          '</div>' +
          promoHtml() +
          '<div class="rr-celebrate-actions">' +
            '<button type="button" class="rr-celebrate-btn primary" id="rr-celebrate-gotit">Got it, thanks!</button>' +
          '</div>' +
        '</div>' +
        '<div class="rr-celebrate-step" id="rr-celebrate-step3" hidden>' +
          '<div class="rr-celebrate-icon" aria-hidden="true">🎉</div>' +
          '<div class="rr-celebrate-kicker">Let\'s celebrate</div>' +
          '<h2>Celebrations stay <span class="grad">on</span></h2>' +
          '<p class="rr-celebrate-lead">The fireworks will keep going every 100 songs.</p>' +
          promoHtml() +
          '<div class="rr-celebrate-actions">' +
            '<button type="button" class="rr-celebrate-btn primary" id="rr-celebrate-party-gotit">Got it, let\'s go!</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    var streamerHref = streamerUrl();
    Array.prototype.forEach.call(modal.querySelectorAll('[data-rr-streamer-link]'), function (a) {
      a.href = streamerHref;
    });
    modal.querySelector('#rr-celebrate-streamer').addEventListener('click', goToStreamerSite);
    modal.querySelector('#rr-celebrate-off').addEventListener('click', function () { choose(true); });
    modal.querySelector('#rr-celebrate-party').addEventListener('click', function () { choose(false, true); });
    modal.querySelector('#rr-celebrate-howtoggle').addEventListener('click', function () {
      var box = modal.querySelector('#rr-celebrate-how1');
      var btn = modal.querySelector('#rr-celebrate-howtoggle');
      var open = box ? box.hidden : false;
      if (box) box.hidden = !open;
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    modal.querySelector('#rr-celebrate-gotit').addEventListener('click', closeModal);
    modal.querySelector('#rr-celebrate-party-gotit').addEventListener('click', closeModal);
    modal.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        var step1 = modal.querySelector('#rr-celebrate-step1');
        if (step1 && step1.hidden) closeModal();
        else choose(false);
      }
    });
    return modal;
  }

  function showPrompt() {
    buildModal();
    var howBox = modal.querySelector('#rr-celebrate-how1');
    var howBtn = modal.querySelector('#rr-celebrate-howtoggle');
    if (howBox) howBox.hidden = true;
    if (howBtn) howBtn.setAttribute('aria-expanded', 'false');
    showStep('rr-celebrate-step1');
    modal.hidden = false;
    document.body.classList.add('rr-celebrate-lock');
    focusLater('#rr-celebrate-streamer');
  }

  function maybeShowPrompt() {
    if (new URLSearchParams(window.location.search).get('preview') === '1') return;
    if (read(PROMPT_KEY) === '1') return;
    showPrompt();
  }

  function init() {
    applyBody();
    maybeShowPrompt();
    window.addEventListener('storage', function (ev) {
      if (ev.key === OFF_KEY) applyBody();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.RoseRewindCelebrations = {
    OFF_KEY: OFF_KEY,
    PROMPT_KEY: PROMPT_KEY,
    isOff: isOff,
    setOff: setOff,
    showPrompt: showPrompt,
    maybeShowPrompt: maybeShowPrompt,
    markPrompted: markPrompted,
    toast: toast,
    streamerUrl: streamerUrl
  };
})();
