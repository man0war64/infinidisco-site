/* infiniDisco: "I learn" and "we learn" around the ball on the home page. One of the two at a time beams away
   (discoBeam in site.js, the menu's transporter) and arrives somewhere else in another language. The two are never in
   the same language, never cover the headline, the menu or each other, and stay by the ball's edge. Still for reduced
   motion and in the page switch's previews. Runs again each time the home page is swapped in; DiscoPage ends it. */
(function () {
  var hero = document.querySelector('[data-ball]'), box = hero && hero.querySelector('.hero-words');
  if (!box || !hero.ball) return;
  var root = document.documentElement, words = Array.prototype.slice.call(box.children);
  var LANGS = ['la', 'en', 'zh-Hans', 'hu', 'fr'];
  var SAY = { la: ['disco', 'discimus'], en: ['I learn', 'we learn'], 'zh-Hans': ['我学习', '我们学习'], hu: ['tanulok', 'tanulunk'], fr: ['j’apprends', 'nous apprenons'] };
  var still = root.classList.contains('pt-preview') || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !box.animate;
  var EVERY = 3600, beam = null, timer = 0, turn = 0, over = false;

  // the first places are the same every time, so the waiting preview and the arriving page match
  var seed = 11;
  function same() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  function rectOf(el) { var h = hero.getBoundingClientRect(), r = el.getBoundingClientRect(); return { l: r.left - h.left, t: r.top - h.top, r: r.right - h.left, b: r.bottom - h.top }; }
  function hits(a, b, pad) { return a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad; }
  // a free place for a word: just off the ball's edge (over it by a little when there is no other room)
  function place(w, other, rnd) {
    var W = hero.clientWidth, H = hero.clientHeight, b = hero.ball, m = W < 700 ? 20 : 40, ww = w.offsetWidth, wh = w.offsetHeight;
    var taken = Array.prototype.map.call(hero.querySelectorAll('.hero-row h1, .hero-row p'), rectOf);
    var from = w.at, top = W < 700 ? 72 : 84;    // below the menu
    for (var i = 0; i < 400; i++) {
      var x = m + rnd() * (W - ww - 2 * m), y = top + rnd() * (H - wh - top - 24), r = { l: x, t: y, r: x + ww, b: y + wh };
      var d = Math.hypot(Math.max(r.l - b.x, b.x - r.r, 0), Math.max(r.t - b.y, b.y - r.b, 0));
      if (d < b.r * (i < 300 ? 1.03 : .92) || d > b.r * (i < 200 ? 1.35 : 1.8)) continue;
      if (taken.some(function (t) { return hits(r, t, 18); }) || (other && other.at && hits(r, other.at, 24))) continue;
      if (from && i < 300 && Math.hypot(r.l - from.l, r.t - from.t) < Math.min(W, H) * .25) continue;
      return r;
    }
    return null;
  }
  function put(w, r) { w.at = r; w.style.left = Math.round(r.l) + 'px'; w.style.top = Math.round(r.t) + 'px'; }
  function setAll() {
    if (over) return;
    if (beam) beam.stop();
    seed = 11; words.forEach(function (w) { w.at = null; });
    words.forEach(function (w, i) { var r = place(w, words[1 - i], same); if (r) put(w, r); w.classList.toggle('is-set', !!r); });
  }

  function change() {
    var i = Math.random() < .75 ? turn : 1 - turn, w = words[i], other = words[1 - i]; turn = 1 - i;
    var can = LANGS.filter(function (l) { return l !== w.lang && l !== other.lang; });
    if (can[0] === 'la') can.push('la');         // Latin comes back more often: it is the name
    var was = w.cloneNode(true), lang = w.lang, text = w.textContent;
    w.lang = can[Math.random() * can.length | 0]; w.textContent = SAY[w.lang][i];
    var r = place(w, other, Math.random);
    if (!r) { w.lang = lang; w.textContent = text; return; }
    box.appendChild(was); put(w, r); w.classList.add('is-set');
    var mine = beam = discoBeam(was, w, function (el) { return [el]; }, hero.clientWidth < 700, function () { if (beam === mine) beam = null; });
  }
  function tick() {
    // not while another page is being prepared or shown, nor when nobody can see it
    var busy = beam || document.hidden || window.scrollY > hero.clientHeight * .5 || root.classList.contains('pt-active') ||
      root.classList.contains('pt-entering') || document.querySelector('a[href$=".html"]:hover') || document.querySelector('.nav.is-open');
    if (!busy) change();
    timer = setTimeout(tick, busy ? 600 : EVERY);
  }

  var size = '';
  var ro = new ResizeObserver(function () { var s = hero.clientWidth + 'x' + hero.clientHeight; if (s !== size) { size = s; setAll(); } });
  DiscoPage.keep({ disconnect: function () { over = true; clearTimeout(timer); ro.disconnect(); if (beam) beam.stop(); } });
  (document.fonts && document.fonts.ready || Promise.resolve()).then(function () {
    if (over) return;
    ro.observe(hero); if (!still) timer = setTimeout(tick, 2600);
  });
})();
