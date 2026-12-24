/* 다크 판타지 몬스터로 환생했다 — 움직임 (2판). 글과 그림 목록은 data.js */
(() => {
'use strict';
const D = window.DF, TAU = Math.PI * 2;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const P = (d, n) => `assets/img/${d}/${n}.webp`;
const RK = D.ranks.map(r => r.k), CH = Object.fromEntries(D.chars.map(c => [c.c, c]));
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
const SKIP = /[?&]skip\b/.test(location.search);
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28) ? a : b; };
const seen = (el, fn, o) => new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), o || { threshold: 0 }).observe(el);
const pips = (n, tot = 6) => Array.from({ length: tot }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('');

/* ── 소리: 효과음과 배경 소리를 모두 코드로 만든다 ── */
const A = { ctx: null, on: false, fx: true, bgm: true };
function actx() {
  if (A.ctx) return A.ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const c = A.ctx = new AC();
  A.out = c.createGain(); A.out.gain.value = .8; A.out.connect(c.destination);
  const len = c.sampleRate * 3, ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  A.rev = c.createConvolver(); A.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .5; A.rev.connect(rg); rg.connect(A.out);
  const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; A.noise = nb;
  return c;
}
const send = (v, rev) => { v.connect(A.out); if (rev) { const r = A.ctx.createGain(); r.gain.value = rev; v.connect(r); r.connect(A.rev); } };
function tone(f, t0, dur, { type = 'sine', g = .2, to = 0, rev = 0, a = .006 } = {}) {
  const c = A.ctx, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(g, t0 + a); v.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(v); send(v, rev); o.start(t0); o.stop(t0 + dur + .05);
}
function nz(t0, dur, { g = .2, f = 1000, q = 1, to = 0, rev = 0 } = {}) {
  const c = A.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), v = c.createGain(); s.buffer = A.noise; s.loop = true; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t0); if (to) fl.frequency.exponentialRampToValueAtTime(to, t0 + dur); fl.Q.value = q;
  v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(g, t0 + .008); v.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  s.connect(fl); fl.connect(v); send(v, rev); s.start(t0); s.stop(t0 + dur + .05);
}
const SFX = {
  tick: t => tone(1900, t, .05, { type: 'triangle', g: .03 }),
  click: t => { tone(150, t, .16, { g: .2, to: 60 }); nz(t, .05, { g: .07, f: 3000 }); },
  bite: t => { nz(t, .1, { g: .5, f: 2400, q: .7 }); tone(110, t, .26, { g: .4, to: 40 }); nz(t + .1, .22, { g: .25, f: 700, q: .8, to: 200, rev: .4 }); },
  slash: t => nz(t, .34, { g: .14, f: 5200, q: 1.2, to: 700, rev: .3 }),
  gene: t => [660, 880, 1320].forEach((f, i) => tone(f, t + i * .07, .5, { g: .06, rev: .5 })),
  sleep: t => { tone(98, t, 2.6, { g: .15, a: .7, rev: .5 }); tone(147, t, 2.6, { type: 'triangle', g: .05, a: .9, rev: .5 }); },
  evolve: t => { nz(t, 1.3, { g: .2, f: 300, q: .6, to: 6000, rev: .6 }); [196, 293.7, 392, 587.3].forEach((f, i) => tone(f, t + .12 * i, 2.2, { g: .09, rev: .7, a: .03 })); tone(55, t, 1.6, { g: .32, to: 30 }); },
  open: t => { tone(70, t, 1.9, { g: .42, to: 28, rev: .5 }); nz(t, 1.5, { g: .26, f: 200, q: .5, to: 3200, rev: .7 }); }
};
const play = n => { if (!A.on || !A.fx) return; try { SFX[n](A.ctx.currentTime + .01); } catch (e) {} };
function bgmStart() {
  const c = A.ctx; if (A.bg || !c) return;
  const g = A.bg = c.createGain(); g.gain.value = 0; g.connect(A.out); const r = c.createGain(); r.gain.value = .8; g.connect(r); r.connect(A.rev);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 330; lp.Q.value = .6; lp.connect(g);
  [[36.71, 'sawtooth', .15], [36.92, 'sawtooth', .11], [73.42, 'triangle', .15], [110, 'sine', .08], [55.1, 'sine', .18]].forEach(([f, ty, v]) => { const o = c.createOscillator(), og = c.createGain(); o.type = ty; o.frequency.value = f; og.gain.value = v; o.connect(og); og.connect(lp); o.start(); });
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .05; lg.gain.value = 130; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
  const w = c.createBufferSource(), wf = c.createBiquadFilter(), wg = c.createGain(); w.buffer = A.noise; w.loop = true; wf.type = 'bandpass'; wf.frequency.value = 520; wf.Q.value = .9; wg.gain.value = .045; w.connect(wf); wf.connect(wg); wg.connect(g);
  const wl = c.createOscillator(), wlg = c.createGain(); wl.frequency.value = .08; wlg.gain.value = 300; wl.connect(wlg); wlg.connect(wf.frequency); wl.start(); w.start();
  const sc = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 440];
  const bell = () => {
    if (A.bgm && !document.hidden) { const t = c.currentTime + .05, f = sc[Math.random() * sc.length | 0] * (Math.random() < .3 ? 2 : 1);
      [[1, .06], [2.01, .024], [2.76, .015], [5.4, .006]].forEach(([m, v]) => { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = f * m; og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(v, t + .01); og.gain.exponentialRampToValueAtTime(.0001, t + 5); o.connect(og); og.connect(g); o.start(t); o.stop(t + 5.2); }); }
    setTimeout(bell, 3500 + Math.random() * 6500);
  };
  const pad = () => {
    if (A.bgm && !document.hidden) { const t = c.currentTime + .05, base = [73.42, 87.31, 98, 65.41][Math.random() * 4 | 0];
      [1, 1.5, 2, 3].forEach((m, i) => { const o = c.createOscillator(), og = c.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = base * m * (1 + (Math.random() - .5) * .004); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.045 / (i + 1), t + 4); og.gain.linearRampToValueAtTime(0, t + 11); o.connect(og); og.connect(g); o.start(t); o.stop(t + 11.2); }); }
    setTimeout(pad, 9000 + Math.random() * 5000);
  };
  setTimeout(bell, 2500); pad();
  g.gain.linearRampToValueAtTime(A.bgm ? .5 : 0, c.currentTime + 4);
}
function audioOn() { if (A.on) return; const c = actx(); if (!c) return; if (c.resume) c.resume(); A.on = true; bgmStart(); }
function sound() {
  $$('#snd button').forEach(b => b.addEventListener('click', () => {
    audioOn(); const k = b.dataset.snd; A[k] = !A[k]; b.classList.toggle('off', !A[k]); $('b', b).textContent = A[k] ? '켬' : '끔';
    if (k === 'bgm' && A.bg) A.bg.gain.setTargetAtTime(A.bgm ? .5 : 0, A.ctx.currentTime, .5);
  }));
  let last = null;
  document.addEventListener('mouseover', e => { const t = e.target.closest('a,button,.land:not(.on),.card'); if (t === last) return; last = t; if (t) play('tick'); });
  document.addEventListener('click', e => { if (e.target.closest('a,button,.land,.card,[data-lb]')) play('click'); });
}

/* ── 이빨 고리 (입장 · 시작하기에서 같이 쓴다) ── */
function ring(x, cx, cy, r, n, len, rot, sh, far, band) {
  const g = x.createRadialGradient(cx, cy, r * .98, cx, cy, r * 1.5), C = (a, b, c2) => `rgb(${a * sh | 0},${b * sh | 0},${c2 * sh | 0})`;
  g.addColorStop(0, C(124, 24, 32)); g.addColorStop(.13, C(72, 11, 19)); g.addColorStop(1, C(15, 4, 7));
  x.fillStyle = g; x.beginPath();
  if (band) x.arc(cx, cy, r * band, 0, TAU); else x.rect(cx - far, cy - far, far * 2, far * 2);
  x.arc(cx, cy, r, 0, TAU, true); x.fill('evenodd');
  const wv = Math.PI / n * .6;
  for (let k = 0; k < n; k++) {
    const a = rot + k / n * TAU, l = len * (.74 + .26 * Math.abs(Math.sin(k * 1.7 + n))), m = r - l * .42, pt = (ang, rad) => [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad];
    const [b1x, b1y] = pt(a - wv, r * 1.03), [b2x, b2y] = pt(a + wv, r * 1.03), [tx, ty] = pt(a + .05, r - l), [c1x, c1y] = pt(a - wv * .9, m), [c2x, c2y] = pt(a + wv * .55, m), [bx, by] = pt(a, r);
    const gr = x.createLinearGradient(bx, by, tx, ty); gr.addColorStop(0, C(118, 86, 56)); gr.addColorStop(.3, C(214, 194, 152)); gr.addColorStop(1, C(255, 247, 224));
    x.fillStyle = gr; x.beginPath(); x.moveTo(b1x, b1y); x.quadraticCurveTo(c1x, c1y, tx, ty); x.quadraticCurveTo(c2x, c2y, b2x, b2y); x.closePath(); x.fill();
    const [s1x, s1y] = pt(a + wv * .1, m), [s2x, s2y] = pt(a + wv * .3, r * 1.03);
    x.fillStyle = 'rgba(46,18,10,.36)'; x.beginPath(); x.moveTo(b2x, b2y); x.quadraticCurveTo(c2x, c2y, tx, ty); x.quadraticCurveTo(s1x, s1y, s2x, s2y); x.closePath(); x.fill();
  }
  x.fillStyle = C(96, 16, 25); const br = r * Math.sin(Math.PI / n) * .6;
  for (let k = 0; k < n; k++) { const a = rot + (k + .5) / n * TAU; x.beginPath(); x.arc(cx + Math.cos(a) * r * 1.04, cy + Math.sin(a) * r * 1.04, br, 0, TAU); x.fill(); }
  x.strokeStyle = `rgba(255,160,140,${.1 * sh})`; x.lineWidth = Math.max(1, r * .012); x.lineCap = 'round';
  for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(cx, cy, r * 1.13, rot * .7 + k * 2.1, rot * .7 + k * 2.1 + .7); x.stroke(); }
}
const FR = [1, .78, .58, .4, .25], TN = [17, 14, 11, 9, 8];
function maw(x, W, H, cx, cy, R, t, o) {
  const n = o.rings || 5, far = Math.max(W, H) * 2, k = o.k == null ? 1 : o.k; let rin = 0;
  for (let i = n - 1; i >= 0; i--) {
    const d = i / (n - 1 || 1), sh = 1 - d * .66, r = R * FR[i] * k * (1 + .014 * Math.sin(t * 1.3 + i * 1.9));
    const ox = (o.px || 0) * R * .07 * (1 - d), oy = (o.py || 0) * R * .07 * (1 - d);
    ring(x, cx + ox, cy + oy, r, TN[i], r * (i ? .46 : .4), (i % 2 ? -1 : 1) * t * (.05 + .028 * i) + i * .7, sh, far, o.band && (i ? 1.42 : 1.16));
    if (i === n - 1) rin = r;
  }
  return rin;
}

/* ── 입장 ── */
function gate(done) {
  const box = $('#gate'), cv = $('#maw');
  if (RM || SKIP) { box.remove(); done(); addEventListener('pointerdown', audioOn, { once: true }); return; }
  const x = cv.getContext('2d'); let W, H, dpr, st = 0, sT = 0, px = 0, py = 0, tx = 0, ty = 0, fired = false;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr); };
  size(); addEventListener('resize', size);
  box.addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; });
  const draw = now => {
    const t = now / 1000, cx = W / 2, cy = H / 2, R = Math.hypot(W, H) * .43; px += (tx - px) * .06; py += (ty - py) * .06;
    let k = 1, th = .9, al = 1;
    if (st === 1) { const u = Math.min(1, (now - sT) / 190); k = 1 - .5 * u * u; if (u >= 1) { st = 2; sT = now; } }
    else if (st === 2) { k = .5; if (now - sT > 130) { st = 3; sT = now; } }
    else if (st === 3) { const u = Math.min(1, (now - sT) / 1250), e = u * u * u; k = .5 + e * 10; th = .9 * (1 - Math.min(1, u * 3)); al = 1 - Math.max(0, (u - .7) / .3);
      if (u > .12 && !fired) { fired = true; box.classList.add('go'); done(); }
      if (u >= 1) { box.remove(); return; } }
    x.clearRect(0, 0, W, H); x.globalAlpha = al;
    const rin = maw(x, W, H, cx, cy, R, t + (st ? (now - sT) / 300 : 0), { k, px: px * 2, py: py * 2 });
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rin * 1.02); g.addColorStop(0, `rgba(70,14,8,${th})`); g.addColorStop(.6, `rgba(24,5,6,${th})`); g.addColorStop(1, `rgba(8,2,4,${th})`);
    x.fillStyle = g; x.beginPath(); x.arc(cx + px * R * .02, cy + py * R * .02, rin * 1.01, 0, TAU); x.fill();
    if (!st) {                                   // 가운데 마름모: 누르는 자리
      const s = (11 + 2.4 * Math.sin(t * 2.6)) * dpr; x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4);
      x.shadowColor = '#ee6b2f'; x.shadowBlur = 26 * dpr; x.fillStyle = '#f6e6bb'; x.fillRect(-s / 2, -s / 2, s, s); x.shadowBlur = 0;
      for (let i = 0; i < 3; i++) { const u = (t * .45 + i / 3) % 1, q = s * (1.4 + u * 4.2); x.strokeStyle = `rgba(246,230,187,${(1 - u) * .5})`; x.lineWidth = dpr; x.strokeRect(-q / 2, -q / 2, q, q); }
      x.restore();
    }
    const v = x.createRadialGradient(cx, cy, Math.min(W, H) * .32, cx, cy, Math.hypot(W, H) * .56); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.82)');
    x.fillStyle = v; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  const go = () => { if (st) return; st = 1; sT = performance.now(); audioOn(); play('bite'); setTimeout(() => play('open'), 330); };
  box.addEventListener('click', go); box.addEventListener('wheel', go, { passive: true }); box.addEventListener('touchmove', go, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(); });
}

/* ── 떠오르는 불씨 ── */
function embers() {
  const cv = $('#embers'), x = cv.getContext('2d'); let W, H, ps = [], live = true; if (RM) return;
  const N = innerWidth < 760 ? 20 : 46, mk = y => ({ x: Math.random(), y: y == null ? 1.05 : y, s: .6 + Math.random() * 1.8, v: .018 + Math.random() * .05, w: Math.random() * TAU, a: .25 + Math.random() * .6 });
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  size(); addEventListener('resize', size); for (let i = 0; i < N; i++) ps.push(mk(Math.random()));
  document.addEventListener('visibilitychange', () => { live = !document.hidden; if (live) requestAnimationFrame(f); });
  let pt = 0; const f = now => { if (!live) return; const dt = Math.min(.05, (now - pt) / 1000 || 0); pt = now; x.clearRect(0, 0, W, H);
    ps.forEach((p, i) => { p.y -= p.v * dt; p.w += dt * 1.4; if (p.y < -.05) ps[i] = mk(); const px = p.x * W + Math.sin(p.w) * 22, py = p.y * H, fl = .6 + .4 * Math.sin(p.w * 5);
      x.fillStyle = `rgba(255,${150 + 60 * fl | 0},${80 * fl | 0},${p.a * fl})`; x.beginPath(); x.arc(px, py, p.s, 0, TAU); x.fill(); });
    requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

/* ── 따라다니는 마름모 ── */
function cursor() {
  if (!FINE || RM) return; const c = $('#cur'); let x = -99, y = -99, tx = -99, ty = -99, s = 1, ts = 1;
  addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; c.classList.add('show'); const hot = !!e.target.closest('a,button,.land:not(.on),.card,[data-lb],input'); c.classList.toggle('hot', hot); ts = hot ? 1.7 : 1; });
  document.addEventListener('pointerleave', () => c.classList.remove('show'));
  const f = () => { x += (tx - x) * .2; y += (ty - y) * .2; s += (ts - s) * .18; c.style.setProperty('--x', x + 'px'); c.style.setProperty('--y', y + 'px'); c.style.setProperty('--s', s); requestAnimationFrame(f); }; f();
}

/* ── 메인 ── */
let goChar = () => {};
function hero() {
  const sec = $('#hero'), bg = $('.hero-bg'), sl = $('.hero-sl'), cap = $('.hero-cap'), lad = $('.ladder'); let cur = -1, timer = 0, vis = true, started = false;
  let n = 0; $$('.hero-t b').forEach(b => { b.innerHTML = [...b.textContent].map(ch => `<span class="l" style="--i:${n++}">${ch}</span>`).join(''); });
  $('.hero-l').textContent = D.lead;
  const slides = D.hero.map(s => { const d = document.createElement('div'); d.className = 'hs' + (s.flip ? ' flip' : ''); d.innerHTML = '<i></i>'; d.firstChild.style.backgroundImage = `url(${P(...s.img.split('/'))})`; bg.insertBefore(d, sl); return d; });
  const place = () => { const va = sec.clientWidth / sec.clientHeight, mob = innerWidth < 760;
    D.hero.forEach((s, i) => { const f = Math.min(1, va / s.ar); let t = mob ? .5 : .72; if (s.flip) t = 1 - t; const px = f >= 1 ? 50 : Math.max(0, Math.min(1, (s.p - t * f) / (1 - f))) * 100; slides[i].firstChild.style.backgroundPosition = `${px.toFixed(1)}% ${s.y || 50}%`; }); };
  place(); addEventListener('resize', place);
  lad.innerHTML = RK.map((k, r) => `<li data-r="${r}"><b>${k}</b><span class="avs">${D.chars.filter(c => c.r === r).map(c => `<a href="#cast" data-c="${c.c}" title="${c.name}"><img src="${P('av', c.c)}" alt="${c.name}"></a>`).join('')}</span></li>`).join('');
  const show = (i, snd) => {
    if (i === cur) return; const prev = slides[cur], s = D.hero[i], d = slides[i]; cur = i;
    d.classList.remove('on'); d.classList.add('in'); const fi = d.firstChild; fi.style.animation = 'none'; void fi.offsetWidth; fi.style.animation = '';
    setTimeout(() => { if (prev && prev !== d) prev.classList.remove('on', 'in'); if (cur === i) { d.classList.remove('in'); d.classList.add('on'); } }, 1300);
    sl.classList.remove('go'); void sl.offsetWidth; sl.classList.add('go'); if (snd) play('slash');
    cap.innerHTML = `<small>${s.sub}</small><b>${s.name}</b><em>${RK[s.r]}</em>`; cap.dataset.c = s.c || ''; cap.style.cursor = s.c ? 'pointer' : ''; cap.classList.remove('ch'); void cap.offsetWidth; cap.classList.add('ch');
    $$('li', lad).forEach(li => { const r = +li.dataset.r; li.classList.toggle('on', r === s.r); li.classList.toggle('past', r < s.r); });
  };
  const next = () => { clearTimeout(timer); timer = setTimeout(() => { if (vis && !document.hidden) show((cur + 1) % slides.length, false); next(); }, 5600); };
  show(0);
  lad.addEventListener('click', e => { const a = e.target.closest('a[data-c]'); if (a) { e.preventDefault(); goChar(a.dataset.c); return; } const li = e.target.closest('li'); if (!li) return; const i = D.hero.findIndex(s => s.r === +li.dataset.r); if (i >= 0) { show(i, true); next(); } });
  cap.addEventListener('click', () => { if (cap.dataset.c) goChar(cap.dataset.c); });
  seen(sec, v => { vis = v; });
  return () => { if (!started) { started = true; next(); } };
}

/* ── 흐르는 띠 · 작품 소개 ── */
function about() {
  const one = RK.map(k => `<span>${k}</span><i></i>`).join(''); $('.band div').innerHTML = one.repeat(6);
  $('.tri').innerHTML = D.tri.map(t => `<article class="tp"><img src="${P(...t.img.split('/'))}" alt="" loading="lazy" style="object-position:${t.pos}"><div class="tp-in"><h3>${t.k}</h3><p>${t.t}</p></div></article>`).join('');
  const box = $('.facts'); box.innerHTML = D.facts.map(([n, k, d], i) => `<div class="fact" data-rv style="--d:${i * .1}s"><b data-n="${n}">0</b><span>${k}</span><small>${d}</small></div>`).join('');
  let done = false; seen(box, v => { if (!v || done) return; done = true; $$('b', box).forEach(b => { const n = +b.dataset.n, t0 = performance.now(); const f = now => { const u = Math.min(1, (now - t0) / 1500); b.textContent = Math.round(n * (1 - Math.pow(1 - u, 3))); if (u < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); }, { threshold: .3 });
}

/* ── 포식과 진화 ── */
function evo() {
  const box = $('.evo'), art = $('.bd-art'), img = $('.bd-img'), fl = $('.fl'), sp = $('.bd-sp'), rk = $('.bd-rk'), genes = $('.genes'), msg = $('.bd-msg'), prey = $('.prey'), win = $('.win'), E = D.evo;
  art.style.setProperty('--pit', `url(${new URL(P('ml', E.bg), location.href).href})`);
  let S; const ph = p => { box.dataset.ph = p; };
  const head = () => { sp.textContent = S.sp; rk.innerHTML = `격 <b>${RK[S.rank]}</b>${pips(S.rank + 1)}<span>진화 ${S.stage}차</span>`; };
  const idle = () => { win.innerHTML = '<p class="win-k">진화창</p><p class="idle"><b></b>먹이를 하나 고르면<br>진화창이 뜹니다.</p>'; };
  const stageUI = () => { const st = E.stages[S.stage]; prey.innerHTML = `<h3>먹이 · ${st.place}</h3><div class="prey-l">${st.prey.map(([n, g, d], i) => `<button class="pr" data-i="${i}"><img src="${P('m', n)}" alt="" loading="lazy"><span><b>${D.mon[n]}</b><em>「${g}」</em> ${d}</span></button>`).join('')}</div>`; idle(); ph('eat'); };
  const reset = () => { S = { stage: 0, rank: 0, sp: E.start, genes: [] }; genes.innerHTML = ''; img.classList.remove('on'); img.removeAttribute('src'); art.classList.remove('has', 'grow'); head(); msg.textContent = `${E.stages[0].place}입니다. 아직 종 이름이 없습니다. 먹이를 하나 고르세요.`; stageUI(); };
  prey.addEventListener('click', e => {
    const b = e.target.closest('.pr'); if (!b || box.dataset.ph !== 'eat') return; const st = E.stages[S.stage], [n, g] = st.prey[+b.dataset.i];
    b.classList.add('eaten'); play('bite'); ph('chew'); S.genes.push(g);
    setTimeout(() => { const c = document.createElement('span'); c.className = 'gene'; c.textContent = `「${g}」`; genes.appendChild(c); play('gene'); art.classList.add('grow'); art.style.setProperty('--g', S.genes.length);
      msg.textContent = `${D.mon[n]}${josa(D.mon[n], '을', '를')} 먹었습니다. 「${g}」${josa(g, '이', '가')} 몸에 남았습니다. 진화창에서 갈래를 고르세요.`; }, 420);
    setTimeout(() => { ph('choose'); win.innerHTML = `<h3>진화 · ${S.stage + 1}차</h3>${st.paths.map(([pn, name, d], i) => `<button class="br" data-n="${pn}" data-name="${name}" style="--i:${i}"><img src="${P('m', pn)}" alt=""><span><b>${name}</b><small>${d}</small></span></button>`).join('')}<div class="free"><input type="text" maxlength="14" placeholder="그 밖 — 원하는 종을 직접 적습니다" aria-label="종 이름"><button>확인</button></div><p class="note">종 이름과 인자는 이 페이지에서만 쓰는 예시입니다.</p>`; }, 1050);
  });
  const pick = (name, n) => {
    if (box.dataset.ph !== 'choose') return; const st = E.stages[S.stage]; ph('sleep'); play('sleep');
    win.innerHTML = `<p class="win-k">진화창</p><p class="slp"><b>${name}</b>고치 속에서 몸이 바뀌고 있습니다.</p>`; msg.textContent = '잠이 옵니다. 자는 동안은 무방비입니다.';
    setTimeout(() => {
      S.stage++; S.rank = st.rank; S.sp = name; play('evolve'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
      if (n) { img.classList.remove('on'); img.src = P('ml', n); void img.offsetWidth; img.classList.add('on'); art.classList.add('has'); } else { img.classList.remove('on'); art.classList.remove('has'); }
      head(); msg.textContent = st.after;
      if (S.stage < E.stages.length) stageUI();
      else { ph('done'); prey.innerHTML = ''; win.innerHTML = `<p class="win-k">진화창</p><p class="end">${E.end}</p><button class="again">처음부터 다시</button>`; }
    }, 2900);
  };
  win.addEventListener('click', e => {
    const b = e.target.closest('.br'); if (b) return pick(b.dataset.name, +b.dataset.n);
    if (e.target.closest('.again')) return reset();
    if (e.target.closest('.free button')) { const v = $('.free input', win).value.trim(); if (v) pick(v, 0); else $('.free input', win).focus(); }
  });
  win.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.free input')) { const v = e.target.value.trim(); if (v) pick(v, 0); } });
  reset();
}

/* ── 등장인물 ── */
function cast() {
  const box = $('.cast'), card = $('.card'), strip = $('.strip'), pn = $('.pn'), ro = $('.roster'); let cur = -1;
  ro.innerHTML = RK.map((k, r) => { const cs = D.chars.map((c, i) => [c, i]).filter(([c]) => c.r === r); return cs.length ? `<div class="rg" data-k="${k}" style="--n:${cs.length}">${cs.map(([c, i]) => `<button class="rt" data-i="${i}" style="--c:${c.col}" aria-label="${c.name}"><img src="${P('av', c.c)}" alt="" loading="lazy"><span>${c.name}</span></button>`).join('')}</div>` : ''; }).join('');
  const flip = (c, f) => { const v = f ? c.b : c.a; $$('.flip-t button', pn).forEach((b, i) => b.classList.toggle('on', i === f)); $('.flip-v', pn).innerHTML = `<img src="${P('w', v[0])}" alt="" data-lb="w:${v[0]}" data-cap="${c.name} · ${v[1]}"><p>${v[2]}</p>`; };
  const show = (i, user) => {
    if (i === cur) return; cur = i; const c = D.chars[i]; box.style.setProperty('--c', c.col);
    card.innerHTML = `<img class="art" src="${P('c', c.c)}" alt="${c.name}"><img class="deco" src="${P('d', c.c)}" alt=""><i class="glare"></i>`; card.dataset.lb = 'card:' + c.c; card.dataset.cap = `${c.name} · ${c.title}`;
    card.classList.remove('sw'); void card.offsetWidth; card.classList.add('sw');
    strip.innerHTML = c.strip.map(([im, lb], k) => `<button data-lb="w:${im}" data-cap="${c.name} · ${lb}" style="--i:${k}"><img src="${P('ws', im)}" alt="" loading="lazy"><span>${lb}</span></button>`).join('');
    pn.innerHTML = `<p class="who" style="--i:0">${c.kind === 'm' ? '이 격의 마물' : '이 격에 오르면 찾아오는 사람'}</p><h3 style="--i:1">${c.name}<small>${c.title}</small></h3><div class="rkb" style="--i:2"><b>${RK[c.r]}</b>${pips(c.r + 1)}</div><p class="meta" style="--i:3">${c.meta.map(m => `<span>${m}</span>`).join('')}</p><p class="one" style="--i:4">${c.one}</p><p class="say" style="--i:5"><b>${c.name}</b>"${c.say}"</p><p class="give" style="--i:6"><b>${c.give[0]}</b>${c.give[1]}</p><div class="flip" style="--i:7"><div class="flip-t"><button data-f="0">${c.a[1]}</button><button data-f="1">${c.b[1]}</button></div><div class="flip-v"></div></div>`;
    flip(c, 0); $$('.rt', ro).forEach(b => b.classList.toggle('on', +b.dataset.i === i)); if (user) play('slash');
  };
  ro.addEventListener('click', e => { const b = e.target.closest('.rt'); if (b) show(+b.dataset.i, true); });
  pn.addEventListener('click', e => { const b = e.target.closest('.flip-t button'); if (b) flip(D.chars[cur], +b.dataset.f); });
  if (FINE && !RM) {
    card.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height; card.style.setProperty('--ry', ((u - .5) * 7).toFixed(2) + 'deg'); card.style.setProperty('--rx', ((.5 - v) * 5).toFixed(2) + 'deg'); card.style.setProperty('--gx', (u * 100).toFixed(0) + '%'); card.style.setProperty('--gy', (v * 100).toFixed(0) + '%'); });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--ry', '0deg'); card.style.setProperty('--rx', '0deg'); card.style.setProperty('--gy', '-20%'); });
  }
  goChar = code => { const i = D.chars.findIndex(c => c.c === code); if (i < 0) return; show(i, true); $('#cast').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); };
  show(0);
}

/* ── 격과 야생 마물 ── */
function tower() {
  const box = $('.tower'), by = RK.map(() => []);
  D.lands.forEach(l => l.mons.forEach((arr, r) => arr.forEach(n => by[r].push({ src: P('ml', n), th: P('m', n), name: D.mon[n], sub: l.short, cap: `${D.mon[n]} · ${RK[r]} · ${l.name}` }))));
  const top = D.chars.filter(c => c.r === RK.length - 1);
  top.forEach(c => [c.a, c.b].concat(c.strip.map(s => [s[0], s[1]])).forEach(v => by[RK.length - 1].push({ src: P('w', v[0]), th: P('ws', v[0]), name: c.name, sub: v[1], cap: `${c.name} · ${v[1]}` })));
  box.innerHTML = RK.map((k, r) => r).reverse().map(r => { const rk = D.ranks[r], cs = D.chars.filter(c => c.r === r), it = by[r];
    const one = it.map((m, i) => `<button class="mo" data-i="${i}"><img src="${m.th}" alt="${m.name}" loading="lazy"><span>${m.name}</span><small>${m.sub}</small></button>`).join('');
    return `<div class="tr" data-r="${r}"><div class="tr-h"><b>${RK[r]}${rk.sub ? `<small>${rk.sub}</small>` : ''}</b><p>${rk.eye}</p><div class="tr-av">${cs.map(c => `<a href="#cast" data-c="${c.c}" style="--c:${c.col}"><img src="${P('av', c.c)}" alt="" loading="lazy">${c.name}</a>`).join('')}</div></div><div class="mqw"><div class="mq" style="--t:${Math.max(40, it.length * 4.6)}s">${one}${one}</div></div></div>`; }).join('');
  box.addEventListener('click', e => { const a = e.target.closest('a[data-c]'); if (a) { e.preventDefault(); return goChar(a.dataset.c); } const m = e.target.closest('.mo'); if (m) openLB(by[+m.closest('.tr').dataset.r], +m.dataset.i); });
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { threshold: .35 }); $$('.tr', box).forEach(t => io.observe(t));
}

/* ── 땅 ── */
function lands() {
  const box = $('.lands');
  box.innerHTML = D.lands.map((l, i) => { const o = l.owner && CH[l.owner], lord = l.mons[4][0], rest = l.mons.slice(0, 4).flat();
    return `<article class="land${i ? '' : ' on'}" data-lbg style="--c:${o ? o.col : 'var(--gold)'}"><img class="bg" src="${P('ml', lord)}" alt="" loading="lazy"><p class="lbl">${l.short}<small>${o ? o.name : '주인 없음'}</small></p><div class="in"><h3>${l.name}</h3><p class="own">${o ? `<img src="${P('av', o.c)}" alt=""><span><a href="#cast" data-c="${o.c}">${o.name}</a>의 영역 · ${o.title}</span>` : '주인 없는 땅 · 버러지들의 바닥'}</p><p class="txt">${l.text}</p><div class="lord"><button data-lb="m:${lord}" data-cap="${D.mon[lord]} · 군주 · ${l.name}"><img src="${P('m', lord)}" alt="" loading="lazy"></button><p><em>이 땅의 군주</em><b>${D.mon[lord]}</b>${l.lord}</p></div><div class="lm">${rest.map((n, k) => `<button data-lb="m:${n}" data-cap="${D.mon[n]} · ${l.name}" style="--i:${k}"><img src="${P('m', n)}" alt="" loading="lazy"><span>${D.mon[n]}</span></button>`).join('')}</div></div></article>`; }).join('');
  box.addEventListener('click', e => { const a = e.target.closest('a[data-c]'); if (a) { e.preventDefault(); return goChar(a.dataset.c); } const l = e.target.closest('.land'); if (!l || l.classList.contains('on')) return; $$('.land', box).forEach(q => q.classList.toggle('on', q === l)); play('slash'); });
}

/* ── 첫 장면 ── */
function scene() {
  const tabs = $('.tabs'), box = $('.chat');
  const moon = '<svg class="ic" viewBox="0 0 16 16"><path d="M11.6 10.9A5.7 5.7 0 0 1 6.1 2.2a6 6 0 1 0 7.6 7.4 5.5 5.5 0 0 1-2.1 1.3z"/></svg>', glass = '<svg class="ic" viewBox="0 0 16 16"><path d="M4 2h8M4 14h8M5 2c0 4 6 4 6 6s-6 2-6 6M11 2c0 4-6 4-6 6s6 2 6 6"/></svg>';
  const thumb = s => { const im = s.log.find(l => l[0] === 'i')[1]; return im[0] === 'c' ? P('av', im[1]) : P(im[0] === 'ml' ? 'm' : 'ws', im[1]); };
  tabs.innerHTML = D.scenes.map((s, i) => `<button role="tab" data-i="${i}"><img src="${thumb(s)}" alt="" loading="lazy">${s.k}</button>`).join('');
  const show = i => {
    const s = D.scenes[i], f = s.info; let n = 0; $$('button', tabs).forEach((b, k) => b.classList.toggle('on', k === i));
    const log = s.log.map(([t, v]) => t === 'n' ? `<p class="n" style="--i:${n++}">${v}</p>` : t === 's' ? `<p class="s" style="--i:${n++}"><b>${v[0]}</b>"${v[1]}"</p>`
      : `<figure style="--i:${n++}" data-lb="${v[0] === 'ml' ? 'm' : v[0] === 'c' ? 'card' : v[0]}:${v[1]}"><img loading="lazy" src="${P(v[0], v[1])}" alt="">${v[0] === 'c' ? `<img class="dc" loading="lazy" src="${P('d', v[1])}" alt="">` : ''}</figure>`).join('');
    box.innerHTML = `<div class="chat-h"><i></i><b>${D.title}</b><span>시작 상황 · ${s.k}<br>${s.sub}</span></div><div class="log" data-lbg>${log}<div class="info" style="--i:${n}"><p>${moon} ${f.when} ${glass}1</p><p>${f.me}</p><p>인자 │ ─</p><p class="gap"></p>${f.who ? `<p>${f.who} <span class="lv">${'◆'.repeat(f.lv)}${'◇'.repeat(5 - f.lv)}</span></p><p class="mind">└ ${f.mind}</p>` : '<p>─</p>'}<p class="gap"></p><p>이명 없음 · 모름</p></div></div>`;
  };
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
  show(0);
}

/* ── 시작하기 ── */
function start() {
  $('.guide').innerHTML = D.guide.map(([t, d], i) => `<div class="gd" data-rv style="--d:${i * .1}s"><b>${t}</b><p>${d}</p></div>`).join('');
  $('.cta-n').textContent = D.startNote;
  const c = $('.cta-w canvas'), x = c.getContext('2d'), W = c.width; let live = false;
  const f = now => { if (!live) return; x.clearRect(0, 0, W, W); maw(x, W, W, W / 2, W / 2, W * .44, now / 1000, { rings: 2, band: true });
    const g = x.createRadialGradient(W / 2, W / 2, W * .1, W / 2, W / 2, W * .25); g.addColorStop(0, 'rgba(7,6,10,1)'); g.addColorStop(.7, 'rgba(7,6,10,.94)'); g.addColorStop(1, 'rgba(7,6,10,0)'); x.fillStyle = g; x.fillRect(0, 0, W, W); requestAnimationFrame(f); };
  seen(c, on => { const was = live; live = on; if (live && !was) requestAnimationFrame(f); });
  if (RM) { live = true; f(0); live = false; }
  const toast = $('#toast'); let tt;
  $$('[data-crack]').forEach(a => { if (D.crack && D.crack !== '#') { a.href = D.crack; a.target = '_blank'; a.rel = 'noopener'; } else a.addEventListener('click', e => { e.preventDefault(); toast.textContent = D.crackSoon; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2600); }); });
}

/* ── 크게 보기 ── */
const lb = $('#lb'), lbImg = $('#lb img'), lbDeco = $('#lb .lb-d'), lbCap = $('#lb figcaption'), lbS = $('#lb .lb-s'); let LB = [], li = 0;
function lbShow() { const it = LB[li]; lbImg.src = it.src; lb.classList.toggle('wd', !!it.deco); if (it.deco) lbDeco.src = it.deco; lbCap.textContent = it.cap || ''; lbImg.onload = () => { lbS.scrollLeft = (lbS.scrollWidth - lbS.clientWidth) / 2; }; }
function openLB(list, i) { LB = list; li = i; lb.classList.toggle('one', list.length < 2); lbShow(); lb.classList.add('on'); lb.setAttribute('aria-hidden', 'false'); }
const closeLB = () => { lb.classList.remove('on'); lb.setAttribute('aria-hidden', 'true'); };
const lbItem = e => { const [d, n] = e.dataset.lb.split(':'); return { src: d === 'm' ? P('ml', n) : d === 'card' ? P('c', n) : P(d, n), deco: d === 'card' ? P('d', n) : '', cap: e.dataset.cap || '' }; };
document.addEventListener('click', e => { const t = e.target.closest('[data-lb]'); if (!t) return; const g = t.closest('[data-lbg]'), all = g ? $$('[data-lb]', g) : [t]; openLB(all.map(lbItem), all.indexOf(t)); });
lb.addEventListener('click', e => { if (e.target.closest('.pv')) { li = (li + LB.length - 1) % LB.length; lbShow(); } else if (e.target.closest('.nx')) { li = (li + 1) % LB.length; lbShow(); } else if (!e.target.closest('.lb-s') || e.target.closest('.x')) closeLB(); });
addEventListener('keydown', e => { if (!lb.classList.contains('on')) return; if (e.key === 'Escape') closeLB(); if (e.key === 'ArrowLeft') $('#lb .pv').click(); if (e.key === 'ArrowRight') $('#lb .nx').click(); });

/* ── 스크롤에 따라 바뀌는 것 ── */
function scrolls() {
  const top = $('#top'), links = $$('#top nav a'), secs = links.map(a => $(a.getAttribute('href'))), ghs = $$('.gh'); let tick = false;
  const run = () => { tick = false; const y = scrollY, h = document.documentElement.scrollHeight - innerHeight, vh = innerHeight;
    top.style.setProperty('--p', h > 0 ? (y / h).toFixed(4) : 0); top.classList.toggle('solid', y > vh * .5);
    let on = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * .45) on = i; }); links.forEach((a, i) => a.classList.toggle('on', i === on));
    if (!RM) ghs.forEach((g, i) => { const r = g.parentElement.getBoundingClientRect(); if (r.bottom > -200 && r.top < vh + 200) g.style.setProperty('--gx', ((r.top - vh * .5) * (i % 2 ? .12 : -.12)).toFixed(1) + 'px'); }); };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true }); addEventListener('resize', run); run();
}

/* ── 시작 ── */
const startHero = hero(); about(); evo(); cast(); tower(); lands(); scene(); start(); sound(); cursor(); scrolls();
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
$$('[data-rv]').forEach(e => io.observe(e));
gate(() => { document.body.classList.remove('lock'); document.body.classList.add('on'); embers(); startHero(); });
})();
