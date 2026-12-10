/*
  pinned-chapters - one section holds on screen while the visitor scrolls through its three (2 to 4)
  steps: the step in hand opens its two lines at the left, the one visual at the right changes to that
  step's picture or screen with a short crossfade and settle. The page scrolls natively (the stage is
  position: sticky); nothing else on the page moves. From 1024px on a screen at least 640px tall;
  otherwise, under reduced motion and without script the section is static: from 640px a row per
  step (text left, visual right, at most 30svh tall), below that every step stands with its visual
  under it (16:9).

    <section class="section" data-moment="pinned-chapters">
      <div class="container mo-pc__grid">
        <div class="mo-pc__text">
          <h2>How editors work with it</h2>
          <ol class="mo-pc__steps">
            <li class="mo-pc__step">
              <h3>Step title</h3><p>Two lines.</p>
              <figure class="mo-pc__visual"><img …></figure>          its picture, or a drawn window
            </li>
            …
          </ol>
        </div>
        <div class="mo-pc__visuals frame"></div>                     the shared frame, empty in the HTML
      </div>
    </section>

  The stage holds for one screen of scroll, so the live section is exactly two screens (layout-v4.md);
  with 2 to 4 steps each step gets a quarter to a half of a screen of scroll.
*/
export default function (root, opts, lib) {
  const steps = [...root.querySelectorAll('.mo-pc__step')];
  const frame = root.querySelector('.mo-pc__visuals');
  const figures = steps.map(s => s.querySelector('.mo-pc__visual'));
  if (steps.length < 2 || !frame || figures.some(f => !f)) return {};
  const homes = figures.map(f => f.parentElement);
  // the section stays exactly two screens (layout-v4.md: 1H or 2H), so the stage holds for one screen of scroll
  const hold = 1;
  root.style.setProperty('--mo-hold', String(hold));
  // opts.mode 'click' (Movie Doctor, 2026-12-10): no scroll hold, the page never feels stuck; the section is one
  // screen and each step is a button that opens its lines and its screen
  const click = opts?.mode === 'click';
  if (click) root.classList.add('is-click');
  // opts.auto (ms): in click mode the steps also advance on their own; a line fills down the open step for
  // that time (its animationend moves on), paused while the pointer or focus is on the steps or the section is
  // out of view; never under reduced motion
  const auto = click && opts?.auto > 0 && !lib.reduced();
  // opts.flow: in click mode the open step follows the scroll while the section passes (wheel down 1-2-3, up
  // 3-2-1), with nothing pinned: the page moves the whole time (he asked, 2026-12-10); a click still picks a step
  const flow = click && !!opts?.flow;
  let fLast = -1, fRaf = 0;
  const fRead = () => { fRaf = 0; const b = root.getBoundingClientRect(), vh = innerHeight, p = (vh - b.top) / (vh + b.height);
    const i = Math.min(steps.length - 1, Math.max(0, Math.floor((p - 0.3) / 0.4 * steps.length)));
    if (i !== fLast) { fLast = i; show(i); sel(); } };
  const onScroll = () => { if (!fRaf) fRaf = requestAnimationFrame(fRead); };
  if (auto) root.style.setProperty('--mo-auto', opts.auto + 'ms');
  let io = null, seen = false, held = false;
  const pace = () => root.classList.toggle('is-held', !seen || held || document.hidden);
  const list = root.querySelector('.mo-pc__steps');
  const onEnd = e => { if (e.animationName === 'mo-pc-fill' && e.target.classList.contains('is-on')) { show((k + 1) % steps.length); sel(); } };
  const hold_ = () => { held = true; pace(); }, free = () => { held = list.matches(':hover') || list.contains(document.activeElement); pace(); }, later = () => setTimeout(free);
  const heads = steps.map(s => s.querySelector('h3'));
  // each step's lines in a span of their own, so a closed step can collapse to nothing (moment.css)
  steps.forEach(s => {
    const p = s.querySelector('p');
    if (!p || p.querySelector('.mo-pc__p-in')) return;
    const w = document.createElement('span');
    w.className = 'mo-pc__p-in';
    while (p.firstChild) w.append(p.firstChild);
    p.append(w);
  });
  const grid = root.querySelector('.mo-pc__grid');
  let live = false, scrubber = null, k = -1;
  const wide = () => matchMedia('(min-width: 1024px)').matches;
  const fits = () => !lib.reduced() && wide() && innerHeight >= 640;
  const sel = () => { if (click) heads.forEach((h, n) => h?.setAttribute('aria-expanded', String(n === k))); };
  const show = i => {
    if (i === k) return;
    k = i;
    steps.forEach((s, n) => s.classList.toggle('is-on', n === i));
    figures.forEach((f, n) => { f.classList.toggle('is-on', n === i); f.classList.toggle('is-past', n < i); });
  };
  const go = () => {
    if (live) return;
    live = true;
    // the scrub first: if it throws (no IntersectionObserver), nothing has been moved or hidden yet
    if (click) heads.forEach((h, i) => { if (!h) return; h.setAttribute('role', 'button'); h.tabIndex = 0; h.onclick = () => { show(i); sel(); }; h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(i); sel(); } }; });
    if (auto) { root.classList.add('is-auto'); pace(); list.addEventListener('animationend', onEnd); list.addEventListener('pointerenter', hold_); list.addEventListener('pointerleave', free); list.addEventListener('focusin', hold_); list.addEventListener('focusout', later); document.addEventListener('visibilitychange', pace);
      io = new IntersectionObserver(([en]) => { seen = en.intersectionRatio >= 0.5; pace(); }, { threshold: [0, 0.5, 1] }); io.observe(root); }
    if (flow) { addEventListener('scroll', onScroll, { passive: true }); fLast = -1; fRead(); }
    if (!click) scrubber = lib.scrub(root, p => show(Math.min(steps.length - 1, Math.floor(p * steps.length))));
    root.classList.add('is-live');
    grid?.setAttribute('data-edge-free', '');   // live the grid is one screen of a two-screen section: the layout check skips it (the rest rows are checked)
    figures.forEach(f => frame.append(f));
    show(0); sel();   // step 1 open before the first scroll tick: a scrub that never ticks still shows a step and its visual
  };
  const rest = () => {
    if (!live) return;
    live = false;
    root.classList.remove('is-live');
    grid?.removeAttribute('data-edge-free');
    scrubber?.destroy(); scrubber = null;
    if (flow) { removeEventListener('scroll', onScroll); cancelAnimationFrame(fRaf); fRaf = 0; }
    if (auto) { io?.disconnect(); io = null; root.classList.remove('is-auto', 'is-held'); list.removeEventListener('animationend', onEnd); list.removeEventListener('pointerenter', hold_); list.removeEventListener('pointerleave', free); list.removeEventListener('focusin', hold_); list.removeEventListener('focusout', later); document.removeEventListener('visibilitychange', pace); }
    heads.forEach(h => { if (!h) return; h.removeAttribute('role'); h.removeAttribute('tabindex'); h.removeAttribute('aria-expanded'); h.onclick = h.onkeydown = null; });
    figures.forEach((f, n) => { homes[n].append(f); f.classList.remove('is-on', 'is-past'); });
    steps.forEach(s => s.classList.remove('is-on'));
    k = -1;
  };
  const sync = () => { const f = fits(); if (f) go(); else rest(); root.classList.toggle('is-static', !f && wide()); };
  sync();
  let t = 0;
  const onResize = () => { clearTimeout(t); t = setTimeout(sync, 120); };
  addEventListener('resize', onResize);
  const rq = matchMedia('(prefers-reduced-motion: reduce)');
  rq.addEventListener('change', sync);   // a preference changed after load: go static (or live) at once
  return { destroy() { removeEventListener('resize', onResize); rq.removeEventListener('change', sync); rest(); root.classList.remove('is-static'); } };
}
