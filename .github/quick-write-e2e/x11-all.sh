#!/bin/bash
# runs in the Arch container of quick-write-x11.yml
pacman -Syu --noconfirm xorg-server xf86-video-dummy xf86-input-evdev openbox gtk3 python-gobject nodejs npm xorg-setxkbmap libxtst nss alsa-lib konsole ttf-dejavu mesa libpipewire dbus at-spi2-core imagemagick wl-clipboard glib2 >/dev/null || exit 1
export REPO=/w OUT=/w/result FIFO=/tmp/keys D=/w/.github/quick-write-e2e; mkdir -p $OUT /tmp/e; mkfifo $FIFO; chmod -R a+rwX /w; chmod a+rw $FIFO
{ (cd /tmp/e && echo '{}' > package.json && npm i electron@45 >/dev/null 2>&1; npx install-electron >/dev/null 2>&1); export ELECTRON=/tmp/e/node_modules/electron/dist/electron; ls $ELECTRON || exit 1; }
before=$(ls /dev/input 2>/dev/null); python3 $D/uinput.py $FIFO & sleep 2
EV=$(for e in /sys/class/input/event*; do grep -qx cdb-test-keyboard $e/device/name && echo /dev/input/$(basename $e); done | head -1); echo "keyboard: $EV"; [ -n "$EV" ] || exit 1
[ -e "$EV" ] || { mkdir -p /dev/input; mknod $EV c $(tr : ' ' < /sys/class/input/$(basename $EV)/dev); }
sed "s#@EVENT@#$EV#" $D/xorg.conf > /tmp/xorg.conf
Xorg :77 -config /tmp/xorg.conf -noreset -ac -novtswitch -sharevts -logfile $OUT/xorg.log >/dev/null 2>&1 & sleep 3
useradd -m t; bad=0
[ -n "$PROBE" ] && { export DISPLAY=:77; setxkbmap -rules evdev -model pc105 -layout us; node $D/x11probe.js; exit $?; }
P=$(dirname $(find /w/pristine -name app.asar | head -1)); tar -xzf /w/t/*.tar.gz -C /w/t; N=$(dirname $(find /w/t -name app.asar | head -1)); chmod -R a+rwX /w
for ENG in ${ENGS:-upstream patched}; do
  [ $ENG = upstream ] && { R=$P; X=pristine; export PRISTINE=1; } || { R=$N; X=; unset PRISTINE; }
  eval "$(python3 -I $D/prepare.py $R/app.asar $R/app.asar.unpacked $D $X)"; chmod -R a+rwX $D; export X11_BRIDGE_BIN=$N/x11-bridge
  for SC in dictate twice escape konsole shortcut; do
    export SC ENG; H=$(mktemp -d /tmp/h.XXXX); mkdir $H/run; chown -R t $H; chmod 700 $H/run
    runuser -u t -- env HOME=$H XDG_RUNTIME_DIR=$H/run timeout 40 dbus-run-session -- bash $D/x11-case.sh 2>/dev/null; rm -f $OUT/clip
    echo "== $ENG $SC"; cat $OUT/$SC-$ENG.log | cut -c1-240
  done
done
if [ -z "$ENGS" ]; then
echo "=== compare"
norm() { grep -oE '"outcome":"[a-z_]+"|"cancelReason":"[a-z]+"|"insertMethod":"[a-z]+"|^clip:.*|^FINAL.*' $1; }
for SC in dictate twice escape konsole shortcut; do
  a=$(norm $OUT/$SC-upstream.log); b=$(norm $OUT/$SC-patched.log)
  if [ "$a" = "$b" ] && [ -n "$a" ]; then echo "SAME $SC: $(echo $b)"; else echo "DIFF $SC: upstream [$(echo $a)] patched [$(echo $b)]"; bad=1; fi
done
grep -q "FINAL 'Hello from Quick Write'" $OUT/dictate-patched.log || { echo "patched engine did not type on X11"; bad=1; }
fi
# keys of the user's own: Xorg, openbox, a hardware keyboard, the real native module
for SC in own own-late own-escape own-talk own-live own-stray; do
  export SC ENG=patched; H=$(mktemp -d /tmp/h.XXXX); mkdir $H/run; chown -R t $H; chmod 700 $H/run
  runuser -u t -- env HOME=$H XDG_RUNTIME_DIR=$H/run timeout 40 dbus-run-session -- bash $D/x11-case.sh 2>/dev/null; rm -f $OUT/clip
  echo "== $SC"; cat $OUT/$SC-patched.log | cut -c1-240
done
want() { grep -qE -- "$2" $OUT/$1-patched.log || { echo "MISSING $1: $2"; bad=1; }; }
want own "FINAL 'Hello from Quick Write Hello from Quick Write'"; want own 'clip: users old clipboard'
want own-late "FINAL 'Hello from Quick Write'"
want own-escape '"outcome":"cancelled"'; want own-escape "FINAL 'Hello from Quick Write'"
want own-talk 'hold tell true'; want own-talk 'hold tell false'; want own-talk "FINAL 'Hello from Quick Write'"
want own-live "setKey dictate=F9 -> ..$"; want own-live "FINAL 'Hello from Quick Write'"
want own-stray "FINAL ''"; grep -q '"inserted"' $OUT/own-stray-patched.log && bad=1
export DISPLAY=:77; setxkbmap -rules evdev -model pc105 -layout us; node $D/x11probe.js || bad=1
exit $bad
