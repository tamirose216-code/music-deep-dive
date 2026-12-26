/* Rose Rewind — For Sale Soon page interactions */
(function () {
  'use strict';

  // --- Slideshow ---
  var showcase = document.querySelector('[data-slideshow]');
  if (showcase) {
    var track = showcase.querySelector('.showcase-track');
    var slides = Array.prototype.slice.call(showcase.querySelectorAll('.showcase-slide'));
    var dotsWrap = showcase.querySelector('[data-slide-dots]');
    var prevBtn = showcase.querySelector('[data-slide-prev]');
    var nextBtn = showcase.querySelector('[data-slide-next]');
    var index = 0;
    var timer = null;
    var paused = false;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dots = [];

    if (dotsWrap) {
      slides.forEach(function (_, i) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'showcase-dot';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', 'Go to slide ' + (i + 1));
        dot.addEventListener('click', function () {
          goTo(i, true);
        });
        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
    }

    var render = function () {
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      slides.forEach(function (slide, i) {
        slide.setAttribute('aria-hidden', i === index ? 'false' : 'true');
      });
      dots.forEach(function (dot, i) {
        var active = i === index;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    };

    var goTo = function (next, manual) {
      if (!slides.length) return;
      index = (next + slides.length) % slides.length;
      render();
      if (manual) restart();
    };

    var restart = function () {
      if (timer) clearInterval(timer);
      timer = null;
      if (reduceMotion || paused) return;
      timer = setInterval(function () {
        goTo(index + 1, false);
      }, 5200);
    };

    var setPaused = function (value) {
      paused = value;
      if (paused) {
        if (timer) clearInterval(timer);
        timer = null;
      } else {
        restart();
      }
    };

    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(index - 1, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(index + 1, true); });

    showcase.addEventListener('mouseenter', function () { setPaused(true); });
    showcase.addEventListener('mouseleave', function () { setPaused(false); });
    showcase.addEventListener('focusin', function () { setPaused(true); });
    showcase.addEventListener('focusout', function () {
      if (!showcase.contains(document.activeElement)) setPaused(false);
    });

    showcase.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(index - 1, true);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(index + 1, true);
      }
    });

    render();
    restart();
  }

  // --- Launch-list signup popup ---
  var modal = document.getElementById('signupModal');
  if (!modal) return;

  var openButtons = Array.prototype.slice.call(document.querySelectorAll('[data-open-signup]'));
  var closeButtons = Array.prototype.slice.call(modal.querySelectorAll('[data-close-signup]'));
  var closeBtn = modal.querySelector('.modal-close');
  var form = document.getElementById('signupForm');
  var successPanel = document.getElementById('signupSuccess');
  var statusEl = document.getElementById('signupStatus');
  var submitBtn = document.getElementById('signupSubmit');
  var lastFocus = null;
  var popupSeenKey = 'rr_signup_popup_seen';
  var autoTimer = null;

  var setStatus = function (text, kind) {
    if (!statusEl) return;
    statusEl.textContent = text || '';
    statusEl.className = 'signup-status' + (kind ? ' ' + kind : '');
  };

  var openModal = function (fromAuto) {
    if (!modal.hidden) return;
    lastFocus = document.activeElement;
    if (successPanel && form && !successPanel.hidden) {
      successPanel.hidden = true;
      form.hidden = false;
      form.reset();
      try { if (window.grecaptcha) grecaptcha.reset(); } catch (e) {}
    }
    setStatus('');
    modal.hidden = false;
    document.body.classList.add('modal-open');
    if (closeBtn) closeBtn.focus();
    try { sessionStorage.setItem(popupSeenKey, '1'); } catch (e) {}
    if (!fromAuto && autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  };

  var closeModal = function () {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    try { sessionStorage.setItem(popupSeenKey, '1'); } catch (e) {}
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  };

  openButtons.forEach(function (btn) {
    btn.addEventListener('click', function () { openModal(false); });
  });
  closeButtons.forEach(function (btn) {
    btn.addEventListener('click', closeModal);
  });
  modal.addEventListener('click', function (event) {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !modal.hidden) closeModal();
  });

  modal.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab' || modal.hidden) return;
    var focusables = Array.prototype.slice.call(
      modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) { return el.offsetParent !== null; });
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  if (form) {
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var token = '';
      try {
        token = window.grecaptcha && typeof grecaptcha.getResponse === 'function' ? grecaptcha.getResponse() : '';
      } catch (e) {}
      if (!token) {
        var responseField = form.querySelector('[name="g-recaptcha-response"]');
        if (responseField) token = responseField.value;
      }
      if (!token) {
        setStatus('Please tick the reCAPTCHA box first.', 'error');
        return;
      }

      var emailInput = form.querySelector('[name="fields[email]"]');
      var twitchInput = form.querySelector('[name="fields[twitch]"]');
      var email = emailInput ? emailInput.value.trim() : '';
      var twitch = twitchInput ? twitchInput.value.trim().replace(/^@+/, '') : '';
      var params = new URLSearchParams();
      params.set('fields[email]', email);
      if (twitch) params.set('fields[twitch]', twitch);
      params.set('ml-submit', '1');
      params.set('anticsrf', 'true');
      params.set('g-recaptcha-response', token);

      if (submitBtn) submitBtn.disabled = true;
      setStatus('Signing you up…');

      try {
        var response = await fetch(form.action, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'Accept': 'application/json'
          },
          body: params.toString()
        });
        var data = null;
        try { data = await response.json(); } catch (e) { data = null; }
        if (response.ok && data && data.success !== false) {
          if (form) form.hidden = true;
          if (successPanel) successPanel.hidden = false;
          try { if (window.grecaptcha) grecaptcha.reset(); } catch (e) {}
        } else {
          var msg = data && typeof data.message === 'string' && data.message
            ? data.message
            : 'Something went wrong — try again in a minute.';
          setStatus(msg, 'error');
        }
      } catch (e) {
        setStatus('Could not reach the launch list — check your connection and try again.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  var seen = false;
  try { seen = sessionStorage.getItem(popupSeenKey) === '1'; } catch (e) {}
  if (!seen) {
    autoTimer = setTimeout(function () {
      autoTimer = null;
      if (modal.hidden) openModal(true);
    }, 7000);
  }
})();
