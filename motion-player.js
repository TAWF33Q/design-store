// DesignStore — مشغّل فيديو يختار الجودة حسب سرعة الإنترنت (HLS)
// فيديو فيه data-hls يعمل بثلاث جودات، وأي فيديو آخر يبقى MP4 عاديًا كما هو.
// Safari والآيفون يشغّلان HLS بأنفسهما، وبقية المتصفحات عبر hls.js الذي لا يُحمَّل إلا عند الحاجة.
window.DSPlayer = (function () {
  var LIB = new URL('assets/vendor/hls.light.min.js?v=1.7.5', document.currentScript.src).href;
  var HLS_TYPE = 'application/vnd.apple.mpegurl';
  var lib = null; // وعد تحميل المكتبة، مرة واحدة للصفحة
  var isApple = /Apple/.test(navigator.vendor || '');

  function loadLib() {
    return lib || (lib = new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = LIB;
      s.fetchPriority = 'high';
      s.onload = function () { window.Hls && Hls.isSupported() ? ok(Hls) : no(new Error('hls unsupported')); };
      s.onerror = function () { s.remove(); lib = null; no(new Error('hls not loaded')); };
      document.head.appendChild(s);
    }));
  }

  // تقدير أولي للسرعة (بت/ثانية) قبل أول مقطع: من زمن تحميل المكتبة نفسها، ثم من المتصفح، ثم قيمة حذرة
  function firstEstimate() {
    var t = performance.getEntriesByName && performance.getEntriesByName(LIB)[0];
    if (t && t.transferSize > 50000 && t.responseEnd > t.responseStart) {
      return t.encodedBodySize * 8000 / (t.responseEnd - t.responseStart) * 0.7;
    }
    var c = navigator.connection;
    return c && c.downlink ? c.downlink * 1e6 * 0.7 : 700000;
  }

  function play(video) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }

  function stop(video) {
    var s = video._ds;
    if (!s) return;
    video._ds = null;
    s.off();
    if (s.hls) s.hls.destroy();
    video.parentNode.classList.remove('is-preparing');
  }

  // src = { mp4: 'x.mp4', hls: 'x/master.m3u8' أو فارغ }
  function set(video, src) {
    stop(video);
    if (!src.hls || (!isApple && !window.MediaSource && !video.canPlayType(HLS_TYPE))) {
      video.preload = 'metadata';
      video.src = src.mp4;
      return;
    }

    var s = video._ds = { hls: null, off: function () { offs.forEach(function (f) { f(); }); } };
    var offs = [], wants = false, resumeAt = 0;
    function on(target, name, fn) {
      target.addEventListener(name, fn);
      offs.push(function () { target.removeEventListener(name, fn); });
    }
    function alive() { return video._ds === s; }

    // إن تعذّر HLS لأي سبب: الملف العادي من الموضع نفسه
    function fallback() {
      if (!alive()) return;
      var at = video.currentTime || resumeAt, go = wants || !video.paused;
      stop(video);
      video.preload = 'metadata';
      video.src = src.mp4;
      if (at) video.addEventListener('loadedmetadata', function () { video.currentTime = at; }, { once: true });
      if (go) play(video);
    }

    if (isApple && video.canPlayType(HLS_TYPE)) {
      on(video, 'error', fallback);
      video.preload = 'metadata';
      video.src = src.hls;
      return;
    }

    // حتى تجهز المكتبة يبقى زر التشغيل فعّالًا، ومن يضغطه مبكرًا يبدأ العرض له فور الجاهزية
    if (!video.paused) { wants = true; resumeAt = video.currentTime; }
    video.preload = 'none';
    if (wants) hold(); else video.src = src.mp4;
    function hold() {
      video.parentNode.classList.add('is-preparing');
      video.removeAttribute('src');
      video.load();
    }
    on(video, 'loadeddata', function () { video.parentNode.classList.remove('is-preparing'); });
    on(video, 'play', function () {
      if (!s.hls) { wants = true; start(); hold(); return; }
      s.hls.config.maxBufferLength = 30;
      s.hls.config.maxMaxBufferLength = 60;
    });

    var started = false;
    function start() {
      if (started) return;
      started = true;
      loadLib().then(function (Hls) {
        if (!alive()) return;
        wants = wants || !video.paused; // ضُغط التشغيل للتو ولم يصل حدثه بعد
        var recovered = false;
        var hls = s.hls = new Hls({
          startPosition: resumeAt || -1,
          // قبل الضغط على التشغيل تُجهَّز أول 6 ثوانٍ فقط، فلا يُستهلك إنترنت الزائر دون حاجة
          maxBufferLength: wants ? 30 : 6,
          maxMaxBufferLength: wants ? 60 : 6,
          abrEwmaDefaultEstimate: firstEstimate(),
          testBandwidth: false,
          abrBandWidthUpFactor: 0.9
        });
        hls.on(Hls.Events.ERROR, function (_, d) {
          if (!d.fatal || !alive()) return;
          if (d.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) { recovered = true; hls.recoverMediaError(); return; }
          // انقطاع النت أثناء العرض: نعيد المحاولة بدل الانتقال إلى ملف أثقل
          if (d.type === Hls.ErrorTypes.NETWORK_ERROR && hls.levels.length && video.readyState > 0) {
            setTimeout(function () { if (alive()) hls.startLoad(); }, 3000);
            return;
          }
          fallback();
        });
        hls.on(Hls.Events.MANIFEST_PARSED, function () {
          if (wants) play(video);
        });
        video.removeAttribute('src');
        hls.loadSource(src.hls);
        hls.attachMedia(video);
      }).catch(fallback);
    }

    // التجهيز عند اقتراب الفيديو من الشاشة أو عند الضغط على التشغيل، أيهما أسبق
    if (wants || !('IntersectionObserver' in window)) { start(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: '400px 0px' });
    io.observe(video);
    offs.push(function () { io.disconnect(); });
  }

  document.querySelectorAll('video[data-hls]').forEach(function (v) {
    set(v, { mp4: v.getAttribute('src'), hls: v.dataset.hls });
  });

  return { set: set };
})();
