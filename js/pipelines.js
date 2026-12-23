/*
 * Dựng các phần có dữ liệu từ content.js: sơ đồ pipeline, khung giải thích, bộ lọc,
 * chuyển ngôn ngữ, chạy thử pipeline và nút sao chép. Muốn đổi chữ thì sửa content.js.
 */
(() => {
  'use strict';

  const DATA = window.PORTFOLIO;
  const { pipelines, ui } = DATA;
  const LANG_KEY = 'portfolio-lang';
  const STEP_MS = 3000; // thời gian dừng ở mỗi bước khi chạy thử (mili giây)

  const $ = s => document.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const phone = matchMedia('(max-width: 720px)');

  let lang = 0; // 0 = tiếng Việt, 1 = English
  let filter = 'all';
  let walk = null; // { p, order, i, timer } khi một pipeline đang chạy thử
  const selected = Object.fromEntries(pipelines.map(p => [p.id, p.selected]));
  const trail = {}; // các bước đã đi qua của từng pipeline

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const raw = v => (Array.isArray(v) ? v[lang] : v);
  const t = v => esc(raw(v));

  const ICONS = {
    db: '<ellipse cx="13" cy="6" rx="8" ry="3"/><path d="M5 6v14c0 1.7 3.6 3 8 3s8-1.3 8-3V6M5 13c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    file: '<path d="M7 3h8l5 5v15H7zM15 3v5h5M10 13h7M10 17h7"/>',
    queue: '<path d="M3 7h20M3 13h20M3 19h20"/><path d="M8 5v4M15 5v4M11 11v4M18 11v4M7 17v4M14 17v4"/>',
    fn: '<path d="M15 3 6 15h7l-2 8 9-12h-7z"/>',
    pin: '<path d="M13 23s7-7.5 7-13a7 7 0 0 0-14 0c0 5.5 7 13 7 13z"/><circle cx="13" cy="10" r="2.5"/>',
    web: '<circle cx="13" cy="13" r="10"/><path d="M3 13h20M13 3c6 6 6 14 0 20M13 3c-6 6-6 14 0 20"/>',
    bucket: '<path d="M4 6h18l-2.5 17h-13zM5 12h16"/>',
    star: '<circle cx="13" cy="13" r="3"/><path d="M13 10V5M13 16v5M10.4 11.5 6 9M15.6 14.5 20 17M15.6 11.5 20 9M10.4 14.5 6 17"/><path d="M12 3h2v2h-2zM12 21h2v2h-2zM4 7.5h2v2H4zM20 16.5h2v2h-2zM20 7.5h2v2h-2zM4 16.5h2v2H4z"/>',
    chart: '<path d="M4 3v20h19M9 19v-6M14 19V8M19 19v-9"/>',
    check: '<path d="M13 3l9 3v7c0 5-4 8.5-9 10-5-1.5-9-5-9-10V6zM9 13l3 3 5-6"/>',
    filter: '<path d="M3 4h20l-8 10v8l-4-2v-6z"/>',
    stop: '<path d="M9 3h8l6 6v8l-6 6H9l-6-6V9zM9 9l8 8M17 9l-8 8"/>',
    time: '<circle cx="13" cy="13" r="10"/><path d="M13 7v6l4 3"/>',
    vec: '<circle cx="6" cy="19" r="2"/><circle cx="19" cy="7" r="2"/><circle cx="19" cy="19" r="2"/><circle cx="9" cy="7" r="2"/><path d="M8 18l9-10M8 19h9M7 17l1.5-8"/>',
    text: '<path d="M4 6h18M4 11h12M4 16h7"/><circle cx="18" cy="18" r="4"/><path d="m21 21 2 2"/>',
    merge: '<path d="M4 5c8 0 6 8 12 8M4 21c8 0 6-8 12-8h7M19 9l4 4-4 4"/>',
    ask: '<path d="M4 4h18v14h-9l-5 5v-5H4zM9 9h8M9 13h5"/>',
    bot: '<path d="M5 9h16v12H5zM13 9V4M2 14v3M24 14v3M10 17h6"/><circle cx="10" cy="13.5" r=".8"/><circle cx="16" cy="13.5" r=".8"/><circle cx="13" cy="3.5" r="1"/>',
    api: '<path d="M9 7l-6 6 6 6M17 7l6 6-6 6M15 4l-4 18"/>'
  };
  const icon = name => `<svg viewBox="0 0 26 26" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  const runLabel = on => `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${on ? 'M2 2h8v8H2z' : 'M3 1.5 10.5 6 3 10.500z'}"/></svg>${t(on ? ui.stop : ui.run)}`;
  const repoLink = repo => `<a href="${DATA.github}/${repo}" target="_blank" rel="noopener">${t(ui.source)}</a>`;
  const tagList = items => `<ul class="tags">${items.map(x => `<li>${t(x)}</li>`).join('')}</ul>`;

  /* ---------- Dựng HTML ---------- */
  const nodeHTML = (p, key) => {
    const n = p.nodes[key];
    return `<button type="button" class="node s-${n.layer}" id="${p.id}-${key}" data-pipeline="${p.id}" data-node="${key}" aria-controls="info-${p.id}">${icon(n.icon)}<b>${t(n.name)}</b><i>${t(n.sub)}</i></button>`;
  };

  const pipelineHTML = p => `
    <article class="proj" id="p-${p.id}" aria-labelledby="t-${p.id}"${isShown(p) ? '' : ' hidden'}>
      <div class="ptop">
        <div><h3 id="t-${p.id}">${t(p.title)}</h3><p class="kind">${t(p.kind)}</p></div>
        <p>${t(p.desc)}</p>
      </div>
      <div class="pipe" data-pipe="${p.id}">
        <div class="pbar">
          <button type="button" class="run" id="run-${p.id}" data-run="${p.id}">${runLabel(false)}</button>
          <span class="step" id="step-${p.id}"></span>
        </div>
        <div class="dag">
          <svg class="wires" aria-hidden="true"></svg>
          <div class="cols">${p.stages.map(s => `<div class="col${s.length === 1 ? ' one' : ''}">${s.map(k => nodeHTML(p, k)).join('')}</div>`).join('')}</div>
        </div>
        <div class="info" id="info-${p.id}" aria-live="polite"><div class="in"></div></div>
      </div>
      <div class="pend">
        <dl class="nums">${p.metrics.map(m => `<div><dt>${t(m.value)}</dt><dd>${t(m.label)}</dd></div>`).join('')}</dl>
        <div>${tagList(p.tags)}<p class="src">${p.repo ? repoLink(p.repo) : t(ui.noSource)}</p></div>
      </div>
    </article>`;

  const isShown = p => filter === 'all' || filter === p.category;

  function render() {
    $('#filters').innerHTML = DATA.filters.map(f => {
      const count = f.id === 'all' ? pipelines.length : pipelines.filter(p => p.category === f.id).length;
      return `<button type="button" id="f-${f.id}" data-filter="${f.id}" aria-pressed="${f.id === filter}">${t(f.name)} (${count})</button>`;
    }).join('');

    resizer.disconnect();
    viewer.disconnect();
    $('#projects').innerHTML = pipelines.map(pipelineHTML).join('');

    $('#small').innerHTML = DATA.small.map(s => `
      <li>
        <div><h3>${t(s.title)}</h3>${repoLink(s.repo)}</div>
        <div class="mini">${s.flow.map((f, i) => (i ? `<i class="s-${f.layer}"></i>` : '') + `<span class="s-${f.layer}">${t(f.name)}</span>`).join('')}</div>
        <p>${t(s.text)}</p>
      </li>`).join('');

    const { layers, steps, rows } = DATA.compare;
    const cells = list => list.map((x, i) => `<span class="s-${layers[i]}">${t(x)}</span>`).join('');
    $('#twin').innerHTML = `<div class="row steps"><b></b>${cells(steps)}</div>` +
      rows.map(r => `<div class="row"><b>${t(r.name)}</b>${cells(r.cells)}</div>`).join('');

    $('#xp').innerHTML = DATA.experience.map(x =>
      `<li><b>${t(x.title)}</b>${x.time ? `<small>${t(x.time)}</small>` : ''}${x.text ? `<p>${t(x.text)}</p>` : ''}</li>`).join('');
    $('#kit').innerHTML = DATA.toolkit.map(g => `<div class="g"><p>${t(g.group)}</p>${tagList(g.items)}</div>`).join('');

    pipelines.forEach(p => { fitInspector(p); select(p, selected[p.id]); });
    $$('.dag').forEach(d => resizer.observe(d));
    $$('.pipe').forEach(d => viewer.observe(d));
  }

  /* ---------- Chọn bước, khung giải thích, đường nối ---------- */
  const infoHTML = n => `<b>${t(n.name)}</b><p>${t(n.text)}</p>`;

  function select(p, key) {
    const n = p.nodes[key];
    selected[p.id] = key;
    $$(`#p-${p.id} .node`).forEach(b => b.setAttribute('aria-pressed', b.dataset.node === key));
    const box = $(`#info-${p.id}`);
    box.className = `info s-${n.layer}`;
    box.firstElementChild.innerHTML = infoHTML(n);
    drawWires(p);
  }

  // Giữ khung giải thích cao bằng đoạn dài nhất, để trang không nhảy khi đổi bước
  function fitInspector(p) {
    const box = $(`#info-${p.id}`), inner = box.firstElementChild;
    if (!box.offsetWidth) return;
    const now = inner.innerHTML;
    inner.style.minHeight = '';
    let max = 0;
    Object.values(p.nodes).forEach(n => {
      inner.innerHTML = infoHTML(n);
      max = Math.max(max, inner.offsetHeight);
    });
    inner.innerHTML = now;
    inner.style.minHeight = `${max}px`;
    box.parentElement.style.setProperty('--info-h', `${box.offsetHeight}px`);
  }

  function drawWires(p) {
    const dag = $(`#p-${p.id} .dag`);
    if (!dag || !dag.clientWidth) return;
    const o = dag.getBoundingClientRect();
    const vertical = getComputedStyle(dag.querySelector('.cols')).flexDirection === 'column';
    const seen = trail[p.id];
    dag.classList.toggle('walked', !!seen);
    dag.querySelector('.wires').innerHTML = p.links.filter(([a, b]) => p.nodes[a] && p.nodes[b]).map(([a, b]) => {
      const A = $(`#${p.id}-${a}`).getBoundingClientRect(), B = $(`#${p.id}-${b}`).getBoundingClientRect();
      let d;
      if (vertical) {
        const x = A.left + A.width / 2 - o.left, y = A.bottom - o.top + 3;
        const X = B.left + B.width / 2 - o.left, Y = B.top - o.top - 3, m = (y + Y) / 2;
        d = `M${x} ${y}C${x} ${m} ${X} ${m} ${X} ${Y}`;
      } else {
        const x = A.right - o.left + 3, y = A.top + A.height / 2 - o.top;
        const X = B.left - o.left - 3, Y = B.top + B.height / 2 - o.top, m = (x + X) / 2;
        d = `M${x} ${y}C${m} ${y} ${m} ${Y} ${X} ${Y}`;
      }
      const lit = seen ? seen.has(a) && seen.has(b) : a === selected[p.id] || b === selected[p.id];
      const c = `s-${p.nodes[b].layer}${lit ? ' on' : ''}`;
      return `<path class="l ${c}" data-link="${a}-${b}" d="${d}"/><path class="d ${c}" d="${d}"/>`;
    }).join('');
  }

  const widths = new WeakMap();
  const resizer = new ResizeObserver(entries => entries.forEach(({ target }) => {
    const p = pipelines.find(x => x.id === target.parentElement.dataset.pipe);
    if (widths.get(target) !== target.clientWidth) {
      widths.set(target, target.clientWidth);
      fitInspector(p);
    }
    drawWires(p);
  }));

  // Chỉ cho đường nối chuyển động khi sơ đồ đang ở trên màn hình; ra khỏi màn hình thì dừng chạy thử
  const viewer = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    target.classList.toggle('live', isIntersecting);
    if (!isIntersecting && walk && walk.p.id === target.dataset.pipe) stopWalk();
  }), { rootMargin: '-68px 0px 0px' });

  /* ---------- Chạy thử pipeline ---------- */
  function startWalk(p) {
    stopWalk();
    trail[p.id] = new Set();
    walk = { p, order: p.stages.flat(), i: -1, timer: 0 };
    $(`#run-${p.id}`).innerHTML = runLabel(true);
    nextStep();
  }

  function nextStep() {
    const { p, order } = walk;
    walk.i += 1;
    if (walk.i >= order.length) { stopWalk(true); return; }
    trail[p.id].add(order[walk.i]);
    $(`#step-${p.id}`).textContent = `${raw(ui.step)} ${walk.i + 1}/${order.length}`;
    select(p, order[walk.i]);
    // Trên điện thoại sơ đồ dài hơn màn hình nên trang cuộn nhẹ theo bước đang chạy
    if (phone.matches) $(`#${p.id}-${order[walk.i]}`).scrollIntoView({ block: 'nearest' });
    walk.timer = setTimeout(nextStep, STEP_MS);
  }

  // finished = đã đi hết: giữ các đường nối sáng cho đến khi người xem chọn bước khác
  function stopWalk(finished) {
    if (!walk) return;
    const { p, timer } = walk;
    clearTimeout(timer);
    walk = null;
    $(`#run-${p.id}`).innerHTML = runLabel(false);
    $(`#step-${p.id}`).textContent = '';
    if (!finished) { delete trail[p.id]; drawWires(p); }
  }

  /* ---------- Bộ lọc ---------- */
  function setFilter(id) {
    stopWalk();
    filter = id;
    $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === id));
    pipelines.forEach(p => { $(`#p-${p.id}`).hidden = !isShown(p); });
  }

  /* ---------- Sao chép email, số điện thoại ---------- */
  async function copy(btn) {
    let ok = false;
    // Khung nhúng có thể cấm clipboard; hỏi trước để không sinh lỗi trong console
    const policy = document.featurePolicy;
    try {
      if (policy && !policy.allowsFeature('clipboard-write')) throw new Error('blocked');
      await navigator.clipboard.writeText(btn.dataset.copy);
      ok = true;
    } catch {
      // Trình duyệt chặn clipboard: bôi chọn chữ, thử cách cũ, không được thì báo cho người xem
      const range = document.createRange(), picked = getSelection();
      range.selectNodeContents(btn.previousElementSibling);
      picked.removeAllRanges();
      picked.addRange(range);
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      if (ok) picked.removeAllRanges();
    }
    $('#copy-status').textContent = ok ? '' : raw(ui.copyFailed);
    if (!ok) return;
    btn.textContent = raw(ui.copied);
    clearTimeout(btn.timer);
    btn.timer = setTimeout(() => { btn.textContent = raw(ui.copy); }, 1600);
  }

  /* ---------- Sự kiện ---------- */
  document.addEventListener('click', e => {
    const hit = s => e.target.closest(s);
    let b;
    if ((b = hit('.node'))) {
      const p = pipelines.find(x => x.id === b.dataset.pipeline);
      stopWalk();
      delete trail[p.id];
      select(p, b.dataset.node);
      // Trên điện thoại khung giải thích nằm sát đáy, nên kéo bước vừa chạm ra khỏi phía sau nó
      if (phone.matches) b.scrollIntoView({ block: 'nearest' });
    } else if ((b = hit('[data-run]'))) {
      if (walk && walk.p.id === b.dataset.run) stopWalk();
      else startWalk(pipelines.find(x => x.id === b.dataset.run));
    } else if ((b = hit('[data-filter]'))) {
      setFilter(b.dataset.filter);
    } else if ((b = hit('[data-copy]'))) {
      copy(b);
    } else if ((b = hit('[data-lang]'))) {
      setLang(+b.dataset.lang);
    }
  });

  /* ---------- Ngôn ngữ ---------- */
  $$('[data-en]').forEach(e => { e.dataset.vi = e.textContent; });
  $$('[data-en-label]').forEach(e => { e.dataset.viLabel = e.getAttribute('aria-label'); });

  function setLang(l) {
    stopWalk();
    lang = l;
    document.documentElement.lang = l ? 'en' : 'vi';
    $$('[data-en]').forEach(e => { e.textContent = l ? e.dataset.en : e.dataset.vi; });
    $$('[data-en-label]').forEach(e => e.setAttribute('aria-label', l ? e.dataset.enLabel : e.dataset.viLabel));
    $$('[data-copy]').forEach(b => { clearTimeout(b.timer); b.textContent = raw(ui.copy); });
    $('#copy-status').textContent = '';
    $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.lang === l));
    render();
    document.dispatchEvent(new Event('langchange')); // flow3d.js vẽ lại chữ trên canvas
    try { localStorage.setItem(LANG_KEY, l ? 'en' : 'vi'); } catch { /* trình duyệt chặn lưu trữ */ }
  }

  /* ---------- Thanh tiến trình và mục đang xem ---------- */
  const sections = ['work', 'more', 'about', 'contact'].map(id => document.getElementById(id));
  function onScroll() {
    const h = document.documentElement, max = Math.max(1, h.scrollHeight - h.clientHeight);
    $('#bar').style.transform = `scaleX(${Math.min(1, h.scrollTop / max)})`;
    let cur = '';
    sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.4) cur = s.id; });
    if (h.scrollTop > max - 4) cur = 'contact';
    $$('.top nav a').forEach(a => (a.hash === `#${cur}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }
  addEventListener('scroll', onScroll, { passive: true });

  let saved = 'vi';
  try { saved = localStorage.getItem(LANG_KEY) || 'vi'; } catch { /* trình duyệt chặn lưu trữ */ }
  setLang(saved === 'en' ? 1 : 0);
  onScroll();
  if (document.fonts) document.fonts.ready.then(() => pipelines.forEach(p => { fitInspector(p); drawWires(p); }));
})();
