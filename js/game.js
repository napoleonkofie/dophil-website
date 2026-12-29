/* Beat the Rain: a daily roofing game.
   Drop each sheet from the hoist onto the next bay of the roof before the storm arrives.
   Every calendar day gets a new roof (profile, colour, bays, speed, wind), the same for everyone.
   Progress is kept in localStorage "dophil.rain": best score per day, best ever, play streak. */
(() => {
  'use strict';
  const stage = document.getElementById('rainStage');
  if (!stage) return;
  const cvs = stage.querySelector('canvas');
  const ctx = cvs.getContext('2d');
  const $ = (s, r = document) => r.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = 800, H = 520;                       // logical canvas size

  /* ---------- Today's roof (same for every visitor on a given day) ---------- */
  const now = new Date();
  const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const dayNo = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 0, 1)) / 864e5) + 1;
  const seedOf = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = ((a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(seedOf('dophil-rain-' + dayKey));
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const COLOURS = { 'Wine Red': '#6A1F2A', 'Deep Ocean': '#1F3B57', 'Coffee Brown': '#5B3A29', 'Cottage Green': '#2E5B3E', 'Brick Red': '#9B3D2C', 'Leasen Green': '#3F7D4A', 'Iron Grey': '#5D6366', 'Sky Blue': '#6A97BF', 'Charcoal': '#2F3235', 'Terracotta': '#9A4A2E' };
  const profile = pick(['Selflock', 'MSL', 'Standing Seam', 'IBR', 'Ecophil Tile']);
  const colourName = profile === 'Ecophil Tile' ? pick(['Terracotta', 'Brick Red']) : pick(Object.keys(COLOURS).filter((c) => c !== 'Terracotta'));
  const colour = COLOURS[colourName];
  const DAY = {
    bays: 7 + Math.floor(rng() * 4),            // 7–10 sheets
    speed: 0.85 + rng() * 0.45,                 // hoist sweeps per second (radians scale below)
    wind: rng() * 0.22,                         // sideways gust strength
    time: 0,                                    // set below from bays
  };
  DAY.time = Math.round(10 + DAY.bays * 2.3);   // seconds until the rain arrives

  /* ---------- Saved progress ---------- */
  const KEY = 'dophil.rain';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage blocked */ } };
  let saved = load();
  const yesterday = (() => { const d = new Date(now); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
  const streakNow = () => (saved.lastDay === dayKey || saved.lastDay === yesterday ? saved.streak || 0 : 0);

  /* ---------- Geometry: a gable roof seen from the front, split into bays ---------- */
  const EAVE = { y: 300, x0: 130, x1: 670 }, RIDGE = { y: 168, x0: 236, x1: 564 };
  const toRidge = (x) => RIDGE.x0 + (x - EAVE.x0) * (RIDGE.x1 - RIDGE.x0) / (EAVE.x1 - EAVE.x0);
  const bayW = (EAVE.x1 - EAVE.x0) / DAY.bays;
  const bayCentre = (i) => EAVE.x0 + bayW * (i + 0.5);
  const HOIST_Y = 110;                           // below the score bar

  /* ---------- Game state ---------- */
  let st, raf = 0, last = 0;
  const reset = () => {
    st = {
      mode: 'intro', t: 0, left: DAY.time, placed: [], falling: null, lost: [], score: 0, streak: 0, perfects: 0, misses: 0,
      phase: rng() * 500, speed: DAY.speed, rain: [], cloudX: W + 160, flash: 0, result: null, msg: '',
    };
  };
  reset();

  // The hoist travels at a steady speed from one end of the roof to the other and back.
  const hoistX = () => {
    const x0 = EAVE.x0 - 10, span = EAVE.x1 - EAVE.x0 + 20;
    const m = ((st.phase % (2 * span)) + 2 * span) % (2 * span);
    const gust = DAY.wind * Math.sin(st.t * 0.9) * 40;
    return x0 + (m < span ? m : 2 * span - m) + gust;
  };

  /* ---------- Drawing ---------- */
  const shade = (hx, k) => {
    const n = parseInt(hx.slice(1), 16);
    const f = (c) => Math.max(0, Math.min(255, Math.round(c * k)));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  };
  const bayPoly = (i) => {
    const a = EAVE.x0 + bayW * i, b = a + bayW;
    return [[a, EAVE.y], [b, EAVE.y], [toRidge(b), RIDGE.y], [toRidge(a), RIDGE.y]];
  };
  const fillPoly = (pts, style) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = style; ctx.fill(); };

  const drawSheet = (pts, alpha = 1) => {
    ctx.save(); ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(0, RIDGE.y, 0, EAVE.y);
    g.addColorStop(0, shade(colour, 1.18)); g.addColorStop(1, shade(colour, 0.9));
    fillPoly(pts, g);
    // profile detail
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
    ctx.strokeStyle = shade(colour, 0.62); ctx.lineWidth = 1.4;
    const [[bx0], [bx1], [tx1], [tx0]] = pts;
    if (profile === 'Ecophil Tile') {
      for (let k = 1; k < 7; k++) {
        const y = RIDGE.y + (EAVE.y - RIDGE.y) * k / 7;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
    } else {
      const ribs = profile === 'IBR' ? 3 : profile === 'MSL' ? 1 : 2;
      for (let k = 1; k <= ribs; k++) {
        const f = k / (ribs + 1);
        ctx.beginPath(); ctx.moveTo(bx0 + (bx1 - bx0) * f, EAVE.y); ctx.lineTo(tx0 + (tx1 - tx0) * f, RIDGE.y); ctx.stroke();
      }
    }
    // seam
    ctx.strokeStyle = shade(colour, 0.45); ctx.lineWidth = profile === 'Standing Seam' ? 3 : 1.6;
    ctx.beginPath(); ctx.moveTo(bx1, EAVE.y); ctx.lineTo(tx1, RIDGE.y); ctx.stroke();
    ctx.restore();
  };

  const drawScene = () => {
    const storm = Math.min(1, Math.max(0, 1 - st.left / DAY.time) * 1.1);
    // sky darkens as the storm comes
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, mix('#C4DDE3', '#4A5A63', storm)); sky.addColorStop(0.8, mix('#EEF4EF', '#8A979B', storm));
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    if (st.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${st.flash})`; ctx.fillRect(0, 0, W, H); }
    // sun fades
    ctx.fillStyle = `rgba(252,231,168,${0.9 * (1 - storm)})`; ctx.beginPath(); ctx.arc(110, 90, 34, 0, 7); ctx.fill();
    // ground
    ctx.fillStyle = mix('#C6D5BD', '#8FA287', storm); ctx.fillRect(0, 440, W, H - 440);
    // tree
    ctx.fillStyle = '#5A4636'; ctx.fillRect(718, 350, 9, 92);
    ctx.fillStyle = mix('#4E7A52', '#3B5A3E', storm); ctx.beginPath(); ctx.arc(722, 330, 46, 0, 7); ctx.fill();
    // walls, windows, door
    ctx.fillStyle = '#F1ECE1'; ctx.fillRect(160, 300, 480, 142);
    ctx.fillStyle = '#4F6B71'; ctx.fillRect(196, 338, 88, 70); ctx.fillRect(516, 338, 88, 70);
    ctx.fillStyle = '#5B3F2E'; ctx.fillRect(372, 350, 56, 92);
    if (st.result === 'win') { ctx.fillStyle = 'rgba(255,214,120,.55)'; ctx.fillRect(196, 338, 88, 70); ctx.fillRect(516, 338, 88, 70); }
    // trusses where the roof is still open
    ctx.strokeStyle = '#5FB3C4'; ctx.lineWidth = 3;
    for (let i = 0; i <= DAY.bays; i++) {
      const x = EAVE.x0 + bayW * i;
      ctx.beginPath(); ctx.moveTo(x, EAVE.y); ctx.lineTo(toRidge(x), RIDGE.y); ctx.stroke();
    }
    for (let k = 0; k <= 3; k++) {
      const y = RIDGE.y + (EAVE.y - RIDGE.y) * k / 3;
      const x0 = EAVE.x0 + (RIDGE.x0 - EAVE.x0) * (1 - k / 3), x1 = EAVE.x1 - (EAVE.x1 - RIDGE.x1) * (1 - k / 3);
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    }
    // the next bay to fill glows
    if (st.mode === 'play' && st.placed.length < DAY.bays) {
      ctx.save(); ctx.globalAlpha = 0.25 + 0.15 * Math.sin(st.t * 6);
      fillPoly(bayPoly(st.placed.length), '#D9F8CE'); ctx.restore();
    }
    // placed sheets
    st.placed.forEach((p, i) => drawSheet(bayPoly(i)));
    // ridge cap once complete
    if (st.placed.length === DAY.bays) { ctx.fillStyle = shade(colour, 0.6); ctx.fillRect(RIDGE.x0 - 6, RIDGE.y - 7, RIDGE.x1 - RIDGE.x0 + 12, 8); }
    // fascia
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(EAVE.x0 - 6, EAVE.y, EAVE.x1 - EAVE.x0 + 12, 6);
    // sheets that missed, sliding off
    st.lost.forEach((s) => { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r); ctx.globalAlpha = s.a; ctx.fillStyle = shade(colour, 1.05); ctx.fillRect(-bayW * 0.4, -38, bayW * 0.8, 76); ctx.restore(); });
    // hoist rail, trolley, rope and the carried sheet
    if (st.mode === 'play' || st.mode === 'intro') {
      ctx.fillStyle = '#2B3532'; ctx.fillRect(60, HOIST_Y - 34, W - 120, 6);
      const hx = st.falling ? st.falling.fromX : hoistX();
      ctx.fillStyle = '#F2C14E'; ctx.fillRect(hx - 16, HOIST_Y - 40, 32, 14);
      if (!st.falling && st.placed.length < DAY.bays) {
        ctx.strokeStyle = '#2B3532'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx, HOIST_Y - 26); ctx.lineTo(hx, HOIST_Y - 6); ctx.stroke();
        const g = ctx.createLinearGradient(hx - bayW * 0.4, 0, hx + bayW * 0.4, 0);
        g.addColorStop(0, shade(colour, 0.95)); g.addColorStop(0.5, shade(colour, 1.25)); g.addColorStop(1, shade(colour, 0.95));
        ctx.fillStyle = g; ctx.fillRect(hx - bayW * 0.4, HOIST_Y - 6, bayW * 0.8, 46);
      }
    }
    // a sheet on its way down
    if (st.falling) {
      const f = st.falling, k = easeIn(Math.min(1, f.t / f.dur));
      if (f.ok) {
        const target = bayPoly(f.bay);
        const from = [[f.fromX - bayW * 0.4, HOIST_Y + 40], [f.fromX + bayW * 0.4, HOIST_Y + 40], [f.fromX + bayW * 0.4, HOIST_Y - 6], [f.fromX - bayW * 0.4, HOIST_Y - 6]];
        drawSheet(from.map(([x, y], i) => [x + (target[i][0] - x) * k, y + (target[i][1] - y) * k]));
      } else {
        ctx.fillStyle = shade(colour, 1.05); ctx.fillRect(f.fromX - bayW * 0.4, HOIST_Y - 6 + k * 200, bayW * 0.8, 46);
      }
    }
    // storm cloud
    drawCloud(st.cloudX, 70, storm);
    // rain
    ctx.strokeStyle = 'rgba(190,215,235,.85)'; ctx.lineWidth = 1.6;
    st.rain.forEach((d) => { ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3, d.y + 14); ctx.stroke(); });
    // puddle inside when it leaks
    if (st.result === 'lose') { ctx.fillStyle = 'rgba(110,160,200,.55)'; ctx.beginPath(); ctx.ellipse(400, 438, 150 * Math.min(1, st.leakT), 6, 0, 0, 7); ctx.fill(); }
  };
  const drawCloud = (x, y, storm) => {
    ctx.fillStyle = mix('#8C98A0', '#4B565D', storm);
    [[0, 0, 46], [44, -16, 52], [96, 0, 44], [40, 16, 46], [-36, 14, 34], [128, 18, 32]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); });
  };
  const mix = (a, b, k) => {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
    return `rgb(${c(16)},${c(8)},${c(0)})`;
  };
  const easeIn = (x) => x * x;

  /* ---------- Update ---------- */
  const hud = { score: $('#rainScore'), bays: $('#rainBays'), bar: $('#rainBar'), live: $('#rainLive') };
  const say = (m) => { if (hud.live) hud.live.textContent = m; };
  const paintHud = () => {
    hud.score.textContent = st.score.toLocaleString('en-GB');
    hud.bays.textContent = `${st.placed.length} / ${DAY.bays}`;
    hud.bar.style.transform = `scaleX(${Math.max(0, st.left / DAY.time)})`;
  };

  const step = (dt) => {
    st.t += dt;
    st.flash = Math.max(0, st.flash - dt * 2.5);
    if (st.mode === 'play') {
      st.phase += dt * st.speed * 240;   // pixels per second
      st.left = Math.max(0, st.left - dt);
      st.cloudX = 330 + (W + 160 - 330) * (st.left / DAY.time);
      if (st.left <= 0) finish(false);
    }
    if (st.mode === 'intro') st.phase += dt * 140;
    if (st.mode === 'end' && st.result === 'win' && st.cloudX > 330) st.cloudX = Math.max(330, st.cloudX - dt * 900);
    // falling sheet
    if (st.falling) {
      const f = st.falling; f.t += dt;
      if (f.t >= f.dur) {
        if (f.ok) { st.placed.push(1); if (st.placed.length === DAY.bays) finish(true); }
        else st.lost.push({ x: f.fromX, y: HOIST_Y + 230, r: 0, vr: (Math.random() - 0.5) * 6, vx: (f.fromX < 400 ? -1 : 1) * 160, vy: 60, a: 1 });
        st.falling = null;
      }
    }
    st.lost.forEach((s) => { s.x += s.vx * dt; s.vy += 600 * dt; s.y += s.vy * dt; s.r += s.vr * dt; if (s.y > 420) { s.y = 420; s.vy *= -0.3; s.vx *= 0.6; } s.a = Math.max(0, s.a - dt * 0.35); });
    st.lost = st.lost.filter((s) => s.a > 0);
    // rain: starts once the cloud is overhead
    const raining = st.mode === 'end' || st.left < 1.2;
    if (raining && !reduced) {
      for (let i = 0; i < 9; i++) st.rain.push({ x: 160 + Math.random() * 620, y: 90 + Math.random() * 20, vy: 620 + Math.random() * 200 });
    }
    st.rain.forEach((d) => {
      d.y += d.vy * dt; d.x -= 30 * dt;
      // the roof keeps it out where a sheet is laid
      if (d.y > RIDGE.y && d.y < EAVE.y && d.x > EAVE.x0 && d.x < EAVE.x1) {
        const k = (d.y - RIDGE.y) / (EAVE.y - RIDGE.y);
        const xa = RIDGE.x0 + (EAVE.x0 - RIDGE.x0) * k, xb = RIDGE.x1 + (EAVE.x1 - RIDGE.x1) * k;
        if (d.x > xa && d.x < xb) {
          const bay = Math.floor(((d.x - xa) / (xb - xa)) * DAY.bays);
          if (bay < st.placed.length) { d.dead = true; }
        }
      }
      if (d.y > 440) d.dead = true;
    });
    st.rain = st.rain.filter((d) => !d.dead).slice(-500);
    if (st.result === 'lose') st.leakT = Math.min(1, (st.leakT || 0) + dt * 0.5);
  };

  const drop = () => {
    if (st.mode !== 'play' || st.falling || st.placed.length >= DAY.bays) return;
    const x = hoistX(), bay = st.placed.length, off = Math.abs(x - bayCentre(bay));
    const ok = off < bayW * 0.6, perfect = off < bayW * 0.15;
    st.falling = { fromX: x, bay, ok, t: 0, dur: ok ? 0.32 : 0.55 };
    if (ok) {
      st.streak = perfect ? st.streak + 1 : 0;
      const pts = 100 + (perfect ? 50 + 25 * (st.streak - 1) : 0);
      st.score += pts; if (perfect) st.perfects++;
      st.speed *= 1.05;
      pop(perfect ? `Perfect +${pts}` : `+${pts}`, perfect);
      say(perfect ? `Perfect. Sheet ${bay + 1} of ${DAY.bays} laid.` : `Sheet ${bay + 1} of ${DAY.bays} laid.`);
    } else {
      st.streak = 0; st.misses++; st.left = Math.max(0, st.left - 1);
      pop('Missed! −1s', false, true);
      say('Missed. The sheet slid off. You lost a second.');
    }
    paintHud();
  };

  const popEl = $('#rainPop');
  const pop = (txt, good, bad) => {
    if (!popEl) return;
    popEl.textContent = txt; popEl.className = 'rain__pop' + (good ? ' is-good' : '') + (bad ? ' is-bad' : '');
    void popEl.offsetWidth; popEl.classList.add('show');
  };

  /* ---------- Start and finish ---------- */
  const panels = { intro: $('#rainIntro'), end: $('#rainEnd') };
  const start = () => {
    reset(); st.mode = 'play';
    panels.intro.hidden = true; panels.end.hidden = true;
    stage.focus({ preventScroll: true });
    paintHud(); say(`Go. Lay ${DAY.bays} sheets before the rain.`);
  };
  const finish = (won) => {
    if (st.mode === 'end') return;
    st.mode = 'end'; st.result = won ? 'win' : 'lose'; st.flash = 0.8;
    const bonus = won ? Math.round(st.left * 40) : 0;
    st.score += bonus;
    // progress
    saved = load();
    const streak = saved.lastDay === dayKey ? saved.streak || 1 : (saved.lastDay === yesterday ? (saved.streak || 0) + 1 : 1);
    const dayBest = saved.day === dayKey ? Math.max(saved.dayBest || 0, st.score) : st.score;
    const newBest = st.score > (saved.best || 0);
    saved = { ...saved, lastDay: dayKey, streak, day: dayKey, dayBest, best: Math.max(saved.best || 0, st.score), played: (saved.played || 0) + 1 };
    save(saved);
    paintHud();
    setTimeout(() => showEnd(won, bonus, newBest), won ? 900 : 1500);
  };

  const showEnd = (won, bonus, newBest) => {
    const e = panels.end;
    $('[data-r="title"]', e).textContent = won ? 'Dry as a bone.' : 'Leak! The rain got in.';
    $('[data-r="text"]', e).textContent = won
      ? `You roofed the house with ${Math.round(st.left)}s to spare${st.perfects ? ` and ${st.perfects} perfect drop${st.perfects > 1 ? 's' : ''}` : ''}.`
      : `${st.placed.length} of ${DAY.bays} sheets laid. A real Dophil team would have finished.`;
    $('[data-r="score"]', e).textContent = st.score.toLocaleString('en-GB');
    $('[data-r="best"]', e).textContent = (saved.dayBest || st.score).toLocaleString('en-GB');
    $('[data-r="streak"]', e).textContent = `${saved.streak} day${saved.streak === 1 ? '' : 's'}`;
    $('[data-r="new"]', e).hidden = !newBest;
    const beat = +new URLSearchParams(location.search).get('beat');
    const vs = $('[data-r="vs"]', e);
    if (beat) { vs.hidden = false; vs.textContent = st.score > beat ? `You beat your friend's ${beat.toLocaleString('en-GB')}.` : `Your friend's score: ${beat.toLocaleString('en-GB')}. Try again?`; }
    const url = `${location.origin}${location.pathname}?beat=${st.score}`;
    const msg = `I ${won ? 'kept my house dry' : 'tried to beat the rain'} in Dophil's Beat the Rain (day ${dayNo}) with ${st.score.toLocaleString('en-GB')} points. Can you beat me? ${url}`;
    $('[data-r="share"]', e).href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    e.hidden = false;
    $('[data-r="again"]', e).focus({ preventScroll: true });
    say(`${won ? 'You beat the rain.' : 'The rain got in.'} Score ${st.score}.`);
  };

  /* ---------- Intro details ---------- */
  $('#rainDay').textContent = `Day ${dayNo}`;
  $('#rainRoof').textContent = `${profile} · ${colourName}`;
  $('#rainSwatch').style.background = colour;
  $('#rainSheets').textContent = DAY.bays;
  $('#rainTime').textContent = `${DAY.time}s`;
  const s0 = streakNow();
  if (s0) $('#rainStreak').textContent = `Streak: ${s0} day${s0 === 1 ? '' : 's'}${saved.day === dayKey ? ` · Today's best ${(saved.dayBest || 0).toLocaleString('en-GB')}` : ''}`;
  const beat0 = +new URLSearchParams(location.search).get('beat');
  if (beat0) { const b = $('#rainBeat'); b.hidden = false; b.textContent = `A friend scored ${beat0.toLocaleString('en-GB')} today. Beat it.`; }

  /* ---------- Input ---------- */
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button, a')) return; if (st.mode === 'play') { e.preventDefault(); drop(); } });
  stage.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && st.mode === 'play') { e.preventDefault(); drop(); }
  });
  document.querySelectorAll('[data-r="play"], [data-r="again"]').forEach((b) => b.addEventListener('click', start));

  /* ---------- Canvas sizing + loop ---------- */
  const fit = () => {
    const r = stage.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    cvs.width = Math.round(r.width * dpr); cvs.height = Math.round(r.width * H / W * dpr);
    ctx.setTransform(cvs.width / W, 0, 0, cvs.height / H, 0, 0);
  };
  addEventListener('resize', fit); fit();
  const loop = (t) => {
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    step(dt); drawScene();
    raf = requestAnimationFrame(loop);
  };
  // Pause drawing when the game is off screen.
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !raf) { last = 0; raf = requestAnimationFrame(loop); }
    else if (!en.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; }
  }).observe(stage);
  paintHud();
})();
