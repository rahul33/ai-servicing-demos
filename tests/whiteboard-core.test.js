'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const C = require('../whiteboard/core.js');
const S = require('../whiteboard/sync.js');

function ids(items) { return items.map(function (i) { return i.id; }); }

test('sanitize keeps every object type movable', function () {
  var board = C.createBoard('Sketch', [
    C.stroke({ pts: [[10, 10], [40, 12], [70, 30]], color: '#1971c2', width: 4, hl: false }),
    C.stroke({ pts: [[0, 0], [30, 0]], color: '#ffe066', width: 20, hl: true }),
    C.arrow({ x1: 0, y1: 0, x2: 80, y2: 40, color: 'ink', width: 2.5, head: 'end', label: 'go' }),
    C.shape({ kind: 'ellipse', x: 10, y: 20, w: 100, h: 60, fill: 'none', stroke: 'ink', text: 'ring' }),
    C.textItem({ x: 5, y: 6, w: 120, h: 40, text: 'hello', size: 24, color: 'ink' })
  ]);
  var saved = C.sanitizeBoard(JSON.parse(JSON.stringify(board)));
  assert.deepEqual(saved.items.map(function (i) { return i.type; }), ['stroke', 'stroke', 'arrow', 'shape', 'text']);
  assert.equal(saved.items[0].hl, false);
  assert.equal(saved.items[1].hl, true);
  assert.equal(saved.items[1].pts.length, 2);
  assert.equal(saved.items[2].label, 'go');
  assert.equal(saved.items[3].kind, 'ellipse');
  assert.equal(saved.items[4].text, 'hello');
  var store = new C.Store(saved);
  var strokeId = saved.items[0].id;
  store.change(function () {
    var pm = C.prepareMove(saved.items, new Set([strokeId]));
    C.applyMove(saved.items, pm.startMap, 15, -8);
  });
  var moved = saved.items[0];
  assert.equal(moved.pts[0][0], 25);
  assert.equal(moved.pts[0][1], 2);
  var again = C.sanitizeBoard(JSON.parse(JSON.stringify(saved)));
  assert.equal(again.items[0].pts[0][0], 25);
  assert.equal(again.items[0].pts[0][1], 2);
  assert.equal(store.undo(), true);
  assert.equal(saved.items[0].pts[0][0], 10);
  assert.equal(store.redo(), true);
  assert.equal(saved.items[0].pts[0][0], 25);
});

test('thin strokes and arrows have a generous grab radius', function () {
  var line = C.stroke({ pts: [[0, 0], [100, 0]], width: 4 });
  var items = [line];
  assert.equal(C.hitTop(items, 50, 10, 2), null);
  var hit = C.hitTop(items, 50, 10, 2, { minRadius: 14, maxBox: 80 });
  assert.equal(hit && hit.id, line.id);
  var vee = C.stroke({ pts: [[0, 0], [20, 20], [40, 0]], width: 2 });
  assert.equal(C.hitTop([vee], 20, 10, 2), null);
  assert.equal(C.hitTop([vee], 20, 10, 2, { minRadius: 6, maxBox: 80 }).id, vee.id);
  var arrow = C.arrow({ x1: 0, y1: 0, x2: 100, y2: 0, width: 2.5 });
  assert.equal(C.hitTop([arrow], 50, 12, 2, { minRadius: 14, maxBox: 40 }).id, arrow.id);
});

test('overlapping hits cycle top to bottom and layer nudges undo', function () {
  var a = C.shape({ x: 0, y: 0, w: 100, h: 80, kind: 'rect' });
  var b = C.shape({ x: 20, y: 10, w: 100, h: 80, kind: 'rect' });
  var c = C.shape({ x: 40, y: 20, w: 100, h: 80, kind: 'round' });
  var board = C.createBoard('Layers', [a, b, c]);
  var stack = C.hitStack(board.items, 50, 40, 0);
  assert.deepEqual(ids(stack), [c.id, b.id, a.id]);
  var store = new C.Store(board);
  store.change(function () { store.sendBackward(new Set([c.id])); });
  assert.deepEqual(ids(board.items), [a.id, c.id, b.id]);
  store.change(function () { store.bringForward(new Set([c.id])); });
  assert.deepEqual(ids(board.items), [a.id, b.id, c.id]);
  assert.equal(store.undo(), true);
  assert.deepEqual(ids(board.items), [a.id, c.id, b.id]);
  assert.equal(store.redo(), true);
  assert.deepEqual(ids(board.items), [a.id, b.id, c.id]);
  store.change(function () { store.toBack(new Set([c.id])); });
  assert.equal(board.items[0].id, c.id);
});

test('stroke selection exposes a move handle and moves with the group', function () {
  var stroke = C.stroke({ pts: [[0, 0], [30, 10]], width: 4 });
  var shape = C.shape({ x: 40, y: 0, w: 40, h: 30 });
  var info = C.selectionInfo([stroke], new Set([stroke.id]));
  assert.equal(info.kind, 'stroke');
  assert.equal(info.handles.length, 1);
  assert.equal(info.handles[0].name, 'move');
  var items = [stroke, shape];
  var pm = C.prepareMove(items, new Set([stroke.id, shape.id]));
  C.applyMove(items, pm.startMap, 5, 7);
  assert.equal(stroke.pts[0][0], 5);
  assert.equal(stroke.pts[0][1], 7);
  assert.equal(shape.x, 45);
  assert.equal(shape.y, 7);
});

test('live diff carries moves and layer order', function () {
  var a = C.shape({ x: 0, y: 0, w: 40, h: 40 });
  var b = C.stroke({ pts: [[5, 5], [25, 8]], width: 4 });
  var items = [a, b];
  var prev = S.snapshot(items, 'Board');
  a.x = 12; a.y = -3;
  var moved = S.diff(prev, items, 'Board');
  assert.ok(moved.diff && moved.diff.u && moved.diff.u.length === 1);
  var remote = [JSON.parse(JSON.stringify(C.sanitizeItem(a))), JSON.parse(JSON.stringify(C.sanitizeItem(b)))];
  remote[0].x = 0; remote[0].y = 0;
  var applied = S.apply(remote, { u: moved.diff.u.map(C.sanitizeItem).filter(Boolean) });
  assert.equal(applied.items[0].x, 12);
  assert.equal(applied.items[0].y, -3);
  var ordered = [applied.items[1], applied.items[0]];
  var prev2 = S.snapshot(applied.items, 'Board');
  var re = S.diff(prev2, ordered, 'Board');
  assert.ok(re.diff && re.diff.o);
  var synced = S.apply(applied.items, { o: re.diff.o });
  assert.deepEqual(ids(synced.items), ids(ordered));
});

test('whiteboard files have no banned names and cache-bust at v=5', function () {
  var banned = new RegExp(['citi' + 'zens', 'har' + 'bor'].join('|'), 'i');
  var dir = path.join(__dirname, '..', 'whiteboard');
  var files = fs.readdirSync(dir).filter(function (n) { return /\.(js|html|css)$/.test(n); });
  assert.ok(files.length >= 5);
  files.forEach(function (name) {
    var text = fs.readFileSync(path.join(dir, name), 'utf8');
    assert.equal(banned.test(text), false, name);
  });
  var html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.match(html, /styles\.css\?v=5/);
  assert.match(html, /core\.js\?v=5/);
  assert.match(html, /sync\.js\?v=5/);
  assert.match(html, /render\.js\?v=5/);
  assert.match(html, /app\.js\?v=5/);
  assert.equal(html.includes('?v=4'), false);
  assert.equal(/weekly planning|Welcome board|starter board/i.test(html), false);
});
