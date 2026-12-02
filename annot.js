// Page-annotation bookmarklet: click elements, add a note, copy everything as Markdown.
// Point-and-click: the bookmark (or Alt+A) arms one pick; after the note is saved or cancelled it pauses again.
// Notes persist per site across navigation and reloads. Clear wipes notes; Exit hides the tool.
(() => {
  if (window.__annot) return window.__annot();
  const KEY = '__annot_notes', Z = 2147483647;
  let notes = []; try { notes = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch {} };
  const mk = (tag, style, html) => { const e = document.createElement(tag); Object.assign(e.style, style); if (html) e.innerHTML = html; return e; };
  const ui = mk('div', { all: 'initial' });
  const box = mk('div', { position: 'fixed', pointerEvents: 'none', outline: '2px solid #e5484d', background: 'rgba(229,72,77,.08)', zIndex: Z, display: 'none' });
  const bar = mk('div', { position: 'fixed', right: '12px', bottom: '12px', zIndex: Z, font: '13px system-ui,sans-serif', background: '#111', color: '#fff', padding: '8px 10px', borderRadius: '8px', display: 'flex', gap: '8px', alignItems: 'center', boxShadow: '0 4px 16px rgba(0,0,0,.3)' },
    '<span></span><button>Pause</button><button>Copy</button><button>Undo</button><button>Clear</button><button>Exit</button>');
  const ed = mk('textarea', { position: 'fixed', zIndex: Z, width: '280px', height: '64px', font: '13px system-ui,sans-serif', padding: '6px', border: '2px solid #e5484d', borderRadius: '6px', display: 'none', background: '#fff', color: '#111' });
  ed.placeholder = 'Note — Enter to save, Shift+Enter newline, Esc cancel';
  ui.append(box, bar, ed); document.documentElement.append(ui);
  const [label, bPause, bCopy, bUndo, bClear, bExit] = bar.children;
  const markers = [];
  let target = null, paused = false, href = location.href;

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
      out.push(`${i + 1}. ${n.note.replace(/\n/g, '\n   ')}`, `   - selector: \`${n.sel}\``, `   - element: \`${n.desc}\``);
      if (n.vue) out.push(`   - component: \`${n.vue}\``);
    });
    return out.join('\n');
  };
  const update = msg => {
    label.textContent = msg || `${paused ? 'Alt+A to pick' : 'Click an element'} · ${notes.length} note${notes.length === 1 ? '' : 's'} · ${pages()} page${pages() === 1 ? '' : 's'}`;
    bPause.textContent = paused ? 'Pick' : 'Cancel';
  };
  // Markers are re-placed from stored selectors, so they follow route changes and reloads.
  const drawMarkers = () => {
    markers.splice(0).forEach(m => m.remove());
    notes.forEach((n, i) => {
      if (n.url !== location.href) return;
      let el = null; try { el = document.querySelector(n.sel); } catch {}
      if (!el) return;
      const r = el.getBoundingClientRect();
      const m = mk('div', { position: 'absolute', left: r.left + scrollX - 8 + 'px', top: r.top + scrollY - 8 + 'px', zIndex: Z, background: '#e5484d', color: '#fff', font: 'bold 11px system-ui,sans-serif', borderRadius: '10px', padding: '2px 6px', pointerEvents: 'none' }, String(i + 1));
      markers.push(m); ui.append(m);
    });
  };
  const place = (el, r) => Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  const mine = e => ui.contains(e.target);
  const close = () => { ed.style.display = 'none'; target = null; };
  const setPaused = p => { paused = p; box.style.display = 'none'; close(); update(); };

  const onMove = e => { if (paused || mine(e) || target) return; place(box, e.target.getBoundingClientRect()); box.style.display = 'block'; };
  const onClick = e => {
    if (paused || mine(e)) return;
    e.preventDefault(); e.stopPropagation();
    if (target) return;
    target = e.target; const r = target.getBoundingClientRect();
    Object.assign(ed.style, { display: 'block', left: Math.min(r.left, innerWidth - 300) + 'px', top: Math.min(r.bottom + 6, innerHeight - 80) + 'px' });
    ed.value = ''; ed.focus();
  };
  ed.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') return setPaused(true);
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (ed.value.trim()) {
        notes.push({ note: ed.value.trim(), url: location.href, title: document.title, sel: sel(target), desc: desc(target), vue: vue(target) });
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
  bCopy.onclick = async () => {
    const md = render();
    try { await navigator.clipboard.writeText(md); }
    catch { const t = document.createElement('textarea'); t.value = md; ui.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    update(`Copied ${notes.length} note${notes.length === 1 ? '' : 's'}`); setTimeout(() => update(), 1500);
  };
  bUndo.onclick = () => { notes.pop(); save(); drawMarkers(); update(); };
  bClear.onclick = () => { notes = []; save(); drawMarkers(); update('Cleared'); setTimeout(() => update(), 1500); };
  const exit = () => {
    removeEventListener('mousemove', onMove, true); removeEventListener('click', onClick, true); removeEventListener('keydown', onKey, true);
    clearInterval(tick); ui.remove(); delete window.__annot;
  };
  bExit.onclick = exit;
  addEventListener('mousemove', onMove, true); addEventListener('click', onClick, true); addEventListener('keydown', onKey, true);
  window.__annot = () => setPaused(!paused);
  drawMarkers(); update();
})();
