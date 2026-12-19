/* Profondeur légère : mur courbe des grilles, relief 3DS du hub, mots fléchés qui suivent un peu la souris.
   Rien n'est stocké. Tout est coupé en version accessible et avec « animations réduites ». */
(function () {
  var root = document.documentElement, raf = 0;
  var off = function () { return root.classList.contains('lite-mode') || matchMedia('(prefers-reduced-motion: reduce)').matches; };

  /* ---- grilles de projets : un seul calcul à l'ouverture et au redimensionnement ---- */
  function curve() {
    raf = 0;
    var g = document.getElementById('og-grid');
    if (!g || off()) return;
    var half = g.clientWidth / 2, small = innerWidth <= 768;
    g.querySelectorAll('.og-cell').forEach(function (c, i) {
      var x = (c.offsetLeft + c.offsetWidth / 2 - half) / half;   // offsetLeft : insensible aux effets 3D
      c.style.setProperty('--ry', (-x * (small ? 6 : 13)).toFixed(1) + 'deg');
      c.style.setProperty('--z', (-x * x * (small ? 50 : 130)).toFixed(0) + 'px');
      c.style.setProperty('--n', Math.min(i, 12));
      if (!c._arrived) { c._arrived = 1; if (i < 12) c.classList.add('og-cell--arrive'); }
    });
  }
  function later() { if (!raf) raf = requestAnimationFrame(curve); }
  var box = document.getElementById('overlay-content');
  if (box) new MutationObserver(later).observe(box, { childList: true });
  addEventListener('resize', later);

  /* ---- hub : profondeur d'une carte = sa taille (les petites sont « plus loin ») ---- */
  setTimeout(function () {
    var sl = [].slice.call(document.querySelectorAll('.splide__slide'));
    var s = sl.map(function (el) { return parseFloat(getComputedStyle(el).getPropertyValue('--s')) || 0.7; });
    var lo = Math.min.apply(null, s), hi = Math.max.apply(null, s);
    sl.forEach(function (el, k) { el.style.setProperty('--d', hi > lo ? ((s[k] - lo) / (hi - lo)).toFixed(2) : '0.5'); });
  }, 600);

  /* ---- souris : deux variables (-1 à 1) lissées, posées seulement sur la grille ouverte (pas sur toute la page) ---- */
  if (!matchMedia('(hover: hover)').matches) return;
  var tx = 0, ty = 0, mx = 0, my = 0, run = 0;
  function target() { return document.getElementById('og-grid') || document.querySelector('.mf-grid'); }
  function loop() {
    var el = target();
    if (!el) { run = 0; return; }
    mx += (tx - mx) * 0.2; my += (ty - my) * 0.2;
    el.style.setProperty('--mx', mx.toFixed(3));
    el.style.setProperty('--my', my.toFixed(3));
    if (Math.abs(tx - mx) + Math.abs(ty - my) > 0.002) run = requestAnimationFrame(loop); else run = 0;
  }
  addEventListener('pointermove', function (e) {
    if (off() || !target()) return;
    tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1;
    if (!run) run = requestAnimationFrame(loop);
  }, { passive: true });
})();
