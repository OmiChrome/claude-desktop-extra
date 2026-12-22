"""A virtual hardware keyboard. uinput.py <fifo>: reads lines of steps, +code -code wait:s code:hold_s"""
import fcntl, os, struct, sys, time
f = os.open("/dev/uinput", os.O_WRONLY); io = lambda r, v: fcntl.ioctl(f, r, v)
io(0x40045564, 1); io(0x40045564, 0x14)                         # EV_KEY, EV_REP
for k in range(1, 128): io(0x40045565, k)
os.write(f, struct.pack("<80sHHHHI", b"cdb-test-keyboard", 3, 1, 1, 1, 0) + b"\0" * 1024); io(0x5501, 0)
def key(c, v): os.write(f, struct.pack("<qqHHiqqHHi", 0, 0, 1, c, v, 0, 0, 0, 0, 0))
print("ready", flush=True)
while True:
    with open(sys.argv[1]) as p: steps = p.read().split()
    for a in steps:
        if a[0] in "+-": key(int(a[1:]), int(a[0] == "+")); time.sleep(.05); continue
        c, h = a.split(":")
        if c == "wait": time.sleep(float(h)); continue
        key(int(c), 1); time.sleep(float(h)); key(int(c), 0); time.sleep(.3)
