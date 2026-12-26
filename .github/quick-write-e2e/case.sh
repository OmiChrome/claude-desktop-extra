#!/bin/bash
# one scenario inside the isolated KWin; expects REPO NATIVE ENGINE MAIN_CHUNK INIT_CHUNK ELECTRON SC
cd "$REPO/.github/quick-write-e2e"; printf 'users old clipboard' | wl-copy; export NO_AT_BRIDGE=1
R=$(dirname "$X11_BRIDGE_BIN"); export KWIN_PORTAL_BRIDGE_BIN=$R/kwin-portal-bridge
F=$OUT/$SC.field; : > "$F"; K="97:1.8"; field() { timeout 15 python3 field.py 9500 > "$F" 2>&1 & }
case $SC in
  wayland) field;;
  konsole) timeout 11 konsole >/dev/null 2>&1 &;;
  escape) field; K="+97 wait:1.2 +1 -1 wait:0.5 -97 wait:0.3 97:1.7";;
  shortcut) field; K="+97 wait:0.2 +46 -46 wait:1.2 -97";;
  twice) field; K="97:1.7 wait:0.8 97:1.7";;
  switch) field; (sleep 4.6; timeout 4 kwrite >/dev/null 2>&1) & K="97:2.6";;
  f8) field; export QWKEYS='{"dictate":"f8"}'; K="66:1.7";;
  chord) field; export QWKEYS='{"dictate":"ctrl+space"}'; K="+29 +57 wait:1.6 -57 -29 wait:0.8 +29 +57 wait:1.6 -29 wait:0.2 -57";;
  chord-rightctrl) field; export QWKEYS='{"dictate":"ctrl+space"}'; K="+97 +57 wait:1.6 -57 -97";;
  chord-early) field; export QWKEYS='{"dictate":"ctrl+space"}'; K="+29 +57 wait:1.6 -29 wait:1.2 -57";;
  chord-ctrl-alt-a) field; export QWKEYS='{"dictate":"ctrl+alt+a"}'; K="+29 +56 +30 wait:1.7 -30 -56 -29";;
  chord-super) field; export QWKEYS='{"dictate":"super+space"}'; K="+125 +57 wait:1.7 -57 -125";;
  chord-talk) field; export QWKEYS='{"talk":"ctrl+shift+space","card":"ctrl+alt+a"}'; K="+29 +42 +57 wait:0.9 -57 -42 -29 wait:0.6 97:1.7";;
  chord-escape) field; export QWKEYS='{"dictate":"ctrl+space"}'; K="+29 +57 wait:1.2 +1 -1 wait:0.5 -57 -29";;
  chord-super-escape) field; export QWKEYS='{"dictate":"super+space"}'; K="+125 +57 wait:1.2 +1 -1 wait:0.5 -57 -125";;
  chord-escapes) export QWKEYS='{"dictate":"ctrl+space"}' MS=50000 TO=56; K=""; for i in $(seq 12); do K="$K +29 +57 wait:$(( i % 3 + 1 )).$(( i % 7 )) +1 -1 wait:0.3 -57 -29 wait:0.6"; done;;
  chord-letter) field; export QWKEYS='{"dictate":"ctrl+space"}'; K="+29 +57 wait:1.2 +48 -48 wait:0.5 -57 -29";;
  chord-live) field; export SETKEY='{"dictate":"ctrl+space"}'; K="+29 +57 wait:1.7 -57 -29";;
  chord-taken) field; export QWKEYS='{"dictate":"ctrl+space"}'; K="97:0.1"
    busctl --user call org.kde.kglobalaccel /kglobalaccel org.kde.KGlobalAccel doRegister as 4 other go Other Go >/dev/null
    busctl --user call org.kde.kglobalaccel /kglobalaccel org.kde.KGlobalAccel setShortcutKeys "asa(ai)u" 4 other go Other Go 1 4 67108896 0 0 0 6 >/dev/null;;
  chord-kill) field; export QWKEYS='{"dictate":"ctrl+space"}' DIE=4000; K="+29 +57 wait:1.7 -57 -29";;
esac
(sleep 2.5; python3 fakekey.py $K) &
# opt-in: the screenshot takes the virtual KWin down on a runner without a GPU
[ -n "$SHOT" ] && (sleep 4.9; timeout 4 spectacle -b -n -f -o "$OUT/bar.png" >/dev/null 2>&1) &
MS=${MS:-8500} timeout ${TO:-14} $ELECTRON . --no-sandbox --disable-gpu --ozone-platform=wayland --user-data-dir="$HOME/ud" 2>&1 | grep -v 'ERROR:' > "$OUT/$SC.log"
echo "clip: $(timeout 2 wl-paste -n)" >> "$OUT/$SC.log"; sleep 2.2; tail -1 "$F" >> "$OUT/$SC.log"; echo "copied $(grep -c '"outcome":"copied"' "$OUT/$SC.log") cancelled $(grep -c '"outcome":"cancelled"' "$OUT/$SC.log")" >> "$OUT/$SC.log"
busctl --user call org.kde.kglobalaccel /kglobalaccel org.kde.KGlobalAccel globalShortcutsByKey '(ai)(i)' 4 67108896 0 0 0 0 | sed 's/^/owner of Ctrl+Space: /' >> "$OUT/$SC.log"
