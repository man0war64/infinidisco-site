/* infiniDisco: "I learn" (white) and "we learn" (blue) in twelve languages around the ball on the home page, in many
   sizes. One at a time beams away (discoBeam in site.js, the menu's transporter) and arrives somewhere else as another
   word in another size. English and
   Latin come more often and stay longer than the others. No word shows twice at once; none covers the headline, the menu, the ball or another word.
   Still for reduced motion and in the page switch's previews. Runs again each time the home page is swapped in;
   DiscoPage ends it. */
(function () {
  var hero = document.querySelector('[data-ball]'), box = hero && hero.querySelector('.hero-words');
  if (!box || !hero.ball) return;
  var root = document.documentElement, words = Array.prototype.slice.call(box.children);
  var SAY = [['la', 'disco', 'discimus'], ['en', 'I learn', 'we learn'], ['zh-Hans', '我学习', '我们学习'], ['hu', 'tanulok', 'tanulunk'], ['fr', 'j’apprends', 'nous apprenons'],
    ['es', 'aprendo', 'aprendemos'], ['el', 'μαθαίνω', 'μαθαίνουμε'], ['uk', 'вчуся', 'вчимося'], ['ru', 'учусь', 'учимся'], ['ja', '私は学ぶ', '私たちは学ぶ'],
    ['de', 'ich lerne', 'wir lernen'], ['it', 'imparo', 'impariamo']];
  var ALL = [];                                  // every word: { lang, text, we }, the Latin pair first
  SAY.forEach(function (l) { ALL.push({ lang: l[0], text: l[1], we: false }, { lang: l[0], text: l[2], we: true }); });
  function often(say) { return say.lang === 'la' || say.lang === 'en'; }
  // one of a list, by weight
  function pick(list, weight) {
    var sum = list.reduce(function (a, o) { return a + weight(o); }, 0), x = Math.random() * sum;
    for (var i = 0; i < list.length - 1; i++) { x -= weight(list[i]); if (x < 0) break; }
    return list[i];
  }
  var still = root.classList.contains('pt-preview') || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !box.animate;
  var EVERY = 2100, beam = null, timer = 0, last = null, over = false;

  // the first arrangement is the same every time, so the waiting preview and the arriving page match
  var seed = 0;
  function same() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  function rectOf(el) { var h = hero.getBoundingClientRect(), r = el.getBoundingClientRect(); return { l: r.left - h.left, t: r.top - h.top, r: r.right - h.left, b: r.bottom - h.top }; }
  function hits(a, b, pad) { return a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad; }
  function show(w, say) { w.say = say; w.lang = say.lang; w.textContent = say.text; w.classList.toggle('is-we', say.we); }
  // a size and a free place for a word; from tries near the largest size down to the smallest
  function place(w, rnd) {
    var W = hero.clientWidth, H = hero.clientHeight, b = hero.ball, phone = W < 700, m = phone ? 18 : 36, top = phone ? 70 : 84;
    var MIN = phone ? 19 : Math.max(22, W * .019), MAX = phone ? 42 : Math.min(104, W * .06);
    w.style.fontSize = '100px'; var ww = w.offsetWidth / 100, wh = w.offsetHeight / 100, from = w.at;
    var taken = Array.prototype.map.call(hero.querySelectorAll('.hero-row h1, .hero-row p'), rectOf);
    var others = words.filter(function (o) { return o !== w && o.at; }).map(function (o) { return o.at; });
    var want = MIN + (MAX - MIN) * Math.pow(rnd(), 1.25), TRIES = 900;
    for (var i = 0; i < TRIES; i++) {
      var s = Math.max(MIN, want * (1 - .8 * i / TRIES)), rw = ww * s, rh = wh * s;
      if (rw > W - 2 * m) continue;
      var x = m + rnd() * (W - rw - 2 * m), y = top + rnd() * (H - rh - top - 20), r = { l: x, t: y, r: x + rw, b: y + rh, s: s };
      var d = Math.hypot(Math.max(r.l - b.x, b.x - r.r, 0), Math.max(r.t - b.y, b.y - r.b, 0));
      if (d < b.r * 1.02) continue;
      if (taken.some(function (t) { return hits(r, t, phone ? 8 : 16); }) || others.some(function (o) { return hits(r, o, phone ? 5 : 10); })) continue;
      if (from && i < TRIES / 2 && Math.hypot(r.l - from.l, r.t - from.t) < Math.min(W, H) * .15) continue;
      return r;
    }
    return null;
  }
  function put(w, r) { w.at = r; w.style.fontSize = r.s.toFixed(1) + 'px'; w.style.left = Math.round(r.l) + 'px'; w.style.top = Math.round(r.t) + 'px'; }
  function setAll() {
    if (over) return;
    if (beam) beam.stop();
    seed = 29;
    var n = hero.clientWidth < 700 ? 5 : 8;      // as many of these as find room
    words.forEach(function (w) { w.remove(); }); words = [];
    [0, 3, 1, 12, 11, 2, 15, 4].slice(0, n).map(function (i) { return ALL[i]; }).forEach(function (say) {
      var w = document.createElement('span'); box.appendChild(w); show(w, say);
      var r = place(w, same);
      if (!r) { w.remove(); return; }
      put(w, r); w.classList.add('is-set'); words.push(w);
    });
  }

  function change() {
    var can = words.filter(function (w) { return w !== last; }), w = can.length && pick(can, function (o) { return often(o.say) ? 1 : 2; }); if (!w) return;
    var shown = words.map(function (o) { return o.say; }), free = ALL.filter(function (o) { return shown.indexOf(o) < 0; });
    // Latin, the name, is always there, and so is English
    var gone = ['la', 'en'].filter(function (l) { return !shown.some(function (o) { return o.lang === l && o !== w.say; }); })[0];
    var next = free.filter(function (o) { return !gone || o.lang === gone; });
    if (!next.length) next = free;
    var was = w.cloneNode(true), say = w.say, at = w.at;
    show(w, pick(next, function (o) { return often(o) ? 5 : 1; }));
    var r = place(w, Math.random);
    if (!r) { show(w, say); put(w, at); return; }
    last = w; was.classList.add('is-leaving'); box.appendChild(was); put(w, r);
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
  // every alphabet first: a word is measured in the letters it is shown in
  var letters = document.fonts && document.fonts.load ? document.fonts.load('500 40px Manrope', ALL.map(function (o) { return o.text; }).join('')).catch(function () {}) : Promise.resolve();
  letters.then(function () { return document.fonts && document.fonts.ready; }).then(function () {
    if (over) return;
    ro.observe(hero); if (!still) timer = setTimeout(tick, 2400);
  });
})();
