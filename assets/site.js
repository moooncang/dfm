/* 다크 판타지 몬스터로 환생했다 — 화면을 짓고 움직이는 코드. 글과 그림 목록은 data.js */
(() => {
'use strict';
const D = window.DF, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const el = (t, c, html) => { const e = document.createElement(t); if (c) e.className = c; if (html != null) e.innerHTML = html; return e; };
const SMALL = matchMedia('(max-width:760px)').matches, RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const P = (d, n) => `assets/img/${d}/${n}.webp`;
const RK = D.ranks.map(r => r.k);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b); };
const seen = (e, cb, opt) => new IntersectionObserver(es => es.forEach(x => cb(x.isIntersecting, x.target)), opt || { threshold: .05 }).observe(e);

/* ── 이빨 고리: 입장 화면과 시작 단추 뒤에서 같이 쓴다 ── */
function maw(x, cx, cy, base, t, z, rings) {
  for (let i = rings - 1; i >= 0; i--) {
    const R = base * (.2 + .2 * i) * z * (1 + .035 * Math.sin(t * 1.3 - i * .7));
    const n = 9 + i * 5, len = base * (.088 + .012 * i) * z, rot = t * (i % 2 ? -1 : 1) * (.16 - i * .018) + i * 1.7;
    const g = x.createRadialGradient(cx, cy, Math.max(0, R - len * .5), cx, cy, R + len); g.addColorStop(0, '#42090f'); g.addColorStop(.5, '#1d0408'); g.addColorStop(1, '#080103');
    x.beginPath(); x.arc(cx, cy, R + len * .28, 0, 7); x.lineWidth = len * 1.05; x.strokeStyle = g; x.stroke();
    for (let k = 0; k < n; k++) {
      const a = rot + k / n * Math.PI * 2, w = Math.PI / n * .6, l = len * (.78 + .4 * ((k * 7 + i * 3) % 5) / 4);
      const x1 = cx + Math.cos(a - w) * R, y1 = cy + Math.sin(a - w) * R, x2 = cx + Math.cos(a + w) * R, y2 = cy + Math.sin(a + w) * R, x3 = cx + Math.cos(a) * (R - l), y3 = cy + Math.sin(a) * (R - l);
      const tg = x.createLinearGradient((x1 + x2) / 2, (y1 + y2) / 2, x3, y3); tg.addColorStop(0, '#5d5543'); tg.addColorStop(.5, '#d6ccb1'); tg.addColorStop(1, '#fdf8e8');
      x.beginPath(); x.moveTo(x1, y1); x.quadraticCurveTo(x1 + (x3 - x1) * .55 + (x1 - x2) * .1, y1 + (y3 - y1) * .55 + (y1 - y2) * .1, x3, y3); x.quadraticCurveTo(x2 + (x3 - x2) * .5, y2 + (y3 - y2) * .5, x2, y2); x.closePath(); x.fillStyle = tg; x.fill();
    }
  }
}

/* ── 입장 ── */
function gate(done) {
  const box = $('#gate'), c = $('#maw'), x = c.getContext('2d');
  if (RM || /[?&]skip/.test(location.search)) { box.remove(); return done(); }
  let W, H, dpr, mx = .5, my = .5, sx = .5, sy = .5, t0 = performance.now(), go = 0, raf;
  const rs = () => { dpr = SMALL ? 1.5 : Math.min(2, devicePixelRatio || 1); W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr; };
  rs(); addEventListener('resize', rs);
  box.addEventListener('pointermove', e => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; });
  const start = () => { if (!go) go = performance.now(); };
  box.addEventListener('click', start); box.addEventListener('wheel', start, { passive: true }); box.addEventListener('touchmove', start, { passive: true });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') start(); });
  box.focus({ preventScroll: true });
  (function frame(now) {
    const t = (now - t0) / 1000, p = go ? Math.min(1, (now - go) / 1500) : 0;
    sx += (mx - sx) * .05; sy += (my - sy) * .05;
    const base = Math.max(W, H) * .5, cx = W / 2 + (sx - .5) * base * .12, cy = H / 2 + (sy - .5) * base * .12;
    const z = p < .22 ? 1 - .17 * Math.sin(p / .22 * Math.PI) : 1 + Math.pow((p - .22) / .78, 3) * 24;
    const bg = x.createRadialGradient(cx, cy, 0, cx, cy, base * 1.4); bg.addColorStop(0, '#000'); bg.addColorStop(.1, '#2a0308'); bg.addColorStop(.45, '#140408'); bg.addColorStop(1, '#040102');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    maw(x, cx, cy, base, t + p * p * 6, z, 5);
    const beat = Math.pow(Math.max(0, Math.sin(t * 2.4)), 8), r = base * .1 * z;
    const th = x.createRadialGradient(cx, cy, 0, cx, cy, r * 1.5); th.addColorStop(0, '#000'); th.addColorStop(.62, '#000'); th.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = th; x.beginPath(); x.arc(cx, cy, r * 1.5, 0, 7); x.fill();
    const em = x.createRadialGradient(cx, cy, 0, cx, cy, r * .9); em.addColorStop(0, `rgba(255,150,70,${.55 + .45 * beat})`); em.addColorStop(.25, `rgba(238,80,40,${.22 + .3 * beat})`); em.addColorStop(1, 'rgba(238,80,40,0)'); x.fillStyle = em; x.beginPath(); x.arc(cx, cy, r * .9, 0, 7); x.fill();
    const d = base * .012 * (1 + .35 * beat) * Math.min(z, 3); x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4); x.fillStyle = '#fff3cf'; x.fillRect(-d, -d, d * 2, d * 2); x.restore();
    const vg = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.9)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    if (p > .7) { x.fillStyle = `rgba(0,0,0,${(p - .7) / .3})`; x.fillRect(0, 0, W, H); }
    if (p >= 1) { box.classList.add('out'); done(); setTimeout(() => { box.remove(); removeEventListener('resize', rs); }, 1000); return; }
    raf = requestAnimationFrame(frame);
  })(t0);
}

/* ── 재 ── */
function ash() {
  if (RM) return; const c = $('#ash'), x = c.getContext('2d'), N = SMALL ? 24 : 60, ps = []; let W, H, last = performance.now();
  const rs = () => { W = c.width = innerWidth; H = c.height = innerHeight; }; rs(); addEventListener('resize', rs);
  for (let i = 0; i < N; i++) ps.push({ x: Math.random(), y: Math.random(), r: .5 + Math.random() * 1.7, v: .012 + Math.random() * .032, d: Math.random() * 6.3, e: Math.random() < .15 });
  (function f(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; x.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.y += p.v * dt; p.d += dt * .6; p.x += Math.sin(p.d) * .0005 - .004 * dt; if (p.y > 1.02) { p.y = -.02; p.x = Math.random(); } if (p.x < -.02) p.x = 1.02;
      x.globalAlpha = p.e ? .8 : .3; x.fillStyle = p.e ? '#ff8a3c' : '#cfd3dc'; x.beginPath(); x.arc(p.x * W, p.y * H, p.r, 0, 7); x.fill();
    }
    requestAnimationFrame(f);
  })(last);
}

/* ── 메인 ── */
function hero() {
  const bg = $('.hero-bg'), is = D.hero.map(() => bg.appendChild(el('i'))); let k = 0;
  const load = i => { if (!is[i].style.backgroundImage) is[i].style.backgroundImage = `url(${P('h', D.hero[i])})`; };
  load(0); is[0].classList.add('on'); setTimeout(() => load(1), 2500);
  setInterval(() => { if (document.hidden) return; is[k].classList.remove('on'); k = (k + 1) % is.length; is[k].classList.add('on'); load((k + 1) % is.length); }, 7000);
  let n = 0; $('.hero-t').innerHTML = '몬스터로 환생했다'.split(' ').map(w => `<span class="w">${[...w].map(ch => `<span class="l" style="--i:${n++}">${ch}</span>`).join('')}</span>`).join('');
  $('.hero-l').textContent = D.lead;
  $('.scale').innerHTML = RK.map(r => `<span>${r}</span>`).join('');
}

/* ── 작품 소개 ── */
function about() {
  $('.about-t').innerHTML = D.about.map(p => `<p>${p}</p>`).join('');
  const pics = $('.pics'); pics.dataset.lbg = '';
  pics.innerHTML = D.aboutPics.map(p => `<figure data-lb="${p.w ? 'w:' + p.w : 'm:' + p.m}" data-cap="${p.cap}"><img loading="lazy" src="${p.w ? P('w', p.w) : P('ml', p.m)}" alt=""><figcaption>${p.cap}</figcaption></figure>`).join('');
  const fx = $('.facts'); fx.innerHTML = D.facts.map(([n, a, b], i) => `<div class="fact" data-rv style="--d:${i * .12}s"><b data-n="${n}">0</b><span>${a}</span><small>${b}</small></div>`).join('');
  seen(fx, on => { if (!on || fx.dataset.done) return; fx.dataset.done = 1; const t0 = performance.now();
    (function f(now) { const p = Math.min(1, (now - t0) / 1600), e = 1 - Math.pow(1 - p, 3); $$('b', fx).forEach(b => b.textContent = Math.round(b.dataset.n * e)); if (p < 1) requestAnimationFrame(f); })(t0); }, { threshold: .3 });
}

/* ── 포식과 진화 ── */
function evo() {
  const E = D.evo, box = $('.evo'), preyBox = $('.prey'), win = $('.win'), spEl = $('.me-sp'), rkEl = $('.me-rk'), gEl = $('.genes'), msg = $('.me-msg'), cv = $('.me canvas'), x = cv.getContext('2d'), W = cv.width;
  let S, live = false;
  const setPh = p => { S.ph = p; box.dataset.ph = p; };
  const status = () => { spEl.textContent = S.sp; rkEl.innerHTML = `격 <b>${RK[S.rank]}</b>` + RK.map((_, i) => `<i class="${i <= S.rank ? 'on' : ''}"></i>`).join('') + `<span>진화 ${S.stage}차</span>`; };
  const prey = () => { const st = E.stages[S.stage]; preyBox.innerHTML = `<h3>먹이 · ${st.place}</h3>` + st.prey.map(([n, g, d], i) => `<button class="pr" data-i="${i}"><img src="${P('m', n)}" alt=""><i></i><i></i><i></i><span class="pt"><b>${D.mon[n]}</b><small><u>「${g}」</u> ${d}</small></span><em>먹는다</em></button>`).join(''); };
  const idle = () => { win.innerHTML = '<p class="win-k">진화창</p><p class="idle"><b>◆</b>먹이를 하나 고르면<br>진화창이 뜹니다.</p>'; };
  const choose = () => { const st = E.stages[S.stage]; win.innerHTML = `<h3>진화 · ${S.stage + 1}차</h3><p class="cur">${esc(S.sp)}</p>` + st.paths.map(([n, d], i) => `<button class="br" style="--i:${i}" data-n="${n}"><b>${n}</b><span>${d}</span></button>`).join('') + '<div class="br free" style="--i:3"><b>그 밖</b><span>쓰는 대로. 원하는 종을 직접 적습니다.</span><form><input maxlength="16" placeholder="종 이름" aria-label="종 이름"><button>확인</button></form></div><p class="note">종 이름과 인자는 이 페이지에서만 쓰는 예시입니다.</p>'; };
  const reset = () => { S = { stage: 0, genes: [], sp: E.start, rank: 0, ph: 'eat', grow: 0, g: 0, biteT: -1e9, sleepT: 0, flash: 0 }; setPh('eat'); gEl.innerHTML = ''; status(); prey(); idle(); msg.textContent = `${E.stages[0].place}입니다. 속이 비어 있습니다. 먹이를 하나 고르세요.`; };
  const pick = name => {
    if (S.ph !== 'choose') return; setPh('sleep'); S.sleepT = performance.now(); msg.textContent = '잠이 옵니다. 자는 동안은 무방비입니다.';
    win.innerHTML = `<p class="win-k">진화창</p><p class="idle"><b>◆</b>${esc(name)}<br>고치 속에서 몸이 바뀌고 있습니다.</p>`;
    setTimeout(() => {
      const st = E.stages[S.stage]; S.sp = name; S.rank = st.rank; S.stage++; S.grow += 1.3; S.flash = 1; status(); msg.textContent = st.after;
      if (S.stage < E.stages.length) { setPh('eat'); prey(); idle(); } else { setPh('done'); win.innerHTML = `<p class="win-k">진화창</p><p class="end">${E.end}</p><button class="again">처음부터 다시</button>`; }
    }, RM ? 300 : 2600);
  };
  preyBox.addEventListener('click', e => {
    const b = e.target.closest('.pr'); if (!b || S.ph !== 'eat') return; const [n, g] = E.stages[S.stage].prey[b.dataset.i];
    b.classList.add('eaten'); S.biteT = performance.now(); S.grow += 1; S.genes.push(g); setPh('chew');
    setTimeout(() => { gEl.appendChild(el('span', 'gene', `「${g}」`)); msg.textContent = `${josa(D.mon[n], '을', '를')} 먹었습니다. 「${g}」${josa(g, '이', '가').slice(g.length)} 몸에 남았습니다. 진화창에서 갈래를 고르세요.`; setPh('choose'); choose(); }, 900);
  });
  win.addEventListener('click', e => { const b = e.target.closest('button.br'); if (b) return pick(b.dataset.n); if (e.target.closest('.again')) reset(); });
  win.addEventListener('submit', e => { e.preventDefault(); const v = e.target.querySelector('input').value.trim(); if (v) pick(v); });
  reset();

  function draw(now) {
    if (!live) return; const t = now / 1000, st = S.stage, sl = S.ph === 'sleep'; S.g += (S.grow - S.g) * .06; S.flash *= .94;
    x.clearRect(0, 0, W, W); const cx = W / 2, cy = W * .53, beat = Math.pow(Math.max(0, Math.sin(t * (sl ? 5.4 : 2.3))), 6), r0 = W * (.1 + .028 * S.g) * (1 + .035 * beat);
    const gl = x.createRadialGradient(cx, cy, r0 * .2, cx, cy, r0 * 2.7); gl.addColorStop(0, `rgba(238,107,47,${.2 + .16 * beat})`); gl.addColorStop(1, 'rgba(238,107,47,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, W);
    if (st >= 3) for (const s of [-1, 1]) { const fl = Math.sin(t * 1.7) * .13; x.beginPath(); x.moveTo(cx + s * r0 * .5, cy - r0 * .2); x.quadraticCurveTo(cx + s * r0 * 1.7, cy - r0 * (1.9 + fl), cx + s * r0 * 2.35, cy - r0 * (1 + fl)); x.lineTo(cx + s * r0 * 1.9, cy - r0 * .55); x.lineTo(cx + s * r0 * 2.1, cy + r0 * .1); x.lineTo(cx + s * r0 * 1.5, cy - r0 * .05); x.lineTo(cx + s * r0 * 1.45, cy + r0 * .5); x.lineTo(cx + s * r0 * .6, cy + r0 * .3); x.closePath(); x.fillStyle = '#17131c'; x.fill(); x.strokeStyle = 'rgba(201,165,103,.6)'; x.lineWidth = 1.4; x.stroke(); }
    if (st >= 2) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * r0 * .36, cy - r0 * .74); x.quadraticCurveTo(cx + s * r0 * 1, cy - r0 * 1.45, cx + s * r0 * .52, cy - r0 * 1.95); x.quadraticCurveTo(cx + s * r0 * .6, cy - r0 * 1.3, cx + s * r0 * .06, cy - r0 * .9); x.closePath(); x.fillStyle = '#d9cfb4'; x.fill(); }
    const k = 5 + st * 2, N = 100; x.beginPath();
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; let r = 1 + .08 * Math.sin(3 * a + t * 1.1) + .05 * Math.sin(7 * a - t * 1.7); if (st >= 1) r += (.12 + .05 * st) * Math.pow(Math.max(0, Math.sin(a * k + 1)), 10) * (Math.sin(a) < .3 ? 1 : .15); r *= r0 * (1 + .1 * Math.max(0, Math.sin(a))); const px = cx + Math.cos(a) * r * 1.1, py = cy + Math.sin(a) * r * .94; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.closePath(); const bg = x.createRadialGradient(cx - r0 * .3, cy - r0 * .45, r0 * .1, cx, cy, r0 * 1.35); bg.addColorStop(0, '#514659'); bg.addColorStop(.6, '#1f1b27'); bg.addColorStop(1, '#0b0a10'); x.fillStyle = bg; x.fill(); x.strokeStyle = 'rgba(201,165,103,.6)'; x.lineWidth = 1.4; x.stroke();
    const ne = Math.min(5, 1 + st + (S.genes.some(g => g.includes('눈')) ? 1 : 0)), bl = sl ? .08 : (t % 4.3 < .13 ? .12 : 1);
    for (let i = 0; i < ne; i++) { const ex = cx + (i - (ne - 1) / 2) * r0 * .42, ey = cy - r0 * (.2 + .09 * Math.cos((i - (ne - 1) / 2) * 1.2)); x.beginPath(); x.ellipse(ex, ey, r0 * .13, r0 * .1 * bl, 0, 0, 7); x.fillStyle = sl ? '#6b6258' : '#ffb24a'; x.shadowColor = '#ff7a30'; x.shadowBlur = sl ? 0 : 16; x.fill(); x.shadowBlur = 0; if (bl > .5) { x.beginPath(); x.ellipse(ex, ey, r0 * .03, r0 * .085, 0, 0, 7); x.fillStyle = '#140a06'; x.fill(); } }
    const bt = now - S.biteT, bite = bt < 800 ? Math.abs(Math.sin(bt / 800 * Math.PI * 3)) : 0, mw = r0 * .56, myy = cy + r0 * .32, gap = r0 * (.05 + .26 * bite);
    x.beginPath(); x.ellipse(cx, myy, mw, gap, 0, 0, 7); x.fillStyle = '#08060a'; x.fill();
    if (!sl) { x.fillStyle = '#efe6cf'; for (let i = 0; i < 7; i++) { const tx = cx - mw * .8 + i * mw * 1.6 / 6, tw = mw * .1, e = Math.sqrt(Math.max(0, 1 - Math.pow((tx - cx) / mw, 2))); x.beginPath(); x.moveTo(tx - tw, myy - gap * e); x.lineTo(tx + tw, myy - gap * e); x.lineTo(tx, myy - gap * e + r0 * .12); x.fill(); x.beginPath(); x.moveTo(tx - tw, myy + gap * e); x.lineTo(tx + tw, myy + gap * e); x.lineTo(tx, myy + gap * e - r0 * .1); x.fill(); } }
    if (sl) { const sp = Math.min(1, (now - S.sleepT) / 2600), rx = r0 * 1.5, ry = r0 * 1.85; x.beginPath(); x.ellipse(cx, cy - r0 * .1, rx, ry, 0, 0, 7); x.fillStyle = `rgba(12,10,16,${.55 + .35 * sp})`; x.fill(); x.strokeStyle = 'rgba(201,165,103,.7)'; x.lineWidth = 1.5; x.stroke();
      for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .42; x.beginPath(); x.moveTo(cx + Math.cos(a + Math.PI) * rx * .2, cy - r0 * .1 + ry); x.quadraticCurveTo(cx + Math.cos(a) * rx * 1.25, cy - r0 * .1, cx + Math.cos(a) * rx * .3, cy - r0 * .1 - ry); x.strokeStyle = `rgba(238,107,47,${(.15 + .55 * beat) * (.4 + sp * .6)})`; x.lineWidth = 1 + sp * 1.5; x.stroke(); } }
    if (S.flash > .02) { const f = x.createRadialGradient(cx, cy, 0, cx, cy, W * .6); f.addColorStop(0, `rgba(255,244,214,${S.flash})`); f.addColorStop(1, 'rgba(255,160,80,0)'); x.fillStyle = f; x.fillRect(0, 0, W, W); }
    requestAnimationFrame(draw);
  }
  seen(box, on => { const was = live; live = on; if (on && !was) requestAnimationFrame(draw); });
}

/* ── 격과 인물 ── */
function ranks() {
  const rail = $('.rail'), tiers = $('.tiers'); let n = 0;
  D.ranks.forEach((r, i) => {
    const a = rail.appendChild(el('a', '', r.k)); a.href = '#tier' + i;
    const t = el('div', 'tier'); t.id = 'tier' + i;
    t.innerHTML = `<header class="tier-h"><b>${r.k}${r.sub ? `<small>${r.sub}</small>` : ''}</b><p>${r.eye}</p></header>`;
    D.chars.filter(c => c.r === i).forEach(c => {
      const e = el('article', 'ch' + (c.kind === 'h' ? ' hu' : '') + (n++ % 2 ? ' rv' : '')); e.style.setProperty('--c', c.col);
      e.innerHTML = `<div class="cl"><div class="card" data-lb="card:${c.c}" data-cap="${c.name} · ${c.title}"><img class="art" loading="lazy" src="${P('c', c.c)}" alt="${c.name}"><img class="deco" loading="lazy" src="${P('d', c.c)}" alt=""></div>
        <div class="strip" data-lbg>${c.strip.map(([s, l]) => `<button data-lb="w:${s}" data-cap="${c.name} · ${l}"><img loading="lazy" src="${P('ws', s)}" alt=""><span>${l}</span></button>`).join('')}</div></div>
        <div class="cb"><p class="who">${c.kind === 'h' ? '이 격에 오르면 찾아오는 사람' : '이 격의 마물'}</p><h3>${c.name}<small>${c.title}</small></h3>
        <p class="meta">${c.meta.map(m => `<span>${m}</span>`).join('')}</p><p class="one">${c.one}</p><blockquote>${c.say}</blockquote>
        <p class="give"><b>${c.give[0]}</b>${c.give[1]}</p>
        <div class="flip" data-c="${c.c}"><div class="flip-t"><button class="on">${c.a[1]}</button><button>${c.b[1]}</button></div>
        <div class="flip-v"><img class="a" loading="lazy" src="${P('w', c.a[0])}" alt=""><img class="b" loading="lazy" src="${P('w', c.b[0])}" alt=""></div><p>${c.a[2]}</p></div></div>`;
      t.appendChild(e);
    });
    tiers.appendChild(t);
  });
  tiers.addEventListener('click', e => {
    const b = e.target.closest('.flip-t button'), v = e.target.closest('.flip-v'); if (!b && !v) return;
    const f = (b || v).closest('.flip'), c = D.chars.find(q => q.c === f.dataset.c);
    if (b) { const isB = b === b.parentNode.lastElementChild; f.classList.toggle('bb', isB); $$('.flip-t button', f).forEach(q => q.classList.toggle('on', q === b)); $('p', f).textContent = (isB ? c.b : c.a)[2]; }
    else openLB([{ src: P('w', c.a[0]), cap: `${c.name} · ${c.a[1]}` }, { src: P('w', c.b[0]), cap: `${c.name} · ${c.b[1]}` }], f.classList.contains('bb') ? 1 : 0);
  });
}

/* ── 땅과 마물 ── */
function lands() {
  const box = $('.lands');
  D.lands.forEach((L, i) => {
    const own = L.owner && D.chars.find(c => c.c === L.owner), d = el('div', 'land' + (i ? '' : ' on')); let k = 0; d.dataset.lbg = '';
    d.innerHTML = `<img class="bg" loading="lazy" src="${P('ml', L.mons[4][0])}" alt=""><span class="lbl">${L.short}<small>${own ? own.name : '주인 없음'}</small></span>
      <div class="in"><h3>${L.name}</h3><p class="own">${own ? `<img loading="lazy" src="${P('av', own.c)}" alt="">${own.name}의 영역` : '주인 없는 땅 · 버러지들의 바닥'}</p><p class="txt">${L.text}</p>
      <div class="bst">${L.mons.map((ms, r) => `<div class="bst-r"><b>${RK[r]}</b><div>${ms.map(m => `<button class="mo${r === 4 ? ' lord' : ''}" style="--i:${k++}" data-lb="m:${m}" data-cap="${D.mon[m]} · ${RK[r]} · ${L.name}"><img loading="lazy" src="${P('m', m)}" alt=""><span>${D.mon[m]}</span></button>`).join('')}${r === 4 ? `<p class="lordn">${L.lord}</p>` : ''}</div></div>`).join('')}</div></div>`;
    box.appendChild(d);
  });
  box.addEventListener('click', e => { const l = e.target.closest('.land'); if (!l || l.classList.contains('on')) return; $$('.land', box).forEach(q => q.classList.toggle('on', q === l)); if (SMALL) setTimeout(() => scrollTo({ top: l.getBoundingClientRect().top + scrollY - 60, behavior: 'smooth' }), 60); });
}

/* ── 첫 장면 ── */
function scene() {
  const tabs = $('.tabs'), box = $('.scene'), sub = el('p', 'scene-sub'); tabs.after(sub);
  const moon = '<svg class="ic" viewBox="0 0 16 16"><path d="M11.6 10.9A5.7 5.7 0 0 1 6.1 2.2a6 6 0 1 0 7.6 7.4 5.5 5.5 0 0 1-2.1 1.3z"/></svg>', glass = '<svg class="ic" viewBox="0 0 16 16"><path d="M4 2h8M4 14h8M5 2c0 4 6 4 6 6s-6 2-6 6M11 2c0 4-6 4-6 6s6 2 6 6"/></svg>';
  tabs.innerHTML = D.scenes.map((s, i) => `<button role="tab" data-i="${i}">${s.k}</button>`).join('');
  const show = i => {
    const s = D.scenes[i], f = s.info; let n = 0; $$('button', tabs).forEach((b, k) => b.classList.toggle('on', k === i)); sub.textContent = s.sub;
    const log = s.log.map(([t, v]) => t === 'n' ? `<p class="n" style="--i:${n++}">${v}</p>` : t === 's' ? `<p class="s" style="--i:${n++}"><b>${v[0]}</b>"${v[1]}"</p>`
      : `<figure style="--i:${n++}" data-lb="${v[0] === 'ml' ? 'm' : v[0] === 'c' ? 'card' : v[0]}:${v[1]}"><img loading="lazy" src="${P(v[0], v[1])}" alt="">${v[0] === 'c' ? `<img class="dc" loading="lazy" src="${P('d', v[1])}" alt="">` : ''}</figure>`).join('');
    box.innerHTML = `<div class="log" data-lbg>${log}</div><aside class="info"><h4>정보창</h4><p>${moon} ${f.when} ${glass}1</p><p>${f.me}</p><p>인자 │ ─</p><p class="gap"></p>${f.who ? `<p>${f.who} <span class="lv">${'◆'.repeat(f.lv)}${'◇'.repeat(5 - f.lv)}</span></p><p class="mind">└ ${f.mind}</p>` : '<p>─</p>'}<p class="gap"></p><p>이명 없음 · 모름</p></aside>`;
  };
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
  show(0);
}

/* ── 시작하기 ── */
function start() {
  $('.guide').innerHTML = D.guide.map(([t, d], i) => `<div class="gd" data-rv style="--d:${i * .1}s"><b>${t}</b><p>${d}</p></div>`).join('');
  $('.cta-in').innerHTML = D.crack && D.crack !== '#' ? `<a class="cta" href="${D.crack}" target="_blank" rel="noopener">크랙에서 시작하기</a>` : '<span class="cta soon">곧 크랙에서 만날 수 있습니다</span>';
  $('.closing').textContent = D.closing;
  const c = $('.cta-w canvas'), x = c.getContext('2d'), W = c.width; let live = false;
  const f = now => { if (!live) return; x.clearRect(0, 0, W, W); maw(x, W / 2, W / 2, W * .78, now / 1000, 1, 3); const g = x.createRadialGradient(W / 2, W / 2, W * .05, W / 2, W / 2, W * .3); g.addColorStop(0, 'rgba(11,13,21,1)'); g.addColorStop(.7, 'rgba(11,13,21,.9)'); g.addColorStop(1, 'rgba(11,13,21,0)'); x.fillStyle = g; x.fillRect(0, 0, W, W); requestAnimationFrame(f); };
  seen(c, on => { const was = live; live = on && !RM; if (live && !was) requestAnimationFrame(f); });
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
  const hud = $('#hud'), rk = $('#hud .rk'), links = $$('#hud nav a'), secs = links.map(a => $(a.getAttribute('href'))), rails = $$('.rail a'), tiers = $$('.tier'), pics = $$('.pics figure'); let tick = false;
  const run = () => {
    tick = false; const y = scrollY, vh = innerHeight, p = Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - vh));
    hud.style.setProperty('--p', p.toFixed(4)); hud.classList.toggle('past', y > vh * .7);
    let cur = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < vh * .45) cur = i; }); links.forEach((a, i) => a.classList.toggle('on', i === cur));
    let tr = -1; tiers.forEach((t, i) => { if (t.getBoundingClientRect().top < vh * .55) tr = i; }); rails.forEach((a, i) => { a.classList.toggle('on', i === tr); a.classList.toggle('past', i < tr); });
    const inRanks = cur === 2 && tr >= 0; rk.textContent = inRanks ? RK[tr] : RK[Math.min(5, Math.floor(p * 6))];
    if (!SMALL && !RM) pics.forEach((f, i) => { const r = f.parentNode.getBoundingClientRect(), d = (r.top + r.height / 2 - vh / 2) / vh; f.style.translate = `0 ${(d * [-34, 46, -70][i]).toFixed(1)}px`; });
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true }); run();
}

/* ── 차례대로 짓기 ── */
(() => { let s = ''; for (const [R, n, l] of [[97, 30, 15], [68, 20, 13]]) for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, w = Math.PI / n * .55, p = (r, q) => `${(Math.cos(q) * r).toFixed(1)} ${(Math.sin(q) * r).toFixed(1)}`; s += `M${p(R, a - w)}L${p(R - l, a)}L${p(R, a + w)}Z`; }
  document.documentElement.style.setProperty('--ringsvg', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-100 -100 200 200'><path d='${s}' fill='#c9a567'/><circle r='98.5' fill='none' stroke='#c9a567'/><circle r='69' fill='none' stroke='#c9a567'/></svg>`)}")`); })();
hero(); about(); evo(); ranks(); lands(); scene(); start(); scrolls();
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px', threshold: .06 });
$$('[data-rv],.tier-h,.ch,.pics').forEach(e => io.observe(e));
gate(() => { document.body.classList.remove('lock'); document.body.classList.add('on'); ash(); });
})();
