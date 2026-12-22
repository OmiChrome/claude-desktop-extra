"""prepare.py <app.asar> <unpacked dir> <out dir>: the patched Quick Write engine, its preload and an env file."""
import json, os, re, shutil, struct, sys
asar, unpacked, out = sys.argv[1:4]; pristine = sys.argv[4:] == ["pristine"]
f = open(asar, "rb"); h = struct.unpack("<4I", f.read(16)); tree = json.loads(f.read(h[3])); base = 8 + h[1]
node = tree["files"][".vite"]["files"]["build"]["files"]
def read(n): v = node[n]; f.seek(base + int(v["offset"])); return f.read(v["size"]).decode("utf8", "replace")
hits = [n for n in node if re.fullmatch(r"index\.chunk-[\w-]+\.js", n) and "initSableOtterLinux=" in read(n)]
assert len(hits) == 1, hits
src = read(hits[0]); assert ("__cdbQuickWrite" in src) != pristine, "wrong engine chunk"
assert sum("__CDB_QUICK_WRITE_WAYLAND__" in read(n) for n in node if n.startswith("index") and n.endswith(".js") and "size" in node[n]) == (not pristine)
os.makedirs(out + "/.vite/build", exist_ok=True)
open(out + "/engine.js", "w").write(src)
hud = re.search(r'="(computerUse\w+\.js)"', src).group(1); open(out + "/.vite/build/" + hud, "w").write(read(hud))
main = re.search(r'let \w+=(?:globalThis\.__cdbQuickWrite\.native\()?(\w+)\.\w+\(\)\)?,\w+=\w+\?\.sableOtterPaste', src).group(1)
init = re.search(r'(\w+)\.initSableOtter\(', src).group(1)
req = lambda v: re.search(r'[ ,]' + v + r'=require\("(\./index\.chunk-[\w-]+\.js)"\)', src).group(1)
native = next(os.path.join(d, n) for d, _, fs in os.walk(unpacked) for n in fs if n == "claude-native-binding.node")
print(f"export ENGINE={out}/engine.js MAIN_CHUNK={req(main)} INIT_CHUNK={req(init)} NATIVE={native}")
