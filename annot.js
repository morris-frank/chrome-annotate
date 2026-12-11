// Page-annotation bookmarklet: click elements, add a note, copy everything as Markdown.
// Point-and-click or drag a box (Wrap: fully inside; Touch: overlapping). Visible means active: the bookmark
// toggles the tool, ✕ or Esc closes it. Notes persist per site across navigation and reloads; Cut and Tasks
// copy the notes then clear them.
(() => {
  if (window.__annot) return window.__annot();
  const KEY = '__annot_notes', Z = 2147483647;
  let notes = []; try { notes = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch {} };
  const mk = (tag, style, html) => { const e = document.createElement(tag); Object.assign(e.style, style); if (html) e.innerHTML = html; return e; };
  const ui = mk('div', { all: 'initial' });
  const band = mk('div', { position: 'fixed', pointerEvents: 'none', border: '1px dashed #e5484d', background: 'rgba(229,72,77,.06)', zIndex: Z, display: 'none' });
  const box = mk('div', { position: 'fixed', pointerEvents: 'none', outline: '2px solid #e5484d', background: 'rgba(229,72,77,.08)', zIndex: Z, display: 'none' });
  // The toolbar lives in a shadow root so page CSS can't restyle its buttons.
  const bar = mk('div', { position: 'fixed', right: '12px', bottom: '12px', zIndex: Z });
  const icon = d => `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  bar.attachShadow({ mode: 'open' }).innerHTML = `<style>
    .bar { font: 13px system-ui,sans-serif; background: #111; color: #eee; padding: 6px 8px; border-radius: 10px; display: flex; gap: 4px; align-items: center; box-shadow: 0 4px 16px rgba(0,0,0,.3); }
    .label { padding: 0 6px; color: #aaa; white-space: nowrap; }
    button { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 9px; border-radius: 6px; color: #eee; cursor: pointer; white-space: nowrap; }
    button:hover { background: #2a2a2a; }
    button:focus-visible { outline: 2px solid #e5484d; outline-offset: 1px; }
    button.on { background: #e5484d; color: #fff; }
    button.icon { padding: 0 7px; }
    .seg { padding: 2px; background: #222; gap: 2px; }
    .seg:hover { background: #222; }
    .seg span { padding: 3px 8px; border-radius: 4px; color: #999; }
    .seg span.on { background: #eee; color: #111; }
  </style><div class="bar"><span class="label"></span>
    <button class="seg" title="Box select: Touch = overlapping, Wrap = fully inside"><span class="on">Touch</span><span>Wrap</span></button>
    <button title="Copy notes as Markdown and clear them">${icon('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>')}<span>Cut</span></button>
    <button title="Copy one task line per note and clear them">${icon('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>')}<span>Tasks</span></button>
    <button title="Remove the last note">${icon('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>')}<span>Undo</span></button>
    <button class="icon" title="Close (Esc; notes stay)" aria-label="Close">${icon('<path d="M18 6 6 18M6 6l12 12"/>')}</button></div>`;
  const ed = mk('textarea', { position: 'fixed', zIndex: Z, width: '280px', height: '64px', font: '13px system-ui,sans-serif', padding: '6px', border: '2px solid #e5484d', borderRadius: '6px', display: 'none', background: '#fff', color: '#111' });
  ed.placeholder = 'Note — Enter to save, Shift+Enter newline, Esc cancel';
  ui.append(band, box, bar, ed); document.documentElement.append(ui);
  const [label, bMode, bCopy, bTasks, bUndo, bExit] = bar.shadowRoot.querySelector('.bar').children;
  const markers = [], hl = [];
  let target = null, drag = null, dragged = false, wrap = false, href = location.href;

  const sel = el => {
    const parts = [];
    for (; el && el.nodeType === 1 && el !== document.body; el = el.parentElement) {
      if (el.id) { parts.unshift('#' + CSS.escape(el.id)); break; }
      const sibs = el.parentElement ? [...el.parentElement.children].filter(c => c.tagName === el.tagName) : [];
      const t = el.tagName.toLowerCase();
      parts.unshift(sibs.length > 1 ? `${t}:nth-of-type(${sibs.indexOf(el) + 1})` : t);
    }
    return parts.join(' > ');
  };
  // Best effort: Vue only exposes these in dev builds.
  const vue = el => {
    for (; el; el = el.parentElement) {
      const c = el.__vueParentComponent || el.__vue__;
      if (c) { const t = c.type || c.$options || {}; return t.name || t.__name || (t.__file || '').split('/').pop() || null; }
    }
    return null;
  };
  const desc = el => {
    const cls = [...el.classList].slice(0, 3).map(c => '.' + c).join('');
    const txt = (el.innerText || el.value || el.alt || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 80);
    return `<${el.tagName.toLowerCase()}${cls}>` + (txt ? ` "${txt}"` : '');
  };
  const pages = () => new Set(notes.map(n => n.url)).size;
  const render = () => {
    const out = [`## UI feedback: ${notes.length} notes on ${pages()} pages`];
    let last;
    notes.forEach((n, i) => {
      if (n.url !== last) { out.push('', `### ${n.title}`, n.url, ''); last = n.url; }
      out.push(`${i + 1}. ${n.note.replace(/\n/g, '\n   ')}`);
      (n.els || [n]).forEach(x => {
        out.push(`   - selector: \`${x.sel}\``, `   - element: \`${x.desc}\``);
        if (x.vue) out.push(`   - component: \`${x.vue}\``);
      });
    });
    return out.join('\n');
  };
  // One self-contained line per note: cappy's capture bar saves each line as its own task.
  const tasks = () => notes.map(n => `${n.note.replace(/\s+/g, ' ')} (on "${n.title}" ${n.url}: ` +
    (n.els || [n]).map(x => `\`${x.sel}\` ${x.desc}${x.vue ? ` in ${x.vue}` : ''}`).join('; ') + ')').join('\n');
  const update = msg => {
    label.textContent = msg || `Click or drag · ${notes.length} note${notes.length === 1 ? '' : 's'} · ${pages()} page${pages() === 1 ? '' : 's'}`;
  };
  // Markers are re-placed from stored selectors, so they follow route changes and reloads.
  const drawMarkers = () => {
    markers.splice(0).forEach(m => m.remove());
    notes.forEach((n, i) => {
      if (n.url !== location.href) return;
      (n.els || [n]).forEach(x => {
        let el = null; try { el = document.querySelector(x.sel); } catch {}
        if (!el) return;
        const r = el.getBoundingClientRect();
        const m = mk('div', { position: 'absolute', left: r.left + scrollX - 8 + 'px', top: r.top + scrollY - 8 + 'px', zIndex: Z, background: '#e5484d', color: '#fff', font: 'bold 11px system-ui,sans-serif', borderRadius: '10px', padding: '2px 6px', pointerEvents: 'none' }, String(i + 1));
        markers.push(m); ui.append(m);
      });
    });
  };
  const place = (el, r) => Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  const mine = e => ui.contains(e.target);
  const highlight = els => { hl.splice(0).forEach(h => h.remove()); els.forEach(el => { const h = mk('div', { position: 'fixed', pointerEvents: 'none', outline: '2px solid #e5484d', zIndex: Z }); place(h, el.getBoundingClientRect()); hl.push(h); ui.append(h); }); };
  // Box select: Wrap takes elements fully inside, Touch those overlapping but not enclosing it; outermost hits only.
  const hits = r => {
    const c = new Set([...document.body.querySelectorAll('*')].filter(el => {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) return false;
      if (wrap) return b.left >= r.left && b.right <= r.right && b.top >= r.top && b.bottom <= r.bottom;
      return b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top
        && !(b.left <= r.left && b.right >= r.right && b.top <= r.top && b.bottom >= r.bottom);
    }));
    return [...c].filter(el => { for (let p = el.parentElement; p; p = p.parentElement) if (c.has(p)) return false; return true; });
  };
  const rectOf = e => ({ left: Math.min(drag.x, e.clientX), top: Math.min(drag.y, e.clientY), right: Math.max(drag.x, e.clientX), bottom: Math.max(drag.y, e.clientY) });
  const open = (els, r) => {
    target = els;
    Object.assign(ed.style, { display: 'block', left: Math.min(r.left, innerWidth - 300) + 'px', top: Math.min(r.bottom + 6, innerHeight - 80) + 'px' });
    ed.value = ''; ed.focus();
  };
  const close = () => { ed.style.display = 'none'; target = null; highlight([]); };

  const onDown = e => {
    dragged = false;
    if (mine(e) || target || e.button) return;
    e.preventDefault(); drag = { x: e.clientX, y: e.clientY, moved: false };
  };
  const moved = e => drag && (drag.moved ||= Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4);
  const onMove = e => {
    if (moved(e)) {
      box.style.display = 'none';
      const r = rectOf(e); place(band, { left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top }); band.style.display = 'block';
      return highlight(hits(r));
    }
    if (mine(e) || target) return; place(box, e.target.getBoundingClientRect()); box.style.display = 'block';
  };
  const onUp = e => {
    if (!drag) return;
    if (moved(e)) {
      dragged = true; band.style.display = 'none';
      const r = rectOf(e), els = hits(r);
      highlight(els);
      if (els.length) open(els, r);
    }
    drag = null;
  };
  const onClick = e => {
    if (mine(e)) return;
    e.preventDefault(); e.stopPropagation();
    if (target || dragged) return;
    open([e.target], e.target.getBoundingClientRect());
  };
  ed.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') return close();
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (ed.value.trim()) {
        notes.push({ note: ed.value.trim(), url: location.href, title: document.title, els: target.map(el => ({ sel: sel(el), desc: desc(el), vue: vue(el) })) });
        save(); drawMarkers(); update();
      }
      close();
    }
  });
  const onKey = e => {
    if (e.key === 'Escape' && !target) exit();
  };
  // SPA route changes don't reload the page; watch the URL and redraw markers for the new route.
  const tick = setInterval(() => { if (location.href !== href) { href = location.href; close(); setTimeout(drawMarkers, 400); } }, 500);
  // Wrap/Touch persists per origin (localStorage), across open/close cycles.
  const setWrap = (w) => { wrap = w; try { localStorage.setItem('__annot_wrap', w ? '1' : '0'); } catch {} bMode.children[0].classList.toggle('on', !w); bMode.children[1].classList.toggle('on', w); };
  try { setWrap(localStorage.getItem('__annot_wrap') === '1'); } catch { setWrap(false); }
  bMode.onclick = () => setWrap(!wrap);
  bCopy.onclick = () => copy(render());
  bTasks.onclick = () => copy(tasks());
  const copy = async md => {
    try { await navigator.clipboard.writeText(md); }
    catch { const t = document.createElement('textarea'); t.value = md; ui.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    const n = notes.length; notes = []; save(); drawMarkers();
    update(`Cut ${n} note${n === 1 ? '' : 's'}`); setTimeout(() => update(), 1500);
  };
  bUndo.onclick = () => { notes.pop(); save(); drawMarkers(); update(); };
  const exit = () => {
    removeEventListener('mousedown', onDown, true); removeEventListener('mouseup', onUp, true);
    removeEventListener('mousemove', onMove, true); removeEventListener('click', onClick, true); removeEventListener('keydown', onKey, true);
    clearInterval(tick); ui.remove(); delete window.__annot;
  };
  bExit.onclick = exit;
  addEventListener('mousedown', onDown, true); addEventListener('mouseup', onUp, true);
  addEventListener('mousemove', onMove, true); addEventListener('click', onClick, true); addEventListener('keydown', onKey, true);
  window.__annot = exit;
  drawMarkers(); update();
})();
