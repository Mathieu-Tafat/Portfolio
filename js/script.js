document.addEventListener('DOMContentLoaded', function () {

  // =====================
  // RÉGLAGES FACILES À MODIFIER
  // =====================
  // Nombre de médias affichés par défaut dans la vue "projet en grand"
  // quand un projet n'a pas de liste "medias" (avant le texte final).
  // Mets 1 pour n'afficher que le média principal.
  const PROJECT_PLACEHOLDER_COUNT = 1;

  // Flottement des slides (desktop uniquement) : petite simulation "dans l'espace"
  const FLOAT_CELL_ROAM     = 0.5;   // part de sa case que chaque slide explore (0 = immobile, 1 = toute la case)
  const FLOAT_SPEED_X       = 0.10;  // vitesse de croisière horizontale (px par image) : faible = les slides bougent peu d'elles-mêmes
  const FLOAT_SPEED_Y       = 0.09;  // vitesse de croisière verticale
  const FLOAT_GOAL_MIN      = 8000;  // ms mini avant de choisir une nouvelle destination
  const FLOAT_GOAL_MAX      = 20000; // ms maxi
  const FLOAT_HOME_PULL     = 0.0008;// rappel vers sa case quand une slide s'en éloigne trop (pour rester bien répartie)
  const FLOAT_HOME_DAMP     = 0.03;  // freinage pendant ce rappel
  // La souris "remue l'eau" : en bougeant, elle crée un courant léger autour d'elle (les slides glissent
  // dans le sens du mouvement et sont un peu écartées), puis l'eau se calme. Rien n'est simulé : c'est une idée.
  const FLOAT_MOUSE_RANGE   = 420;    // px, étendue du courant autour de la souris
  const FLOAT_WATER_DRAG    = 0.004;  // entraînement dans le sens du mouvement de la souris
  const FLOAT_WATER_PUSH    = 0.003;  // écartement des slides proches du passage de la souris
  const FLOAT_DAMP          = 0.012;  // frottement de l'eau : les slides glissent puis ralentissent
  const FLOAT_SPACE         = 0;     // px de marge entre deux slides (0 = elles se touchent vraiment)
  const FLOAT_BUMP          = 0.35;  // vitesse mini d'éloignement après un choc
  const FLOAT_BOUNCE        = 0.92;  // élasticité des chocs (1 = parfaitement élastique)
  const FLOAT_MAXV          = 2.4;   // vitesse maxi (px par image)
  const FLOAT_STIFF         = 0.5;   // fermeté du contact (1 = dur, 0.1 = mou)

  // Taille des slides (desktop) : en em. Le nombre de slides visibles s'adapte tout seul à l'écran.
  const SLIDE_W_EM   = 20;
  const SLIDE_H_EM   = 26;
  const SLIDE_GAP_EM = -5.3;

  // Tailles aléatoires des slides au lancement (desktop) : facteur d'échelle min / max,
  // et part maximale de l'écran que toutes les slides ensemble peuvent occuper (pour que tout reste aéré).
  const SLIDE_SCALE_MIN = 0.6;
  const SLIDE_SCALE_MAX = 0.8;
  const SLIDE_TOTAL_MAX = 0.42;   // 0.42 = toutes les slides réunies prennent au plus 42 % de la surface utile

  // Cibles qui se baladent (img/cible.png) : un clic les fait tomber, d'autres clics les relancent
  const TARGET_IMG         = 'img/cible.png';
  const TARGET_COUNT       = 1;     // nombre de cibles à la fois (une seule : quand elle sort de l'écran, une autre tombe)
  const TARGET_SIZE_MIN    = 44;    // px
  const TARGET_SIZE_MAX    = 84;    // px
  const TARGET_GRAVITY     = 0.5;   // chute
  const TARGET_KICK        = 13;    // force d'un clic de jonglage (vers le haut)
  const TARGET_BOUNCE      = 0.55;  // rebond sur le sol (bandeau du bas)
  const TARGET_REST_MS     = 3500;  // au sol sans bouger : elle se remet à flotter

  // Intro : taille de "graphiste 2d et 3d" par rapport au nom (son espacement s'ajuste pour faire la même largeur)
  const INTRO_SUB_RATIO    = 0.4;

  // Chauffe des vidéos en arrière-plan pendant la question du prénom : nombre de vidéos téléchargées en même temps
  const WARM_CONCURRENCY   = 1;

  // Grille des projets : hauteur maximale d'une cellule par rapport à sa largeur (1 = carré).
  // Les images/vidéos verticales plus hautes que ça sont recadrées au centre dans la grille
  // (elles restent entières dans la vue projet).
  const GRID_MAX_RATIO = 1.1;

  // Vidéos des slides : cadence affichée (images par seconde). 0 = fluide / désactivé.
  const ICON_VIDEO_FPS = 15;
  // true : seule la slide active joue sa vidéo, les autres restent figées (beaucoup plus léger)
  const ICON_ONLY_ACTIVE = false;
  // vitesse des vidéos des slides non actives (0.3 = 30 % de la vitesse normale)
  const ICON_IDLE_SPEED = 0.3;

  // Fond animé
  const BG_DARKEN        = 0.3;  // assombrissement du fond (0 = aucun, 0.6 = très sombre)
  const BG_BASE_INTERVAL = 333;  // ms entre deux images du fond à vitesse ×1
  const BG_SPEED_DEFAULT = 0.35; // vitesse au départ (≈ 61 % de la barre) ; sert aussi de référence "×1" pour les animations
  const BG_SPEED_MIN     = 0.12; // vitesse mini de la barre (tout reste en mouvement lent, jamais figé)
  const BG_SPEED_MAX     = 2.5;  // vitesse maxi de la barre (tout en haut)
  const BG_SPEED_KNEE    = 60;   // jusqu'à cette position (en %), l'échelle est celle d'avant ; au-delà, elle accélère jusqu'au maximum

  // Vitesse globale réglée par la barre en bas à droite : fond, slides qui flottent,
  // bandeau du bas et vidéos des slides. Au minimum, tout reste en mouvement lent.
  let bgSpeed = BG_SPEED_DEFAULT;
  const animK = () => bgSpeed / BG_SPEED_DEFAULT; // 1 = vitesse normale

  // =====================
  // DETECTION TACTILE / MOUVEMENT RÉDUIT
  // =====================
  const isTouch      = window.matchMedia('(hover: none)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite         = isTouch || reduceMotion;

  // "Site optimisé" (bouton en haut) : version sobre, sans animation ni effet, qui ne rame pas.
  // Le choix est mémorisé entre les visites.
  let liteMode = false, liteWhy = '';
  const urlParams = new URLSearchParams(location.search);
  let explicitLite = urlParams.get('lite') === '1' ? true : (urlParams.get('lite') === '0' ? false : null);   // choix de l'adresse ou du bouton
  let explicitLang = ['fr', 'en', 'ja'].includes(urlParams.get('lang'));

  // mesure du débit sur nos propres fichiers (utile quand l'API Network Information n'existe pas : Safari, Firefox)
  function measuredSlow() {
    try {
      const es = performance.getEntriesByType('resource').filter(e => /\.(js|css)(\?|$)/.test(e.name) && e.encodedBodySize > 20000 && e.responseEnd > e.startTime);
      if (!es.length) return false;
      let bytes = 0, t0 = Infinity, t1 = 0;
      es.forEach(e => { bytes += e.encodedBodySize; t0 = Math.min(t0, e.startTime); t1 = Math.max(t1, e.responseEnd); });
      if (bytes < 100000) return false;
      return (bytes * 8) / ((t1 - t0) / 1000) < 1000000;     // moins de 1 Mbit/s
    } catch (err) { return false; }
  }

  if (window.__lite) { liteMode = !!window.__lite.on; liteWhy = window.__lite.why || ''; }   // décidé dès l'en-tête de la page
  else if (explicitLite !== null) { liteMode = explicitLite; liteWhy = 'url'; }
  else if (reduceMotion) { liteMode = true; liteWhy = 'motion'; }
  if (explicitLite === null && !liteMode && measuredSlow()) { liteMode = true; liteWhy = 'slow'; }
  const slowConn = liteWhy === 'slow';                         // connexion lente : pas de vidéos téléchargées en mode accessible
  const lightMedia = () => liteMode && slowConn;
  document.documentElement.classList.toggle('lite-mode', liteMode);

  // =====================
  // LANGUES : français (d'origine), anglais, japonais. Les traductions sont dans js/i18n.js.
  // Tout ce qui n'est pas traduit s'affiche en français.
  // =====================
  const I18N = window.I18N || { ui: {}, cats: {}, items: {} };
  const LANGS = [['fr', 'FR'], ['en', 'EN'], ['ja', '日本語']];
  const UI_FR = {
    introSub: 'graphiste 2d et 3d',
    gateLabel: 'Comment vous appelez-vous ?', gatePlaceholder: 'Votre prénom', gateEnter: 'Entrer', gateSkip: 'Passer',
    visitor: 'Visiteur',
    liteOn: 'Version accessible', liteOff: 'Version complète',
    liteOnTitle: 'Version sobre et lisible : aucune animation, texte plus confortable',
    liteOffTitle: 'Revenir à la version complète (animations et effets)',
    speed: 'Vitesse des animations',
    skillsTitle: 'Logiciels', skillsRegular: 'Utilisés régulièrement', skillsBasics: 'Notions',
    contactLabel: 'Contact',
    formEmail: 'Votre email', formSubject: 'Sujet', formMessage: 'Votre message', formSend: 'Envoyer',
    formSending: 'Envoi en cours…', formOk: 'Message envoyé, merci !',
    formErr: 'Une erreur est survenue, réessayez ou écrivez-moi directement par mail.',
    open: 'Ouvrir {c}', close: 'Fermer', closeProject: 'Fermer le projet', prev: 'Précédent', next: 'Suivant',
    project: 'Projet', mediaOf: 'Média {i} sur {n}', textOf: 'Texte, {i} sur {n}', gotoPage: 'Aller à la page {i}',
    navAria: 'Navigation principale', sectionAria: 'Catégories de projets', photoAria: 'Photo de Mathieu', clockAria: 'Heure',
    langAria: 'Langue',
    perfHint: 'Le site a l\'air de ramer sur cet appareil.', perfYes: 'Passer en version accessible', perfNo: 'Plus tard',
    siteTitle: 'Mathieu Tafat — graphiste 2D et 3D', skip: 'Aller au contenu principal',
    sitemap: 'Plan du site',
    formNote: 'Tous les champs sont obligatoires.', newWindow: '(nouvelle fenêtre)',
    noticeSlow: 'Connexion lente détectée : la version accessible, plus légère, a été chargée.',
    noticeMotion: 'Votre système demande de réduire les animations : la version accessible a été chargée.',
    noticeFull: 'Passer à la version complète', connChange: 'La connexion semble être devenue lente.',
  };
  let lang = 'fr';
  {
    const fromUrl = urlParams.get('lang');
    if (fromUrl === 'fr' || fromUrl === 'en' || fromUrl === 'ja') lang = fromUrl;
    else {   // langue du navigateur (japonais, français, sinon anglais)
      const nl = (navigator.language || 'fr').slice(0, 2).toLowerCase();
      lang = nl === 'ja' ? 'ja' : (nl === 'fr' ? 'fr' : 'en');
    }
  }
  document.documentElement.lang = lang;
  let visitorName = '';
  let gateRender = null;
  let navReady = false;                   // la barre du haut est construite (voir fitNav)
  let perfLevel = 0;                      // 0 = tout activé ; monte tout seul si le site rame (voir garde-fou)
  let iconOnlyActive = false;             // initialisé plus bas depuis ICON_ONLY_ACTIVE

  function t(key, vars) {
    const table = lang === 'fr' ? UI_FR : ((I18N.ui || {})[lang] || {});
    let str = table[key];
    if (str === undefined) str = UI_FR[key];
    if (str === undefined) return key;
    if (vars) Object.keys(vars).forEach(k => { str = str.split('{' + k + '}').join(vars[k]); });
    return str;
  }
  // catégorie / projet dans la langue courante (repli sur le français)
  function L(sl) {
    const tr = lang === 'fr' ? null : ((I18N.cats || {})[lang] || {})[sl.title];
    return tr ? Object.assign({}, sl, tr) : sl;
  }
  const itemsLC = {};   // index des traductions par chemin en minuscules : .png / .PNG ne cassent plus rien
  function itemTr(src) {
    const tbl = (I18N.items || {})[lang];
    if (!tbl) return null;
    if (!itemsLC[lang]) { itemsLC[lang] = {}; Object.keys(tbl).forEach(k => { itemsLC[lang][k.toLowerCase()] = tbl[k]; }); }
    return itemsLC[lang][src.toLowerCase()] || null;
  }
  function LI(item) {
    const tr = lang === 'fr' ? null : itemTr(item.src);
    return { caption: (tr && tr.caption) || item.caption, text: (tr && tr.text !== undefined) ? tr.text : item.text };
  }
  // RGAA 8.7 : un mot ou titre dans une autre langue que la page est signalé par un attribut lang
  function langOf(str) {
    if (/[\u3040-\u30ff\u3400-\u9fff]/.test(str)) return 'ja';
    if (/[\u0370-\u03ff]/.test(str)) return 'el';
    return '';
  }
  function la(str) { const l = langOf(str); return l && l !== lang ? ' lang="' + l + '"' : ''; }

  function LCat(title) {
    const tr = lang === 'fr' ? null : ((I18N.cats || {})[lang] || {})[title];
    return (tr && tr.title) || title;
  }

  const rand = (a, b) => a + Math.random() * (b - a);

  // GitHub (comme la plupart des serveurs) distingue .png de .PNG, pas Windows : si une image ou une vidéo est
  // introuvable, on la recharge une fois avec l'extension en majuscules / minuscules.
  window.addEventListener('error', function(e) {
    const el = e.target;
    if (!el || !el.tagName || (el.tagName !== 'IMG' && el.tagName !== 'VIDEO') || el._caseRetry) return;
    const src = el.getAttribute('src');
    const m = src && src.match(/\.([A-Za-z0-9]+)(\?.*)?$/);
    if (!m) return;
    el._caseRetry = true;
    const ext = m[1], alt = ext === ext.toLowerCase() ? ext.toUpperCase() : ext.toLowerCase();
    el.addEventListener('load', function() { if (typeof layoutMasonry === 'function') layoutMasonry(); }, { once: true });
    el.addEventListener('loadedmetadata', function() { if (typeof layoutMasonry === 'function') layoutMasonry(); }, { once: true });
    el.setAttribute('src', src.slice(0, src.length - m[0].length) + '.' + alt + (m[2] || ''));
  }, true);

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  const isVideoSrc = src => /\.(mp4|webm|ogg)$/i.test(src);

  // =====================
  // CURSEUR CROSSHAIR PERSONNALISÉ (desktop) : blanc, devient rouge au survol des éléments cliquables
  // avec une transition douce (les diagonales se rapprochent du centre). Un vrai curseur CSS ne peut
  // pas être animé, donc on le dessine nous-mêmes et on masque le curseur natif.
  // =====================
  if (!isTouch) {
    const cur = document.createElement('div');
    cur.id = 'cursor';
    cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML =
      '<svg viewBox="0 0 32 32" width="32" height="32">' +
        '<g class="cur-out" fill="none" stroke="#000" stroke-opacity="0.55" stroke-width="4">' +
          '<path d="M16 2v10M16 20v10M2 16h10M20 16h10"/>' +
          '<path class="diag" d="M8 8l4 4M24 8l-4 4M8 24l4-4M24 24l-4-4"/>' +
        '</g>' +
        '<g class="cur-col" fill="none">' +
          '<path d="M16 3v9M16 20v9M3 16h9M20 16h9"/>' +
          '<path class="diag" d="M8.5 8.5l3.5 3.5M23.5 8.5l-3.5 3.5M8.5 23.5l3.5-3.5M23.5 23.5l-3.5-3.5"/>' +
        '</g>' +
      '</svg>';
    document.body.appendChild(cur);
    document.documentElement.classList.add('custom-cursor');

    const HOVER_SEL = 'a, button, .splide__slide, .og-cell, #btn-start, .target, #bg-speed, .og-img, label[for]';
    const TEXT_SEL  = 'input, textarea, select, [contenteditable="true"]';
    let cx = -100, cy = -100, curRaf = 0;

    document.addEventListener('mousemove', function(e) {
      cx = e.clientX; cy = e.clientY;
      if (!curRaf) curRaf = requestAnimationFrame(() => {
        curRaf = 0;
        cur.style.transform = 'translate3d(' + (cx - 16) + 'px,' + (cy - 16) + 'px,0)';
      });
      const t = e.target;
      const isText = !!(t.closest && t.closest(TEXT_SEL));
      cur.style.opacity = isText ? '0' : '1';          // sur un champ de texte : curseur texte natif
      cur.classList.toggle('is-hover', !!(t.closest && t.closest(HOVER_SEL)));
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { cur.style.opacity = '0'; });
  }

  // =====================
  // INTRO (texte)
  // =====================
  const intro = document.createElement('div');
  intro.id = 'intro';
  intro.innerHTML = '<div id="intro-name"><img class="intro-big intro-logo" src="img/pdp.png" alt="Mathieu Tafat"></div>';
  document.body.appendChild(intro);

  // Nom = 86 % de la largeur d'écran ; la ligne du dessous est étalée pour faire exactement la même largeur
  function fitIntro() {
    if (!intro.isConnected) return;
    const big = intro.querySelector('.intro-big'), sub = intro.querySelector('.intro-sub');
    if (!big) return;
    const target = big.classList.contains('intro-logo') ? Math.min(window.innerWidth * 0.5, window.innerHeight * 0.4, 420) : Math.min(window.innerWidth * 0.86, 1500);   // logo : taille raisonnable
    big.style.fontSize = '100px';
    big.style.fontSize = (100 * target / big.getBoundingClientRect().width).toFixed(2) + 'px';
    if (!sub) return;   // plus de ligne sous le logo
    const nameW = big.getBoundingClientRect().width;
    sub.style.letterSpacing = '0px';
    sub.style.marginRight = '0px';
    sub.style.fontSize = (parseFloat(big.style.fontSize) * INTRO_SUB_RATIO).toFixed(2) + 'px';
    let natural = sub.getBoundingClientRect().width;
    if (natural > nameW * 0.9) {   // police plus large que prévu : on la réduit pour garder de l'espace entre les lettres
      sub.style.fontSize = (parseFloat(sub.style.fontSize) * nameW * 0.9 / natural).toFixed(2) + 'px';
      natural = sub.getBoundingClientRect().width;
    }
    const ls = (nameW - natural) / (sub.textContent.length - 1);
    sub.style.letterSpacing = ls.toFixed(2) + 'px';
    sub.style.marginRight = (-ls).toFixed(2) + 'px';   // le dernier espacement ne compte pas
  }
  fitIntro();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitIntro);
  if (document.fonts && document.fonts.load) {   // on réajuste dès que les deux polices sont réellement chargées
    Promise.all([document.fonts.load('800 20px Jost'), document.fonts.load('20px Quintessential')]).then(fitIntro).catch(() => {});
  }
  window.addEventListener('resize', fitIntro);

  const splideElIntro = document.querySelector('.splide');
  const topbarIntro   = document.getElementById('topbar');
  const pseudoEl      = document.getElementById('pseudo');
  const bgBar = document.getElementById('bgbar');
  const tickerEl = document.getElementById('ticker');
  const targetsEl = document.getElementById('targets');
  [splideElIntro, topbarIntro, bgBar, tickerEl, targetsEl].forEach(el => {
    if (!el) return;
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
  });

  setTimeout(() => { intro.classList.add('intro-visible'); }, 1000);   // le logo attend 1 s avant d'apparaître

  let gateOpen = true; // tant que le prénom n'est pas saisi, le clavier ne pilote pas le site

  // =====================
  // SPLIDE INIT
  // =====================
  // Sur ordinateur, les slides flottent partout : le carrousel ne défile donc jamais
  // (perPage = nombre total de slides). Toutes, Contact compris, sont toujours à l'écran.
  const SLIDE_COUNT = document.querySelectorAll('.splide__slide').length;

  var splide = new Splide('.splide', {
    type: 'slide',
    perPage: SLIDE_COUNT,
    focus: '0',
    gap: SLIDE_GAP_EM + 'em',
    fixedWidth: SLIDE_W_EM + 'em',
    fixedHeight: SLIDE_H_EM + 'em',
    keyboard: false,
    drag: false,
    speed: 120,
    breakpoints: {
      768: {
        perPage: 3,
        focus: 'center',
        trimSpace: false,
        fixedWidth: '9em',
        fixedHeight: '12em',
        gap: '1em',
        drag: true,
      },
      480: {
        perPage: 1,
        focus: 'center',
        trimSpace: false,
        fixedWidth: '70vw',
        fixedHeight: '58vh',
        gap: '0.8em',
        drag: true
      }
    }
  }).mount();

  // =====================
  // TAILLES ALÉATOIRES (desktop) : entre SLIDE_SCALE_MIN et SLIDE_SCALE_MAX,
  // puis réduites si besoin pour que le total reste sous SLIDE_TOTAL_MAX de l'écran
  // =====================
  if (!isTouch) {
    const els = Array.from(document.querySelectorAll('.splide__slide'));
    const em  = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const W = SLIDE_W_EM * em, H = SLIDE_H_EM * em;
    let sc = els.map(() => rand(SLIDE_SCALE_MIN, SLIDE_SCALE_MAX));
    const usable = Math.max(1, window.innerWidth - 32) * Math.max(1, window.innerHeight - 96 - 70);
    const total  = sc.reduce((acc, v) => acc + (W * v) * (H * v), 0);
    const limit  = usable * SLIDE_TOTAL_MAX;
    if (total > limit) { const f = Math.sqrt(limit / total); sc = sc.map(v => Math.max(v * f, SLIDE_SCALE_MIN * 0.9)); }   // jamais sous 90 % du minimum
    els.forEach((el, i) => el.style.setProperty('--s', sc[i].toFixed(3)));
  }

  // =====================
  // BOUTON START
  // =====================
  const btnStart = document.createElement('div');
  btnStart.id = 'btn-start';
  btnStart.textContent = '';

  function attacherStart() {
    const activeSlide = document.querySelector('.splide__slide.is-active');
    if (!activeSlide) return;
    if (btnStart.parentElement) btnStart.parentElement.removeChild(btnStart);
    const titre = activeSlide.querySelector('.titre');
    btnStart.textContent = titre ? titre.textContent : '';
    activeSlide.appendChild(btnStart);
  }

  attacherStart();
  splide.on('move', function() { setTimeout(attacherStart, 10); });

  // =====================
  // LECTURE DES VIDÉOS SEULEMENT QUAND ELLES SONT VISIBLES
  // =====================
  const videoObserver = ('IntersectionObserver' in window)
    ? new IntersectionObserver(entries => {
        entries.forEach(en => {
          const v = en.target;
          if (en.isIntersecting) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
          else v.pause();
        });
      }, { threshold: 0.25 })
    : null;

  function watchVideo(v) { if (liteMode) return; if (videoObserver) videoObserver.observe(v); }

  const splideVideos = Array.from(document.querySelectorAll('video.splide-bg-video'));

  // seule la slide active joue sa vidéo (ou toutes si ICON_ONLY_ACTIVE = false) ; rien en mode optimisé
  function syncIconVideos() {
    if (liteMode || overlayOpen) { splideVideos.forEach(v => v.pause()); return; }
    splideVideos.forEach(v => {
      const on = !iconOnlyActive || v.parentElement.classList.contains('is-active');
      applyVideoRate(v);
      if (on) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } else v.pause();
    });
  }
  splide.on('move', function() { setTimeout(syncIconVideos, 30); });

  // les vidéos des slides ne sont téléchargées qu'en version complète (jamais en version accessible)
  function loadIconVideos() {
    splideVideos.forEach(v => { if (v._loaded) return; v._loaded = true; v.preload = 'auto'; v.load(); });
  }
  // une icône peut avoir une vidéo de secours (data-fallback) si son fichier n'existe pas encore
  splideVideos.forEach(v => {
    const fb = v.dataset.fallback;
    if (fb) v.addEventListener('error', () => { if (!v._fb) { v._fb = true; v.src = fb; v.load(); } });
  });
  if (!liteMode) loadIconVideos();

  // =====================
  // VIDÉOS DES SLIDES : vitesse (barre globale × accélération au survol)
  // =====================
  function applyVideoRate(vid) {
    const k = animK();
    if (k <= 0) { vid.pause(); return; }
    const active = vid.parentElement && vid.parentElement.classList.contains('is-active');
    const vk = 0.5 + 0.5 * k;   // les vidéos suivent la barre, mais plus doucement que le reste
    vid.playbackRate = Math.max(0.0625, Math.min(16, vk * (vid._mult || 1) * (active ? 1 : ICON_IDLE_SPEED)));
  }

  document.querySelectorAll('.splide__slide').forEach(function(slide) {
    const vid = slide.querySelector('video.splide-bg-video');
    if (!vid) return;
    const setMult = m => { vid._mult = m; applyVideoRate(vid); };

    if (isTouch) {
      slide.addEventListener('touchstart', function() { setMult(3); }, { passive: true });
      slide.addEventListener('touchend', function() { setMult(1); }, { passive: true });
    } else {
      slide.addEventListener('mouseenter', function() { setMult(3); });
      slide.addEventListener('mouseleave', function() { setMult(1); });
    }
  });

  // Effet "pas fluide" : la vidéo joue en cachette et on n'en affiche qu'ICON_VIDEO_FPS images par seconde
  if (ICON_VIDEO_FPS > 0) {
    const iconPairs = splideVideos.map(v => {
      const cv = document.createElement('canvas');
      cv.className = 'splide-bg-video splide-bg-canvas';
      cv.setAttribute('aria-hidden', 'true');
      v.insertAdjacentElement('afterend', cv);
      return { v: v, cv: cv, cx: cv.getContext('2d'), ready: false };
    });
    let lastIcon = 0;
    (function drawIcons(ts) {
      requestAnimationFrame(drawIcons);
      if (ts - lastIcon < 1000 / ICON_VIDEO_FPS) return;
      lastIcon = ts;
      if (overlayOpen || liteMode || document.hidden) return;
      iconPairs.forEach(p => {
        const v = p.v;
        // Seule la slide active passe par le canvas (effet saccadé). Les autres affichent leur vidéo
        // directement, au ralenti : une seule copie d'image à la fois au lieu de sept.
        if (perfLevel >= 2 || !p.cv.parentElement.classList.contains('is-active')) {
          if (p.ready) { p.ready = false; v.classList.remove('has-canvas'); p.cv.style.visibility = 'hidden'; }
          return;
        }
        if (v.readyState < 2 || v.paused || !v.videoWidth) return;
        const w = Math.min(400, v.videoWidth);
        const h = Math.round(w * v.videoHeight / v.videoWidth);
        if (p.cv.width !== w || p.cv.height !== h) { p.cv.width = w; p.cv.height = h; }
        p.cx.drawImage(v, 0, 0, w, h);
        if (!p.ready) { p.ready = true; v.classList.add('has-canvas'); p.cv.style.visibility = ''; }
      });
    })(0);
  }

  // =====================
  // DONNÉES PAR SLIDE
  // Chaque projet peut avoir une liste optionnelle  medias: ["img/a.png", "img/b.mp4", ...]
  // (affichés dans la vue "projet en grand", suivis de la slide de texte).
  // Sans "medias", on utilise le média principal (src) répété PROJECT_PLACEHOLDER_COUNT fois.
  // =====================
  const SLIDE_DATA = [
    {
      title: "Profil",
      navLabel: "À propos",
      jp: "プロフィール",
      profile: true,
      text: "Graphiste 2D et 3D, diplômé en 2025 d'une Licence Professionnelle en Design Graphique. Je m'intéresse à des domaines variés, de l'identité visuelle à l'édition, en passant par le motion design, l'animation 3D et le jeu vidéo. J'aime explorer de nouvelles techniques et apprendre à utiliser les outils adaptés à chaque projet.\n\nLa culture, le cinéma et le jeu vidéo nourrissent mon travail, mais j'apprécie aussi de découvrir de nouveaux univers et de sortir de mes habitudes.\n\nJe suis ouvert aux projets et aux collaborations : n'hésitez pas à me contacter."
    },
    {
      title: "Service Communication Université Rennes 2",
      navLabel: "Communication",
      jp: "レンヌ2",
      desc: "Suite Adobe",
      images: [
        {
          src: "img/stagerennes2/recherche/recherche.png",
          caption: "Journée de la Recherche 2025",
          text: "Après plusieurs années sans édition, la Journée de la Recherche faisait son retour autour du thème « Recherche en société ». Le brief consistait à proposer une identité qui rende la recherche plus accessible, sans reprendre les codes scientifiques habituels. J'ai travaillé sur une ligature typographique reliant les mots et sur un fond bleu animé par des ondes multicolores, pour évoquer les échanges entre recherche et société. J'ai également posé un principe pour les éditions suivantes : renouveler le travail typographique chaque année tout en conservant une identité reconnaissable. J'ai réalisé les déclinaisons sur différents supports : affiches, réseaux sociaux, diaporama et brochure."
        },
        {
          src: "img/stagerennes2/campusweek/campus.png",
          caption: "Campus Week 2025",
          text: "La Campus Week est une semaine de rentrée consacrée à la vie étudiante de Rennes 2. Je voulais représenter cette communauté à travers une multitude de petits personnages, inspirés des dessins que je réalisais plus jeune, vivant ensemble sur l'affiche. Plutôt que de contourner le cartouche « Campus Week », contrainte importante de la composition, j'ai choisi de l'intégrer au visuel. Le projet a ensuite été décliné sur de nombreux supports : brochure, plan, réseaux sociaux, site internet et goodies."
        },
        {
          src: "img/stagerennes2/olympe/olymp.png",
          caption: "Olymp'in Fac 2025",
          text: "À partir du logo existant et d'une direction graphique définie avec le graphiste du service, j'ai conçu une affiche pour cet événement sportif étudiant. Je me suis orienté vers une esthétique inspirée du mouvement Memphis, avec des motifs simples associés aux différentes disciplines et des espaces dédiés aux informations pratiques. J'ai réalisé une affiche classique ainsi qu'une version au format pantalon."
        },
        {
          src: "img/stagerennes2/anim.mp4",
          caption: "Congrès SFSIC 2025",
          text: "Animation réalisée pour le congrès de la SFSIC à partir des totems graphiques conçus par le graphiste du service. J'ai animé les motifs image par image dans Illustrator, en déplaçant progressivement leurs éléments d'une frame à l'autre. Un exercice de mise en mouvement d'une identité existante, que je réaliserais aujourd'hui différemment, notamment avec Blender."
        },
        {
          src: "img/stagerennes2/cartel.png",
          caption: "Cartels SFSIC 2025",
          text: "Conception de plusieurs gabarits de cartels destinés à accompagner les contenus présentés lors du congrès de la SFSIC. Le travail consistait à reprendre les couleurs, les typographies et les totems de l'identité de l'événement pour créer des supports lisibles et cohérents avec l'ensemble de la communication."
        },
        {
          src: "img/stagerennes2/planegalite.png",
          caption: "Plan Action Égalité 2025-2028",
          text: "Mise en page de verbatims rapportant des propos problématiques entendus sur le campus, dans le cadre du plan d'action Égalité de Rennes 2. L'objectif était de faire ressortir la violence de ces paroles par une disposition dynamique des textes. J'ai réalisé la structure de mise en page à partir d'une sélection de typographies, tandis que le graphiste responsable du document a défini le traitement esthétique final."
        },
        {
          src: "img/signaletique/1.jpg",
          medias: ["img/signaletique/1.jpg", "img/signaletique/2.jpg", "img/signaletique/3.jpg", "img/signaletique/4.jpg", "img/signaletique/5.jpg"],
          caption: "Signalétique bâtiment",
          text: "En tant que graphiste indépendant, j'ai été missionné par le Service Communication de l'Université Rennes 2 pour concevoir la signalétique d'un nouveau bâtiment de la fac. Les délais étaient courts et le projet comportait plusieurs contraintes : les dimensions des panneaux, la position des entrées et la traduction en breton. J'ai également réalisé toute la petite signalétique : stickers sur les bâtiments, bandeaux, drapeaux, etc. Les images présentent le résultat."
        }
      ]
    },
    {
      title: "Jeux-vidéo",
      jp: "ビデオゲーム",
      desc: "Construct 2, Unity",
      images: [
        {
          src: "img/jeuvideo/MUR.mp4",
          caption: "MUR",
          text: "Développé en parallèle de mon mémoire « Barre de vie », MUR est un jeu de plateforme en 2D qui explore l'évolution des interfaces de jeu vidéo. Au cours d'une même partie, l'interface se transforme et devient une composante du gameplay. Le projet interroge la place de ces éléments : jusqu'où peut-on alléger une interface sans perdre les informations nécessaires au jeu ? À l'inverse, que se passe-t-il lorsqu'elle devient envahissante ? J'ai voulu en faire un terrain d'expérimentation, où l'on peut explorer ces extrêmes tout en jouant."
        },
        {
          src: "img/jeuvideo/course.mp4",
          caption: "-faire les courses",
          text: "Mon premier jeu en 3D réalisé avec Unity. Le joueur se lève et part faire les courses, mais croise en chemin un personnage qui le met au défi. Le jeu enchaîne alors plusieurs mini-jeux imaginés autour de cette situation quotidienne. Le projet est resté court et expérimental, mais m'a permis d'explorer différentes idées de gameplay et de m'amuser à créer des défis originaux."
        },
        {
          src: "img/3d/apaisant.mp4",
          caption: "Apaisant",
          text: "Concept de menu principal en 3D pour un jeu d'exploration à l'atmosphère sombre et calme. Dans un environnement à mi-chemin entre forêt et zone industrielle abandonnée, le joueur doit trouver une issue après être tombé en panne d'essence. L'idée est de créer une tension par l'absence de menace visible : les sons de la nature, le silence et la possibilité qu'une présence se rapproche suffisent à installer le doute."
        },
        {
          src: "img/3d/toisondor.mp4",
          caption: "Toison d'Or",
          text: "Concept de menu principal en 3D pour un jeu inspiré de la mythologie et des lieux sacrés. Dans un environnement très lumineux, épuré et mystique, le joueur aurait pour objectif de récupérer un objet légendaire en surmontant différentes épreuves, à travers des mécaniques de plateforme ou d'énigmes. Une ambiance musicale douce, ponctuée d'éléments étranges, viendrait troubler cette apparente sérénité."
        },
        {
          src: "img/3d/class.mp4",
          caption: "αιεαRELICTAεςτ",
          text: "Concept de menu principal en 3D pour un jeu de rôle inspiré du quotidien en milieu scolaire. Derrière cette apparence familière, tout semble jouer contre le personnage : gestion des relations, temps d'étude et événements imprévus compliquent progressivement sa progression vers l'obtention du diplôme. J'imagine un mélange de RPG et de roguelite dans lequel chaque choix compte et où les obstacles deviennent de plus en plus difficiles à surmonter."
        },
        {
          src: "img/jeuvideo/pokemon.png",
          caption: "Identités Pokémon Émeraude alternatives",
          text: "Projet personnel imaginant deux éditions alternatives de Pokémon Émeraude (2004), sur le principe de versions d'un même jeu présentant des différences graphiques et thématiques. Émeraude Delta s'inspire des ruines, de l'archéologie et des légendes anciennes, tandis qu'Émeraude Alpha explore un univers plus lumineux, idéal et presque divin. J'ai décliné ces deux directions à travers les jaquettes, les cartouches, les animations de lancement et une page de magazine inspirée des publications de l'époque."
        },
        {
          src: "img/jeuvideo/meute.png",
          caption: "Meute",
          text: "Projet personnel de jeu de stratégie sur grille. Le joueur contrôle une famille de loups vivant dans un zoo-refuge et qui cherche à s'en échapper pour partir en vacances. Chaque membre de la meute possède ses propres caractéristiques et capacités, ce qui permet d'imaginer différentes manières de franchir les obstacles et d'éviter les gardes. J'ai choisi une palette bleu et jaune, inspirée de la vision des loups, et exploré plusieurs écrans de jeu ainsi qu'une boîte imprimée et assemblée à la main. Le projet est resté au stade de l'expérimentation, avec l'envie d'imaginer un jeu de stratégie accessible à plusieurs personnes."
        },
        {
          src: "img/jeuvideo/finelame.mp4",
          caption: "Fine Lame",
          text: "Première version de mon projet de diplôme, Fine Lame était un jeu de plateforme dans lequel on incarnait un samouraï cherchant à devenir le plus fort, avec une inspiration tirée du livre Musashi. J'ai développé les dessins, les animations, une typographie et un système d'éclairage sous Construct 2, avec la musique composée par un ami. Malgré le travail engagé sur ce projet, j'ai finalement choisi de m'orienter vers une approche plus expérimentale avec MUR, davantage en lien avec mon sujet de recherche."
        },
        {
          src: "img/motiondesign/fullanimdelta.mp4",
          caption: "Pokémon Émeraude Delta",
          text: "Animation de lancement imaginée pour une édition alternative de Pokémon Émeraude (2004). Cette version explore un univers tourné vers les ruines, l'archéologie et les légendes anciennes, avec une identité inspirée des vestiges d'un monde oublié."
        },
        {
          src: "img/motiondesign/pokemon-alpha-maintitle.mp4",
          caption: "Pokémon Émeraude Alpha",
          text: "Animation de lancement imaginée pour une édition alternative de Pokémon Émeraude (2004). À l'opposé de Delta, cette version explore une esthétique lumineuse et idéale, entre nature, perfection et imagerie divine."
        }
      ]
    },
    {
      title: "Edition",
      jp: "エディトリアル",
      desc: "Huile de coude, suite Adobe",
      images: [
        {
          src: "img/edition/barre2vie.png",
          caption: "Barre de vie",
          text: "Mémoire de recherche consacré aux interfaces utilisateur des jeux vidéo japonais des années 1980 et 1990, jusqu'à l'arrivée de la 3D. J'y étudie leur définition, les contraintes techniques de l'époque, les typographies employées et l'évolution des codes graphiques à travers de nombreux jeux auxquels j'ai joué et dont j'ai analysé les interfaces. Une étude de cas sur la saga The Legend of Zelda permet d'approfondir cette évolution. J'aborde également les changements liés à l'arrivée de la 3D et les attentes actuelles en matière d'interface, notamment à travers un sondage mené auprès d'étudiant·es en arts, de la licence au master, et de membres du corps enseignant de Rennes 2. Pour l'édition, j'ai conçu une bichromie cyan et rouge ainsi qu'un système de lecture à deux niveaux : les images de jeu sont visibles au premier abord, tandis que le texte apparaît lorsque l'on soulève la page de droite. J'ai réalisé une version classique et une version à couverture rigide accompagnée d'un CD regroupant des émulateurs et les jeux testés. Un PDF du mémoire peut être fourni sur demande."
        },
        {
          src: "img/edition/mur.png",
          caption: "MUR - livret",
          text: "Livret conçu en complément de mon jeu MUR, inspiré des livrets fournis avec les jeux Nintendo DS. Je voulais retrouver le plaisir de découvrir un jeu en lisant son livret, en présentant son fonctionnement, ses commandes et son univers. J'ai également créé les éléments typographiques et graphiques du document. Pour rester cohérent avec le jeu, le livret suit la même logique d'évolution de l'interface : plus on avance, moins celle-ci occupe de place."
        },
        {
          src: "img/edition/lyber.png",
          caption: "Lyber & CSS",
          text: "Workshop de Licence Professionnelle mené avec le collectif Luuse. À partir d'un lyber, une version gratuite d'un livre diffusée en ligne sans mise en page, nous devions concevoir une édition en utilisant le codage HTML/CSS. J'ai pris en charge l'essentiel du développement, étant le plus à l'aise avec le code, tout en participant à une réflexion collective sur la direction graphique et en répartissant les rôles au sein du groupe. Le livre portant sur Emmanuel Macron et sa politique, nous avons développé une esthétique inspirée de la communication politique et de la polarisation entre droite et gauche."
        },
        {
          src: "img/edition/reggae.png",
          caption: "Reggaeton & Fin du Monde",
          text: "Fanzine réalisé en binôme autour du thème « Reggaeton & Fin du Monde », avec des contraintes de photocopie et de collage. Nos approches étaient différentes mais complémentaires : je développais les idées autour de la fin du monde, tandis que mon binôme apportait davantage de références au reggaeton. Le résultat cherche un équilibre entre ces deux univers. Ce projet a surtout été une expérience de collaboration, qui m'a appris à confronter des idées différentes, à partager mes doutes et à construire une proposition commune."
        },
        {
          src: "img/edition/flipbook/flipe.mp4",
          caption: "E - Flipbook",
          text: "Flipbook explorant l'évolution de la lettre « E » à travers différentes grandes catégories typographiques. Le projet m'a amené à concevoir un objet éditorial à la fois robuste et suffisamment souple pour permettre une manipulation répétée. La principale contrainte était de garantir le bon fonctionnement du feuilletage et la lisibilité des transformations. Le flipbook a été exposé au Cabinet du livre d'artiste de Rennes 2."
        }
      ]
    },
    {
      title: "Affiches",
      navLabel: "Affiches",
      jp: "ポスター",
      images: [
        {
          src: "img/affiche/enfanfare.jpg",
          caption: "En fanfare",
          text: "Affiche en 3D réalisée pour le film En fanfare d'Emmanuel Courcol."
        },
        {
          src: "img/affiche/gojira.png",
          caption: "Godzilla (PS3)",
          text: "Affiche liée au jeu Godzilla sur PS3, avec ma review écrite dessus. Elle faisait partie d'un projet de plusieurs affiches accompagnées de reviews : c'est la plus réussie."
        },
        {
          src: "img/affiche/robots.png",
          caption: "Robots",
          text: "Affiche liée au film d'animation Robots (2005)."
        },
        {
          src: "img/affiche/rocky.png",
          medias: ["img/affiche/rocky.png", "img/affiche/rocky2.jpg"],
          caption: "LALLAPALOOZA",
          text: "Affiche liée au manga Hajime no Ippo, sur le combat entre Makunouchi et Sendo, « LALLAPALOOZA ». Je l'ai réalisée en référence à l'affiche de Rocky 2, présentée en deuxième image."
        },
        {
          src: "img/affiche/starwars3.png",
          medias: ["img/affiche/starwars3.png", "img/affiche/starwars2.png", "img/affiche/starwars1.png"],
          caption: "Star Wars III : La Revanche des Sith",
          text: "Affiche du film Star Wars III, à partir d'une scène en 3D puis traitée dans Phosohop. Les trois images sont respectivement l'affiche finie, l'affiche au milieu du processus et la scène 3D dans Blender."
        },
        {
          src: "img/affiche/tokyogodfathers.png",
          caption: "Tokyo Godfathers",
          text: "Affiche du film Tokyo Godfathers de Satoshi Kon, faite dans Blender."
        },
        {
          src: "img/affiche/desiredoue.png",
          caption: "Désiré Doué",
          text: "Affiche d'un joueur du PSG, Désiré Doué, avec une référence à Axel Blaze d'Inazuma Eleven."
        },
        {
          src: "img/affiche/monterenhaut.png",
          medias: ["img/affiche/monterenhaut.png", "img/affiche/monterenhaut_3d.png"],
          caption: "MONTER EN HAUT",
          text: "Affiche réalisée à partir d'un rendu 3D sur Blender, puis sur Photoshop pour traiter les couleurs et la typographie. "
        },
        {
          src: "img/edition/1173.png",
          caption: "117³ - Exposition",
          text: "Affiche et supports de communication réalisés dans le cadre d'un workshop de Licence 2 Arts Plastiques consacré à la curation et à l'exposition collective des travaux des étudiant·es. Chargé de l'affiche après avoir exprimé mon intérêt pour le graphisme, j'ai travaillé avec le groupe pour construire une proposition commune. Le titre 117³ faisait référence au temps passé dans notre atelier durant une semaine, et j'ai choisi de représenter ce nombre par une photographie de la porte de l'atelier, vidée de son contenu. Le délai très court et la diversité des avis ont imposé de faire des choix pour aboutir à une composition cohérente. J'ai également réalisé des supports de promotion, notamment un flyer et des visuels pour les réseaux sociaux."
        }
      ]
    },
    {
      title: "Animation 2D",
      jp: "2Dアニメーション",
      desc: "Suite Adobe",
      images: [
        {
          src: "img/motiondesign/themachinist_final.mp4",
          caption: "The Machinist",
          text: "Animation inspirée du film The Machinist de Brad Anderson (2004). Je voulais retrouver cette impression que quelque chose ne tourne pas rond, dans un quotidien sombre et nihiliste où une présence mystérieuse semble perturber la vie du personnage. Je me suis notamment appuyé sur l'atmosphère de certaines scènes du film, dont celle de la salle de bain, pour construire un univers visuel inquiétant."
        },
        {
          src: "img/motiondesign/load.mp4",
          caption: "FC Loading",
          text: "Recréation de l'animation de chargement des jeux EA SPORTS FC, que je croise régulièrement en jouant. Le projet était un défi personnel : reproduire cette boucle tout en imaginant une variante du logo dans un style inspiré des jeux vidéo rétro, à partir de petites versions alternatives que j'avais déjà explorées."
        },
        {
          src: "img/motiondesign/crossed.mp4",
          caption: "Crossed",
          text: "Générique de fan imaginé pour Crossed, l'émission de Karim Debbache consacrée aux adaptations de jeux vidéo au cinéma. Après avoir revu l'émission, j'ai voulu proposer ma propre animation autour de son titre. J'ai choisi une interprétation littérale du mot « Crossed », sans chercher à développer une signification supplémentaire, en m'appuyant sur une musique existante qui n'a pas été composée pour ce projet."
        }
      ]
    },
    {
      title: "Animations 3D",
      jp: "3Dアニメーション",
      desc: "Blender, Suite Adobe",
      images: [
        {
          src: "img/3d/clerbar.mp4",
          caption: "CLEBART",
          text: "Première animation réalisée sur Blender. J'ai construit une scène nocturne à partir de quelques images utilisées comme éléments de décor et d'un travail d'éclairage pour installer une ambiance sombre, dans un coin de village. L'arrivée d'un personnage, le clebard, vient soudainement rompre cette atmosphère et créer un décalage."
        },
        {
          src: "img/3d/loubart.mp4",
          caption: "LOUBART",
          text: "Dans la continuité de CLEBART, cette animation joue sur le contraste entre un décor nocturne inquiétant et l'arrivée inattendue d'un personnage, Loubart. Je voulais retrouver cette ambiance sombre et mystérieuse, puis la désamorcer par l'apparition de cet élément décalé."
        },
        {
          src: "img/3d/surplace.mp4",
          caption: "SUR PLACE OU À EMPORTER",
          text: "Animation construite autour d'un contraste entre décor et personnage. J'ai imaginé un diner américain vide, froid et presque entièrement blanc, avant d'y introduire un iguane qui parle. Le décalage entre l'environnement et cette apparition constitue le point de départ de la scène.",
          vertical: true
        },
        {
          src: "img/3d/backroom.mp4",
          caption: "PERDU",
          text: "Inspirée des Backrooms, cette animation explore un environnement vide et dérangeant, dans lequel j'ai choisi d'introduire un T-Rex. Plutôt que d'en faire une menace, je voulais jouer sur le contraste entre l'imaginaire inquiétant des lieux et la présence presque anodine du dinosaure."
        },
        {
          src: "img/3d/chambre.mp4",
          caption: "DESERTEUR",
          text: "Avec cette animation, j'ai voulu aller au-delà de mes premières scènes en vue subjective en travaillant plusieurs angles de caméra. De petits soldats y préparent leur évasion, mais l'un d'eux finit par être considéré comme un déserteur. Le projet détourne l'imaginaire des jouets et des films comme Toy Story pour raconter une petite histoire à travers la mise en scène."
        },
        {
          src: "img/3d/finalmente.mp4",
          caption: "*",
          text: "Animation mettant en scène un personnage qui part faire ses courses dans un univers étrange et peu rassurant. Il traverse des lieux lugubres et une maison en désordre, sans jamais sembler acheter quoi que ce soit d'essentiel. Le contraste entre le calme apparent du personnage et l'atmosphère tendue des décors laisse volontairement une part d'incertitude sur ce qui se passe."
        },
        {
          src: "img/3d/bombe.mp4",
          caption: "BOMBE",
          text: "Clip 3D imaginé à partir du morceau « Bombe » de Yoa. J'avais envie de mettre cette musique en images en reprenant littéralement ses paroles. La mise en scène s'organise ainsi autour de la représentation d'un larguage de bombe."
        },
        {
          src: "img/3d/rue.mp4",
          caption: "UN PEU DE RETENUE",
          text: "Animation 3D inspirée du morceau « Un peu de retenue » de Théodort. Plutôt que d'illustrer directement les paroles, j'ai imaginé une ambiance nocturne et froide : une rue traversée en boucle par un chat, tandis que l'on entend des personnes rire derrière les fenêtres. Le contraste entre l'extérieur solitaire et la chaleur suggérée des intérieurs donne son atmosphère à la scène."
        },
        {
          src: "img/3d/cuir.mp4",
          caption: "どこか",
          text: "Animation d'exploration inspirée des Backrooms. La caméra avance dans des espaces vides, contrainte de suivre un chemin dont chaque angle pourrait dissimuler quelque chose. Pourtant, rien n'apparaît. Je voulais travailler sur cette peur de l'inconnu et sur l'absence de menace visible, en laissant le vide et l'anticipation créer l'inquiétude."
        },
        {
          src: "img/3d/foret.mp4",
          caption: "Dans les bois",
          text: "Exploration 3D d'une forêt lumineuse et mystique, pensée comme un lieu dans lequel on aurait envie de se promener. Le personnage y ramasse progressivement des objets, comme dans un jeu de survie ou un RPG. Mon objectif était de créer un environnement forestier crédible et accueillant, en travaillant l'atmosphère et l'envie d'explorer."
        },
        {
          src: "img/3d/electromenager.mp4",
          caption: "Se lever aux aurores",
          text: "À l'origine, je voulais recréer l'atmosphère d'un grand magasin de meubles vide, en m'inspirant de mon expérience de travail dans ce type de magasin. Le projet s'est finalement concentré sur une seule pièce dans laquelle un personnage se réveille. L'ambiance devient progressivement angoissante, sans explication claire, dans la continuité de l'univers étrange développé dans mon animation « * »."
        },
        {
          src: "img/3d/skelet.mp4",
          caption: "Un lancer vaut mieux que deux tu l'auras",
          text: "Courte animation 3D mettant en scène un squelette qui jongle avec une seule balle."
        },
        {
          src: "img/3d/spider.mp4",
          caption: "Spider-man in Japan",
          text: "À partir de mes propres vidéos tournées au caméscope au Japon, j'ai voulu imaginer que Spider-Man s'était invité dans mes images de voyage. Le projet était un défi technique autour de l'animation et de l'incrustation d'un personnage 3D dans des prises de vues réelles. Les résultats varient selon les plans, mais l'ensemble m'a permis d'expérimenter l'intégration d'un élément virtuel dans des images filmées."
        },
        {
          src: "img/3d/mouche.mp4",
          caption: "MOUCHE",
          text: "Animation suivant le périple nocturne d'une mouche dans une chambre."
        },
        {
          src: "img/3d/yellow.mp4",
          caption: "RYDEEN",
          text: "Promenade nocturne accompagné de Rydeen par Yellow Magic Orchestra."
        },
        {
          src: "img/3d/peppermint.mp4",
          caption: "風はペパーミント",
          text: "Le soleil se lève et illumine la scène, accompagné par Peppermint Blue de Eiichi Oht"
        }
      ]
    },
    {
      title: "Illustrations",
      jp: "イラストレーション",
      desc: "Huile, aquarelle et illustrations",
      images: [
         {
          src: "img/avatar.png",
          caption: "I See You, Son",
          text: "Illustration digitale à partir d'une scène du film Avatar 3 : De feu et de cendre"
        },
        {
          src: "img/darthvader.png",
          caption: "Anakin",
          text: "Illustration digitale à partir d'une scène de la série Star Wars : Obi-Wan"
        },
        {
          src: "img/aquarelles/1.png",
          caption: "Aquarelles Normandes",
          text: "Série d'aquarelles réalisées à partir de lieux visités en Normandie. Ces peintures sont une manière de conserver une trace de ces endroits et d'en retranscrire les paysages à travers la couleur et l'aquarelle."
        },
        {
          src: "img/aquarelles/video.mp4",
          caption: "Exposition",
          text: "Exposition personnelle d'un mois consacrée à mes aquarelles, présentées en grand format A3 à l'espace La Passerelle de Theix-Noyalo, en juin 2024. Ce projet m'a permis de présenter mon travail pictural dans un espace d'exposition.",
          vertical: true
        },
        {
          src: "img/aquarelles/huile.png",
          caption: "Huile sur toile",
          text: "Peinture à l'huile représentant un paysage. Il s'agit de ma première expérimentation avec cette technique, une occasion de découvrir les possibilités de la peinture à l'huile et son approche différente de la couleur et de la matière."
        }
      ]
    },
    {
      title: "Pochette musicale",
      navLabel: "Pochette musicale",
      jp: "カバーアート",
      desc: "Illustration digitale, 3D, photographie",
      images: [
        {
          src: "img/mechanoid.png",
          caption: "mechanoid",
          text: "Cover d'une musique du compositeur Papri-K. Illustration digitale réalisée à partir des envies de l'artiste."
        },
        {
          src: "img/ctrl.png",
          caption: "CTRL",
          text: "Cover d'une musique du compositeur Papri-K. Scène 3D rendue comme une illustration, réalisée à partir des envies de l'artiste."
        },
        {
          src: "img/cheriestop.png",
          caption: "Chérie Stop !",
          text: "Cover de la musique « Chérie Stop ! » de Nathana. Photographie avec un effet spécial pratique réalisé sur le t-shirt."
        }
      ]
    },
    { title: "Mots fléchés", jp: "クロスワード", mots: true }
  ];

  // Tag en japonais sur chaque slide : le titre de la catégorie
  document.querySelectorAll('.splide__slide').forEach((sl, i) => {
    sl.dataset.idx = (SLIDE_DATA[i] && SLIDE_DATA[i].jp) || String(i + 1);
  });

  function getMedias(item) {
    if (Array.isArray(item.medias) && item.medias.length) return item.medias;
    return Array(Math.max(1, PROJECT_PLACEHOLDER_COUNT)).fill(item.src);
  }

  // =====================
  // PRECHARGEMENT DES MEDIAS (pendant l'intro)
  // Sur mobile/tactile, on ne précharge que les images (économie de data).
  // =====================
  function preloadAllMedia(dataList, onDone) {
    const set = new Set();
    dataList.forEach(slide => {
      if (!slide.images) return;
      slide.images.forEach(img => {
        set.add(img.src);
        (img.medias || []).forEach(m => set.add(m));
      });
    });
    let srcs = Array.from(set);
    if (isTouch) srcs = srcs.filter(s => !isVideoSrc(s));

    let remaining = srcs.length;
    if (remaining === 0) { onDone(); return; }

    function itemDone() {
      remaining--;
      if (remaining <= 0) onDone();
    }

    srcs.forEach(src => {
      if (isVideoSrc(src)) {
        const v = document.createElement('video');
        v.preload = 'metadata';   // seulement les métadonnées : pas de téléchargement de toutes les vidéos
        v.muted = true;
        v.src = src;
        v.addEventListener('loadedmetadata', itemDone, { once: true });
        v.addEventListener('error', itemDone, { once: true });
        v.load();
      } else {
        const i = new Image();
        i.onload  = itemDone;
        i.onerror = itemDone;
        i.src = src;
      }
    });
  }

  // Pendant que le visiteur tape son prénom, on "chauffe" les vidéos en arrière-plan, quelques-unes à la fois :
  // le début de chaque vidéo est déjà en cache quand on ouvre un projet, sans surcharger l'intro.
  function warmVideosInBackground() {
    const nc = navigator.connection;
    if (liteMode || isTouch || (nc && nc.saveData)) return;
    const srcs = [];
    SLIDE_DATA.forEach(sl => (sl.images || []).forEach(img => {
      [img.src].concat(img.medias || []).forEach(m => { if (isVideoSrc(m) && srcs.indexOf(m) === -1) srcs.push(m); });
    }));
    let i = 0, active = 0;
    function next() {
      while (active < WARM_CONCURRENCY && i < srcs.length) {
        const v = document.createElement('video');
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          v.removeAttribute('src'); v.load();   // on libère la mémoire ; le début reste dans le cache du navigateur
          active--; next();
        };
        const timer = setTimeout(finish, 10000);
        active++;
        v.preload = 'auto';
        v.muted = true;
        v.src = srcs[i++];
        v.addEventListener('canplaythrough', finish, { once: true });
        v.addEventListener('error', finish, { once: true });
        v.load();
      }
    }
    next();
  }

  const MIN_INTRO_TIME = 4700;   // 1 s d'attente + 3 s d'apparition + 0,7 s à 100 %   // le logo a le temps d'apparaître lentement
  const MAX_INTRO_TIME = isTouch ? 9000 : 11000;

  const introStart = Date.now();
  let introEnded = false;

  function endIntro() {
    if (introEnded) return;
    introEnded = true;
    intro.classList.add('intro-out');
    setTimeout(() => { intro.remove(); showNameGate(); warmVideosInBackground(); }, 2000);   // fondu de sortie de 2 s
  }

  const maxTimer = setTimeout(endIntro, MIN_INTRO_TIME);   // durée fixe : le chargement des médias continue derrière

  if (!liteMode) preloadAllMedia(SLIDE_DATA, () => {
    const elapsed = Date.now() - introStart;
    const wait = Math.max(0, MIN_INTRO_TIME - elapsed);
    setTimeout(() => { clearTimeout(maxTimer); endIntro(); }, wait);
  });

  // mode optimisé au chargement : pas d'intro ni de question, on affiche directement le site
  if (liteMode) {
    clearTimeout(maxTimer);
    introEnded = true;
    intro.remove();
    gateOpen = false;
    visitorName = '';
    updatePseudo();
    revealSite();
  }

  // =====================
  // QUESTION : COMMENT VOUS APPELEZ-VOUS ?
  // =====================
  function updatePseudo() { pseudoEl.textContent = visitorName || t('visitor'); fitNav(); }   // un prénom long réduit la place de la barre

  function revealSite() {
    [splideElIntro, topbarIntro, bgBar, tickerEl, targetsEl].forEach(el => {
      if (!el) return;
      el.style.transition = 'opacity 0.8s ease';
      el.style.opacity = '1';
      el.style.pointerEvents = '';
    });
  }

  function showNameGate() {
    const gate = document.createElement('div');
    gate.id = 'name-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-labelledby', 'gate-label');
    gate.innerHTML =
      '<form id="gate-form" autocomplete="off">' +
        '<label id="gate-label" for="gate-input"></label>' +
        '<input id="gate-input" type="text" maxlength="24" autocomplete="given-name">' +
        '<div class="gate-actions">' +
          '<button type="submit" class="nav-btn"></button>' +
          '<button type="button" id="gate-skip" class="nav-btn nav-btn--ghost"></button>' +
        '</div>' +
        '<div class="gate-lang" role="group"></div>' +
      '</form>';
    document.body.appendChild(gate);

    const input = gate.querySelector('#gate-input');
    const gateLang = gate.querySelector('.gate-lang');
    LANGS.forEach(function(l) {            // on peut choisir la langue dès la question du prénom
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'nav-btn nav-btn--ghost gate-lang-btn'; b.dataset.lang = l[0]; b.textContent = l[1];
      b.addEventListener('click', function() { setLang(l[0]); });
      gateLang.appendChild(b);
    });
    gateRender = function() {
      gate.querySelector('#gate-label').textContent = t('gateLabel');
      input.placeholder = t('gatePlaceholder');
      gate.querySelector('button[type="submit"]').textContent = t('gateEnter');
      gate.querySelector('#gate-skip').textContent = t('gateSkip');
      gateLang.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false'));
    };
    gateRender();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      gate.classList.add('in');
      input.focus({ preventScroll: true });
    }));

    function finish(name) {
      visitorName = (name || '').trim();
      updatePseudo();
      gateRender = null;
      gate.classList.remove('in');
      gate.classList.add('out');
      gateOpen = false;
      revealSite();
      setTimeout(() => gate.remove(), 900);
    }

    gate.querySelector('#gate-form').addEventListener('submit', function(e) {
      e.preventDefault();
      finish(input.value);
    });
    gate.querySelector('#gate-skip').addEventListener('click', function() { finish(''); });
  }

  // =====================
  // STATE
  // =====================
  let overlayOpen     = false;
  let projectOpen     = false;
  let currentSlideIdx = 0;
  let gridFocusIdx    = 0;
  let currentData     = null;

  syncIconVideos();

  const overlay        = document.getElementById("overlay");
  const overlayContent = document.getElementById("overlay-content");
  const overlayHint    = document.getElementById("overlay-hint");
  const splideEl       = document.querySelector(".splide");

  const getCols = () => {
    const g = document.getElementById('og-grid');
    if (g) { const n = getComputedStyle(g).gridTemplateColumns.split(' ').length; if (n > 0) return n; }
    return window.matchMedia('(max-width: 768px)').matches ? 2 : 3;
  };

  // =====================
  // FLOTTEMENT DES SLIDES (desktop)
  // Mouvement lent et très léger en continu ; plus ample et légèrement
  // attiré quand la souris est proche (sans jamais la suivre).
  // Utilise la propriété CSS "translate", indépendante du "transform" de Splide.
  // =====================
  if (!lite) {
    const slideEls = Array.from(document.querySelectorAll('.splide__slide'));
    const rnd = (min, max) => min + Math.random() * (max - min);
    const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const clamp  = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    // Un "corps" par slide : position (décalage), vitesse, destination aléatoire.
    const bodies = slideEls.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, gx: 0, gy: 0, next: 0, init: false, ang: Math.random() * 6.28, angV: (Math.random() - 0.5) * 0.05 }));
    // Répartition : l'écran est découpé en cases (grille) et chaque slide reçoit une case au hasard.
    // Elle y reste, sauf quand la souris ou un choc la déplace ; un rappel doux la ramène ensuite.
    const COLS_F = Math.min(4, slideEls.length);
    const ROWS_F = Math.ceil(slideEls.length / COLS_F);
    const order  = slideEls.map((_, i) => i).sort(() => Math.random() - 0.5);
    const cellOf = [], rowCount = [];
    order.forEach((si, k) => {
      const c = k % COLS_F, rr = Math.floor(k / COLS_F);
      cellOf[si] = { c: c, r: rr };
      rowCount[rr] = (rowCount[rr] || 0) + 1;
    });
    const rowShift = rowCount.map(n => (COLS_F - n) / 2);   // dernière rangée centrée
    let liteCleared = false;
    let mouseX = -9999, mouseY = -9999;   // position brute
    let smX = -9999, smY = -9999;         // position lissée (évite les à-coups)
    let lastT = 0;
    let narrowReset = false;
    const trackEl = document.querySelector('.splide__track');
    const mvS = { x: 0, y: 0 };                      // vitesse lissée de la souris (px par image)
    let prevSmX = -9999, prevSmY = -9999;

    window.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; }, { passive: true });
    document.addEventListener('mouseleave', () => { mouseX = -9999; mouseY = -9999; });

    function floatLoop(t) {
      requestAnimationFrame(floatLoop);
      if (liteMode) {                       // mode optimisé : aucune animation, les slides redeviennent une simple grille
        if (!liteCleared) {
          slideEls.forEach(el => { el.style.translate = ''; el.classList.remove('off'); });
          bodies.forEach(bd => { bd.init = false; });
          liteCleared = true;
        }
        lastT = t; return;
      }
      liteCleared = false;
      if (overlayOpen || projectOpen) { lastT = t; return; }
      const kk = animK();   // la barre de vitesse règle la dérive spontanée ; la souris et les chocs restent en temps réel
      const dt = Math.min(3, Math.min(50, t - (lastT || t)) / 16.667);
      lastT = t;

      const vw = window.innerWidth, vh = window.innerHeight;
      if (vw <= 768) { // mise en page mobile : pas de flottement
        if (!narrowReset) { slideEls.forEach(el => { el.style.translate = ''; el.classList.remove('off'); }); narrowReset = true; }
        return;
      }
      narrowReset = false;

      // lissage de la souris
      if (mouseX < -9000) { smX = mouseX; smY = mouseY; }
      else if (smX < -9000) { smX = mouseX; smY = mouseY; }
      else { smX += (mouseX - smX) * 0.45; smY += (mouseY - smY) * 0.45; }

      // rafale : l'effet est fort quand la souris bouge, nul quand elle est immobile
      // vitesse de la souris : c'est elle qui "remue l'eau"
      if (smX > -9000 && prevSmX > -9000) {
        mvS.x += ((smX - prevSmX) - mvS.x) * 0.25;
        mvS.y += ((smY - prevSmY) - mvS.y) * 0.25;
      } else { mvS.x *= 0.8; mvS.y *= 0.8; }
      const ms = Math.hypot(mvS.x, mvS.y);
      prevSmX = smX; prevSmY = smY;

      // 1) lecture de toutes les positions (une seule passe, pas de va-et-vient lecture/écriture)
      const rects = slideEls.map(el => el.getBoundingClientRect());
      // pour les collisions, la "case" de la slide active inclut son titre collé dessous
      const hit = rects.map((r, i) => {
        let bottom = r.bottom;
        if (btnStart.parentElement === slideEls[i]) bottom = Math.max(bottom, btnStart.getBoundingClientRect().bottom);
        return { left: r.left, right: r.right, top: r.top, bottom: bottom,
                 width: r.width, height: bottom - r.top };
      });

      const areaL = 16, areaT = 96, areaW = vw - 32, areaH = vh - 96 - 70;
      const cw = areaW / COLS_F, ch = areaH / ROWS_F;

      bodies.forEach(b => { b.x0 = b.x; b.y0 = b.y; });

      // 2) forces + déplacement
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i], r = rects[i];
        // zone explorable = tout l'écran (sous la barre du haut, au-dessus du bas de page)
        const homeL = r.left - b.x, homeT = r.top - b.y;
        b.minX = 16 - homeL;
        b.maxX = Math.max(b.minX, vw - 16 - (homeL + r.width));
        b.minY = 96 - homeT;
        b.maxY = Math.max(b.minY, vh - 70 - (homeT + r.height));

        // sa case : une zone d'une grille répartie sur tout l'écran
        const cell  = cellOf[i];
        const ccx   = areaL + (cell.c + rowShift[cell.r] + 0.5) * cw;
        const ccy   = areaT + (cell.r + 0.5) * ch;
        const cxOff = ccx - (homeL + r.width / 2);     // décalage qui amène la slide au centre de sa case
        const cyOff = ccy - (homeT + r.height / 2);

        // apparition : dans sa case, avec un petit décalage au hasard
        if (!b.init) {
          b.init = true;
          b.x = clamp(cxOff + rnd(-0.25, 0.25) * cw, b.minX, b.maxX);
          b.y = clamp(cyOff + rnd(-0.25, 0.25) * ch, b.minY, b.maxY);
          b.vx = rnd(-FLOAT_SPEED_X, FLOAT_SPEED_X);
          b.vy = rnd(-FLOAT_SPEED_Y, FLOAT_SPEED_Y);
        }

        // destination : un point au hasard dans sa case (elle explore peu)
        if (t >= b.next) {
          b.gx = clamp(cxOff + rnd(-FLOAT_CELL_ROAM / 2, FLOAT_CELL_ROAM / 2) * cw, b.minX, b.maxX);
          b.gy = clamp(cyOff + rnd(-FLOAT_CELL_ROAM / 2, FLOAT_CELL_ROAM / 2) * ch, b.minY, b.maxY);
          b.next = t + rnd(FLOAT_GOAL_MIN, FLOAT_GOAL_MAX);
        }

        b.visible = true;

        // vitesse souhaitée : vers la destination, en douceur
        const dvx = clamp((b.gx - b.x) * 0.01,  -FLOAT_SPEED_X * kk, FLOAT_SPEED_X * kk);
        const dvy = clamp((b.gy - b.y) * 0.01,  -FLOAT_SPEED_Y * kk, FLOAT_SPEED_Y * kk);

        // courant créé par la souris : nul sous le curseur (pas de saccade) et au loin, maximal entre les deux
        const rx = (r.left + r.width / 2) - smX, ry = (r.top + r.height / 2) - smY;
        const d  = Math.hypot(rx, ry) || 1;
        const fl = smooth(1 - d / FLOAT_MOUSE_RANGE) * smooth(d / 70);
        const wx = fl * (FLOAT_WATER_DRAG * mvS.x + FLOAT_WATER_PUSH * (rx / d) * ms);
        const wy = fl * (FLOAT_WATER_DRAG * mvS.y + FLOAT_WATER_PUSH * (ry / d) * ms);

        // rappel doux vers sa case si elle en sort trop : les slides restent bien réparties
        const ex = b.x - cxOff, ey = b.y - cyOff, hx = cw * 0.6, hy = ch * 0.6;
        const homeAx = Math.abs(ex) > hx ? -Math.sign(ex) * (Math.abs(ex) - hx) * FLOAT_HOME_PULL - b.vx * FLOAT_HOME_DAMP : 0;
        const homeAy = Math.abs(ey) > hy ? -Math.sign(ey) * (Math.abs(ey) - hy) * FLOAT_HOME_PULL - b.vy * FLOAT_HOME_DAMP : 0;

        b.vx += ((dvx - b.vx) * FLOAT_DAMP + wx + homeAx) * dt;
        b.vy += ((dvy - b.vy) * FLOAT_DAMP + wy + homeAy) * dt;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > FLOAT_MAXV) { b.vx *= FLOAT_MAXV / spd; b.vy *= FLOAT_MAXV / spd; }
        b.x  += b.vx * dt;
        b.y  += b.vy * dt;
      }

      // 3) les slides ne se superposent JAMAIS : plusieurs passes, séparation complète,
      //    puis choc élastique (échange d'élan) comme en apesanteur
      const R = i => {
        const h = hit[i], bd = bodies[i], dx = bd.x - bd.x0, dy = bd.y - bd.y0;
        return { l: h.left + dx, r: h.right + dx, t: h.top + dy, b: h.bottom + dy };
      };
      const shift = (bd, axisX, d) => {
        if (axisX) { const nx = clamp(bd.x + d, bd.minX, bd.maxX); const dd = nx - bd.x; bd.x = nx; return dd; }
        const ny = clamp(bd.y + d, bd.minY, bd.maxY); const dd = ny - bd.y; bd.y = ny; return dd;
      };
      for (let pass = 0; pass < 6; pass++) {
        let any = false;
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = R(i), c = R(j);
            const ox = Math.min(a.r, c.r) - Math.max(a.l, c.l) + FLOAT_SPACE;
            const oy = Math.min(a.b, c.b) - Math.max(a.t, c.t) + FLOAT_SPACE;
            if (ox <= 0 || oy <= 0) continue;
            any = true;
            const A = bodies[i], B = bodies[j];
            const axisX = ox < oy;
            const over  = (axisX ? ox : oy) + 0.5;
            const cA = axisX ? (a.l + a.r) / 2 : (a.t + a.b) / 2;
            const cB = axisX ? (c.l + c.r) / 2 : (c.t + c.b) / 2;
            const n  = cB >= cA ? 1 : -1;                    // sens de A vers B

            // séparation complète ; si un bord de l'écran bloque l'une, l'autre prend le reste
            const dA = shift(A, axisX, -n * over / 2);
            const dB = shift(B, axisX,  n * over / 2);
            const left = over - n * (dB - dA);
            if (left > 0.01) {
              if (Math.abs(dA) < over / 2 - 0.01)      shift(B, axisX,  n * left);
              else if (Math.abs(dB) < over / 2 - 0.01) shift(A, axisX, -n * left);
            }

            // choc élastique entre deux masses égales
            let va = axisX ? A.vx : A.vy, vb = axisX ? B.vx : B.vy;
            if ((va - vb) * n > 0) {
              const e  = FLOAT_BOUNCE;
              const na = ((1 - e) * va + (1 + e) * vb) / 2;
              const nb = ((1 + e) * va + (1 - e) * vb) / 2;
              va = na; vb = nb;
            }
            const sep = (vb - va) * n;
            if (sep < FLOAT_BUMP) { const d2 = (FLOAT_BUMP - sep) / 2; va -= n * d2; vb += n * d2; }
            if (axisX) { A.vx = va; B.vx = vb; } else { A.vy = va; B.vy = vb; }
          }
        }
        if (!any) break;
      }

      // 4) écriture : rebond doux sur les bords de la zone explorable
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (b.x < b.minX) { b.x = b.minX; b.vx =  Math.abs(b.vx) * 0.85; }
        if (b.x > b.maxX) { b.x = b.maxX; b.vx = -Math.abs(b.vx) * 0.85; }
        if (b.y < b.minY) { b.y = b.minY; b.vy =  Math.abs(b.vy) * 0.85; }
        if (b.y > b.maxY) { b.y = b.maxY; b.vy = -Math.abs(b.vy) * 0.85; }
        slideEls[i].style.translate = b.x.toFixed(2) + 'px ' + b.y.toFixed(2) + 'px';
        slideEls[i].classList.toggle('off', !b.visible);
      }
    }
    requestAnimationFrame(floatLoop);
  }

  // =====================
  // HOVER SLIDES → sélection (desktop)
  // =====================
  let hoverTimeout = null;

  if (!isTouch) {
    document.querySelector('.splide__list').addEventListener('mouseover', function(e) {
      if (overlayOpen || gateOpen || liteMode) return;
      const slide = e.target.closest('.splide__slide');
      if (!slide) return;
      const slides = Array.from(document.querySelectorAll('.splide__slide'));
      const idx = slides.indexOf(slide);
      if (idx === -1 || idx === currentSlideIdx) return;
      clearTimeout(hoverTimeout);
      hoverTimeout = setTimeout(() => { splide.go(idx); }, 25);
    });
  }

  // =====================
  // CELLULES DE LA GRILLE
  // =====================
  function attachCellHover(cell) {
    if (!isTouch) {
      cell.addEventListener('mouseenter', function() {
        const idx = parseInt(cell.dataset.index);
        if (isNaN(idx)) return;
        gridFocusIdx = idx;
        updateFocusClass();
      });
    }
    cell.addEventListener('focus', function() {
      const idx = parseInt(cell.dataset.index);
      if (isNaN(idx)) return;
      gridFocusIdx = idx;
      updateFocusClass();
    });
  }

  function cellHTML(img) {
    const label = '<div class="og-cell-label"' + la(LI(img).caption) + '>' + esc(LI(img).caption) + '</div><div class="og-cell-dim"></div>';
    if (isVideoSrc(img.src)) {
      if (lightMedia()) return '<div class="og-img og-img--placeholder" aria-hidden="true">▶</div>' + label;   // connexion lente : aucune vidéo téléchargée
      return '<video src="' + esc(img.src) + '" class="og-img" loop muted playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video>' + label;
    }
    // image décorative ici : la cellule est un bouton dont le nom est la légende (RGAA 1.2)
    return '<img src="' + esc(img.src) + '" alt="" class="og-img" loading="lazy" decoding="async" />' + label;
  }

  // =====================
  // BUILD PROFILE
  // =====================
  function buildProfile() {
    const data = L(SLIDE_DATA[0]);
    currentData = null;

    const paragraphs = data.text
      .split('\n\n')
      .filter(p => p.trim())
      .map(p => `<p class="og-profile-p">${esc(p.trim())}</p>`)
      .join('');

    overlayContent.innerHTML = `
      <h2 class="og-header" id="og-title" tabindex="-1"><span class="br br-l" aria-hidden="true"></span>${esc(data.title)}<span class="br br-r" aria-hidden="true"></span></h2>
      <div class="og-profile">
        <div class="og-profile-text">
          ${paragraphs}
          <div class="og-skills">
            <span class="og-profile-contact-label">${t('skillsTitle')}</span>
            <p class="og-skills-row"><span class="og-skills-level">${t('skillsRegular')}</span><span>Suite Adobe, Blender, Construct</span></p>
            <p class="og-skills-row"><span class="og-skills-level">${t('skillsBasics')}</span><span>Unity</span></p>
          </div>
          <div class="og-profile-contact">
            <span class="og-profile-contact-label">${t('contactLabel')}</span>
          </div>
          <form id="og-contact-form" class="og-contact-form" aria-describedby="cf-note">
            <p id="cf-note" class="og-form-note">${t('formNote')}</p>
            <label class="og-label" for="cf-email">${t('formEmail')}</label>
            <input id="cf-email" type="email" name="email" autocomplete="email" placeholder="${t('formEmail')}" required aria-required="true">
            <label class="og-label" for="cf-subject">${t('formSubject')}</label>
            <input id="cf-subject" type="text" name="subject" autocomplete="off" placeholder="${t('formSubject')}" required aria-required="true">
            <label class="og-label" for="cf-message">${t('formMessage')}</label>
            <textarea id="cf-message" name="message" rows="4" placeholder="${t('formMessage')}" required aria-required="true"></textarea>
            <button type="submit">${t('formSend')}</button>
            <p class="og-contact-status" role="status" aria-live="polite"></p>
          </form>
          <div class="og-profile-contact">
            <a href="mailto:contact.tmdesignstudio@gmail.com">contact.tmdesignstudio@gmail.com</a>
            <a href="https://fr.linkedin.com/in/mathieu-tafat-031518261" target="_blank" rel="noopener">LinkedIn<span class="sr-only"> ${t('newWindow')}</span></a>
          </div>
        </div>
      </div>
    `;

    window.Mots.secret(overlayContent.querySelector('.og-skills'));
    const form   = document.getElementById('og-contact-form');
    const status = form.querySelector('.og-contact-status');

    form.addEventListener('submit', async function(e) {
      e.preventDefault();
      status.textContent = t('formSending');
      status.className = 'og-contact-status';

      try {
        const res = await fetch('https://formspree.io/f/mvkolzod', {
          method: 'POST',
          headers: { 'Accept': 'application/json' },
          body: new FormData(form)
        });

        if (res.ok) {
          status.textContent = t('formOk');
          status.classList.add('og-contact-status--ok');
          form.reset();
        } else {
          status.textContent = t('formErr');
          status.classList.add('og-contact-status--err');
        }
      } catch (err) {
        status.textContent = t('formErr');
        status.classList.add('og-contact-status--err');
      }
    });
  }

  // =====================
  // MASONRY
  // =====================
  function layoutMasonryCell(cell) {
    const grid = document.getElementById('og-grid');
    if (!grid) return;
    const media = cell.querySelector('video, img');
    let ratio;
    if (!media) {
      if (!cell.querySelector('.og-img--placeholder')) return;
      ratio = 0.75;
    } else if (media.tagName === 'VIDEO') {
      if (!media.videoWidth || !media.videoHeight) return;
      ratio = media.videoHeight / media.videoWidth;
    } else {
      if (!media.naturalWidth || !media.naturalHeight) return;
      ratio = media.naturalHeight / media.naturalWidth;
    }
    ratio = Math.min(ratio, GRID_MAX_RATIO);   // les formats verticaux ne prennent plus toute la hauteur

    const cellWidth = cell.offsetWidth;   // largeur réelle, sans les effets 3D
    const targetHeight = cellWidth * ratio;

    const styles   = window.getComputedStyle(grid);
    const rowHeight = parseFloat(styles.getPropertyValue('grid-auto-rows'));
    const rowGap    = parseFloat(styles.getPropertyValue('gap')) || 0;

    const rowSpan = Math.ceil((targetHeight + rowGap) / (rowHeight + rowGap));
    cell.style.gridRowEnd = 'span ' + rowSpan;
  }

  function layoutMasonry() {
    const grid = document.getElementById('og-grid');
    if (!grid) return;
    grid.querySelectorAll('.og-cell').forEach(layoutMasonryCell);
  }

  // =====================
  // BUILD GRID (générique : une catégorie ou "Travaux")
  // =====================
  function buildGrid(data) {
    if (data.mots) {
      currentData = null;
      overlayContent.innerHTML = '<h2 class="og-header" id="og-title" tabindex="-1">Mots fléchés</h2>';
      window.Mots.build(overlayContent);
      return;
    }
    currentData  = data;
    gridFocusIdx = 0;

    let html = `<h2 class="og-header" id="og-title" tabindex="-1"><span class="br br-l" aria-hidden="true"></span>${esc(L(data).title)}<span class="br br-r" aria-hidden="true"></span></h2>`;
    if (L(data).desc) html += `<div class="og-desc">${esc(L(data).desc)}</div>`;
    html += `<div class="og-grid" id="og-grid">`;
    data.images.forEach((img, i) => {
      html += `<div class="og-cell" data-index="${i}" role="button" tabindex="0" aria-label="${esc(t('open', { c: LI(img).caption }))}">${cellHTML(img)}</div>`;
    });
    html += `</div>`;
    overlayContent.innerHTML = html;

    updateFocusClass();

    overlayContent.querySelectorAll('.og-cell').forEach(cell => {
      attachCellHover(cell);

      const media = cell.querySelector('video, img');
      if (!media) { layoutMasonryCell(cell); return; }
      if (media.tagName === 'VIDEO') {
        watchVideo(media);
        if (media.readyState >= 1) layoutMasonryCell(cell);
        else media.addEventListener('loadedmetadata', () => layoutMasonryCell(cell));
      } else {
        if (media.complete) layoutMasonryCell(cell);
        else media.addEventListener('load', () => layoutMasonryCell(cell));
      }
    });

    // Un clic ouvre directement le projet en grand
    document.getElementById('og-grid').addEventListener('click', function(e) {
      const cell = e.target.closest('.og-cell');
      if (!cell) return;
      const idx = parseInt(cell.dataset.index);
      if (isNaN(idx)) return;
      gridFocusIdx = idx;
      updateFocusClass();
      openProject(currentData.images[idx]);
    });
  }

  function updateFocusClass() {
    const cells = overlayContent.querySelectorAll('.og-cell');
    cells.forEach((cell, i) => {
      cell.classList.toggle('og-cell--focused', i === gridFocusIdx);
    });
  }

  function focusCell(idx) {
    const cells = overlayContent.querySelectorAll('.og-cell');
    if (idx < 0 || idx >= cells.length) return;
    gridFocusIdx = idx;
    updateFocusClass();
    cells[idx].scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  // =====================
  // PROJET EN GRAND (carrousel : médias puis slide de texte)
  // =====================
  const project = document.createElement('div');
  project.id = 'project';
  project.setAttribute('role', 'dialog');
  project.setAttribute('aria-modal', 'true');
  project.setAttribute('aria-label', 'Projet');
  project.innerHTML =
    '<div id="project-title"></div>' +
    '<button type="button" id="project-close" aria-label="Fermer le projet">X</button>' +
    '<div id="project-track"></div>' +
    '<button type="button" id="project-prev" class="pj-arrow" aria-label="Précédent">&#8249;</button>' +
    '<button type="button" id="project-next" class="pj-arrow" aria-label="Suivant">&#8250;</button>' +
    '<div id="project-dots"></div>';
  document.body.appendChild(project);

  const pjTrack = project.querySelector('#project-track');
  const pjTitle = project.querySelector('#project-title');
  const pjDots  = project.querySelector('#project-dots');
  const pjPrev  = project.querySelector('#project-prev');
  const pjNext  = project.querySelector('#project-next');
  let pjIndex = 0, pjTotal = 0, pjRaf = 0;

  function setPjIndex(i) {
    pjIndex = i;
    pjDots.querySelectorAll('.pj-dot').forEach((d, k) => {
      if (k === i) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
    });
    pjPrev.disabled = i <= 0;
    pjNext.disabled = i >= pjTotal - 1;
  }

  function pjGo(i) {
    i = Math.max(0, Math.min(pjTotal - 1, i));
    pjTrack.scrollTo({ left: i * pjTrack.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  pjTrack.addEventListener('scroll', function() {
    if (pjRaf) return;
    pjRaf = requestAnimationFrame(() => {
      pjRaf = 0;
      const i = Math.round(pjTrack.scrollLeft / (pjTrack.clientWidth || 1));
      if (i !== pjIndex) setPjIndex(i);
    });
  }, { passive: true });

  pjPrev.addEventListener('click', () => pjGo(pjIndex - 1));
  pjNext.addEventListener('click', () => pjGo(pjIndex + 1));
  project.querySelector('#project-close').addEventListener('click', closeProject);

  function openProject(item) {
    if (!item) return;
    const view = LI(item);
    const medias = getMedias(item);
    pjTotal = medias.length + 1; // + slide de texte
    pjTrack.innerHTML = '';

    medias.forEach((src, i) => {
      const slide = document.createElement('div');
      slide.className = 'pj-slide';
      slide.setAttribute('aria-label', t('mediaOf', { i: i + 1, n: pjTotal }));
      if (isVideoSrc(src)) {
        slide.innerHTML = '<video class="pj-media" src="' + esc(src) + '" controls loop muted playsinline preload="' + (lightMedia() ? 'none' : 'metadata') + '" aria-label="' + esc(view.caption) + '"' + la(view.caption) + '></video>';
        watchVideo(slide.firstChild);
      } else {
        slide.innerHTML = '<img class="pj-media" src="' + esc(src) + '" alt="' + esc(view.caption) + '">';
      }
      pjTrack.appendChild(slide);
    });

    const textSlide = document.createElement('div');
    textSlide.className = 'pj-slide';
    textSlide.setAttribute('aria-label', t('textOf', { i: pjTotal, n: pjTotal }));
    textSlide.innerHTML =
      '<div class="pj-text">' +
        (item.category ? '<p class="pj-text-cat">' + esc(LCat(item.category)) + '</p>' : '') +
        '<h2 class="pj-text-caption"' + la(view.caption) + '>' + esc(view.caption) + '</h2>' +
        (view.text ? '<p class="pj-text-body">' + esc(view.text) + '</p>' : '') +
      '</div>';
    pjTrack.appendChild(textSlide);

    pjDots.innerHTML = '';
    for (let i = 0; i < pjTotal; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pj-dot';
      b.setAttribute('aria-label', t('gotoPage', { i: i + 1 }));
      b.addEventListener('click', () => pjGo(i));
      pjDots.appendChild(b);
    }

    pjTitle.textContent = view.caption;
    const pl = langOf(view.caption);
    if (pl && pl !== lang) pjTitle.setAttribute('lang', pl); else pjTitle.removeAttribute('lang');
    projectOpener = document.activeElement;
    overlay.inert = true; overlayHint.inert = true;
    projectOpen = true;
    project.style.display = 'block';
    pjTrack.scrollLeft = 0;
    setPjIndex(0);
    requestAnimationFrame(() => project.classList.add('show'));
    project.querySelector('#project-close').focus({ preventScroll: true });
  }

  function closeProject() {
    if (!projectOpen) return;
    projectOpen = false;
    overlay.inert = false; overlayHint.inert = false;
    if (projectOpener && projectOpener.isConnected) { projectOpener.focus({ preventScroll: true }); }
    projectOpener = null;
    project.classList.remove('show');
    setTimeout(() => {
      if (projectOpen) return;
      project.style.display = 'none';
      pjTrack.innerHTML = ''; // coupe aussi les vidéos et leur son
    }, 300);
  }

  // =====================
  // OVERLAY : ouvrir / fermer
  // =====================
  // ---- accessibilité des fenêtres : focus, arrière-plan inerte, titre de la page (RGAA 7.x, 8.x, 12.x)
  let overlayOpener = null, projectOpener = null;
  const BG_IDS = ['lite-banner', 'topbar', 'main', 'site-footer', 'ticker', 'bgbar', 'targets', 'skip-link'];
  function setBgInert(on) { BG_IDS.forEach(id => { const e = document.getElementById(id); if (e) e.inert = on; }); }
  function focusOverlayTitle() {
    const h = overlayContent.querySelector('.og-header');
    if (h) h.focus({ preventScroll: true });
    const name = h ? h.textContent.replace(/[「」]/g, '').trim() : '';
    document.title = name ? name + ' — Mathieu Tafat' : t('siteTitle');
  }

  function showOverlay(build) {
    if (!overlayOpen) overlayOpener = document.activeElement;
    overlayOpen = true;
    overlay.style.display = "block";
    splideEl.classList.add("hidden");
    splideVideos.forEach(v => v.pause());
    build();
    if (liteMode) {   // version accessible : on peut revenir à la version complète sans fermer la fenêtre à la main
      const back = document.createElement('div');
      back.className = 'og-lite-back';
      back.innerHTML = '<button type="button" class="nav-btn"></button>';
      back.firstChild.textContent = t('liteOff');
      back.firstChild.addEventListener('click', function() { closeOverlayFn(); setLiteMode(false, true); });
      overlayContent.appendChild(back);
    }
    setBgInert(true);
    setTimeout(() => {
      overlay.classList.add("show");
      overlayHint.classList.add("show");
      focusOverlayTitle();
    }, 10);
  }

  function openOverlay(slideIdx) {
    const d = SLIDE_DATA[slideIdx];
    if (!d) return;
    if (d.profile) showOverlay(buildProfile);
    else           showOverlay(() => buildGrid(d));
  }

  function openProfile() { showOverlay(buildProfile); }

  // Grille de tous les travaux, toutes catégories, dans un ordre aléatoire
  function openWorks() {
    const all = [];
    SLIDE_DATA.forEach(slide => {
      if (!slide.images) return;
      slide.images.forEach(img => all.push(Object.assign({}, img, { category: slide.title })));
    });
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    showOverlay(() => buildGrid({
      title: 'Travaux',
      desc: 'Tous les projets, toutes catégories confondues.',
      images: all
    }));
  }

  // Avis court, annoncé par les lecteurs d'écran (role=status)
  function showNotice(msg, yesLabel, onYes) {
    const old = document.getElementById('notice'); if (old) old.remove();
    const box = document.createElement('div');
    box.id = 'notice';
    box.setAttribute('role', 'status');
    box.innerHTML = '<span></span><button type="button" class="nav-btn" data-yes></button><button type="button" class="nav-btn nav-btn--ghost" data-no></button>';
    box.querySelector('span').textContent = msg;
    box.querySelector('[data-yes]').textContent = yesLabel;
    box.querySelector('[data-no]').textContent = t('close');
    box.querySelector('[data-yes]').addEventListener('click', () => { onYes(); box.remove(); });
    box.querySelector('[data-no]').addEventListener('click', () => box.remove());
    document.body.appendChild(box);
  }

  // Plan du site : deuxième système de navigation (RGAA 12.1)
  function buildSitemap() {
    currentData = null;
    let html = '<h2 class="og-header" id="og-title" tabindex="-1"><span class="br br-l" aria-hidden="true"></span>' + esc(t('sitemap')) + '<span class="br br-r" aria-hidden="true"></span></h2>' +
               '<div class="og-profile"><div class="og-profile-text"><ul class="og-sitemap">';
    SLIDE_DATA.forEach((d, i) => {
      html += '<li><button type="button" class="og-sitelink" data-cat="' + i + '">' + esc(L(d).title) + '</button>';
      if (d.images) {
        html += '<ul>';
        d.images.forEach((im, j) => {
          const cap = LI(im).caption;
          html += '<li><button type="button" class="og-sitelink og-sitelink--sub" data-cat="' + i + '" data-item="' + j + '"' + la(cap) + '>' + esc(cap) + '</button></li>';
        });
        html += '</ul>';
      }
      html += '</li>';
    });
    html += '</ul></div></div>';
    overlayContent.innerHTML = html;
    overlayContent.querySelectorAll('.og-sitelink').forEach(b => b.addEventListener('click', () => {
      const d = SLIDE_DATA[+b.dataset.cat];
      if (d.profile) { buildProfile(); focusOverlayTitle(); return; }
      buildGrid(d);
      focusOverlayTitle();
      if (b.dataset.item !== undefined) openProject(d.images[+b.dataset.item]);
    }));
  }

  function closeOverlayFn() {
    closeProject();
    overlayOpen = false;
    overlay.classList.remove("show");
    overlayHint.classList.remove("show");
    splideEl.classList.remove("hidden");
    syncIconVideos();
    setBgInert(false);
    document.title = t('siteTitle');
    if (overlayOpener && overlayOpener.isConnected) overlayOpener.focus({ preventScroll: true });
    overlayOpener = null;
    setTimeout(() => { if (!overlayOpen) overlay.style.display = "none"; }, 400);
  }

  overlayHint.addEventListener("click", closeOverlayFn);

  // =====================
  // BOUTONS DE LA BARRE : Contact / Travaux
  // =====================
  const navEl = document.getElementById('nav');

  // Bouton "Version accessible" : version sobre (sans animation ni effet, texte plus lisible) et inversement
  const liteBtn = document.createElement('button');
  liteBtn.type = 'button';
  liteBtn.id = 'lite-toggle';
  liteBtn.className = 'top-link lite-btn';
  function updateLiteBtn() {
    liteBtn.textContent = liteMode ? t('liteOff') : t('liteOn');
    liteBtn.setAttribute('aria-pressed', liteMode ? 'true' : 'false');
    liteBtn.title = liteMode ? t('liteOffTitle') : t('liteOnTitle');
    // version accessible : le bouton de retour est dans un bandeau tout en haut (toujours visible) ; sinon, en fin de navigation
    const slot = document.getElementById('lite-slot');
    const hadFocus = document.activeElement === liteBtn;
    if (liteMode) slot.appendChild(liteBtn); else if (navEl) navEl.appendChild(liteBtn);
    if (hadFocus) liteBtn.focus({ preventScroll: true });   // déplacer le bouton ne doit pas faire perdre le focus
  }
  // Les choix du visiteur ne sont PAS enregistrés dans le navigateur : ils sont gardés dans l'adresse (?lang=ja&lite=1)
  function syncUrl() {
    try {
      const u = new URL(location.href);
      if (explicitLang) u.searchParams.set('lang', lang);
      if (explicitLite !== null) u.searchParams.set('lite', explicitLite ? '1' : '0');
      history.replaceState(null, '', u.toString());
    } catch (err) {}
  }

  function setLiteMode(on, fromUser) {
    liteMode = on;
    document.documentElement.classList.toggle('lite-mode', on);
    if (fromUser) { explicitLite = on; syncUrl(); }
    if (!on) loadIconVideos();
    updateLiteBtn();
    syncIconVideos();
    fitNav();
    if (on) window.scrollTo(0, 0);
  }
  liteBtn.addEventListener('click', function() { if (gateOpen || overlayOpen) return; setLiteMode(!liteMode, true); });

  function renderNav() {
    navEl.innerHTML = '';
    SLIDE_DATA.forEach((d, i) => {
      const ld = L(d);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'top-link';
      b.textContent = ld.navLabel || ld.title;
      b.setAttribute('aria-label', ld.title);
      b.addEventListener('click', function() {
        if (gateOpen || overlayOpen) return;
        currentSlideIdx = i;
        splide.go(i);
        openOverlay(i);
      });
      navEl.appendChild(b);
    });
    if (!liteMode) navEl.appendChild(liteBtn);   // en version accessible, le bouton est dans le bandeau du haut
  }

  // La barre du haut doit tenir d'un coup, sans défilement horizontal : on réduit d'abord la taille du texte
  // (jusqu'à 11 px, même taille pour les liens, le prénom et l'heure), puis l'espace entre les liens,
  // et en dernier recours les liens passent à la ligne.
  function fitNav() {
    if (!navReady) return;
    const root = document.documentElement;
    root.style.removeProperty('--bar-font');
    navEl.classList.remove('nav-tight', 'nav-wrap');
    if (!liteMode) {
      let size = parseFloat(getComputedStyle(root).getPropertyValue('--bar-font')) || 16;
      const fits = () => navEl.scrollWidth <= navEl.clientWidth + 1;
      while (!fits() && size > 11) { size -= 0.5; root.style.setProperty('--bar-font', size + 'px'); }
      if (!fits()) navEl.classList.add('nav-tight');
      if (!fits()) navEl.classList.add('nav-wrap');
    }
    root.style.setProperty('--topbar-h', Math.ceil(topbarIntro.getBoundingClientRect().height) + 'px');
  }
  let fitTimer = null;
  window.addEventListener('resize', function() { clearTimeout(fitTimer); fitTimer = setTimeout(fitNav, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNav);

  // Sélecteur de langue (FR / EN / 日本語)
  const langBox = document.getElementById('lang');
  LANGS.forEach(function(l) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'top-link lang-btn';
    b.dataset.lang = l[0];
    b.textContent = l[1];
    b.setAttribute('lang', l[0]);
    b.addEventListener('click', function() { if (gateOpen) return; setLang(l[0]); });
    langBox.appendChild(b);
  });

  function setLang(code) {
    if (code === lang) return;
    if (overlayOpen) closeOverlayFn();
    lang = code;
    explicitLang = true;
    syncUrl();
    applyLanguage();
  }

  function applyLanguage() {
    document.documentElement.lang = lang;
    const sub = intro.querySelector('.intro-sub');
    if (sub) { sub.textContent = t('introSub'); fitIntro(); }
    updatePseudo();
    document.querySelectorAll('.titre').forEach((h, i) => { if (SLIDE_DATA[i]) h.textContent = L(SLIDE_DATA[i]).title; });
    attacherStart();
    renderNav();
    updateLiteBtn();
    navEl.setAttribute('aria-label', t('navAria'));
    document.querySelector('.splide').setAttribute('aria-label', t('sectionAria'));
    document.getElementById('pdp').setAttribute('aria-label', t('photoAria'));
    document.getElementById('site-title').textContent = t('siteTitle');
    document.getElementById('skip-link').textContent = t('skip');
    document.getElementById('foot-sitemap').textContent = t('sitemap');
    document.querySelectorAll('.card-open').forEach((b, i) => { if (SLIDE_DATA[i]) b.setAttribute('aria-label', t('open', { c: L(SLIDE_DATA[i]).title })); });
    if (!overlayOpen) document.title = t('siteTitle');
    langBox.setAttribute('aria-label', t('langAria'));
    const sp = document.getElementById('bg-speed');
    sp.setAttribute('aria-label', t('speed')); sp.title = t('speed');
    overlayHint.setAttribute('aria-label', t('close'));
    project.setAttribute('aria-label', t('project'));
    project.querySelector('#project-close').setAttribute('aria-label', t('closeProject'));
    project.querySelector('#project-prev').setAttribute('aria-label', t('prev'));
    project.querySelector('#project-next').setAttribute('aria-label', t('next'));
    langBox.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false'));
    if (gateRender) gateRender();
    fitNav();
  }

  navReady = true;
  setLiteMode(liteMode, false);
  applyLanguage();

  // la connexion se dégrade pendant la visite : on le propose, on ne l'impose pas
  const connAPI = navigator.connection;
  if (connAPI && connAPI.addEventListener) {
    connAPI.addEventListener('change', function() {
      if (liteMode || explicitLite !== null || gateOpen) return;
      const bad = connAPI.saveData || /(^|-)2g$|^3g$/.test(connAPI.effectiveType || '') || (connAPI.downlink && connAPI.downlink < 1.5);
      if (bad) showNotice(t('connChange'), t('perfYes'), () => setLiteMode(true, true));
    });
  }

  // arrivée en version accessible décidée automatiquement : on l'explique et on laisse revenir en arrière
  if (liteMode && (liteWhy === 'slow' || liteWhy === 'motion')) {
    setTimeout(() => showNotice(t(liteWhy === 'slow' ? 'noticeSlow' : 'noticeMotion'), t('noticeFull'), () => setLiteMode(false, true)), 500);
  }

  // Chaque slide contient un vrai bouton (focus clavier, annoncé par les lecteurs d'écran) ; il ouvre la catégorie.
  // On normalise aussi les rôles ajoutés par la bibliothèque du carrousel : ici c'est une simple liste.
  splideEl.removeAttribute('aria-roledescription');
  const listEl = document.querySelector('.splide__list');
  listEl.setAttribute('role', 'list');
  Array.from(document.querySelectorAll('.splide__slide')).forEach((sl, i) => {
    ['aria-roledescription', 'aria-label', 'aria-hidden', 'tabindex'].forEach(a => sl.removeAttribute(a));
    sl.setAttribute('role', 'listitem');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'card-open';
    btn.setAttribute('aria-label', t('open', { c: L(SLIDE_DATA[i]).title }));
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      if (gateOpen || overlayOpen) return;
      currentSlideIdx = i;
      splide.go(i);
      openOverlay(i);
    });
    btn.addEventListener('focus', function() { if (!overlayOpen && !gateOpen) { currentSlideIdx = i; splide.go(i); } });
    sl.appendChild(btn);
  });
  document.getElementById('foot-sitemap').addEventListener('click', function() { if (gateOpen || overlayOpen) return; showOverlay(buildSitemap); });

  // (La grille aléatoire "Travaux" reste disponible : appeler openWorks() pour la réafficher.)

  // =====================
  // CLIC SUR SLIDE → OUVRE L'OVERLAY
  // =====================
  document.querySelector('.splide__list').addEventListener('click', function(e) {
    if (overlayOpen || gateOpen) return;
    const slide = e.target.closest('.splide__slide');
    if (!slide) return;

    if (liteMode) {                       // mode optimisé : un clic ouvre directement la catégorie
      const idx = Array.from(document.querySelectorAll('.splide__slide')).indexOf(slide);
      currentSlideIdx = idx;
      splide.go(idx);
      openOverlay(idx);
      return;
    }

    if (isTouch) {
      if (!slide.classList.contains('is-active')) {
        const slides = Array.from(document.querySelectorAll('.splide__slide'));
        splide.go(slides.indexOf(slide));
        return;
      }
      openOverlay(currentSlideIdx);
    } else {
      if (!slide.classList.contains('is-active')) return;
      openOverlay(currentSlideIdx);
    }
  });

  // =====================
  // CLAVIER
  // =====================
  document.addEventListener("keydown", function(e) {
    const t = e.target;
    if (e.code === "Escape" && !gateOpen && (projectOpen || overlayOpen)) {
      e.preventDefault();
      if (projectOpen) closeProject(); else closeOverlayFn();
      return;
    }
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (gateOpen) return;

    const onControl = t && t.closest && t.closest('button, a');
    const isAction  = e.code === "Space" || e.code === "Enter" || e.code === "KeyE";

    // --- projet en grand ---
    if (projectOpen) {
      if (e.code === "Escape")     { e.preventDefault(); closeProject(); }
      if (e.code === "ArrowRight") { e.preventDefault(); pjGo(pjIndex + 1); }
      if (e.code === "ArrowLeft")  { e.preventDefault(); pjGo(pjIndex - 1); }
      if (e.code === "Home")       { e.preventDefault(); pjGo(0); }
      if (e.code === "End")        { e.preventDefault(); pjGo(pjTotal - 1); }
      return;
    }

    // --- grille / profil ---
    if (overlayOpen) {
      if (e.code === "Escape") { e.preventDefault(); closeOverlayFn(); return; }
      if (!currentData) return;

      const cols = getCols();
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.code];
      if (step) { e.preventDefault(); focusCell(gridFocusIdx + step); return; }

      if (isAction && !onControl) {
        e.preventDefault();
        openProject(currentData.images[gridFocusIdx]);
      }
      return;
    }

    // --- carrousel principal ---
    if (e.code === "ArrowRight") splide.go('>');
    if (e.code === "ArrowLeft")  splide.go('<');
    if (isAction && !onControl) {
      e.preventDefault();
      openOverlay(currentSlideIdx);
    }
  });

  // =====================
  // CIBLES (desktop) : elles se baladent, plus ou moins vite selon la barre de vitesse.
  // 1er clic : elle tombe comme une balle. Clics suivants : elle repart en l'air (jonglage),
  // le côté touché la fait dévier. Si elle reste au sol, elle se remet à flotter.
  // =====================
  if (!lite && targetsEl) {
    const clampT = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const FLOOR_MARGIN = 26; // hauteur du bandeau du bas
    const list = [];

    for (let i = 0; i < TARGET_COUNT; i++) {
      const size = rand(TARGET_SIZE_MIN, TARGET_SIZE_MAX);
      const img = document.createElement('img');
      img.className = 'target';
      img.src = TARGET_IMG;
      img.alt = '';
      img.draggable = false;
      img.style.width = img.style.height = size.toFixed(0) + 'px';
      img.addEventListener('error', () => img.remove());   // pas d'image : on ignore
      targetsEl.appendChild(img);

      const vw = window.innerWidth, vh = window.innerHeight;
      const t = {
        el: img, size: size, mode: 'float',
        x: rand(0, vw - size), y: rand(100, vh - FLOOR_MARGIN - size - 20),
        vx: rand(-0.3, 0.3), vy: rand(-0.3, 0.3),
        rot: rand(0, 360), spin: rand(-0.25, 0.25),
        gx: 0, gy: 0, next: 0, rest: 0
      };
      img.addEventListener('pointerdown', function(e) {
        e.preventDefault();
        const r = img.getBoundingClientRect();
        const off = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);   // -1 (gauche) .. 1 (droite)
        if (t.mode === 'float') {                // 1er clic : elle tombe
          t.mode = 'ball'; t.vy = 0; t.vx *= 0.5; t.rest = 0;
        } else {                                  // clic suivant : jonglage
          t.vy = -TARGET_KICK * rand(0.9, 1.1);
          t.vx = -off * 4 + rand(-1, 1);
          t.spin = -off * 6 + rand(-2, 2);
          t.rest = 0;
        }
      });
      list.push(t);
    }

    // une autre balle tombe du haut de l'écran
    function respawn(t) {
      const s = rand(TARGET_SIZE_MIN, TARGET_SIZE_MAX);
      t.size = s;
      t.el.style.width = t.el.style.height = s.toFixed(0) + 'px';
      t.mode = 'ball';
      t.x = rand(0, window.innerWidth - s);
      t.y = -s - 10;
      t.vx = rand(-1.2, 1.2);
      t.vy = rand(0.5, 2);
      t.spin = rand(-3, 3);
      t.rest = 0;
    }

    let lastTs = 0;
    (function targetsLoop(ts) {
      requestAnimationFrame(targetsLoop);
      const dt = Math.min(3, Math.min(50, ts - (lastTs || ts)) / 16.667 * animK());
      lastTs = ts;
      if (overlayOpen || projectOpen || liteMode || perfLevel >= 2) return;
      const vw = window.innerWidth, vh = window.innerHeight;

      list.forEach(t => {
        const floorY = vh - FLOOR_MARGIN - t.size;

        if (t.mode === 'float') {
          if (ts >= t.next) {
            t.gx = rand(0, vw - t.size);
            t.gy = rand(90, floorY - 10);
            t.next = ts + rand(4000, 9000);
          }
          const dvx = clampT((t.gx - t.x) * 0.004, -0.7, 0.7);
          const dvy = clampT((t.gy - t.y) * 0.004, -0.7, 0.7);
          t.vx += (dvx - t.vx) * 0.02 * dt;
          t.vy += (dvy - t.vy) * 0.02 * dt;
          t.spin += ((t.spin < 0 ? -0.25 : 0.25) - t.spin) * 0.02 * dt;
          t.x += t.vx * dt; t.y += t.vy * dt;
          t.y = clampT(t.y, 80, floorY);
        } else {
          t.vy += TARGET_GRAVITY * dt;
          t.vx *= Math.pow(0.995, dt);
          t.spin *= Math.pow(0.99, dt);
          t.x += t.vx * dt; t.y += t.vy * dt;
          if (t.y >= floorY) {                       // sol : rebond, puis repos
            t.y = floorY;
            t.vy = Math.abs(t.vy) > 1.2 ? -t.vy * TARGET_BOUNCE : 0;
            t.vx *= 0.96;
          }
          if (t.y >= floorY - 0.5 && Math.abs(t.vy) < 0.05) {
            t.rest += 16.667 * dt;
            if (t.rest > TARGET_REST_MS) { t.mode = 'float'; t.vy = -3; t.next = 0; t.rest = 0; }
          } else t.rest = 0;
        }

        if (t.mode === 'float') {                        // en flottant, elle reste dans l'écran
          if (t.x < 0)           { t.x = 0;           t.vx =  Math.abs(t.vx) * 0.8; }
          if (t.x > vw - t.size) { t.x = vw - t.size; t.vx = -Math.abs(t.vx) * 0.8; }
        } else if (t.x < -t.size || t.x > vw || t.y < -t.size - 30) {
          respawn(t);                                    // sortie par la gauche, la droite ou le haut : une autre tombe
        }
        t.rot += t.spin * dt;
        t.el.style.transform = 'translate3d(' + t.x.toFixed(1) + 'px,' + t.y.toFixed(1) + 'px,0) rotate(' + t.rot.toFixed(1) + 'deg)';
      });
    })(0);
  }

  // =====================
  // GARDE-FOU DE PERFORMANCE : si l'affichage tombe sous ~40 images/s, le site allège ses effets tout seul,
  // par paliers, puis propose la version accessible. (Désactivé sur mobile, déjà allégé.)
  //   palier 1 : seule la slide active joue sa vidéo, plus de grain
  //   palier 2 : plus d'effet saccadé sur les icônes, plus de cibles, plus de lueur de texte
  //   palier 3 : proposition de passer en version accessible
  // =====================
  iconOnlyActive = ICON_ONLY_ACTIVE;
  (function perfGovernor() {
    if (lite) return;
    const root = document.documentElement;
    let winStart = 0, frames = 0, startAt = 0, lastStep = 0, asked = false;
    function setLevel(n) {
      perfLevel = n;
      root.classList.toggle('perf-1', n >= 1);
      root.classList.toggle('perf-2', n >= 2);
      if (n >= 1) { iconOnlyActive = true; syncIconVideos(); }
    }
    function propose() {
      if (asked || liteMode) return;   // une seule fois par visite (en mémoire, rien n'est stocké)
      asked = true;
      const box = document.createElement('div');
      box.id = 'perf-hint';
      box.setAttribute('role', 'status');
      box.innerHTML = '<span></span><button type="button" class="nav-btn" data-yes></button><button type="button" class="nav-btn nav-btn--ghost" data-no></button>';
      box.querySelector('span').textContent = t('perfHint');
      box.querySelector('[data-yes]').textContent = t('perfYes');
      box.querySelector('[data-no]').textContent = t('perfNo');
      box.querySelector('[data-yes]').addEventListener('click', () => { setLiteMode(true, true); box.remove(); });
      box.querySelector('[data-no]').addEventListener('click', () => box.remove());
      document.body.appendChild(box);
    }
    (function sample(ts) {
      requestAnimationFrame(sample);
      if (gateOpen || liteMode || overlayOpen || document.hidden) { winStart = 0; frames = 0; startAt = 0; return; }
      if (!startAt) startAt = ts;
      if (ts - startAt < 3000) return;                 // on laisse passer le chargement des vidéos
      if (!winStart) { winStart = ts; frames = 0; return; }
      frames++;
      if (ts - winStart >= 2000) {
        const fps = frames / ((ts - winStart) / 1000);
        winStart = 0;
        if (fps < 40 && ts - lastStep > 1500 && perfLevel < 3) {
          lastStep = ts;
          if (perfLevel < 2) setLevel(perfLevel + 1); else { perfLevel = 3; propose(); }
        }
      }
    })(0);
  })();

  // =====================
  // HORLOGE
  // =====================
  const clockEl = document.getElementById('clock');
  function updateClock() {
    const now = new Date();
    const h = now.getHours().toString().padStart(2, '0');
    const m = now.getMinutes().toString().padStart(2, '0');
    clockEl.textContent = `${h}:${m}`;
  }

  updateClock();
  setInterval(updateClock, 1000);


  // =====================
  // TITRES ACTIFS
  // =====================
  splide.on('move', function(newIndex) {
    currentSlideIdx = newIndex;
    document.querySelectorAll('.titre').forEach(function(h1, index) {
      h1.classList.toggle('isactive', index === newIndex);
    });
  });

  const h1s = document.querySelectorAll('.titre');
  if (h1s[0]) h1s[0].classList.add('isactive');

  // =====================
  // FOND ANIMÉ — snapshots pré-bakés (allégé sur mobile)
  // =====================
  const canvas = document.getElementById('bg-canvas');
  const ctx    = canvas.getContext('2d');

  const RES = lite ? 0.15 : 0.3;

  function resizeCanvas() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width  = Math.floor(W * RES);
    canvas.height = Math.floor(H * RES);
    canvas.style.width  = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.imageRendering = 'auto';
  }

  resizeCanvas();

  const PALETTES = [
    { bg: '#12000a', blobs: ['#8b0030', '#c4002a', '#ff1a3a'] },
    { bg: '#200004', blobs: ['#cc0020', '#ff2200', '#e8003a'] },
    { bg: '#0a0006', blobs: ['#990030', '#cc0040', '#aa0025'] },
    { bg: '#180008', blobs: ['#b50045', '#e8003a', '#cc1100'] },
    { bg: '#040001', blobs: ['#7a0028', '#bb0030', '#dd001a'] },
  ];

  function hexRgb(h) {
    return [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
  }

  const NUM_SNAPSHOTS = lite ? 4 : 12;
  const snapshots = [];

  function bakeSnapshot(offscreen) {
    const W = offscreen.width, H = offscreen.height;
    const c = offscreen.getContext('2d');
    const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];

    const [br, bg2, bb] = hexRgb(pal.bg);
    c.fillStyle = `rgb(${br},${bg2},${bb})`;
    c.fillRect(0, 0, W, H);

    const NUM_BLOBS = 7;
    for (let i = 0; i < NUM_BLOBS; i++) {
      const x = ((i % 3) / 3 + Math.random() * 0.33) * W;
      const y = (Math.floor(i / 3) / 3 + Math.random() * 0.33) * H;
      const r = (0.35 + Math.random() * 0.35) * Math.min(W, H);
      const alpha = 0.7 + Math.random() * 0.3;
      const col = hexRgb(pal.blobs[i % 3]);

      const gr = c.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0,    `rgba(${col[0]},${col[1]},${col[2]},${alpha})`);
      gr.addColorStop(0.15, `rgba(${col[0]},${col[1]},${col[2]},${alpha * 0.7})`);
      gr.addColorStop(0.5,  `rgba(${col[0]},${col[1]},${col[2]},${alpha * 0.2})`);
      gr.addColorStop(0.8,  `rgba(${col[0]},${col[1]},${col[2]},${alpha * 0.05})`);
      gr.addColorStop(1,    `rgba(${col[0]},${col[1]},${col[2]},0)`);
      c.fillStyle = gr;
      c.fillRect(0, 0, W, H);
    }

    // grain
    const grainOff = document.createElement('canvas');
    grainOff.width = W; grainOff.height = H;
    const gc = grainOff.getContext('2d');
    const id = gc.createImageData(W, H);
    const d  = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() * 255 | 0;
      d[i] = v; d[i+1] = v; d[i+2] = v;
      d[i+3] = Math.random() * 28 | 0;
    }
    gc.putImageData(id, 0, 0);
    c.drawImage(grainOff, 0, 0);

    // vignette
    const vig = c.createRadialGradient(W*.5, H*.5, H*.06, W*.5, H*.5, H*.88);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.75)');
    c.fillStyle = vig;
    c.fillRect(0, 0, W, H);

    // assombrissement général
    c.fillStyle = 'rgba(0,0,0,' + BG_DARKEN + ')';
    c.fillRect(0, 0, W, H);

    return offscreen;
  }

  function bakeAll() {
    const W = canvas.width, H = canvas.height;
    snapshots.length = 0;
    for (let i = 0; i < NUM_SNAPSHOTS; i++) {
      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      snapshots.push(bakeSnapshot(off));
    }
  }

  bakeAll();

  // resize "debounced" (sur mobile la barre d'adresse déclenche beaucoup de resize)
  let lastW = window.innerWidth, resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (overlayOpen) layoutMasonry();
      if (isTouch && window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      resizeCanvas();
      bakeAll();
      drawBg();
    }, 250);
  });

  let snapIdx  = 0;
  let lastSwap = 0;

  // barre : 0..100 -> vitesse mini..maxi (échelle logarithmique), jamais à l'arrêt
  const BG_KNEE_SPEED = BG_SPEED_MIN * Math.pow(0.7 / BG_SPEED_MIN, BG_SPEED_KNEE / 100);   // vitesse à la position du coude (≈ 0,35)
  const sliderToSpeed = v => v <= BG_SPEED_KNEE
    ? BG_SPEED_MIN * Math.pow(BG_KNEE_SPEED / BG_SPEED_MIN, v / BG_SPEED_KNEE)
    : BG_KNEE_SPEED * Math.pow(BG_SPEED_MAX / BG_KNEE_SPEED, (v - BG_SPEED_KNEE) / (100 - BG_SPEED_KNEE));
  const speedToSlider = sp => sp <= BG_KNEE_SPEED
    ? Math.round(BG_SPEED_KNEE * Math.log(sp / BG_SPEED_MIN) / Math.log(BG_KNEE_SPEED / BG_SPEED_MIN))
    : Math.round(BG_SPEED_KNEE + (100 - BG_SPEED_KNEE) * Math.log(sp / BG_KNEE_SPEED) / Math.log(BG_SPEED_MAX / BG_KNEE_SPEED));

  const speedInput  = document.getElementById('bg-speed');
  const bgBarEl     = document.getElementById('bgbar');
  const tickerTrack = document.querySelector('.ticker-track');
  let wasStopped = false;

  // applique la vitesse au bandeau du bas et aux vidéos des slides
  // (le fond et les slides qui flottent lisent bgSpeed à chaque image)
  function applySpeed() {
    const k = animK();
    if (tickerTrack && tickerTrack.getAnimations) {
      tickerTrack.getAnimations().forEach(a => {
        a.playbackRate = Math.max(0.01, k);
        if (k <= 0) a.pause(); else if (a.playState === 'paused') a.play();
      });
    }
    splideVideos.forEach(v => {
      applyVideoRate(v);
      if (k > 0 && wasStopped) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
    });
    wasStopped = k <= 0;
  }

  function updateFill() { bgBarEl.style.setProperty('--pct', 'calc(7px + (100% - 14px) * ' + (speedInput.value / 100) + ')'); }

  speedInput.value = speedToSlider(bgSpeed);
  updateFill();
  applySpeed();

  speedInput.addEventListener('input', function() {
    bgSpeed = sliderToSpeed(parseInt(speedInput.value, 10));
    updateFill();
    applySpeed();
  });

  // à l'appui : le petit carré devient rouge et la barre se remplit
  speedInput.addEventListener('pointerdown', () => bgBarEl.classList.add('is-pressed'));
  ['pointerup', 'pointercancel'].forEach(ev => window.addEventListener(ev, () => bgBarEl.classList.remove('is-pressed')));

  if (reduceMotion) document.getElementById('bgbar').hidden = true;

  function drawBg() {
    ctx.drawImage(snapshots[snapIdx], 0, 0);
  }

  // On ne redessine que quand l'image du fond change : beaucoup plus léger qu'avant.
  function loop(ts) {
    if (liteMode) { requestAnimationFrame(loop); return; }
    if (bgSpeed > 0 && !document.hidden && ts - lastSwap >= BG_BASE_INTERVAL / bgSpeed) {
      lastSwap = ts;
      snapIdx = (snapIdx + 1) % snapshots.length;
      drawBg();
    }
    requestAnimationFrame(loop);
  }

  drawBg();
  if (!reduceMotion) requestAnimationFrame(loop); // fond fixe si mouvement réduit

});