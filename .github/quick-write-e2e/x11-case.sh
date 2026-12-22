#!/bin/bash
# one scenario on a plain Xorg + openbox session; the keys come from a uinput keyboard ($FIFO)
cd "$REPO/.github/quick-write-e2e"; unset WAYLAND_DISPLAY
export DISPLAY=:77 XDG_SESSION_TYPE=x11 XDG_CURRENT_DESKTOP=openbox GDK_BACKEND=x11 QT_QPA_PLATFORM=xcb LIBGL_ALWAYS_SOFTWARE=1
openbox >/dev/null 2>&1 & sleep 1
gdbus call --session -d org.a11y.Bus -o /org/a11y/bus -m org.a11y.Bus.GetAddress >/dev/null
/usr/lib/at-spi2-registryd >/dev/null 2>&1 & sleep 1   # normally started by systemd
timeout 25 python3 clip.py set 'users old clipboard' >/dev/null 2>&1 &
F=$OUT/$SC-$ENG.field; L=$OUT/$SC-$ENG.log; : > "$F"; K="97:1.8"; field() { timeout 16 python3 field.py 10500 > "$F" 2>&1 & }
case $SC in
  dictate) field;;
  konsole) timeout 12 konsole >/dev/null 2>&1 &;;
  escape) field; K="+97 wait:1.2 +1 -1 wait:0.5 -97 wait:0.3 97:1.7";;
  shortcut) field; K="+97 wait:0.2 +46 -46 wait:1.2 -97";;
  twice) field; K="97:1.7 wait:0.8 97:1.7";;
  own) field; export QWKEYS='{"dictate":"Ctrl+Space"}'; K="+29 +57 wait:1.7 -57 -29 wait:0.8 +29 +57 wait:1.7 -29 wait:0.2 -57";;
  own-escape) field; export QWKEYS='{"dictate":"Ctrl+Space"}'; K="+29 +57 wait:1.2 +1 -1 wait:0.5 -57 -29 wait:0.3 +29 +57 wait:1.7 -57 -29";;
  own-talk) field; export QWKEYS='{"talk":"Ctrl+Shift+Space"}'; K="+29 +42 +57 wait:0.8 -57 -42 -29 wait:0.5 97:1.7";;
  own-live) field; export SETKEY='[["dictate","F9"]]'; K="97:1.2 wait:0.4 67:1.7";;
  own-late) field; export QWKEYS='{"dictate":"Meta+Space"}'; K="+125 +57 wait:1.7 -57 wait:1.2 -125";;
  own-stray) field; export QWKEYS='{"dictate":"Ctrl+Space"}'; K="+29 +57 wait:0.2 +46 -46 wait:1.2 -57 -29";;
esac
(sleep 3; echo "$K" > "$FIFO") &
(sleep 6; import -window root "$OUT/$SC-$ENG.png" 2>/dev/null) &
(sleep 9.5; timeout 3 python3 clip.py get > "$OUT/clip" 2>/dev/null) &   # before the app, its owner, exits
MS=10000 timeout 16 $ELECTRON . --no-sandbox --disable-gpu --ozone-platform=x11 --user-data-dir="$HOME/ud" 2>&1 | grep -v 'ERROR:' > "$L"
cat "$OUT/clip" >> "$L"; sleep 1.2; tail -1 "$F" >> "$L"
