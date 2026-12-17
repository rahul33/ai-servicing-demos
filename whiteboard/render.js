/* Halo Whiteboard - canvas renderer (shared by screen, thumbnails and PNG export) */
(function (root) {
  'use strict';
  var C = root.HaloCore;

  var THEMES = {
    light: { name: 'light', bg: '#f5f6f8', dot: '#c9ced8', ink: '#1f2430', surface: '#ffffff', accent: '#5b4bff', frameFill: 'rgba(91,75,255,0.045)',
      frameStroke: '#b6b0f7', chipBg: '#e9e6ff', chipInk: '#3a2fc4', stickyInk: '#2a2a2e', shadow: 'rgba(24,24,60,0.20)', labelBg: '#f5f6f8' },
    dark: { name: 'dark', bg: '#13151b', dot: '#2c313d', ink: '#e8eaf0', surface: '#262b37', accent: '#8f84ff', frameFill: 'rgba(143,132,255,0.07)',
      frameStroke: '#4d4b86', chipBg: '#2d2a57', chipInk: '#d3cfff', stickyInk: '#2a2a2e', shadow: 'rgba(0,0,0,0.55)', labelBg: '#13151b' }
  };

  var mctx = null;
  function measureCtx() {
    if (!mctx) { var cv = document.createElement('canvas'); mctx = cv.getContext('2d'); }
    return mctx;
  }
  function measureAt(fs, s) { var m = measureCtx(); m.font = fs + 'px ' + C.FONT; return m.measureText(s).width; }

  var layoutCache = new Map();
  function layoutOf(it) {
    var key = it.type + '|' + (it.kind || '') + '|' + it.w + '|' + it.h + '|' + (it.size || '') + '|' + (it.author ? 1 : 0) + '|' + it.text;
    var l = layoutCache.get(key);
    if (!l) {
      l = C.layoutText(it, measureAt);
      if (layoutCache.size > 3000) layoutCache.clear();
      layoutCache.set(key, l);
    }
    // layouts are position independent except for absolute coordinates: shift by item position
    return l;
  }
  // layout cached by size only needs offset by item x/y; recompute offsets cheaply
  function placedLayout(it) {
    var key = it.type + '|' + (it.kind || '') + '|' + it.w + '|' + it.h + '|' + (it.size || '') + '|' + (it.author ? 1 : 0) + '|' + it.text + '|' + it.x + '|' + it.y;
    var l = layoutCache.get(key);
    if (!l) {
      l = C.layoutText(it, measureAt);
      if (layoutCache.size > 3000) layoutCache.clear();
      layoutCache.set(key, l);
    }
    return l;
  }

  function resolve(col, th) {
    if (col === 'ink') return th.ink;
    if (col === 'surface') return th.surface;
    if (col === 'none') return null;
    return col;
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawLines(ctx, l, align, color) {
    ctx.fillStyle = color;
    ctx.font = l.fs + 'px ' + C.FONT;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align === 'center' ? 'center' : 'left';
    var x = align === 'center' ? l.box.x + l.box.w / 2 : l.box.x;
    for (var i = 0; i < l.lines.length; i++) ctx.fillText(l.lines[i], x, l.ty + i * l.lh + l.lh / 2);
  }

  function drawSticky(ctx, it, th, editing) {
    ctx.save();
    ctx.shadowColor = th.shadow; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.fillStyle = it.color;
    rr(ctx, it.x, it.y, it.w, it.h, 7); ctx.fill();
    ctx.restore();
    if (!editing && it.text) drawLines(ctx, placedLayout(it), 'center', th.stickyInk);
    if (it.author) {
      ctx.fillStyle = 'rgba(30,30,40,0.55)';
      ctx.font = '600 12px ' + C.FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText(it.author, it.x + 14, it.y + it.h - 18);
    }
  }

  function shapePath(ctx, it) {
    var x = it.x, y = it.y, w = it.w, h = it.h;
    if (it.kind === 'ellipse') { ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); }
    else if (it.kind === 'diamond') { ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w / 2, y + h); ctx.lineTo(x, y + h / 2); ctx.closePath(); }
    else if (it.kind === 'round') rr(ctx, x, y, w, h, Math.min(28, h / 2));
    else rr(ctx, x, y, w, h, 3);
  }

  // When zoomed far out, keep lines at least ~1.5 screen px wide so they stay readable.
  var drawZ = 1, MIN_SCREEN_PX = 1.5;
  function lw(w) { return drawZ < 1 ? Math.max(w, MIN_SCREEN_PX / drawZ) : w; }

  function drawShape(ctx, it, th, editing) {
    shapePath(ctx, it);
    var f = resolve(it.fill, th);
    if (f) { ctx.fillStyle = f; ctx.fill(); }
    var s = resolve(it.stroke, th);
    if (s && it.sw > 0) { ctx.lineWidth = lw(it.sw); ctx.strokeStyle = s; ctx.lineJoin = 'round'; ctx.stroke(); }
    if (!editing && it.text) {
      var pastel = it.fill !== 'none' && it.fill !== 'surface';
      drawLines(ctx, placedLayout(it), 'center', pastel ? th.stickyInk : th.ink);
    }
  }

  function drawTextItem(ctx, it, th, editing) {
    if (!editing && it.text) drawLines(ctx, placedLayout(it), 'left', resolve(it.color, th) || th.ink);
  }

  function drawFrame(ctx, it, th, editing) {
    rr(ctx, it.x, it.y, it.w, it.h, 10);
    ctx.fillStyle = th.frameFill; ctx.fill();
    ctx.lineWidth = lw(1.5); ctx.strokeStyle = th.frameStroke; ctx.stroke();
    if (editing) return;
    var title = it.title || 'Frame';
    ctx.font = '600 13px ' + C.FONT;
    var tw = Math.min(it.w, ctx.measureText(title).width + 20);
    ctx.fillStyle = th.chipBg;
    rr(ctx, it.x, it.y - 26, tw, 24, 7); ctx.fill();
    ctx.fillStyle = th.chipInk; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.save(); ctx.beginPath(); ctx.rect(it.x, it.y - 26, tw, 24); ctx.clip();
    ctx.fillText(title, it.x + 10, it.y - 14);
    ctx.restore();
  }

  function drawArrow(ctx, it, th, byId, editing) {
    var e = C.arrowEnds(it, byId), col = resolve(it.color, th) || th.ink;
    var p1 = e.p1, p2 = e.p2, w = it.width;
    var len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    if (len < 0.5) return;
    var ux = (p2.x - p1.x) / len, uy = (p2.y - p1.y) / len;
    var hs = Math.min(8 + w * 2.6, len / 2);
    var a = { x: p1.x, y: p1.y }, b = { x: p2.x, y: p2.y };
    if (it.head === 'both') { a.x += ux * hs * 0.8; a.y += uy * hs * 0.8; }
    if (it.head === 'end' || it.head === 'both') { b.x -= ux * hs * 0.8; b.y -= uy * hs * 0.8; }
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw(w); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    function head(tip, dx, dy) {
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tip.x - dx * hs + dy * hs * 0.45, tip.y - dy * hs - dx * hs * 0.45);
      ctx.lineTo(tip.x - dx * hs - dy * hs * 0.45, tip.y - dy * hs + dx * hs * 0.45);
      ctx.closePath(); ctx.fill();
    }
    if (it.head === 'end' || it.head === 'both') head(p2, ux, uy);
    if (it.head === 'both') head(p1, -ux, -uy);
    if (it.label && !editing) {
      var mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      ctx.font = '600 14px ' + C.FONT;
      var tw = ctx.measureText(it.label).width + 12;
      ctx.fillStyle = th.labelBg; rr(ctx, mx - tw / 2, my - 11, tw, 22, 6); ctx.fill();
      ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(it.label, mx, my + 0.5);
    }
  }

  function drawStroke(ctx, it, th) {
    var pts = it.pts, col = resolve(it.color, th) || th.ink;
    ctx.save();
    var sw = it.hl ? it.width : lw(it.width);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = sw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (it.hl) ctx.globalAlpha = 0.4;
    if (pts.length === 1) {
      ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], sw / 2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length - 1; i++) {
        var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      var last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGrid(ctx, view, w, h, th) {
    var step = 24;
    while (step * view.z < 14) step *= 5;
    var x0 = Math.floor(-view.x / view.z / step) * step, y0 = Math.floor(-view.y / view.z / step) * step;
    var x1 = (w - view.x) / view.z, y1 = (h - view.y) / view.z;
    ctx.fillStyle = th.dot;
    var r = Math.max(0.9, Math.min(1.6, 1.2 * Math.sqrt(view.z)));
    for (var x = x0; x <= x1; x += step) {
      for (var y = y0; y <= y1; y += step) {
        var sx = x * view.z + view.x, sy = y * view.z + view.y;
        ctx.fillRect(sx - r / 2, sy - r / 2, r, r);
      }
    }
  }

  // opts: theme, view, width, height, dpr, grid, selection(Set), editingId, snapId, marquee, ghost, eraser
  function drawScene(ctx, board, o) {
    var th = THEMES[o.theme] || THEMES.light, view = o.view, dpr = o.dpr || 1;
    drawZ = view.z || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = th.bg; ctx.fillRect(0, 0, o.width, o.height);
    if (o.grid !== false) drawGrid(ctx, view, o.width, o.height, th);
    ctx.setTransform(dpr * view.z, 0, 0, dpr * view.z, dpr * view.x, dpr * view.y);
    var vis = { x: -view.x / view.z - 40, y: -view.y / view.z - 40, w: o.width / view.z + 80, h: o.height / view.z + 80 };
    var items = board.items, byId = C.mapById(items), i, it;
    for (var pass = 0; pass < 2; pass++) {
      for (i = 0; i < items.length; i++) {
        it = items[i];
        if ((it.type === 'frame') !== (pass === 0)) continue;
        if (!C.rectsIntersect(C.boundsOf(it, byId), vis)) continue;
        var editing = o.editingId === it.id;
        ctx.save();
        switch (it.type) {
          case 'frame': drawFrame(ctx, it, th, editing); break;
          case 'sticky': drawSticky(ctx, it, th, editing); break;
          case 'shape': drawShape(ctx, it, th, editing); break;
          case 'text': drawTextItem(ctx, it, th, editing); break;
          case 'arrow': drawArrow(ctx, it, th, byId, editing); break;
          case 'stroke': drawStroke(ctx, it, th); break;
        }
        ctx.restore();
      }
    }
    // overlays (selection etc.) are drawn in world space with screen-constant line widths
    if (o.snapId) {
      var sn = byId.get(o.snapId);
      if (sn) { ctx.save(); ctx.strokeStyle = th.accent; ctx.lineWidth = 3 / view.z; ctx.globalAlpha = 0.85; shapePathAny(ctx, sn); ctx.stroke(); ctx.restore(); }
    }
    if (o.ghost) {
      var g = o.ghost; ctx.save(); ctx.setLineDash([6 / view.z, 5 / view.z]); ctx.lineWidth = 1.5 / view.z; ctx.strokeStyle = th.accent;
      ctx.fillStyle = 'rgba(91,75,255,0.06)'; ctx.fillRect(g.x, g.y, g.w, g.h); ctx.strokeRect(g.x, g.y, g.w, g.h); ctx.restore();
    }
    if (o.marquee) {
      var m = o.marquee; ctx.save(); ctx.lineWidth = 1 / view.z; ctx.strokeStyle = th.accent; ctx.fillStyle = 'rgba(91,75,255,0.08)';
      ctx.fillRect(m.x, m.y, m.w, m.h); ctx.strokeRect(m.x, m.y, m.w, m.h); ctx.restore();
    }
    if (o.selection && o.selection.size) {
      var info = C.selectionInfo(items, o.selection), z = view.z, coarse = !!o.coarse;
      if (info) {
        ctx.save(); ctx.strokeStyle = th.accent; ctx.lineWidth = 2 / z;
        if (info.kind === 'multi') {
          o.selection.forEach(function (id) { var s = byId.get(id); if (s) { var b = C.boundsOf(s, byId); ctx.strokeRect(b.x, b.y, b.w, b.h); } });
          ctx.globalAlpha = 0.07; ctx.fillStyle = th.accent;
          ctx.fillRect(info.rect.x - 4 / z, info.rect.y - 4 / z, info.rect.w + 8 / z, info.rect.h + 8 / z);
          ctx.globalAlpha = 1; ctx.setLineDash([5 / z, 4 / z]);
          ctx.strokeRect(info.rect.x - 4 / z, info.rect.y - 4 / z, info.rect.w + 8 / z, info.rect.h + 8 / z);
        } else if (info.kind === 'arrow') {
          var e = C.arrowEnds(info.item, byId);
          ctx.globalAlpha = 0.35; ctx.lineWidth = info.item.width + 8 / z; ctx.beginPath(); ctx.moveTo(e.p1.x, e.p1.y); ctx.lineTo(e.p2.x, e.p2.y); ctx.stroke();
          ctx.globalAlpha = 1; ctx.lineWidth = 2 / z; ctx.setLineDash([5 / z, 4 / z]);
          ctx.strokeRect(info.rect.x, info.rect.y, info.rect.w, info.rect.h);
        } else if (info.kind === 'stroke') {
          var pad = 6 / z;
          ctx.globalAlpha = 0.10; ctx.fillStyle = th.accent;
          ctx.fillRect(info.rect.x - pad, info.rect.y - pad, info.rect.w + pad * 2, info.rect.h + pad * 2);
          ctx.globalAlpha = 1; ctx.setLineDash([]);
          ctx.strokeRect(info.rect.x - pad, info.rect.y - pad, info.rect.w + pad * 2, info.rect.h + pad * 2);
        } else {
          var rct = info.rect;
          ctx.globalAlpha = 0.06; ctx.fillStyle = th.accent; ctx.fillRect(rct.x, rct.y, rct.w, rct.h);
          ctx.globalAlpha = 1; ctx.strokeRect(rct.x, rct.y, rct.w, rct.h);
        }
        ctx.restore();
        ctx.save(); ctx.fillStyle = '#fff'; ctx.strokeStyle = th.accent; ctx.lineWidth = 1.75 / z;
        var base = coarse ? 18 : 11;
        info.handles.forEach(function (hd) {
          var s = (hd.name === 'move' ? base + 8 : base) / z;
          ctx.beginPath();
          if (info.kind === 'arrow' || hd.name === 'move') ctx.arc(hd.x, hd.y, s / 2, 0, Math.PI * 2);
          else rr(ctx, hd.x - s / 2, hd.y - s / 2, s, s, 3 / z);
          ctx.fill(); ctx.stroke();
          if (hd.name === 'move') {
            ctx.beginPath(); ctx.fillStyle = th.accent;
            ctx.arc(hd.x, hd.y, Math.max(1.5, 2.2 / z), 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff';
          }
        });
        ctx.restore();
      }
    }
    if (o.eraser) {
      ctx.save(); ctx.strokeStyle = th.ink; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.2 / view.z;
      ctx.beginPath(); ctx.arc(o.eraser.x, o.eraser.y, o.eraser.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function shapePathAny(ctx, it) {
    if (it.type === 'shape') { var pad = 4; shapePath(ctx, Object.assign({}, it, { x: it.x - pad, y: it.y - pad, w: it.w + pad * 2, h: it.h + pad * 2 })); }
    else rr(ctx, it.x - 4, it.y - 4, it.w + 8, it.h + 8, 9);
  }

  // Render a board (or item list) to a fresh canvas, fitted into w x h css pixels
  function renderThumb(items, w, h, themeName, dpr) {
    var cv = document.createElement('canvas');
    dpr = dpr || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var b = C.contentBounds(items);
    var view = { x: 0, y: 0, z: 1 };
    if (b) {
      var pad = 16, z = Math.min((w - pad * 2) / b.w, (h - pad * 2) / b.h, 1);
      view = { z: z, x: (w - b.w * z) / 2 - b.x * z, y: (h - b.h * z) / 2 - b.y * z };
    }
    drawScene(cv.getContext('2d'), { items: items }, { theme: themeName, view: view, width: w, height: h, dpr: dpr, grid: false });
    return cv;
  }

  root.HaloRender = { THEMES: THEMES, drawScene: drawScene, renderThumb: renderThumb, measureAt: measureAt, layoutOf: placedLayout, resolve: resolve };
})(self);
