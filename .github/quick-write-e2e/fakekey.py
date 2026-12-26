"""Press keys in a test KWin through org_kde_kwin_fake_input: fakekey.py code:hold_s ... (needs KWIN_WAYLAND_NO_PERMISSION_CHECKS=1)"""
import os, socket, struct, sys, time
s = socket.socket(socket.AF_UNIX); s.connect(os.path.join(os.environ["XDG_RUNTIME_DIR"], os.environ["WAYLAND_DISPLAY"]))
def st(v): b = v.encode() + b"\0"; return struct.pack("<I", len(b)) + b + b"\0" * (-len(b) % 4)
def req(o, op, body=b""): s.sendall(struct.pack("<II", o, (8 + len(body)) << 16 | op) + body)
req(1, 1, struct.pack("<I", 2)); req(1, 0, struct.pack("<I", 3))          # get_registry, sync
buf = b""; name = None; done = False
while not done:
    buf += s.recv(65536)
    while len(buf) >= 8:
        o, w = struct.unpack("<II", buf[:8]); n = w >> 16
        if len(buf) < n: break
        m, buf = buf[8:n], buf[n:]
        if o == 2 and w & 0xffff == 0:
            g, l = struct.unpack("<II", m[:8])
            if m[8:8 + l - 1] == b"org_kde_kwin_fake_input": name = g
        elif o == 3: done = True
if name is None: sys.exit("no org_kde_kwin_fake_input")
req(2, 0, struct.pack("<I", name) + st("org_kde_kwin_fake_input") + struct.pack("<II", 4, 4))
req(4, 0, st("test") + st("test"))
time.sleep(.2)
for a in sys.argv[1:]:
    if a[0] in "+-":
        req(4, 10, struct.pack("<II", int(a[1:]), int(a[0] == "+"))); time.sleep(.05); continue
    code, hold = a.split(":")
    if code == "wait": time.sleep(float(hold)); continue
    req(4, 10, struct.pack("<II", int(code), 1)); time.sleep(float(hold)); req(4, 10, struct.pack("<II", int(code), 0)); time.sleep(.3)
