/* Dophil Roofing Systems — landing page motion and interaction.
   Loaded only on index.html. Everything here is decoration on top of a page that already works
   without it; with "reduce motion" switched on, only the interactions that change content run. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const motion = !reduced;

  /* ---------- One rAF loop for everything tied to scroll or the pointer ---------- */
  const jobs = [];
  let queued = false;
  const frame = () => { queued = false; jobs.forEach((j) => j()); };
  const kick = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);

  /* ---------- Section headings rise word by word ---------- */
  $$('main .h2.rv').forEach((h) => {
    let i = 0;
    // Every text node, including those inside the green accent phrase (.acc).
    const texts = [];
    const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) texts.push(walk.currentNode);
    texts.forEach((n) => {
      const frag = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const w = document.createElement('span');
        w.className = 'w';
        w.style.setProperty('--i', i++);
        const inner = document.createElement('span');
        inner.textContent = part;
        w.append(inner);
        frag.append(w);
      });
      n.replaceWith(frag);
    });
    h.classList.add('words');
  });

  /* ---------- Hero: the photo drifts with the pointer and scrolls slower than the page ---------- */
  const hero = $('.hero');
  if (hero && motion) {
    const bg = $('.hero__bg', hero), body = $('.hero__body', hero);
    let mx = 0, my = 0, tx = 0, ty = 0;
    if (fine) hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      kick();
    });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick(); });
    jobs.push(() => {
      const h = hero.offsetHeight, y = Math.min(scrollY, h);
      mx += (tx - mx) * 0.08; my += (ty - my) * 0.08;
      bg.style.translate = `${(-mx * 22).toFixed(2)}px ${(y * 0.28 - my * 16).toFixed(2)}px`;
      body.style.translate = `0 ${(y * -0.12).toFixed(2)}px`;
      body.style.opacity = String(1 - Math.min(1, y / h) * 0.9);
      if (Math.abs(tx - mx) > 0.002 || Math.abs(ty - my) > 0.002) kick();
    });
  }

  /* ---------- Cards tilt towards the pointer, with a soft glare ---------- */
  $$('.hcard').forEach((card) => {
    card.addEventListener('animationend', (e) => { if (e.target === card) card.classList.add('done'); });
    if (!fine || !motion) return;
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--ry', `${((x - 0.5) * 10).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${((0.5 - y) * 8).toFixed(2)}deg`);
      card.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- Buttons lean towards the pointer ---------- */
  if (fine && motion) {
    $$('main .btn').forEach((b) => {
      b.classList.add('mag');
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1)}px`;
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }

  /* ---------- A light follows the pointer across tiles and stat cards ---------- */
  if (fine) {
    $$('.tile:not(.tile--img), .kpi, .reach__list, .terms div, .nums div').forEach((el) => {
      el.classList.add('spot');
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--sx', `${e.clientX - r.left}px`);
        el.style.setProperty('--sy', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- Stat cards count again when you point at them ---------- */
  const recount = (el) => {
    const to = +el.dataset.count, suf = el.dataset.suffix || '';
    if (!motion) return;
    const t0 = performance.now(), dur = 900;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e).toLocaleString('en-GB') + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  $$('.kpi').forEach((k) => {
    let busy = false;
    k.addEventListener('pointerenter', () => {
      const n = $('[data-count]', k);
      if (!n || busy) return;
      busy = true; recount(n); setTimeout(() => (busy = false), 1000);
    });
  });

  /* ---------- Map: the list and the map light each other up ---------- */
  const reach = $('.reach');
  if (reach) {
    const map = $('.gh', reach);
    const paths = $$('.regions path', map);
    const byName = new Map(paths.map((p) => [p.querySelector('title')?.textContent.trim(), p]));
    const pins = $$('.town', map).map((g) => ({ g, region: g.dataset.region }));
    const rows = $$('.rchip', reach).map((row) => ({ row, name: row.dataset.region }));
    const detail = $('.reach__detail', reach);
    paths.forEach((p, i) => p.style.setProperty('--i', i));

    let current = null;
    const show = (name) => {
      current = name;
      map.classList.toggle('focus', !!name);
      paths.forEach((p) => p.classList.toggle('hl', !!name && p.querySelector('title')?.textContent.trim() === name));
      pins.forEach((p) => p.g.classList.toggle('hl', p.region === name));
      rows.forEach((r) => { r.row.classList.toggle('hl', r.name === name); r.row.setAttribute('aria-pressed', String(r.name === name)); });
      const r = rows.find((x) => x.name === name);
      if (r && detail) {
        detail.innerHTML = `<small>${name}</small><p><b>${r.row.dataset.cap}</b> (capital), ${r.row.dataset.towns}</p>`;
        detail.classList.remove('swap'); void detail.offsetWidth; detail.classList.add('swap');
      }
    };

    let user = false, timer = 0, idx = -1;
    const cycle = () => {
      if (user) return;
      idx = (idx + 1) % rows.length;
      show(rows[idx].name);
      timer = setTimeout(cycle, 2600);
    };
    const pause = () => { user = true; clearTimeout(timer); };
    const resume = () => { user = false; show(null); clearTimeout(timer); if (motion) timer = setTimeout(cycle, 1800); };

    rows.forEach(({ row, name }) => {
      row.addEventListener('pointerenter', () => { pause(); show(name); });
      row.addEventListener('click', () => { pause(); show(current === name ? null : name); });
    });
    rows.forEach(({ name }) => {
      const p = byName.get(name);
      if (!p) return;
      p.addEventListener('pointerenter', () => { pause(); show(name); });
      pins.filter((t) => t.region === name).forEach((t) => t.g.addEventListener('pointerenter', () => { pause(); show(name); }));
      p.addEventListener('click', () => { pause(); show(current === name ? null : name); });
    });
    reach.addEventListener('pointerleave', resume);

    // Start the tour once the map is on screen, and stop it when it leaves.
    new IntersectionObserver(([en]) => {
      if (!motion) return;
      clearTimeout(timer);
      if (en.isIntersecting && !user) timer = setTimeout(cycle, 2200);
      else if (!en.isIntersecting) { show(null); idx = -1; }
    }, { threshold: 0.4 }).observe(reach);
  }

  /* ---------- Pictures move a little slower than the page ---------- */
  if (motion) {
    const par = $$('.tile--img img, .factory .video > img, .rnpl .video > img');
    par.forEach((img) => { img.style.scale = '1.14'; });
    jobs.push(() => {
      par.forEach((img) => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        img.style.translate = `0 ${(p * -34).toFixed(1)}px`;
      });
    });
  }

  /* ---------- Factory: the sheet runs off the line as you scroll ---------- */
  const roll = $('.rollform');
  if (roll && motion) {
    jobs.push(() => {
      const r = roll.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      roll.style.setProperty('--roll', `${((innerHeight - r.top) * 0.9).toFixed(1)}px`);
    });
  }

  /* ---------- Roof Now, Pay Later: repayment period ---------- */
  const plan = $('.plan');
  if (plan) {
    const bar = $('.plan__bar', plan), txt = $('.plan__txt', plan), btns = $$('[data-yrs]', plan);
    const draw = (yrs) => {
      const months = yrs * 12;
      btns.forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.yrs === yrs)));
      bar.style.setProperty('--n', months);
      bar.innerHTML = '<span class="plan__roof"><svg viewBox="0 0 24 24"><path d="M3 12 12 5l9 7M6 10v9h12v-9"/></svg></span>'
        + Array.from({ length: months }, (_, i) => `<i style="--i:${i}"${(i + 1) % 12 === 0 ? ' class="yr"' : ''}></i>`).join('');
      bar.classList.remove('go');
      void bar.offsetWidth;
      bar.classList.add('go');
      txt.innerHTML = `Your roof goes on first, with nothing upfront. Then you repay over <b>${months} months</b>, planned around your payday.`;
    };
    btns.forEach((b) => b.addEventListener('click', () => draw(+b.dataset.yrs)));
    plan.addEventListener('keydown', (e) => {
      if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
      const cur = btns.findIndex((b) => b.getAttribute('aria-checked') === 'true');
      const next = (cur + (/Right|Down/.test(e.key) ? 1 : -1) + btns.length) % btns.length;
      draw(+btns[next].dataset.yrs); btns[next].focus(); e.preventDefault();
    });
    btns.forEach((b) => b.setAttribute('tabindex', b.getAttribute('aria-checked') === 'true' ? '0' : '-1'));
    new MutationObserver(() => btns.forEach((b) => b.setAttribute('tabindex', b.getAttribute('aria-checked') === 'true' ? '0' : '-1')))
      .observe(plan, { attributes: true, subtree: true, attributeFilter: ['aria-checked'] });
    const once = new IntersectionObserver(([en]) => { if (en.isIntersecting) { draw(1); once.disconnect(); } }, { threshold: 0.5 });
    once.observe(plan);
  }

  /* ---------- Project rail: a carousel that loops and moves on its own ----------
     The cards are cloned once or twice so the row never runs out; when it passes the end of
     the first set it jumps back by exactly one set, which looks the same. */
  const work = $('#work');
  if (work) {
    const originals = [...work.children];
    const n = originals.length;
    const addSet = () => originals.forEach((c) => {
      const k = c.cloneNode(true);
      k.classList.add('clone');
      k.setAttribute('aria-hidden', 'true');
      k.setAttribute('inert', '');
      work.append(k);
    });
    const loopW = () => work.children[n].offsetLeft - originals[0].offsetLeft;
    const step = () => originals[0].getBoundingClientRect().width + 12;
    addSet();
    while (work.scrollWidth - work.clientWidth < loopW() + step() * 2 && work.children.length < n * 4) addSet();

    const jump = (dx) => {
      work.style.scrollSnapType = 'none';
      work.scrollLeft += dx;
      void work.offsetWidth;
      work.style.scrollSnapType = '';
    };
    const go = (dir) => {
      const L = loopW();
      if (dir > 0 && work.scrollLeft + step() > L) jump(-L);
      if (dir < 0 && work.scrollLeft < step() - 2) jump(L);
      work.scrollBy({ left: dir * step(), behavior: motion ? 'smooth' : 'auto' });
    };

    // The arrows (site.js scrolls by one card; this runs first and keeps the loop seamless).
    $$('[data-rail-next="#work"]').forEach((b) => b.addEventListener('click', () => { const L = loopW(); if (work.scrollLeft + step() > L) jump(-L); hold(); }));
    $$('[data-rail-prev="#work"]').forEach((b) => b.addEventListener('click', () => { if (work.scrollLeft < step() - 2) jump(loopW()); hold(); }));

    // After a drag or swipe, settle back into the first set.
    let settle = 0;
    work.addEventListener('scroll', () => {
      clearTimeout(settle);
      settle = setTimeout(() => { const L = loopW(); if (work.scrollLeft >= L - 1) jump(-L); }, 160);
      paintBar();
    }, { passive: true });

    // Autoplay: one card every few seconds, paused while someone is looking closely.
    let hovering = false, visible = false, heldUntil = 0, timer = 0;
    const hold = () => { heldUntil = Date.now() + 6000; };
    const tick = () => {
      if (motion && visible && !hovering && !document.hidden && Date.now() > heldUntil && !work.contains(document.activeElement)) go(1);
    };
    const start = () => { clearInterval(timer); timer = setInterval(tick, 3400); };
    const area = work.closest('section') || work;
    area.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
    area.addEventListener('pointerleave', () => { hovering = false; });
    work.addEventListener('pointerdown', hold);
    work.addEventListener('touchstart', hold, { passive: true });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.35 }).observe(work);
    start();

    // Progress bar: one segment per project, sliding as the row moves.
    const bar = $('[data-rail-bar="#work"]'), fill = bar && $('i', bar);
    function paintBar() {
      if (!fill) return;
      const L = loopW(), pos = ((work.scrollLeft % L) + L) % L;
      fill.style.width = `${(100 / n).toFixed(3)}%`;
      fill.style.translate = `${((pos / L) * n * 100).toFixed(2)}% 0`;
    }
    addEventListener('resize', paintBar);
    paintBar();
  }

  /* ---------- Profiles and colours: pick both, see them on the roof ---------- */
  const colours = $('.colours');
  if (colours) {
    const stage = $('.colours__stage', colours), label = $('.colours__name', colours);
    const ribs = $('.cs-ribs', colours), nameOut = $('[data-colour-name]', colours);
    const pro = $$('.pchip', colours), sw = $$('.cswatch', colours);
    const TILE = ['Terracotta', 'Sandstone'];
    let p = 0, c = 0, auto = 0, touched = false, tickN = 0;

    // Roof outline: top edge y 80 (x 160–360), eaves y 175 (x 60–460).
    const X = (t, y) => { const k = (y - 80) / 95; return (160 + 200 * t) * (1 - k) + (60 + 400 * t) * k; };
    const line = (x1, y1, x2, y2, cls) => `<line class="${cls}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    const rib = (t, cls) => line(X(t, 80), 80, X(t, 175), 175, cls);
    const PATTERN = {
      sheet: () => { let o = ''; for (let i = 1; i < 18; i++) o += rib(i / 18, 'r') + rib(i / 18 + 0.006, 'h'); return o; },
      seam: () => { let o = ''; for (let i = 1; i < 12; i++) o += rib(i / 12, 'r r--bold') + rib(i / 12 + 0.008, 'h h--bold'); return o; },
      wide: () => { let o = ''; for (let i = 1; i < 13; i++) o += rib(i / 13, 'r') + rib(i / 13 + 0.006, 'h'); return o; },
      ibr: () => { let o = ''; for (let i = 1; i < 10; i++) o += rib(i / 10 - 0.012, 'r') + rib(i / 10, 'h h--bold') + rib(i / 10 + 0.012, 'r'); return o; },
      idt: () => { let o = ''; for (let i = 1; i < 8; i++) o += rib(i / 8 - 0.02, 'r r--bold') + rib(i / 8, 'h h--bold') + rib(i / 8 + 0.02, 'r r--bold'); return o; },
      tile: () => {
        let o = ''; const rows = 7;
        for (let r = 1; r <= rows; r++) {
          const y0 = 80 + ((r - 1) * 95) / rows, y1 = 80 + (r * 95) / rows;
          o += line(X(0, y1), y1, X(1, y1), y1, 'r r--bold');
          for (let i = 0; i < 16; i++) { const t = (i + (r % 2 ? 0.5 : 0)) / 16; if (t > 0 && t < 1) o += line(X(t, y0), y0, X(t, y1), y1, 'r'); }
        }
        return o;
      },
    };

    const paint = () => {
      const pb = pro[p], cb = sw[c];
      const isTile = pb.dataset.kind === 'tile';
      pro.forEach((x) => x.setAttribute('aria-pressed', String(x === pb)));
      sw.forEach((x) => {
        const ok = isTile === TILE.includes(x.dataset.name);
        x.disabled = !ok;
        x.setAttribute('aria-pressed', String(x === cb));
      });
      ribs.innerHTML = PATTERN[pb.dataset.kind]();
      $('.cs-section path', colours).setAttribute('d', $('svg path', pb).getAttribute('d'));
      const cover = (pb.dataset.spec.match(/([\d,]+ mm) cover/) || [])[1];
      $('.cs-dim text', colours).textContent = (cover ? `${cover} cover` : pb.dataset.kind === 'tile' ? 'Interlocking tile' : 'Made to your lengths').toUpperCase();
      ribs.dataset.kind = pb.dataset.kind;
      stage.style.setProperty('--roof', cb.style.getPropertyValue('--c'));
      nameOut.textContent = cb.dataset.name;
      label.innerHTML = `<strong>${pb.dataset.profile} in ${cb.dataset.name}</strong><span>${pb.dataset.spec}</span><span>${cb.dataset.name} comes in ${cb.dataset.mats}.</span>`;
      label.classList.remove('swap'); void label.offsetWidth; label.classList.add('swap');
    };
    // Keep the colour valid for the profile: tiles come in tile colours, sheets in sheet colours.
    const fixColour = () => { if (sw[c].disabled || (pro[p].dataset.kind === 'tile') !== TILE.includes(sw[c].dataset.name)) c = sw.findIndex((x) => (pro[p].dataset.kind === 'tile') === TILE.includes(x.dataset.name)); };
    const stop = () => { touched = true; clearInterval(auto); };
    pro.forEach((b, k) => b.addEventListener('click', () => { stop(); p = k; fixColour(); paint(); }));
    sw.forEach((b, k) => b.addEventListener('click', () => { stop(); c = k; paint(); }));
    paint();

    // Until someone picks, the roof cycles: a new colour each beat, a new profile every third.
    if (motion) {
      new IntersectionObserver(([en]) => {
        clearInterval(auto);
        if (!en.isIntersecting || touched) return;
        auto = setInterval(() => {
          tickN++;
          if (tickN % 3 === 0) { p = (p + 1) % pro.length; fixColour(); }
          else { do { c = (c + 1) % sw.length; } while ((pro[p].dataset.kind === 'tile') !== TILE.includes(sw[c].dataset.name)); }
          paint();
        }, 2400);
      }, { threshold: 0.45 }).observe(colours);
    }
  }

  /* ---------- Play band: the storm scene follows the pointer ---------- */
  const art = $('.playband__art');
  if (art && fine && motion) {
    const band = art.closest('.playband');
    band.addEventListener('pointermove', (e) => {
      const r = band.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      art.style.setProperty('--px', `${(x * 16).toFixed(1)}px`);
      art.style.setProperty('--py', `${(y * 12).toFixed(1)}px`);
    });
    band.addEventListener('pointerleave', () => { art.style.setProperty('--px', '0px'); art.style.setProperty('--py', '0px'); });
  }

  kick();
})();
