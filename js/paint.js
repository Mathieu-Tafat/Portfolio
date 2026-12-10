/* Mini Paint. Le dessin reste en mémoire tant que la page est ouverte : rien n'est enregistré ni envoyé. */
(function () {
  var TOOLS = {
    fr: ['Crayon','Spray','Gomme','Pot','Pipette','Ligne','Rectangle','Ellipse','Texte','Annuler','Rétablir','Effacer tout','Enregistrer','Taille','Couleur','Formes pleines','Votre texte'],
    en: ['Pencil','Spray','Eraser','Fill','Picker','Line','Rectangle','Ellipse','Text','Undo','Redo','Clear all','Save','Size','Colour','Filled shapes','Your text'],
    ja: ['鉛筆','スプレー','消しゴム','塗りつぶし','スポイト','直線','四角形','楕円','テキスト','元に戻す','やり直す','全消去','保存','太さ','色','塗り図形','テキスト']
  };
  var IDS = ['pen','spray','eraser','fill','pick','line','rect','ellipse','text'];
  var COLORS = ['#000000','#ffffff','#7f7f7f','#ff1a3a','#ff8a00','#ffe100','#27b84a','#00d5f2','#2457ff','#8a3ffc','#ff6ec7','#7a4a21'];
  var wrap, zoom = 0, cv, cx, undo = [], redo = [], tool = 'pen', color = '#000000', size = 8, filled = false, text = '';

  var style = document.createElement('style');
  style.textContent =
    '#overlay-box:has(.paint){padding:calc(10px + env(safe-area-inset-top,0px)) 12px calc(12px + env(safe-area-inset-bottom,0px))}' +
    '#overlay-content:has(.paint) .og-header{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}' +
    'body:has(#overlay.show .paint) #overlay-hint{top:calc(12px + env(safe-area-inset-top,0px));right:16px;font-size:30px}' +
    '.paint{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;color:#fff}' +
    'html.light-mode .paint{color:#04222b}' +
    '.paint-bar{display:flex;flex-wrap:nowrap;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;margin-right:44px;padding:3px;min-height:44px;flex-shrink:0}' +
    '.paint-bar>*{flex-shrink:0}' +
    '.paint button{display:flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;color:inherit;background:transparent;border:1px solid transparent}' +
    '.paint button:hover{border-color:currentColor}' +
    '.paint button[aria-pressed="true"]{background:var(--accent);color:#04222b}' +
    '.paint svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}' +
    '.paint button.sw{width:24px;height:24px;border:1px solid rgba(128,128,128,.8)}' +
    '.paint button.sw[aria-pressed="true"]{outline:2px solid var(--accent);outline-offset:1px}' +
    '.paint i{width:1px;height:24px;background:currentColor;opacity:.3;margin:0 4px}' +
    '.paint input[type=color]{width:32px;height:32px;padding:0;border:0;background:none;cursor:pointer!important}' +
    '.paint input[type=range]{width:90px;cursor:pointer!important}' +
    '.paint input[type=text]{font-size:16px;color:inherit;background:transparent;border:1px solid currentColor;padding:5px;width:10em}' +
    '.paint input[type=text][hidden]{display:none}' +
    '.paint-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}' +
    '.paint canvas{max-width:100%;max-height:100%;background:#fff;border:1px solid var(--accent);touch-action:none}' +
    '.paint-wrap{position:relative;line-height:0}' +
    '.paint-wrap canvas{max-width:none;max-height:none}' +
    '.paint button.rz{position:absolute;width:30px;height:30px;touch-action:none;border-color:currentColor}' +
    '.rz-l{left:-36px;top:calc(50% - 15px)}.rz-r{right:-36px;top:calc(50% - 15px)}' +
    '.rz-t{top:-36px;left:calc(50% - 15px)}.rz-b{bottom:-36px;left:calc(50% - 15px)}' +
    'html.lite-mode .paint-stage{height:75vh;flex:none}';
  document.head.appendChild(style);

  function snap() { return cx.getImageData(0, 0, cv.width, cv.height); }
  function save() { undo.push(snap()); if (undo.length > 15) undo.shift(); redo = []; }
  function step(from, to) {
    if (!from.length) return;
    to.push(snap());
    var im = from.pop();
    if (im.width !== cv.width || im.height !== cv.height) { cv.width = im.width; cv.height = im.height; }
    cx.putImageData(im, 0, 0);
    fit();
  }

  /* taille affichée : on garde la même échelle, réduite seulement si la toile ne rentre plus */
  function room() {
    var st = wrap && wrap.parentElement;
    return st && st.clientWidth ? { w: Math.max(60, st.clientWidth - 76), h: Math.max(60, st.clientHeight - 76) } : null;
  }
  function fit() {
    var r = room();
    if (!r) return;
    var small = innerWidth <= 768;
    if (!zoom) zoom = Math.min(r.w * (small ? 1 : 0.75) / cv.width, r.h * (small ? 0.95 : 0.85) / cv.height);
    var z = Math.min(zoom, r.w / cv.width, r.h / cv.height);
    cv.style.width = cv.width * z + 'px';
    cv.style.height = cv.height * z + 'px';
  }
  addEventListener('resize', fit);

  /* flèches sur les côtés : on tire pour agrandir ou rogner la toile (le dessin reste centré) */
  function addHandle(side) {
    var horiz = side === 'l' || side === 'r', dir = side === 'l' || side === 't' ? -1 : 1, from;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rz rz-' + side;
    b.setAttribute('aria-label', 'Redimensionner la toile');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      (horiz ? 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4' : 'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4') + '"/></svg>';
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('pointerdown', function (e) {
      var r = room();
      from = { x: e.clientX, y: e.clientY, img: snap(), z: cv.clientWidth / cv.width, r: r, saved: false };
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', function (e) {
      if (!from) return;
      var delta = dir * (horiz ? e.clientX - from.x : e.clientY - from.y) * 2 / from.z;
      var old = horiz ? from.img.width : from.img.height;
      var max = Math.min(2400, Math.floor((horiz ? from.r.w : from.r.h) / from.z));
      var n = Math.round(Math.max(100, Math.min(Math.max(max, old), old + delta)));
      if (n === (horiz ? cv.width : cv.height)) return;
      if (!from.saved) { undo.push(from.img); if (undo.length > 15) undo.shift(); redo = []; from.saved = true; }
      if (horiz) cv.width = n; else cv.height = n;
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
      cx.putImageData(from.img, Math.round((cv.width - from.img.width) / 2), Math.round((cv.height - from.img.height) / 2));
      zoom = from.z;
      fit();
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { b.addEventListener(n, function () { from = null; }); });
    wrap.appendChild(b);
  }

  function createCanvas() {
    var ratio = (innerWidth - 26) / Math.max(1, innerHeight - 90);   // la toile épouse l'écran
    cv = document.createElement('canvas');
    cv.width = ratio >= 1 ? 1600 : Math.round(1600 * ratio);
    cv.height = ratio >= 1 ? Math.round(1600 / ratio) : 1600;
    cx = cv.getContext('2d', { willReadFrequently: true });
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    wrap = document.createElement('div');
    wrap.className = 'paint-wrap';
    wrap.appendChild(cv);
    ['l', 'r', 't', 'b'].forEach(addHandle);

    var start, last, base, down = false;
    function pos(e) {
      var r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left - cv.clientLeft) * cv.width / cv.clientWidth,
               y: (e.clientY - r.top - cv.clientTop) * cv.height / cv.clientHeight };
    }
    function draw(p) {
      cx.lineCap = cx.lineJoin = 'round';
      cx.lineWidth = size;
      cx.strokeStyle = cx.fillStyle = tool === 'eraser' ? '#fff' : color;
      if (tool === 'pen' || tool === 'eraser') {
        cx.beginPath(); cx.moveTo(last.x, last.y); cx.lineTo(p.x, p.y); cx.stroke();
      } else if (tool === 'spray') {
        for (var i = 0; i < 30; i++) {
          var a = Math.random() * 6.283, d = Math.random() * size * 2;
          cx.fillRect(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 2, 2);
        }
      } else {
        cx.putImageData(base, 0, 0);   // aperçu de la forme
        cx.beginPath();
        if (tool === 'line') { cx.moveTo(start.x, start.y); cx.lineTo(p.x, p.y); cx.stroke(); return; }
        if (tool === 'rect') cx.rect(start.x, start.y, p.x - start.x, p.y - start.y);
        else cx.ellipse((start.x + p.x) / 2, (start.y + p.y) / 2, Math.abs(p.x - start.x) / 2, Math.abs(p.y - start.y) / 2, 0, 0, 6.283);
        if (filled) cx.fill(); else cx.stroke();
      }
      last = p;
    }
    // (pas de preventDefault sur pointerdown : il coupe les mousemove, et le curseur dessiné resterait figé)
    cv.addEventListener('mousedown', function (e) { e.preventDefault(); });
    cv.style.userSelect = cv.style.webkitUserSelect = 'none';
    cv.addEventListener('pointerdown', function (e) {
      var p = pos(e);
      if (tool === 'pick') {
        var d = cx.getImageData(p.x, p.y, 1, 1).data;
        setColor('#' + [d[0], d[1], d[2]].map(function (v) { return v.toString(16).padStart(2, '0'); }).join(''));
        return;
      }
      save();
      if (tool === 'fill') { flood(p.x | 0, p.y | 0); return; }
      if (tool === 'text') {
        cx.fillStyle = color; cx.font = (size * 4 + 12) + 'px sans-serif'; cx.fillText(text, p.x, p.y);
        return;
      }
      down = true; start = last = p; base = snap();
      cv.setPointerCapture(e.pointerId);
      draw(p);
    });
    cv.addEventListener('pointermove', function (e) { if (down) draw(pos(e)); });
    ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { down = false; }); });
  }

  function flood(x, y) {
    var img = snap(), d = img.data, w = cv.width, h = cv.height;
    var k = (y * w + x) * 4, from = [d[k], d[k + 1], d[k + 2]];
    var to = [1, 3, 5].map(function (i) { return parseInt(color.substr(i, 2), 16); });
    var seen = new Uint8Array(w * h), stack = [y * w + x];
    seen[y * w + x] = 1;
    function add(p) { if (!seen[p]) { seen[p] = 1; stack.push(p); } }
    while (stack.length) {
      var p = stack.pop(), i = p * 4;
      if (Math.abs(d[i] - from[0]) + Math.abs(d[i + 1] - from[1]) + Math.abs(d[i + 2] - from[2]) > 90) continue;
      d[i] = to[0]; d[i + 1] = to[1]; d[i + 2] = to[2];
      if (p % w) add(p - 1);
      if (p % w < w - 1) add(p + 1);
      if (p >= w) add(p - w);
      if (p < w * (h - 1)) add(p + w);
    }
    cx.putImageData(img, 0, 0);
  }

  function setColor(c) {
    color = c;
    var pick = document.getElementById('paint-color');
    if (pick) pick.value = c;
    document.querySelectorAll('.paint .sw').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.c === c); });
  }

  function exportPNG() {
    cv.toBlob(function (blob) {
      var file = new File([blob], 'mon-dessin.png', { type: 'image/png' });
      // téléphone : menu de partage (« Enregistrer l'image ») ; ordinateur : téléchargement
      if (matchMedia('(hover: none)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).catch(function () {});
        return;
      }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = file.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    }, 'image/png');
  }

  var ICONS = {
    pen: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',
    spray: 'M7 10h7v11H7zM9 10V6h3v4M16 5h.01M19 3h.01M19 7h.01M16 9h.01',
    eraser: 'M3 16l10-11 8 7-8 8H7zM8 11l8 7',
    fill: 'M5 11l7-7 7 7-7 7zM5 11h14M21 15c1.500 2 1.500 4 0 4s-1.500-2 0-4',
    pick: 'M15 3l6 6-3 1-8 8-4 2-2-2 2-4 8-8z',
    line: 'M5 19L19 5',
    rect: 'M4 6h16v12H4z',
    ellipse: 'M3 12a9 7 0 1 0 18 0a9 7 0 1 0-18 0',
    text: 'M5 6V4h14v2M12 4v16M9 20h6',
    filled: 'M4 4h16v16H4zM4 12l8-8M4 20L20 4M12 20l8-8',
    undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6',
    redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6',
    clear: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
    save: 'M12 3v12M7 10l5 5 5-5M4 20h16'
  };
  function btn(attr, icon, label) {
    return '<button type="button" ' + attr + ' aria-label="' + label + '" title="' + label + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[icon] + '"/></svg></button>';
  }

  window.buildPaint = function (root) {
    var L = TOOLS[document.documentElement.lang] || TOOLS.fr;
    if (!cv) createCanvas();
    root.innerHTML =
      '<h2 class="og-header" id="og-title" tabindex="-1"><span class="br br-l" aria-hidden="true"></span>Paint<span class="br br-r" aria-hidden="true"></span></h2>' +
      '<div class="paint"><div class="paint-bar">' +
        IDS.map(function (id, i) { return btn('data-t="' + id + '"', id, L[i]); }).join('') +
        btn('data-a="filled" aria-pressed="' + filled + '"', 'filled', L[15]) +
        '<input type="text" id="paint-text" placeholder="' + L[16] + '" aria-label="' + L[16] + '" hidden><i></i>' +
        COLORS.map(function (c) { return '<button type="button" class="sw" data-c="' + c + '" aria-label="' + L[14] + ' ' + c + '" style="background:' + c + '"></button>'; }).join('') +
        '<input type="color" id="paint-color" aria-label="' + L[14] + '">' +
        '<input type="range" id="paint-size" min="1" max="60" value="' + size + '" aria-label="' + L[13] + '" title="' + L[13] + '"><i></i>' +
        ['undo', 'redo', 'clear', 'save'].map(function (a, i) { return btn('data-a="' + a + '"', a, L[9 + i]); }).join('') +
      '</div><div class="paint-stage"></div></div>';
    root.querySelector('.paint-stage').appendChild(wrap);
    requestAnimationFrame(fit);

    function mark() {
      root.querySelectorAll('[data-t]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === tool); });
      root.querySelector('#paint-text').hidden = tool !== 'text';
    }
    root.querySelector('.paint').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var d = b.dataset;
      if (d.a === 'filled') { filled = !filled; b.setAttribute('aria-pressed', filled); }
      if (d.t) { tool = d.t; mark(); }
      if (d.c) setColor(d.c);
      if (d.a === 'undo') step(undo, redo);
      if (d.a === 'redo') step(redo, undo);
      if (d.a === 'clear') { save(); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); }
      if (d.a === 'save') exportPNG();
    });
    var q = function (s) { return root.querySelector(s); };
    q('#paint-color').addEventListener('input', function (e) { setColor(e.target.value); });
    q('#paint-size').addEventListener('input', function (e) { size = +e.target.value; });
    q('#paint-text').value = text;
    q('#paint-text').addEventListener('input', function (e) { text = e.target.value; });
    mark(); setColor(color);
  };

  document.addEventListener('keydown', function (e) {
    if (!cv || !cv.offsetParent || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
    e.preventDefault();
    if (e.shiftKey) step(redo, undo); else step(undo, redo);
  });
})();