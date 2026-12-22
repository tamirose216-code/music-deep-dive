/* Rose Rewind celebrations switch + first-visit "Not a streamer?" pop-up.
   Every 100th / 1,000th song normally starts fireworks and a milestone banner.
   Non-streamers can switch all of that off here; the choice is saved in localStorage
   and can be changed anytime in Fireworks Studio. */
(function () {
  'use strict';

  var OFF_KEY = 'roseRewindCelebrationsOff';
  var PROMPT_KEY = 'roseRewindCelebrationsPromptedV1';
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
  }

  function choose(off, party) {
    markPrompted();
    setOff(off);
    if (off) {
      // Show the "how to turn it back on" instructions before closing.
      var step1 = modal.querySelector('#rr-celebrate-step1');
      var step2 = modal.querySelector('#rr-celebrate-step2');
      if (step1) step1.hidden = true;
      if (step2) step2.hidden = false;
      var gotIt = modal.querySelector('#rr-celebrate-gotit');
      if (gotIt) { setTimeout(function () { try { gotIt.focus(); } catch (e) {} }, 40); }
      return;
    }
    closeModal();
    if (party) toast('Celebrations stay on — let\'s celebrate! 🎉');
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
          '<div class="rr-celebrate-kicker">Welcome to Rose Rewind</div>' +
          '<h2 id="rr-celebrate-title">Not a <span class="grad">streamer</span>?</h2>' +
          '<p class="rr-celebrate-lead">Rose Rewind celebrates every 100th and 1,000th song with fireworks and a milestone pop-up.</p>' +
          '<p class="rr-celebrate-sub">Want a calmer dashboard? Switch the celebrations off — nothing else changes, and it only takes one click to bring them back.</p>' +
          '<p class="rr-celebrate-reassure">Don\'t worry — you can always turn this back on easily later. ' +
            '<button type="button" class="rr-celebrate-howlink" id="rr-celebrate-howtoggle" aria-expanded="false" aria-controls="rr-celebrate-how1">Here\'s how.</button>' +
          '</p>' +
          '<div class="rr-celebrate-how" id="rr-celebrate-how1" hidden>' +
            '<b>How to turn celebrations back on:</b>' +
            '<ol>' +
              '<li>Click <strong>Change Theme</strong> in the bottom-right corner.</li>' +
              '<li>Click <strong>Fireworks Studio</strong> at the top of the panel.</li>' +
              '<li>Click <strong>Turn celebrations / fireworks back on</strong>.</li>' +
            '</ol>' +
          '</div>' +
          '<div class="rr-celebrate-actions">' +
            '<button type="button" class="rr-celebrate-btn primary" id="rr-celebrate-off">Not a streamer? Turn off celebrations</button>' +
            '<button type="button" class="rr-celebrate-btn" id="rr-celebrate-keep">I\'m a streamer — keep celebrations on</button>' +
            '<button type="button" class="rr-celebrate-btn party" id="rr-celebrate-party">I\'m not a streamer and I want to celebrate!</button>' +
          '</div>' +
          '<p class="rr-celebrate-note">You can change this anytime in Fireworks Studio.</p>' +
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
          '<div class="rr-celebrate-actions">' +
            '<button type="button" class="rr-celebrate-btn primary" id="rr-celebrate-gotit">Got it, thanks!</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.querySelector('#rr-celebrate-off').addEventListener('click', function () { choose(true); });
    modal.querySelector('#rr-celebrate-keep').addEventListener('click', function () { choose(false); });
    modal.querySelector('#rr-celebrate-party').addEventListener('click', function () { choose(false, true); });
    modal.querySelector('#rr-celebrate-howtoggle').addEventListener('click', function () {
      var box = modal.querySelector('#rr-celebrate-how1');
      var btn = modal.querySelector('#rr-celebrate-howtoggle');
      var open = box ? box.hidden : false;
      if (box) box.hidden = !open;
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    modal.querySelector('#rr-celebrate-gotit').addEventListener('click', closeModal);
    modal.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); if (modal.querySelector('#rr-celebrate-step2').hidden) choose(false); else closeModal(); }
    });
    return modal;
  }

  function showPrompt() {
    buildModal();
    var step1 = modal.querySelector('#rr-celebrate-step1');
    var step2 = modal.querySelector('#rr-celebrate-step2');
    if (step1) step1.hidden = false;
    if (step2) step2.hidden = true;
    var howBox = modal.querySelector('#rr-celebrate-how1');
    var howBtn = modal.querySelector('#rr-celebrate-howtoggle');
    if (howBox) howBox.hidden = true;
    if (howBtn) howBtn.setAttribute('aria-expanded', 'false');
    modal.hidden = false;
    document.body.classList.add('rr-celebrate-lock');
    var focusBtn = modal.querySelector('#rr-celebrate-off');
    if (focusBtn) setTimeout(function () { try { focusBtn.focus(); } catch (e) {} }, 40);
  }

  function maybeShowPrompt() {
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
    toast: toast
  };
})();
