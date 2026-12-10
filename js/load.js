/* Ajoute la slide Paint à script.js sans modifier le fichier, y compris en ouvrant index.html directement :
   on intercepte la fonction qu'il lance au chargement, on la complète, puis on la laisse s'exécuter. */
(function () {
  var changes = [
    ['// Tag en japonais sur chaque slide',
     'SLIDE_DATA.push({ title: "Paint", jp: "ペイント", paint: true });\n  // Tag en japonais sur chaque slide'],
    ['if (d.profile) showOverlay(buildProfile);',
     'if (d.paint) showOverlay(() => { currentData = null; window.buildPaint(overlayContent); });\n    else if (d.profile) showOverlay(buildProfile);'],
    ['if (d.profile) { buildProfile(); focusOverlayTitle(); return; }',
     'if (d.paint) { currentData = null; window.buildPaint(overlayContent); focusOverlayTitle(); return; }\n      if (d.profile) { buildProfile(); focusOverlayTitle(); return; }']
  ];
  var original = document.addEventListener;
  document.addEventListener = function (type, fn, opt) {
    if (type === 'DOMContentLoaded' && String(fn).indexOf('SLIDE_DATA') !== -1) {
      document.addEventListener = original;
      try {
        var code = String(fn);
        changes.forEach(function (c) {
          if (code.indexOf(c[0]) === -1) throw new Error('repère absent : ' + c[0]);
          code = code.replace(c[0], function () { return c[1]; });
        });
        fn = (0, eval)('(' + code + ')');
      } catch (err) {   // le site normal, sans la slide Paint
        console.warn('Paint désactivé :', err.message);
        var li = document.getElementById('splide01-slide10');
        if (li) li.remove();
      }
    }
    return original.call(document, type, fn, opt);
  };
})();