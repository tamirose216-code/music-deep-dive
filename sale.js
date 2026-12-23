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

    function render() {
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      slides.forEach(function (slide, i) {
        slide.setAttribute('aria-hidden', i === index ? 'false' : 'true');
      });
      dots.forEach(function (dot, i) {
        var active = i === index;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    function goTo(next, manual) {
      if (!slides.length) return;
      index = (next + slides.length) % slides.length;
      render();
      if (manual) restart();
    }

    function restart() {
      if (timer) clearInterval(timer);
      timer = null;
      if (reduceMotion || paused) return;
      timer = setInterval(function () {
        goTo(index + 1, false);
      }, 5200);
    }

    function setPaused(value) {
      paused = value;
      if (paused) {
        if (timer) clearInterval(timer);
        timer = null;
      } else {
        restart();
      }
    }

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

  // --- Launch popup ---
  var modal = document.getElementById('launchModal');
  if (modal) {
    var closeButtons = Array.prototype.slice.call(modal.querySelectorAll('[data-close-modal]'));
    var openButtons = Array.prototype.slice.call(document.querySelectorAll('[data-open-modal]'));
    var closeBtn = modal.querySelector('.modal-close');
    var lastFocus = null;
    var popupSeenKey = 'rr_sale_popup_seen';

    function openModal(fromAuto) {
      if (!modal.hidden) return;
      lastFocus = document.activeElement;
      modal.hidden = false;
      document.body.classList.add('modal-open');
      if (closeBtn) closeBtn.focus();
      try { sessionStorage.setItem(popupSeenKey, '1'); } catch (e) {}
      if (!fromAuto) {
        // User already engaged — cancel any pending auto popup.
        if (autoTimer) {
          clearTimeout(autoTimer);
          autoTimer = null;
        }
      }
    }

    function closeModal() {
      if (modal.hidden) return;
      modal.hidden = true;
      document.body.classList.remove('modal-open');
      try { sessionStorage.setItem(popupSeenKey, '1'); } catch (e) {}
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }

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

    // Keep keyboard focus inside the popup while it is open.
    modal.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab' || modal.hidden) return;
      var focusables = Array.prototype.slice.call(
        modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      );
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

    var seen = false;
    try { seen = sessionStorage.getItem(popupSeenKey) === '1'; } catch (e) {}
    var autoTimer = null;
    if (!seen) {
      autoTimer = setTimeout(function () {
        autoTimer = null;
        openModal(true);
      }, 6500);
    }
  }
})();
