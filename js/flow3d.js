/*
 * Mô phỏng 3D ở đầu trang: dữ liệu thô rơi qua ba tầng Bronze, Silver, Gold rồi đến người dùng.
 * Chữ trên hình nằm trong content.js (mục "hero").
 *
 * Cách dựng hình: mỗi tầng có một dải chiều cao riêng, tính trong layout(). Phép chiếu chỉ mở mặt
 * phẳng ra trong đúng dải đó, nên xoay hay nghiêng thế nào các tầng cũng không chồng lên nhau.
 */
(() => {
  'use strict';

  const { hero, ui } = window.PORTFOLIO;
  const canvas = document.getElementById('flow');
  const g = canvas.getContext('2d');
  const pauseBtn = document.getElementById('pause');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const FONT = '"Be Vietnam Pro", system-ui, sans-serif';
  const COLOR = { src: [127, 147, 189], bronze: [220, 151, 99], silver: [195, 210, 234], gold: [244, 209, 100] };
  const LAYERS = ['src', 'bronze', 'silver', 'gold'];
  const INK = '#0a1122';

  const HALF = 1.02;                      // nửa cạnh mặt phẳng
  const CORNER = HALF * Math.SQRT2;       // từ tâm đến góc
  const DEPTH = 7;                        // khoảng cách máy quay
  const NEAR = DEPTH / (DEPTH - CORNER), FAR = DEPTH / (DEPTH + CORNER);
  const REACH = CORNER * DEPTH / Math.sqrt(DEPTH * DEPTH - CORNER * CORNER); // nửa bề ngang lớn nhất khi xoay
  const VIEW = { yaw: -0.6, tilt: 0.92 }; // góc ban đầu; tilt chạy từ 0,35 đến 1

  let W = 0, H = 0, box = null;
  let yaw = VIEW.yaw, tilt = VIEW.tilt, clock = 6;
  let playing = !calm.matches, visible = true, drag = null, frame = 0, last = 0;

  const text = v => (Array.isArray(v) ? v[document.documentElement.lang === 'en' ? 1 : 0] : v);
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, f) => a + (b - a) * f;
  const ease = f => f * f * (3 - 2 * f);

  /* ---------- Dữ liệu điểm (số giả ngẫu nhiên cố định, lần nào mở cũng giống nhau) ---------- */
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (a, b) => a + (b - a) * rand();
  const pickOne = list => list[Math.floor(rand() * list.length)];

  // Nguồn thô: các cụm chồng chéo, nhiều hình dạng, nhiều cỡ, có bản trùng nằm sát nhau
  const clumps = Array.from({ length: 11 }, () => [between(-0.85, 0.85), between(-0.85, 0.85), between(-0.32, 0.32)]);
  const cloudPoint = () => {
    if (rand() < 0.4) {
      const a = rand() * 6.283, r = Math.sqrt(rand()) * 1.2;
      return [Math.cos(a) * r, Math.sin(a) * r, between(-0.5, 0.5)];
    }
    const c = pickOne(clumps), near = s => (rand() + rand() + rand() - 1.5) * s;
    return [clamp(c[0] + near(0.42), -1, 1), clamp(c[1] + near(0.42), -1, 1), clamp(c[2] + near(0.3), -0.5, 0.5)];
  };
  const cloud = [];
  while (cloud.length < 900) {
    const p = cloudPoint();
    const dot = { p, shape: pickOne(['box', 'box', 'box', 'dash', 'ring', 'cross']), size: between(1.8, 5.2), turn: between(0, 3.14), light: rand(), sway: rand() * 6.283 };
    cloud.push(dot);
    if (rand() < 0.2) cloud.push({ ...dot, p: [p[0] + 0.035, p[1], clamp(p[2] + 0.03, -0.5, 0.5)] });
  }

  const GRID = 16;
  const gridPoint = i => -0.95 + i * 1.9 / GRID;
  const bronze = Array.from({ length: 460 }, () => [between(-0.97, 0.97), between(-0.97, 0.97)]);
  const silver = [];
  for (let i = 0; i <= GRID; i++) for (let j = 0; j <= GRID; j++) silver.push([gridPoint(i), gridPoint(j)]);

  // Gold: một bảng fact ở giữa, sáu dimension xung quanh, đúng như star schema của dự án
  const tables = [{ x: 0, z: 0, r: 0.27, fact: true }];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.3;
    tables.push({ x: Math.cos(a) * 0.79, z: Math.sin(a) * 0.79, r: 0.17 });
  }

  const drops = Array.from({ length: 460 }, () => {
    const s = cloudPoint(), T = rand() < 0.4 ? tables[0] : pickOne(tables.slice(1));
    return {
      start: rand(), duplicate: rand() < 0.15, lift: s[2], out: T.x < 0 || (T.fact && rand() < 0.5) ? 0 : 1, spread: between(-0.35, 0.35),
      path: [[s[0], s[1]], [between(-0.95, 0.95), between(-0.95, 0.95)],
        [gridPoint(Math.round(between(0, GRID))), gridPoint(Math.round(between(0, GRID)))],
        [T.x + between(-0.8, 0.8) * T.r, T.z + between(-0.8, 0.8) * T.r]]
    };
  });

  /* ---------- Bố cục theo kích thước canvas ---------- */
  function layout() {
    const big = W >= 460;
    const titleFont = `600 ${big ? 17 : 15}px ${FONT}`, noteFont = `400 13px ${FONT}`, chipFont = `600 14px ${FONT}`;
    const labels = hero.layers.map(l => {
      g.font = titleFont;
      let w = g.measureText(text(l.name)).width;
      if (big) { g.font = noteFont; w = Math.max(w, g.measureText(text(l.note)).width); }
      return { name: text(l.name), note: big ? text(l.note) : '', w };
    });
    const left = Math.max(...labels.map(l => l.w)) + (big ? 26 : 12);
    const room = W - left - 3;
    const scale = Math.min(room / 2 / REACH, H * 0.36);
    const cx = left + room / 2, wide = 2 * REACH * scale;

    g.font = chipFont;
    const chipH = 34, chipTop = H - chipH - 2;
    const chipW = hero.outputs.map(n => g.measureText(text(n)).width + 26);
    const half = Math.max(scale * 0.5, chipW[0] / 2 + 8, chipW[1] / 2 + 8);
    const chips = hero.outputs.map((n, i) => ({ name: text(n), x: cx + (i ? half : -half) - chipW[i] / 2, y: chipTop, w: chipW[i], h: chipH }));

    // Chia chiều cao: đám mây dữ liệu thô, Bronze, Silver, Gold. Phần dư thành khoảng cách giữa các tầng.
    const usable = chipTop - (big ? 44 : 34);
    const tall = [Math.min(usable * 0.2, wide * 0.42), Math.min(usable * 0.16, wide * 0.2), Math.min(usable * 0.19, wide * 0.25), Math.min(usable * 0.28, wide * 0.38)];
    const gap = (usable - tall.reduce((a, b) => a + b)) / 3;
    let y = 2;
    const levels = tall.map((h, i) => {
      const top = y;
      y += h + gap;
      if (i === 0) return { top, bottom: top + h, y: top + h / 2, open: h * 0.2 / (NEAR - FAR), lift: h * 0.78 };
      const open = h / (NEAR - FAR);
      return { top, bottom: top + h, y: top + (1 - FAR) * open, open, lift: 0 };
    });
    box = { big, labels, titleFont, noteFont, chipFont, left, scale, cx, chips, levels };
  }

  // Điểm (x, z) trên tầng "level" (có thể là số lẻ khi hạt đang rơi) thành tọa độ màn hình
  function project(x, z, level, lift = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), k = DEPTH / (DEPTH + x * s + z * c);
    const i = Math.min(2, Math.floor(level)), f = level - i, A = box.levels[i], B = box.levels[i + 1];
    return [box.cx + (x * c - z * s) * k * box.scale,
      mix(A.y, B.y, f) + (k - 1) * mix(A.open, B.open, f) * tilt + lift * mix(A.lift, B.lift, f), k];
  }
  const shade = k => 0.45 + 0.55 * clamp((k - FAR) / (NEAR - FAR), 0, 1); // xa thì mờ hơn

  /* ---------- Vẽ ---------- */
  function square(x, y, size) { g.fillRect(x - size / 2, y - size / 2, size, size); }

  function trace(points) {
    g.beginPath();
    points.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
  }

  const corners = (x, z, r, level) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => project(x + a, z + b, level));

  function drawCloud() {
    const small = box.big ? 1 : 0.72, step = box.big ? 1 : 2;
    for (let i = 0; i < cloud.length; i += step) {
      const d = cloud[i], sway = Math.sin(clock * 0.7 + d.sway) * 0.02;
      const [x, y, k] = project(d.p[0] + sway, d.p[1], 0, d.p[2]);
      const size = d.size * k * small, c = COLOR.src.map(v => Math.round(mix(v, 225, d.light * 0.55)));
      const a = shade(k) * mix(0.55, 1, d.light);
      if (d.shape === 'box') { g.fillStyle = rgba(c, a); square(x, y, size); continue; }
      g.strokeStyle = rgba(c, a);
      g.lineWidth = 1.2;
      if (d.shape === 'ring') { g.strokeRect(x - size / 2, y - size / 2, size, size); continue; }
      const dx = Math.cos(d.turn) * size * 0.8, dy = Math.sin(d.turn) * size * 0.8;
      g.beginPath();
      g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy);
      if (d.shape === 'cross') { g.moveTo(x + dy, y - dx); g.lineTo(x - dy, y + dx); }
      g.stroke();
    }
  }

  function drawPlane(level) {
    const c = COLOR[LAYERS[level]];
    trace(corners(0, 0, HALF, level));
    g.fillStyle = rgba(c, 0.08); g.fill();
    g.strokeStyle = rgba(c, 0.5); g.lineWidth = 1; g.stroke();
  }

  function drawPoints(points, level, size, alpha) {
    const c = COLOR[LAYERS[level]], small = box.big ? 1 : 0.7;
    for (const [px, pz] of points) {
      const [x, y, k] = project(px, pz, level);
      g.fillStyle = rgba(c, alpha * shade(k));
      square(x, y, size * k * small);
    }
  }

  function drawStarSchema() {
    const gold = COLOR.gold, thick = box.scale * 0.035;
    const centre = project(0, 0, 3);
    g.strokeStyle = rgba(gold, 0.95);
    g.lineWidth = box.big ? 2 : 1.5;
    tables.slice(1).forEach(T => {
      const p = project(T.x, T.z, 3);
      g.beginPath(); g.moveTo(centre[0], centre[1]); g.lineTo(p[0], p[1]); g.stroke();
    });
    const far = T => T.x * Math.sin(yaw) + T.z * Math.cos(yaw);
    [...tables].sort((a, b) => far(b) - far(a)).forEach(T => {
      const top = corners(T.x, T.z, T.r, 3).map(p => [p[0], p[1] - thick]);
      // Cạnh dày của bảng
      g.fillStyle = '#8d7633';
      top.forEach((p, i) => { const q = top[(i + 1) % 4]; trace([p, q, [q[0], q[1] + thick], [p[0], p[1] + thick]]); g.fill(); });
      // Bảng fact tô đặc; dimension nền tối viền vàng, có dòng tiêu đề
      trace(top);
      g.fillStyle = T.fact ? rgba(gold, 1) : '#1d2233'; g.fill();
      const along = f => [[mix(top[0][0], top[3][0], f), mix(top[0][1], top[3][1], f)], [mix(top[1][0], top[2][0], f), mix(top[1][1], top[2][1], f)]];
      const head = along(T.fact ? 0.22 : 0.34);
      trace([top[0], top[1], head[1], head[0]]);
      g.fillStyle = T.fact ? '#a88b35' : rgba(gold, 1); g.fill();
      g.strokeStyle = T.fact ? '#6f5c22' : rgba(gold, 0.6); g.lineWidth = 1;
      (T.fact ? [0.42, 0.62, 0.82] : [0.67]).forEach(f => {
        const [a, b] = along(f);
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      });
      trace(top);
      g.strokeStyle = rgba(gold, 1); g.lineWidth = box.big ? 1.5 : 1; g.stroke();
    });
  }

  // Các hạt đang rơi từ tầng "from" xuống tầng kế tiếp (3 = từ Gold đến người dùng)
  function drawDrops(from) {
    const A = COLOR[LAYERS[from]], B = COLOR[LAYERS[Math.min(3, from + 1)]], small = box.big ? 1 : 0.75;
    for (const d of drops) {
      const u = ((clock * 0.055 + d.start) % 1) * 4, i = Math.min(3, Math.floor(u));
      if (i !== from) continue;
      const f = ease(clamp((u - i) * 1.45 - 0.225, 0, 1));
      if ((from === 2 && f === 1) || (from === 3 && f === 0)) continue; // không che các bảng ở tầng Gold
      let alpha = Math.min(1, u * 5), x, y, k;
      if (d.duplicate && i > 0) { // bản trùng bị loại trước khi tới Silver
        if (i > 1) continue;
        [x, y, k] = project(d.path[1][0], d.path[1][1], 1 + f * 0.5);
        alpha *= 1 - f;
      } else if (i < 3) {
        const a = d.path[i], b = d.path[i + 1];
        [x, y, k] = project(mix(a[0], b[0], f), mix(a[1], b[1], f), i + f, i ? 0 : d.lift * (1 - f));
      } else {
        const chip = box.chips[d.out], p = project(d.path[3][0], d.path[3][1], 3);
        x = mix(p[0], chip.x + chip.w * (0.5 + d.spread), f); y = mix(p[1], chip.y - 3, f); k = mix(p[2], 1, f);
        alpha = Math.min(1, (1 - f) * 6);
      }
      g.fillStyle = rgba(A.map((v, n) => Math.round(mix(v, B[n], f))), alpha);
      square(x, y, 3.2 * k * small);
    }
  }

  function drawText() {
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    box.labels.forEach((l, i) => {
      const y = box.levels[i].y + (box.big ? 0 : 5);
      g.font = box.titleFont; g.fillStyle = rgba(COLOR[LAYERS[i]], 1); g.fillText(l.name, 0, y);
      if (l.note) { g.font = box.noteFont; g.fillStyle = '#a9b7d3'; g.fillText(l.note, 0, y + 20); }
    });
    g.font = box.chipFont; g.textAlign = 'center'; g.textBaseline = 'middle';
    box.chips.forEach(c => {
      g.fillStyle = rgba(COLOR.gold, 1);
      g.beginPath();
      if (g.roundRect) g.roundRect(c.x, c.y, c.w, c.h, 5); else g.rect(c.x, c.y, c.w, c.h);
      g.fill();
      g.fillStyle = INK; g.fillText(c.name, c.x + c.w / 2, c.y + c.h / 2 + 1);
    });
  }

  function paint() {
    if (!box) return;
    g.clearRect(0, 0, W, H);
    drawCloud(); drawDrops(0);
    drawPlane(1); drawPoints(bronze, 1, 2.5, 0.85); drawDrops(1);
    drawPlane(2); drawPoints(silver, 2, 2.4, 0.9); drawDrops(2);
    drawPlane(3); drawStarSchema(); drawDrops(3);
    drawText();
  }

  /* ---------- Vòng lặp: chỉ chạy khi đang phát và canvas còn trên màn hình ---------- */
  function tick(now) {
    frame = 0;
    if (!playing || !visible) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    if (!drag) yaw += dt * 0.05;
    paint();
    frame = requestAnimationFrame(tick);
  }
  function start() {
    if (frame || !playing || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function setPlaying(on) {
    playing = on;
    pauseBtn.textContent = text(on ? ui.pause : ui.play);
    start();
  }
  function refresh() { if (W && H) { layout(); paint(); } }

  /* ---------- Sự kiện ---------- */
  new ResizeObserver(() => {
    const d = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    g.setTransform(d, 0, 0, d, 0, 0);
    refresh();
  }).observe(canvas);
  new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; start(); }).observe(canvas);

  const setTilt = v => { tilt = clamp(v, 0.35, 1); };
  canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    yaw -= (e.clientX - drag[0]) * 0.008;
    if (e.pointerType !== 'touch') setTilt(tilt + (e.clientY - drag[1]) * 0.004);
    drag = [e.clientX, e.clientY];
    paint();
  });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { drag = null; }));
  canvas.addEventListener('keydown', e => {
    const move = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, -0.06], ArrowDown: [0, 0.06] }[e.key];
    if (!move) return;
    e.preventDefault();
    yaw += move[0]; setTilt(tilt + move[1]);
    paint();
  });
  pauseBtn.addEventListener('click', () => setPlaying(!playing));
  document.getElementById('reset').addEventListener('click', () => { yaw = VIEW.yaw; tilt = VIEW.tilt; paint(); });
  calm.addEventListener('change', () => { if (calm.matches) setPlaying(false); });
  document.addEventListener('langchange', () => { setPlaying(playing); refresh(); });
  if (document.fonts) {
    document.fonts.ready.then(refresh);
    document.fonts.addEventListener('loadingdone', refresh);
  }
  setPlaying(playing);

  // Dùng để kiểm tra bố cục: đặt góc nhìn rồi trả về vị trí các thành phần (px)
  window.flow3d = {
    look(y, v = VIEW.tilt) { yaw = y; setTilt(v); paint(); return this.state(); },
    state: () => ({
      yaw, tilt, clock, playing, running: !!frame, W, H, left: box.left,
      chips: box.chips.map(({ x, y, w, h }) => ({ x, y, w, h })),
      labels: box.labels.map((l, i) => ({ w: l.w, y: box.levels[i].y })),
      planes: [1, 2, 3].map(n => corners(0, 0, HALF, n).map(p => [p[0], p[1]])),
      cloud: cloud.map(d => project(d.p[0], d.p[1], 0, d.p[2]).slice(0, 2))
    })
  };
})();
