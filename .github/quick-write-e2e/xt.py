import ctypes,sys,time
X=ctypes.CDLL("libX11.so.6");T=ctypes.CDLL("libXtst.so.6");X.XOpenDisplay.restype=ctypes.c_void_p;d=ctypes.c_void_p(X.XOpenDisplay(None))
for a in sys.argv[1:]:
    X.XFlush(d)
    if a[0]=="g": X.XkbLockGroup(d,0x100,int(a[1:])); X.XSync(d,0); continue
    if a[0]=="w": time.sleep(int(a[1:])/1000); continue
    T.XTestFakeKeyEvent(d,int(a[1:]),a[0]=="+",0);X.XSync(d,0);time.sleep(.02)
time.sleep(.1)
