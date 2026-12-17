/* Halo Whiteboard - app (UI, interaction, storage, sharing) */
(function () {
  'use strict';
  var C = self.HaloCore, R = self.HaloRender;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---------------------------------------------------------------- icons
  var ICONS = {
    select: '<path d="M5 3l14 7-6.5 2L10 19z"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 013 0V12"/><path d="M11 5.5v-2a1.5 1.5 0 013 0V12"/><path d="M14 5.5a1.5 1.5 0 013 0V12"/><path d="M17 7.5a1.5 1.5 0 013 0V16a6 6 0 01-6 6h-2a6 6 0 01-5-2.7l-3.3-5.7a1.5 1.5 0 012.5-1.6L8 14"/>',
    sticky: '<path d="M5 4h14v10l-5 6H5z"/><path d="M14 20v-6h5"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>',
    ellipse: '<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>',
    arrow: '<path d="M5 19L19 5"/><path d="M9 5h10v10"/>',
    pen: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19z"/><path d="M14.5 6.5l3 3"/>',
    hl: '<path d="M9 11l4 4"/><path d="M5 19l3.5-1 9.2-9.2-3.5-3.5L5 14.5z"/><path d="M4 21h8"/>',
    eraser: '<path d="M19 20H8.5l-4-4a2 2 0 010-2.8L14 3.7a2 2 0 012.8 0l3.5 3.5a2 2 0 010 2.8L11 19.3"/><path d="M8 11l6 6"/>',
    text: '<path d="M5 7V5h14v2"/><path d="M12 5v14"/><path d="M9 19h6"/>',
    frame: '<path d="M7 3v18M17 3v18M3 7h18M3 17h18"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    share: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    download: '<path d="M12 4v11"/><path d="M7.5 11l4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4 8.5 8.5 0 1020 14.5z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    layout: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 9.5h16M9.5 20V9.5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2"/><path d="M12 17h.01"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V4h6v3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
    front: '<rect x="3" y="3" width="12" height="12" rx="2"/><rect x="9" y="9" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/>',
    back: '<rect x="9" y="9" width="12" height="12" rx="2"/><rect x="3" y="3" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/>',
    edit: '<path d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17z"/>',
    rounded: '<rect x="3.5" y="6" width="17" height="12" rx="5"/>',
    diamond: '<path d="M12 3.5l8.5 8.5-8.5 8.5L3.5 12z"/>',
    invite: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0112 0"/><path d="M18 8v6M15 11h6"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>'; }
  function hydrateIcons(root) { $$('[data-icon]', root).forEach(function (el) { el.innerHTML = icon(el.getAttribute('data-icon')); }); }

  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') el.className = attrs[k];
      else if (k === 'html') el.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  }

  // ---------------------------------------------------------------- storage
  var storageWarned = false;
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch (e) { if (!storageWarned) { storageWarned = true; toast('Could not save in this browser. Export a JSON copy to keep your work.', 'err'); } return false; }
    },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };

  // ---------------------------------------------------------------- state
  var cv = $('#board'), ctx = cv.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var tabId = C.uid();
  var chan = null; // superseded by the live sync layer below (BroadcastChannel + encrypted relay)
  var S = {
    tool: 'pen', shapeKind: 'rect', theme: 'light', name: '',
    view: { x: 0, y: 0, z: 1 }, selection: new Set(), editing: null, gesture: null, space: false,
    pointers: new Map(), marquee: null, ghost: null, snapId: null, eraser: null, lastTap: null, pendingRemote: null, ignoreUntilUp: false, anim: null, coarse: false,
    def: {
      sticky: { color: C.STICKY_COLORS[0] },
      shape: { kind: 'rect', fill: 'none', stroke: 'ink' },
      text: { size: 24, color: 'ink' },
      arrow: { color: 'ink', width: 2.5, head: 'end' },
      pen: { color: 'ink', width: 4 },
      hl: { color: C.HL_COLORS[0], width: 20 }
    }
  };
  var board = null, store = null, dirty = false, saveTimer = 0, contentDirty = false;
  var clipMem = null, pasteCount = 0;

  // ---------------------------------------------------------------- toast & modal
  function toast(msg, kind) {
    var t = h('div', { class: 'toast' + (kind === 'err' ? ' err' : ''), role: 'status' }, msg);
    $('#toasts').appendChild(t);
    setTimeout(function () { t.remove(); }, kind === 'err' ? 5000 : 2600);
  }
  var modalCount = 0;
  function openModal(o) {
    var back = h('div', { class: 'modal-back' });
    var box = h('div', { class: 'modal' + (o.small ? ' small' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title });
    box.appendChild(h('h2', null, o.title));
    if (o.sub) box.appendChild(h('p', { class: 'sub' }, o.sub));
    if (o.body) box.appendChild(o.body);
    function close() { if (!back.parentNode) return; back.remove(); modalCount--; document.removeEventListener('keydown', onKey, true); if (o.onClose) o.onClose(); }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }
    var acts = h('div', { class: 'modal-actions' });
    (o.actions || [{ label: 'Close' }]).forEach(function (a) {
      acts.appendChild(h('button', { class: 'btn' + (a.primary ? ' primary' : ''), onclick: function () { if (a.onClick) { if (a.onClick() === false) return; } close(); } }, a.label));
    });
    box.appendChild(acts);
    back.appendChild(box);
    back.addEventListener('pointerdown', function (e) { if (e.target === back) close(); });
    $('#modal-root').appendChild(back);
    modalCount++;
    document.addEventListener('keydown', onKey, true);
    var first = $('input,button.primary,button', box.querySelector('input') ? box : acts);
    if (first) setTimeout(function () { first.focus(); if (first.select) first.select(); }, 20);
    return { close: close, box: box };
  }
  function askText(title, value, okLabel, cb, sub) {
    var inp = h('input', { type: 'text', value: value || '', maxlength: '80', 'aria-label': title });
    var m;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (cb(inp.value.trim()) !== false) m.close(); } });
    m = openModal({ title: title, sub: sub, small: true, body: inp, actions: [{ label: 'Cancel' }, { label: okLabel, primary: true, onClick: function () { return cb(inp.value.trim()); } }] });
  }

  // ---------------------------------------------------------------- view helpers
  function toWorld(cx, cy) { return { x: (cx - S.view.x) / S.view.z, y: (cy - S.view.y) / S.view.z }; }
  function evWorld(e) { var r = cv.getBoundingClientRect(); return toWorld(e.clientX - r.left, e.clientY - r.top); }
  function invalidate() { if (!dirty) { dirty = true; requestAnimationFrame(render); } }
  // Zoom floor: 2%, or lower when the drawing is so large that fitting it needs less.
  var MIN_Z = 0.02, MAX_Z = 5;
  function minZoom() {
    var f = board && board.items.length ? fitTarget().z : 1;
    return Math.max(0.002, Math.min(MIN_Z, f * 0.8));
  }
  function clampZ(z) { return C.clamp(z, minZoom(), MAX_Z); }
  function zoomAt(sx, sy, factor) {
    var v = S.view, nz = clampZ(v.z * factor), k = nz / v.z;
    v.x = sx - (sx - v.x) * k; v.y = sy - (sy - v.y) * k; v.z = nz;
    userMovedView();
    viewChanged();
  }
  function viewChanged() { invalidate(); scheduleSave(false); }
  function animateView(target, ms) {
    var from = { x: S.view.x, y: S.view.y, z: S.view.z }, t0 = performance.now(); ms = ms || 240;
    var anim = S.anim = {};
    (function step(now) {
      if (S.anim !== anim) return;
      var t = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - t, 3);
      S.view.x = from.x + (target.x - from.x) * e; S.view.y = from.y + (target.y - from.y) * e;
      S.view.z = from.z * Math.pow(target.z / from.z, e);
      viewChanged();
      if (t < 1) requestAnimationFrame(step); else S.anim = null;
    })(t0);
  }
  function cancelAnim() { S.anim = null; }
  function zoomButton(f) {
    userMovedView();
    var z = clampZ(S.view.z * f), k = z / S.view.z, cx = W / 2, cy = H / 2;
    animateView({ x: cx - (cx - S.view.x) * k, y: cy - (cy - S.view.y) * k, z: z });
  }
  function resetZoom() {
    userMovedView();
    var cx = W / 2, cy = H / 2, k = 1 / S.view.z;
    animateView({ x: cx - (cx - S.view.x) * k, y: cy - (cy - S.view.y) * k, z: 1 });
  }
  // Visible canvas area not covered by the floating UI, measured from the real DOM boxes.
  function safeRect() {
    var pad = W < 600 ? 16 : 24, top = pad, bottom = H - pad, left = pad, right = W - pad;
    var tb = $('#topbar');
    if (tb) Array.prototype.forEach.call(tb.querySelectorAll('button, input, .menu-wrap'), function (el) {
      var r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.top < H / 2) top = Math.max(top, r.bottom + pad);
    });
    ['#toolbar', '#props', '#history', '#zoom'].forEach(function (sel) {
      var el = $(sel); if (!el || el.hidden) return;
      var r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.bottom > H / 2) bottom = Math.min(bottom, r.top - pad);
    });
    if (bottom - top < 80) { top = pad; bottom = H - pad; }
    return { x: left, y: top, w: Math.max(40, right - left), h: Math.max(40, bottom - top) };
  }
  function fitTarget() {
    var sr = safeRect();
    var b = board ? C.contentBounds(board.items) : null;
    if (!b) return { x: sr.x + sr.w / 2, y: sr.y + sr.h / 2, z: 1 };
    var z = Math.min(sr.w / Math.max(b.w, 1), sr.h / Math.max(b.h, 1), 2);
    z = Math.max(z, 0.002);
    return { z: z, x: sr.x + (sr.w - b.w * z) / 2 - b.x * z, y: sr.y + (sr.h - b.h * z) / 2 - b.y * z };
  }
  // followFit: keep the whole drawing framed (join, Fit button, reloads of a fitted view).
  // Any manual pan / zoom / pinch turns it off until the Fit button is tapped again.
  function fitContent(animate) {
    S.followFit = true;
    var t = fitTarget();
    if (animate === false) { cancelAnim(); S.view = t; viewChanged(); } else animateView(t, 320);
  }
  function userMovedView() { S.followFit = false; if (board && board.room && !L.synced) S.userMovedBeforeSync = true; }
  function contentOutsideSafe() {
    var b = C.contentBounds(board.items); if (!b) return false;
    var sr = safeRect(), v = S.view, m = 2;
    var x1 = b.x * v.z + v.x, y1 = b.y * v.z + v.y, x2 = (b.x + b.w) * v.z + v.x, y2 = (b.y + b.h) * v.z + v.y;
    return x1 < sr.x - m || y1 < sr.y - m || x2 > sr.x + sr.w + m || y2 > sr.y + sr.h + m;
  }
  function refitIfFollowing(animate) {
    if (!S.followFit || !board || !board.items.length) return;
    if (S.gesture) { S.refitPending = true; return; }
    if (contentOutsideSafe()) { var t = fitTarget(); if (animate === false) { S.view = t; viewChanged(); } else animateView(t, 320); }
  }

  function resize() {
    dpr = Math.min(3, self.devicePixelRatio || 1);
    var r = cv.getBoundingClientRect(); var pw = W, ph = H;
    W = Math.round(r.width); H = Math.round(r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (board && pw && ph && (pw !== W || ph !== H)) {
      if (S.followFit && board.items.length) { var t = fitTarget(); cancelAnim(); S.view = t; }
      else { S.view.x += (W - pw) / 2; S.view.y += (H - ph) / 2; }
    }
    invalidate();
  }

  // ---------------------------------------------------------------- render
  function editingId() { return S.editing ? S.editing.id : null; }
  function render() {
    dirty = false;
    if (!board) return;
    var g = S.gesture;
    R.drawScene(ctx, board, {
      theme: S.theme, view: S.view, width: W, height: H, dpr: dpr, grid: true, selection: S.selection,
      editingId: editingId(), snapId: S.snapId, marquee: S.marquee, ghost: S.ghost, coarse: !!S.coarse,
      eraser: S.tool === 'eraser' && S.eraser ? { x: S.eraser.x, y: S.eraser.y, r: (S.coarse ? 16 : 11) / S.view.z } : null
    });
    $('#zoom-label').textContent = Math.round(S.view.z * 100) + '%';
    $('#empty-hint').hidden = board.items.length > 0 || !!g || !!S.editing;
    if (S.editing) positionEditor();
    drawCursors();
  }

  // ---------------------------------------------------------------- v1 starter board cleanup
  // v1 opened first-time visitors on a seeded planner board ("Welcome board" with the
  // "How might we make weekly planning faster?" heading, three frames and sticky notes).
  // Returning visitors still have it in localStorage, so drop it on startup. A board that
  // still carries the seeded heading is removed; one matching only the frames/notes is
  // removed only if nothing else was added to it.
  var V1_HEADING = 'How might we make weekly planning faster?';
  var V1_TEXTS = ['Shared agenda template', 'Daily 10-minute stand-up', 'Pin priorities in the team channel',
    'Automate status reports', 'One planning dashboard', 'Customer feedback loop', 'Quarterly roadmap review',
    'Who owns the backlog?', 'How do we handle scope creep?', 'Is the process too heavy?'];
  var V1_FRAMES = ['Quick wins', 'Big bets', 'Questions & risks'];
  function isV1Starter(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items)) return false;
    var items = raw.items, heading = false, frames = {}, known = 0, extra = 0;
    items.forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      if (it.type === 'text' && String(it.text || '').trim() === V1_HEADING) { heading = true; return; }
      if (it.type === 'frame' && V1_FRAMES.indexOf(String(it.title || '').trim()) >= 0) { frames[it.title.trim()] = 1; return; }
      if (it.type === 'sticky' && V1_TEXTS.indexOf(String(it.text || '').trim()) >= 0) { known++; return; }
      extra++;
    });
    var frameCount = Object.keys(frames).length;
    var signature = heading || (frameCount === 3 && known >= 5) || (raw.name === 'Welcome board' && frameCount >= 2);
    // the seeded heading only ever came from v1, so a board that still has it is the old starter board
    return heading || (signature && extra === 0);
  }
  function purgeV1Starter() {
    var keys = [];
    try { for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); } catch (e) { return 0; }
    var removed = {}, n = 0;
    keys.forEach(function (k) {
      if (!k || !/^halo[.:_-]/.test(k) || /^halo\.(index|current|theme|name|clip)$/.test(k)) return;
      var raw = LS.get(k, null);
      var cand = raw && raw.board && typeof raw.board === 'object' ? raw.board : raw;
      if (isV1Starter(cand)) {
        LS.del(k); n++;
        if (k.indexOf('halo.board.') === 0) removed[k.slice(11)] = 1;
        if (cand.id) removed[cand.id] = 1;
      }
    });
    var ix = loadIndex(), keep = ix.filter(function (e) { return e && !removed[e.id]; });
    if (keep.length !== ix.length) LS.set('halo.index', keep);
    var cur = LS.get('halo.current', null);
    if (cur && (removed[cur] || (n && !LS.get('halo.board.' + cur, null) && keep.length === 0))) LS.del('halo.current');
    var clip = LS.get('halo.clip', null);
    if (clip && Array.isArray(clip.items) && clip.items.some(function (it) { return it && String(it.text || '').trim() === V1_HEADING; })) LS.del('halo.clip');
    return n;
  }

  // ---------------------------------------------------------------- boards / persistence
  function loadIndex() { var ix = LS.get('halo.index', []); return Array.isArray(ix) ? ix : []; }
  function saveIndexEntry(b) {
    var ix = loadIndex().filter(function (e) { return e.id !== b.id; });
    ix.push({ id: b.id, name: b.name, updated: b.updated, count: b.items.length, live: !!b.room });
    LS.set('halo.index', ix);
  }
  function readBoard(id) { var raw = LS.get('halo.board.' + id, null); if (!raw) return null; try { return C.sanitizeBoard(raw); } catch (e) { return null; } }
  function persistBoard(b) { if (LS.set('halo.board.' + b.id, b)) saveIndexEntry(b); }

  function scheduleSave(content) {
    if (content) contentDirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 250);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    if (!board) return;
    board.view = { x: C.round1(S.view.x), y: C.round1(S.view.y), z: Math.round(S.view.z * 1000) / 1000 };
    persistBoard(board);
    if (contentDirty && chan) { try { chan.postMessage({ t: 'board', from: tabId, id: board.id, board: board }); } catch (e) { /* ignore */ } }
    contentDirty = false;
    if (!$('#drawer').hidden) renderBoardList();
  }
  // Explicit save keeps every mark as a movable object and lands you in Select so you can pull them.
  function saveBoardExplicit() {
    if (!board) return;
    commitEdit();
    saveNow();
    if (board.items.length) {
      S.tool = 'select';
      refreshUI();
      updateCursor();
      invalidate();
      toast('Saved. Drag any object to move it.');
    } else toast('Saved');
  }

  function openBoard(b, opts) {
    commitEdit();
    board = b;
    store = new C.Store(b);
    store.on(onStoreEvent);
    S.selection = new Set(); S.gesture = null; S.marquee = null; S.ghost = null; S.snapId = null;
    S.view = { x: b.view.x, y: b.view.y, z: b.view.z };
    LS.set('halo.current', b.id);
    $('#board-name').value = b.name;
    document.title = b.name + ' · Halo Whiteboard';
    S.tool = b.items.length ? 'select' : 'pen';
    if (!opts || opts.fit !== false) { if (b.items.length && !(opts && opts.keepView)) fitContent(false); else if (!b.items.length) { S.view = { x: W / 2, y: H / 2, z: 1 }; } }
    persistBoard(b);
    refreshUI(); updateCursor(); invalidate();
    if (!$('#drawer').hidden) renderBoardList();
    liveBoardOpened();
  }
  function newBoardFrom(name, items) { var b = C.createBoard(name, items); return b; }
  function switchBoard(id) {
    if (board && id === board.id) return;
    saveNow();
    var b = readBoard(id);
    if (!b) { toast('That board is no longer available', 'err'); renderBoardList(); return; }
    openBoard(b, { keepView: true });
    b.view.z && (S.view = { x: b.view.x, y: b.view.y, z: b.view.z });
    invalidate();
  }
  function createBoardAndOpen(name, items, fit) {
    saveNow();
    var b = newBoardFrom(name, items);
    openBoard(b, { fit: fit !== false });
    return b;
  }
  function duplicateBoard(id) {
    if (board && id === board.id) saveNow();
    var src = readBoard(id); if (!src) return;
    var ids = new Set(src.items.map(function (i) { return i.id; }));
    var items = C.cloneItems(src.items, ids, 0, 0);
    var b = newBoardFrom(src.name + ' copy', items);
    b.view = src.view; persistBoard(b);
    renderBoardList(); notifyIndex();
    toast('Board duplicated');
  }
  function deleteBoard(id) {
    var ix = loadIndex(), entry = ix.filter(function (e) { return e.id === id; })[0];
    openModal({
      title: 'Delete board?', sub: '"' + (entry ? entry.name : 'Board') + '" will be removed from this browser. This cannot be undone.', small: true,
      actions: [{ label: 'Cancel' }, { label: 'Delete', primary: true, onClick: function () {
        LS.del('halo.board.' + id);
        LS.set('halo.index', loadIndex().filter(function (e) { return e.id !== id; }));
        notifyIndex();
        if (board && board.id === id) {
          var rest = loadIndex().sort(function (a, b) { return b.updated - a.updated; });
          var nb = rest.length ? readBoard(rest[0].id) : null;
          if (nb) openBoard(nb, { keepView: true }), (S.view = { x: nb.view.x, y: nb.view.y, z: nb.view.z });
          else openBoard(newBoardFrom('Untitled board', []));
        }
        renderBoardList(); toast('Board deleted');
      } }]
    });
  }
  function renameBoard(id, name) {
    name = (name || '').trim() || 'Untitled board';
    if (board && board.id === id) { board.name = name; $('#board-name').value = name; document.title = name + ' · Halo Whiteboard'; board.updated = Date.now(); markDirty(); saveNow(); }
    else { var b = readBoard(id); if (!b) return; b.name = name; b.updated = Date.now(); persistBoard(b); notifyIndex(); }
    renderBoardList();
  }
  function notifyIndex() { if (chan) { try { chan.postMessage({ t: 'index', from: tabId }); } catch (e) { /* ignore */ } } }

  function ago(ts) {
    var s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 45) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago'; return Math.round(s / 86400) + ' d ago';
  }
  function renderBoardList() {
    var list = $('#board-list'); list.innerHTML = '';
    var ix = loadIndex().sort(function (a, b) { return b.updated - a.updated; });
    ix.forEach(function (e) {
      var cur = board && e.id === board.id;
      var name = cur ? board.name : e.name, count = cur ? board.items.length : e.count, upd = cur ? board.updated : e.updated;
      var row = h('div', { class: 'board-row' + (cur ? ' current' : ''), 'data-id': e.id, tabindex: '0', role: 'button', 'aria-label': 'Open ' + name },
        h('div', { class: 'meta' }, h('div', { class: 'bn' }, name), h('div', { class: 'bs' }, (e.live || (cur && board.room) ? 'Live · ' : '') + count + (count === 1 ? ' item' : ' items') + ' · ' + ago(upd))),
        h('button', { class: 'pbtn', title: 'Rename', 'data-act': 'rename', html: icon('edit') }),
        h('button', { class: 'pbtn', title: 'Duplicate', 'data-act': 'dup', html: icon('copy') }),
        h('button', { class: 'pbtn danger', title: 'Delete', 'data-act': 'del', html: icon('trash') }));
      row.addEventListener('click', function (ev) {
        var b = ev.target.closest('button');
        if (b) {
          ev.stopPropagation();
          var act = b.getAttribute('data-act');
          if (act === 'rename') askText('Rename board', name, 'Rename', function (v) { renameBoard(e.id, v); });
          else if (act === 'dup') duplicateBoard(e.id);
          else if (act === 'del') deleteBoard(e.id);
          return;
        }
        switchBoard(e.id);
      });
      row.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target === row) switchBoard(e.id); });
      list.appendChild(row);
    });
  }

  // ---------------------------------------------------------------- store events
  function onStoreEvent(kind) {
    if (kind === 'change') {
      markDirty();
      var ids = new Set(board.items.map(function (i) { return i.id; }));
      S.selection.forEach(function (id) { if (!ids.has(id)) S.selection.delete(id); });
      scheduleSave(true);
      refreshUI(); invalidate();
    }
  }

  // ---------------------------------------------------------------- remote sync (other tabs)
  function applyRemote(b) {
    store.replaceItems(b.items);
    board.name = b.name; board.updated = b.updated;
    $('#board-name').value = board.name;
    var ids = new Set(board.items.map(function (i) { return i.id; }));
    S.selection.forEach(function (id) { if (!ids.has(id)) S.selection.delete(id); });
    refreshUI(); invalidate();
  }
  function flushRemote() { if (S.pendingRemote && !S.gesture && !S.editing) { var b = S.pendingRemote; S.pendingRemote = null; applyRemote(b); } }
  if (chan) chan.onmessage = function (ev) {
    var m = ev.data; if (!m || m.from === tabId) return;
    if (m.t === 'index') { if (!$('#drawer').hidden) renderBoardList(); return; }
    if (m.t === 'board' && board && m.id === board.id) {
      var b; try { b = C.sanitizeBoard(m.board); } catch (e) { return; }
      if (b.updated < board.updated && b.items.length === board.items.length) return;
      if (S.gesture || S.editing) S.pendingRemote = b; else applyRemote(b);
    } else if (m.t === 'board' && !$('#drawer').hidden) renderBoardList();
  };
  window.addEventListener('storage', function (e) { if (e.key === 'halo.index' && !$('#drawer').hidden) renderBoardList(); });

  // ---------------------------------------------------------------- selection helpers
  function selItems() { return board.items.filter(function (i) { return S.selection.has(i.id); }); }
  function select(ids) { S.selection = new Set(ids); refreshUI(); invalidate(); }
  function clearSel() { if (S.selection.size) select([]); }
  function autoH(it) { if (it.type === 'text') { var l = C.layoutText(it, R.measureAt); it.h = Math.max(it.size * 1.25 + 8, C.round1(l.box.h + 8)); } }

  function deleteSelection() {
    if (!S.selection.size) return;
    var ids = new Set(S.selection);
    store.change(function () { store.remove(ids); });
    S.selection = new Set(); refreshUI(); invalidate();
  }
  function duplicateSelection() {
    if (!S.selection.size) return;
    var clones = C.cloneItems(board.items, S.selection, 24, 24);
    store.change(function () { clones.forEach(function (c) { store.add(c); }); });
    select(clones.map(function (c) { return c.id; }));
  }
  function copySelection() {
    if (!S.selection.size) return false;
    clipMem = { items: C.cloneItems(board.items, S.selection, 0, 0) };
    pasteCount = 0;
    LS.set('halo.clip', clipMem);
    return true;
  }
  function pasteClip() {
    var clip = LS.get('halo.clip', null) || clipMem;
    if (!clip || !Array.isArray(clip.items) || !clip.items.length) return;
    var items = clip.items.map(C.sanitizeItem).filter(Boolean);
    var ids = new Set(items.map(function (i) { return i.id; }));
    pasteCount++;
    var off = 24 * pasteCount;
    var clones = C.cloneItems(items, ids, off, off);
    store.change(function () { clones.forEach(function (c) { store.add(c); }); });
    select(clones.map(function (c) { return c.id; }));
  }
  function nudge(dx, dy) {
    if (!S.selection.size) return;
    store.change(function () { var pm = C.prepareMove(board.items, S.selection); C.applyMove(board.items, pm.startMap, dx, dy); });
  }

  // ---------------------------------------------------------------- text editing
  function textOf(it, kind) { return kind === 'title' ? it.title : kind === 'label' ? it.label : it.text; }
  function startEdit(id, kind) {
    commitEdit();
    var it = store.get(id); if (!it) return;
    kind = kind || (it.type === 'frame' ? 'title' : it.type === 'arrow' ? 'label' : 'text');
    S.editing = { id: id, kind: kind };
    store.begin();
    var ta = h('textarea', { class: 'editor', spellcheck: 'false', 'aria-label': 'Edit text' });
    ta.value = textOf(it, kind) || '';
    ta.addEventListener('input', function () {
      var cur = store.get(id); if (!cur) return;
      if (kind === 'title') cur.title = ta.value.slice(0, 120); else if (kind === 'label') cur.label = ta.value.slice(0, 200); else cur.text = ta.value.slice(0, 5000);
      autoH(cur); invalidate(); markDirty();
    });
    ta.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); commitEdit(); }
      else if (e.key === 'Enter' && (kind !== 'text' || e.metaKey || e.ctrlKey)) { e.preventDefault(); commitEdit(); }
    });
    ta.addEventListener('blur', function () { commitEdit(); });
    ta.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    $('#editor-host').appendChild(ta);
    S.editing.ta = ta;
    positionEditor();
    invalidate();
    ta.focus();
    if (kind === 'title' || (it.type === 'frame')) ta.select(); else ta.setSelectionRange(ta.value.length, ta.value.length);
  }
  function positionEditor() {
    var e = S.editing; if (!e) return;
    var it = store.get(e.id), ta = e.ta; if (!it) { commitEdit(); return; }
    var z = S.view.z, v = S.view, th = R.THEMES[S.theme], st = ta.style;
    function px(n) { return n + 'px'; }
    if (e.kind === 'title') {
      st.left = px(v.x + it.x * z); st.top = px(v.y + (it.y - 26) * z); st.width = px(Math.max(110, Math.min(it.w, 220)) * z); st.height = px(24 * z);
      st.fontSize = px(13 * z); st.lineHeight = px(24 * z); st.fontWeight = '600'; st.padding = '0 ' + px(10 * z); st.background = th.chipBg; st.color = th.chipInk;
      st.borderRadius = px(7 * z); st.textAlign = 'left'; st.whiteSpace = 'nowrap';
    } else if (e.kind === 'label') {
      var ends = C.arrowEnds(it, C.mapById(board.items)), mx = (ends.p1.x + ends.p2.x) / 2, my = (ends.p1.y + ends.p2.y) / 2;
      st.left = px(v.x + (mx - 70) * z); st.top = px(v.y + (my - 11) * z); st.width = px(140 * z); st.height = px(22 * z);
      st.fontSize = px(14 * z); st.lineHeight = px(22 * z); st.fontWeight = '600'; st.textAlign = 'center'; st.background = th.labelBg; st.borderRadius = px(6 * z);
      st.color = R.resolve(it.color, th) || th.ink; st.whiteSpace = 'nowrap'; st.padding = '0';
    } else {
      var l = C.layoutText(it, R.measureAt), b = l.box;
      st.left = px(v.x + b.x * z); st.top = px(v.y + b.y * z); st.width = px(b.w * z); st.height = px(Math.max(b.h, l.lines.length * l.lh) * z);
      st.fontSize = px(l.fs * z); st.lineHeight = px(l.lh * z); st.fontWeight = '400'; st.textAlign = l.align; st.background = 'transparent'; st.borderRadius = '0'; st.whiteSpace = 'pre-wrap';
      st.padding = px(Math.max(0, it.type === 'text' ? 0 : (b.h - l.lines.length * l.lh) / 2) * z) + ' 0 0 0';
      var pastel = it.type === 'sticky' || (it.type === 'shape' && it.fill !== 'none' && it.fill !== 'surface');
      st.color = it.type === 'text' ? (R.resolve(it.color, th) || th.ink) : pastel ? th.stickyInk : th.ink;
    }
  }
  function commitEdit() {
    var e = S.editing; if (!e) return;
    S.editing = null;
    var it = store.get(e.id);
    if (it && it.type === 'text' && !(it.text || '').trim()) { store.remove(new Set([it.id])); S.selection.delete(it.id); }
    if (it && e.kind === 'label') it.label = (it.label || '').trim();
    if (e.ta && e.ta.parentNode) e.ta.remove();
    store.end();
    refreshUI(); invalidate();
    flushRemote();
    cv.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- tools
  var TOOLS = [
    { id: 'pen', key: 'p', label: 'Pen' }, { id: 'hl', icon: 'hl', key: 'l', label: 'Highlighter' }, { id: 'eraser', key: 'e', label: 'Eraser' }, 'sep',
    { id: 'arrow', key: 'a', label: 'Arrow' }, { id: 'rect', icon: 'rect', key: 'r', label: 'Rectangle' }, { id: 'ellipse', key: 'o', label: 'Circle / ellipse' }, { id: 'text', key: 't', label: 'Text' }, 'sep',
    { id: 'select', key: 'v', label: 'Select / move' }, { id: 'hand', key: 'h', label: 'Hand (pan)' }
  ];
  function buildToolbar() {
    var tb = $('#toolbar');
    TOOLS.forEach(function (t) {
      if (t === 'sep') { tb.appendChild(h('span', { class: 'sep' })); return; }
      tb.appendChild(h('button', { class: 'tool', 'data-tool': t.id, title: t.label + ' (' + t.key.toUpperCase() + ')', 'aria-label': t.label, 'aria-pressed': 'false',
        html: icon(t.icon || t.id) + '<span class="key">' + t.key.toUpperCase() + '</span>',
        onclick: function () { setTool(t.id); } }));
    });
    tb.appendChild(h('span', { class: 'sep' }));
    tb.appendChild(h('button', { class: 'tool', id: 'btn-clear', title: 'Clear canvas', 'aria-label': 'Clear canvas', html: icon('trash'), onclick: clearCanvas }));
  }
  function clearCanvas() {
    if (!board.items.length) { toast('The board is already empty'); return; }
    openModal({ title: 'Clear the whole board?', sub: 'Everything on this board is removed for everyone in the live session. You can undo with Ctrl/Cmd+Z.', small: true,
      actions: [{ label: 'Cancel' }, { label: 'Clear board', primary: true, onClick: function () { commitEdit(); var ids = new Set(board.items.map(function (i) { return i.id; })); store.change(function () { store.remove(ids); }); S.selection = new Set(); refreshUI(); invalidate(); toast('Board cleared. Undo with Ctrl/Cmd+Z'); } }] });
  }
  function setTool(id) {
    commitEdit();
    if (id === 'rect' || id === 'ellipse' || id === 'diamond' || id === 'round') { S.tool = 'shape'; S.shapeKind = id; S.def.shape.kind = id; }
    else S.tool = id;
    if (S.tool !== 'select') clearSelNoUI();
    refreshUI(); invalidate(); updateCursor();
  }
  function clearSelNoUI() { S.selection = new Set(); }
  function updateToolbar() {
    $$('.tool').forEach(function (b) {
      var id = b.getAttribute('data-tool'), on;
      if (id === 'ellipse') on = S.tool === 'shape' && S.shapeKind === 'ellipse';
      else if (id === 'rect') on = S.tool === 'shape' && S.shapeKind !== 'ellipse';
      else on = S.tool === id;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function updateCursor() {
    var c = 'default';
    if (S.gesture && (S.gesture.type === 'pan' || (S.gesture.type === 'move' && S.gesture.started))) c = 'grabbing';
    else if (S.space || S.tool === 'hand') c = 'grab';
    else if (S.tool === 'text') c = 'text';
    else if (S.tool !== 'select') c = 'crosshair';
    cv.style.cursor = c;
  }

  // ---------------------------------------------------------------- hit helpers
  function pointerMetrics(e) {
    var touch = !!(S.coarse || (e && e.pointerType === 'touch'));
    var z = Math.max(0.05, S.view.z || 1);
    return {
      touch: touch,
      tol: (touch ? 18 : 8) / z,
      minRadius: (touch ? 26 : 14) / z,
      maxBox: (touch ? 168 : 112) / z,
      moveSlop: touch ? 8 : 3,
      grabSlop: touch ? 18 : 12
    };
  }
  function hitOpt(m) { return { minRadius: m.minRadius, maxBox: m.maxBox }; }
  function hitHandle(e) {
    if (S.tool !== 'select') return null;
    var info = C.selectionInfo(board.items, S.selection);
    if (!info || !info.handles.length) return null;
    var r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    var touch = e.pointerType === 'touch' || S.coarse;
    var rad = touch ? 28 : 14;
    var p = evWorld(e);
    // The inside of a box moves. Resize handles only win out near the rim, so a pull doesn't resize.
    if (info.kind === 'rect' && info.rect && info.rect.w > 0 && info.rect.h > 0) {
      var inset = (rad + 6) / S.view.z, box = info.rect;
      if (box.w > inset * 2 && box.h > inset * 2 && p.x > box.x + inset && p.x < box.x + box.w - inset && p.y > box.y + inset && p.y < box.y + box.h - inset) return null;
    }
    var best = null, bestD = Infinity;
    for (var i = 0; i < info.handles.length; i++) {
      var hd = info.handles[i], px = hd.x * S.view.z + S.view.x, py = hd.y * S.view.z + S.view.y;
      var d = Math.hypot(px - sx, py - sy), need = hd.name === 'move' ? rad + 8 : rad;
      if (d <= need && d < bestD) { best = { handle: hd, info: info }; bestD = d; }
    }
    return best;
  }
  var RESIZE_CURSORS = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', p1: 'move', p2: 'move', move: 'move' };
  function selectionGrab(p, pad) {
    if (S.tool !== 'select' || !S.selection.size) return false;
    var info = C.selectionInfo(board.items, S.selection);
    if (!info || !info.rect) return false;
    var r = info.rect, m = pad || 0;
    return p.x >= r.x - m && p.x <= r.x + r.w + m && p.y >= r.y - m && p.y <= r.y + r.h + m;
  }
  function clearGrabTimer(g) { if (g && g.grabTimer) { clearTimeout(g.grabTimer); g.grabTimer = 0; } }
  // Press-and-hold on an existing mark picks it up instead of drawing over it.
  function armGrab(g, hit) {
    if (!hit || !g) return;
    clearGrabTimer(g);
    g.grabHit = hit;
    g.grabTimer = setTimeout(function () {
      g.grabTimer = 0;
      if (S.gesture !== g || g.grabbed || g.grabSlop) return;
      if (g.type !== 'draw' && g.type !== 'arrow' && g.type !== 'create') return;
      if (g.type !== 'create' && !g.pending) return;
      beginMoveFromGrab(g, hit);
    }, 340);
  }
  function beginMoveFromGrab(g, hit) {
    g.grabbed = true;
    g.pending = false;
    clearGrabTimer(g);
    if (g.item) {
      store.remove(new Set([g.item.id]));
      g.item = null;
      if (g.txn) { g.txn = false; store.end(); }
      markDirty();
    }
    S.tool = 'select';
    S.selection = new Set([hit.id]);
    g.type = 'move';
    g.hitId = hit.id;
    g.wasSelected = true;
    g.shift = false;
    g.started = false;
    g.p0 = g.lastP || g.p0;
    g.down.moved = false;
    refreshUI();
    updateCursor();
    invalidate();
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) { /* ignore */ }
  }
  function commitPendingMark(g) {
    if (!g.pending || g.item) return;
    g.pending = false;
    clearGrabTimer(g);
    var p0 = g.p0;
    store.begin();
    if (g.type === 'arrow') {
      var from = g.arrowFrom;
      var a = C.arrow(Object.assign({ x1: p0.x, y1: p0.y, x2: p0.x, y2: p0.y, from: from ? from.id : null }, S.def.arrow));
      store.add(a);
      g.item = a;
      S.snapId = from ? from.id : null;
    } else {
      var tool = g.drawTool || 'pen', dfn = S.def[tool];
      var s = C.stroke({ pts: [[C.round1(p0.x), C.round1(p0.y)]], color: dfn.color, width: dfn.width, hl: tool === 'hl' });
      store.add(s);
      g.item = s;
    }
    g.txn = true;
    invalidate();
  }

  // ---------------------------------------------------------------- pointer handling
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function startPinch() {
    cancelGesture();
    var pts = Array.from(S.pointers.values()), a = pts[0], b = pts[1];
    var r = cv.getBoundingClientRect();
    S.gesture = { type: 'pinch', d0: Math.max(1, dist(a, b)), mid0: { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top }, v0: { x: S.view.x, y: S.view.y, z: S.view.z } };
    S.ignoreUntilUp = true;
  }
  function cancelGesture() {
    var g = S.gesture; if (!g) return;
    clearGrabTimer(g);
    S.gesture = null; S.marquee = null; S.ghost = null; S.snapId = null;
    if ((g.type === 'draw' || g.type === 'arrow') && g.item) store.remove(new Set([g.item.id]));
    if (g.txn) store.end();
    invalidate(); flushRemote();
  }
  function gestureOwner(g) {
    if (!g) return null;
    if (g.pointerId != null) return g.pointerId;
    if (g.down && g.down.pointerId != null) return g.down.pointerId;
    return null;
  }

  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
    if (e.pointerType === 'touch') { S.coarse = true; e.preventDefault(); }
    closeMenus();
    if (S.editing) commitEdit();
    cv.focus({ preventScroll: true });
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    S.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    cancelAnim();
    if (S.pointers.size === 2) {
      var active = S.gesture;
      // Keep a pull that is already following the finger. A second touch before that still pans.
      if (active && active.started && (active.type === 'move' || active.type === 'resize' || active.type === 'endpoint')) return;
      startPinch();
      return;
    }
    if (S.pointers.size > 2 || S.ignoreUntilUp) return;
    if (e.button === 1 || S.space || S.tool === 'hand') {
      e.preventDefault();
      S.gesture = { type: 'pan', pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, vx: S.view.x, vy: S.view.y };
      updateCursor(); return;
    }
    var m = pointerMetrics(e);
    var p = evWorld(e), items = board.items;
    var down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, touch: m.touch, pointerId: e.pointerId };
    switch (S.tool) {
      case 'select': {
        var hh = hitHandle(e);
        if (hh) {
          if (hh.handle.name === 'move') {
            S.gesture = { type: 'move', p0: p, hitId: hh.info.item ? hh.info.item.id : null, wasSelected: true, shift: !!e.shiftKey, started: false, down: down };
            return;
          }
          store.begin();
          var it = hh.info.item;
          if (hh.info.kind === 'arrow') S.gesture = { type: 'endpoint', which: hh.handle.name, item: it, txn: true, down: down };
          else S.gesture = { type: 'resize', handle: hh.handle.name, item: it, start: C.rectOf(it), p0: p, txn: true, down: down };
          return;
        }
        var hit = C.hitTop(items, p.x, p.y, m.tol, hitOpt(m)), was = false, toggledOff = false;
        if (hit) {
          was = S.selection.has(hit.id);
          if (e.shiftKey) { if (was) { S.selection.delete(hit.id); toggledOff = true; } else S.selection.add(hit.id); }
          else if (!was) S.selection = new Set([hit.id]);
          refreshUI(); invalidate();
          if (toggledOff) { S.gesture = { type: 'none', down: down }; return; }
          S.gesture = { type: 'move', p0: p, hitId: hit.id, wasSelected: was, shift: !!e.shiftKey, started: false, down: down };
        } else if (selectionGrab(p, m.minRadius)) {
          S.gesture = { type: 'move', p0: p, hitId: null, wasSelected: true, shift: false, started: false, down: down };
        } else {
          if (!e.shiftKey) { if (S.selection.size) { S.selection = new Set(); refreshUI(); } }
          S.gesture = { type: 'marquee', p0: p, base: new Set(S.selection), down: down };
        }
        invalidate(); return;
      }
      case 'sticky': case 'shape': case 'frame': case 'text': {
        var grabC = C.hitTop(items, p.x, p.y, m.tol, hitOpt(m));
        S.gesture = { type: 'create', tool: S.tool, p0: p, down: down, pending: !!grabC, grabHit: grabC };
        armGrab(S.gesture, grabC);
        return;
      }
      case 'arrow': {
        var grabA = C.hitTop(items, p.x, p.y, m.tol, hitOpt(m));
        var from = C.snapTarget(items, p.x, p.y, m.tol, null);
        if (grabA) {
          S.gesture = { type: 'arrow', pending: true, p0: p, down: down, item: null, txn: false, arrowFrom: from };
          armGrab(S.gesture, grabA);
          return;
        }
        store.begin();
        var a = C.arrow(Object.assign({ x1: p.x, y1: p.y, x2: p.x, y2: p.y, from: from ? from.id : null }, S.def.arrow));
        store.add(a);
        S.snapId = from ? from.id : null;
        S.gesture = { type: 'arrow', item: a, txn: true, pending: false, down: down };
        invalidate(); return;
      }
      case 'pen': case 'hl': {
        var grabS = C.hitTop(items, p.x, p.y, m.tol, hitOpt(m));
        if (grabS) {
          S.gesture = { type: 'draw', pending: true, drawTool: S.tool, p0: p, down: down, item: null, txn: false };
          armGrab(S.gesture, grabS);
          return;
        }
        store.begin();
        var dInk = S.def[S.tool], sInk = C.stroke({ pts: [[C.round1(p.x), C.round1(p.y)]], color: dInk.color, width: dInk.width, hl: S.tool === 'hl' });
        store.add(sInk);
        S.gesture = { type: 'draw', item: sInk, txn: true, pending: false, drawTool: S.tool, down: down };
        invalidate(); return;
      }
      case 'eraser':
        store.begin();
        S.gesture = { type: 'erase', txn: true, down: down };
        eraseAt(p); return;
    }
  }

  function eraseAt(p) {
    var r = (S.coarse ? 16 : 11) / S.view.z, ids = new Set();
    board.items.forEach(function (it) { if (it.type === 'stroke' && C.hitItem(it, p.x, p.y, r, null)) ids.add(it.id); });
    if (ids.size) { store.remove(ids); invalidate(); }
  }

  function onMove(e) {
    var r = cv.getBoundingClientRect();
    sendCursor(e);
    if (S.pointers.has(e.pointerId)) S.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    var g = S.gesture;
    if (S.tool === 'eraser') { S.eraser = evWorld(e); if (!g) invalidate(); }
    if (!g) {
      if (S.tool === 'select' && e.pointerType !== 'touch' && !S.space) {
        var hh = hitHandle(e);
        if (hh) cv.style.cursor = RESIZE_CURSORS[hh.handle.name] || 'default';
        else {
          var hp = evWorld(e), hm = pointerMetrics(e);
          cv.style.cursor = (C.hitTop(board.items, hp.x, hp.y, hm.tol, hitOpt(hm)) || selectionGrab(hp, hm.minRadius)) ? 'move' : 'default';
        }
      }
      return;
    }
    var owner = gestureOwner(g);
    if (g.type !== 'pinch' && owner != null && e.pointerId !== owner) return;
    if (g.type === 'pinch') {
      if (S.pointers.size < 2) return;
      var pts = Array.from(S.pointers.values()), a = pts[0], b = pts[1];
      var mid = { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top };
      var nz = clampZ(g.v0.z * dist(a, b) / g.d0), k = nz / g.v0.z;
      userMovedView();
      S.view.z = nz;
      S.view.x = mid.x - (g.mid0.x - g.v0.x) * k; S.view.y = mid.y - (g.mid0.y - g.v0.y) * k;
      viewChanged(); return;
    }
    if (g.type === 'pan') {
      if (e.clientX !== g.sx || e.clientY !== g.sy) userMovedView();
      S.view.x = g.vx + (e.clientX - g.sx); S.view.y = g.vy + (e.clientY - g.sy);
      viewChanged(); return;
    }
    var p = evWorld(e), z = S.view.z;
    g.lastP = p;
    markDirty();
    if (g.down && !g.down.moved && Math.hypot(e.clientX - g.down.x, e.clientY - g.down.y) > (g.down.touch ? 8 : 3)) g.down.moved = true;
    switch (g.type) {
      case 'move': {
        if (!g.down.moved) return;
        if (!g.started) {
          g.started = true; store.begin(); g.txn = true;
          g.prep = C.prepareMove(board.items, S.selection);
          updateCursor();
        }
        C.applyMove(board.items, g.prep.startMap, p.x - g.p0.x, p.y - g.p0.y);
        invalidate(); break;
      }
      case 'resize': {
        var it = g.item, nr = C.resizeRect(g.start, g.handle, p.x - g.p0.x, p.y - g.p0.y, it.type === 'text' ? 40 : 36);
        it.x = C.round1(nr.x); it.y = C.round1(nr.y); it.w = C.round1(nr.w); it.h = C.round1(nr.h);
        if (it.type === 'text') autoH(it);
        invalidate(); break;
      }
      case 'endpoint': {
        var ar = g.item, one = g.which === 'p1';
        var tgt = C.snapTarget(board.items, p.x, p.y, 8 / z, null);
        var other = one ? ar.to : ar.from;
        if (tgt && tgt.id === other) tgt = null;
        if (one) { ar.x1 = C.round1(p.x); ar.y1 = C.round1(p.y); ar.from = null; } else { ar.x2 = C.round1(p.x); ar.y2 = C.round1(p.y); ar.to = null; }
        g.target = tgt; S.snapId = tgt ? tgt.id : null;
        invalidate(); break;
      }
      case 'marquee': {
        var rx = Math.min(g.p0.x, p.x), ry = Math.min(g.p0.y, p.y), rw = Math.abs(p.x - g.p0.x), rh = Math.abs(p.y - g.p0.y);
        if (!g.down.moved) return;
        var rect = { x: rx, y: ry, w: rw, h: rh }; S.marquee = rect;
        var byId = C.mapById(board.items), sel = new Set(g.base);
        board.items.forEach(function (it) {
          var bb = C.boundsOf(it, byId);
          if (it.type === 'frame' ? C.rectContains(rect, bb) : C.rectsIntersect(bb, rect)) sel.add(it.id);
        });
        S.selection = sel; invalidate(); break;
      }
      case 'create': {
        if (g.grabHit && !g.grabbed && !g.grabSlop) {
          if (Math.hypot(e.clientX - g.down.x, e.clientY - g.down.y) > (g.down.touch ? 18 : 12)) { g.grabSlop = true; g.pending = false; clearGrabTimer(g); }
          else return;
        }
        if (!g.down.moved) return;
        S.ghost = { x: Math.min(g.p0.x, p.x), y: Math.min(g.p0.y, p.y), w: Math.abs(p.x - g.p0.x), h: Math.abs(p.y - g.p0.y) };
        invalidate(); break;
      }
      case 'arrow': {
        if (g.pending && !g.grabbed) {
          if (Math.hypot(e.clientX - g.down.x, e.clientY - g.down.y) <= (g.down.touch ? 18 : 12)) return;
          g.grabSlop = true;
          commitPendingMark(g);
        }
        if (!g.item) return;
        var a2 = g.item, t2 = C.snapTarget(board.items, p.x, p.y, 8 / z, a2.from);
        a2.x2 = C.round1(p.x); a2.y2 = C.round1(p.y); a2.to = null;
        g.target = t2; S.snapId = t2 ? t2.id : (a2.from || null);
        invalidate(); break;
      }
      case 'draw': {
        if (g.pending && !g.grabbed) {
          if (Math.hypot(e.clientX - g.down.x, e.clientY - g.down.y) <= (g.down.touch ? 18 : 12)) return;
          g.grabSlop = true;
          commitPendingMark(g);
        }
        if (!g.item) return;
        var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        if (!evs.length) evs = [e];
        var pts2 = g.item.pts;
        evs.forEach(function (ev) {
          var q = evWorld(ev), last = pts2[pts2.length - 1];
          if (Math.hypot(q.x - last[0], q.y - last[1]) * z >= 1.5) pts2.push([C.round1(q.x), C.round1(q.y)]);
        });
        invalidate(); break;
      }
      case 'erase': eraseAt(p); break;
    }
  }

  function onUp(e) {
    var had = S.pointers.delete(e.pointerId);
    try { cv.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (!had) return;
    var g = S.gesture;
    if (S.pointers.size === 0) {
      var ig = S.ignoreUntilUp; S.ignoreUntilUp = false;
      if (g && g.type === 'pinch') { S.gesture = null; saveSoon(); updateCursor(); return; }
      if (ig) return;
    } else if (g && g.type === 'pinch') { if (S.pointers.size < 2) { S.gesture = null; } return; }
    if (!g) return;
    var ownerUp = gestureOwner(g);
    if (g.type !== 'pinch' && ownerUp != null && e.pointerId !== ownerUp) return;
    clearGrabTimer(g);
    var p = evWorld(e), clickLike = !g.down || !g.down.moved;
    var now = performance.now();
    var isDouble = !!(S.lastTap && now - S.lastTap.t < 420 && Math.hypot(S.lastTap.x - e.clientX, S.lastTap.y - e.clientY) < 14);
    S.gesture = null; S.marquee = null; S.ghost = null; S.snapId = null;
    switch (g.type) {
      case 'pan': updateCursor(); saveSoon(); break;
      case 'move':
        if (g.started) store.end();
        else if (!g.grabbed && !g.shift && g.wasSelected && S.selection.size > 1 && g.hitId) select([g.hitId]);
        else if (!g.grabbed && !isDouble && !g.shift && clickLike && g.wasSelected && S.selection.size === 1 && g.hitId) {
          var mm = pointerMetrics(e);
          var stack = C.hitStack(board.items, p.x, p.y, mm.tol, hitOpt(mm)), ix = -1, si;
          for (si = 0; si < stack.length; si++) if (stack[si].id === g.hitId) { ix = si; break; }
          if (ix >= 0 && stack.length > 1) select([stack[(ix + 1) % stack.length].id]);
        }
        updateCursor();
        break;
      case 'resize': store.end(); break;
      case 'endpoint': {
        var ar = g.item;
        if (g.target) { if (g.which === 'p1') ar.from = g.target.id; else ar.to = g.target.id; }
        store.end(); break;
      }
      case 'marquee': refreshUI(); break;
      case 'create': finishCreate(g, p); break;
      case 'arrow': {
        if (g.pending || !g.item) break;
        var a = g.item;
        if (g.target) a.to = g.target.id;
        var ends = C.arrowEnds(a, C.mapById(board.items));
        if (Math.hypot(ends.p2.x - ends.p1.x, ends.p2.y - ends.p1.y) < 10 / S.view.z) { store.remove(new Set([a.id])); store.end(); }
        else { store.end(); select([a.id]); S.tool = 'select'; refreshUI(); updateCursor(); }
        break;
      }
      case 'draw':
        if (g.pending) {
          var tool = g.drawTool || 'pen', dfn = S.def[tool];
          var dot = C.stroke({ pts: [[C.round1(g.p0.x), C.round1(g.p0.y)]], color: dfn.color, width: dfn.width, hl: tool === 'hl' });
          store.change(function () { store.add(dot); });
        } else if (g.txn) store.end();
        break;
      case 'erase': store.end(); break;
    }
    invalidate();
    flushRemote();
    if (S.refitPending && !S.gesture) { S.refitPending = false; setTimeout(function () { refitIfFollowing(true); }, 0); }
    if (S.tool === 'select' && g.type !== 'pan' && g.type !== 'pinch' && clickLike && !g.grabbed && g.type !== 'create') {
      if (isDouble) { S.lastTap = null; handleDouble(p); }
      else S.lastTap = { t: now, x: e.clientX, y: e.clientY };
    } else S.lastTap = null;
  }
  function saveSoon() { scheduleSave(false); }

  function finishCreate(g, p) {
    var drag = g.down.moved ? { x: Math.min(g.p0.x, p.x), y: Math.min(g.p0.y, p.y), w: Math.abs(p.x - g.p0.x), h: Math.abs(p.y - g.p0.y) } : null;
    if (drag && (drag.w < 24 || drag.h < 24) && g.tool !== 'text') drag = null;
    if (drag && g.tool === 'text' && drag.w < 40) drag = null;
    var item, edit = null, d = S.def;
    function rectOr(w, h) { return drag || { x: g.p0.x - w / 2, y: g.p0.y - h / 2, w: w, h: h }; }
    if (g.tool === 'sticky') {
      var r = rectOr(180, 180);
      item = C.sticky({ x: C.round1(r.x), y: C.round1(r.y), w: C.round1(r.w), h: C.round1(r.h), color: d.sticky.color, author: S.name || '' }); edit = 'text';
    } else if (g.tool === 'shape') {
      var k = S.shapeKind, dw = k === 'diamond' ? 180 : 170, dh = k === 'diamond' ? 120 : 100;
      var r2 = rectOr(dw, dh);
      item = C.shape({ kind: k, x: C.round1(r2.x), y: C.round1(r2.y), w: C.round1(r2.w), h: C.round1(r2.h), fill: d.shape.fill, stroke: d.shape.stroke });
    } else if (g.tool === 'frame') {
      var r3 = rectOr(420, 300);
      item = C.frame({ x: C.round1(r3.x), y: C.round1(r3.y), w: C.round1(r3.w), h: C.round1(r3.h), title: 'Section' }); edit = 'title';
    } else {
      var tw = drag ? drag.w : 260;
      item = C.textItem({ x: C.round1(drag ? drag.x : g.p0.x), y: C.round1(drag ? drag.y : g.p0.y - 15), w: C.round1(tw), size: d.text.size, color: d.text.color });
      autoH(item); edit = 'text';
    }
    store.change(function () { store.add(item); });
    S.tool = 'select'; select([item.id]); updateCursor();
    if (edit) startEdit(item.id, edit);
  }

  function handleDouble(p) {
    var m = pointerMetrics(null), hit = C.hitTop(board.items, p.x, p.y, m.tol, hitOpt(m));
    if (hit) {
      select([hit.id]);
      if (hit.type === 'stroke') return;
      startEdit(hit.id);
    } else {
      var s = C.textItem({ x: C.round1(p.x), y: C.round1(p.y - 15), w: 260, size: S.def.text.size, color: S.def.text.color });
      autoH(s);
      store.change(function () { store.add(s); });
      select([s.id]); startEdit(s.id, 'text');
    }
  }

  function onWheel(e) {
    e.preventDefault(); cancelAnim();
    var r = cv.getBoundingClientRect(), dx = e.deltaX, dy = e.deltaY;
    if (e.deltaMode === 1) { dx *= 16; dy *= 16; } else if (e.deltaMode === 2) { dx *= H; dy *= H; }
    if (e.ctrlKey) zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * 0.01));
    else if (e.shiftKey || Math.abs(dx) > 0.5) { S.view.x -= e.shiftKey && !dx ? dy : dx; S.view.y -= e.shiftKey && !dx ? 0 : dy; viewChanged(); }
    else zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * 0.0016));
  }

  // ---------------------------------------------------------------- keyboard
  function isTyping(t) { return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
  function onKey(e) {
    if (isTyping(e.target) || modalCount > 0) return;
    var mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    if (e.key === ' ') { e.preventDefault(); if (!S.space) { S.space = true; updateCursor(); } return; }
    if (mod) {
      var handled = true;
      switch (k) {
        case 'z': if (e.shiftKey) store.redo(); else store.undo(); break;
        case 'y': store.redo(); break;
        case 'd': duplicateSelection(); break;
        case 'c': copySelection(); handled = S.selection.size > 0; break;
        case 'x': if (copySelection()) deleteSelection(); break;
        case 'v': pasteClip(); break;
        case 'a': select(board.items.map(function (i) { return i.id; })); break;
        case '0': resetZoom(); break;
        case ']': if (S.selection.size) store.change(function () { if (e.shiftKey) store.toFront(S.selection); else store.bringForward(S.selection); }); break;
        case '[': if (S.selection.size) store.change(function () { if (e.shiftKey) store.toBack(S.selection); else store.sendBackward(S.selection); }); break;
        case 's': saveBoardExplicit(); break;
        case '=': case '+': zoomButton(1.25); break;
        case '-': zoomButton(0.8); break;
        default: handled = false;
      }
      if (handled) e.preventDefault();
      refreshUI(); invalidate();
      return;
    }
    if (e.altKey) return;
    var map = { v: 'select', h: 'hand', r: 'rect', o: 'ellipse', d: 'diamond', a: 'arrow', p: 'pen', l: 'hl', e: 'eraser', t: 'text' };
    if (map[k] && !e.shiftKey) { e.preventDefault(); setTool(map[k]); return; }
    if (k === 'delete' || k === 'backspace') { e.preventDefault(); deleteSelection(); return; }
    if (k === 'escape') { if (S.gesture) cancelGesture(); if (S.tool !== 'pen' && S.tool !== 'hl' && S.tool !== 'eraser') S.tool = 'select'; clearSel(); closeMenus(); refreshUI(); updateCursor(); invalidate(); return; }
    if (k.indexOf('arrow') === 0 && S.selection.size) {
      e.preventDefault(); var st = e.shiftKey ? 10 : 1;
      nudge(k === 'arrowleft' ? -st : k === 'arrowright' ? st : 0, k === 'arrowup' ? -st : k === 'arrowdown' ? st : 0); return;
    }
    if (e.key === '+' || e.key === '=') { zoomButton(1.25); return; }
    if (e.key === '-' || e.key === '_') { zoomButton(0.8); return; }
    if (e.code === 'Digit1' && e.shiftKey) { fitContent(true); return; }
    if (e.key === '?') { showHelp(); return; }
  }
  function onKeyUp(e) { if (e.key === ' ' && S.space) { S.space = false; updateCursor(); } }

  // ---------------------------------------------------------------- properties bar
  function swatchRow(opts, cur, onPick, label) {
    var g = h('div', { class: 'pgroup', role: 'group', 'aria-label': label });
    opts.forEach(function (c) {
      var cls = 'swatch' + (c === 'none' || c === 'ink' || c === 'surface' ? ' ' + c : '');
      var b = h('button', { class: cls, title: c === 'ink' ? 'Default ink' : c === 'none' ? 'No fill' : c === 'surface' ? 'Surface' : c, 'aria-label': label + ' ' + c, 'aria-pressed': cur === c ? 'true' : 'false',
        'data-val': c, onclick: function () { onPick(c); } });
      if (cls === 'swatch') b.style.background = c;
      g.appendChild(b);
    });
    return g;
  }
  function segRow(opts, cur, onPick, label) {
    var g = h('div', { class: 'seg', role: 'group', 'aria-label': label });
    opts.forEach(function (o) {
      g.appendChild(h('button', { title: o.title || o.label || '', 'aria-label': (o.title || o.label) + '', 'aria-pressed': String(cur) === String(o.value) ? 'true' : 'false', 'data-val': o.value, html: o.icon ? '<span class="ico">' + icon(o.icon) + '</span>' : null, onclick: function () { onPick(o.value); } }, o.icon ? null : o.label));
    });
    return g;
  }
  function common(items, key) { var v = items.length ? items[0][key] : undefined; for (var i = 1; i < items.length; i++) if (items[i][key] !== v) return null; return v; }
  function overlapStack(it) {
    if (!it) return [];
    var b = C.boundsOf(it, C.mapById(board.items));
    var m = pointerMetrics(null);
    return C.hitStack(board.items, b.x + b.w / 2, b.y + b.h / 2, m.tol, hitOpt(m));
  }
  function overlapCount(it) { return overlapStack(it).length; }
  function cycleUnder(id) {
    var stack = overlapStack(store.get(id));
    if (stack.length < 2) return;
    var ix = 0, i;
    for (i = 0; i < stack.length; i++) if (stack[i].id === id) { ix = i; break; }
    select([stack[(ix + 1) % stack.length].id]);
  }

  function setProp(type, key, value) {
    var items = selItems().filter(function (i) { return i.type === type; });
    var dk = type === 'stroke' ? ((items[0] && items[0].hl) || S.tool === 'hl' ? 'hl' : 'pen') : type;
    if (S.def[dk]) S.def[dk][key] = value;
    if (items.length) store.change(function () { items.forEach(function (it) { it[key] = value; autoH(it); }); });
    if (type === 'shape' && key === 'kind') { S.shapeKind = value; }
    refreshUI(); invalidate();
  }

  function buildProps() {
    var bar = $('#props'); bar.innerHTML = '';
    var sel = selItems(), types = [], tool = S.tool;
    if (sel.length) sel.forEach(function (i) { if (types.indexOf(i.type) < 0) types.push(i.type); });
    else if (tool === 'sticky') types = ['sticky']; else if (tool === 'shape') types = ['shape']; else if (tool === 'text') types = ['text'];
    else if (tool === 'arrow') types = ['arrow']; else if (tool === 'pen' || tool === 'hl') types = ['stroke'];
    if (!types.length) { bar.hidden = true; return; }
    var first = true;
    function sep() { if (!first) bar.appendChild(h('span', { class: 'psep' })); first = false; }
    types.forEach(function (type) {
      var its = sel.filter(function (i) { return i.type === type; });
      function val(key, def) { return its.length ? common(its, key) : def; }
      if (type === 'sticky') {
        sep();
        bar.appendChild(swatchRow(C.STICKY_COLORS, val('color', S.def.sticky.color), function (c) { setProp('sticky', 'color', c); }, 'Note colour'));
        if (its.length) {
          var tagged = its.every(function (i) { return !!i.author; });
          bar.appendChild(h('button', { class: 'pbtn txt', 'aria-pressed': tagged ? 'true' : 'false', title: 'Show your name on the note', 'data-act': 'tag',
            onclick: function () {
              if (!S.name && !tagged) { askName(); return; }
              store.change(function () { its.forEach(function (i) { i.author = tagged ? '' : S.name; }); });
            } }, tagged ? 'Name tag ✓' : 'Name tag'));
        }
      } else if (type === 'shape') {
        sep();
        bar.appendChild(segRow([{ value: 'rect', icon: 'rect', title: 'Rectangle' }, { value: 'round', icon: 'rounded', title: 'Rounded' }, { value: 'ellipse', icon: 'ellipse', title: 'Ellipse' }, { value: 'diamond', icon: 'diamond', title: 'Diamond' }],
          val('kind', S.def.shape.kind), function (v) { setProp('shape', 'kind', v); }, 'Shape'));
        bar.appendChild(h('span', { class: 'plabel' }, 'Fill'));
        bar.appendChild(swatchRow(C.SHAPE_FILLS, val('fill', S.def.shape.fill), function (c) { setProp('shape', 'fill', c); }, 'Fill'));
        bar.appendChild(h('span', { class: 'plabel' }, 'Line'));
        bar.appendChild(swatchRow(C.INK_COLORS, val('stroke', S.def.shape.stroke), function (c) { setProp('shape', 'stroke', c); }, 'Line colour'));
      } else if (type === 'text') {
        sep();
        bar.appendChild(segRow([{ value: 16, label: 'S', title: 'Small' }, { value: 24, label: 'M', title: 'Medium' }, { value: 36, label: 'L', title: 'Large' }, { value: 56, label: 'XL', title: 'Extra large' }],
          val('size', S.def.text.size), function (v) { setProp('text', 'size', v); }, 'Text size'));
        bar.appendChild(swatchRow(C.INK_COLORS, val('color', S.def.text.color), function (c) { setProp('text', 'color', c); }, 'Text colour'));
      } else if (type === 'arrow') {
        sep();
        bar.appendChild(swatchRow(C.INK_COLORS, val('color', S.def.arrow.color), function (c) { setProp('arrow', 'color', c); }, 'Arrow colour'));
        bar.appendChild(segRow([{ value: 1.5, label: 'S', title: 'Thin' }, { value: 2.5, label: 'M', title: 'Medium' }, { value: 4, label: 'L', title: 'Thick' }], val('width', S.def.arrow.width), function (v) { setProp('arrow', 'width', v); }, 'Arrow width'));
        bar.appendChild(segRow([{ value: 'none', label: '—', title: 'No arrowhead' }, { value: 'end', label: '→', title: 'Arrowhead' }, { value: 'both', label: '↔', title: 'Both ends' }], val('head', S.def.arrow.head), function (v) { setProp('arrow', 'head', v); }, 'Arrowheads'));
        if (its.length === 1) bar.appendChild(h('button', { class: 'pbtn txt', title: 'Edit label', 'data-act': 'label', onclick: function () { startEdit(its[0].id, 'label'); } }, its[0].label ? 'Edit label' : 'Add label'));
      } else if (type === 'stroke') {
        sep();
        var isHl = its.length ? !!its[0].hl : tool === 'hl';
        bar.appendChild(swatchRow(isHl ? C.HL_COLORS : C.INK_COLORS, val('color', S.def[isHl ? 'hl' : 'pen'].color), function (c) { setProp('stroke', 'color', c); }, 'Ink colour'));
        var wopts = isHl ? [{ value: 12, label: 'S', title: 'Thin' }, { value: 20, label: 'M', title: 'Medium' }, { value: 32, label: 'L', title: 'Thick' }] : [{ value: 2, label: 'S', title: 'Thin' }, { value: 4, label: 'M', title: 'Medium' }, { value: 8, label: 'L', title: 'Thick' }];
        bar.appendChild(segRow(wopts, val('width', S.def[isHl ? 'hl' : 'pen'].width), function (v) { setProp('stroke', 'width', v); }, 'Stroke width'));
      } else if (type === 'frame') {
        sep();
        if (its.length === 1) bar.appendChild(h('button', { class: 'pbtn txt', 'data-act': 'rename-frame', onclick: function () { startEdit(its[0].id, 'title'); } }, 'Rename frame'));
      }
    });
    if (sel.length) {
      bar.appendChild(h('span', { class: 'psep' }));
      if (sel.length === 1 && overlapCount(sel[0]) > 1) {
        bar.appendChild(h('button', { class: 'pbtn txt', title: 'Select the overlapping object underneath', 'aria-label': 'Select underneath', 'data-act': 'under',
          onclick: function () { cycleUnder(sel[0].id); } }, 'Under'));
      }
      [['dup', 'copy', 'Duplicate (Ctrl/Cmd+D)', function () { duplicateSelection(); }],
        ['front', 'front', 'Bring forward (Ctrl/Cmd+]) · Shift sends to front', function (ev) { store.change(function () { if (ev && ev.shiftKey) store.toFront(S.selection); else store.bringForward(S.selection); }); }],
        ['back', 'back', 'Send backward (Ctrl/Cmd+[) · Shift sends to back', function (ev) { store.change(function () { if (ev && ev.shiftKey) store.toBack(S.selection); else store.sendBackward(S.selection); }); }],
        ['del', 'trash', 'Delete (Del)', function () { deleteSelection(); }]].forEach(function (a) {
        bar.appendChild(h('button', { class: 'pbtn' + (a[0] === 'del' ? ' danger' : ''), title: a[2], 'aria-label': a[2], 'data-act': a[0], html: icon(a[1]), onclick: function (ev) { a[3](ev); refreshUI(); invalidate(); } }));
        bar.lastChild.firstChild.style.cssText = 'width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round';
      });
    }
    bar.hidden = false;
  }

  // ---------------------------------------------------------------- UI refresh
  function refreshUI() {
    if (!board) return;
    updateToolbar();
    buildProps();
    $('#btn-undo').disabled = !store.canUndo();
    $('#btn-redo').disabled = !store.canRedo();
  }

  function setTheme(t) {
    S.theme = t; document.documentElement.setAttribute('data-theme', t); LS.set('halo.theme', t);
    $('#btn-theme .ico').innerHTML = icon(t === 'dark' ? 'sun' : 'moon');
    $('#btn-theme').title = t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    invalidate();
  }
  function updateNameChip() { updateBadge(); }
  function askName() {
    askText('Your display name', S.name, 'Save', function (v) { S.name = v.slice(0, 24); LS.set('halo.name', S.name); updateNameChip(); toast(S.name ? 'Name saved' : 'Name cleared'); },
      'Shown next to your cursor in live sessions. Stays on this device.');
  }

  // ---------------------------------------------------------------- menus
  function closeMenus() { $('#menu-export').hidden = true; }

  function showHelp() {
    var rows = [['Pen', 'P'], ['Highlighter', 'L'], ['Eraser', 'E'], ['Arrow', 'A'], ['Rectangle', 'R'], ['Ellipse', 'O'], ['Diamond', 'D'], ['Text', 'T'], ['Select / move', 'V'], ['Hand / pan', 'H or hold Space'],
      ['Pull a mark', 'Select it, or hold it'], ['Save', 'Ctrl/Cmd+S'], ['Bring forward', 'Ctrl/Cmd+]'], ['Send backward', 'Ctrl/Cmd+['], ['To front / back', 'Ctrl/Cmd+Shift+] / ['],
      ['Undo / redo', 'Ctrl/Cmd+Z / +Shift+Z'], ['Duplicate', 'Ctrl/Cmd+D'], ['Copy / paste', 'Ctrl/Cmd+C / V'], ['Select all', 'Ctrl/Cmd+A'], ['Delete', 'Del or Backspace'], ['Zoom', 'Wheel, pinch or + / -'], ['Reset zoom', 'Ctrl/Cmd+0'], ['Fit content', 'Shift+1'], ['Edit text', 'Double-click'], ['Nudge', 'Arrow keys']];
    var box = h('div', { class: 'keys' });
    rows.forEach(function (r) { box.appendChild(h('div', null, h('span', null, r[0]), h('kbd', null, r[1]))); });
    openModal({ title: 'Keyboard shortcuts', body: box });
  }
  // ---------------------------------------------------------------- share / export / import
  function boardUrl(code) { return location.origin + location.pathname + location.search + '#board=' + code; }
  async function copyText(text) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (e) { /* fall through */ }
    try {
      var ta = h('textarea', { style: 'position:fixed;left:-9999px;top:0' }); ta.value = text; document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  async function shareLink() {
    commitEdit(); saveNow();
    var snapshot = Object.assign({}, board, { view: { x: S.view.x, y: S.view.y, z: S.view.z } });
    var code;
    try { code = await C.encodeShare(snapshot); } catch (e) { toast('Could not create a share link', 'err'); return; }
    var url = boardUrl(code);
    if (await copyText(url)) {
      toast(url.length > 60000 ? 'Share link copied. It is long, so export JSON if a chat app trims it.' : 'Share link copied. Anyone who opens it can edit their own copy.');
    } else {
      var inp = h('input', { type: 'text', readonly: 'readonly', value: url, 'aria-label': 'Share link' });
      inp.addEventListener('focus', function () { inp.select(); });
      openModal({ title: 'Copy your share link', sub: 'Your browser blocked automatic copying. Copy the link below.', body: h('div', { class: 'linkbox' }, inp), small: true });
    }
    lastShareUrl = url;
  }
  var lastShareUrl = '';

  function download(name, blob) {
    var a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function slug(s) { return (s || 'board').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board'; }
  function exportPNG() {
    commitEdit();
    var b = C.contentBounds(board.items);
    if (!b) { toast('Nothing to export yet. Add something to the board first.'); return; }
    var pad = 48, w = Math.ceil(b.w + pad * 2), hgt = Math.ceil(b.h + pad * 2);
    var scale = Math.min(2, 8192 / Math.max(w, hgt));
    var out = document.createElement('canvas'); out.width = Math.max(1, Math.round(w * scale)); out.height = Math.max(1, Math.round(hgt * scale));
    R.drawScene(out.getContext('2d'), board, { theme: S.theme, view: { x: pad - b.x, y: pad - b.y, z: 1 }, width: w, height: hgt, dpr: scale, grid: false });
    out.toBlob(function (blob) {
      if (!blob) { toast('Export failed', 'err'); return; }
      download(slug(board.name) + '.png', blob); toast('PNG exported');
    }, 'image/png');
  }
  function exportJSON() {
    commitEdit(); saveNow();
    download(slug(board.name) + '.halo.json', new Blob([JSON.stringify(C.sanitizeBoard(board), null, 1)], { type: 'application/json' }));
    toast('JSON exported');
  }
  function importJSONText(text, fromName) {
    var raw; try { raw = JSON.parse(text); } catch (e) { toast('That file is not valid JSON', 'err'); return; }
    var b; try { b = C.sanitizeBoard(raw); } catch (e) { toast('That file is not a Halo board', 'err'); return; }
    if (!b.items.length && !(raw && Array.isArray(raw.items))) { toast('That file is not a Halo board', 'err'); return; }
    var nb = C.createBoard(b.name, b.items); nb.view = b.view;
    saveNow(); openBoard(nb, { fit: true });
    toast('Imported "' + nb.name + '"');
  }

  async function importFromHash() {
    var code = C.parseShareHash(location.hash); if (!code) return false;
    var b;
    try { b = await C.decodeShare(code); } catch (e) { toast('That share link could not be opened', 'err'); history.replaceState(null, '', location.pathname + location.search); return false; }
    var existing = readBoard(b.id), msg = 'Opened shared board "' + b.name + '"';
    if (existing) {
      if (JSON.stringify(existing.items) === JSON.stringify(b.items)) { openBoard(existing, { keepView: true }); S.view = { x: existing.view.x, y: existing.view.y, z: existing.view.z }; invalidate(); history.replaceState(null, '', location.pathname + location.search); toast(msg); return true; }
      b.id = C.uid(); b.name = b.name + ' (shared)'; msg = 'Opened a copy of the shared board';
    }
    b.created = b.updated = Date.now();
    if (board) saveNow();
    openBoard(b, { fit: false, keepView: true });
    S.view = { x: b.view.x, y: b.view.y, z: b.view.z };
    if (!b.items.length) S.view = { x: W / 2, y: H / 2, z: 1 };
    invalidate();
    if (LS.get('halo.board.' + b.id, null)) history.replaceState(null, '', location.pathname + location.search);
    toast(msg);
    return true;
  }

  // ---------------------------------------------------------------- wiring
  function bind() {
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', function (e) { S.pointers.delete(e.pointerId); if (S.pointers.size === 0) { S.ignoreUntilUp = false; } cancelGesture(); });
    cv.addEventListener('wheel', onWheel, { passive: false });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', function () { S.space = false; updateCursor(); });
    window.addEventListener('resize', resize);
    window.addEventListener('pagehide', saveNow);
    document.addEventListener('visibilitychange', function () { if (document.hidden) saveNow(); });
    window.addEventListener('hashchange', function () { var rh = HaloSync.parseRoomHash(location.hash); if (rh && !(board && board.room && board.room.id === rh.room)) joinRoomFromHash(); else if (C.parseShareHash(location.hash)) importFromHash(); });
    window.addEventListener('dragover', function (e) { e.preventDefault(); });
    window.addEventListener('drop', function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && /json$/i.test(f.name)) f.text().then(function (t) { importJSONText(t, f.name); });
    });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(document.body);

    $('#zoom-in').onclick = function () { zoomButton(1.25); };
    $('#zoom-out').onclick = function () { zoomButton(0.8); };
    $('#zoom-label').onclick = resetZoom;
    $('#zoom-fit').onclick = function () { fitContent(true); };
    $('#btn-undo').onclick = function () { commitEdit(); store.undo(); refreshUI(); invalidate(); };
    $('#btn-redo').onclick = function () { commitEdit(); store.redo(); refreshUI(); invalidate(); };
    $('#btn-theme').onclick = function () { setTheme(S.theme === 'dark' ? 'light' : 'dark'); };
    $('#btn-invite').onclick = inviteLive;
    $('#live-badge').onclick = showLivePanel;
    $('#btn-help').onclick = showHelp;
    $('#btn-boards').onclick = function () { var d = $('#drawer'); d.hidden = !d.hidden; $('#btn-boards').setAttribute('aria-pressed', String(!d.hidden)); if (!d.hidden) renderBoardList(); };
    $('#drawer-close').onclick = function () { $('#drawer').hidden = true; $('#btn-boards').setAttribute('aria-pressed', 'false'); };
    $('#drawer-new').onclick = function () { createBoardAndOpen('Untitled board', [], false); renderBoardList(); };
    $('#btn-export').onclick = function (e) { e.stopPropagation(); var m = $('#menu-export'); m.hidden = !m.hidden; };
    document.addEventListener('pointerdown', function (e) { if (!e.target.closest('.menu-wrap')) closeMenus(); });
    $('#menu-export').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; closeMenus();
      var act = b.getAttribute('data-act');
      if (act === 'save') saveBoardExplicit(); else if (act === 'png') exportPNG(); else if (act === 'json') exportJSON(); else if (act === 'import') $('#file-input').click();
    });
    $('#file-input').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      f.text().then(function (t) { importJSONText(t, f.name); }); e.target.value = '';
    });
    var nameInput = $('#board-name');
    nameInput.addEventListener('change', function () { renameBoard(board.id, nameInput.value); });
    nameInput.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') nameInput.blur(); });
  }

  // ---------------------------------------------------------------- boot
  async function boot() {
    hydrateIcons(document);
    buildToolbar();
    purgeV1Starter();
    S.name = LS.get('halo.name', '') || '';
    updateNameChip();
    var th = LS.get('halo.theme', null);
    if (th !== 'dark' && th !== 'light') th = self.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    bind();
    try { S.coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); } catch (err) { S.coarse = false; }
    resize();
    setTheme(th);
    var opened = false;
    if (HaloSync.parseRoomHash(location.hash)) { joinRoomFromHash(); }
    else if (C.parseShareHash(location.hash)) {
      // placeholder board so the app is usable if the link is broken
      var cur0 = LS.get('halo.current', null), b0 = cur0 && readBoard(cur0);
      if (b0) { openBoard(b0, { keepView: true }); S.view = { x: b0.view.x, y: b0.view.y, z: b0.view.z }; }
      opened = await importFromHash();
      if (!board) createBoardAndOpen('Untitled board', [], false);
    }
    if (!board) {
      var cur = LS.get('halo.current', null), b = cur && readBoard(cur);
      if (!b) { var ix = loadIndex().sort(function (a, c) { return c.updated - a.updated; }); b = ix.length ? readBoard(ix[0].id) : null; }
      if (b) {
        openBoard(b, { keepView: true }); S.view = { x: b.view.x, y: b.view.y, z: b.view.z };
        var ft = fitTarget();
        S.followFit = !b.items.length || (Math.abs(ft.z - S.view.z) < 0.01 * ft.z && Math.abs(ft.x - S.view.x) < 3 && Math.abs(ft.y - S.view.y) < 3);
        if (S.followFit && b.items.length && contentOutsideSafe()) { S.view = fitTarget(); }
      }
      else { openBoard(C.createBoard('My whiteboard', [])); S.followFit = true; }
    }
    invalidate();
    cv.focus({ preventScroll: true });
    document.documentElement.setAttribute('data-ready', '1');
  }

  // ---------------------------------------------------------------- live collaboration
  // Rooms: #room=<id>&k=<key>. Every payload is AES-GCM encrypted in the browser with the key from the link,
  // then published over MQTT-over-WebSocket relays. The relays only ever see ciphertext.
  var HS = self.HaloSync;
  var RELAYS = [
    { url: 'wss://public.cloud.shiftr.io:443', user: 'public', pass: 'public' },
    { url: 'wss://broker.emqx.io:8084/mqtt' },
    { url: 'wss://broker.hivemq.com:8884/mqtt' }
  ];
  var CLIENT = HS.newClientId();
  var PEER_COLORS = ['#e8590c', '#1c7ed6', '#2f9e44', '#ae3ec9', '#f08c00', '#0ca678', '#d6336c'];
  var L = { room: null, key: null, topic: '', clients: [], peers: new Map(), seen: new Map(), prev: null, dirty: false, synced: false,
    parts: new Map(), pendingState: new Map(), lastCur: 0, color: PEER_COLORS[Math.floor(Math.random() * PEER_COLORS.length)], gen: 0, lastInvite: '' };
  var bchan = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('halo-wb-live') : null;
  function boardKey() { return board ? (board.room ? 'r:' + board.room.id : 'l:' + board.id) : ''; }
  function myName() { return S.name || ('Guest ' + CLIENT.slice(1, 4).toUpperCase()); }
  function relayOpen() { return L.clients.some(function (c) { return c.state === 'open'; }); }
  function remember(mid) {
    L.seen.set(mid, Date.now());
    if (L.seen.size > 4000) { var cut = Date.now() - 60000; L.seen.forEach(function (t, k) { if (t < cut) L.seen.delete(k); }); }
  }
  function send(msg) {
    if (!board) return;
    msg.v = 1; msg.mid = HS.newClientId(); msg.f = CLIENT; msg.b = boardKey(); msg.n = myName(); msg.c = L.color;
    remember(msg.mid);
    if (bchan) { try { bchan.postMessage(msg); } catch (e) { /* ignore */ } }
    if (L.key && relayOpen()) relaySend(msg, L.key, L.topic);
  }
  async function relaySend(msg, key, topic) {
    var js = JSON.stringify(msg), CH = 24000, packets = [msg];
    if (js.length > CH) {
      var pid = HS.newClientId(), n = Math.ceil(js.length / CH); packets = [];
      for (var i = 0; i < n; i++) packets.push({ v: 1, mid: HS.newClientId(), f: CLIENT, b: msg.b, t: 'part', pid: pid, i: i, n: n, s: js.slice(i * CH, (i + 1) * CH) });
    }
    for (var j = 0; j < packets.length; j++) {
      var bytes = await HS.seal(key, packets[j], topic);
      L.clients.forEach(function (c) { c.publish(topic, bytes); });
    }
  }
  function receive(msg) {
    if (!msg || typeof msg !== 'object' || msg.f === CLIENT || typeof msg.mid !== 'string' || L.seen.has(msg.mid)) return;
    remember(msg.mid);
    if (msg.t === 'part') {
      if (typeof msg.s !== 'string' || !(msg.n > 0 && msg.n < 400)) return;
      var e = L.parts.get(msg.pid) || { n: msg.n, got: 0, s: [], t: Date.now() };
      if (e.s[msg.i] === undefined) { e.s[msg.i] = msg.s; e.got++; }
      L.parts.set(msg.pid, e);
      if (e.got === e.n) { L.parts.delete(msg.pid); try { receive(JSON.parse(e.s.join(''))); } catch (err) { /* ignore */ } }
      return;
    }
    if (!board || msg.b !== boardKey()) return;
    touchPeer(msg);
    switch (msg.t) {
      case 'hello': scheduleState(msg.f); break;
      case 'state': if (msg.to === CLIENT) onState(msg); else cancelState(msg.to); break;
      case 'diff': if (msg.d && typeof msg.d === 'object') onDiff(msg.d); break;
      case 'cur': { var p = L.peers.get(msg.f); if (p && isFinite(msg.x) && isFinite(msg.y)) { p.cur = { x: +msg.x, y: +msg.y, t: Date.now() }; invalidate(); } break; }
      case 'bye': L.peers.delete(msg.f); updateBadge(); invalidate(); break;
    }
  }
  function touchPeer(msg) {
    var p = L.peers.get(msg.f) || {};
    p.name = (typeof msg.n === 'string' ? msg.n.slice(0, 24) : '') || p.name || 'Guest';
    p.color = /^#[0-9a-fA-F]{6}$/.test(msg.c) ? msg.c : (p.color || '#1c7ed6');
    p.last = Date.now();
    var isNew = !L.peers.has(msg.f);
    L.peers.set(msg.f, p);
    if (isNew) updateBadge();
  }
  function scheduleState(to) {
    if (L.pendingState.has(to)) return;
    L.pendingState.set(to, setTimeout(function () {
      L.pendingState.delete(to);
      flushLocal();
      send({ t: 'state', to: to, items: board.items, nm: board.name });
    }, 40 + Math.random() * 260));
  }
  function cancelState(to) { var tm = L.pendingState.get(to); if (tm) { clearTimeout(tm); L.pendingState.delete(to); } }
  function onState(msg) {
    if (L.synced || !Array.isArray(msg.items)) return;
    L.synced = true;
    var remote = msg.items.map(C.sanitizeItem).filter(Boolean), ids = new Set(remote.map(function (i) { return i.id; }));
    var localOnly = board.items.filter(function (i) { return !ids.has(i.id); });
    board.items = remote.concat(localOnly);
    if (board.items.length && !S.userMovedBeforeSync) fitContent(false); else S.followFit = false;
    if (board.joined && typeof msg.nm === 'string' && msg.nm) { board.name = msg.nm.slice(0, 80); board.joined = false; $('#board-name').value = board.name; document.title = board.name + ' · Halo Whiteboard'; }
    var all = new Set(board.items.map(function (i) { return i.id; }));
    store.patchRemote(all);
    L.prev = HS.snapshot(remote, board.name);
    L.dirty = true;
    afterRemote();
  }
  function onDiff(df) {
    flushLocal();
    var clean = { d: Array.isArray(df.d) ? df.d.filter(function (x) { return typeof x === 'string'; }) : [], u: Array.isArray(df.u) ? df.u.map(C.sanitizeItem).filter(Boolean) : [],
      a: Array.isArray(df.a) ? df.a.filter(function (x) { return Array.isArray(x) && typeof x[0] === 'string' && Array.isArray(x[1]) && x[1].length < 20000; }) : [],
      o: Array.isArray(df.o) ? df.o.filter(function (x) { return typeof x === 'string'; }) : null };
    var res = HS.apply(board.items, clean);
    board.items = res.items;
    if (typeof df.nm === 'string' && df.nm) { board.name = df.nm.slice(0, 80); if (document.activeElement !== $('#board-name')) $('#board-name').value = board.name; document.title = board.name + ' · Halo Whiteboard'; }
    store.patchRemote(res.touched);
    L.prev = HS.snapshot(board.items, board.name);
    afterRemote();
  }
  function afterRemote() {
    var ids = new Set(board.items.map(function (i) { return i.id; })), pruned = false;
    S.selection.forEach(function (id) { if (!ids.has(id)) { S.selection.delete(id); pruned = true; } });
    if (S.editing && !ids.has(S.editing.id)) commitEdit();
    if (pruned) refreshUI();
    invalidate();
    scheduleSave(false);
    refitIfFollowing(true);
  }
  function markDirty() { L.dirty = true; }
  function flushLocal() {
    if (!board || !L.prev) return;
    L.dirty = false;
    var r = HS.diff(L.prev, board.items, board.name);
    L.prev = r.next;
    if (r.diff) send({ t: 'diff', d: r.diff });
  }
  setInterval(function () { if (L.dirty) flushLocal(); }, 50);
  setInterval(function () {
    if (!board) return;
    if (relayOpen() || bchan) send({ t: 'pres' });
  }, 5000);
  setInterval(function () {
    var cut = Date.now() - 14000, changed = false;
    L.peers.forEach(function (p, id) { if (p.last < cut) { L.peers.delete(id); changed = true; } });
    if (changed) { updateBadge(); invalidate(); }
  }, 2000);
  if (bchan) bchan.onmessage = function (ev) { receive(ev.data); };

  function sendCursor(e) {
    if (!board || !L.peers.size) return;
    var now = performance.now(); if (now - L.lastCur < 50) return;
    L.lastCur = now;
    var p = evWorld(e);
    send({ t: 'cur', x: C.round1(p.x), y: C.round1(p.y) });
  }
  function drawCursors() {
    if (!L.peers.size) return;
    var now = Date.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    L.peers.forEach(function (p) {
      if (!p.cur || now - p.cur.t > 15000) return;
      var x = p.cur.x * S.view.z + S.view.x, y = p.cur.y * S.view.z + S.view.y;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
      ctx.fillStyle = p.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3, y + 16); ctx.lineTo(x + 7.5, y + 11); ctx.lineTo(x + 14, y + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.font = '600 12px ' + C.FONT; var tw = ctx.measureText(p.name).width + 12;
      ctx.beginPath(); ctx.moveTo(x + 14, y + 16); ctx.arcTo(x + 14 + tw, y + 16, x + 14 + tw, y + 36, 6); ctx.arcTo(x + 14 + tw, y + 36, x + 14, y + 36, 6); ctx.arcTo(x + 14, y + 36, x + 14, y + 16, 6); ctx.arcTo(x + 14, y + 16, x + 14 + tw, y + 16, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(p.name, x + 20, y + 26.5);
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function disconnectRelays() {
    if (L.clients.length && relayOpen() && L.key) relaySend({ v: 1, mid: HS.newClientId(), f: CLIENT, b: 'r:' + (L.room && L.room.id), t: 'bye' }, L.key, L.topic).catch(function () {});
    var old = L.clients; L.clients = [];
    setTimeout(function () { old.forEach(function (c) { c.close(); }); }, 150);
    L.room = null; L.key = null; L.topic = '';
  }
  function relaysAllowed() {
    try { return localStorage.getItem('halo.norelay') !== '1'; } catch (e) { return true; }
  }
  async function connectRoom(room) {
    if (L.room && room && L.room.id === room.id) return;
    disconnectRelays();
    if (!room) { updateBadge(); return; }
    if (!relaysAllowed()) {
      L.room = room; L.topic = 'halo-wb/v1/' + room.id; L.key = null;
      updateBadge();
      return;
    }
    var gen = ++L.gen;
    L.room = room; L.topic = 'halo-wb/v1/' + room.id;
    updateBadge();
    var key;
    try { key = await HS.importKey(room.k); } catch (e) { toast('This live link is not valid', 'err'); return; }
    if (gen !== L.gen) return;
    L.key = key;
    // Primary relay (port 443, works on most networks). Fallback relays are only tried if it cannot connect.
    function makeClient(r, i) {
      var c = new HS.MqttClient(r.url, { clientId: (CLIENT + i).slice(0, 22), user: r.user, pass: r.pass, timeout: 9000, maxRetry: i ? 4 : undefined,
        onState: function (s) {
          if (gen !== L.gen) return;
          updateBadge();
          if (s === 'open') { L.synced = L.synced && L.peers.size > 0; send({ t: 'hello' }); }
        },
        onMessage: function (topic, payload) {
          if (gen !== L.gen || topic !== L.topic) return;
          HS.open(L.key, payload, L.topic).then(receive, function () { /* not for us or tampered */ });
        } });
      c.subscribe(L.topic); c.connect();
      L.clients.push(c);
      return c;
    }
    L.clients = [];
    makeClient(RELAYS[0], 0);
    setTimeout(function () {
      if (gen !== L.gen || relayOpen()) return;
      for (var i = 1; i < RELAYS.length; i++) makeClient(RELAYS[i], i);
    }, 4500);
  }
  function liveBoardOpened() {
    L.prev = HS.snapshot(board.items, board.name);
    L.synced = false; S.userMovedBeforeSync = false; L.peers.clear(); L.dirty = false;
    L.pendingState.forEach(function (t) { clearTimeout(t); }); L.pendingState.clear();
    var want = board.room ? HS.roomHash(board.room.id, board.room.k) : '';
    if (location.hash !== want && (want || HS.parseRoomHash(location.hash))) history.replaceState(null, '', location.pathname + location.search + want);
    connectRoom(board.room || null);
    send({ t: 'hello' });
    updateBadge();
  }
  function joinRoomFromHash() {
    var rh = HS.parseRoomHash(location.hash); if (!rh) return;
    var ix = loadIndex(), found = null;
    for (var i = 0; i < ix.length && !found; i++) { var b = readBoard(ix[i].id); if (b && b.room && b.room.id === rh.room) found = b; }
    if (board) saveNow();
    if (found) { openBoard(found, { keepView: true }); S.view = { x: found.view.x, y: found.view.y, z: found.view.z }; if (!found.items.length) S.view = { x: W / 2, y: H / 2, z: 1 }; invalidate(); }
    else {
      var nb = C.createBoard('Shared whiteboard', []); nb.room = { id: rh.room, k: rh.k }; nb.joined = true;
      openBoard(nb, { fit: false });
      toast('Joining the live board…');
    }
  }
  async function inviteLive() {
    commitEdit();
    if (!board.room) {
      board.room = { id: HS.newRoomId(), k: HS.newRoomKey() };
      board.updated = Date.now(); saveNow();
      history.replaceState(null, '', location.pathname + location.search + HS.roomHash(board.room.id, board.room.k));
      connectRoom(board.room);
      renderBoardList();
    }
    var url = location.origin + location.pathname + location.search + HS.roomHash(board.room.id, board.room.k);
    L.lastInvite = url;
    if (await copyText(url)) toast('Live invite link copied. Anyone with it sees your drawing in real time.');
    else {
      var inp = h('input', { type: 'text', readonly: 'readonly', value: url, 'aria-label': 'Invite link' });
      openModal({ title: 'Copy your live invite link', sub: 'Your browser blocked automatic copying. Copy the link below.', body: h('div', { class: 'linkbox' }, inp), small: true });
    }
  }
  function liveCount() { var n = 0, k = boardKey(); L.peers.forEach(function () { n++; }); return n; }
  function updateBadge() {
    var el = $('#live-badge'); if (!el || !board) return;
    var txt, cls;
    if (!board.room) { txt = 'Local'; cls = 'local'; }
    else if (!relayOpen()) { var down = L.clients.length && L.clients.every(function (c) { return c.state === 'down' || c.state === 'gave-up'; }); txt = down ? 'Offline · retrying' : 'Connecting…'; cls = 'wait'; }
    else { var n = liveCount(); txt = n ? 'Live · ' + (n + 1) + ' here' : 'Live · waiting for others'; cls = n ? 'live' : 'live solo'; }
    el.className = 'badge ' + cls; el.querySelector('.bt').textContent = txt;
    el.title = board.room ? 'Live board: changes sync in real time, end-to-end encrypted' : 'This board is saved on this device. Use Invite live to draw together.';
  }
  function showLivePanel() {
    var body = h('div', { class: 'live-panel' });
    if (board.room) {
      var list = h('div', { class: 'who' });
      list.appendChild(h('div', { class: 'who-row' }, h('span', { class: 'dot', style: 'background:' + L.color }), myName() + ' (you)'));
      L.peers.forEach(function (p) { list.appendChild(h('div', { class: 'who-row' }, h('span', { class: 'dot', style: 'background:' + p.color }), p.name)); });
      body.appendChild(list);
      body.appendChild(h('p', { class: 'sub' }, 'Drawings are end-to-end encrypted with the key in your invite link. The relay never sees them.'));
    } else body.appendChild(h('p', { class: 'sub' }, 'This board is saved on this device. Invite others to draw together in real time.'));
    openModal({ title: board.room ? 'Live board' : 'Local board', body: body, small: true,
      actions: [{ label: 'Your name…', onClick: function () { setTimeout(askName, 30); } }, { label: board.room ? 'Copy invite link' : 'Invite live', primary: true, onClick: function () { inviteLive(); } }] });
  }
  window.addEventListener('pagehide', function () { if (board) send({ t: 'bye' }); });

  // test / debugging hook (read-only helpers)
  self.halo = {
    get board() { return board; }, get store() { return store; }, state: S, core: C,
    get lastShareUrl() { return lastShareUrl; }, live: L, get lastInvite() { return L.lastInvite; },
    safeRect: function () { return safeRect(); }, fitTarget: function () { return fitTarget(); },
    toScreen: function (x, y) { var r = cv.getBoundingClientRect(); return { x: r.left + x * S.view.z + S.view.x, y: r.top + y * S.view.z + S.view.y }; },
    render: render, saveNow: saveNow
  };

  boot();
})();
