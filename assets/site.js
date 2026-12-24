/* 다크 판타지 몬스터로 환생했다 — 움직임 (3판). 글과 그림 목록은 data.js */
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
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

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
  document.addEventListener('mouseover', e => { const t = e.target.closest('a,button,.card'); if (t === last) return; last = t; if (t) play('tick'); });
  document.addEventListener('click', e => { if (e.target.closest('a,button,.card,[data-lb]') && !e.target.closest('.hero-open,.ladder')) play('click'); });
}

/* ── 이빨 한 줄 (메인의 위아래 턱 · 맨 아래 시작하기에서 같이 쓴다) ──
   W 너비에 n개, 길이 L. off 는 반 칸 어긋남(아래턱), dir 은 1 아래로 · -1 위로. 송곳니 자리(양쪽 1/5 지점)가 가장 길다. */
function teeth(W, n, L, off, dir) {
  const p = W / n, f = v => v.toFixed(1); let d = '';
  for (let i = -1; i <= n; i++) {
    const cx = (i + off + .5) * p, u = cx / W, can = Math.exp(-Math.pow((Math.abs(u - .5) - .31) / .055, 2));
    const k = .46 + .2 * Math.abs(Math.sin(i * 2.31 + off * 4 + 1)) + .34 * can, h = L * k * dir, w = p * (.27 + .1 * k), b = (u < .5 ? 1 : -1) * p * .07 * (.4 + k);
    d += `M${f(cx - w)} 0C${f(cx - w * .92)} ${f(h * .42)} ${f(cx - w * .2 + b)} ${f(h * .7)} ${f(cx + b)} ${f(h)}C${f(cx + w * .34 + b)} ${f(h * .66)} ${f(cx + w * .96)} ${f(h * .4)} ${f(cx + w)} 0Z`;
  }
  return d;
}
const toothCount = w => Math.max(6, Math.min(17, Math.round(w / 94)));

/* ── 떠다니는 재 ── */
function dust() {
  const cv = $('#dust'), x = cv.getContext('2d'); let W, H, ps = [], live = true; if (RM) return;
  const N = innerWidth < 760 ? 14 : 34, mk = y => ({ x: Math.random(), y: y == null ? 1.05 : y, s: .5 + Math.random() * 1.4, v: .012 + Math.random() * .03, w: Math.random() * TAU, a: .12 + Math.random() * .34 });
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  size(); addEventListener('resize', size); for (let i = 0; i < N; i++) ps.push(mk(Math.random()));
  document.addEventListener('visibilitychange', () => { live = !document.hidden; if (live) requestAnimationFrame(f); });
  let pt = 0; const f = now => { if (!live) return; const dt = Math.min(.05, (now - pt) / 1000 || 0); pt = now; x.clearRect(0, 0, W, H);
    ps.forEach((p, i) => { p.y -= p.v * dt; p.w += dt * .9; if (p.y < -.05) ps[i] = mk(); x.fillStyle = `rgba(233,226,208,${p.a * (.6 + .4 * Math.sin(p.w * 3))})`; x.beginPath(); x.arc(p.x * W + Math.sin(p.w) * 26, p.y * H, p.s, 0, TAU); x.fill(); });
    requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

/* ── 따라다니는 마름모 ── */
function cursor() {
  if (!FINE || RM) return; const c = $('#cur'); let x = -99, y = -99, tx = -99, ty = -99, s = 1, ts = 1;
  addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; c.classList.add('show'); const hot = !!e.target.closest('a,button,.card,[data-lb],input'); c.classList.toggle('hot', hot); ts = hot ? 1.7 : 1; });
  document.addEventListener('pointerleave', () => c.classList.remove('show'));
  const f = () => { x += (tx - x) * .2; y += (ty - y) * .2; s += (ts - s) * .18; c.style.setProperty('--x', x + 'px'); c.style.setProperty('--y', y + 'px'); c.style.setProperty('--s', s); requestAnimationFrame(f); }; f();
}

/* ── 메인 ──
   위아래 턱(이빨)이 처음에는 다물려 있다. 누르면 벌어지면서 그림이 드러나고, 인물이 바뀔 때마다 한 번 물었다가 다시 벌어진다. */
let goChar = () => {};
function hero(done) {
  const sec = $('#hero'), bg = $('.hero-bg'), cap = $('.hero-cap'), lad = $('.ladder'), svg = $('.jaws'), ju = $('.ju'), jl = $('.jl'), openB = $('.hero-open');
  const S = D.hero.map(h => ({ ...h, ch: CH[h.c] })), AR = 1856 / 1280;
  let n = 0; $$('.hero-t b').forEach(b => { const k = +b.dataset.s || 99; b.innerHTML = [...b.textContent].map((ch, j) => `<span class="l${j >= k ? ' s' : ''}" style="--i:${n++}">${ch}</span>`).join(''); });
  $('.hero-l').textContent = D.lead;
  const slides = S.map((s, i) => { const d = document.createElement('div'); d.className = 'hs'; const im = new Image(); im.alt = ''; im.decoding = 'async'; if (i) im.dataset.src = P('h', s.c); else im.src = P('h', s.c); d.appendChild(im); bg.appendChild(d); return d; });
  const groups = []; S.forEach((s, i) => { let g = groups.find(q => q.r === s.ch.r); if (!g) groups.push(g = { r: s.ch.r, it: [] }); g.it.push(i); });
  lad.innerHTML = groups.map(g => `<li data-r="${g.r}"><small>${RK[g.r]}</small><span>${g.it.map(i => `<button data-i="${i}" style="--c:${S[i].ch.col}" aria-label="${S[i].ch.name}"><img src="${P('av', S[i].c)}" alt=""></button>`).join('')}</span></li>`).join('');

  let W = 0, H = 0, top = 58, bot = 66, L = 80, Lc = 200, jt = 0, anim = 0, cur = -1, busy = false, opened = false, vis = true, timer = 0;
  /* 다물면 이빨이 길어지고(Lc), 벌어지면 테두리 길이(L)로 줄어든다 */
  const setJaw = t => { jt = t; const Le = L + (Lc - L) * Math.pow(1 - clamp(t), 1.6), k = (Le / L).toFixed(3), yU = (H / 2 - Le * .47) + (top - (H / 2 - Le * .47)) * t, yL = (H / 2 + Le * .47) + (H - bot - (H / 2 + Le * .47)) * t; ju.setAttribute('transform', `translate(0 ${yU.toFixed(1)}) scale(1 ${k})`); jl.setAttribute('transform', `translate(0 ${yL.toFixed(1)}) scale(1 ${k})`); };
  const tween = (to, ms, ease, end) => { cancelAnimationFrame(anim); const from = jt, t0 = performance.now(); const f = now => { const u = Math.min(1, (now - t0) / ms); setJaw(from + (to - from) * ease(u)); if (u < 1) anim = requestAnimationFrame(f); else if (end) end(); }; anim = requestAnimationFrame(f); };
  const outBack = u => 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2), inCubic = u => u * u * u;
  const place = () => {
    W = sec.clientWidth; H = sec.clientHeight; const mob = W < 760;
    top = mob ? 50 : 58; bot = mob ? 78 : 68; L = Math.round(clamp(Math.min(H * .105, W * .13), 50, 108)); Lc = Math.round(clamp(Math.min(H * .27, W * .38), 120, 260));
    const nT = toothCount(W); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    $('path', ju).setAttribute('d', teeth(W, nT, L, 0, 1)); $('path', jl).setAttribute('d', teeth(W, nT, L, .5, -1));
    const ru = $('rect', ju), rl = $('rect', jl); ru.setAttribute('x', -20); ru.setAttribute('y', -3000); ru.setAttribute('width', W + 40); ru.setAttribute('height', 3000.8); rl.setAttribute('x', -20); rl.setAttribute('y', -.8); rl.setAttribute('width', W + 40); rl.setAttribute('height', 3000);
    sec.style.setProperty('--gt', top + 'px'); sec.style.setProperty('--gb', bot + 'px'); sec.style.setProperty('--tl', L + 'px'); sec.style.setProperty('--lc', Lc + 'px');
    const va = W / (H - top - bot + 24);
    S.forEach((s, i) => { const fx = s.ch.fx / 100, fy = s.ch.fy / 100; let ox = 50, oy = 50;
      if (va < AR) { const f = va / AR, t = mob ? .5 : s.side === 'l' ? .7 : .3; ox = clamp((fx - t * f) / (1 - f)) * 100; }
      else if (va > AR) { const f = AR / va; oy = clamp((fy - .34 * f) / (1 - f)) * 100; }
      const im = slides[i].firstChild; im.style.objectPosition = `${ox.toFixed(1)}% ${oy.toFixed(1)}%`; im.style.transformOrigin = `${s.ch.fx}% ${s.ch.fy}%`; });
    setJaw(jt);
  };
  const apply = i => {
    cur = i; const s = S[i], c = s.ch; slides.forEach((d, k) => { d.classList.toggle('on', k === i); if (k === i) { const im = d.firstChild; if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } im.style.animation = 'none'; void im.offsetWidth; im.style.animation = ''; } });
    sec.dataset.side = s.side; sec.style.setProperty('--c', c.col);
    cap.innerHTML = `<small><i></i>${RK[c.r]} · ${c.meta[0]}</small><img src="${P('n', c.c)}" alt="${c.name}"><q>${c.say}</q>`; cap.dataset.c = c.c;
    $$('button', lad).forEach((b, k) => b.classList.toggle('on', k === i)); $$('li', lad).forEach(li => li.classList.toggle('on', +li.dataset.r === c.r));
  };
  const show = (i, user) => {
    if (i === cur || busy || !opened) return; busy = true;
    if (RM) { apply(i); busy = false; return; }
    tween(0, 240, inCubic, () => { if (user) play('bite'); sec.classList.add('hit'); apply(i); setTimeout(() => { sec.classList.remove('hit'); tween(1, 820, outBack, () => { busy = false; }); }, 120); });
  };
  const next = () => { clearTimeout(timer); timer = setTimeout(() => { if (vis && !document.hidden && scrollY < H * .4) show((cur + 1) % S.length, false); next(); }, 7600); };
  place(); addEventListener('resize', place); apply(0);
  lad.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { show(+b.dataset.i, true); next(); } });
  cap.addEventListener('click', () => goChar(cap.dataset.c));
  seen(sec, v => { vis = v; });
  if (FINE && !RM) { let px = 0, py = 0, tx = 0, ty = 0, on = false; sec.addEventListener('pointermove', e => { tx = e.clientX / W - .5; ty = e.clientY / H - .5; if (!on) { on = true; const f = () => { px += (tx - px) * .08; py += (ty - py) * .08; sec.style.setProperty('--px', px.toFixed(3)); sec.style.setProperty('--py', py.toFixed(3)); if (Math.abs(tx - px) + Math.abs(ty - py) > .002) requestAnimationFrame(f); else on = false; }; requestAnimationFrame(f); } }); }

  const after = () => { opened = true; done(); next(); setTimeout(() => slides.forEach(d => { const im = d.firstChild; if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } }), 1800); };
  if (RM || SKIP) { sec.classList.remove('shut'); sec.classList.add('open'); setJaw(1); openB.remove(); after(); addEventListener('pointerdown', audioOn, { once: true }); return; }
  /* 다문 동안: 숨 쉬듯 아주 조금 벌어졌다 닫힌다 */
  const breathe = now => { if (opened) return; setJaw(.004 + .004 * Math.sin(now / 700)); requestAnimationFrame(breathe); }; requestAnimationFrame(breathe);
  openB.addEventListener('pointermove', e => { sec.style.setProperty('--mx', (e.clientX / W * 100).toFixed(1) + '%'); sec.style.setProperty('--ex', (e.clientX / W * 2 - 1).toFixed(2)); sec.style.setProperty('--ey', (e.clientY / H * 2 - 1).toFixed(2)); });
  const open = () => {
    if (opened) return; audioOn(); play('open'); sec.classList.remove('shut'); sec.classList.add('open'); openB.remove();
    tween(1, 1500, u => { const e = 1 - Math.pow(1 - u, 4); return e + .05 * Math.sin(u * Math.PI) * (1 - u); }); after();
  };
  openB.addEventListener('click', open); sec.addEventListener('wheel', open, { passive: true }); sec.addEventListener('touchmove', open, { passive: true });
  addEventListener('keydown', e => { if (!opened && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); } });
}

/* ── 흐르는 띠 · 작품 소개 ── */
function about() {
  const one = RK.map(k => `<span>${k}</span><i></i>`).join(''); $('.band div').innerHTML = one.repeat(6);
  $('.strips').innerHTML = D.strips.map(s => `<article class="st ${s.side}" data-rv><img src="${P(...s.img.split('/'))}" alt="" loading="lazy"><div class="st-in"><p class="st-en">${s.en}</p><h3>${s.k}</h3><p>${s.t}</p></div></article>`).join('');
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
  box.innerHTML = `<div class="ld-nav">${D.lands.map((l, i) => { const o = l.owner && CH[l.owner]; return `<button class="ld-t" data-i="${i}" style="--c:${o ? o.col : '#8d8779'}"><b>${l.short}</b><small>${o ? o.name : '주인 없음'}</small></button>`; }).join('')}</div><div class="ld-v" data-lbg></div>`;
  const view = $('.ld-v', box); let cur = -1;
  const show = (i, user) => {
    if (i === cur) return; cur = i; const l = D.lands[i], o = l.owner && CH[l.owner], lord = l.mons[4][0], rest = l.mons.slice(0, 4).flat();
    $$('.ld-t', box).forEach((b, k) => b.classList.toggle('on', k === i)); view.style.setProperty('--c', o ? o.col : '#8d8779');
    view.innerHTML = `<button class="ld-art" data-lb="m:${lord}" data-cap="${D.mon[lord]} · 군주 · ${l.name}"><img src="${P('ml', lord)}" alt="${D.mon[lord]}"><span><em>이 땅의 군주</em><b>${D.mon[lord]}</b>${l.lord}</span></button>
      <div class="ld-b"><h3>${l.name}</h3><p class="own">${o ? `<img src="${P('av', o.c)}" alt=""><span><a href="#cast" data-c="${o.c}">${o.name}</a>의 영역 · ${o.title}</span>` : '<span>주인 없는 땅 · 버러지들의 바닥</span>'}</p><p class="txt">${l.text}</p></div>
      <div class="lm">${rest.map((n, k) => `<button data-lb="m:${n}" data-cap="${D.mon[n]} · ${l.name}" style="--i:${k}"><img src="${P('m', n)}" alt="" loading="lazy"><span>${D.mon[n]}</span></button>`).join('')}</div>`;
    view.classList.remove('sw'); void view.offsetWidth; view.classList.add('sw'); if (user) play('slash');
  };
  box.addEventListener('click', e => { const a = e.target.closest('a[data-c]'); if (a) { e.preventDefault(); return goChar(a.dataset.c); } const b = e.target.closest('.ld-t'); if (b) show(+b.dataset.i, true); });
  show(0);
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
  $('.guide').innerHTML = D.guide.map(([t, d], i) => `<div class="gd" data-rv style="--d:${i * .08}s"><b>${t}</b><p>${d}</p></div>`).join('');
  $('.cta-n').textContent = D.startNote;
  const cw = $('.cta-w'), cj = () => { const w = cw.clientWidth, n = toothCount(w), L = Math.round(clamp(w * .13, 50, 108)); $$('.cj', cw).forEach((s, k) => { s.setAttribute('viewBox', `0 ${k ? -L : 0} ${w} ${L}`); s.style.height = L + 'px'; $('path', s).setAttribute('d', teeth(w, n, L, k ? .5 : 0, k ? -1 : 1)); }); };
  cj(); addEventListener('resize', cj); seen(cw, v => cw.classList.toggle('in', v), { threshold: .35 });
  const toast = $('#toast'); let tt;
  $$('[data-crack]').forEach(a => { if (D.crack && D.crack !== '#') { a.href = D.crack; a.target = '_blank'; a.rel = 'noopener'; } else a.addEventListener('click', e => { e.preventDefault(); toast.textContent = D.crackSoon; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2600); }); });
}

/* ── 크게 보기 ── */
const lb = $('#lb'), lbImg = $('#lb img'), lbDeco = $('#lb .lb-d'), lbCap = $('#lb figcaption'), lbS = $('#lb .lb-s'); let LB = [], li = 0;
function lbShow() { const it = LB[li]; lb.classList.remove('zm'); lbImg.src = it.src; lb.classList.toggle('wd', !!it.deco); if (it.deco) lbDeco.src = it.deco; lbCap.textContent = it.cap || ''; lbImg.onload = () => { lbS.scrollLeft = (lbS.scrollWidth - lbS.clientWidth) / 2; }; }
function openLB(list, i) { LB = list; li = i; lb.classList.toggle('one', list.length < 2); lbShow(); lb.classList.add('on'); lb.setAttribute('aria-hidden', 'false'); }
const closeLB = () => { lb.classList.remove('on'); lb.setAttribute('aria-hidden', 'true'); };
const lbItem = e => { const [d, n] = e.dataset.lb.split(':'); return { src: d === 'm' ? P('ml', n) : d === 'card' ? P('c', n) : P(d, n), deco: d === 'card' ? P('d', n) : '', cap: e.dataset.cap || '' }; };
document.addEventListener('click', e => { const t = e.target.closest('[data-lb]'); if (!t) return; const g = t.closest('[data-lbg]'), all = g ? $$('[data-lb]', g) : [t]; openLB(all.map(lbItem), all.indexOf(t)); });
lb.addEventListener('click', e => { if (e.target.closest('.pv')) { li = (li + LB.length - 1) % LB.length; lbShow(); } else if (e.target.closest('.nx')) { li = (li + 1) % LB.length; lbShow(); } else if (!e.target.closest('.lb-s') || e.target.closest('.x')) closeLB(); else if (innerWidth <= 760) { lb.classList.toggle('zm'); lbS.scrollLeft = (lbS.scrollWidth - lbS.clientWidth) / 2; } });
addEventListener('keydown', e => { if (!lb.classList.contains('on')) return; if (e.key === 'Escape') closeLB(); if (e.key === 'ArrowLeft') $('#lb .pv').click(); if (e.key === 'ArrowRight') $('#lb .nx').click(); });

/* ── 스크롤에 따라 바뀌는 것 ── */
function scrolls() {
  const top = $('#top'), links = $$('#top nav a'), secs = links.map(a => $(a.getAttribute('href'))); let tick = false;
  const run = () => { tick = false; const y = scrollY, h = document.documentElement.scrollHeight - innerHeight, vh = innerHeight;
    top.style.setProperty('--p', h > 0 ? (y / h).toFixed(4) : 0); top.classList.toggle('solid', y > vh - 90);
    let on = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * .45) on = i; }); links.forEach((a, i) => a.classList.toggle('on', i === on)); };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true }); addEventListener('resize', run); run();
}

/* ── 시작 ── */
about(); evo(); cast(); tower(); lands(); scene(); start(); sound(); cursor(); scrolls();
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
$$('[data-rv]').forEach(e => io.observe(e));
hero(() => { document.body.classList.remove('lock'); document.body.classList.add('on'); dust(); });
})();
