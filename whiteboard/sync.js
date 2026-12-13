/* Halo Whiteboard - live sync helpers: room links, AES-GCM end-to-end encryption, a tiny MQTT-over-WebSocket client and board diffs. Works in browsers and Node. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HaloSync = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var te = new TextEncoder(), td = new TextDecoder();
  function subtle() { return globalThis.crypto.subtle; }
  function rand(n) { var a = new Uint8Array(n); globalThis.crypto.getRandomValues(a); return a; }
  function b64u(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromB64u(s) {
    s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function concat(parts) {
    var n = 0, i; for (i = 0; i < parts.length; i++) n += parts[i].length;
    var out = new Uint8Array(n), o = 0;
    for (i = 0; i < parts.length; i++) { out.set(parts[i], o); o += parts[i].length; }
    return out;
  }

  // ---------------- rooms & encryption ----------------
  function newRoomId() { return b64u(rand(9)); }          // 12 chars
  function newRoomKey() { return b64u(rand(32)); }        // 43 chars = 256-bit key
  function newClientId() { return 'h' + b64u(rand(9)).replace(/[-_]/g, 'x'); }
  function parseRoomHash(hash) {
    var p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
    var room = p.get('room'), k = p.get('k');
    if (!room || !k || !/^[A-Za-z0-9_-]{6,64}$/.test(room) || !/^[A-Za-z0-9_-]{43}$/.test(k)) return null;
    return { room: room, k: k };
  }
  function roomHash(room, k) { return '#room=' + room + '&k=' + k; }
  async function importKey(k) {
    var raw = fromB64u(k);
    if (raw.length !== 32) throw new Error('Bad room key');
    return subtle().importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  }
  async function seal(key, obj, aad) {
    var iv = rand(12);
    var ct = await subtle().encrypt({ name: 'AES-GCM', iv: iv, additionalData: te.encode(aad || '') }, key, te.encode(JSON.stringify(obj)));
    return concat([iv, new Uint8Array(ct)]);
  }
  async function open(key, bytes, aad) {
    bytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (bytes.length < 29) throw new Error('Too short');
    var pt = await subtle().decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12), additionalData: te.encode(aad || '') }, key, bytes.subarray(12));
    return JSON.parse(td.decode(pt));
  }

  // ---------------- MQTT 3.1.1 codec (QoS 0 only) ----------------
  function mstr(s) { var b = te.encode(s); return concat([new Uint8Array([b.length >> 8, b.length & 255]), b]); }
  function varint(n) { var out = []; do { var d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; out.push(d); } while (n > 0); return new Uint8Array(out); }
  function packet(type, body) { return concat([new Uint8Array([type]), varint(body.length), body]); }
  var mqtt = {
    connect: function (clientId, keepalive, user, pass) {
      var flags = 0x02 | (user ? 0x80 : 0) | (pass ? 0x40 : 0), parts = [mstr('MQTT'), new Uint8Array([4, flags, keepalive >> 8, keepalive & 255]), mstr(clientId)];
      if (user) parts.push(mstr(user)); if (pass) parts.push(mstr(pass));
      return packet(0x10, concat(parts));
    },
    subscribe: function (pid, topic) { return packet(0x82, concat([new Uint8Array([pid >> 8, pid & 255]), mstr(topic), new Uint8Array([0])])); },
    publish: function (topic, payload) { return packet(0x30, concat([mstr(topic), payload])); },
    ping: function () { return new Uint8Array([0xC0, 0]); },
    disconnect: function () { return new Uint8Array([0xE0, 0]); },
    parse: function (buf) {
      var packets = [], i = 0;
      while (i < buf.length) {
        if (i + 2 > buf.length) break;
        var mul = 1, len = 0, j = i + 1, ok = false;
        while (j < buf.length && j < i + 5) { var b = buf[j++]; len += (b & 127) * mul; mul *= 128; if (!(b & 128)) { ok = true; break; } }
        if (!ok || j + len > buf.length) break;
        packets.push({ type: buf[i] & 0xF0, flags: buf[i] & 0x0F, body: buf.subarray(j, j + len) });
        i = j + len;
      }
      return { packets: packets, rest: buf.subarray(i) };
    },
    decodePublish: function (p) {
      var tl = (p.body[0] << 8) | p.body[1], topic = td.decode(p.body.subarray(2, 2 + tl)), off = 2 + tl;
      if ((p.flags >> 1) & 3) off += 2;
      return { topic: topic, payload: p.body.subarray(off) };
    }
  };

  // Minimal MQTT client with keepalive and automatic reconnect.
  function MqttClient(url, opts) {
    this.url = url; this.opts = opts || {}; this.topics = []; this.state = 'idle'; this.ws = null; this.buf = new Uint8Array(0);
    this.retry = 0; this.closed = false; this.pid = 1; this.timer = 0; this.ping = 0;
  }
  MqttClient.prototype._set = function (s) { if (this.state !== s) { this.state = s; if (this.opts.onState) this.opts.onState(s, this); } };
  MqttClient.prototype.connect = function () {
    var self = this;
    if (this.closed) return;
    this._set('connecting');
    var ws;
    try { ws = new WebSocket(this.url, ['mqtt']); } catch (e) { this._schedule(); return; }
    this.ws = ws; ws.binaryType = 'arraybuffer';
    var guard = setTimeout(function () { if (self.state === 'connecting') { try { ws.close(); } catch (e) { /* ignore */ } } }, this.opts.timeout || 8000);
    ws.onopen = function () { ws.send(mqtt.connect(self.opts.clientId || newClientId(), 45, self.opts.user, self.opts.pass)); };
    ws.onmessage = function (ev) {
      var data = new Uint8Array(ev.data);
      self.buf = self.buf.length ? concat([self.buf, data]) : data;
      var r = mqtt.parse(self.buf); self.buf = r.rest.length ? new Uint8Array(r.rest) : new Uint8Array(0);
      r.packets.forEach(function (p) {
        if (p.type === 0x20) {
          clearTimeout(guard);
          if (p.body[1] !== 0) { try { ws.close(); } catch (e) { /* ignore */ } return; }
          self.retry = 0;
          self.topics.forEach(function (t) { ws.send(mqtt.subscribe(self.pid++ & 0xFFFF || 1, t)); });
          clearInterval(self.ping); self.ping = setInterval(function () { if (ws.readyState === 1) ws.send(mqtt.ping()); }, 25000);
          self._set('open');
        } else if (p.type === 0x30) {
          var m = mqtt.decodePublish(p);
          if (self.opts.onMessage) self.opts.onMessage(m.topic, m.payload, self);
        }
      });
    };
    ws.onclose = function () { clearTimeout(guard); clearInterval(self.ping); if (self.ws === ws) { self.ws = null; self._set(self.closed ? 'closed' : 'down'); self._schedule(); } };
    ws.onerror = function () { /* onclose follows */ };
  };
  MqttClient.prototype._schedule = function () {
    var self = this; if (this.closed) return;
    clearTimeout(this.timer);
    if (this.opts.maxRetry !== undefined && this.retry >= this.opts.maxRetry) { this._set('gave-up'); return; }
    var d = Math.min(15000, 600 * Math.pow(1.8, this.retry++)) + Math.random() * 400;
    this.timer = setTimeout(function () { self.connect(); }, d);
  };
  MqttClient.prototype.subscribe = function (topic) {
    if (this.topics.indexOf(topic) < 0) this.topics.push(topic);
    if (this.state === 'open') this.ws.send(mqtt.subscribe(this.pid++ & 0xFFFF || 1, topic));
  };
  MqttClient.prototype.publish = function (topic, bytes) {
    if (this.state !== 'open' || !this.ws || this.ws.readyState !== 1) return false;
    this.ws.send(mqtt.publish(topic, bytes)); return true;
  };
  MqttClient.prototype.close = function () {
    this.closed = true; clearTimeout(this.timer); clearInterval(this.ping);
    var ws = this.ws; this.ws = null;
    if (ws) { try { if (ws.readyState === 1) ws.send(mqtt.disconnect()); ws.close(); } catch (e) { /* ignore */ } }
    this._set('closed');
  };

  // ---------------- board diffs ----------------
  // state = { m: Map(id -> json), n: Map(id -> stroke point count), o: [ids], name }
  function snapshot(items, name) {
    var m = new Map(), n = new Map(), o = [];
    for (var i = 0; i < items.length; i++) { var it = items[i]; m.set(it.id, JSON.stringify(it)); if (it.type === 'stroke') n.set(it.id, it.pts.length); o.push(it.id); }
    return { m: m, n: n, o: o, name: name };
  }
  function diff(prev, items, name) {
    var next = snapshot(items, name), u = [], a = [], d = [], changed = false;
    next.o.forEach(function (id, idx) {
      var js = next.m.get(id), old = prev.m.get(id);
      if (old === js) return;
      changed = true;
      var it = items[idx], pn = prev.n.get(id);
      if (old !== undefined && it.type === 'stroke' && pn !== undefined && pn < it.pts.length) {
        var head = Object.assign({}, it, { pts: it.pts.slice(0, pn) });
        if (JSON.stringify(head) === old) { a.push([id, it.pts.slice(pn)]); return; }
      }
      u.push(it);
    });
    prev.o.forEach(function (id) { if (!next.m.has(id)) { d.push(id); changed = true; } });
    // order: what the receiver will have after deletes + appended upserts
    var expect = prev.o.filter(function (id) { return next.m.has(id); });
    var known = new Set(expect);
    next.o.forEach(function (id) { if (!known.has(id)) expect.push(id); });
    var ord = expect.join('\n') !== next.o.join('\n');
    var out = {};
    if (u.length) out.u = JSON.parse(JSON.stringify(u));
    if (a.length) out.a = a;
    if (d.length) out.d = d;
    if (ord) { out.o = next.o.slice(); changed = true; }
    if (name !== prev.name && name !== undefined) { out.nm = name; changed = true; }
    return { diff: changed ? out : null, next: next };
  }
  // keep the slots of the listed items, sort them by the given order
  function reorder(items, order) {
    var pos = new Map(); order.forEach(function (id, i) { pos.set(id, i); });
    var slots = [], picked = [];
    items.forEach(function (it, i) { if (pos.has(it.id)) { slots.push(i); picked.push(it); } });
    picked.sort(function (x, y) { return pos.get(x.id) - pos.get(y.id); });
    var out = items.slice();
    slots.forEach(function (s, i) { out[s] = picked[i]; });
    return out;
  }
  // items in diff.u must already be sanitised by the caller
  function apply(items, df) {
    var out = items.slice(), touched = new Set(), idx = new Map();
    function reindex() { idx = new Map(); out.forEach(function (it, i) { idx.set(it.id, i); }); }
    if (df.d && df.d.length) { var del = new Set(df.d); out = out.filter(function (it) { if (del.has(it.id)) { touched.add(it.id); return false; } return true; }); }
    reindex();
    (df.u || []).forEach(function (it) { touched.add(it.id); if (idx.has(it.id)) out[idx.get(it.id)] = it; else { idx.set(it.id, out.length); out.push(it); } });
    (df.a || []).forEach(function (pair) {
      var i = idx.get(pair[0]); if (i === undefined) return;
      var it = out[i]; if (it.type !== 'stroke' || !Array.isArray(pair[1])) return;
      var add = pair[1].filter(function (p) { return Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]); }).map(function (p) { return [+p[0], +p[1]]; });
      out[i] = Object.assign({}, it, { pts: it.pts.concat(add) }); touched.add(it.id);
    });
    if (df.o && df.o.length) out = reorder(out, df.o);
    return { items: out, touched: touched };
  }

  return {
    b64u: b64u, fromB64u: fromB64u, newRoomId: newRoomId, newRoomKey: newRoomKey, newClientId: newClientId,
    parseRoomHash: parseRoomHash, roomHash: roomHash, importKey: importKey, seal: seal, open: open,
    mqtt: mqtt, MqttClient: MqttClient, snapshot: snapshot, diff: diff, apply: apply, reorder: reorder
  };
});
