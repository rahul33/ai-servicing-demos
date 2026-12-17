const { test, expect } = require('@playwright/test');

const URL = 'http://127.0.0.1:8765/whiteboard/';

function trackErrors(page, bucket) {
  page.on('pageerror', function (err) { bucket.push('pageerror: ' + err.message); });
  page.on('console', function (msg) { if (msg.type() === 'error') bucket.push('console: ' + msg.text()); });
}

async function openBoard(page, errors, viewport) {
  if (viewport) await page.setViewportSize(viewport);
  trackErrors(page, errors);
  await page.goto(URL);
  await page.waitForSelector('html[data-ready="1"]');
  await page.waitForFunction(function () { return window.halo && halo.board && !halo.state.anim; });
}

async function screenPoint(page, x, y) {
  return page.evaluate(function (p) { return halo.toScreen(p.x, p.y); }, { x: x, y: y });
}

async function mouseDrag(page, a, b) {
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
}

async function touchDrag(page, a, b) {
  await page.evaluate(async function (pts) {
    var cv = document.getElementById('board');
    function fire(type, x, y) {
      cv.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true,
        clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, width: 28, height: 28
      }));
    }
    fire('pointerdown', pts.a.x, pts.a.y);
    var steps = 10;
    for (var i = 1; i <= steps; i++) {
      await new Promise(function (r) { setTimeout(r, 16); });
      fire('pointermove', pts.a.x + (pts.b.x - pts.a.x) * i / steps, pts.a.y + (pts.b.y - pts.a.y) * i / steps);
    }
    fire('pointerup', pts.b.x, pts.b.y);
  }, { a: a, b: b });
}

async function drawStroke(page, tool, x1, y1, x2, y2, pointer) {
  await page.click('[data-tool="' + tool + '"]');
  var a = await screenPoint(page, x1, y1);
  var b = await screenPoint(page, x2, y2);
  if (pointer === 'touch') await touchDrag(page, a, b);
  else await mouseDrag(page, a, b);
}

async function drawText(page, x, y, text, pointer) {
  await page.click('[data-tool="text"]');
  var p = await screenPoint(page, x, y);
  if (pointer === 'touch') await touchDrag(page, p, p);
  else await page.mouse.click(p.x, p.y);
  await page.waitForSelector('textarea.editor');
  await page.fill('textarea.editor', text);
  await page.keyboard.press('Escape');
  await page.waitForFunction(function (t) {
    return halo.board.items.some(function (i) { return i.type === 'text' && i.text === t; });
  }, text);
}

async function clickSave(page) {
  await page.click('#btn-export');
  await page.click('#menu-export [data-act="save"]');
  await page.waitForFunction(function () { return halo.state.tool === 'select'; });
}

function anchor(it) {
  if (it.type === 'stroke') return { x: it.pts[0][0], y: it.pts[0][1] };
  if (it.type === 'arrow') return { x: it.x1, y: it.y1 };
  return { x: it.x, y: it.y };
}

async function itemById(page, id) {
  return page.evaluate(function (id) {
    var it = halo.board.items.find(function (i) { return i.id === id; });
    return it ? JSON.parse(JSON.stringify(it)) : null;
  }, id);
}

async function dragItemBy(page, id, dx, dy, pointer) {
  var start = await page.evaluate(function (arg) {
    var it = halo.board.items.find(function (i) { return i.id === arg.id; });
    var items = halo.board.items;
    var z = halo.state.view.z;
    var touch = arg.pointer === 'touch' || halo.state.coarse;
    var opt = { minRadius: (touch ? 26 : 14) / z, maxBox: (touch ? 168 : 112) / z };
    var tol = (touch ? 18 : 8) / z;
    var candidates = [];
    if (it.type === 'stroke') it.pts.forEach(function (p) { candidates.push({ x: p[0], y: p[1] }); });
    else if (it.type === 'arrow') candidates.push({ x: (it.x1 + it.x2) / 2, y: (it.y1 + it.y2) / 2 });
    else candidates.push({ x: it.x + it.w / 2, y: it.y + it.h / 2 });
    var b = halo.core.boundsOf(it, halo.core.mapById(items));
    candidates.push({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
    for (var i = 0; i < candidates.length; i++) {
      var c = candidates[i];
      var hit = halo.core.hitTop(items, c.x, c.y, tol, opt);
      if (hit && hit.id === arg.id) return { p: halo.toScreen(c.x, c.y), z: z };
    }
    throw new Error('no clear grab point for ' + it.type);
  }, { id: id, pointer: pointer });
  var end = { x: start.p.x + dx, y: start.p.y + dy };
  if (pointer === 'touch') await touchDrag(page, start.p, end);
  else await mouseDrag(page, start.p, end);
  return { dx: dx / start.z, dy: dy / start.z };
}

function expectShift(before, after, delta) {
  var b = anchor(before), a = anchor(after);
  var ex = Math.round((b.x + delta.dx) * 10) / 10;
  var ey = Math.round((b.y + delta.dy) * 10) / 10;
  expect(Math.abs(a.x - ex), before.type + ' x ' + a.x + ' vs ' + ex).toBeLessThan(0.25);
  expect(Math.abs(a.y - ey), before.type + ' y ' + a.y + ' vs ' + ey).toBeLessThan(0.25);
}

async function drawSet(page, pointer) {
  var before = await page.evaluate(function () { return halo.board.items.length; });
  await drawStroke(page, 'pen', -80, -200, 40, -170, pointer);
  await drawStroke(page, 'hl', -80, -140, 50, -100, pointer);
  await drawStroke(page, 'arrow', -80, -70, 60, -20, pointer);
  await drawStroke(page, 'rect', -70, 10, 60, 90, pointer);
  await drawStroke(page, 'ellipse', -70, 120, 60, 190, pointer);
  await drawText(page, -80, 230, 'Field note', pointer);
  await page.waitForFunction(function (n) { return halo.board.items.length >= n; }, before + 6);
  return page.evaluate(function () {
    return halo.board.items.map(function (i) { return { id: i.id, type: i.type, hl: !!i.hl, kind: i.kind || '' }; });
  });
}

test.describe('saved objects stay easy to pull', function () {
  test('desktop: draw, save, drag, undo, reload, drag again', async function ({ page }) {
    var errors = [];
    await openBoard(page, errors, { width: 1280, height: 800 });
    var made = await drawSet(page, 'mouse');
    expect(made.map(function (i) { return i.type; })).toEqual(['stroke', 'stroke', 'arrow', 'shape', 'shape', 'text']);
    expect(made[0].hl).toBe(false);
    expect(made[1].hl).toBe(true);
    expect(made[3].kind).toBe('rect');
    expect(made[4].kind).toBe('ellipse');

    await clickSave(page);
    var count = made.length;
    for (var i = 0; i < made.length; i++) {
      var before = await itemById(page, made[i].id);
      var delta = await dragItemBy(page, made[i].id, 48, 30, 'mouse');
      var after = await itemById(page, made[i].id);
      expectShift(before, after, delta);
    }
    expect(await page.evaluate(function () { return halo.board.items.length; })).toBe(count);

    var lastId = made[made.length - 1].id;
    var moved = await itemById(page, lastId);
    await page.click('#btn-undo');
    var undone = await itemById(page, lastId);
    expect(Math.abs(anchor(undone).x - anchor(moved).x)).toBeGreaterThan(10);
    await page.click('#btn-redo');
    var redone = await itemById(page, lastId);
    expectShift(undone, redone, { dx: anchor(moved).x - anchor(undone).x, dy: anchor(moved).y - anchor(undone).y });

    await page.evaluate(function () { halo.saveNow(); });
    var expected = await page.evaluate(function () {
      return halo.board.items.map(function (i) { return JSON.parse(JSON.stringify(i)); });
    });
    await page.reload();
    await page.waitForSelector('html[data-ready="1"]');
    await page.waitForFunction(function () { return window.halo && halo.board && !halo.state.anim; });
    expect(await page.evaluate(function () { return halo.state.tool; })).toBe('select');
    var reloaded = await page.evaluate(function () {
      return halo.board.items.map(function (i) { return JSON.parse(JSON.stringify(i)); });
    });
    expect(reloaded.map(function (i) { return i.id; })).toEqual(expected.map(function (i) { return i.id; }));
    expect(reloaded.map(function (i) { return i.type; })).toEqual(expected.map(function (i) { return i.type; }));
    reloaded.forEach(function (it, idx) {
      expect(anchor(it).x).toBeCloseTo(anchor(expected[idx]).x, 1);
      expect(anchor(it).y).toBeCloseTo(anchor(expected[idx]).y, 1);
    });
    var againBefore = await itemById(page, made[2].id);
    var againDelta = await dragItemBy(page, made[2].id, -36, 24, 'mouse');
    expectShift(againBefore, await itemById(page, made[2].id), againDelta);
    await page.evaluate(function () { halo.saveNow(); });
    var finalArrow = await itemById(page, made[2].id);
    await page.reload();
    await page.waitForSelector('html[data-ready="1"]');
    await page.waitForFunction(function () { return window.halo && halo.board; });
    var persisted = await itemById(page, made[2].id);
    expect(anchor(persisted).x).toBeCloseTo(anchor(finalArrow).x, 1);
    expect(anchor(persisted).y).toBeCloseTo(anchor(finalArrow).y, 1);
    var body = (await page.locator('body').innerText()).toLowerCase();
    expect(body).not.toContain('how might we');
    expect(body).not.toContain('welcome board');
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('desktop: layer order undoes, persists, and is pickable when shapes overlap', async function ({ page }) {
    var errors = [];
    await openBoard(page, errors, { width: 1280, height: 800 });
    await drawStroke(page, 'rect', -40, 40, 80, 140, 'mouse');
    await drawStroke(page, 'rect', -10, 70, 110, 170, 'mouse');
    await page.waitForFunction(function () { return halo.board.items.length === 2; });
    var order = await page.evaluate(function () { return halo.board.items.map(function (i) { return i.id; }); });
    var top = order[1];
    await page.locator('[data-act="back"]').scrollIntoViewIfNeeded();
    await page.click('[data-act="back"]');
    var stepped = await page.evaluate(function () { return halo.board.items.map(function (i) { return i.id; }); });
    expect(stepped[0]).toBe(top);
    await page.click('#btn-undo');
    expect(await page.evaluate(function () { return halo.board.items.map(function (i) { return i.id; }); })).toEqual(order);
    await page.click('#btn-redo');
    expect(await page.evaluate(function () { return halo.board.items.map(function (i) { return i.id; }); })).toEqual(stepped);
    await page.evaluate(function () { halo.saveNow(); });
    await page.reload();
    await page.waitForSelector('html[data-ready="1"]');
    await page.waitForFunction(function () { return window.halo && halo.board; });
    expect(await page.evaluate(function () { return halo.board.items.map(function (i) { return i.id; }); })).toEqual(stepped);
    await page.click('[data-tool="select"]');
    var center = await page.evaluate(function () {
      var topItem = halo.board.items[halo.board.items.length - 1];
      var b = halo.core.boundsOf(topItem, halo.core.mapById(halo.board.items));
      return halo.toScreen(b.x + b.w / 2, b.y + b.h / 2);
    });
    await page.mouse.click(center.x, center.y);
    await page.waitForTimeout(500);
    await page.mouse.click(center.x, center.y);
    var selected = await page.evaluate(function () { return Array.from(halo.state.selection); });
    expect(selected).toEqual([stepped[0]]);
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('desktop: a move syncs to a second viewer on the live invite', async function ({ browser }) {
    var errors = [];
    var context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(function () { localStorage.setItem('halo.norelay', '1'); });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(function () {});
    var a = await context.newPage();
    var b = await context.newPage();
    trackErrors(a, errors);
    trackErrors(b, errors);
    await a.goto(URL);
    await a.waitForSelector('html[data-ready="1"]');
    await drawStroke(a, 'pen', -60, -40, 70, 10, 'mouse');
    await drawStroke(a, 'rect', -40, 40, 90, 120, 'mouse');
    await a.waitForFunction(function () { return halo.board.items.length === 2; });
    var ids = await a.evaluate(function () { return halo.board.items.map(function (i) { return i.id; }); });
    await a.click('#btn-invite');
    await a.waitForFunction(function () { return !!halo.lastInvite; });
    var modal = a.locator('.modal-back');
    if (await modal.count()) await modal.locator('button').first().click();
    var link = await a.evaluate(function () { return halo.lastInvite; });
    expect(link).toContain('#room=');
    await b.goto(link);
    await b.waitForSelector('html[data-ready="1"]');
    await b.waitForFunction(function (n) { return halo.board && halo.board.items.length >= n; }, ids.length);
    var before = await itemById(a, ids[0]);
    var delta = await dragItemBy(a, ids[0], 60, -20, 'mouse');
    var after = await itemById(a, ids[0]);
    expectShift(before, after, delta);
    await b.waitForFunction(function (arg) {
      var it = halo.board.items.find(function (i) { return i.id === arg.id; });
      if (!it) return false;
      var x = it.type === 'stroke' ? it.pts[0][0] : it.x;
      return Math.abs(x - arg.x) < 0.6;
    }, { id: ids[0], x: anchor(after).x });
    await a.locator('[data-act="front"]').scrollIntoViewIfNeeded();
    await a.click('[data-act="front"]');
    var orderA = await a.evaluate(function () { return halo.board.items.map(function (i) { return i.id; }); });
    await b.waitForFunction(function (order) {
      var got = halo.board.items.map(function (i) { return i.id; });
      return got.join() === order.join();
    }, orderA);
    expect(errors, errors.join('\n')).toEqual([]);
    await context.close();
  });

  test('phone touch: save, reload, drag, and hold-to-pull without drawing', async function ({ page }) {
    var errors = [];
    await openBoard(page, errors, { width: 390, height: 844 });
    var made = await drawSet(page, 'touch');
    expect(made).toHaveLength(6);
    await clickSave(page);
    var stroke = made[0];
    var before = await itemById(page, stroke.id);
    // Pull up into empty space so a thick highlighter underneath cannot steal the grab.
    var delta = await dragItemBy(page, stroke.id, -28, -40, 'touch');
    expectShift(before, await itemById(page, stroke.id), delta);
    expect(await page.evaluate(function () { return halo.board.items.length; })).toBe(6);
    await page.evaluate(function () { halo.saveNow(); });
    var saved = await itemById(page, stroke.id);
    await page.reload();
    await page.waitForSelector('html[data-ready="1"]');
    await page.waitForFunction(function () { return window.halo && halo.board && halo.state.tool === 'select'; });
    var loaded = await itemById(page, stroke.id);
    expect(anchor(loaded).x).toBeCloseTo(anchor(saved).x, 1);
    expect(anchor(loaded).y).toBeCloseTo(anchor(saved).y, 1);
    var again = await dragItemBy(page, stroke.id, -16, -22, 'touch');
    expectShift(loaded, await itemById(page, stroke.id), again);

    await page.evaluate(function () {
      var ids = new Set(halo.board.items.map(function (i) { return i.id; }));
      halo.store.change(function () { halo.store.remove(ids); });
      halo.saveNow();
    });
    await page.reload();
    await page.waitForSelector('html[data-ready="1"]');
    await page.waitForFunction(function () { return halo.state.tool === 'pen' && halo.board.items.length === 0; });
    await drawStroke(page, 'pen', -40, -20, 50, 10, 'touch');
    await page.waitForFunction(function () { return halo.board.items.length === 1 && halo.state.tool === 'pen'; });
    var held = await page.evaluate(function () {
      var it = halo.board.items[0];
      var b = halo.core.boundsOf(it, halo.core.mapById(halo.board.items));
      return { id: it.id, p: halo.toScreen(b.x + b.w / 2, b.y + b.h / 2), x: it.pts[0][0], y: it.pts[0][1] };
    });
    await page.evaluate(function (p) {
      var cv = document.getElementById('board');
      cv.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true,
        clientX: p.x, clientY: p.y, button: 0, buttons: 1, width: 28, height: 28
      }));
    }, held.p);
    await page.waitForFunction(function () { return halo.state.tool === 'select' && halo.state.gesture && halo.state.gesture.type === 'move'; });
    var lifted = await page.evaluate(async function (p) {
      var cv = document.getElementById('board');
      function fire(type, x, y, buttons) {
        cv.dispatchEvent(new PointerEvent(type, {
          bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true,
          clientX: x, clientY: y, button: 0, buttons: buttons, width: 28, height: 28
        }));
      }
      fire('pointermove', p.x + 50, p.y + 16, 1);
      await new Promise(function (r) { setTimeout(r, 30); });
      fire('pointerup', p.x + 50, p.y + 16, 0);
      var it = halo.board.items[0];
      return { n: halo.board.items.length, x: it.pts[0][0], y: it.pts[0][1], type: it.type };
    }, held.p);
    expect(lifted.n).toBe(1);
    expect(lifted.type).toBe('stroke');
    expect(lifted.x).toBeGreaterThan(held.x + 20);
    expect(errors, errors.join('\n')).toEqual([]);
  });
});
