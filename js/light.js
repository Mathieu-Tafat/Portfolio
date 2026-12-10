/* Mode clair. Rien n'est stocké : le choix reste dans l'adresse (?theme=light), comme la langue. */
(function () {
  var root = document.documentElement;
  var light = new URLSearchParams(location.search).get('theme') === 'light';
  root.classList.toggle('light-mode', light);   // appliqué tout de suite, sans flash sombre

  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'css/light.css?v=8';
  document.head.appendChild(css);

  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 4.2A9 9 0 1 0 21 12a7.500 7.500 0 1 1-4.500-7.800z"/></svg>';
  var LABELS = {
    fr: ['Passer en mode clair', 'Passer en mode sombre'],
    en: ['Switch to light mode', 'Switch to dark mode'],
    ja: ['ライトモードに切り替え', 'ダークモードに切り替え']
  };

  /* couleur des barres du navigateur et de la barre d'état de la web app */
  function chrome() {
    var t = document.querySelector('meta[name="theme-color"]');
    var b = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (t) t.content = light ? '#f8fdff' : '#12000a';
    if (b) b.content = light ? 'default' : 'black-translucent';
  }
  chrome();

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'theme-toggle';
    document.body.appendChild(btn);

    function render() {
      var label = (LABELS[root.lang] || LABELS.fr)[light ? 1 : 0];
      btn.innerHTML = light ? MOON : SUN;
      btn.setAttribute('aria-label', label);
      btn.title = label;
      chrome();
    }
    btn.addEventListener('click', function () {
      light = !light;
      root.classList.toggle('light-mode', light);
      var u = new URL(location.href);
      if (light) u.searchParams.set('theme', 'light'); else u.searchParams.delete('theme');
      history.replaceState(null, '', u.toString());
      render();
    });
    new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['lang'] });
    render();
  });
})();