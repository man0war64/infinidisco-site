/* infiniDisco: "Register your interest" opens a small form in its place; what is sent goes to the app's server, which
   keeps the list (attest/src/routes/interest.js). Without this script the link writes an email instead. */
(function () {
  var link = document.querySelector('.beta-open'), form = document.getElementById('beta'), said = document.querySelector('.beta-said');
  if (!link || !form || !said || !window.fetch) return;
  var name = form.elements.namedItem('name'), email = form.elements.namedItem('email'), does = form.elements.namedItem('does'), use = form.elements.namedItem('use'), trap = form.elements.namedItem('website'), send = form.querySelector('button'), busy = false;
  link.setAttribute('role', 'button'); link.setAttribute('aria-expanded', 'false'); link.setAttribute('aria-controls', 'beta');

  function say(text, bad, mail) {
    said.textContent = text; said.classList.toggle('is-bad', !!bad);
    if (mail) { var a = document.createElement('a'); a.href = 'mailto:hello@infinidisco.com?subject=infinidisco%20public%20beta'; a.textContent = 'hello@infinidisco.com'; said.append(' You can also write to ', a, '.'); }
  }
  function wrong(field, text) { say(text, true); field.setAttribute('aria-invalid', 'true'); field.focus(); }
  link.addEventListener('click', function (e) {
    e.preventDefault();
    form.hidden = !form.hidden; link.setAttribute('aria-expanded', String(!form.hidden)); say('');
    if (!form.hidden) { name.focus({ preventScroll: true }); form.scrollIntoView({ block: 'nearest' }); }   // all of it, its button too
  });
  link.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); link.click(); } });
  form.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid'); if (said.classList.contains('is-bad')) say(''); });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (busy) return;
    if (!name.value.trim()) return wrong(name, 'Please enter your name.');
    if (!email.value.trim() || !email.checkValidity()) return wrong(email, 'Please enter your email address, like name@example.com.');
    busy = true; send.disabled = true; send.textContent = 'Sending…'; say('');
    var stop = window.AbortController ? new AbortController() : null, late = setTimeout(function () { if (stop) stop.abort(); }, 15000);
    fetch(form.action, { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, signal: stop ? stop.signal : undefined,
      body: JSON.stringify({ name: name.value, email: email.value, does: does.value, use: use.value, website: trap.value }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { r: r, b: b }; }); })
      .then(function (x) {
        if (x.r.ok) { form.reset(); form.hidden = true; link.setAttribute('aria-expanded', 'false'); link.focus({ preventScroll: true }); say('Thank you, you’re on the list. We’ll write to you when the public beta opens.'); return; }
        if (x.r.status === 422) { wrong({ bad_name: name, too_long: use }[x.b.error] || email, x.b.message || 'Please check your name and email address.'); return; }
        say(x.r.status === 429 ? 'Too many tries. Please wait a minute and try again.' : 'That didn’t go through. Please try again.', true, x.r.status !== 429);
      }, function () { say('That didn’t go through. Please check your connection and try again.', true, true); })
      .then(function () { clearTimeout(late); busy = false; send.disabled = false; send.textContent = 'Register'; });
  });
})();
