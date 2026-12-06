// Page-annotation bookmarklet: click elements, add a note, copy everything as Markdown.
// Point-and-click or drag a box (Wrap: fully inside; Touch: overlapping): the bookmark (or Alt+A) arms one pick; after the note is saved or cancelled it pauses again.
// Notes persist per site across navigation and reloads. Cut and Tasks copy the notes then clear them; Exit hides the tool.
(() => {
  if (window.__annot) return window.__annot();
  const KEY = '__annot_notes', Z = 2147483647;
  let notes = []; try { notes = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch {} };
  const mk = (tag, style, html) => { const e = document.createElement(tag); Object.assign(e.style, style); if (html) e.innerHTML = html; return e; };
  const ui = mk('div', { all: 'initial' });
  const band = mk('div', { position: 'fixed', pointerEvents: 'none', border: '1px dashed #e5484d', background: 'rgba(229,72,77,.06)', zIndex: Z, display: 'none' });
  const box = mk('div', { position: 'fixed', pointerEvents: 'none', outline: '2px solid #e5484d', background: 'rgba(229,72,77,.08)', zIndex: Z, display: 'none' });
  const bar = mk('div', { position: 'fixed', right: '12px', bottom: '12px', zIndex: Z, font: '13px system-ui,sans-serif', background: '#111', color: '#fff', padding: '8px 10px', borderRadius: '8px', display: 'flex', gap: '8px', alignItems: 'center', boxShadow: '0 4px 16px rgba(0,0,0,.3)' },
    '<span></span><button>Pause</button><button>Touch</button><button>Cut</button><button>Tasks</button><button>Undo</button><button>Exit</button>');
  const ed = mk('textarea', { position: 'fixed', zIndex: Z, width: '280px', height: '64px', font: '13px system-ui,sans-serif', padding: '6px', border: '2px solid #e5484d', borderRadius: '6px', display: 'none', background: '#fff', color: '#111' });
  ed.placeholder = 'Note — Enter to save, Shift+Enter newline, Esc cancel';
  ui.append(band, box, bar, ed); document.documentElement.append(ui);
  const [label, bPause, bMode, bCopy, bTasks, bUndo, bExit] = bar.children;
  const markers = [], hl = [];
  let target = null, drag = null, dragged = false, wrap = false, paused = false, href = location.href;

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
    label.textContent = msg || `${paused ? 'Alt+A to pick' : 'Click or drag'} · ${notes.length} note${notes.length === 1 ? '' : 's'} · ${pages()} page${pages() === 1 ? '' : 's'}`;
    bPause.textContent = paused ? 'Pick' : 'Cancel';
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
  const setPaused = p => { paused = p; box.style.display = 'none'; close(); update(); };

  const onDown = e => {
    dragged = false;
    if (paused || mine(e) || target || e.button) return;
    e.preventDefault(); drag = { x: e.clientX, y: e.clientY, moved: false };
  };
  const moved = e => drag && (drag.moved ||= Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4);
  const onMove = e => {
    if (moved(e)) {
      box.style.display = 'none';
      const r = rectOf(e); place(band, { left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top }); band.style.display = 'block';
      return highlight(hits(r));
    }
    if (paused || mine(e) || target) return; place(box, e.target.getBoundingClientRect()); box.style.display = 'block';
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
    if (paused || mine(e)) return;
    e.preventDefault(); e.stopPropagation();
    if (target || dragged) return;
    open([e.target], e.target.getBoundingClientRect());
  };
  ed.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') return setPaused(true);
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (ed.value.trim()) {
        notes.push({ note: ed.value.trim(), url: location.href, title: document.title, els: target.map(el => ({ sel: sel(el), desc: desc(el), vue: vue(el) })) });
        save(); drawMarkers();
      }
      setPaused(true);
    }
  });
  const onKey = e => {
    if (e.altKey && e.code === 'KeyA') { e.preventDefault(); return setPaused(!paused); }
    if (e.key === 'Escape' && !target && !paused) setPaused(true);
  };
  // SPA route changes don't reload the page; watch the URL and redraw markers for the new route.
  const tick = setInterval(() => { if (location.href !== href) { href = location.href; close(); setTimeout(drawMarkers, 400); } }, 500);
  bPause.onclick = () => setPaused(!paused);
  bMode.onclick = () => { wrap = !wrap; bMode.textContent = wrap ? 'Wrap' : 'Touch'; };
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
  window.__annot = () => setPaused(!paused);
  drawMarkers(); update();
})();
