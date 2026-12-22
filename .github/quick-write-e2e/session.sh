#!/bin/bash
# session.sh <script> : run a script inside an isolated virtual KWin
export HOME=$(mktemp -d /tmp/vh.XXXX) XDG_RUNTIME_DIR=$(mktemp -d /tmp/vr.XXXX); chmod 700 $XDG_RUNTIME_DIR
unset WAYLAND_DISPLAY DISPLAY XAUTHORITY DBUS_SESSION_BUS_ADDRESS XDG_CONFIG_HOME XDG_STATE_HOME XDG_CACHE_HOME
mkdir -p $HOME/.config; printf '[Xwayland]\nXwaylandEisNoPrompt=true\n' > $HOME/.config/kwinrc
export XDG_SESSION_TYPE=wayland XDG_CURRENT_DESKTOP=KDE KDE_SESSION_VERSION=6 KWIN_WAYLAND_NO_PERMISSION_CHECKS=1 QT_LOGGING_RULES="kwin_scripting.debug=true;js.debug=true" LIBGL_ALWAYS_SOFTWARE=1
timeout ${LIMIT:-45} dbus-run-session -- kwin_wayland --virtual --width 1280 --height 720 --xwayland --no-lockscreen --no-global-shortcuts --socket wl-cdb --exit-with-session "$1" 2>$HOME/kwin.log
grep -E 'CDB|cdb-quick|js:' $HOME/kwin.log | head -${KL:-20}; rm -rf $HOME $XDG_RUNTIME_DIR
