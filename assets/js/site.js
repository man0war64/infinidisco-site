// infiniDisco site: the menu, and the mirror ball in the hero.
(() => {
  const nav = document.querySelector('.nav'), hero = document.querySelector('.hero');
  if (!hero) return;

  const links = [...document.querySelectorAll('.nav-link[href^="#"]')];
  const parts = links.map((a) => document.querySelector(a.hash));
  const onScroll = () => {
    nav.classList.toggle('is-compact', scrollY > hero.offsetHeight - 80);
    let at = -1;
    parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .4) at = i; });
    links.forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Each tile is a question. One lights up, and an arc carries its reply to another.
  const cv = hero.querySelector('canvas'), g = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const tiles = [];
  const ROWS = 23;
  for (let r = 0; r < ROWS; r++) {
    const lat = ((r + .5) / ROWS - .5) * Math.PI, n = Math.max(4, Math.round(ROWS * 2 * Math.cos(lat)));
    for (let k = 0; k < n; k++) {
      tiles.push({ lat, lon: (k / n) * 2 * Math.PI, dLat: Math.PI / ROWS * .41, dLon: Math.PI / n * .84,
        own: ((Math.sin(r * 91.7 + k * 47.3) * 43758.5) % 1 + 1) % 1, lit: 0 });
    }
  }
  const TILT = .32, ct = Math.cos(TILT), st = Math.sin(TILT);
  const at = (lat, lon) => {
    const x = Math.cos(lat) * Math.sin(lon), y0 = Math.sin(lat), z0 = Math.cos(lat) * Math.cos(lon);
    return [x, y0 * ct - z0 * st, y0 * st + z0 * ct];
  };
  let W, H, R, cx, cy, spin = .6, last = 0, next = .4, arcs = [], raf = 0, seen = true;
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    const wide = W >= 900;
    R = wide ? Math.min(H * .43, W * .31) : Math.min(W * .47, H * .29);
    cx = wide ? W * .71 : W * .6; cy = wide ? H * .5 : H * .36;
  };
  const pick = () => { for (let i = 0; i < 60; i++) { const t = tiles[Math.random() * tiles.length | 0]; if (at(t.lat, t.lon + spin)[2] > .45) return t; } return tiles[0]; };
  const L = [-.42, -.62, .66];   // where the light comes from
  const draw = () => {
    g.clearRect(0, 0, W, H);
    for (const t of tiles) {
      const c = at(t.lat, t.lon + spin);
      if (c[2] < .02) continue;
      const d = Math.max(0, c[0] * L[0] + c[1] * L[1] + c[2] * L[2]);
      const glint = Math.pow(Math.max(0, Math.sin(t.own * 40 + spin * 7 + c[0] * 3)), 14) * .75;
      const a = Math.min(1, (.10 + d * d * (.35 + t.own * .5) + glint * (.3 + d)) * Math.min(1, c[2] * 3) + t.lit);
      g.beginPath();
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => {
        const p = at(t.lat + v * t.dLat, t.lon + spin + u * t.dLon);
        g[i ? 'lineTo' : 'moveTo'](cx + p[0] * R, cy + p[1] * R);
      });
      g.closePath();
      g.fillStyle = t.lit > .05 ? `rgba(${255 - 113 * t.lit | 0},238,255,${a})` : glint > .45 && d > .4 ? `rgba(255,236,239,${a})` : `rgba(253,146,163,${a})`;
      g.fill();
    }
    g.lineCap = 'round';
    for (const c of arcs) {
      const p = at(c.a.lat, c.a.lon + spin), q = at(c.b.lat, c.b.lon + spin);
      if (p[2] < 0 || q[2] < 0) continue;
      const head = Math.min(1, c.t / .9), fade = c.t < 2 ? 1 : Math.max(0, 1 - (c.t - 2) / .8);
      const mx = (p[0] + q[0]) * .5, my = (p[1] + q[1]) * .5, lift = 1.35 / Math.max(.55, Math.hypot(mx, my, (p[2] + q[2]) / 2));
      g.beginPath();
      for (let i = 0; i <= 24; i++) {
        const s = i / 24 * head, k = 1 - s;
        const x = k * k * p[0] + 2 * k * s * mx * lift + s * s * q[0], y = k * k * p[1] + 2 * k * s * my * lift + s * s * q[1];
        g[i ? 'lineTo' : 'moveTo'](cx + x * R, cy + y * R);
      }
      g.strokeStyle = `rgba(142,238,255,${.85 * fade})`; g.lineWidth = 1.6; g.stroke();
    }
  };
  const step = (dt) => {
    spin += dt * .11;
    next -= dt;
    if (next < 0) { const a = pick(), b = pick(); if (a !== b) arcs.push({ a, b, t: 0 }); next = 1.1; }
    for (const t of tiles) t.lit = Math.max(0, t.lit - dt * .6);
    for (const c of arcs) { c.t += dt; if (c.t < 2) c.a.lit = 1; if (c.t > .9 && c.t < 2) c.b.lit = 1; }
    arcs = arcs.filter((c) => c.t < 2.8);
  };
  const frame = (now) => {
    raf = 0;
    step(Math.min(.05, (now - last) / 1000 || 0)); last = now; draw();
    run();
  };
  const run = () => { if (!raf && seen && !still.matches && !document.hidden) raf = requestAnimationFrame(frame); };
  const reset = () => { size(); draw(); run(); };
  for (let i = 0; i < 90; i++) step(.05);   // open on a ball that is already talking
  reset();
  new ResizeObserver(reset).observe(hero);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(hero);
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', run);
})();
