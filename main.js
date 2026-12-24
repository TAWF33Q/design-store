// DesignStore — من الفكرة إلى التطبيق · © 2026 DesignStore
(function () {
  var root = document.documentElement;
  root.classList.add('js');

  // ---- language toggle ----
  var WA_TEXT = {
    ar: 'مرحبًا DesignStore، لدي فكرة مشروع وأود التحدث معكم عنها.',
    en: "Hi DesignStore, I have a project idea and I'd like to talk about it."
  };
  var TITLES = {
    ar: 'DesignStore · من الفكرة إلى التطبيق — برامج وأنظمة ومواقع',
    en: 'DesignStore · From idea to app — software, systems & websites'
  };
  function applyLang(l) {
    root.lang = l;
    root.dir = l === 'ar' ? 'rtl' : 'ltr';
    document.title = TITLES[l];
    document.querySelectorAll('a.wa-link').forEach(function (a) {
      var text = a.getAttribute('data-wa-' + l) || WA_TEXT[l];
      a.href = 'https://wa.me/218922925816?text=' + encodeURIComponent(text);
    });
  }
  applyLang(root.lang === 'en' ? 'en' : 'ar');
  var btn = document.getElementById('langToggle');
  if (btn) btn.addEventListener('click', function () {
    var next = root.lang === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem('ds-lang', next); } catch (e) {}
    applyLang(next);
  });

  // ---- header border once scrolled ----
  var header = document.querySelector('.site-header');
  var floatBtn = document.querySelector('.wa-float');
  var contact = document.getElementById('contact');
  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- hide floating WhatsApp while the contact section is on screen ----
  if ('IntersectionObserver' in window && contact && floatBtn) {
    new IntersectionObserver(function (es) {
      floatBtn.classList.toggle('hide', es[0].isIntersecting);
    }, { threshold: 0.25 }).observe(contact);
  }

  // ---- reveal on scroll ----
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      // small stagger for siblings in the same grid
      var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('reveal'); });
      el.style.transitionDelay = Math.min(sibs.indexOf(el), 5) * 70 + 'ms';
      el.classList.add('in');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(function (el) { io.observe(el); });
})();

// netflix-style motion: billboard player + rows
(function () {
  var video = document.getElementById('mfVideo');
  if (!video) return;
  var items = document.querySelectorAll('.mf-item'), backdrop = document.getElementById('nfBackdrop');
  function set(id, ar, en) {
    var el = document.getElementById(id); if (!el) return;
    el.querySelector('[data-l="ar"]').textContent = ar;
    el.querySelector('[data-l="en"]').textContent = en;
  }
  function play() { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
  items.forEach(function (b) {
    b.addEventListener('click', function () {
      items.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var f = b.dataset.file, poster = 'assets/motion/' + f + '.jpg';
      video.pause();
      video.setAttribute('poster', poster);
      DSPlayer.set(video, { mp4: 'assets/motion/' + f + '.mp4', hls: b.dataset.hls });
      video.width = +b.dataset.w; video.height = +b.dataset.h;
      if (backdrop) backdrop.style.backgroundImage = "url('" + poster + "')";
      set('mfKind', b.dataset.kindAr, b.dataset.kindEn);
      set('mfTitle', b.dataset.titleAr, b.dataset.titleEn);
      set('mfDesc', b.dataset.desc, '');
      document.getElementById('mfWatch').href = 'watch/' + b.dataset.slug + '.html';
      var hero = document.querySelector('.nf-hero'), r = hero.getBoundingClientRect();
      if (r.top < 60 || r.bottom > innerHeight) hero.scrollIntoView({ behavior: 'smooth', block: 'center' });
      play();
    });
  });
  var pb = document.getElementById('nfPlay'); if (pb) pb.addEventListener('click', play);
  document.querySelectorAll('.mf-rail-wrap').forEach(function (w) {
    var rail = w.querySelector('.mf-rail');
    function step(dir) {
      var rtl = document.documentElement.dir === 'rtl';
      rail.scrollBy({ left: dir * rail.clientWidth * 0.8 * (rtl ? -1 : 1), behavior: 'smooth' });
    }
    w.querySelector('.mf-prev').addEventListener('click', function () { step(-1); });
    w.querySelector('.mf-next').addEventListener('click', function () { step(1); });
    function fit() { w.classList.toggle('no-scroll', rail.scrollWidth <= rail.clientWidth + 2); }
    fit(); addEventListener('resize', fit); addEventListener('load', fit);
  });
})();

// play one motion video at a time
document.addEventListener('play', function (e) {
  if (e.target.tagName !== 'VIDEO') return;
  document.querySelectorAll('video').forEach(function (v) { if (v !== e.target) v.pause(); });
}, true);
