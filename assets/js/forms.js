/* infiniDisco: the site's forms — "Register your interest" on the home page, "Say hello." on Contact. What is sent goes
   to the app's server, which keeps it (attest/src/routes/interest.js). A form says what it needs in its own markup:
   data-ask on a field is what to say when it is empty, data-thanks on the form what to say when it went through; a link
   with data-opens="its id" opens it (and writes an email instead where this script doesn't run). */
(function () {
  if (!window.fetch) return;
  Array.prototype.forEach.call(document.querySelectorAll('.sform'), function (form) {
    var said = form.nextElementSibling, link = document.querySelector('[data-opens="' + form.id + '"]'), send = form.querySelector('button'), label = send.textContent, busy = false;
    var fields = Array.prototype.filter.call(form.elements, function (f) { return f.name; });
    function field(n) { return fields.filter(function (f) { return f.name === n; })[0]; }
    function say(text, bad, mail) {
      said.textContent = text; said.classList.toggle('is-bad', !!bad);
      if (mail) { var a = document.createElement('a'); a.href = 'mailto:hello@infinidisco.com'; a.textContent = 'hello@infinidisco.com'; said.append(' You can also write to ', a, '.'); }
    }
    function wrong(f, text) { say(text, true); f.setAttribute('aria-invalid', 'true'); f.focus(); }
    function open(on) { form.hidden = !on; link.setAttribute('aria-expanded', String(on)); }
    if (link) {
      link.setAttribute('role', 'button'); link.setAttribute('aria-controls', form.id); open(false);
      link.addEventListener('click', function (e) {
        e.preventDefault(); open(form.hidden); say('');
        if (!form.hidden) { fields[0].focus({ preventScroll: true }); form.scrollIntoView({ block: 'nearest' }); }   // all of it, its button too
      });
      link.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); link.click(); } });
    }
    form.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid'); if (said.textContent) say(''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (busy) return;
      for (var i = 0; i < fields.length; i++) {
        var f = fields[i]; if (f.required && (!f.value.trim() || !f.checkValidity())) return wrong(f, f.dataset.ask);
      }
      var what = {}; fields.forEach(function (f) { what[f.name] = f.value; });
      busy = true; send.disabled = true; send.textContent = 'Sending…'; say('');
      var stop = window.AbortController ? new AbortController() : null, late = setTimeout(function () { if (stop) stop.abort(); }, 15000);
      fetch(form.action, { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, signal: stop ? stop.signal : undefined, body: JSON.stringify(what) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { r: r, b: b }; }); })
        .then(function (x) {
          if (x.r.ok) { form.reset(); fields.forEach(function (f) { f.removeAttribute('aria-invalid'); }); if (link) { open(false); link.focus({ preventScroll: true }); } say(form.dataset.thanks); return; }
          if (x.r.status === 422) { wrong({ bad_name: field('name'), bad_email: field('email') }[x.b.error] || form.querySelector('textarea'), x.b.message || 'Please check what you entered.'); return; }
          say(x.r.status === 429 ? 'Too many tries. Please wait a minute and try again.' : 'That didn’t go through. Please try again.', true, x.r.status !== 429);
        }, function () { say('That didn’t go through. Please check your connection and try again.', true, true); })
        .then(function () { clearTimeout(late); busy = false; send.disabled = false; send.textContent = label; });
    });
  });
})();
