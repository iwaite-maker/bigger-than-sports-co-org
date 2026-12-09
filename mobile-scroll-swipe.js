// ---- Mobile scroll-driven swipe test: Events & News & Stories ----
// TEST ONLY. On mobile widths, replaces the native horizontal swipe strip
// for Events and News & Stories with a scroll-jacked version: the first 8
// cards pin in place and advance sideways as the visitor scrolls down,
// with a counter + progress bar. After card 8, a "View All" button
// appears; tapping it reveals the remaining cards with the same
// scroll-driven behavior, while scrolling past the button without
// tapping it continues straight down the page as normal.
// Desktop (>700px) is completely untouched: this script does nothing
// there, so the existing arrow-driven horizontal scroller still works.
// To remove this test, delete this file and the one <script> tag that
// references it in index.html, and the matching CSS block at the end of
// style.css (search for "Mobile scroll-driven swipe test").
(function () {
  function isMobile() {
    return window.matchMedia('(max-width: 700px)').matches;
  }

  var instances = [];

  function registerInstance(group, perCardVh, startNum, totalNum) {
    var cardCount = group.track.children.length;
    if (cardCount === 0) return;

    // The track shifts fully into view over "moveDistance" of scrolling
    // (same pacing as before), then the spacer adds a bit of extra height
    // (half a card's worth of scroll) during which the sticky card stays
    // pinned and fully visible before releasing into normal page scroll -
    // without this, the last card was swept away the instant it arrived.
    function measure() {
      var vh = window.innerHeight;
      var baseHeight = cardCount * vh * perCardVh;
      var dwellHeight = vh * perCardVh * 0.5;
      group.spacer.style.height = Math.round(baseHeight + dwellHeight) + 'px';
      group.moveDistance = Math.max(1, baseHeight - group.sticky.offsetHeight);
      group.maxShift = Math.max(0, group.track.scrollWidth - group.sticky.clientWidth);
    }
    function update() {
      var rect = group.spacer.getBoundingClientRect();
      var scrolled = Math.max(0, -rect.top);
      var progress = Math.max(0, Math.min(1, scrolled / group.moveDistance));
      group.track.style.transform = 'translateX(' + (-progress * group.maxShift) + 'px)';
      var current = Math.min(cardCount, Math.round(progress * (cardCount - 1)) + 1);
      group.count.textContent = (startNum + current - 1) + ' / ' + totalNum;
      group.fill.style.width = (progress * 100) + '%';
    }
    measure();
    update();
    instances.push({ measure: measure, update: update });
  }

  // Lets a finger swipe left/right move between cards directly, as an
  // alternative to scrolling down. It works by scrolling the page itself
  // to the equivalent position for the next/previous card (the existing
  // scroll listener then takes it from there) - so it's still the same
  // pinned-scroll mechanism underneath, and still can't be swiped past
  // the first or last card any more than it could be scrolled past them.
  function attachSwipe(group) {
    var startX = 0, startY = 0, tracking = false, horizontal = false;

    group.sticky.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
      horizontal = false;
    }, { passive: true });

    group.sticky.addEventListener('touchmove', function (e) {
      if (!tracking) return;
      var dx = e.touches[0].clientX - startX;
      var dy = e.touches[0].clientY - startY;
      if (!horizontal && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        horizontal = true;
      }
      // Only hijack the gesture once it's clearly a horizontal swipe, so a
      // vertical drag still scrolls the page exactly as before, and a
      // plain tap still opens the card's link.
      if (horizontal) e.preventDefault();
    }, { passive: false });

    group.sticky.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      if (!horizontal) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) < 40) return;
      stepCard(group, dx < 0 ? 1 : -1);
    });
  }

  function stepCard(group, direction) {
    var cardCount = group.track.children.length;
    if (cardCount < 2) return;
    var rect = group.spacer.getBoundingClientRect();
    var scrolled = Math.max(0, -rect.top);
    var progress = Math.max(0, Math.min(1, scrolled / group.moveDistance));
    var currentIndex = Math.round(progress * (cardCount - 1));
    var targetIndex = Math.max(0, Math.min(cardCount - 1, currentIndex + direction));
    var targetScrolled = (targetIndex / (cardCount - 1)) * group.moveDistance;
    window.scrollBy({ top: targetScrolled - scrolled, left: 0, behavior: 'smooth' });
  }

  function buildGroup(groupCards) {
    var spacer = document.createElement('div');
    spacer.className = 'sj-spacer';
    var sticky = document.createElement('div');
    sticky.className = 'sj-sticky';
    var track = document.createElement('div');
    track.className = 'sj-track';
    groupCards.forEach(function (c) { track.appendChild(c); });
    var progWrap = document.createElement('div');
    progWrap.className = 'sj-progress-wrap';
    var count = document.createElement('div');
    count.className = 'sj-count';
    var bar = document.createElement('div');
    bar.className = 'sj-bar';
    var fill = document.createElement('div');
    fill.className = 'sj-bar-fill';
    bar.appendChild(fill);
    progWrap.appendChild(count);
    progWrap.appendChild(bar);
    sticky.appendChild(track);
    sticky.appendChild(progWrap);
    spacer.appendChild(sticky);
    return { spacer: spacer, sticky: sticky, track: track, count: count, fill: fill };
  }

  function convert(wrapSelector, scrollSelector, cardSelector, firstN, perCardVh, viewAllText) {
    var wrap = document.querySelector(wrapSelector);
    if (!wrap) return;
    var scroller = wrap.querySelector(scrollSelector);
    if (!scroller) return;
    var cards = Array.prototype.slice.call(scroller.querySelectorAll(cardSelector));
    if (cards.length === 0) return;

    var container = document.createElement('div');
    container.className = 'sj-container';

    var totalNum = cards.length;
    var firstCards = cards.slice(0, firstN);
    var restCards = cards.slice(firstN);

    var group1 = buildGroup(firstCards);
    container.appendChild(group1.spacer);

    if (restCards.length > 0) {
      var viewAllRow = document.createElement('div');
      viewAllRow.className = 'view-all-row';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-tan-outline sj-viewall-btn';
      btn.textContent = viewAllText;
      viewAllRow.appendChild(btn);
      container.appendChild(viewAllRow);

      var phase2 = document.createElement('div');
      phase2.className = 'sj-phase2';
      var group2 = buildGroup(restCards);
      phase2.appendChild(group2.spacer);
      container.appendChild(phase2);

      btn.addEventListener('click', function () {
        if (phase2.classList.contains('sj-revealed')) return;
        phase2.classList.add('sj-revealed');
        viewAllRow.style.display = 'none';
        registerInstance(group2, perCardVh, firstN + 1, totalNum);
        attachSwipe(group2);
      });
    }

    wrap.parentNode.replaceChild(container, wrap);
    registerInstance(group1, perCardVh, 1, totalNum);
    attachSwipe(group1);
  }

  function init() {
    if (!isMobile()) return;
    convert('.events-scroll-wrap', '.events-scroll', '.event-card', 8, 0.55, 'View All Events');
    convert('.news-scroll-wrap', '.news-scroll', '.news-card', 8, 0.42, 'View All Stories');

    if (instances.length === 0) return;
    window.addEventListener('resize', function () {
      instances.forEach(function (i) { i.measure(); i.update(); });
    });
    window.addEventListener('scroll', function () {
      window.requestAnimationFrame(function () {
        instances.forEach(function (i) { i.update(); });
      });
    }, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
