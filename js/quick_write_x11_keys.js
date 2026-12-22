;(function () {
  "use strict";
  // ── Quick write: the user's own keys on X11 ───────────────────────────────
  // Anthropic's native module takes right-hand modifiers only, and Electron's
  // globalShortcut does not report a release. This is a minimal X11 client over
  // the display's own socket (the bundle ships no X library) that grabs a key
  // and reports it going down and up. The X server drops a client's grabs when
  // its connection ends, so a crash leaves no dead key behind. Nothing is opened
  // before a key is wanted. Used by js/quick_write_wayland.js only; embedded with
  // it by patches/linux/fix_quick_write_wayland.nim.
  if (process.platform !== "linux" || globalThis.__cdbXKeys) return;
  var _net = require("net");
  var _fs = require("fs");
  var _path = require("path");

  var TIMEOUT = 2000;
  var SHIFT = 1, LOCK = 2, CTRL = 4, ALT = 8, NUM = 16, META = 64, MOD5 = 128;
  var ANY_MOD = SHIFT | CTRL | ALT | META, LIFT = 2000, POLL = 25, SETTLE = 40;
  var MODS = { Ctrl: CTRL, Alt: ALT, Shift: SHIFT, Meta: META };
  // Num Lock, Caps Lock and, on some keyboards, the second layout are modifiers to
  // a grab: one grab for each state.
  var HELD_MODS = [0xffe1, 0xffe2, 0xffe3, 0xffe4, 0xffe7, 0xffe8, 0xffe9, 0xffea, 0xffeb, 0xffec];
  var LOCKS = [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) { return (n & 1 ? LOCK : 0) | (n & 2 ? NUM : 0) | (n & 4 ? MOD5 : 0); });
  var SYMS = { Space: 0x20, Insert: 0xff63, Delete: 0xffff, Pause: 0xff13, Home: 0xff50, End: 0xff57, Left: 0xff51, Up: 0xff52, Right: 0xff53, Down: 0xff54, PageUp: 0xff55, PageDown: 0xff56, ScrollLock: 0xff14, Menu: 0xff67 };
  var ESCAPE = 0xff1b;
  function keysym(key) {
    var f = /^F(\d+)$/.exec(key);
    return f ? 0xffbd + Number(f[1]) : SYMS[key] || key.toLowerCase().charCodeAt(0);
  }
  function modifierSym(s) { return (s >= 0xffe1 && s <= 0xffee) || (s >= 0xfe01 && s <= 0xfe13) || s === 0xff7e || s === 0xff7f; }

  // The cookies for this display, then none (a server that trusts the user).
  function cookies(display) {
    var out = [], b, at = 0;
    try { b = _fs.readFileSync(process.env.XAUTHORITY || _path.join(process.env.HOME || "", ".Xauthority")); } catch (e) { return [null]; }
    function field() { var n = b.readUInt16BE(at), v = b.subarray(at + 2, at + 2 + n); at += 2 + n; return v; }
    try {
      while (at < b.length) {
        at += 2; field();
        var number = field().toString(), name = field().toString(), data = field();
        if (name === "MIT-MAGIC-COOKIE-1" && (number === "" || number === display)) out.push(data);
      }
    } catch (e) {}
    return out.concat(null);
  }

  // One connection. onEvent gets every event, 32 bytes.
  function X(onEvent, onEnd) {
    this.onEvent = onEvent; this.onEnd = onEnd;
    this.seq = 0; this.wait = new Map(); this.errors = new Map(); this.rx = Buffer.alloc(0); this.open = false;
  }
  X.prototype.connect = async function () {
    var m = /^(?:unix)?:(\d+)(?:\.\d+)?$/.exec(process.env.DISPLAY || ""), last;
    if (!m) throw new Error("no local X display");
    for (var path of ["/tmp/.X11-unix/X" + m[1], "\0/tmp/.X11-unix/X" + m[1]]) for (var cookie of cookies(m[1])) {
      try { return await this.hello(path, cookie); } catch (e) { last = e; }
    }
    throw last;
  };
  X.prototype.hello = function (path, cookie) {
    var self = this;
    return new Promise(function (resolve, reject) {
      var sock = _net.createConnection({ path: path }), rx = Buffer.alloc(0);
      function fail(e) { clearTimeout(t); sock.destroy(); reject(e); }
      var t = setTimeout(function () { fail(new Error("the X server did not answer")); }, TIMEOUT);
      sock.on("error", function (e) { if (self.open) self.end(); else fail(e); });
      sock.on("close", function () { if (self.open) self.end(); else fail(new Error("the X server hung up")); });
      sock.on("connect", function () {
        var name = cookie ? "MIT-MAGIC-COOKIE-1" : "", n = cookie ? cookie.length : 0;
        var b = Buffer.alloc(12 + (name.length + 3 & ~3) + (n + 3 & ~3));
        b[0] = 0x6c; b.writeUInt16LE(11, 2); b.writeUInt16LE(name.length, 6); b.writeUInt16LE(n, 8);
        b.write(name, 12);
        if (cookie) cookie.copy(b, 12 + (name.length + 3 & ~3));
        sock.write(b);
      });
      sock.on("data", function (d) {
        if (self.open) { self.data(d); return; }
        rx = Buffer.concat([rx, d]);
        if (rx.length < 8) return;
        var total = 8 + rx.readUInt16LE(6) * 4;
        if (rx.length < total) return;
        if (rx[0] !== 1) { fail(new Error("the X server refused the connection")); return; }
        clearTimeout(t);
        self.setup(rx.subarray(0, total));
        self.sock = sock; self.open = true;
        sock.unref();
        self.data(rx.subarray(total));
        resolve();
      });
    });
  };
  X.prototype.setup = function (b) {
    this.minKey = b[34]; this.maxKey = b[35]; this.roots = [];
    var at = 40 + (b.readUInt16LE(24) + 3 & ~3) + b[29] * 8;
    for (var i = 0; i < b[28]; i++) {
      this.roots.push(b.readUInt32LE(at));
      var depths = b[at + 39];
      at += 40;
      while (depths--) at += 8 + b.readUInt16LE(at + 2) * 24;
    }
  };
  X.prototype.end = function () {
    if (!this.open) return;
    this.open = false;
    this.sock.destroy();
    this.wait.forEach(function (w) { w(null); }); this.wait.clear();
    this.onEnd();
  };
  X.prototype.data = function (d) {
    this.rx = this.rx.length ? Buffer.concat([this.rx, d]) : d;
    while (this.rx.length >= 32) {
      var type = this.rx[0] & 0x7f, size = 32 + (type === 1 || type === 35 ? this.rx.readUInt32LE(4) * 4 : 0);
      if (this.rx.length < size) return;
      var m = this.rx.subarray(0, size), seq = m.readUInt16LE(2);
      this.rx = this.rx.subarray(size);
      if (type === 0) { this.errors.set(seq, m[1]); this.answer(seq, null); }
      else if (type === 1) this.answer(seq, m);
      else try { this.onEvent(type, m); } catch (e) {}
    }
  };
  X.prototype.answer = function (seq, m) { var w = this.wait.get(seq); if (w) { this.wait.delete(seq); w(m); } };
  // -> the request's sequence number.
  X.prototype.send = function (b) { b.writeUInt16LE(b.length / 4, 2); this.sock.write(b); return this.seq = this.seq + 1 & 0xffff; };
  X.prototype.ask = function (b) {
    var self = this;
    return new Promise(function (resolve, reject) {
      if (!self.open) { reject(new Error("no X connection")); return; }
      var seq = self.send(b);
      var t = setTimeout(function () { self.wait.delete(seq); reject(new Error("the X server did not answer")); }, TIMEOUT);
      self.wait.set(seq, function (m) { clearTimeout(t); if (m) resolve(m); else reject(new Error("X error")); });
    });
  };
  function req(op, arg, size) { var b = Buffer.alloc(size); b[0] = op; b[1] = arg; return b; }

  var x = null, opening = null, map = [], have = {}, held = "", told = false, lifting = 0, before = null, began = 0, tick = null, changed = null, onKey = null;
  function code(key) {
    var want = keysym(key), found = 0;
    // The first column first: the key that gives this symbol without a modifier.
    for (var col = 0; !found && map.length && col < map[0].length; col++)
      map.forEach(function (syms, i) { if (!found && syms[col] === want) found = x.minKey + i; });
    return found;
  }
  async function readMap() {
    var n = x.maxKey - x.minKey + 1, b = req(101, 0, 8);
    b[4] = x.minKey; b[5] = n;
    var r = await x.ask(b), per = r[1];
    map = [];
    for (var i = 0; i < n; i++) { var row = []; for (var j = 0; j < per; j++) row.push(r.readUInt32LE(32 + (i * per + j) * 4)); map.push(row); }
  }
  function lost() { x = null; have = {}; letUp(); }
  function open() {
    if (x) return Promise.resolve();
    return opening = opening || (async function () {
      var c = new X(function (type, m) { event(type, m); }, function () { if (x === c) lost(); });
      try { await c.connect(); x = c; await readMap(); } catch (e) { x = null; c.end(); throw e; } finally { opening = null; }
    })();
  }
  function letUp() {
    var role = held;
    held = "";
    clearTimeout(tick);
    if (!role) return;
    if (!told) onKey(role, "down");
    onKey(role, "up");
  }
  function other(sym) { if (told && !lifting) if (sym === ESCAPE) onKey(held, "escape"); else if (sym && !modifierSym(sym)) onKey(held, "stray"); }
  // A key grab takes the focus from the app, which then has no text field to
  // write into. So the keyboard goes back at once, and the server's list of keys
  // that are down says the rest. The first repeat of the key grabs it again: the
  // app never sees one.
  function press(role) {
    var since = began = began + 1, at = Date.now();
    held = role; told = false; lifting = 0; before = null;
    x.send(req(32, 0, 8)); // UngrabKeyboard, now
    (function look() {
      x.ask(req(44, 0, 4)).then(function (r) { // QueryKeymap
        if (held !== role || since !== began) return;
        var now = Date.now(), down = [], k = have[role];
        for (var i = x.minKey; i <= x.maxKey; i++) if (r[8 + (i >> 3)] & 1 << (i & 7)) down.push(i);
        if (!told && now - at >= SETTLE) { told = true; onKey(role, "down"); }
        if (before) down.forEach(function (i) { if (i !== k.code && before.indexOf(i) < 0) other((map[i - x.minKey] || [])[0]); });
        before = down;
        // Quick write pastes with Ctrl+V soon after it hears "up", and a Meta or
        // Alt still down would make another shortcut of it: wait for them.
        if (!lifting && down.indexOf(k.code) < 0) lifting = now;
        if (lifting && (now - lifting > LIFT || !down.some(function (i) { return HELD_MODS.indexOf((map[i - x.minKey] || [])[0]) >= 0; }))) { letUp(); return; }
        tick = setTimeout(look, POLL);
      }).catch(function () { if (held === role && since === began) letUp(); });
    })();
  }
  function event(type, m) {
    var key = m[1];
    if (type === 34) { // MappingNotify: another layout, the key may be elsewhere
      if (m[4] === 2) return; // pointer
      clearTimeout(changed);
      changed = setTimeout(remap, 200);
      return;
    }
    if (type !== 2) return;
    if (held && !lifting) { if (have[held] && key !== have[held].code) other((map[key - x.minKey] || [])[0]); return; }
    letUp();
    var state = m.readUInt16LE(28) & ANY_MOD;
    var role = Object.keys(have).filter(function (r) { return have[r].code === key && have[r].mods === state; })[0];
    if (role) press(role);
  }
  async function remap() {
    var old = have;
    if (!x) return;
    try {
      await readMap();
      for (var role of Object.keys(old)) if (have[role] === old[role] && code(old[role].key) !== old[role].code) {
        var text = old[role].text;
        await give(role);
        await take(role, text);
      }
    } catch (e) {}
  }
  function grabs(k, op) {
    var seqs = [];
    x.roots.forEach(function (root) {
      LOCKS.forEach(function (lock) {
        var b = req(op, op === 34 ? k.code : 0, op === 34 ? 12 : 16);
        b.writeUInt32LE(root, 4); b.writeUInt16LE(k.mods | lock, 8);
        if (op === 33) { b[10] = k.code; b[11] = 1; b[12] = 1; } // both async
        seqs.push(x.send(b));
      });
    });
    return seqs;
  }
  // -> "" or why the key is not ours.
  async function take(role, text) {
    await open();
    var parts = text.split("+"), key = parts.pop(), k = { text: text, key: key, code: code(key), mods: parts.reduce(function (n, p) { return n | MODS[p]; }, 0) };
    if (!k.code) return "Your keyboard layout has no key for " + text;
    var c = x;
    c.errors.clear();
    var seqs = grabs(k, 33);
    await c.ask(req(43, 0, 4)); // GetInputFocus: every error has arrived by its answer
    // Every program can hold a key once; the X server does not say who has it.
    if (seqs.some(function (s) { return c.errors.has(s); })) { grabs(k, 34); return text + " is already used by another program. Remove it there or in your desktop's keyboard shortcuts, or pick another key"; }
    have[role] = k;
    return "";
  }
  async function give(role) {
    var k = have[role];
    delete have[role];
    if (held === role) letUp();
    if (k && x) { grabs(k, 34); await x.ask(req(43, 0, 4)); }
    if (x && !Object.keys(have).length) { var c = x; x = null; c.end(); }
  }
  globalThis.__cdbXKeys = Object.freeze({ take: take, give: give, listen: function (f) { onKey = f; } });
})();
