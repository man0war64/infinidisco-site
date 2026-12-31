/* infiniDisco: the closing headline of the home page now and then turns into its other version and back, with the
   transporter (discoBeam in site.js). The first version is the usual one and stays twice as long. It only changes while
   it is on the screen; still for reduced motion and in the page switch's previews. DiscoPage ends it. */
(function () {
  var box = document.querySelector('.two-says'), root = document.documentElement;
  if (!box || !box.animate || !window.IntersectionObserver || root.classList.contains('pt-preview') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var says = Array.prototype.slice.call(box.children), STAY = [12000, 6000], now = 0, seen = false, beam = null, timer = 0;

  function wait(ms) { clearTimeout(timer); if (seen) timer = setTimeout(change, ms); }
  function change() {
    if (beam || document.hidden || root.classList.contains('pt-active') || root.classList.contains('pt-entering') || document.querySelector('.nav.is-open')) { wait(1000); return; }
    var from = says[now], was = from.cloneNode(true); now = 1 - now; var to = says[now];
    was.setAttribute('aria-hidden', 'true'); from.classList.remove('is-on'); to.classList.add('is-on'); box.appendChild(was);
    var mine = beam = discoBeam(was, to, function (el) { return [el]; }, window.innerWidth < 700, function () { if (beam === mine) beam = null; });
    wait(STAY[now]);
  }
  var io = new IntersectionObserver(function (es) {
    var on = es[es.length - 1].isIntersecting; if (on === seen) return;
    seen = on; wait(now ? STAY[1] : STAY[0] / 2);          // the first change comes sooner, so it is not missed
  }, { threshold: .6 });
  io.observe(box);
  DiscoPage.keep({ disconnect: function () { clearTimeout(timer); seen = false; io.disconnect(); if (beam) beam.stop(); } });
})();
