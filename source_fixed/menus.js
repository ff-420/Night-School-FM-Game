/* Night School FM: menus. Plain globals, no imports.
   homeMenu, lessonsMenu, titleCard, gridNav, plus helpers escHTML, starsHTML, handsHTML, wordmarkSVG. */
var hubMenu, homeMenu, lessonsMenu, titleCard, gridNav, escHTML, starsHTML, handsHTML, wordmarkSVG;
(function () {
  escHTML = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clampStars = n => Math.max(0, Math.min(3, Math.floor(+n) || 0));
  starsHTML = (n, cls) => { n = clampStars(n);
    return `<span class="stars ${escHTML(cls || '')}" role="img" aria-label="${n} of 3 lanterns lit">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`; };
  handsHTML = h => { const s = String(h == null ? '' : h).trim().toLowerCase(); if (!s) return '';
    const both = /both|two|together|^b$|^2$|^(lr|rl)$|^r\W+l$|^l\W+r$/.test(s);
    if (both) return '<span class="chip b">Both hands</span>';
    if (/^(r|rh|right.*)$/.test(s)) return '<span class="chip r">Right hand</span>';
    if (/^(l|lh|left.*)$/.test(s)) return '<span class="chip l">Left hand</span>';
    return `<span class="chip">${escHTML(h)}</span>`; };

  function icon(id, title) {
    if (typeof ICONS !== 'undefined' && !ICONS[id]) id = { songs: 'star', arcade: 'blitz', station: 'mic', more: 'settings' }[id] || id;
    let u = ''; try { if (typeof iconURL === 'function' && (typeof ICONS === 'undefined' || ICONS[id])) u = iconURL(id) || ''; } catch (e) { /* unknown icon: use the letter */ }
    return u ? `<img src="${escHTML(u)}" alt="">` : `<b aria-hidden="true">${escHTML(String(title || id || '?').charAt(0).toUpperCase())}</b>`;
  }

  /* ---- wordmark: hand-set 8px-high letters, two-pixel strokes ---- */
  const G = {
    N: '1100011 1110011 1111011 1111111 1101111 1100111 1100011 1100011', I: '1111 1111 0110 0110 0110 0110 1111 1111',
    G: '011111 111111 110000 110111 110111 110011 111111 011111', H: '110011 110011 110011 111111 111111 110011 110011 110011',
    T: '111111 111111 001100 001100 001100 001100 001100 001100', S: '011111 111111 110000 111110 011111 000011 111111 111110',
    C: '011111 111111 110000 110000 110000 110000 111111 011111', O: '011110 111111 110011 110011 110011 110011 111111 011110',
    L: '110000 110000 110000 110000 110000 110000 111111 111111', F: '111111 111111 110000 111110 111110 110000 110000 110000',
    M: '11000011 11100111 11111111 11111111 11011011 11000011 11000011 11000011'
  };
  wordmarkSVG = function () {
    const ink = '#120c26', lay = (word, x, y, k = 1) => { const px = [];
      for (const ch of word) { const r = G[ch].split(' ');
        r.forEach((l, j) => [...l].forEach((b, i) => { if (+b) for (let u = 0; u < k; u++) for (let v = 0; v < k; v++) px.push([x + i * k + u, y + j * k + v]); }));
        x += (r[0].length + 1) * k; } return px; };
    const path = set => { // merge horizontal runs
      const rows = {}; set.forEach(([x, y]) => (rows[y] = rows[y] || new Set()).add(x)); let d = '';
      for (const y in rows) { const xs = [...rows[y]].sort((a, b) => a - b); for (let i = 0; i < xs.length;) { let j = i; while (xs[j + 1] === xs[j] + 1) j++; d += `M${xs[i]} ${y}h${j - i + 1}v1h-${j - i + 1}z`; i = j + 1; } }
      return d; };
    const grow = (px, down) => { const o = []; px.forEach(([x, y]) => { for (let a = -1; a < 2; a++) for (let b = -1; b <= down; b++) o.push([x + a, y + b]); }); return o; };
    // each word is filled with the evening sky, dithered between bands
    const SKY = ['#fff4e0', '#fff4e0', '#ffe07a', '#ffcc3d', '#ffcc3d', '#ff9a4a', '#ff7a4a', '#e2482d'];
    const fill = (px, y0) => { const by = {}; px.forEach(([x, y]) => { let r = y - y0; if ((r === 1 || r === 4 || r === 6) && (x + y) % 2) r++; (by[SKY[r]] = by[SKY[r]] || []).push([x, y]); });
      return Object.entries(by).map(([c, s]) => `<path fill="${c}" d="${path(s)}"/>`).join(''); };
    const l1 = lay('NIGHT', 1, 8), l2 = lay('SCHOOL', 1, 20), fm = lay('FM', 50, 11, 2), down = px => px.map(([x, y]) => [x, y + 1]);
    const oct = (x, y, w, h, c, f) => `<path fill="${f}" d="M${x + c} ${y}h${w - 2 * c}v1h1v1h1v1h1v${h - 2 * c}h-1v1h-1v1h-1v1h-${w - 2 * c}v-1h-1v-1h-1v-1h-1v-${h - 2 * c}h1v-1h1v-1h1z"/>`;
    return `<svg class="wordmark" viewBox="-1 0 87 33" role="img" aria-label="Night School FM" shape-rendering="crispEdges">
<path fill="${ink}" d="M64 3h2v5h-2zM62 5h6v1h-6z"/><path class="beacon" fill="#ff5a3c" d="M64 1h2v2h-2z"/>
<path class="wave" fill="#4fd96b" d="M61 1h1v3h-1zM68 1h1v3h-1z"/><path class="wave w2" fill="#4fd96b" d="M58 0h1v5h-1zM71 0h1v5h-1z"/>
${oct(45, 6, 40, 26, 3, ink)}${oct(46, 7, 38, 23, 3, '#4fd96b')}${oct(47, 8, 36, 21, 3, '#2b1d5c')}
<path fill="#7d1d12" d="${path(down(down(fm)))}"/><path fill="#e2482d" d="${path(fm)}"/><path fill="#ff9c84" d="${path(fm.filter(p => p[1] === 11))}"/>
<path fill="${ink}" d="${path([...grow(l1, 3), ...grow(l2, 3)])}"/><path fill="#8f2415" d="${path(down([...l1, ...l2]))}"/>${fill(l1, 8)}${fill(l2, 20)}
</svg>`;
  };

  /* ---- keyboard navigation ---- */
  const SEL = 'button,a[href],select,input,[tabindex]:not([tabindex="-1"])';
  const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  gridNav = function (container) {
    if (container._gridNavOff) return container._gridNavOff;
    const items = () => [...container.querySelectorAll(SEL)].filter(e => !e.disabled && e.getClientRects().length);
    const go = el => { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
    const onKey = e => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const at = document.activeElement, inside = at && at !== container && container.contains(at);
      const idle = !at || at === document.body || at === container;
      if (!inside && !idle) return;
      if (!container.isConnected || !container.getClientRects().length) return;
      if (e.key === 'Enter' && inside) {
        if (e.repeat) return;
        if (at.matches('input[type=checkbox]') || !at.matches('button,a[href],select,input,textarea')) { e.preventDefault(); at.click(); }
        return; // real buttons and links activate natively
      }
      const d = DIR[e.key]; if (!d) return;
      if (inside && (at.matches('select,textarea') || (at.matches('input') && at.type !== 'checkbox'))) return;
      const all = items(); if (!all.length) return;
      e.preventDefault();
      if (!inside) return go(container.querySelector('[data-first]') || all[0]);
      const a = at.getBoundingClientRect(); let best = null, bs = Infinity;
      for (const el of all) { if (el === at) continue; const b = el.getBoundingClientRect();
        // distance past our edge in the travel direction, then sideways gap, then centre offset
        const along = d[0] > 0 ? b.left - a.right : d[0] < 0 ? a.left - b.right : d[1] > 0 ? b.top - a.bottom : a.top - b.bottom;
        if (along < -6) continue;
        const gap = d[0] ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
        if (d[0] && b.top >= a.bottom - 6 || d[0] && b.bottom <= a.top + 6) continue; // left/right stay on the row
        const off = d[0] ? Math.abs((a.top + a.bottom - b.top - b.bottom) / 2) : Math.abs(a.left - b.left);
        const s = along * 4 + gap * 3 + off * .5; if (s < bs) { bs = s; best = el; } }
      if (best) go(best);
    };
    document.addEventListener('keydown', onKey);
    return container._gridNavOff = () => { document.removeEventListener('keydown', onKey); delete container._gridNavOff; };
  };

  function mount(panel, html) {
    if (panel._menuOff) { panel._menuOff(); panel._menuOff = null; }
    panel.innerHTML = html; panel.scrollTop = 0; gridNav(panel);
    const f = panel.querySelector('[data-first]'); if (f) f.focus({ preventScroll: true });
  }
  const call = (f, ...a) => { if (typeof f === 'function') f(...a); };

  /* ---- home ---- */
  const TINT = { arcade: 'violet', station: 'green', more: 'blue', lessons: 'blue', songs: 'pink', daily: 'red', blitz: 'violet', lab: 'teal', ear: 'gem', free: 'green', juke: 'pink', report: 'blue', office: 'red', shop: 'teal', settings: 'violet' };
  homeMenu = function (panel, o) {
    o = o || {}; const n = o.next, tiles = o.tiles || [];
    mount(panel, `<div class="menu home">${wordmarkSVG()}
${o.coins == null && o.streak == null ? '' : `<div class="tally">${o.coins == null ? '' : `<span class="chip coin">${escHTML(o.coins)} coins</span>`}${o.streak == null ? '' : `<span class="chip">${escHTML(o.streak)}-day streak</span>`}</div>`}
${n ? `<button type="button" class="go" data-first><span class="ic">${icon('lessons', '▶')}</span><span class="tx"><span class="k">Next lesson</span><span class="t">${escHTML(n.title)}</span><span class="s">${escHTML(n.sub)}</span></span><span class="p">Continue</span></button>` : ''}
<div class="tiles">${tiles.map((t, i) => `<button type="button" class="tile" data-i="${i}" ${!n && !i ? 'data-first' : ''} style="--g:var(--gem${{ gem: '' }[TINT[t.id]] ?? '-' + (TINT[t.id] || 'blue')})"><span class="ic">${icon(t.id, t.title)}</span><span class="tx"><b>${escHTML(t.title)}</b><span>${escHTML(t.sub)}</span></span></button>`).join('')}</div></div>`);
    if (typeof MENU3D !== 'undefined') MENU3D.dress(panel, i => TINT[tiles[i].id] || 'blue');
    const go = panel.querySelector('.go'); if (go) go.onclick = () => call(o.onContinue);
    panel.querySelectorAll('.tile').forEach(b => b.onclick = () => call(o.onPick, tiles[+b.dataset.i].id));
  };

  /* ---- a shelf of tiles: Arcade and More ---- */
  hubMenu = function (panel, o) { const T = o.tiles || [], C = ['red', 'blue', 'teal', 'pink', 'violet', 'green'];
    mount(panel, `<div class="menu hub"><div class="tiles">${T.map((t, i) => `<button type="button" class="tile" data-i="${i}" ${i ? '' : 'data-first'} style="--g:var(--gem-${C[i % 6]})"><span class="ic">${icon(t.id, t.title)}</span><span class="tx"><b>${escHTML(t.title)}</b><span>${escHTML(t.sub)}</span></span></button>`).join('')}</div></div>`);
    panel.querySelectorAll('.tile').forEach(b => b.onclick = () => call(o.onPick, T[+b.dataset.i].id)); };

  /* ---- lessons ---- */
  const ROOF = '<svg viewBox="0 0 52 30" aria-hidden="true"><path fill="#120c26" d="M4 14h20v16H4zM34 4h2v26h-2zM29 8h12v1H29zM31 12h8v1h-8zM24 25h28v2H24zM28 27h1v3h-1zM41 27h1v3h-1zM50 27h1v3h-1z"/><path fill="#3b2f70" d="M5 15h18v15H5z"/><path fill="#8a78c9" d="M5 15h18v3H5z"/><path fill="#120c26" d="M8 20h6v10H8z"/><path fill="#ffcc3d" d="M9 21h4v9H9zM17 21h4v4h-4z"/><path fill="#e2482d" d="M34 2h2v3h-2z"/></svg>';
  lessonsMenu = function (panel, o) {
    o = o || {}; const units = [], by = new Map();
    (o.stages || []).forEach((s, i) => { const k = String(s.unit == null ? '' : s.unit); if (!by.has(k)) { by.set(k, []); units.push(k); } by.get(k).push(i); });
    const st = o.stages || [];
    const recI = st.findIndex(s => s.rec);
    const floors = units.map((u, f) => { const ids = by.get(u), lit = ids.reduce((a, i) => a + clampStars(st[i].stars), 0);
      return `<section class="floor" aria-label="${escHTML(f ? 'Floor ' + f : 'Ground floor')}"><header><b aria-hidden="true">${f || 'G'}</b><h2>${escHTML(/^\d+$/.test(u) ? 'Unit ' + u : u || 'Lessons')}</h2><span aria-label="${lit} of ${ids.length * 3} lanterns lit">${lit}/${ids.length * 3}</span></header><div class="rooms">${ids.map(i => { const s = st[i], r = i === recI;
        return `<button type="button" class="room${clampStars(s.stars) ? ' lit' : ''}${r ? ' rec' : ''}" data-i="${i}" ${r || (recI < 0 && !i) ? 'data-first' : ''}${r ? ' aria-describedby="lift-note"' : ''}><span class="t">${escHTML(s.title)}</span><span class="f">${handsHTML(s.hands)}${starsHTML(s.stars)}</span></button>`; }).join('')}</div></section>`; }).reverse().join('');
    mount(panel, `<div class="menu tower"><div class="roof">${ROOF}<p id="lift-note">${recI < 0 ? 'Start at the ground floor and climb.' : 'The lift is waiting at your next lesson.'}</p></div>
<div class="block"><div class="shaft" aria-hidden="true"${units.length ? '' : ' hidden'}><div class="car"><div class="rope"></div><div class="box"></div></div></div>${floors}</div><div class="street" aria-hidden="true"></div></div>`);
    panel.querySelectorAll('.room').forEach(b => b.onclick = () => call(o.onPick, st[+b.dataset.i].id));
    const car = panel.querySelector('.car'), shaft = panel.querySelector('.shaft'), block = panel.querySelector('.block'), stop = panel.querySelector('.room[data-first]');
    if (!stop) return;
    const yOf = () => { const b = block.getBoundingClientRect(), r = stop.getBoundingClientRect(); return Math.round(r.top + r.height / 2 - b.top - block.clientTop); };
    shaft.style.overflow = 'hidden';
    car.style.transition = 'none'; car.style.transform = `translateY(${block.clientHeight - 44}px)`; car.getBoundingClientRect(); car.style.transition = '';
    const place = () => { car.style.transform = `translateY(${yOf()}px)`; };
    const centre = () => { const p = panel.getBoundingClientRect(), r = stop.getBoundingClientRect(); panel.scrollTop += r.top + r.height / 2 - p.top - p.height / 2; };
    centre(); requestAnimationFrame(place);
    if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(place); ro.observe(block); panel._menuOff = () => ro.disconnect(); }
  };

  /* ---- first run ---- */
  titleCard = function (panel, o) {
    o = o || {};
    mount(panel, `<div class="menu home first">${wordmarkSVG()}<div class="card"><p>Notes fall towards the keys. Play each one as it lands, on your own piano or on this Mac.</p>
<div class="row"><button type="button" class="btn hot big" data-first id="start-mic">Start with microphone</button><button type="button" class="btn big" id="start-keys">Start without it</button></div>
<label><input type="checkbox" id="voicebox" checked> Read the professor’s lines aloud</label></div></div>`);
    if (typeof MENU3D !== 'undefined') MENU3D.dress(panel, () => 'blue');
    panel.querySelector('#start-mic').onclick = () => call(o.onMic);
    panel.querySelector('#start-keys').onclick = () => call(o.onKeys);
  };
})();
