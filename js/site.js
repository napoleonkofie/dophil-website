/* Dophil Roofing Systems — site behaviour. No framework, no build step. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- No orphans ----------
     Always glue the last two words of a block, and never let a short word that opens a sentence
     ("When", "We", "It") hang at the end of a line on its own. CSS text-wrap does the rest. */
  {
    const NB = ' ';
    const glue = (el) => {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let last = null;
      while (walk.nextNode()) {
        const n = walk.currentNode;
        n.nodeValue = n.nodeValue.replace(/([.!?:]) (\S{1,5}) /g, `$1 $2${NB}`);
        if (n.nodeValue.trim()) last = n;
      }
      if (!last) return;
      const t = last.nodeValue, m = t.match(/ (\S{1,14})(\s*)$/);
      if (m) last.nodeValue = t.slice(0, m.index) + NB + m[1] + m[2];
    };
    const BLOCKS = 'h1, h2, h3, h4, h5, p, li, dd, blockquote, figcaption, small, .hcard__txt, .rnplx__zero span';
    $$(BLOCKS).forEach(glue);
    // Captions set in plain spans and divs (stat cards, labels): any text-only element of three words or more.
    $$('span, div, b, strong, a, label').forEach((el) => {
      if (el.children.length || el.closest('svg') || el.parentElement?.closest(BLOCKS) || el.matches(BLOCKS)) return;
      if (el.textContent.trim().split(/\s+/).length >= 3) glue(el);
    });
    // Justify only text set at a comfortable measure: a narrow column justified opens rivers of space.
    const jx = () => $$('p, .rnplx__zero span').forEach((el) => {
      el.classList.toggle('jx', false);
      const cs = getComputedStyle(el), size = parseFloat(cs.fontSize) || 16;
      const ok = el.clientWidth >= size * 24 && !el.closest('.cc, button, .btn') && !['center', 'right', 'end'].includes(cs.textAlign);
      el.classList.toggle('jx', ok);
    });
    jx();
    let jt = 0;
    addEventListener('resize', () => { clearTimeout(jt); jt = setTimeout(jx, 200); });
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WHATSAPP = '233249371945';
  const ONE = (document.querySelector('meta[name="dophil-one"]')?.content || '').replace(/\/$/, '');

  $$('[data-year]').forEach((n) => (n.textContent = new Date().getFullYear()));

  /* ---------------- Header ---------------- */
  const nav = $('#nav');
  if (nav) {
    let last = 0;
    const onScroll = () => {
      const y = scrollY;
      nav.classList.toggle('is-solid', y > 40);
      nav.classList.toggle('is-hidden', y > 700 && y > last && !document.body.classList.contains('nav-open'));
      last = y;
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const burger = $('#burger');
    const setOpen = (open) => {
      document.body.classList.toggle('nav-open', open);
      burger?.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger?.addEventListener('click', () => setOpen(!document.body.classList.contains('nav-open')));
    $$('#drawer a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    addEventListener('keydown', (e) => e.key === 'Escape' && setOpen(false));
  }

  /* ---------------- Scroll to top (roof chevron + progress ring) ---------------- */
  const top = $('#totop');
  if (top) {
    const ring = $('.prog', top), C = 138.2;
    const paintTop = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? scrollY / max : 0;
      ring.style.strokeDashoffset = String(C * (1 - p));
      top.classList.toggle('show', scrollY > 600);
    };
    addEventListener('scroll', paintTop, { passive: true });
    paintTop();
    top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
  }

  /* ---------------- Reveal + counters ---------------- */
  const fmt = (n) => n.toLocaleString('en-GB');
  const runCount = (el) => {
    if (el.dataset.plain !== undefined) return;
    const to = +el.dataset.count, suf = el.dataset.suffix || '';
    if (reduced) { el.textContent = fmt(to) + suf; return; }
    const t0 = performance.now(), dur = 1800;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(Math.round(to * e)) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add('in');
      $$('[data-count]', en.target).forEach(runCount);
      if (en.target.dataset.count) runCount(en.target);
      io.unobserve(en.target);
    }
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  $$('.rv, .rv-img, .bars, .stat, .hero__card figcaption strong').forEach((n) => io.observe(n));
  $$('[data-count]').forEach((n) => { if (!n.closest('.rv, .stat')) io.observe(n); });

  /* ---------------- Process steps ---------------- */
  const steps = $$('#steps .step');
  if (steps.length) {
    const fill = $('#stepsFill'), big = $('#bigNum'), box = $('#steps');
    let shown = -1;
    const paint = () => {
      const mid = innerHeight * 0.55;
      let active = 0;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) active = i; });
      steps.forEach((s, i) => s.classList.toggle('on', i <= active));
      const r = box.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (mid - r.top) / r.height));
      fill.style.height = `${p * (r.height - 20)}px`;
      if (big && active !== shown) {
        shown = active;
        big.style.transform = 'translateY(-100%)';
        setTimeout(() => { big.textContent = String(active + 1).padStart(2, '0'); big.style.transition = 'none'; big.style.transform = 'translateY(100%)'; requestAnimationFrame(() => { big.style.transition = ''; big.style.transform = ''; }); }, reduced ? 0 : 260);
      }
    };
    addEventListener('scroll', paint, { passive: true });
    paint();
  }

  /* ---------------- Horizontal rails (projects, testimonials) ---------------- */
  $$('.rail').forEach((rail) => {
    const step = () => (rail.firstElementChild?.getBoundingClientRect().width || 300) + 12;
    $$(`[data-rail-prev="#${rail.id}"]`).forEach((b) => b.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' })));
    $$(`[data-rail-next="#${rail.id}"]`).forEach((b) => b.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' })));
    let down = false, moved = false, sx = 0, sl = 0;
    rail.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; rail.style.scrollSnapType = 'none'; });
    addEventListener('pointerup', () => { if (!down) return; down = false; rail.style.scrollSnapType = ''; });
    rail.addEventListener('pointermove', (e) => { if (!down) return; if (Math.abs(e.clientX - sx) > 5) moved = true; rail.scrollLeft = sl - (e.clientX - sx); });
    rail.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
    rail.addEventListener('dragstart', (e) => e.preventDefault());
  });

  /* ---------------- Cookie consent ----------------
     One first-party cookie, "dophil_consent", holds the visitor's choice for 12 months:
     {"media": true|false}. Essential storage needs no consent. Videos (YouTube) need "media". */
  const CONSENT = 'dophil_consent';
  const readConsent = () => {
    const m = document.cookie.match(/(?:^|;\s*)dophil_consent=([^;]*)/);
    if (!m) return null;
    try { return JSON.parse(decodeURIComponent(m[1])); } catch { return null; }
  };
  const writeConsent = (media) => {
    const v = encodeURIComponent(JSON.stringify({ media: !!media, v: 1, at: new Date().toISOString().slice(0, 10) }));
    document.cookie = `${CONSENT}=${v}; Max-Age=${60 * 60 * 24 * 365}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  };
  let consent = readConsent();
  const cc = $('#cc'), prefs = $('#ccPrefs'), mediaBox = $('#ccMedia'), more = $('[data-cc="manage"]');
  const showPrefs = (open) => {
    prefs.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
    more.textContent = open ? 'Save choices' : 'Manage';
    more.dataset.cc = open ? 'save' : 'manage';
  };
  const openBanner = (withPrefs) => {
    if (!cc) return;
    mediaBox.checked = !!consent?.media;
    showPrefs(!!withPrefs);
    cc.hidden = false;
    $('.btn', cc).focus({ preventScroll: true });
  };
  const decide = (media) => {
    writeConsent(media);
    consent = readConsent() || { media };   // cookies blocked: still respect the choice for this page view
    if (cc) cc.hidden = true;
    document.dispatchEvent(new CustomEvent('dophil:consent', { detail: consent }));
  };
  if (cc) {
    cc.addEventListener('click', (e) => {
      const act = e.target.closest('[data-cc]')?.dataset.cc;
      if (act === 'all') decide(true);
      else if (act === 'essential') decide(false);
      else if (act === 'manage') showPrefs(true);
      else if (act === 'save') decide(mediaBox.checked);
    });
    $$('[data-cc-open]').forEach((b) => b.addEventListener('click', () => openBanner(true)));
    if (!consent) openBanner(false);
  }

  /* ---------------- Google map (contact page): loads with consent, or when someone asks for it ---------------- */
  $$('.gmap[data-map]').forEach((box) => {
    const load = () => {
      const poster = $('.gmap__poster', box);
      if (!poster) return;
      const f = document.createElement('iframe');
      f.src = box.dataset.map; f.title = box.dataset.title || 'Map'; f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true;
      poster.replaceWith(f);
    };
    $('[data-map-load]', box)?.addEventListener('click', load);
    if (consent?.media) load();
    document.addEventListener('dophil:consent', (e) => { if (e.detail?.media) load(); });
  });

  /* ---------------- Videos: a poster first; YouTube loads only with consent and a press of play ---------------- */
  const loadVideo = (box) => {
    if (box.classList.contains('is-playing')) return;
    $('.video__ask', box)?.remove();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${box.dataset.yt}?autoplay=1&rel=0&modestbranding=1`;
    f.title = $('.video__cap strong', box)?.textContent || 'Video';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.allowFullscreen = true;
    box.append(f);
    box.classList.add('is-playing');
  };
  $$('.video[data-yt]').forEach((box) => {
    $('.video__play', box)?.addEventListener('click', () => {
      if (consent?.media) { loadVideo(box); return; }
      if ($('.video__ask', box)) return;
      const ask = document.createElement('div');
      ask.className = 'video__ask';
      ask.innerHTML = `<p>This video is hosted on YouTube, which may set cookies when it plays.</p>
        <div class="btns"><button type="button" class="btn btn--mint" data-v="once">Play this video</button>
        <button type="button" class="btn btn--line" data-v="always">Always allow videos</button></div>
        <a class="link" href="https://www.youtube.com/watch?v=${box.dataset.yt}" target="_blank" rel="noopener">Watch on YouTube instead</a>`;
      ask.addEventListener('click', (e) => {
        const v = e.target.closest('[data-v]')?.dataset.v;
        if (v === 'always') decide(true);
        if (v) loadVideo(box);
      });
      box.append(ask);
      $('.btn', ask).focus();
    });
  });

  /* ---------------- Roof Studio ----------------
     Profiles, materials and gauges mirror DophilOne's rules.js; colours mirror its colour stock list.
     The hex values are on-screen approximations of the coil colours. */
  const COLOURS = {
    'Wine Red': '#6A1F2A', 'Deep Ocean': '#1F3B57', 'Coffee Brown': '#5B3A29', 'Dark Coffee': '#3B271D',
    'Cottage Green': '#2E5B3E', 'Brick Red': '#9B3D2C', 'Leasen Green': '#3F7D4A', 'Iron Grey': '#5D6366',
    'Sky Blue': '#6A97BF', 'Charcoal': '#2F3235', 'Terracotta': '#9A4A2E', 'Sandstone': '#7A4B33',
  };
  const MATERIALS = {
    Aluzinc: { gauges: ['0.40', '0.45', '0.50'], colours: ['Wine Red', 'Deep Ocean', 'Coffee Brown', 'Dark Coffee', 'Cottage Green', 'Brick Red'], note: 'Aluminium-zinc coated workhorse' },
    Aluminium: { gauges: ['0.50', '0.60'], colours: ['Wine Red', 'Deep Ocean', 'Coffee Brown', 'Brick Red', 'Cottage Green'], note: 'Light and rust-free, ideal near the coast' },
    Leasen: { gauges: ['0.50'], colours: ['Wine Red', 'Iron Grey', 'Sky Blue', 'Leasen Green'], note: 'Dependable general-purpose' },
    Ultra: { gauges: ['0.40', '0.45', '0.50'], colours: ['Charcoal', 'Wine Red', 'Coffee Brown', 'Deep Ocean'], note: 'Embossed premium finish' },
    Ecophil: { gauges: ['Tile'], colours: ['Terracotta', 'Sandstone'], note: 'Recycled plastic + sand' },
  };
  const PROFILES = {
    Selflock: { fix: 'Concealed', ew: '270 mm', cap: '10 t / day', mats: ['Aluzinc', 'Aluminium', 'Leasen', 'Ultra'], note: 'Concealed clips, so no screws pierce the sheet. Clean lines, no rusting fasteners, no leaks at fixings. Our most-chosen residential profile.' },
    MSL: { fix: 'Concealed', ew: '340 mm', cap: 'Made to order', mats: ['Aluzinc', 'Aluminium', 'Leasen', 'Ultra'], note: 'A wider concealed-fix pan. Fewer seams make it faster to lay on large, simple roofs.' },
    'Standing Seam': { fix: 'Concealed', ew: '270 mm', cap: '10 t / day', mats: ['Aluzinc', 'Aluminium', 'Leasen', 'Ultra'], note: 'Tall interlocking seams shed water on low pitches and long runs. The architect’s choice for modern lines.' },
    IBR: { fix: 'Exposed + washers', ew: '1000 mm', cap: '20 t / day', mats: ['Aluzinc', 'Aluminium', 'Leasen'], note: 'Inverted Box Rib: a metre of cover per sheet, strong and economical. Used on schools, hospitals and warehouses across Ghana.' },
    IDT: { fix: 'Exposed', ew: '900 mm', cap: '15 t / day', mats: ['Aluzinc', 'Aluminium', 'Leasen'], note: 'Deep-rib industrial decking for long spans and heavy-duty roofs.' },
    'Ecophil Tile': { fix: 'Batten-fixed', ew: 'Interlocking', cap: 'Made in Accra', mats: ['Ecophil'], note: 'Our own tile, made from recycled plastic and sand. EPA certified, CSIR approved, rated for 20 to 60 years.' },
  };
  const state = { profile: 'Selflock', material: 'Aluzinc', gauge: '0.45', colour: 'Wine Red' };

  const hex = (h) => {
    const s = h.replace('#', '');
    const full = s.length === 3 ? [...s].map((x) => x + x).join('') : s;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  };
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

  const PATTERNS = {
    Selflock: (c) => ({ w: 18, h: 400, s: `<rect x="0" width="2.6" height="400" fill="${mix(c, '#fff', .3)}"/><rect x="2.6" width="1.4" height="400" fill="${mix(c, '#000', .26)}"/>` }),
    MSL: (c) => ({ w: 24, h: 400, s: `<rect x="0" width="3.2" height="400" fill="${mix(c, '#fff', .3)}"/><rect x="3.2" width="1.6" height="400" fill="${mix(c, '#000', .26)}"/>` }),
    'Standing Seam': (c) => ({ w: 30, h: 400, s: `<rect x="0" width="1.6" height="400" fill="${mix(c, '#fff', .45)}"/><rect x="1.6" width="1.6" height="400" fill="${mix(c, '#000', .3)}"/><rect x="3.2" width="26.8" height="400" fill="${mix(c, '#000', .04)}"/>` }),
    IBR: (c) => ({ w: 44, h: 400, s: `<rect x="0" width="5" height="400" fill="${mix(c, '#fff', .28)}"/><rect x="5" width="2.4" height="400" fill="${mix(c, '#000', .28)}"/><rect x="19" width="1" height="400" fill="${mix(c, '#000', .25)}"/><rect x="31" width="1" height="400" fill="${mix(c, '#000', .25)}"/>` }),
    IDT: (c) => ({ w: 16, h: 400, s: `<rect x="0" width="6" height="400" fill="${mix(c, '#fff', .18)}"/><rect x="6" width="3.5" height="400" fill="${mix(c, '#000', .26)}"/>` }),
    'Ecophil Tile': (c) => ({ w: 26, h: 17, s: `<rect width="26" height="17" fill="${mix(c, '#000', .05)}"/><path d="M0 17 Q13 3 26 17" fill="none" stroke="${mix(c, '#fff', .22)}" stroke-width="2.4"/><path d="M0 17.5 Q13 5 26 17.5" fill="none" stroke="${mix(c, '#000', .35)}" stroke-width="1"/><rect y="15.6" width="26" height="1.6" fill="${mix(c, '#000', .45)}"/>` }),
  };
  const SECTIONS = {
    Selflock: ['h18 l4 -18 h6 l4 18 h18', 50],
    MSL: ['h22 l5 -16 h6 l5 16 h22', 60],
    'Standing Seam': ['h28 v-24 h4 v24 h28', 60],
    IBR: ['h20 l8 -24 h16 l8 24 h10 l3 -4 h6 l3 4 h10 l3 -4 h6 l3 4 h4', 100],
    IDT: ['h6 l6 -26 h10 l6 26 h12', 40],
    'Ecophil Tile': ['q12.5 -30 25 0 q12.5 -10 25 0', 50],
  };

  const studio = $('#roofStudio');
  // A roof choice made in the Studio (or a product asked about) travels to the contact page.
  const PICK_KEY = 'dophil.pick';
  const readPick = () => { try { return JSON.parse(sessionStorage.getItem(PICK_KEY)); } catch { return null; } };
  const savePick = (p) => { try { if (p) sessionStorage.setItem(PICK_KEY, JSON.stringify(p)); else sessionStorage.removeItem(PICK_KEY); } catch { /* storage blocked */ } };
  let setStudioProfile = null;
  if (studio) {
    const pickP = $('#pickProfile'), pickM = $('#pickMaterial'), pickG = $('#pickGauge'), pickC = $('#pickColour');
    const chip = (label, on, fn, disabled) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = label;
      b.setAttribute('aria-pressed', String(on)); b.disabled = !!disabled; b.onclick = fn;
      return b;
    };
    const normalise = () => {
      const p = PROFILES[state.profile];
      if (!p.mats.includes(state.material)) state.material = p.mats[0];
      const m = MATERIALS[state.material];
      if (!m.gauges.includes(state.gauge)) state.gauge = m.gauges.includes('0.45') ? '0.45' : m.gauges[0];
      if (!m.colours.includes(state.colour)) state.colour = m.colours[0];
    };
    const render = () => {
      normalise();
      const p = PROFILES[state.profile], m = MATERIALS[state.material], c = COLOURS[state.colour];
      pickP.replaceChildren(...Object.keys(PROFILES).map((k) => chip(k, k === state.profile, () => { state.profile = k; render(); })));
      pickM.replaceChildren(...Object.keys(MATERIALS).filter((k) => k !== 'Ecophil' || state.profile === 'Ecophil Tile')
        .map((k) => chip(k === 'Ecophil' ? 'Ecophil composite' : k, k === state.material, () => { state.material = k; render(); }, !p.mats.includes(k))));
      pickG.replaceChildren(...m.gauges.map((g) => chip(g === 'Tile' ? 'Standard tile' : g, g === state.gauge, () => { state.gauge = g; render(); })));
      pickC.replaceChildren(...m.colours.map((name) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'sw'; b.style.setProperty('--c', COLOURS[name]);
        b.title = name; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', String(name === state.colour));
        b.onclick = () => { state.colour = name; render(); };
        return b;
      }));
      $('#matNote').textContent = m.note;
      $('#colName').textContent = state.colour;
      $('#spFix').textContent = p.fix; $('#spEw').textContent = p.ew; $('#spCap').textContent = p.cap;
      $('#spNote').textContent = p.note;
      $('#stLabel').textContent = state.colour;
      $('#stLabelSmall').textContent = state.profile === 'Ecophil Tile' ? 'Ecophil Tile · recycled composite' : `${state.profile} · ${state.material} ${state.gauge} mm`;

      // the roof itself
      $$('.roof-base', studio).forEach((n) => n.setAttribute('fill', c));
      const trim = mix(c, '#000', .38);
      $$('.trim', studio).forEach((n) => n.setAttribute('fill', trim));
      $$('.trim-line', studio).forEach((n) => n.setAttribute('stroke', trim));
      const pat = PATTERNS[state.profile](c), pe = $('#ribs');
      pe.setAttribute('width', pat.w); pe.setAttribute('height', pat.h);
      pe.innerHTML = pat.s;

      // the cross-section
      const [unit, w] = SECTIONS[state.profile], path = $('#sectionPath');
      path.style.opacity = 0;
      setTimeout(() => { path.setAttribute('d', 'M0 34 ' + Array(Math.ceil(300 / w) + 1).fill(unit).join(' ')); path.style.opacity = 1; }, reduced ? 0 : 180);
    };
    $('#sectionPath').style.transition = 'opacity .25s';
    render();

    $$('[data-light]', studio).forEach((b) => b.addEventListener('click', () => {
      $$('[data-light]', studio).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('#stage').classList.toggle('is-dusk', b.dataset.light === 'dusk');
    }));

    // "Quote me this roof" carries the choice to the contact page.
    $('#studioSend').addEventListener('click', () => {
      const spec = state.profile === 'Ecophil Tile' ? `Ecophil Tile · ${state.colour}` : `${state.profile} · ${state.material} ${state.gauge} mm · ${state.colour}`;
      savePick({ text: spec, colour: COLOURS[state.colour] });
    });
    setStudioProfile = (p) => { state.profile = p; render(); };
  }

  /* ---------------- Product index (solutions page) ---------------- */
  const pindex = $('#pindex');
  if (pindex) {
    const items = $$('.plist li', pindex), fig = $('.pview figure', pindex), txt = $('.pview p', pindex), go = $('.pview .btn', pindex);
    const imgs = items.map((li) => {
      const im = new Image(); im.src = li.dataset.img; im.alt = $('strong', li).textContent; im.loading = 'lazy';
      fig.append(im); return im;
    });
    let current = items[0];
    const select = (li) => {
      current = li;
      items.forEach((x, i) => { x.classList.toggle('on', x === li); imgs[i].classList.toggle('on', x === li); });
      txt.textContent = li.dataset.text;
      go.innerHTML = li.dataset.profile ? 'Design it in the Roof Studio <span class="arr">→</span>' : 'Ask us about it <span class="arr">→</span>';
      go.href = li.dataset.profile ? '#studio' : 'contact.html';
    };
    items.forEach((li) => {
      const btn = $('button', li);
      btn.addEventListener('mouseenter', () => select(li));
      btn.addEventListener('focus', () => select(li));
      btn.addEventListener('click', () => select(li));
    });
    go.addEventListener('click', () => {
      if (current.dataset.profile) setStudioProfile?.(current.dataset.profile);
      else savePick({ text: `Interested in: ${current.dataset.ask}`, colour: '#0C4137' });
    });
    select(items[0]);
  }

  /* ---------------- Inspection request → WhatsApp (contact page) ---------------- */
  const pickBox = $('#pick');
  const showPick = () => {
    const p = readPick();
    if (!pickBox) return;
    pickBox.classList.toggle('show', !!p);
    if (!p) return;
    pickBox.querySelector('i').style.setProperty('--c', p.colour);
    pickBox.querySelector('span').textContent = p.text;
  };
  pickBox?.querySelector('button').addEventListener('click', () => { savePick(null); showPick(); });
  showPick();
  const iform = $('#inspectForm');
  if (iform) {
    iform.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(iform)), err = $('.terr', iform), pick = readPick();
      const digits = String(d.phone || '').replace(/\D/g, '');
      const problem = !d.name?.trim() ? 'Please tell us your name.' : digits.length < 9 ? 'Please enter a phone number we can reach you on.' : !d.location?.trim() ? 'Where is the site? A town or area is enough.' : '';
      err.textContent = problem; err.classList.toggle('show', !!problem);
      if (problem) return;
      const lines = [
        'Hello Dophil, I would like to book a free roof inspection.',
        `Name: ${d.name.trim()}`, `Phone: ${d.phone.trim()}`, `Site: ${d.location.trim()}`,
        d.email?.trim() ? `Email: ${d.email.trim()}` : '', `Project: ${d.type}`,
        pick ? `Roof I have in mind: ${pick.text}` : '',
        d.note?.trim() ? `Notes: ${d.note.trim()}` : '',
      ].filter(Boolean);
      // WhatsApp first, inside the click, so pop-up blockers allow it.
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
      // Also log it in DophilOne as an enquiry, so a request is never lost if WhatsApp isn't sent.
      const hint = $('.hint', iform);
      if (!ONE) return;
      const sendBtn = $('button[type="submit"]', iform); sendBtn.disabled = true;
      fetch(`${ONE}/api/public/enquiry`, {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name: d.name, phone: d.phone, location: d.location, email: d.email, type: d.type, note: d.note, pick: pick?.text || '' }),
      }).then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error);
        if (hint) hint.textContent = `Thank you. We have your request (${body.id}) and will call you back. Please also press send in WhatsApp.`;
      }).catch((x) => {
        if (hint) hint.textContent = x?.message || 'Please press send in WhatsApp so our team gets your request.';
      }).finally(() => { sendBtn.disabled = false; });
    });
  }

  /* ---------------- Project tracker (DophilOne /api/public/track) ---------------- */
  const STAGES = ['Order received', 'Payment confirmed', 'In production', 'Awaiting dispatch', 'Out for delivery', 'Installed / handed over'];
  const SAMPLE = { name: 'Ama', ref: 'DRS-2026-00452', stage: 2, stages: STAGES, current: 'In production', docs: ['Your quotation (PFI DOPH260611-2330)', 'Receipt OR-01182'] };
  const timers = [];

  $$('[data-tracker]').forEach((form) => {
    const view = $('[data-tview]');
    const err = $('.terr', form);
    let cred = null; // number + phone digits of the project on screen, needed to send a message about it
    const btn = $('button[type="submit"]', form);
    // Report a concern / send a comment about the project on screen. Becomes a ticket in DophilOne.
    const voice = (() => {
      const box = $('[data-t-voice]', view), vf = $('[data-voice-form]', view), out = $('[data-voice-msg]', view);
      if (!box) return { close() {} };
      let kind = 'concern';
      const TEXT = {
        concern: ['Your concern', 'Tell us what is wrong, for example a delay, a missing item or a problem on site.'],
        comment: ['Your comment', 'Share a comment, a question or a kind word with the team.'],
      };
      const close = () => { vf.hidden = true; vf.reset(); $$('[data-voice]', box).forEach((b) => b.classList.remove('on')); };
      $$('[data-voice]', box).forEach((b) => b.addEventListener('click', () => {
        kind = b.dataset.voice;
        $$('[data-voice]', box).forEach((x) => x.classList.toggle('on', x === b));
        $('[data-voice-label]', box).textContent = TEXT[kind][0];
        vf.msg.placeholder = TEXT[kind][1];
        out.textContent = ''; out.className = 'tvoice__msg';
        vf.hidden = false; vf.msg.focus({ preventScroll: true });
      }));
      $('[data-voice-cancel]', box).addEventListener('click', close);
      vf.addEventListener('submit', async (e) => {
        e.preventDefault();
        const message = vf.msg.value.trim();
        const say = (t, ok) => { out.textContent = t; out.className = 'tvoice__msg ' + (ok ? 'ok' : 'bad'); };
        if (message.length < 5) return say('Please write a few words first.', false);
        if (!cred) { close(); return say('This is the sample project, so nothing was sent. Look up your own order to send a message.', true); }
        if (!ONE) return say('Messages are not connected yet. Please WhatsApp us on +233 24 937 1945.', false);
        const sendBtn = $('button[type="submit"]', vf); sendBtn.disabled = true;
        try {
          const r = await fetch(`${ONE}/api/public/feedback`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...cred, kind, message }) });
          const body = await r.json().catch(() => ({}));
          if (!r.ok) return say(body.error || 'We could not send that just now. Please WhatsApp us on +233 24 937 1945.', false);
          close();
          say(kind === 'concern'
            ? `Thank you. Your concern is logged as ${body.id}. Our Customer Support team will contact you.`
            : `Thank you. Your comment (${body.id}) has reached the team.`, true);
        } catch {
          say('We could not reach Dophil just now. Please try again, or WhatsApp us on +233 24 937 1945.', false);
        } finally { sendBtn.disabled = false; }
      });
      return { close };
    })();
    // Clear any earlier result, so a failed lookup never leaves another project on screen.
    const reset = () => {
      timers.splice(0).forEach(clearTimeout);
      view.classList.remove('has-data', 'is-demo');
      $$('[data-s]', view).forEach((l) => l.classList.remove('on'));
      $$('[data-t-steps] li', view).forEach((li) => li.classList.remove('done', 'now'));
      $('[data-t-small]', view).textContent = 'Awaiting your order number';
      $('[data-t-title]', view).textContent = 'Your roof, stage by stage';
      $('[data-t-ref]', view).textContent = 'DRS-••••';
      $('[data-t-docs]', view).hidden = true;
      voice.close(); $('[data-t-voice]', view).hidden = true; cred = null;
    };
    const fail = (msg) => { reset(); err.textContent = msg; err.classList.add('show'); };

    const show = (v, demo) => {
      timers.splice(0).forEach(clearTimeout);
      err.classList.remove('show');
      const stages = Array.isArray(v.stages) && v.stages.length ? v.stages : STAGES;
      const idx = Math.max(0, Math.min(stages.length - 1, +v.stage || 0));
      const finished = idx === stages.length - 1;
      view.classList.add('has-data');
      view.classList.toggle('is-demo', !!demo);
      // DophilOne sends the first word of the customer's name, which is often a title ("Mr", "Nana").
      const first = String(v.name || '').trim();
      const isTitle = /^(mr|mrs|ms|miss|madam|dr|prof|rev|pastor|alhaji|hajia|nana|hon|eng|lawyer|togbe|opanyin)\.?$/i.test(first);
      $('[data-t-small]', view).textContent = first && !isTitle ? `Welcome back, ${first}` : 'Welcome back';
      $('[data-t-title]', view).textContent = finished ? 'Installed and handed over' : v.current || stages[idx];
      $('[data-t-ref]', view).textContent = v.ref || '';

      const lis = $('[data-t-steps]', view);
      lis.replaceChildren(...stages.map((s, i) => {
        const li = document.createElement('li');
        li.textContent = s;
        li.style.setProperty('--d', `${i * 0.25}s`);
        return li;
      }));
      // animate stage by stage so the house "builds"
      const layers = $$('[data-s]', view);
      layers.forEach((l) => l.classList.remove('on'));
      const kids = [...lis.children];
      const gap = reduced ? 0 : 380;
      for (let i = 0; i <= idx; i++) {
        timers.push(setTimeout(() => {
          layers.filter((l) => +l.dataset.s === i).forEach((l) => l.classList.add('on'));
          if (i < idx || finished) kids[i].classList.add('done');
          else kids[i].classList.add('now');
        }, i * gap));
      }
      const docs = $('[data-t-docs]', view);
      if (v.docs?.length) {
        docs.hidden = false;
        docs.replaceChildren('Your documents:', ...v.docs.map((d) => Object.assign(document.createElement('span'), { className: 'd', textContent: d })));
      } else docs.hidden = true;
      voice.close(); $('[data-t-voice]', view).hidden = false; $('[data-voice-msg]', view).textContent = '';
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const num = form.num.value.trim(), phone = form.phone.value.replace(/\D/g, '');
      if (!num) return fail('Enter the order or PFI number shown on your quotation or receipt.');
      if (phone.length !== 4) return fail('Enter the last 4 digits of the phone number on your order.');
      if (!ONE) return fail('Online tracking is not connected yet. Please call us on +233 24 937 1945.');
      btn.disabled = true; const label = btn.innerHTML; btn.textContent = 'Looking up your roof…';
      try {
        const r = await fetch(`${ONE}/api/public/track?num=${encodeURIComponent(num)}&phone=${encodeURIComponent(phone)}`, { headers: { Accept: 'application/json' } });
        const body = await r.json().catch(() => ({}));
        if (!r.ok) return fail(body.error || 'We could not find that project. Check the number on your PFI or receipt.');
        show(body, false);
        cred = { num, phone };
        if (innerWidth < 900) view.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      } catch {
        fail('We could not reach the tracking service just now. Please try again in a moment, or WhatsApp us on +233 24 937 1945.');
      } finally {
        btn.disabled = false; btn.innerHTML = label;
      }
    });

    $('[data-demo]', form)?.addEventListener('click', (e) => { e.preventDefault(); show(SAMPLE, true); cred = null; });

    // Links from SMS / receipts can carry the number: track.html?ref=DRS-2026-00452
    const qp = new URLSearchParams(location.search);
    const pre = qp.get('ref') || qp.get('num');
    if (pre) { form.num.value = pre; form.phone.focus({ preventScroll: true }); }
    form.phone.addEventListener('input', () => { form.phone.value = form.phone.value.replace(/\D/g, '').slice(0, 4); });
  });
})();

// Footer: a corrugated roofing sheet drawn in light. It breathes slowly, a sheen runs along it,
// and it lifts gently under the pointer. Static for reduced motion; paused off screen.
(() => {
  const host = document.querySelector('.foot__sheet');
  if (!host) return;
  const foot = host.closest('.foot');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  host.appendChild(cv);
  const ctx = cv.getContext('2d');
  const ROWS = 24, PITCH = 150;                  // world units between ribs
  // Box-rib (IBR) profile: wide pan, sloped sides, a narrow flat crest. 0 = pan, 1 = crest.
  const ibr = (u) => { u -= Math.floor(u); if (u < 0.56) return 0; if (u < 0.7) return (u - 0.56) / 0.14; if (u < 0.86) return 1; return 1 - (u - 0.86) / 0.14; };
  let W = 0, H = 0, visible = false, raf = 0;
  let mx = -1e4, my = -1e4, tx = -1e4, ty = -1e4, lift = 0, tlift = 0;
  const t0 = performance.now();

  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = host.clientWidth; H = host.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const draw = (now) => {
    const t = still ? 0 : (now - t0) / 1000;
    mx += (tx - mx) * 0.07; my += (ty - my) * 0.07; lift += (tlift - lift) * 0.05;
    ctx.clearRect(0, 0, W, H);
    const top = H * 0.1, bottom = H * 1.05, vx = W * 0.64;
    const sheen = ((t * 0.06) % 1.5) - 0.25;           // position of the light along the sheet, 0..1
    const R = Math.min(260, W * 0.22);                 // pointer radius
    for (let r = 0; r < ROWS; r++) {
      const d = r / (ROWS - 1);
      const p = Math.pow(d, 2.1);                      // perspective spacing: rows open up towards the viewer
      const y0 = top + (bottom - top) * p;
      const sc = 0.28 + 1.6 * p;                      // ribs widen as they come closer
      const amp = 2 + 30 * p;
      const breathe = Math.sin(t * 0.6 + d * 4) * 0.08 + 1;
      const g = ctx.createLinearGradient(0, 0, W, 0);
      const base = 0.07 + 0.22 * p;
      const s0 = Math.min(Math.max(sheen - 0.12, 0), 1), s1 = Math.min(Math.max(sheen, 0), 1), s2 = Math.min(Math.max(sheen + 0.12, 0), 1);
      g.addColorStop(0, `rgba(217,248,206,${base})`);
      g.addColorStop(s0, `rgba(217,248,206,${base})`);
      g.addColorStop(s1, `rgba(217,248,206,${Math.min(base + 0.38, 0.7)})`);
      g.addColorStop(s2, `rgba(217,248,206,${base})`);
      g.addColorStop(1, `rgba(217,248,206,${base})`);
      ctx.strokeStyle = r === 0 ? 'rgba(217,248,206,.55)' : g;
      ctx.lineWidth = r === 0 ? 1.6 : 0.6 + 0.7 * p;
      ctx.beginPath();
      for (let x = -4; x <= W + 4; x += 3) {
        const X = (x - vx) / sc;                        // world position across the sheet
        let y = y0 - amp * breathe * ibr(X / PITCH + t * 0.02);   // the rib profile itself
        const dx = x - mx, dy = y0 - my, dist2 = dx * dx + dy * dy;
        if (lift > 0.01) {
          const f = Math.exp(-dist2 / (2 * R * R));
          y -= f * lift * (14 + 34 * p) + f * lift * Math.sin(Math.sqrt(dist2) * 0.04 - t * 2.4) * 5 * p;
        }
        x === -4 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    if (!still && visible) raf = requestAnimationFrame(draw);
  };

  const start = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
  size();
  new ResizeObserver(() => { size(); if (still || !visible) draw(performance.now()); }).observe(host);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { host.classList.add('on'); start(); } else cancelAnimationFrame(raf);
  }, { rootMargin: '100px' }).observe(host);
  if (!still) {
    foot.addEventListener('pointermove', (e) => {
      const b = host.getBoundingClientRect();
      tx = e.clientX - b.left; ty = e.clientY - b.top; tlift = 1;
      if (mx < -1e3) { mx = tx; my = ty; }
    });
    foot.addEventListener('pointerleave', () => { tlift = 0; });
  }
})();

// Projects page: hovering a row in the institutional list shows its photo beside the pointer.
(() => {
  const list = document.querySelector('.plist--peek');
  if (!list || !matchMedia('(hover: hover)').matches) return;
  const peek = document.createElement('div');
  peek.className = 'peek';
  peek.setAttribute('aria-hidden', 'true');
  document.body.appendChild(peek);
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0, cur = '';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loop = () => {
    x += (tx - x) * (still ? 1 : 0.16); y += (ty - y) * (still ? 1 : 0.16);
    peek.style.transform = `translate(${x}px, ${y}px)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0;
  };
  const place = (e) => {
    const w = peek.offsetWidth, h = peek.offsetHeight;
    tx = Math.min(e.clientX + 28, innerWidth - w - 16);
    ty = Math.max(16, Math.min(e.clientY - h / 2, innerHeight - h - 16));
    if (!raf) raf = requestAnimationFrame(loop);
  };
  const show = (src, alt, logo) => {
    if (src === cur) return;
    cur = src;
    peek.classList.toggle('peek--logo', !!logo);
    const img = new Image();
    img.src = src; img.alt = alt || '';
    peek.querySelectorAll('img').forEach((o) => { o.classList.add('old'); setTimeout(() => o.remove(), 320); });
    peek.appendChild(img);
  };
  // warm the cache so the first hover is instant
  list.querySelectorAll('li[data-img], li[data-logo]').forEach((li) => { const i = new Image(); i.src = li.dataset.img || li.dataset.logo; });
  list.addEventListener('pointermove', (e) => {
    const li = e.target.closest('li');
    list.querySelectorAll('li.hot').forEach((o) => o !== li && o.classList.remove('hot'));
    if (li) li.classList.add('hot');
    if (li && (li.dataset.img || li.dataset.logo)) {
      if (!peek.classList.contains('on')) { x = tx = Math.min(e.clientX + 28, innerWidth - 356); y = ty = e.clientY - 128; }
      show(li.dataset.img || li.dataset.logo, li.dataset.alt, !li.dataset.img);
      peek.classList.add('on');
    } else peek.classList.remove('on');
    place(e);
  });
  list.addEventListener('pointerleave', () => { peek.classList.remove('on'); list.querySelectorAll('li.hot').forEach((o) => o.classList.remove('hot')); });
  addEventListener('scroll', () => peek.classList.remove('on'), { passive: true });
})();

// Track my roof: the link between the form and the tracker speeds up while we look a project up
(() => {
  const link = document.querySelector('.tlink');
  const form = document.querySelector('form[data-tracker]');
  const view = document.querySelector('.tview');
  if (!link || !form) return;
  const pulse = () => { link.classList.add('go'); clearTimeout(pulse.t); pulse.t = setTimeout(() => link.classList.remove('go'), 1400); };
  form.addEventListener('submit', pulse, true);
  form.querySelector('[data-demo]')?.addEventListener('click', pulse, true);
  if (view) new MutationObserver(() => link.classList.toggle('ok', view.classList.contains('has-data'))).observe(view, { attributes: true, attributeFilter: ['class'] });
})();

// About: numbers on mechanical counters. Each digit is a reel that rolls into place; hover rolls it again.
(() => {
  document.querySelectorAll('[data-odo]').forEach((el) => {
    const v = +el.dataset.odo, plus = el.hasAttribute('data-plus');
    const txt = el.hasAttribute('data-year') ? String(v) : v.toLocaleString('en-GB');
    el.setAttribute('aria-label', txt + (plus ? '+' : ''));
    let k = 0;
    el.innerHTML = [...txt].map((ch) => /\d/.test(ch)
      ? `<span class="odo__d" aria-hidden="true" style="--n:${ch};--k:${k++}"><span class="odo__reel">${[...'01234567890123456789'].map((d) => `<i>${d}</i>`).join('')}</span></span>`
      : `<span class="odo__sep" aria-hidden="true">${ch}</span>`).join('') + (plus ? '<sup aria-hidden="true">+</sup>' : '');
    const cell = el.closest('.odo__cell');
    cell.addEventListener('pointerenter', () => cell.classList.toggle('spin'));
  });
})();

// About: factory photos move a little with the scroll.
(() => {
  const grid = document.querySelector('.fgrid--live');
  if (!grid) return;
  // The figures start clipped shut, so watch the grid itself (a fully clipped element never reports as visible).
  const gio = new IntersectionObserver(([e]) => { if (e.isIntersecting) { grid.classList.add('in'); gio.disconnect(); } }, { threshold: 0.12 });
  gio.observe(grid);
  const figs = [...grid.querySelectorAll('figure')];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let raf = 0;
  const paint = () => {
    raf = 0;
    const h = innerHeight;
    figs.forEach((f) => {
      const r = f.getBoundingClientRect();
      if (r.bottom < -100 || r.top > h + 100) return;
      const p = (r.top + r.height / 2 - h / 2) / h;
      f.style.setProperty('--py', `${(-p * 28).toFixed(1)}px`);
    });
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  paint();
})();

// Solutions: Ecophil benefits take turns in the spotlight; hovering one holds it.
(() => {
  const list = document.querySelector('.feats--cycle');
  if (!list) return;
  const items = [...list.children];
  let i = -1, timer = 0, seen = false;
  const set = (k) => { i = k; items.forEach((li, n) => li.classList.toggle('on', n === k)); };
  const run = () => { clearInterval(timer); timer = setInterval(() => set((i + 1) % items.length), 3400); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (!seen) { seen = true; setTimeout(() => { set(0); run(); }, 900); } else if (!list.classList.contains('hold')) run(); }
    else clearInterval(timer);
  }, { threshold: 0.3 }).observe(list);
  items.forEach((li, n) => li.addEventListener('pointerenter', () => { list.classList.add('hold'); clearInterval(timer); if (n !== i) set(n); }));
  list.addEventListener('pointerleave', () => { list.classList.remove('hold'); run(); });
})();

// Projects: testimonials deal from a deck every 5 seconds. Hover holds; arrows and names jump.
(() => {
  const wrap = document.querySelector('[data-deck]');
  if (!wrap) return;
  const MS = 5000;
  const cards = [...wrap.querySelectorAll('.voice')], n = cards.length;
  const who = [...wrap.querySelectorAll('[data-deck-go]')];
  const count = document.querySelector('[data-deck-n]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 0, timer = 0, busy = false, live = false;
  wrap.style.setProperty('--deck-ms', MS + 'ms');
  const paint = () => {
    cards.forEach((c, i) => {
      const pos = (i - cur + n) % n;
      c.style.setProperty('--pos', pos);
      c.setAttribute('style', `--pos:${pos}`);
      c.toggleAttribute('aria-hidden', pos !== 0);
    });
    who.forEach((b, i) => { b.removeAttribute('aria-current'); if (i === cur) { void b.offsetWidth; b.setAttribute('aria-current', 'true'); } });
    if (count) count.textContent = String(cur + 1).padStart(2, '0');
  };
  const go = (k) => {
    if (busy || k === cur) return;
    const front = cards[cur];
    if (still) { cur = (k + n) % n; paint(); return; }
    busy = true;
    front.classList.add('out');
    setTimeout(() => { front.classList.remove('out'); cur = (k + n) % n; paint(); busy = false; }, 450);
  };
  const run = () => { clearInterval(timer); if (!still && live && !wrap.classList.contains('hold')) timer = setInterval(() => go(cur + 1), MS); };
  const restart = () => { run(); };
  document.querySelector('[data-deck-prev]')?.addEventListener('click', () => { go(cur - 1); restart(); });
  document.querySelector('[data-deck-next]')?.addEventListener('click', () => { go(cur + 1); restart(); });
  who.forEach((b, i) => b.addEventListener('click', () => { go(i); restart(); }));
  wrap.querySelector('.deck').addEventListener('pointerenter', () => { wrap.classList.add('hold'); clearInterval(timer); });
  wrap.querySelector('.deck').addEventListener('pointerleave', () => { wrap.classList.remove('hold'); run(); });
  new IntersectionObserver(([e]) => { live = e.isIntersecting; if (live) { paint(); run(); } else clearInterval(timer); }, { threshold: 0.3 }).observe(wrap);
  paint();
})();
