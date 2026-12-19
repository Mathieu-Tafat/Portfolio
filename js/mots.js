/* Mots fléchés + mot secret + mouche. Rien n'est enregistré : tout repart à zéro au rechargement. */
window.Mots = (function () {
  const N = 12, SECRET = 'CREATION';
  // [mot, ligne, colonne, sens, étiquette, définition, case grasse (position dans le mot), ordre dans le mot secret]
  const W = [
    ['MAGENTA', 5, 1, 'v', 'Rennes 2', 'M de CMJN', 4, 8],
    ['MUR', 9, 5, 'v', 'Jeux', 'Inter\u00adface trop impo\u00adsante', 2, 2],
    ['BICHROMIE', 6, 3, 'h', 'Édition', 'Duo d’encres', 1, 6],
    ['ROBOTS', 4, 3, 'v', 'Affiche', 'Film de ferrail\u00adles et anti\u00adcapi\u00adta\u00adliste', 4, 5],
    ['CROSSED', 1, 11, 'v', 'Anim 2D', 'Série de K.\u200bDebbache', 5, 3],
    ['MOUCHE', 6, 9, 'v', 'Anim 3D', 'Vole dans une chambre', 1, 7],
    ['AQUARELLE', 11, 1, 'h', 'Illus', 'Peinture agré\u00adable et douce', 0, 4],
    ['CTRL', 8, 7, 'v', 'Pochette', 'Touche à raccourcis', 0, 1]
  ];
  const cells = {}, typed = {};
  W.forEach((w, n) => [...w[0]].forEach((ch, i) => {
    const k = (w[1] + (w[3] === 'v' ? i : 0)) + ',' + (w[2] + (w[3] === 'h' ? i : 0));
    const c = cells[k] || (cells[k] = { ch: ch, words: [] });
    c.words.push(n);
    if (i === w[6]) c.num = w[7];
  }));

  const style = document.createElement('style');
  style.textContent = `
  .mf{flex:1;min-height:0;overflow:hidden;display:flex;font-family:"Quintessential",serif;color:var(--ink,#fff)}
  .mf-grid{--c:min(80px,calc((100vw - 60px) / 12),calc((100vh - 160px) / 12));--c:min(80px,calc((100vw - 60px) / 12),calc((100dvh - 160px) / 12));margin:auto;display:grid;grid-template-columns:repeat(12,var(--c));grid-auto-rows:var(--c);gap:2px}
  .mf-cell,.mf-clue{position:relative;border:1px solid var(--accent);box-sizing:border-box}
  .mf-cell input{width:100%;height:100%;box-sizing:border-box;padding:0;border:0;border-radius:0;background:transparent;color:inherit;text-align:center;text-transform:uppercase;font:calc(var(--c)*.55) "Quintessential",serif}
  .mf-cell input:focus{background:rgba(255,26,58,.3);outline:0}
  .mf-bold{border-width:3px}.mf-bold input{font-weight:700;-webkit-text-stroke:1px currentColor}
  .mf-cell small{position:absolute;top:0;left:2px;font-size:9px;pointer-events:none}
  .mf-clue{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px;overflow:hidden;background:var(--accent);color:#fff;font:max(6px,calc(var(--c)*.145))/1.15 "Quintessential",serif;border-width:1px;line-height:1.15;text-align:center;hyphens:manual}
  .mf-grid .mf-long{font-size:max(5.5px,calc(var(--c)*.125));line-height:1.05}
  .mf{position:relative}
  .mf-lens{position:fixed;z-index:99999;width:var(--d);height:var(--d);border-radius:50%;overflow:hidden;pointer-events:none;color:var(--ink,#fff);animation:mf-lens .25s cubic-bezier(.2,1.4,.4,1) both;
  box-shadow:-3px 0 0 rgba(255,26,58,.9),3px 0 0 rgba(120,0,24,.9),0 14px 36px rgba(0,0,0,.5)}
  .mf-lens .mf-grid{filter:drop-shadow(-1.2px 0 rgba(255,30,60,.6))}
  .mf-lens .mf-clue{transform:none!important}
  .mf-lens .lf{background:rgba(255,26,58,.3)}
  body:has(>.mf-lens) #overlay-content>.mf>.mf-grid{transform:none!important}
  @keyframes mf-lens{from{transform:scale(.2);opacity:0}}
  @media(prefers-reduced-motion:reduce){.mf-lens{animation:none}}
  html.light-mode .mf-clue{color:var(--ink)}
  .mf-secret{margin-top:32px;font-family:"Quintessential",serif;color:var(--ink,#fff)}
  .mf-secret div{display:flex;flex-wrap:wrap;align-items:flex-start;gap:6px;margin-top:8px}
  .mf-secret span{display:flex;flex-direction:column;align-items:center;font-size:12px}
  .mf-secret input{width:30px;padding:0;background:transparent;border:0;border-bottom:2px solid var(--accent);border-radius:0;color:inherit;font:22px "Quintessential",serif;text-align:center;text-transform:uppercase}
  .mouche{position:fixed;left:0;top:0;z-index:1200;width:56px;height:56px;padding:0;border:0;background:none;will-change:transform}
  .mouche canvas{position:absolute;left:0;top:0;width:56px;height:56px}
  /* version accessible : ni mots fléchés ni Paint (slides, menu, plan du site, mot secret, mouche) */
  html.lite-mode :is(#splide01-slide10,#splide01-slide11,.top-link[aria-label="Mots fléchés"],.top-link[aria-label="Paint"],.og-sitemap li:has(>[data-cat="9"]),.mf-secret,.mouche){display:none!important}
  .splide__slide[data-idx="クロスワード"].vide{background:#000}
  .splide__slide[data-idx="クロスワード"].vide .splide-bg-video{display:none}`;
  document.head.appendChild(style);

  function build(box) {
    let grid = '';
    const clues = {};
    W.forEach(w => { clues[(w[1] - (w[3] === 'v')) + ',' + (w[2] - (w[3] === 'h'))] = w; });
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const k = r + ',' + c, x = cells[k], q = clues[k];
      if (x) grid += '<div class="mf-cell' + (x.num ? ' mf-bold' : '') + '">' + (x.num ? '<small>' + x.num + '</small>' : '') +
        '<input maxlength="1" autocomplete="off" autocapitalize="characters" spellcheck="false" data-k="' + k + '" value="' + (typed[k] || '') +
        '" aria-label="Ligne ' + (r + 1) + ', colonne ' + (c + 1) + ' : ' + x.words.map(n => W[n][5]).join(' / ') + '"></div>';
      else if (q) grid += '<button type="button" class="mf-clue' + (q[5].length > 24 ? ' mf-long' : '') + '">' + q[5] + '<span>' + (q[3] === 'h' ? '▶' : '▼') + '</span></button>';
      else grid += '<div></div>';
    }
    box.insertAdjacentHTML('beforeend', '<div class="mf"><div class="mf-grid">' + grid + '</div></div>');

    const root = box.querySelector('.mf');
    let cur = 0, last = null;
    const at = k => root.querySelector('input[data-k="' + k + '"]');
    const keys = n => [...W[n][0]].map((_, i) => (W[n][1] + (W[n][3] === 'v' ? i : 0)) + ',' + (W[n][2] + (W[n][3] === 'h' ? i : 0)));
    const step = (k, d) => { const a = keys(cur), next = a[a.indexOf(k) + d]; if (next) at(next).focus(); };
    root.addEventListener('focusin', e => {
      const k = e.target.dataset.k; if (!k) return;
      if (!cells[k].words.includes(cur)) cur = cells[k].words[0];
      e.target.select();
    });
    root.addEventListener('click', e => {           // second clic sur un croisement : change de sens
      const k = e.target.dataset.k; if (!k) return;
      const ws = cells[k].words;
      if (k === last && ws.length > 1) cur = ws[(ws.indexOf(cur) + 1) % ws.length];
      last = k; e.target.select();
    });
    root.addEventListener('input', e => {
      const k = e.target.dataset.k;
      typed[k] = e.target.value = e.target.value.normalize('NFD').replace(/[^a-z]/gi, '').slice(-1).toUpperCase();
      if (typed[k]) step(k, 1);
    });
    root.addEventListener('keydown', e => {
      const k = e.target.dataset.k; if (!k) return;
      if (e.key === 'Backspace' && !e.target.value) { e.preventDefault(); step(k, -1); }
      const m = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
      if (m) { e.preventDefault(); const p = k.split(',').map(Number), t = at((p[0] + m[0]) + ',' + (p[1] + m[1])); if (t) t.focus(); }
    });
  }

  function secret(after) {
    if (flying) return;                        // déjà trouvé : plus de ligne
    const slots = [...SECRET].map((_, i) => '<span><input maxlength="1" autocomplete="off" aria-label="Lettre ' + (i + 1) + '">' + (i + 1) + '</span>').join('');
    after.insertAdjacentHTML('afterend', '<form class="mf-secret"><div>' + slots + '<button type="submit" class="nav-btn">Entrer</button></div><p role="status"></p></form>');
    const f = after.nextElementSibling, inputs = [...f.querySelectorAll('input')];
    inputs.forEach((inp, i) => {
      inp.addEventListener('focus', () => inp.select());
      inp.addEventListener('input', () => {
        inp.value = inp.value.normalize('NFD').replace(/[^a-z]/gi, '').slice(-1).toUpperCase();
        if (inp.value && inputs[i + 1]) inputs[i + 1].focus();
      });
      inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && inputs[i - 1]) { e.preventDefault(); inputs[i - 1].focus(); } });
    });
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (inputs.map(x => x.value).join('') === SECRET) { f.remove(); fly(); }
      else f.querySelector('p').textContent = 'Ce n’est pas ça. Explore encore les catégories.';
    });
  }

  let flying = false;
  function fly() {
    if (flying) return;
    flying = true;
    const nest = document.querySelector('.splide__slide[data-idx="クロスワード"]');   // la mouche est sortie : sa slide devient noire
    if (nest) nest.classList.add('vide');
    const calm = () => document.documentElement.classList.contains('lite-mode') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const bar = () => { const e = document.getElementById('bg-speed'); return e ? +e.value : 60; };
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'mouche';
    el.setAttribute('aria-label', 'Mouche');
    // l'image est réduite une seule fois en 112 px ; l'ombre est calculée une fois aussi (aucun filtre en direct)
    const shadow = document.createElement('canvas'), body = document.createElement('canvas');
    [shadow, body].forEach(c => { c.width = c.height = 112; el.appendChild(c); });
    const src = new Image();
    src.onload = () => {
      const k = 92 / Math.max(src.width, src.height), w = src.width * k, h = src.height * k, x = (112 - w) / 2, y = (112 - h) / 2;
      body.getContext('2d').drawImage(src, x, y, w, h);
      const g = shadow.getContext('2d');
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.shadowOffsetX = 200;
      g.drawImage(body, -200, 0);
    };
    src.src = 'img/mouche.png';
    document.body.appendChild(el);
    let audio;
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    // vol de mouche : battement d'ailes (~200 Hz) qui tremble en hauteur et en volume, placé à gauche ou à droite
    function buzz() {
      if (!audio || document.hidden || calm() || bar() === 0) return;
      const t = audio.currentTime, dur = 1 + Math.random() * 1.3, n = Math.round(dur * 40);
      const base = 180 + Math.random() * 40;
      let f = base;
      const pitch = new Float32Array(n), vol = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        f += (Math.random() - .5) * 28 + (base - f) * .15;
        pitch[i] = f;
        vol[i] = .05 * Math.sin(Math.PI * i / (n - 1)) * (.55 + Math.random() * .45);
      }
      const g = audio.createGain(), band = audio.createBiquadFilter();
      band.type = 'bandpass'; band.frequency.value = 900; band.Q.value = .7;
      g.gain.setValueCurveAtTime(vol, t, dur);
      let out = g;
      if (audio.createStereoPanner) {
        const pan = audio.createStereoPanner();
        pan.pan.value = Math.max(-1, Math.min(1, x / innerWidth * 2 - 1));
        g.connect(pan); out = pan;
      }
      out.connect(audio.destination);
      band.connect(g);
      [1, 1.013].forEach(m => {
        const o = audio.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueCurveAtTime(pitch.map(v => v * m), t, dur);
        o.connect(band); o.start(t); o.stop(t + dur);
      });
    }
    let x = -60, y = innerHeight / 2, a = 0, boost = 0, last = 0;
    const bright = () => document.documentElement.classList.contains('light-mode');
    (function again() { buzz(); setTimeout(again, bright() ? 1800 : 4500); })();
    let mouse = null;
    addEventListener('pointermove', e => { mouse = { x: e.clientX - 28, y: e.clientY - 28 }; }, { passive: true });
    el.addEventListener('pointerdown', e => {          // touchée : elle s'enfuit à l'opposé du clic
      e.preventDefault();
      a = Math.atan2(y + 28 - e.clientY, x + 28 - e.clientX) + (Math.random() - .5);
      boost = 12; buzz();
    });
    el.addEventListener('click', e => { if (!e.detail) { a += 2 + Math.random() * 2; boost = 12; buzz(); } });   // clavier
    const place = (px, py, angle) => {
      el.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)';
      body.style.transform = 'rotate(' + angle + 'rad)';
      shadow.style.transform = 'translate(7px,11px) rotate(' + angle + 'rad)';
    };
    (function move(ts) {
      requestAnimationFrame(move);
      const dt = Math.min(3, (ts - last) / 16.7 || 1); last = ts || 0;
      if (calm()) { place(innerWidth - 80, innerHeight - 110, 0); return; }
      const wild = bright();
      const k = Math.pow(.12 * Math.pow(20.8, bar() / 100) / .35, .8) * (wild ? 3.5 : 1);
      a += (Math.random() - .5) * (wild ? 1.3 : .35) * dt;
      // attirée par le curseur par petites périodes : 2,5 s toutes les 8 s, avec un cap très souple
      if (mouse && (ts || 0) % 8000 > 5500 && boost < 1) {
        const dx = mouse.x - x, dy = mouse.y - y;
        if (Math.hypot(dx, dy) > 70) {
          const to = Math.atan2(dy, dx);
          a += Math.atan2(Math.sin(to - a), Math.cos(to - a)) * .1 * dt;
        }
      }
      const v = ((wild || Math.sin((ts || 0) / 900) > -.3 ? 2 : .5) * k + boost) * dt;
      boost *= Math.pow(.94, dt);
      x = Math.max(-60, Math.min(innerWidth - 50, x + Math.cos(a) * v));
      y = Math.max(0, Math.min(innerHeight - 56, y + Math.sin(a) * v));
      place(x, y, a + Math.PI / 2);
    })(0);
  }

  /* Loupe sur toute la page : un clic (hors cases à remplir et boutons) la fait apparaître ; elle suit ensuite la souris avec
     un léger retard et agrandit tout ce qu'elle survole (copie vivante du contenu). Un nouveau clic ou Échap la range. */
  (function () {
    const ZOOM = 2.6;
    let lens = null, inner = null, src = null, pt = { x: 0, y: 0 }, lc = { x: 0, y: 0 }, size = 0;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const close = () => { if (lens) lens.remove(); lens = inner = src = null; };
    const sync = () => {
      const a = src.querySelectorAll('input'), b = inner.querySelectorAll('input'), act = document.activeElement;
      a.forEach((x, i) => { const d = b[i]; if (!d) return; if (d.value !== x.value) d.value = x.value; d.classList.toggle('lf', x === act); });
    };
    function tick() {
      if (!lens || !src.isConnected) { close(); return; }
      requestAnimationFrame(tick);
      sync();
      lc.x += (pt.x - lc.x) * 0.16; lc.y += (pt.y - lc.y) * 0.16;   // petit retard
      const C = src.getBoundingClientRect(), cx = clamp(lc.x, 0, innerWidth), cy = clamp(lc.y, 0, innerHeight);
      lens.style.left = (cx - size / 2) + 'px';
      lens.style.top = (cy - size / 2) + 'px';
      inner.style.transform = 'translate(' + (size / 2 - (cx - C.left) * ZOOM) + 'px,' + (size / 2 - (cy - C.top) * ZOOM) + 'px) scale(' + ZOOM + ')';
    }
    document.addEventListener('click', e => {
      const page = document.getElementById('overlay-content');
      if (!page || !page.querySelector('.mf') || !e.target.closest('#overlay-box')) return;
      if (e.target.closest('input, textarea, select, a, #overlay-hint') || (e.target.closest('button') && !e.target.closest('.mf-clue'))) return;
      if (lens) { close(); return; }
      src = page;
      size = Math.min(400, innerWidth - 16, innerHeight - 16);
      pt = { x: e.clientX, y: e.clientY - (e.pointerType === 'touch' ? 90 : 0) }; lc = { x: pt.x, y: pt.y };
      lens = document.createElement('div');
      lens.className = 'mf-lens'; lens.setAttribute('aria-hidden', 'true'); lens.inert = true;
      lens.style.setProperty('--d', size + 'px');
      const bg = getComputedStyle(document.getElementById('overlay-box')).backgroundColor;
      lens.style.background = bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : '#220808';
      inner = page.cloneNode(true);
      inner.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));   // (la racine garde son id pour garder son style)
      inner.style.cssText = 'position:absolute;left:0;top:0;margin:0;transform-origin:0 0;width:' + page.offsetWidth + 'px;height:' + page.offsetHeight + 'px';
      lens.appendChild(inner); document.body.appendChild(lens);
      tick();
    });
    document.addEventListener('pointermove', e => { pt.x = e.clientX; pt.y = e.clientY - (e.pointerType === 'touch' ? 90 : 0); }, { passive: true });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && lens) { close(); e.stopPropagation(); e.stopImmediatePropagation(); } }, true);
  })();

  return { build: build, secret: secret };
})();