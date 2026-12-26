/* 다크 판타지의 몬스터로 전생했다 — 움직임 (4판). 글과 그림 목록은 data.js */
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

/* ── 소리: 효과음은 코드로 만들고, 음악은 주제곡 음원을 튼다 ── */
const A = { ctx: null, on: false, fx: true };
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
  /* 입이 벌어질 때: 목 깊은 데서 올라오는 으르렁 + 숨 + 바닥 울림 */
  roar: t => {
    const c = A.ctx, o = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), v = c.createGain(), lf = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(74, t); o.frequency.exponentialRampToValueAtTime(38, t + 1.7); o2.frequency.setValueAtTime(111.5, t); o2.frequency.exponentialRampToValueAtTime(52, t + 1.7);
    lp.type = 'lowpass'; lp.Q.value = 5; lp.frequency.setValueAtTime(240, t); lp.frequency.exponentialRampToValueAtTime(1500, t + .35); lp.frequency.exponentialRampToValueAtTime(170, t + 1.8);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.42, t + .12); v.gain.exponentialRampToValueAtTime(.0001, t + 1.9);
    lf.frequency.value = 27; lg.gain.value = .24; lf.connect(lg); lg.connect(v.gain);
    o.connect(lp); o2.connect(lp); lp.connect(v); send(v, .6); [o, o2, lf].forEach(n => { n.start(t); n.stop(t + 2); });
    nz(t, 1.5, { g: .24, f: 420, q: .6, to: 2600, rev: .7 }); tone(52, t, 1.2, { g: .4, to: 26 });
  }
};
const play = n => { if (!A.on || !A.fx) return; try { SFX[n](A.ctx.currentTime + .01); } catch (e) {} };
function audioOn() { if (A.on) return; const c = actx(); if (!c) return; if (c.resume) c.resume(); A.on = true; }

/* ── 음악: 주제곡. 들어올 때 첫 곡이 나오고, 한 곡이 끝나면 다음 곡으로 넘어간다 ──
   MU.want 는 「지금 틀어 달라는 상태」, MU.off 는 「유저가 직접 껐다」. 화면 쪽은 MU.ui 에 넣은 함수로 소식을 받는다. */
const MU = { el: null, i: 0, want: false, off: false, ui: [], vol: .8, fd: 0, k: 0 };
const musTell = ev => MU.ui.forEach(f => f(ev));
function mus() {
  if (MU.el) return MU.el;
  const a = MU.el = new Audio(); a.preload = 'none';
  a.addEventListener('ended', () => musGo((MU.i + 1) % D.music.length, true));
  a.addEventListener('loadedmetadata', () => musTell('meta'));
  return a;
}
function musFade(to, ms, end) {
  const a = mus(), from = a.volume, t0 = performance.now(); cancelAnimationFrame(MU.fd);
  const f = now => { const u = Math.min(1, (now - t0) / ms); try { a.volume = clamp(from + (to - from) * u); } catch (e) {} if (u < 1) MU.fd = requestAnimationFrame(f); else if (end) end(); };
  MU.fd = requestAnimationFrame(f);
}
function musGo(i, go) { const a = mus(); if (MU.i !== i || !a.getAttribute('src')) { MU.i = i; a.src = D.music[i].src; } musTell('track'); if (go) musPlay(); }
function musPlay() {
  const a = mus(); if (!a.getAttribute('src')) a.src = D.music[MU.i].src;
  if (a.paused) { try { a.volume = 0; } catch (e) {} }
  MU.want = true; const k = ++MU.k, p = a.play(); musFade(MU.vol, 1600); musTell('play');
  /* 누른 적 없이는 소리를 못 내는 브라우저: 다음에 화면을 누를 때 다시 튼다 */
  if (p && p.catch) p.catch(e => { if (k !== MU.k || (e && e.name === 'AbortError')) return; /* 곡을 바꾸느라 끊긴 것은 막힌 게 아니다 */ MU.want = false; musTell('pause'); addEventListener('pointerdown', () => { if (!MU.want && !MU.off) musPlay(); }, { once: true }); });
}
function musPause() { MU.k++; MU.want = false; MU.off = true; musFade(0, 300, () => { if (!MU.want) mus().pause(); }); musTell('pause'); }
const musToggle = () => { audioOn(); if (MU.want) musPause(); else { MU.off = false; musPlay(); } };

function sound() {
  const fb = $('#snd [data-snd=fx]'), mb = $('#snd [data-snd=bgm]');
  fb.addEventListener('click', () => { audioOn(); A.fx = !A.fx; fb.classList.toggle('off', !A.fx); $('b', fb).textContent = A.fx ? '켬' : '끔'; });
  mb.addEventListener('click', musToggle);
  MU.ui.push(() => { mb.classList.toggle('off', !MU.want); $('b', mb).textContent = MU.want ? '켬' : '끔'; $('em', mb).textContent = MU.want ? D.music[MU.i].title : ''; });
  let last = null;
  document.addEventListener('mouseover', e => { const t = e.target.closest('a,button,.card'); if (t === last) return; last = t; if (t) play('tick'); });
  document.addEventListener('click', e => { if (e.target.closest('a,button,.card,[data-lb]') && !e.target.closest('.hero-open,.ladder')) play('click'); });
}

/* ── 턱 한 줄 (메인의 위아래 턱 · 맨 아래 시작하기에서 같이 쓴다) ──
   W 너비에 n개, 길이 L. off 는 반 칸 어긋남(아래턱), dir 은 1 아래로 · -1 위로. 송곳니 자리(양쪽 1/5 지점)가 가장 길다.
   C 는 입꼬리가 올라가는 만큼(다문 입이 웃는 꼴로 휜다). full 이면 입장 화면에서만 쓰는 선까지 만든다.
   tt 이빨 / lip 입술 바깥의 얼굴 / sh 이빨 앞면의 윤기 / gm 잇몸 / ge 잇몸 끝선 / ll 입술 선 */
function jaw(W, n, L, off, dir, C = 0, full = false, ext = 8) {
  const p = W / n, f = v => v.toFixed(1), yo = x => -C * Math.pow((x / W - .5) * 2, 2), pap = L * .16 * dir, cr = L * .03 * dir, e = ext * dir; let tt = '', sh = '', ge = '';
  for (let i = -1; i <= n; i++) {
    const cx = (i + off + .5) * p, u = cx / W, can = Math.exp(-Math.pow((Math.abs(u - .5) - .31) / .055, 2));
    const k = .46 + .2 * Math.abs(Math.sin(i * 2.31 + off * 4 + 1)) + .34 * can, h = L * k * dir, w = p * (.27 + .1 * k), b = (u < .5 ? 1 : -1) * p * .07 * (.4 + k), y = yo(cx), yl = yo(cx - w), yr = yo(cx + w);
    tt += `M${f(cx - w)} ${f(yl - e)}L${f(cx - w)} ${f(yl)}C${f(cx - w * .92)} ${f(yl + h * .42)} ${f(cx - w * .2 + b)} ${f(y + h * .7)} ${f(cx + b)} ${f(y + h)}C${f(cx + w * .34 + b)} ${f(y + h * .66)} ${f(cx + w * .96)} ${f(yr + h * .4)} ${f(cx + w)} ${f(yr)}L${f(cx + w)} ${f(yr - e)}Z`;
    if (!full) continue;
    sh += `M${f(cx - w * .44)} ${f(y + h * .13)}C${f(cx - w * .62)} ${f(y + h * .4)} ${f(cx - w * .32 + b * .6)} ${f(y + h * .64)} ${f(cx - w * .05 + b * .88)} ${f(y + h * .86)}C${f(cx - w * .14 + b * .5)} ${f(y + h * .6)} ${f(cx - w * .34)} ${f(y + h * .38)} ${f(cx - w * .44)} ${f(y + h * .13)}Z`;
    const x0 = cx - p / 2, x1 = cx + p / 2;
    ge += `${ge ? '' : `M${f(x0)} ${f(yo(x0) + pap)}`}Q${f(cx)} ${f(y + 2 * cr - pap)} ${f(x1)} ${f(yo(x1) + pap)}`;
  }
  const N = C ? 28 : 1, edge = d => Array.from({ length: N + 1 }, (_, i) => { const x = -80 + (W + 160) * i / N; return `${f(x)} ${f(yo(x) + d)}`; });
  const lip = `M-80 ${-dir * 3000}L${f(W + 80)} ${-dir * 3000}L${edge(dir * .8).reverse().join('L')}Z`;
  if (!full) return { tt, lip };
  return { tt, lip, sh, ge, gm: `${ge}L${edge(-dir).reverse().join('L')}Z`, ll: 'M' + edge(-dir * 5).join('L') };
}
const teeth = (W, n, L, off, dir) => jaw(W, n, L, off, dir, 0, false, 0).tt;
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

/* ── 입장 화면의 눈 한 짝: 세로 동공 · 홍채 결 · 눈꺼풀 그늘 · 물기 ── */
function eyeSVG(flip) {
  const R = Math.random, ln = [], al = flip ? 'M100 6Q58 -7 0 35Q48 48 85 30Z' : 'M0 6Q42 -7 100 35Q52 48 15 30Z', id = flip ? 'b' : 'a';
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU + R() * .07, r0 = 3.5 + R() * 6, r1 = 14 + R() * 10, c = Math.cos(a), s = Math.sin(a) * .96;
    ln.push(`<line x1="${(50 + c * r0).toFixed(1)}" y1="${(22 + s * r0).toFixed(1)}" x2="${(50 + c * r1).toFixed(1)}" y2="${(22 + s * r1).toFixed(1)}" stroke="${i % 3 ? '#4d0510' : '#ffe6a8'}" stroke-opacity="${(.2 + R() * .34).toFixed(2)}" stroke-width="${(.28 + R() * .5).toFixed(2)}"/>`); }
  const defs = flip ? '' : '<radialGradient id="eg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff4c8"/><stop offset=".2" stop-color="#ffc65c"/><stop offset=".48" stop-color="#ff7a30"/><stop offset=".78" stop-color="#c81e2c"/><stop offset="1" stop-color="#4a0712"/></radialGradient><linearGradient id="el" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050104" stop-opacity=".92"/><stop offset=".42" stop-color="#050104" stop-opacity="0"/><stop offset=".8" stop-color="#050104" stop-opacity="0"/><stop offset="1" stop-color="#050104" stop-opacity=".55"/></linearGradient><linearGradient id="er" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a6a" stop-opacity=".25"/><stop offset="1" stop-color="#ffd2a0" stop-opacity=".85"/></linearGradient>';
  return `<svg viewBox="0 0 100 48"><defs>${defs}<clipPath id="ec${id}"><path d="${al}"/></clipPath></defs><g class="ball"><g clip-path="url(#ec${id})"><rect x="-5" y="-10" width="110" height="68" fill="#2c040a"/><g class="ir"><circle cx="50" cy="22" r="26" fill="url(#eg)"/>${ln.join('')}<circle cx="50" cy="22" r="25.2" fill="none" stroke="#1c0206" stroke-width="2.6" opacity=".85"/><path class="pp" d="M50 0C57.5 12 57.5 32 50 44C42.5 32 42.5 12 50 0Z"/></g><rect x="-5" y="-10" width="110" height="68" fill="url(#el)"/><ellipse cx="${flip ? 61 : 39}" cy="13" rx="6.5" ry="2.3" fill="#fff" opacity=".72" transform="rotate(${flip ? 22 : -22} ${flip ? 61 : 39} 13)"/><circle cx="${flip ? 37 : 63}" cy="30" r="1.5" fill="#fff" opacity=".42"/></g><path d="${al}" fill="none" stroke="url(#er)" stroke-width=".9"/></g></svg>`;
}

/* ── 입장 화면의 불티와 입김 (다문 입에서 새어 나오고, 벌어질 때 한 번 터진다) ── */
function gateFx(cv, G) {
  const x = cv.getContext('2d'), em = [], ms = [], R = Math.random, gs = () => (R() + R() + R() - 1.5) / 1.5; let ea = 0, ma = 0, dpr = 1;
  const spr = (r, st) => { const c = document.createElement('canvas'); c.width = c.height = r * 2; const g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r); st.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return c; };
  const E = spr(16, [[0, 'rgba(255,246,220,1)'], [.22, 'rgba(255,176,96,.9)'], [.55, 'rgba(232,66,44,.32)'], [1, 'rgba(232,66,44,0)']]);
  const M = spr(128, [[0, 'rgba(255,126,88,.5)'], [.5, 'rgba(196,44,46,.17)'], [1, 'rgba(120,20,30,0)']]);
  const yo = px => -G.C * Math.pow((px / G.W - .5) * 2, 2);
  const ember = () => { const px = G.W / 2 + gs() * G.W * .22; em.push({ x: px, y: G.H / 2 + yo(px) + (R() - .5) * G.Lc * .5, vx: (R() - .5) * 26, vy: -(24 + R() * 70), life: 2.2 + R() * 3, t: 0, s: .7 + R() * 1.9, w: R() * TAU, dr: 0 }); };
  const mist = () => {
    if (R() < .3) { const sd = R() < .5 ? -1 : 1; ms.push({ x: G.W / 2 + sd * G.nx, y: G.ny, vx: sd * (5 + R() * 16), vy: -(20 + R() * 30), r: (26 + R() * 34) * G.k, a: .05 + R() * .05, life: 2.4 + R() * 2, t: 0 }); return; }
    const px = G.W / 2 + gs() * G.W * .2; ms.push({ x: px, y: G.H / 2 + yo(px) + (R() - .5) * G.Lc * .3, vx: (px - G.W / 2) / G.W * 44 + (R() - .5) * 14, vy: -(8 + R() * 22), r: (64 + R() * 120) * G.k, a: .045 + R() * .055, life: 3 + R() * 2.6, t: 0 });
  };
  return {
    size() { dpr = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(G.W * dpr); cv.height = Math.round(G.H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); },
    burst() {
      em.forEach(q => { q.life = Math.min(q.life, q.t + .5 + R() * .7); }); ms.forEach(q => { q.life = Math.min(q.life, q.t + .8 + R() * .6); });
      for (let i = 0, n = G.mob ? 46 : 96; i < n; i++) { const a = R() * TAU, v = 150 + R() * 640, px = G.W / 2 + gs() * G.W * .14; em.push({ x: px, y: G.H / 2 + yo(px) + (R() - .5) * G.Lc * .3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 60, life: .7 + R() * 1.1, t: 0, s: 1 + R() * 2.2, w: R() * TAU, dr: 1.7 }); }
      for (let i = 0; i < 9; i++) { const a = R() * TAU; ms.push({ x: G.W / 2 + gs() * G.W * .16, y: G.H / 2 + (R() - .5) * G.Lc * .3, vx: Math.cos(a) * (50 + R() * 120), vy: Math.sin(a) * (40 + R() * 80) - 20, r: (130 + R() * 150) * G.k, a: .1 + R() * .06, life: 1.4 + R() * 1.2, t: 0 }); }
    },
    step(dt, b, tease, emit) {
      if (emit) { ea += dt * (G.mob ? 7 : 13) * (.45 + b + tease * 1.5); while (ea > 1) { ea--; ember(); } ma += dt * (G.mob ? 2.2 : 3.6) * (.25 + b * b + tease); while (ma > 1) { ma--; mist(); } }
      x.clearRect(0, 0, G.W, G.H); x.globalCompositeOperation = 'lighter';
      for (let i = ms.length - 1; i >= 0; i--) { const p = ms[i]; p.t += dt; if (p.t > p.life) { ms.splice(i, 1); continue; } const u = p.t / p.life, r = p.r * (1 + u * 1.4); p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = p.a * Math.sin(u * Math.PI); x.drawImage(M, p.x - r, p.y - r, r * 2, r * 2); }
      for (let i = em.length - 1; i >= 0; i--) { const p = em[i]; p.t += dt; if (p.t > p.life) { em.splice(i, 1); continue; } const u = p.t / p.life; if (p.dr) { const d = Math.max(0, 1 - p.dr * dt); p.vx *= d; p.vy = p.vy * d - 26 * dt; } else { p.vy -= 9 * dt; p.vx += Math.sin(p.w + p.t * 2.3) * 16 * dt; }
        p.x += p.vx * dt; p.y += p.vy * dt; const s = p.s * 7 * (1 - u * .35); x.globalAlpha = Math.pow(1 - u, 1.2) * (.55 + .45 * Math.sin(p.w + p.t * 9)); x.drawImage(E, p.x - s, p.y - s, s * 2, s * 2); }
      x.globalAlpha = 1; return em.length + ms.length > 0;
    }
  };
}

/* ── 메인 ──
   처음에는 어둠 속의 얼굴이다. 두 눈이 커서를 따라오고, 다문 이빨 사이로 불빛과 입김이 샌다(숨 쉬듯 조금 벌어졌다 닫힌다).
   누르면 한 번 으르렁거리며 턱이 벌어져 위아래 테두리가 되고 그림이 드러난다. 인물이 바뀔 때마다 한 번 물었다가 다시 벌어진다. */
let goChar = () => {};
function hero(done) {
  const sec = $('#hero'), bg = $('.hero-bg'), cap = $('.hero-cap'), lad = $('.ladder'), svg = $('.jaws'), ju = $('.ju'), jl = $('.jl'), openB = $('.hero-open'), fsvg = $('.face'), eyes = $('.eyes'), hot = $('.hero-hot'), cv = $('.gfx');
  const S = D.hero.map(h => ({ ...h, ch: CH[h.c] })), AR = 1856 / 1280;
  let n = 0; $$('.hero-t b').forEach(b => { const k = +b.dataset.s || 99; b.innerHTML = [...b.textContent].map((ch, j) => `<span class="l${j >= k ? ' s' : ''}" style="--i:${n++}">${ch}</span>`).join(''); });
  $('.hero-l').textContent = D.lead;
  const slides = S.map((s, i) => { const d = document.createElement('div'); d.className = 'hs'; const im = new Image(); im.alt = ''; im.decoding = 'async'; if (i) im.dataset.src = P('h', s.c); else im.src = P('h', s.c); d.appendChild(im); bg.appendChild(d); return d; });
  const groups = []; S.forEach((s, i) => { let g = groups.find(q => q.r === s.ch.r); if (!g) groups.push(g = { r: s.ch.r, it: [] }); g.it.push(i); });
  lad.innerHTML = groups.map(g => `<li data-r="${g.r}"><small>${RK[g.r]}</small><span>${g.it.map(i => `<button data-i="${i}" style="--c:${S[i].ch.col}" aria-label="${S[i].ch.name}"><img src="${P('av', S[i].c)}" alt=""></button>`).join('')}</span></li>`).join('');
  $$('.eye', eyes).forEach((e, i) => { e.innerHTML = eyeSVG(i); }); const irs = $$('.ir', eyes);
  const part = [[ju, 0, 1], [jl, .5, -1]].map(([g, off, dir]) => ({ g, off, dir, el: Object.fromEntries(['tt', 'lip', 'tl', 'sh', 'gm', 'ge', 'll'].map(k => [k, $('.' + k, g)])) }));

  let W = 0, H = 0, top = 58, bot = 66, L = 80, Lc = 200, C = 0, nT = 10, jt = 0, anim = 0, cur = -1, busy = false, opened = false, vis = true, timer = 0, dL = -1, dC = -1, brv = 0, detail = true;
  const G = { W: 0, H: 0, C: 0, Lc: 200, nx: 20, ny: 0, k: 1, mob: false }, fx = gateFx(cv, G);
  /* 다물면 이빨이 길어지고(Lc) 입꼬리가 올라가며(C), 벌어지면 테두리 길이(L)의 곧은 줄이 된다 */
  const draw = (Le, Ca) => { dL = Le; dC = Ca; part.forEach(q => { const d = jaw(W, nT, Le, q.off, q.dir, Ca, detail); q.el.tt.setAttribute('d', d.tt); q.el.lip.setAttribute('d', d.lip); if (detail) { q.el.tl.setAttribute('d', d.tt); q.el.sh.setAttribute('d', d.sh); q.el.gm.setAttribute('d', d.gm); q.el.ge.setAttribute('d', d.ge); q.el.ll.setAttribute('d', d.ll); } }); };
  const setJaw = t => { jt = t; const c = clamp(t), Le = L + (Lc - L) * Math.pow(1 - c, 1.6), Ca = C * Math.pow(1 - c, 1.3); if (Math.abs(Le - dL) > .4 || Math.abs(Ca - dC) > .4) draw(Le, Ca);
    const yU = (H / 2 - Le * .53) + (top - (H / 2 - Le * .53)) * t - brv, yL = (H / 2 + Le * .53) + (H - bot - (H / 2 + Le * .53)) * t + brv; ju.setAttribute('transform', `translate(0 ${yU.toFixed(1)})`); jl.setAttribute('transform', `translate(0 ${yL.toFixed(1)})`); };
  const tween = (to, ms, ease, end) => { cancelAnimationFrame(anim); const from = jt, t0 = performance.now(); const f = now => { const u = Math.min(1, (now - t0) / ms); setJaw(from + (to - from) * ease(u)); if (u < 1) anim = requestAnimationFrame(f); else if (end) end(); }; anim = requestAnimationFrame(f); };
  const outBack = u => 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2), inCubic = u => u * u * u;
  /* 어둠 속 얼굴: 눈가와 입가에만 비치는 비늘 · 눈두덩 · 콧구멍 */
  const face = () => {
    const f = v => v.toFixed(1), mid = H / 2, eg = clamp(W * .24, 120, 400), ew = clamp(W * .125, 84, 196), ey = mid - Lc * .53 - clamp(H * .13, 70, 150), xl = W / 2 - eg / 2 - ew / 2, up = mid - Lc * .53, lo = mid + Lc * .53;
    const s = clamp(W / 46, 15, 30), nx = clamp(W * .03, 15, 46), ny = up - clamp(H * .05, 24, 50), nw = nx * .56, nh = nx * .4, yo = x => -C * Math.pow((x / W - .5) * 2, 2);
    sec.style.setProperty('--eg', f(eg) + 'px'); sec.style.setProperty('--ew', f(ew) + 'px'); sec.style.setProperty('--ey', f(ey) + 'px');
    Object.assign(G, { W, H, C, Lc, nx, ny, k: clamp(W / 1440, .5, 1.1), mob: W < 760, ey, xl, xr: W - xl, ew });
    const xs = Array.from({ length: 25 }, (_, i) => -40 + (W + 80) * i / 24), mouth = 'M' + xs.map(x => `${f(x)} ${f(up + yo(x) - 16)}`).join('L') + 'L' + xs.slice().reverse().map(x => `${f(x)} ${f(lo + yo(x) + 16)}`).join('L') + 'Z';
    const side = m => { const X = x => f(m ? W - x : x), cx = W / 2 - nx;
      return `<path d="M${X(xl - ew * .74)} ${f(ey - ew * .3)}Q${X(xl - ew * .05)} ${f(ey - ew * .52)} ${X(xl + ew * .72)} ${f(ey + ew * .08)}" stroke-width="${f(ew * .1)}" opacity=".07"/><path d="M${X(xl - ew * .74)} ${f(ey - ew * .3)}Q${X(xl - ew * .05)} ${f(ey - ew * .52)} ${X(xl + ew * .72)} ${f(ey + ew * .08)}" stroke-width="1.3" opacity=".34"/><path d="M${X(xl - ew * .46)} ${f(ey + ew * .42)}Q${X(xl + ew * .14)} ${f(ey + ew * .56)} ${X(xl + ew * .76)} ${f(ey + ew * .44)}" stroke-width="1.1" opacity=".16"/><path d="M${X(cx - nx * .8)} ${f(ny + nh * 1.6)}Q${X(cx - nx * 1.9)} ${f((ny + ey) / 2 + ew * .2)} ${X(W / 2 - eg * .3)} ${f(ey + ew * .56)}" stroke-width="1.1" opacity=".1"/><path d="M${X(cx - nw)} ${f(ny - nh * .2)}Q${X(cx)} ${f(ny - nh)} ${X(cx + nw)} ${f(ny + nh * .45)}Q${X(cx - nw * .1)} ${f(ny + nh * .55)} ${X(cx - nw)} ${f(ny - nh * .2)}Z" fill="#010002" stroke-width="1" opacity=".5"/>`; };
    fsvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    fsvg.innerHTML = `<defs><pattern id="scl" width="${f(s * 2)}" height="${f(s * 1.3)}" patternUnits="userSpaceOnUse"><path d="M0 ${f(s * .65)}Q${f(s)} ${f(-s * .5)} ${f(s * 2)} ${f(s * .65)}M${f(-s)} ${f(s * 1.3)}Q0 ${f(s * .15)} ${f(s)} ${f(s * 1.3)}M${f(s)} ${f(s * 1.3)}Q${f(s * 2)} ${f(s * .15)} ${f(s * 3)} ${f(s * 1.3)}" fill="none" stroke="#ff7d5a" stroke-width="1.1"/></pattern><radialGradient id="fm"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="fk" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><ellipse cx="${f(xl)}" cy="${f(ey)}" rx="${f(ew * 1.8)}" ry="${f(ew * 1.3)}" fill="url(#fm)"/><ellipse cx="${f(W - xl)}" cy="${f(ey)}" rx="${f(ew * 1.8)}" ry="${f(ew * 1.3)}" fill="url(#fm)"/><ellipse cx="${f(W / 2)}" cy="${f(up - Lc * .08)}" rx="${f(W * .52)}" ry="${f(Lc * .56)}" fill="url(#fm)" opacity=".8"/><ellipse cx="${f(W / 2)}" cy="${f(lo + Lc * .1)}" rx="${f(W * .48)}" ry="${f(Lc * .5)}" fill="url(#fm)" opacity=".62"/><path d="${mouth}" fill="#000"/></mask></defs><rect width="${W}" height="${H}" fill="url(#scl)" mask="url(#fk)" opacity=".3"/><g fill="none" stroke="#ff7050" stroke-linecap="round">${side(0)}${side(1)}</g>`;
  };
  const place = () => {
    W = sec.clientWidth; H = sec.clientHeight; const mob = W < 760;
    top = mob ? 50 : 58; bot = mob ? 78 : 68; L = Math.round(clamp(Math.min(H * .105, W * .13), 50, 108)); Lc = Math.round(clamp(Math.min(H * .27, W * .38), 120, 260)); C = Math.round(Math.min(H * .075, W * .1));
    nT = toothCount(W); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); $('#rim').setAttribute('x2', W); dL = dC = -1;
    sec.style.setProperty('--gt', top + 'px'); sec.style.setProperty('--gb', bot + 'px'); sec.style.setProperty('--tl', L + 'px'); sec.style.setProperty('--lc', Lc + 'px');
    if (detail) { const bl = Lc * .68, bp = $$('.jb path', svg); bp[0].setAttribute('d', jaw(W, nT + 4, bl, .3, 1, C, false, 70).tt); bp[0].setAttribute('transform', `translate(0 ${(H / 2 - Lc * .53).toFixed(1)})`); bp[1].setAttribute('d', jaw(W, nT + 4, bl, .8, -1, C, false, 70).tt); bp[1].setAttribute('transform', `translate(0 ${(H / 2 + Lc * .53).toFixed(1)})`); face(); fx.size(); }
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
  const after = () => { opened = true; done(); next(); setTimeout(() => slides.forEach(d => { const im = d.firstChild; if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } }), 1800); };
  if (RM || SKIP) detail = false;
  place(); addEventListener('resize', place); apply(0);
  lad.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { show(+b.dataset.i, true); next(); } });
  cap.addEventListener('click', () => goChar(cap.dataset.c));
  seen(sec, v => { vis = v; });
  if (FINE && !RM) { let px = 0, py = 0, tx = 0, ty = 0, on = false; sec.addEventListener('pointermove', e => { tx = e.clientX / W - .5; ty = e.clientY / H - .5; if (!on) { on = true; const f = () => { px += (tx - px) * .08; py += (ty - py) * .08; sec.style.setProperty('--px', px.toFixed(3)); sec.style.setProperty('--py', py.toFixed(3)); if (Math.abs(tx - px) + Math.abs(ty - py) > .002) requestAnimationFrame(f); else on = false; }; requestAnimationFrame(f); } }); }

  if (RM || SKIP) { sec.classList.remove('shut'); sec.classList.add('open'); setJaw(1); openB.remove(); cv.remove(); after(); addEventListener('pointerdown', () => { audioOn(); if (!MU.off) musPlay(); }, { once: true }); return; }

  /* 다문 동안: 숨 · 눈길 · 깜박임 · 불티. 커서를 입에 가져가면 조금 더 벌어진다 */
  let mx = -1, my = -1, moved = 0, hov = false, tease = 0, ex = 0, ey = 0, tx = 0, ty = 0, pw = 1, lookAt = 0, blinkAt = 1800, pt = 0, gone = false;
  openB.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; moved = performance.now(); hov = Math.abs(my - H / 2) < Lc * .62; sec.style.setProperty('--mx', (mx / W * 100).toFixed(1) + '%'); });
  openB.addEventListener('pointerleave', () => { hov = false; moved = 0; });
  const gate = now => {
    if (gone) return; const dt = Math.min(.05, (now - pt) / 1000 || 0); pt = now; const b = .5 + .5 * Math.sin(now / 1050);
    if (!opened) {
      tease += ((hov ? 1 : 0) - tease) * Math.min(1, dt * 5); brv = (1.5 + 7 * b + 15 * tease) * clamp(H / 900, .6, 1.2); setJaw(0);
      hot.style.opacity = (.14 + .38 * b + .46 * tease).toFixed(3);
      let tp = .92 + .1 * Math.sin(now / 1900);
      if (now - moved < 2600 && mx >= 0) { tx = clamp((mx - W / 2) / (W * .5), -1, 1); ty = clamp((my - G.ey) / (H * .5), -1, 1); const d = Math.min(Math.hypot(mx - G.xl, my - G.ey), Math.hypot(mx - G.xr, my - G.ey)); if (hov || d < G.ew * 1.5) tp = .5; }
      else if (now > lookAt) { tx = (Math.random() * 2 - 1) * .8; ty = Math.random() * 1.2 - .4; lookAt = now + 1300 + Math.random() * 2300; }
      ex += (tx - ex) * Math.min(1, dt * 7); ey += (ty - ey) * Math.min(1, dt * 7); pw += (tp - pw) * Math.min(1, dt * 6);
      const tr = `translate(${(ex * 9).toFixed(2)}px,${(ey * 4.5).toFixed(2)}px)`; irs.forEach(g => { g.style.transform = tr; }); eyes.style.setProperty('--pw', pw.toFixed(3));
      if (now > blinkAt) { eyes.classList.add('bk'); setTimeout(() => eyes.classList.remove('bk'), 130); blinkAt = now + (Math.random() < .2 ? 330 : 2600 + Math.random() * 4200); }
    }
    const alive = fx.step(dt, b, tease, !opened && !document.hidden);
    if (opened && !alive) { gone = true; cv.remove(); return; }
    requestAnimationFrame(gate);
  };
  requestAnimationFrame(gate);
  const open = () => {
    if (opened) return; audioOn(); play('roar'); MU.off = false; musPlay(); fx.burst();
    eyes.style.setProperty('--pw', '.3'); sec.classList.add('go'); sec.classList.remove('shut'); sec.classList.add('open'); openB.remove();
    const b0 = brv, t0 = performance.now(), dec = now => { const u = Math.min(1, (now - t0) / 320); brv = b0 * (1 - u); if (u < 1) requestAnimationFrame(dec); }; requestAnimationFrame(dec);
    tween(1, 1500, u => { const e = 1 - Math.pow(1 - u, 4); return e + .05 * Math.sin(u * Math.PI) * (1 - u); }); after();
    setTimeout(() => { detail = false; sec.classList.remove('go'); fsvg.remove(); }, 1300);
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

/* ── 주제곡: 곡 목록 · 큰 그림 · 노래를 따라 나오는 가사 ── */
function music() {
  const T = D.music, box = $('.ost'), art = $('.ost-art'), list = $('.ost-list'), ly = $('.ost-ly'), en = $('.en', ly), ko = $('.ko', ly), nx = $('.nx', ly), bar = $('.ost-bar'), tm = $('.ost-tm'), a = mus();
  const fmt = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`, no = i => `Track ${String(i + 1).padStart(2, '0')}`; let li = -9, drag = false, iv = 0;
  list.innerHTML = T.map((t, i) => `<li><button type="button" data-i="${i}" style="--c:${t.col}"><img src="${t.th}" alt="" loading="lazy"><span><small>${no(i)}</small><b>${t.title}</b></span><i class="eq"><i></i><i></i><i></i></i><time>${fmt(t.len)}</time></button></li>`).join('');
  const dur = () => (isFinite(a.duration) && a.duration) || T[MU.i].len;
  const tick = force => {
    const t = T[MU.i], now = a.getAttribute('src') ? a.currentTime : 0, L = t.lines; let k = -1; for (let i = 0; i < L.length; i++) { if (L[i][0] <= now + .12) k = i; else break; }
    const act = k >= 0 && now <= L[k][1] + 1.6, key = act ? k : -2 - k;
    if (key !== li || force) { li = key; const idle = !MU.want && now < .05;
      en.textContent = act ? L[k][2] : idle ? t.title : '· · ·'; ko.textContent = act ? L[k][3] : idle ? t.d : ''; nx.textContent = !idle && L[k + 1] ? L[k + 1][2] : '';
      ly.classList.toggle('idle', idle); ly.classList.remove('sw'); void ly.offsetWidth; ly.classList.add('sw'); }
    const u = clamp(now / dur()); if (!drag) { bar.value = Math.round(u * 1000); bar.style.setProperty('--v', (u * 100).toFixed(2) + '%'); tm.textContent = `${fmt(now)} / ${fmt(dur())}`; }
  };
  const track = () => { const t = T[MU.i]; box.style.setProperty('--c', t.col);
    art.innerHTML = `<img src="${t.art}" alt="${t.title}"><span class="ost-cap"><small>${no(MU.i)}</small><b>${t.title}</b><em>${t.d}</em></span><i class="ost-big"></i>`;
    $$('button', list).forEach((b, i) => b.classList.toggle('on', i === MU.i)); tick(true); };
  MU.ui.push(ev => { if (ev === 'track') track(); box.classList.toggle('playing', MU.want); clearInterval(iv); iv = MU.want ? setInterval(tick, 120) : 0; tick(true); });
  list.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; audioOn(); const i = +b.dataset.i; if (i === MU.i && MU.want) musPause(); else { MU.off = false; musGo(i, true); } });
  art.addEventListener('click', musToggle); $('.ost-pp').addEventListener('click', musToggle);
  bar.addEventListener('input', () => { drag = true; const u = bar.value / 1000; bar.style.setProperty('--v', (u * 100).toFixed(2) + '%'); tm.textContent = `${fmt(u * dur())} / ${fmt(dur())}`; });
  bar.addEventListener('change', () => { const t = bar.value / 1000 * dur(); if (!a.getAttribute('src')) a.src = T[MU.i].src; try { a.currentTime = t; } catch (e) {} drag = false; tick(true); });
  track();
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
about(); evo(); cast(); tower(); lands(); scene(); music(); start(); sound(); cursor(); scrolls(); musTell('init');
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
$$('[data-rv]').forEach(e => io.observe(e));
hero(() => { document.body.classList.remove('lock'); document.body.classList.add('on'); dust(); });
})();
