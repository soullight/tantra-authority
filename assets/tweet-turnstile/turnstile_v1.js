/* Tweet turnstile for tantra-authority.com/v5/ — v1, 2026-12-19.
   Reads /assets/tweet-turnstile/tweets.json (real @TantraAuthHQ posts only). Renders nothing if the file is missing. */
(function () {
  var root = document.getElementById('tweet-turnstile');
  if (!root) return;
  var INTERVAL = 6500;
  var SRC = '/assets/tweet-turnstile/tweets.json';
  var X_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  fetch(SRC, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('tweets ' + r.status); return r.json(); }).then(function (data) {
    var tweets = (data && Array.isArray(data.tweets) ? data.tweets : []).filter(function (t) {
      return t && typeof t.text === 'string' && /^https:\/\/x\.com\/TantraAuthHQ\/status\/\d+$/.test(t.url || '');
    });
    if (!tweets.length) return;
    var acct = (data && data.account) || {};
    var name = acct.name || 'Tantra Authority', handle = acct.handle || '@TantraAuthHQ';
    var profile = acct.profile_url || 'https://x.com/TantraAuthHQ';

    var box = el('div', 'tt-box');
    box.appendChild(el('p', 'tt-title', 'From ' + handle + ' on X'));
    var vp = el('div', 'tt-viewport');
    var track = el('div', 'tt-track');
    vp.appendChild(track);
    track.setAttribute('aria-live', 'off');

    tweets.forEach(function (t, i) {
      var card = el('article', 'tt-card' + (t.text.length > 320 ? ' tt-long' : ''));
      card.setAttribute('role', 'group');
      card.setAttribute('aria-roledescription', 'slide');
      card.setAttribute('aria-label', (i + 1) + ' of ' + tweets.length);
      var head = el('div', 'tt-head');
      head.appendChild(el('div', 'tt-avatar', 'TA'));
      var who = el('div');
      who.appendChild(el('div', 'tt-name', name));
      who.appendChild(el('div', 'tt-handle', handle));
      head.appendChild(who);
      var xi = el('a', 'tt-x'); xi.href = t.url; xi.target = '_blank'; xi.rel = 'noopener'; xi.setAttribute('aria-label', 'View this post on X'); xi.innerHTML = X_ICON;
      head.appendChild(xi);
      card.appendChild(head);
      card.appendChild(el('p', 'tt-text', t.text));
      var meta = el('div', 'tt-meta');
      var time = el('time', '', t.date || ''); if (t.posted_at) time.setAttribute('datetime', t.posted_at);
      meta.appendChild(time);
      var view = el('a', '', 'View on X →'); view.href = t.url; view.target = '_blank'; view.rel = 'noopener';
      meta.appendChild(view);
      card.appendChild(meta);
      track.appendChild(card);
    });
    box.appendChild(vp);

    var controls = el('div', 'tt-controls');
    var prev = el('button', 'tt-btn', '‹'); prev.type = 'button'; prev.setAttribute('aria-label', 'Previous post');
    var next = el('button', 'tt-btn', '›'); next.type = 'button'; next.setAttribute('aria-label', 'Next post');
    var dots = el('div', 'tt-dots');
    var dotEls = tweets.map(function (_, i) {
      var d = el('button', 'tt-dot'); d.type = 'button'; d.setAttribute('aria-label', 'Show post ' + (i + 1));
      d.addEventListener('click', function () { go(i, true); });
      dots.appendChild(d); return d;
    });
    controls.appendChild(prev); controls.appendChild(dots); controls.appendChild(next);
    if (tweets.length > 1) box.appendChild(controls);

    var follow = el('div', 'tt-follow');
    var fa = el('a'); fa.href = profile; fa.target = '_blank'; fa.rel = 'noopener';
    fa.innerHTML = X_ICON; fa.appendChild(document.createTextNode('Follow ' + handle));
    follow.appendChild(fa); box.appendChild(follow);
    var live = el('div', 'tt-sr'); live.setAttribute('aria-live', 'polite'); box.appendChild(live);

    root.setAttribute('role', 'region');
    root.setAttribute('aria-roledescription', 'carousel');
    root.setAttribute('aria-label', 'Posts from ' + handle + ' on X');
    root.appendChild(box);

    var idx = 0, timer = null, paused = false, hovering = false, focused = false;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function render() {
      track.style.transform = 'translateX(' + (-idx * 100) + '%)';
      Array.prototype.forEach.call(track.children, function (c, i) {
        c.setAttribute('aria-hidden', i === idx ? 'false' : 'true');
        Array.prototype.forEach.call(c.querySelectorAll('a'), function (a) { if (i === idx) a.removeAttribute('tabindex'); else a.setAttribute('tabindex', '-1'); });
      });
      dotEls.forEach(function (d, i) { d.setAttribute('aria-current', i === idx ? 'true' : 'false'); });
    }
    function go(i, user) {
      idx = (i + tweets.length) % tweets.length; render();
      if (user) { live.textContent = 'Post ' + (idx + 1) + ' of ' + tweets.length; restart(); }
    }
    function tick() { if (!paused && !hovering && !focused && !document.hidden) go(idx + 1); }
    function restart() { stop(); if (!reduce && tweets.length > 1) timer = setInterval(tick, INTERVAL); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }

    prev.addEventListener('click', function () { go(idx - 1, true); });
    next.addEventListener('click', function () { go(idx + 1, true); });
    box.addEventListener('mouseenter', function () { hovering = true; });
    box.addEventListener('mouseleave', function () { hovering = false; });
    box.addEventListener('focusin', function () { focused = true; });
    box.addEventListener('focusout', function (e) { if (!box.contains(e.relatedTarget)) focused = false; });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { go(idx - 1, true); e.preventDefault(); }
      if (e.key === 'ArrowRight') { go(idx + 1, true); e.preventDefault(); }
    });

    var sx = 0, sy = 0, st = 0, touching = false;
    vp.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); touching = true; paused = true; }, { passive: true });
    vp.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) go(idx + (dx < 0 ? 1 : -1), true);
      touching = false;
      setTimeout(function () { if (!touching) { paused = false; restart(); } }, 4000);
    }, { passive: true });
    vp.addEventListener('touchcancel', function () { touching = false; paused = false; }, { passive: true });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) restart(); });

    render();
    restart();
    root.setAttribute('data-tt-ready', String(tweets.length));
  }).catch(function () { /* leave the page exactly as it was */ });
})();
