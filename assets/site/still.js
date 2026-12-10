/* on a phone the hero's silk ground never moves (system.js draws it once); drawing it costs ~1.7 s of
   main thread on a slow phone, so the same picture is shown as a ready image instead */
(function () {
  if (!window.matchMedia('(max-width: 639px)').matches) return;
  var m = document.querySelector('.hero__media[data-fx]');
  if (m) { m.removeAttribute('data-fx'); m.classList.add('hero__media--still'); }
})();

/* the demo video downloads and plays only when it comes near the screen (it is 0.8-2 MB) */
document.addEventListener('DOMContentLoaded', function () {
  var v = document.querySelector('video[data-autoplay]');
  if (!v || !('IntersectionObserver' in window)) { if (v) { v.preload = 'auto'; v.play().catch(function () {}); } return; }
  new IntersectionObserver(function (es, io) {
    es.forEach(function (e) {
      if (e.isIntersecting) { if (!v.dataset.started) { v.dataset.started = '1'; v.preload = 'auto'; } v.play().catch(function () {}); }
      else if (v.dataset.started && !v.paused) v.pause();
    });
  }, { rootMargin: '200px 0px' }).observe(v);
});
