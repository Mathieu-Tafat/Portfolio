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
  /* ===== INDICES : un par mot. Écris l'indice entre les guillemets. =====
     Il est porté par un petit personnage qui marche sur la page et ne se lit qu'À TRAVERS LA LOUPE. */
  const INDICES = {
    MAGENTA: "Rennes 2",
    MUR: "Jeu associé à mon édition Barre de Vie",
    BICHROMIE: "Méthode utilisée pour mon édition Barre de Vie",
    ROBOTS: "Film dont j'ai fait l'affiche bleue",
    CROSSED: "Animation 2D",
    MOUCHE: "Animation 3D",
    AQUARELLE: "Méthode utilisée pour mon exposition",
    CTRL: "Nom d'une musique dont j'ai réalisé la cover"
  };
  const cells = {}, typed = {};
  let walkRaf = 0;
  W.forEach((w, n) => [...w[0]].forEach((ch, i) => {
    const k = (w[1] + (w[3] === 'v' ? i : 0)) + ',' + (w[2] + (w[3] === 'h' ? i : 0));
    const c = cells[k] || (cells[k] = { ch: ch, words: [] });
    c.words.push(n);
    if (i === w[6]) c.num = w[7];
  }));

  const style = document.createElement('style');
  style.textContent = `
  .mf{flex:1;min-height:0;overflow:hidden;display:flex;font-family:"Quintessential",serif;color:var(--ink,#fff)}
  .mf-grid{--c:min(80px,calc((100vw - 60px) / 12),calc((100vh - 160px) / 12));--c:min(80px,calc((100vw - 60px) / 12),calc((100dvh - 160px) / 12));margin:6px auto auto;display:grid;grid-template-columns:repeat(12,var(--c));grid-auto-rows:var(--c);gap:2px}
  .mf-cell,.mf-clue{position:relative;border:1px solid var(--accent);box-sizing:border-box}
  .mf-cell input{width:100%;height:100%;box-sizing:border-box;padding:0;border:0;border-radius:0;background:transparent;color:inherit;text-align:center;text-transform:uppercase;font:calc(var(--c)*.55) "Quintessential",serif}
  .mf-cell input:focus{background:rgba(255,26,58,.3);outline:0}
  .mf-bold{border-width:3px}.mf-bold input{font-weight:700;-webkit-text-stroke:1px currentColor}
  .mf-cell small{position:absolute;top:0;left:2px;font-size:9px;pointer-events:none}
  .mf-clue{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px;overflow:hidden;background:var(--accent);color:#fff;font:max(6px,calc(var(--c)*.145))/1.15 "Quintessential",serif;border-width:1px;line-height:1.15;text-align:center;hyphens:manual}
  .mf-grid .mf-long{font-size:max(5.5px,calc(var(--c)*.125));line-height:1.05}
  .mf{position:relative}
  .mf-lens{position:fixed;z-index:99999;width:var(--d);height:var(--d);border-radius:50%;pointer-events:none;color:var(--ink,#fff);animation:mf-lens .25s cubic-bezier(.2,1.4,.4,1) both;
  box-shadow:-3px 0 0 rgba(255,26,58,.9),3px 0 0 rgba(120,0,24,.9),0 14px 36px rgba(0,0,0,.5)}
  .mf-card{position:fixed;z-index:99999;width:var(--d);height:var(--d);display:flex;align-items:center;justify-content:center;padding:calc(var(--d)*.14);box-sizing:border-box;border-radius:50%;pointer-events:none;text-align:center;font:var(--f)/1.25 "Quintessential",serif;color:var(--ink,#fff);background:var(--paper,#220808);text-shadow:-1.2px 0 rgba(255,30,60,.7);animation:mf-lens .25s cubic-bezier(.2,1.4,.4,1) both;
  box-shadow:-3px 0 0 rgba(255,26,58,.9),3px 0 0 rgba(120,0,24,.9),0 14px 36px rgba(0,0,0,.5)}
  .mf-walkers{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}
  .mf-walker{position:absolute;left:0;top:0;width:7px;height:10px;will-change:transform}
  .mf-walker svg{display:block;width:7px;height:10px;overflow:visible;transform:scaleX(var(--d,1))}
  .mf-walker svg *{fill:none;stroke:var(--accent,#ff1a3a);stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}
  .mf-walker svg circle{fill:var(--accent,#ff1a3a)}
  html.light-mode .mf-walker svg *{stroke:var(--accent-text,#00718a)}
  html.light-mode .mf-walker svg circle{fill:var(--accent-text,#00718a)}
  html.light-mode .mf-hint{border-color:var(--accent-text,#00718a)}
  .mf-walker svg g{transform-box:view-box}
  .mf-walker .l1{transform-origin:10px 19px;transform:rotate(var(--a,0deg))}
  .mf-walker .l2{transform-origin:10px 19px;transform:rotate(calc(var(--a,0deg) * -1))}
  .mf-walker .a1{transform-origin:10px 11px;transform:rotate(calc(var(--a,0deg) * -.8))}
  .mf-walker .a2{transform-origin:10px 11px;transform:rotate(calc(var(--a,0deg) * .8))}
  .mf-hint{position:absolute;left:50%;bottom:calc(100% + 2px);transform:translateX(-50%);white-space:nowrap;padding:1px 5px;font:10px/1.3 "Quintessential",serif;color:#fff;background:rgba(0,0,0,.78);border:1px solid var(--accent,#ff1a3a);opacity:0}
  .mf-lens .mf-hint{opacity:1}
  html.light-mode .mf-hint{color:var(--ink);background:rgba(255,255,255,.92)}
  @media(hover:none){.mf-walker{pointer-events:auto}.mf-walker::before{content:"";position:absolute;inset:-20px}}
  html.lite-mode .mf-walkers{display:none}
  .mf-links{position:absolute;inset:0;width:100%;height:100%;overflow:visible;opacity:0;pointer-events:none}
  .mf-links line{stroke:var(--accent,#ff1a3a);stroke-width:1.3}
  .mf-links circle{fill:none;stroke:var(--accent,#ff1a3a);stroke-width:1.5}
  html.light-mode .mf-links line,html.light-mode .mf-links circle{stroke:var(--accent-text,#00718a)}
  .mf-lens .mf-links{opacity:1}
  .mf-disk{position:absolute;inset:0;border-radius:50%;overflow:hidden}
  .mf-lens::before,.mf-lens::after{content:"";position:absolute;inset:0;z-index:2;border-radius:50%;pointer-events:none}
  .mf-lens::before{-webkit-backdrop-filter:blur(2.5px);backdrop-filter:blur(2.5px);-webkit-mask-image:radial-gradient(closest-side,transparent 42%,#000 86%);mask-image:radial-gradient(closest-side,transparent 42%,#000 86%)}
  .mf-lens::after{-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);-webkit-mask-image:radial-gradient(closest-side,transparent 68%,#000 100%);mask-image:radial-gradient(closest-side,transparent 68%,#000 100%)}
  .mf-disk.fish{filter:url(#mf-fish)}
  .mf-lens .mf-grid{filter:drop-shadow(-1.2px 0 rgba(255,30,60,.6))}
  .mf-lens,.mf-lens *,.mf-card{pointer-events:none!important}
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
      else if (q) grid += '<button type="button" data-w="' + W.indexOf(q) + '" class="mf-clue' + (q[5].length > 24 ? ' mf-long' : '') + '">' + q[5] + '<span>' + (q[3] === 'h' ? '▶' : '▼') + '</span></button>';
      else grid += '<div></div>';
    }
    box.insertAdjacentHTML('beforeend', '<div class="mf"><div class="mf-grid">' + grid + '</div></div>');

    const root = box.querySelector('.mf');
    // petits personnages rouges qui marchent ; chacun porte l'indice d'un mot (visible seulement dans la loupe)
    const man = '<svg viewBox="0 0 20 30" aria-hidden="true"><circle cx="10" cy="5" r="3.2"/><path d="M10 8.5V19"/><g class="a1"><path d="M10 11 5 17"/></g><g class="a2"><path d="M10 11 15 17"/></g><g class="l1"><path d="M10 19 6 28"/></g><g class="l2"><path d="M10 19 14 28"/></g></svg>';
    root.insertAdjacentHTML('beforeend', '<div class="mf-walkers" aria-hidden="true"><svg class="mf-links">' + W.map(() => '<g><line/><circle r="3.5"/></g>').join('') + '</svg>' + W.map((w, n) =>
      '<div class="mf-walker">' + man + '<span class="mf-hint"></span></div>').join('') + '</div>');
    root.querySelectorAll('.mf-hint').forEach((h, n) => { h.textContent = INDICES[W[n][0]] || ('Indice n° ' + (n + 1) + ' : à écrire'); });
    walkSeen = false;
    if (!walkRaf) walkRaf = requestAnimationFrame(walkLoop);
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

  /* ---- personnages : positions et pas calculés en JS, pour que la copie dans la loupe soit identique ---- */
  const still = () => document.documentElement.classList.contains('lite-mode') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let walkT = 0, walkSeen = false, lensInfo = null;
  function walkLoop(ts) {
    const layer = document.querySelector('.mf-walkers');
    if (!layer || !layer.isConnected) { walkRaf = 0; return; }
    const shown = !!document.querySelector('#overlay.show .mf-walkers');
    if (shown) walkSeen = true; else if (walkSeen) { walkRaf = 0; return; }   // fenêtre refermée : on arrête
    walkRaf = requestAnimationFrame(walkLoop);
    if (!shown) return;   // la fenêtre s'ouvre encore : on attend
    const dt = Math.min(.05, (ts - (walkT || ts)) / 1000); walkT = ts;
    const Wd = layer.clientWidth, Ht = layer.clientHeight, calm = still();
    if (!Wd || !Ht) return;
    const L = layer.getBoundingClientRect(), links = layer.querySelectorAll('.mf-links g'), mf = layer.parentElement;
    layer.querySelectorAll('.mf-walker').forEach((el, i, all) => {
      let st = el._s;
      if (!st) st = el._s = { x: Math.random() * Math.max(1, Wd - 12), y: 20 + Math.random() * Math.max(1, Ht - 36), ty: 0, v: calm ? 0 : 230 + Math.random() * 170, dir: Math.random() < .5 ? -1 : 1, ph: Math.random() * 6, t: 0 };
      // il s'arrête 5 s dès que la loupe passe dessus : le temps de remonter le trait jusqu'à la case
      const over = !!lensInfo && Math.hypot(L.left + st.x + 3.5 - lensInfo.x, L.top + st.y + 5 - lensInfo.y) < 45;   // « survolé » = le centre de la loupe est sur lui
      if (over && ts >= (st.cool || 0)) { st.until = ts + 5000; st.cool = ts + 6500; }   // survolé : il s'arrête 5 s
      const frozen = ts < (st.until || 0);
      if (!calm && !frozen) {
        st.t -= dt;
        if (st.t <= 0) {   // ils courent comme des fous : demi-tour et nouvelle hauteur au hasard, toutes les 0,3 à 1,3 s
          st.t = .3 + Math.random();
          if (Math.random() < .6) st.dir = -st.dir;
          st.ty = 20 + Math.random() * Math.max(1, Ht - 36);
        }
        st.y += Math.max(-1, Math.min(1, (st.ty - st.y) / 40)) * 150 * dt;
        st.x += st.v * st.dir * dt; st.ph += dt * (16 + st.v * .02);   // foulées rapides
        if (st.x > Wd - 10) { st.x = Wd - 10; st.dir = -1; } else if (st.x < 2) { st.x = 2; st.dir = 1; }
      }
      el.style.transform = 'translate(' + st.x.toFixed(1) + 'px,' + st.y.toFixed(1) + 'px)';
      el.style.setProperty('--a', (calm || frozen ? 0 : Math.sin(st.ph) * 50).toFixed(1) + 'deg');
      el.style.setProperty('--d', st.dir);
      // trait pointillé vers la case de définition du mot (lié à une case)
      const clue = mf.querySelector('.mf-clue[data-w="' + i + '"]'), g = links[i];
      if (clue && g) {
        const r = clue.getBoundingClientRect(), x2 = (r.left + r.width / 2 - L.left).toFixed(1), y2 = (r.top + r.height / 2 - L.top).toFixed(1), ln = g.firstElementChild, ci = g.lastElementChild;
        ln.setAttribute('x1', (st.x + 3.5).toFixed(1)); ln.setAttribute('y1', (st.y + 5).toFixed(1)); ln.setAttribute('x2', x2); ln.setAttribute('y2', y2);
        ci.setAttribute('cx', x2); ci.setAttribute('cy', y2);
      }
      if (g) g.setAttribute('opacity', frozen ? '1' : '0');   // trait visible seulement pour le personnage arrêté
    });
  }

  /* Loupe sur toute la page : un clic (hors cases à remplir et boutons) la fait apparaître ; elle suit ensuite la souris avec
     un léger retard et agrandit tout ce qu'elle survole (copie vivante du contenu). Un nouveau clic ou Échap la range. */
  (function () {
    const ZOOM = 2.3;   // (le fisheye ajoute environ x1,2 au centre)
    let lens = null, inner = null, src = null, pt = { x: 0, y: 0 }, lc = { x: 0, y: 0 }, size = 0;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    /* fisheye : le centre est gonflé et les bords sont resserrés. Carte de déplacement radiale calculée une fois,
       appliquée à la loupe par un filtre SVG (si le navigateur ne le gère pas, la loupe reste simplement plate). */
    const STRENGTH = 0.18;   // force du fisheye
    let fish = null;
    try {
      const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
      const g = cv.getContext('2d'), im = g.createImageData(n, n), K = STRENGTH / 0.6;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, r2 = u * u + v * v, k = r2 < 1 ? K * (1 - r2) : 0, i = (y * n + x) * 4;
        im.data[i] = Math.round(255 * (.5 - k * u)); im.data[i + 1] = Math.round(255 * (.5 - k * v)); im.data[i + 2] = 128; im.data[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
      svg.innerHTML = '<filter id="mf-fish" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
        '<feImage href="' + cv.toDataURL() + '" x="0" y="0" width="400" height="400" preserveAspectRatio="none" result="m"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="m" scale="120" xChannelSelector="R" yChannelSelector="G"/></filter>';
      document.body.appendChild(svg);
      fish = { img: svg.querySelector('feImage'), map: svg.querySelector('feDisplacementMap') };
    } catch (err) { fish = null; }
    const close = () => { if (lens) lens.remove(); lens = inner = src = null; lensInfo = null; };
    const sync = () => {
      const a = src.querySelectorAll('input'), b = inner.querySelectorAll('input'), act = document.activeElement;
      a.forEach((x, i) => { const d = b[i]; if (!d) return; if (d.value !== x.value) d.value = x.value; d.classList.toggle('lf', x === act); });
    };
    function tick() {
      if (!lens || !src.isConnected || !document.querySelector('#overlay.show .mf') || getComputedStyle(document.getElementById('overlay')).display === 'none') { close(); return; }   // page quittée : la loupe disparaît
      requestAnimationFrame(tick);
      sync();
      const ow = src.querySelectorAll('.mf-walker'), cw = inner.querySelectorAll('.mf-walker');
      ow.forEach((el, i) => { if (cw[i]) cw[i].style.cssText = el.style.cssText; });   // personnages synchronisés
      const og = src.querySelectorAll('.mf-links g'), cg = inner.querySelectorAll('.mf-links g');
      og.forEach((g, i) => { const t = cg[i]; if (!t) return;
        t.setAttribute('opacity', g.getAttribute('opacity') || '0');
        ['x1', 'y1', 'x2', 'y2'].forEach(k => t.firstElementChild.setAttribute(k, g.firstElementChild.getAttribute(k)));
        ['cx', 'cy'].forEach(k => t.lastElementChild.setAttribute(k, g.lastElementChild.getAttribute(k))); });
      lc.x += (pt.x - lc.x) * 0.16; lc.y += (pt.y - lc.y) * 0.16;   // petit retard
      const C = src.getBoundingClientRect(), cx = clamp(lc.x, 0, innerWidth), cy = clamp(lc.y, 0, innerHeight);
      lensInfo = { x: cx, y: cy, r: size / 2 };
      lens.style.left = (cx - size / 2) + 'px';
      lens.style.top = (cy - size / 2) + 'px';
      inner.style.transform = 'translate(' + (size / 2 - (cx - C.left) * ZOOM) + 'px,' + (size / 2 - (cy - C.top) * ZOOM) + 'px) scale(' + ZOOM + ')';
    }
    /* téléphone : les définitions sont minuscules et coupées dans leurs cases ; un appui affiche donc la définition entière
       dans une bulle ronde lisible, un autre appui la range */
    let card = null;
    const closeCard = () => { if (card) card.remove(); card = null; };
    setInterval(() => { if (card && !document.querySelector('#overlay.show .mf')) closeCard(); }, 400);
    function openCard(q) {
      const txt = (q.classList.contains('mf-walker') ? q.querySelector('.mf-hint').textContent : q.firstChild.textContent).replace(/\u00ad/g, ''), D = Math.min(320, innerWidth - 24), r = q.getBoundingClientRect();
      const cx = clamp(r.left + r.width / 2, D / 2 + 8, innerWidth - D / 2 - 8);
      let cy = r.top - D / 2 - 10; if (cy < D / 2 + 8) cy = r.bottom + D / 2 + 10;
      cy = clamp(cy, D / 2 + 8, innerHeight - D / 2 - 8);
      card = document.createElement('div');
      card.className = 'mf-card'; card._q = q; card.textContent = txt; card.setAttribute('aria-hidden', 'true');
      card.style.cssText = '--d:' + D + 'px;--f:' + (D * (txt.length > 34 ? .07 : txt.length > 20 ? .082 : .1)).toFixed(1) + 'px;left:' + (cx - D / 2) + 'px;top:' + (cy - D / 2) + 'px';
      (document.getElementById('overlay') || document.body).appendChild(card);
    }
    document.addEventListener('click', e => {
      const page = document.getElementById('overlay-content');
      if (!page || !page.querySelector('.mf') || !e.target.closest('#overlay-box')) return;
      if (e.pointerType === 'touch' || matchMedia('(hover: none)').matches) {
        const q = e.target.closest('.mf-clue, .mf-walker'), same = card && card._q === q;
        closeCard();
        if (q && !same) openCard(q);
        return;
      }
      if (e.target.closest('input, textarea, select, a, #overlay-hint') || (e.target.closest('button') && !e.target.closest('.mf-clue'))) return;
      if (lens) { close(); return; }
      src = page;
      size = Math.min(400, innerWidth - 16, innerHeight - 16);
      pt = { x: e.clientX, y: e.clientY - (e.pointerType === 'touch' ? 90 : 0) }; lc = { x: pt.x, y: pt.y };
      lens = document.createElement('div');
      lens.className = 'mf-lens'; lens.setAttribute('aria-hidden', 'true'); lens.inert = true;
      lens.style.setProperty('--d', size + 'px');
      const bg = getComputedStyle(document.getElementById('overlay-box')).backgroundColor;
      const disk = document.createElement('div');
      disk.className = 'mf-disk';
      disk.style.background = bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : '#220808';
      if (fish) {
        fish.img.setAttribute('width', size); fish.img.setAttribute('height', size);
        fish.map.setAttribute('scale', (size * 0.3).toFixed(1));
        disk.classList.add('fish');
      }
      inner = page.cloneNode(true);
      inner.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));   // (la racine garde son id pour garder son style)
      inner.style.cssText = 'position:absolute;left:0;top:0;margin:0;transform-origin:0 0;width:' + page.offsetWidth + 'px;height:' + page.offsetHeight + 'px';
      disk.appendChild(inner); lens.appendChild(disk);
      (document.getElementById('overlay') || document.body).appendChild(lens);   // dans la fenêtre : elle disparaît avec elle
      tick();
    });
    /* fermeture de la fenêtre (croix, Échap, changement de page) : la loupe et la bulle disparaissent dans tous les cas */
    const ov = document.getElementById('overlay');
    const shut = () => { close(); closeCard(); };
    if (ov) new MutationObserver(() => { if (!ov.classList.contains('show')) shut(); }).observe(ov, { attributes: true, attributeFilter: ['class', 'style'] });
    document.addEventListener('pointerdown', e => { if (e.target.closest('#overlay-hint')) shut(); }, true);
    document.addEventListener('click', e => { if (e.target.closest('#overlay-hint')) shut(); }, true);
    /* filet de sécurité : toute loupe ou bulle qui traîne hors de la page des mots fléchés est supprimée */
    setInterval(() => { if (!document.querySelector('#overlay.show .mf')) document.querySelectorAll('.mf-lens, .mf-card').forEach(n => n.remove()); }, 300);
    console.info('mots.js : loupe v14');   // pour vérifier dans la console que le bon fichier est chargé
    document.addEventListener('pointermove', e => { pt.x = e.clientX; pt.y = e.clientY - (e.pointerType === 'touch' ? 90 : 0); }, { passive: true });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && lens) { close(); e.stopPropagation(); e.stopImmediatePropagation(); } }, true);
  })();

  return { build: build, secret: secret };
})();