#!/bin/bash
# one scenario inside the isolated KWin; expects REPO NATIVE ENGINE MAIN_CHUNK INIT_CHUNK ELECTRON SC
cd "$REPO/.github/quick-write-e2e"; printf 'users old clipboard' | wl-copy; export NO_AT_BRIDGE=1
F=$OUT/$SC.field; : > "$F"; K="97:1.8"; field() { timeout 15 python3 field.py 9500 > "$F" 2>&1 & }
case $SC in
  wayland) field;;
  konsole) timeout 11 konsole >/dev/null 2>&1 &;;
  escape) field; K="+97 wait:1.2 +1 -1 wait:0.5 -97 wait:0.3 97:1.7";;
  shortcut) field; K="+97 wait:0.2 +46 -46 wait:1.2 -97";;
  twice) field; K="97:1.7 wait:0.8 97:1.7";;
  switch) field; (sleep 4.6; timeout 4 kwrite >/dev/null 2>&1) & K="97:2.6";;
esac
(sleep 2.5; python3 fakekey.py $K) &
# opt-in: the screenshot takes the virtual KWin down on a runner without a GPU
[ -n "$SHOT" ] && (sleep 4.9; timeout 4 spectacle -b -n -f -o "$OUT/bar.png" >/dev/null 2>&1) &
MS=8500 timeout 14 $ELECTRON . --no-sandbox --disable-gpu --ozone-platform=wayland --user-data-dir="$HOME/ud" 2>&1 | grep -v 'ERROR:' > "$OUT/$SC.log"
echo "clip: $(timeout 2 wl-paste -n)" >> "$OUT/$SC.log"; sleep 1.2; tail -1 "$F" >> "$OUT/$SC.log"
