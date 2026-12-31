/* infiniDisco: the mirror ball in the hero. Every tile is a question; one lights up and a line carries its reply to
   another tile. Works with the page switcher in site.js like the Replicam hero does: window.DiscoHero.start() / .stop(),
   hero.ptSnapshot() for the flying copies, a still frame in previews and for reduced motion, paused off screen. */
window.DiscoHero = (function () {
  var stopFn = null;
  function stop() { if (stopFn) { var f = stopFn; stopFn = null; f(); } }
  function start() { stop(); stopFn = run() || null; }
  start();
  return { start: start, stop: stop };

function run() {
  var hero = document.querySelector('[data-ball]'), root = document.documentElement;
  if (!hero) return;
  var cv = hero.querySelector('.org-gl'), g = cv.getContext('2d'), mode = hero.getAttribute('data-ball');
  var still = root.classList.contains('pt-preview') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  // where the ball sits (parts of the hero's width and height), how fast it turns, and how often a reply goes out
  var M = { home: { x: .71, y: .5, r: .43, speed: .11, every: 1.1 },
            in: { x: .80, y: .62, r: .72, speed: .07, every: .45 },
            between: { x: .72, y: .46, r: .36, speed: .06, every: 1.9 },
            ai: { x: .73, y: .52, r: .5, speed: .09, every: .7 } }[mode] || {};
  // the same numbers every time, so the waiting preview and the arriving page show the same ball
  var seed = 7 + mode.length * 13;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  var ROWS = 23, TILT = .32, ct = Math.cos(TILT), st = Math.sin(TILT), tiles = [];
  function vec(lat, lon) { return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]; }
  for (var r = 0; r < ROWS; r++) {
    var lat = ((r + .5) / ROWS - .5) * Math.PI, n = Math.max(4, Math.round(ROWS * 2 * Math.cos(lat))), a = Math.PI / ROWS * .41, b = Math.PI / n * .84;
    for (var k = 0; k < n; k++) {
      var lon = k / n * 2 * Math.PI;
      tiles.push({ c: vec(lat, lon), q: [vec(lat - a, lon - b), vec(lat - a, lon + b), vec(lat + a, lon + b), vec(lat + a, lon - b)], own: rnd(), lit: 0 });
    }
  }
  var W, H, R, cx, cy, spin = .6, cs, sn, next = .2, arcs = [], X = 0, Y = 0, Z = 0;
  function turn(v) { var z = v[2] * cs - v[0] * sn; X = v[0] * cs + v[2] * sn; Y = v[1] * ct - z * st; Z = v[1] * st + z * ct; }
  // where something stands in the hero, by the layout: the page is drawn smaller while it swaps in, which getBoundingClientRect would measure
  hero.placeOf = function (el) {
    var x = 0, y = 0;
    for (var n = el; n && n !== hero; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return { l: x, t: y, r: x + el.offsetWidth, b: y + el.offsetHeight };
  };
  function size() {
    W = hero.clientWidth; H = hero.clientHeight;
    var w = Math.round(W * DPR), h = Math.round(H * DPR);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (W >= 900) { R = Math.min(H * M.r, W * M.r * .74); cx = W * M.x; cy = H * M.y; }
    else { R = Math.min(W * .47, H * .29) * (mode === 'in' ? 1.35 : 1); cx = W * (mode === 'in' ? .78 : .6); cy = H * .36;
      if (hero.classList.contains('hero-ask')) { R = Math.min(W * .47, 200); cy = R + 110; } }   // (the ball at the top, the form under it, however long the page)
    hero.ball = { x: cx, y: cy, r: R };          // hero-words.js keeps its words around it
    // the headline is sized to the space beside the ball, and centred in the space at its own height, where the ball curves away (site.css)
    hero.style.setProperty('--ball-left', Math.round(cx - R) + 'px');
    var h1 = hero.querySelector('.hero-claim');
    if (h1) {
      var box = hero.placeOf(h1), dy = box.t + (box.b - box.t) / 4 - cy;   // the middle of its first line
      hero.style.setProperty('--ball-edge', Math.round(cx - Math.sqrt(R * R - Math.pow(Math.min(Math.abs(dy), R * .9), 2))) + 'px');
    }
  }
  function pick() { for (var i = 0; i < 60; i++) { var t = tiles[rnd() * tiles.length | 0]; turn(t.c); if (Z > .4 && cx + X * R < W && cy + Y * R < H) return t; } return tiles[0]; }
  function draw() {
    cs = Math.cos(spin); sn = Math.sin(spin);
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i]; turn(t.c); if (Z < .02) continue;
      var x = X, z = Z, d = Math.max(0, -.42 * X - .62 * Y + .66 * Z);
      var gl = Math.pow(Math.max(0, Math.sin(t.own * 40 + spin * 7 + x * 3)), 14) * .75;
      var al = Math.min(1, (.10 + d * d * (.35 + t.own * .5) + gl * (.3 + d)) * Math.min(1, z * 3) + t.lit);
      if (al < .01) continue;
      g.beginPath();
      for (var j = 0; j < 4; j++) { turn(t.q[j]); if (j) g.lineTo(cx + X * R, cy + Y * R); else g.moveTo(cx + X * R, cy + Y * R); }
      g.fillStyle = t.lit > .05 ? 'rgba(' + (255 - 113 * t.lit | 0) + ',238,255,' + al.toFixed(3) + ')'
        : gl > .45 && d > .4 ? 'rgba(255,236,239,' + al.toFixed(3) + ')' : 'rgba(253,146,163,' + al.toFixed(3) + ')';
      g.fill();
    }
    g.lineCap = 'round'; g.lineWidth = 1.6;
    arcs.forEach(function (c) {
      turn(c.a.c); var ax = X, ay = Y, az = Z; turn(c.b.c); var bx = X, by = Y, bz = Z;
      if (az < 0 || bz < 0) return;
      var head = Math.min(1, c.t / .9), fade = c.t < 2 ? 1 : Math.max(0, 1 - (c.t - 2) / .8);
      var mx = (ax + bx) / 2, my = (ay + by) / 2, lift = 1.35 / Math.max(.55, Math.hypot(mx, my, (az + bz) / 2));
      g.beginPath();
      for (var i = 0; i <= 24; i++) {
        var s = i / 24 * head, k = 1 - s;
        g[i ? 'lineTo' : 'moveTo'](cx + (k * k * ax + 2 * k * s * mx * lift + s * s * bx) * R, cy + (k * k * ay + 2 * k * s * my * lift + s * s * by) * R);
      }
      g.strokeStyle = 'rgba(142,238,255,' + (.85 * fade).toFixed(3) + ')'; g.stroke();
    });
  }
  function step(dt) {
    spin += dt * M.speed; next -= dt;
    if (next < 0) { cs = Math.cos(spin); sn = Math.sin(spin); var a = pick(), b = pick(); if (a !== b) arcs.push({ a: a, b: b, t: 0 }); next = M.every; }
    tiles.forEach(function (t) { if (t.lit) t.lit = Math.max(0, t.lit - dt * .6); });
    arcs.forEach(function (c) { c.t += dt; if (c.t < 2) { c.a.lit = 1; if (c.t > .9) c.b.lit = 1; } });
    arcs = arcs.filter(function (c) { return c.t < 2.8; });
  }

  var raf = 0, visible = true, last = 0, dead = false;
  size();
  for (var i = 0; i < 90; i++) step(.05);        // open on a ball that is already talking
  draw(); hero.classList.add('is-ready');
  hero.ptSnapshot = function () { draw(); return { canvas: cv }; };
  // while a page switch is running the ball holds its frame, so the two never compete for time
  function loop(now) {
    raf = 0; if (dead) return;
    if (!root.classList.contains('pt-active') && !root.classList.contains('pt-entering')) { step(Math.min(.05, (now - last) / 1000)); draw(); }
    last = now; go();
  }
  function go() { if (!raf && !dead && visible && !still && !document.hidden) raf = requestAnimationFrame(loop); }
  var ro = new ResizeObserver(function () { size(); draw(); });
  var io = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; go(); });
  ro.observe(hero); io.observe(hero); document.addEventListener('visibilitychange', go); go();
  return function () { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', go); };
}
})();
