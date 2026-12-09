// ---- Mobile-only: move the Events "Gallery" button out of the photo and
// place it under the location line instead.
// On mobile (touch has no hover), the Gallery button's dark overlay was
// shown unconditionally over part of the photo, covering it. This moves the
// actual Gallery link out of that overlay and appends it to the card after
// the location line, then removes the now-empty overlay, so on mobile the
// photo is left clean and the Gallery button sits under the location like
// the Sign Up button does. Desktop (>700px) is completely untouched: this
// script does nothing there, so the existing hover-reveal overlay still
// works exactly as before.
(function () {
  function isMobile() {
    return window.matchMedia('(max-width: 700px)').matches;
  }

  function run() {
    if (!isMobile()) return;
    document.querySelectorAll('.event-card').forEach(function (card) {
      var overlay = card.querySelector('.event-gallery-overlay');
      if (!overlay) return;
      var btn = overlay.querySelector('.event-gallery-btn');
      if (!btn) return;
      btn.classList.add('event-gallery-btn-below');
      card.appendChild(btn);
      overlay.remove();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
