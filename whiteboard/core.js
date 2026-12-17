/* Halo Whiteboard - core logic (no DOM). Works in browsers and Node. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HaloCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  var STICKY_COLORS = ['#fff3a3', '#ffc9de', '#c9f2c7', '#bfe3ff', '#dccbff', '#ffd8aa'];
  var SHAPE_FILLS = ['none', 'surface', '#fff3a3', '#ffc9de', '#c9f2c7', '#bfe3ff', '#dccbff'];
  var INK_COLORS = ['ink', '#e03131', '#f08c00', '#2f9e44', '#1971c2', '#7048e8'];
  var HL_COLORS = ['#ffe066', '#ff8787', '#69db7c', '#74c0fc', '#da77f2'];
  var SHAPE_KINDS = ['rect', 'round', 'ellipse', 'diamond'];
  var LIMITS = { items: 5000, points: 20000, text: 5000, coord: 1e7 };

  // ---------- helpers ----------
  function uid() {
    var s = '';
    var c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
    if (c && c.getRandomValues) {
      var a = new Uint8Array(8); c.getRandomValues(a);
      for (var i = 0; i < a.length; i++) s += (a[i] % 36).toString(36);
    } else {
      for (var j = 0; j < 8; j++) s += Math.floor(Math.random() * 36).toString(36);
    }
    return s;
  }
  function round1(n) { return Math.round(n * 10) / 10; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, d, lo, hi) {
    v = typeof v === 'string' ? parseFloat(v) : v;
    if (typeof v !== 'number' || !isFinite(v)) return d;
    return round1(clamp(v, lo === undefined ? -LIMITS.coord : lo, hi === undefined ? LIMITS.coord : hi));
  }
  function str(v, max) { return typeof v === 'string' ? v.slice(0, max || 200) : ''; }
  var COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
  function color(v, d) {
    if (v === 'ink' || v === 'surface' || v === 'none') return v;
    return typeof v === 'string' && COLOR_RE.test(v) ? v : d;
  }
  function deepClone(o) { return JSON.parse(JSON.stringify(o)); }

  // ---------- item factories ----------
  function sticky(o) { return Object.assign({ id: uid(), type: 'sticky', x: 0, y: 0, w: 180, h: 180, color: STICKY_COLORS[0], text: '', author: '' }, o); }
  function shape(o) { return Object.assign({ id: uid(), type: 'shape', kind: 'rect', x: 0, y: 0, w: 160, h: 100, fill: 'none', stroke: 'ink', sw: 2.5, text: '' }, o); }
  function textItem(o) { return Object.assign({ id: uid(), type: 'text', x: 0, y: 0, w: 240, h: 40, text: '', size: 24, color: 'ink' }, o); }
  function frame(o) { return Object.assign({ id: uid(), type: 'frame', x: 0, y: 0, w: 400, h: 300, title: 'Frame' }, o); }
  function arrow(o) { return Object.assign({ id: uid(), type: 'arrow', x1: 0, y1: 0, x2: 100, y2: 0, from: null, to: null, color: 'ink', width: 2.5, head: 'end', label: '' }, o); }
  function stroke(o) { return Object.assign({ id: uid(), type: 'stroke', pts: [], color: 'ink', width: 4, hl: false }, o); }

  // ---------- sanitising (used for imports and share links: input is untrusted) ----------
  function sanitizeItem(r) {
    if (!r || typeof r !== 'object') return null;
    var id = str(r.id, 40).replace(/[^\w-]/g, '') || uid();
    var t = r.type;
    if (t === 'sticky') {
      return { id: id, type: t, x: num(r.x, 0), y: num(r.y, 0), w: num(r.w, 180, 20, 5000), h: num(r.h, 180, 20, 5000),
        color: color(r.color, STICKY_COLORS[0]), text: str(r.text, LIMITS.text), author: str(r.author, 40) };
    }
    if (t === 'shape') {
      return { id: id, type: t, kind: SHAPE_KINDS.indexOf(r.kind) >= 0 ? r.kind : 'rect', x: num(r.x, 0), y: num(r.y, 0),
        w: num(r.w, 160, 10, 5000), h: num(r.h, 100, 10, 5000), fill: color(r.fill, 'surface'), stroke: color(r.stroke, 'ink'),
        sw: num(r.sw, 2, 0, 12), text: str(r.text, LIMITS.text) };
    }
    if (t === 'text') {
      return { id: id, type: t, x: num(r.x, 0), y: num(r.y, 0), w: num(r.w, 240, 20, 5000), h: num(r.h, 40, 10, 5000),
        text: str(r.text, LIMITS.text), size: num(r.size, 24, 8, 200), color: color(r.color, 'ink') };
    }
    if (t === 'frame') {
      return { id: id, type: t, x: num(r.x, 0), y: num(r.y, 0), w: num(r.w, 400, 40, 20000), h: num(r.h, 300, 40, 20000), title: str(r.title, 120) };
    }
    if (t === 'arrow') {
      return { id: id, type: t, x1: num(r.x1, 0), y1: num(r.y1, 0), x2: num(r.x2, 0), y2: num(r.y2, 0),
        from: typeof r.from === 'string' ? r.from : null, to: typeof r.to === 'string' ? r.to : null,
        color: color(r.color, 'ink'), width: num(r.width, 2.5, 0.5, 20), head: ['end', 'both', 'none'].indexOf(r.head) >= 0 ? r.head : 'end',
        label: str(r.label, 200) };
    }
    if (t === 'stroke') {
      var pts = [];
      if (Array.isArray(r.pts)) {
        for (var i = 0; i < r.pts.length && pts.length < LIMITS.points; i++) {
          var p = r.pts[i];
          if (Array.isArray(p) && isFinite(p[0]) && isFinite(p[1])) pts.push([num(p[0], 0), num(p[1], 0)]);
        }
      }
      if (!pts.length) return null;
      return { id: id, type: t, pts: pts, color: color(r.color, 'ink'), width: num(r.width, 4, 0.5, 80), hl: !!r.hl };
    }
    return null;
  }

  function sanitizeBoard(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('Not a board');
    var items = [], seen = {};
    var list = Array.isArray(raw.items) ? raw.items : [];
    for (var i = 0; i < list.length && items.length < LIMITS.items; i++) {
      var it = sanitizeItem(list[i]);
      if (!it) continue;
      if (seen[it.id]) it.id = uid();
      seen[it.id] = true;
      items.push(it);
    }
    items.forEach(function (it) {
      if (it.type === 'arrow') {
        var f = it.from && items.find(function (o) { return o.id === it.from && o.type !== 'arrow' && o.type !== 'stroke'; });
        var t = it.to && items.find(function (o) { return o.id === it.to && o.type !== 'arrow' && o.type !== 'stroke'; });
        if (!f) it.from = null;
        if (!t) it.to = null;
      }
    });
    var v = raw.view && typeof raw.view === 'object' ? raw.view : {};
    var now = Date.now();
    return {
      v: 1,
      id: str(raw.id, 40).replace(/[^\w-]/g, '') || uid(),
      name: str(raw.name, 80) || 'Untitled board',
      created: num(raw.created, now, 0, 1e15),
      updated: num(raw.updated, now, 0, 1e15),
      items: items,
      view: { x: num(v.x, 0), y: num(v.y, 0), z: num(v.z, 1, 0.05, 8) },
      room: raw.room && typeof raw.room === 'object' && /^[A-Za-z0-9_-]{6,64}$/.test(raw.room.id) && /^[A-Za-z0-9_-]{43}$/.test(raw.room.k) ? { id: raw.room.id, k: raw.room.k } : null
    };
  }

  // ---------- geometry ----------
  function center(it) { return { x: it.x + it.w / 2, y: it.y + it.h / 2 }; }
  function isNode(it) { return it && (it.type === 'sticky' || it.type === 'shape' || it.type === 'text'); }

  function boundaryPoint(it, target) {
    var c = center(it), dx = target.x - c.x, dy = target.y - c.y;
    if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return { x: c.x, y: c.y };
    var hw = it.w / 2, hh = it.h / 2, t;
    if (it.type === 'shape' && it.kind === 'ellipse') {
      t = 1 / Math.sqrt((dx / hw) * (dx / hw) + (dy / hh) * (dy / hh));
    } else if (it.type === 'shape' && it.kind === 'diamond') {
      t = 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh);
    } else {
      t = Math.min(Math.abs(dx) < 1e-9 ? Infinity : hw / Math.abs(dx), Math.abs(dy) < 1e-9 ? Infinity : hh / Math.abs(dy));
    }
    return { x: c.x + dx * t, y: c.y + dy * t };
  }

  function mapById(items) { var m = new Map(); items.forEach(function (i) { m.set(i.id, i); }); return m; }

  function arrowEnds(a, byId) {
    var f = a.from ? byId.get(a.from) : null, t = a.to ? byId.get(a.to) : null;
    var p1 = { x: a.x1, y: a.y1 }, p2 = { x: a.x2, y: a.y2 };
    var ref1 = t ? center(t) : p2, ref2 = f ? center(f) : p1;
    if (f) p1 = boundaryPoint(f, ref1);
    if (t) p2 = boundaryPoint(t, ref2);
    return { p1: p1, p2: p2, from: !!f, to: !!t };
  }

  function rectOf(it) { return { x: it.x, y: it.y, w: it.w, h: it.h }; }

  function boundsOf(it, byId) {
    if (it.type === 'stroke') {
      var minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
      for (var i = 0; i < it.pts.length; i++) {
        var p = it.pts[i];
        if (p[0] < minx) minx = p[0]; if (p[0] > maxx) maxx = p[0];
        if (p[1] < miny) miny = p[1]; if (p[1] > maxy) maxy = p[1];
      }
      var pad = it.width / 2;
      return { x: minx - pad, y: miny - pad, w: maxx - minx + it.width, h: maxy - miny + it.width };
    }
    if (it.type === 'arrow') {
      var e = arrowEnds(it, byId), pd = 8 + it.width * 2;
      var x = Math.min(e.p1.x, e.p2.x) - pd, y = Math.min(e.p1.y, e.p2.y) - pd;
      return { x: x, y: y, w: Math.abs(e.p1.x - e.p2.x) + pd * 2, h: Math.abs(e.p1.y - e.p2.y) + pd * 2 };
    }
    if (it.type === 'frame') return { x: it.x, y: it.y - 30, w: it.w, h: it.h + 30 };
    return rectOf(it);
  }

  function unionRects(rs) {
    if (!rs.length) return null;
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    rs.forEach(function (r) { x1 = Math.min(x1, r.x); y1 = Math.min(y1, r.y); x2 = Math.max(x2, r.x + r.w); y2 = Math.max(y2, r.y + r.h); });
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }
  function contentBounds(items) {
    var byId = mapById(items);
    return unionRects(items.map(function (i) { return boundsOf(i, byId); }));
  }
  function rectsIntersect(a, b) { return a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y; }
  function rectContains(outer, inner) { return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h; }

  function distToSegment(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    var t = l2 === 0 ? 0 : clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
    var cx = ax + t * dx, cy = ay + t * dy;
    return Math.hypot(px - cx, py - cy);
  }

  function hitItem(it, x, y, tol, byId) {
    switch (it.type) {
      case 'sticky': case 'text':
        return x >= it.x - tol && x <= it.x + it.w + tol && y >= it.y - tol && y <= it.y + it.h + tol;
      case 'shape': {
        var c = center(it), dx = x - c.x, dy = y - c.y, hw = it.w / 2 + tol, hh = it.h / 2 + tol;
        if (it.kind === 'ellipse') return (dx / hw) * (dx / hw) + (dy / hh) * (dy / hh) <= 1;
        if (it.kind === 'diamond') return Math.abs(dx) / hw + Math.abs(dy) / hh <= 1;
        return Math.abs(dx) <= hw && Math.abs(dy) <= hh;
      }
      case 'frame': {
        var chipW = Math.min(it.w, 40 + (it.title || '').length * 8);
        if (x >= it.x - tol && x <= it.x + chipW + tol && y >= it.y - 30 - tol && y <= it.y + tol) return true;
        var inOuter = x >= it.x - tol && x <= it.x + it.w + tol && y >= it.y - tol && y <= it.y + it.h + tol;
        var inInner = x >= it.x + tol && x <= it.x + it.w - tol && y >= it.y + tol && y <= it.y + it.h - tol;
        return inOuter && !inInner;
      }
      case 'arrow': {
        var e = arrowEnds(it, byId);
        return distToSegment(x, y, e.p1.x, e.p1.y, e.p2.x, e.p2.y) <= tol + it.width / 2 + 2;
      }
      case 'stroke': {
        var b = boundsOf(it);
        var r = tol + it.width / 2;
        if (x < b.x - r || x > b.x + b.w + r || y < b.y - r || y > b.y + b.h + r) return false;
        if (it.pts.length === 1) return Math.hypot(x - it.pts[0][0], y - it.pts[0][1]) <= r;
        for (var i = 1; i < it.pts.length; i++) {
          if (distToSegment(x, y, it.pts[i - 1][0], it.pts[i - 1][1], it.pts[i][0], it.pts[i][1]) <= r) return true;
        }
        return false;
      }
    }
    return false;
  }

  // Generous grab radius for thin marks. opt: { minRadius, maxBox } in world units.
  // Strokes and arrows use at least minRadius along their path. Small ones are also
  // grabbable anywhere inside their box, so a doodle can be pulled without pixel-aiming.
  function hitOne(it, x, y, tol, byId, opt) {
    var t = tol;
    if (opt && opt.minRadius && (it.type === 'stroke' || it.type === 'arrow')) t = Math.max(tol, opt.minRadius);
    if (hitItem(it, x, y, t, byId)) return true;
    if (!opt || !opt.minRadius || (it.type !== 'stroke' && it.type !== 'arrow')) return false;
    var b = boundsOf(it, byId);
    var limit = opt.maxBox == null ? opt.minRadius * 8 : opt.maxBox;
    if (b.w > limit || b.h > limit) return false;
    var m = opt.minRadius;
    return x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m;
  }
  // Top-most first, then the items underneath (for cycling overlapping objects). Frames last.
  function hitStack(items, x, y, tol, opt) {
    var byId = mapById(items), out = [], i;
    for (i = items.length - 1; i >= 0; i--) if (items[i].type !== 'frame' && hitOne(items[i], x, y, tol, byId, opt)) out.push(items[i]);
    for (i = items.length - 1; i >= 0; i--) if (items[i].type === 'frame' && hitOne(items[i], x, y, tol, byId, opt)) out.push(items[i]);
    return out;
  }
  function hitTop(items, x, y, tol, opt) {
    var stack = hitStack(items, x, y, tol, opt);
    return stack.length ? stack[0] : null;
  }
  // first node an arrow can attach to (stickies, shapes, text; never frames/strokes/arrows)
  function snapTarget(items, x, y, tol, excludeId) {
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      if (it.id !== excludeId && isNode(it) && hitItem(it, x, y, tol, null)) return it;
    }
    return null;
  }

  // ---------- selection handles / resizing ----------
  function selectionInfo(items, ids) {
    var sel = items.filter(function (i) { return ids.has(i.id); });
    if (!sel.length) return null;
    var byId = mapById(items);
    if (sel.length === 1) {
      var it = sel[0];
      if (it.type === 'arrow') {
        var e = arrowEnds(it, byId);
        return { kind: 'arrow', item: it, rect: boundsOf(it, byId), handles: [{ name: 'p1', x: e.p1.x, y: e.p1.y }, { name: 'p2', x: e.p2.x, y: e.p2.y }] };
      }
      if (it.type === 'stroke') {
        var sr = boundsOf(it, byId);
        return { kind: 'stroke', item: it, rect: sr, handles: [{ name: 'move', x: sr.x + sr.w / 2, y: sr.y + sr.h / 2 }] };
      }
      var r = rectOf(it), names;
      if (it.type === 'text') names = ['w', 'e'];
      else names = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
      var pos = { nw: [0, 0], n: [0.5, 0], ne: [1, 0], e: [1, 0.5], se: [1, 1], s: [0.5, 1], sw: [0, 1], w: [0, 0.5] };
      return { kind: 'rect', item: it, rect: r, handles: names.map(function (n) { return { name: n, x: r.x + r.w * pos[n][0], y: r.y + r.h * pos[n][1] }; }) };
    }
    var mr = unionRects(sel.map(function (i) { return boundsOf(i, byId); }));
    return { kind: 'multi', rect: mr, handles: mr ? [{ name: 'move', x: mr.x + mr.w / 2, y: mr.y + mr.h / 2 }] : [] };
  }

  function resizeRect(r, handle, dx, dy, min) {
    min = min || 30;
    var x1 = r.x, y1 = r.y, x2 = r.x + r.w, y2 = r.y + r.h;
    if (handle.indexOf('w') >= 0) x1 = Math.min(x1 + dx, x2 - min);
    if (handle.indexOf('e') >= 0) x2 = Math.max(x2 + dx, x1 + min);
    if (handle.indexOf('n') >= 0) y1 = Math.min(y1 + dy, y2 - min);
    if (handle.indexOf('s') >= 0) y2 = Math.max(y2 + dy, y1 + min);
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }

  // ---------- moving ----------
  // Collect what moves with the selection (frames carry what they contain) and free arrow
  // ends that are attached to things that are NOT moving. Returns {ids:Set, startMap:Map}.
  function prepareMove(items, selIds) {
    var byId = mapById(items), ids = new Set(selIds);
    selIds.forEach(function (id) {
      var f = byId.get(id);
      if (f && f.type === 'frame') {
        var fr = rectOf(f);
        items.forEach(function (o) {
          if (o !== f && !ids.has(o.id) && rectContains(fr, boundsOf(o, byId)) && (o.type !== 'frame' || (o.w * o.h < f.w * f.h))) ids.add(o.id);
        });
      }
    });
    // detach arrow ends that point at non-moving items
    items.forEach(function (a) {
      if (a.type !== 'arrow' || !ids.has(a.id)) return;
      var e = arrowEnds(a, byId);
      if (a.from && !ids.has(a.from)) { a.x1 = e.p1.x; a.y1 = e.p1.y; a.from = null; }
      if (a.to && !ids.has(a.to)) { a.x2 = e.p2.x; a.y2 = e.p2.y; a.to = null; }
    });
    var startMap = new Map();
    items.forEach(function (o) { if (ids.has(o.id)) startMap.set(o.id, deepClone(o)); });
    return { ids: ids, startMap: startMap };
  }

  function applyMove(items, startMap, dx, dy) {
    items.forEach(function (o) {
      var s = startMap.get(o.id);
      if (!s) return;
      if (o.type === 'stroke') o.pts = s.pts.map(function (p) { return [round1(p[0] + dx), round1(p[1] + dy)]; });
      else if (o.type === 'arrow') {
        o.x1 = round1(s.x1 + dx); o.y1 = round1(s.y1 + dy); o.x2 = round1(s.x2 + dx); o.y2 = round1(s.y2 + dy);
      } else { o.x = round1(s.x + dx); o.y = round1(s.y + dy); }
    });
  }

  // ---------- clone / clipboard ----------
  function cloneItems(items, ids, dx, dy) {
    var byId = mapById(items), map = new Map(), out = [];
    items.forEach(function (o) { if (ids.has(o.id)) map.set(o.id, uid()); });
    items.forEach(function (o) {
      if (!ids.has(o.id)) return;
      var c = deepClone(o);
      c.id = map.get(o.id);
      if (c.type === 'stroke') c.pts = c.pts.map(function (p) { return [round1(p[0] + dx), round1(p[1] + dy)]; });
      else if (c.type === 'arrow') {
        var e = arrowEnds(o, byId);
        c.x1 = round1(e.p1.x + dx); c.y1 = round1(e.p1.y + dy); c.x2 = round1(e.p2.x + dx); c.y2 = round1(e.p2.y + dy);
        c.from = o.from && map.has(o.from) ? map.get(o.from) : null;
        c.to = o.to && map.has(o.to) ? map.get(o.to) : null;
      } else { c.x = round1(c.x + dx); c.y = round1(c.y + dy); }
      out.push(c);
    });
    return out;
  }

  // ---------- store with item-level undo / redo ----------
  // History entries record only the items a local change touched, so undo never reverts what a collaborator drew.
  function reorderBy(items, order) {
    var pos = new Map(); order.forEach(function (id, i) { pos.set(id, i); });
    var slots = [], picked = [];
    items.forEach(function (it, i) { if (pos.has(it.id)) { slots.push(i); picked.push(it); } });
    picked.sort(function (x, y) { return pos.get(x.id) - pos.get(y.id); });
    var out = items.slice(); slots.forEach(function (s, i) { out[s] = picked[i]; });
    return out;
  }
  function entryBetween(a, b) {
    var bf = {}, af = {}, any = false;
    a.m.forEach(function (js, id) { var n = b.m.get(id); if (n !== js) { bf[id] = js; af[id] = n === undefined ? null : n; any = true; } });
    b.m.forEach(function (js, id) { if (!a.m.has(id)) { bf[id] = null; af[id] = js; any = true; } });
    var ca = a.o.filter(function (id) { return b.m.has(id); }), cb = b.o.filter(function (id) { return a.m.has(id); });
    if (!any && ca.join('\n') === cb.join('\n')) return null;
    return { b: bf, a: af, ob: a.o, oa: b.o };
  }
  function Store(board) {
    this.board = board; this.undoStack = []; this.redoStack = []; this.depth = 0; this.txn = null; this.listeners = [];
  }
  Store.prototype.on = function (fn) { this.listeners.push(fn); };
  Store.prototype.emit = function (kind) { for (var i = 0; i < this.listeners.length; i++) this.listeners[i](kind); };
  Store.prototype._snap = function () {
    var m = new Map(); this.board.items.forEach(function (i) { m.set(i.id, JSON.stringify(i)); });
    return { m: m, o: this.board.items.map(function (i) { return i.id; }) };
  };
  Store.prototype.begin = function () { if (this.depth++ === 0) this.txn = this._snap(); };
  Store.prototype.end = function () {
    if (this.depth === 0) return false;
    if (--this.depth > 0) return false;
    var e = entryBetween(this.txn, this._snap());
    this.txn = null;
    if (e) {
      this.undoStack.push(e);
      if (this.undoStack.length > 200) this.undoStack.shift();
      this.redoStack = [];
      this.board.updated = Date.now();
      this.emit('change');
    }
    return !!e;
  };
  Store.prototype.change = function (fn) { this.begin(); try { return fn(this.board.items); } finally { this.end(); } };
  Store.prototype.canUndo = function () { return this.undoStack.length > 0 && this.depth === 0; };
  Store.prototype.canRedo = function () { return this.redoStack.length > 0 && this.depth === 0; };
  Store.prototype._applySide = function (map, order) {
    var items = this.board.items.slice(), idx = new Map(), del = new Set();
    items.forEach(function (it, i) { idx.set(it.id, i); });
    Object.keys(map).forEach(function (id) {
      var js = map[id];
      if (js === null) del.add(id);
      else { var it = JSON.parse(js); if (idx.has(id)) items[idx.get(id)] = it; else { idx.set(id, items.length); items.push(it); } }
    });
    items = items.filter(function (i) { return !del.has(i.id); });
    this.board.items = reorderBy(items, order);
    this.board.updated = Date.now();
    this.emit('change'); this.emit('restore');
  };
  Store.prototype.undo = function () {
    if (!this.canUndo()) return false;
    var e = this.undoStack.pop(); this.redoStack.push(e); this._applySide(e.b, e.ob); return true;
  };
  Store.prototype.redo = function () {
    if (!this.canRedo()) return false;
    var e = this.redoStack.pop(); this.undoStack.push(e); this._applySide(e.a, e.oa); return true;
  };
  // a collaborator changed these items while a local gesture is open: do not record them as local changes
  Store.prototype.patchRemote = function (ids) {
    if (!this.txn) return;
    var self = this;
    ids.forEach(function (id) { var it = self.get(id); if (it) self.txn.m.set(id, JSON.stringify(it)); else self.txn.m.delete(id); });
  };
  Store.prototype.get = function (id) { return this.board.items.find(function (i) { return i.id === id; }) || null; };
  Store.prototype.add = function (it) { this.board.items.push(it); return it; };
  Store.prototype.remove = function (ids) {
    ids = ids instanceof Set ? ids : new Set(ids);
    var items = this.board.items, byId = mapById(items);
    items.forEach(function (a) {
      if (a.type !== 'arrow' || ids.has(a.id)) return;
      var e = arrowEnds(a, byId);
      if (a.from && ids.has(a.from)) { a.x1 = e.p1.x; a.y1 = e.p1.y; a.from = null; }
      if (a.to && ids.has(a.to)) { a.x2 = e.p2.x; a.y2 = e.p2.y; a.to = null; }
    });
    this.board.items = items.filter(function (i) { return !ids.has(i.id); });
  };
  Store.prototype.toFront = function (ids) {
    var rest = this.board.items.filter(function (i) { return !ids.has(i.id); });
    var moved = this.board.items.filter(function (i) { return ids.has(i.id); });
    this.board.items = rest.concat(moved);
  };
  Store.prototype.toBack = function (ids) {
    var rest = this.board.items.filter(function (i) { return !ids.has(i.id); });
    var moved = this.board.items.filter(function (i) { return ids.has(i.id); });
    this.board.items = moved.concat(rest);
  };
  // Move the selection one step in paint order. +1 draws later (in front). Keeps relative order.
  function shiftOrder(items, ids, dir) {
    var arr = items.slice();
    if (dir > 0) {
      for (var i = arr.length - 2; i >= 0; i--) {
        if (ids.has(arr[i].id) && !ids.has(arr[i + 1].id)) { var t = arr[i]; arr[i] = arr[i + 1]; arr[i + 1] = t; }
      }
    } else {
      for (var j = 1; j < arr.length; j++) {
        if (ids.has(arr[j].id) && !ids.has(arr[j - 1].id)) { var u = arr[j]; arr[j] = arr[j - 1]; arr[j - 1] = u; }
      }
    }
    return arr;
  }
  Store.prototype.bringForward = function (ids) { this.board.items = shiftOrder(this.board.items, ids, 1); };
  Store.prototype.sendBackward = function (ids) { this.board.items = shiftOrder(this.board.items, ids, -1); };
  Store.prototype.replaceItems = function (items) {
    this.board.items = items; this.undoStack = []; this.redoStack = []; this.depth = 0; this.txn = null;
  };

  // ---------- text layout (pure; measureAt(fontSize, string) -> width) ----------
  function wrapLines(text, maxW, measure) {
    var out = [], paras = String(text).split('\n');
    for (var p = 0; p < paras.length; p++) {
      var words = paras[p].split(' '), line = '';
      for (var wi = 0; wi < words.length; wi++) {
        var w = words[wi], cand = line === '' ? w : line + ' ' + w;
        if (measure(cand) <= maxW) { line = cand; continue; }
        if (line !== '') { out.push(line); line = ''; }
        while (measure(w) > maxW && w.length > 1) {
          var k = 1;
          while (k < w.length && measure(w.slice(0, k + 1)) <= maxW) k++;
          out.push(w.slice(0, k)); w = w.slice(k);
        }
        line = w;
      }
      out.push(line);
    }
    return out;
  }

  function fitText(text, bw, bh, measureAt, maxFs, minFs, lhk) {
    lhk = lhk || 1.25;
    var fs = maxFs, lines;
    for (; fs >= minFs; fs--) {
      lines = wrapLines(text, bw, function (s) { return measureAt(fs, s); });
      if (lines.length * fs * lhk <= bh) break;
    }
    if (fs < minFs) { fs = minFs; lines = wrapLines(text, bw, function (s) { return measureAt(fs, s); }); }
    return { fs: fs, lh: fs * lhk, lines: lines };
  }

  // Returns {fs, lh, lines, box:{x,y,w,h}, align, ty} for text living inside an item
  function layoutText(it, measureAt) {
    var text = it.text || '', box, r, res;
    if (it.type === 'sticky') {
      var pad = 14, tag = it.author ? 20 : 0;
      box = { x: it.x + pad, y: it.y + pad, w: it.w - pad * 2, h: it.h - pad * 2 - tag };
      res = fitText(text, box.w, box.h, measureAt, 22, 11);
      res.align = 'center';
    } else if (it.type === 'shape') {
      var fx = 0.88, fy = 0.8;
      if (it.kind === 'ellipse') { fx = 0.72; fy = 0.62; } else if (it.kind === 'diamond') { fx = 0.56; fy = 0.5; }
      box = { x: it.x + it.w * (1 - fx) / 2, y: it.y + it.h * (1 - fy) / 2, w: it.w * fx, h: it.h * fy };
      res = fitText(text, box.w, box.h, measureAt, 18, 10);
      res.align = 'center';
    } else if (it.type === 'text') {
      var fs = it.size || 24;
      box = { x: it.x + 4, y: it.y + 4, w: Math.max(10, it.w - 8), h: it.h - 8 };
      var lines = wrapLines(text, box.w, function (s) { return measureAt(fs, s); });
      res = { fs: fs, lh: fs * 1.25, lines: lines, align: 'left' };
      box.h = lines.length * res.lh;
    } else {
      return null;
    }
    res.box = box;
    res.ty = box.y + (box.h - res.lines.length * res.lh) / 2;
    if (it.type === 'text') res.ty = box.y;
    return res;
  }

  // ---------- share links ----------
  function toB64Url(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromB64Url(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function pipeBytes(bytes, stream) {
    var res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
    return new Uint8Array(await res.arrayBuffer());
  }
  async function encodeShare(board) {
    var clean = sanitizeBoard(board);
    var json = JSON.stringify({ v: 1, id: clean.id, name: clean.name, items: clean.items, view: clean.view });
    var bytes = new TextEncoder().encode(json);
    if (typeof CompressionStream !== 'undefined' && typeof Response !== 'undefined') {
      try { return 'z' + toB64Url(await pipeBytes(bytes, new CompressionStream('deflate-raw'))); } catch (e) { /* fall through */ }
    }
    return 'u' + toB64Url(bytes);
  }
  async function decodeShare(code) {
    code = String(code || '').trim();
    var kind = code.charAt(0), body = code.slice(1), bytes;
    if (kind === 'z') {
      if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot open compressed share links');
      bytes = await pipeBytes(fromB64Url(body), new DecompressionStream('deflate-raw'));
    } else if (kind === 'u') bytes = fromB64Url(body);
    else throw new Error('Unrecognised share link');
    return sanitizeBoard(JSON.parse(new TextDecoder().decode(bytes)));
  }
  function parseShareHash(hash) {
    var m = /^#?(?:.*&)?board=([A-Za-z0-9_-]+)/.exec(hash || '');
    return m ? m[1] : null;
  }

  function createBoard(name, items) {
    var now = Date.now();
    return { v: 1, id: uid(), name: name || 'Untitled board', created: now, updated: now, items: items || [], view: { x: 0, y: 0, z: 1 }, room: null };
  }

  return {
    FONT: FONT, STICKY_COLORS: STICKY_COLORS, SHAPE_FILLS: SHAPE_FILLS, INK_COLORS: INK_COLORS, HL_COLORS: HL_COLORS, SHAPE_KINDS: SHAPE_KINDS,
    uid: uid, round1: round1, clamp: clamp, deepClone: deepClone,
    sticky: sticky, shape: shape, textItem: textItem, frame: frame, arrow: arrow, stroke: stroke,
    sanitizeItem: sanitizeItem, sanitizeBoard: sanitizeBoard, createBoard: createBoard,
    center: center, isNode: isNode, boundaryPoint: boundaryPoint, mapById: mapById, arrowEnds: arrowEnds,
    rectOf: rectOf, boundsOf: boundsOf, unionRects: unionRects, contentBounds: contentBounds, rectsIntersect: rectsIntersect,
    rectContains: rectContains, distToSegment: distToSegment, hitItem: hitItem, hitTop: hitTop, hitStack: hitStack, snapTarget: snapTarget,
    selectionInfo: selectionInfo, resizeRect: resizeRect, prepareMove: prepareMove, applyMove: applyMove, cloneItems: cloneItems,
    Store: Store, wrapLines: wrapLines, fitText: fitText, layoutText: layoutText,
    encodeShare: encodeShare, decodeShare: decodeShare, parseShareHash: parseShareHash, reorderBy: reorderBy
  };
});
