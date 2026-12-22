# X11 clipboard for the test: clip.py set <text> (serves it until killed) | clip.py get
import gi, sys
gi.require_version('Gtk', '3.0')
from gi.repository import Gtk, Gdk
c = Gtk.Clipboard.get(Gdk.SELECTION_CLIPBOARD)
if sys.argv[1] == 'set': c.set_text(sys.argv[2], -1); Gtk.main()
else: print('clip:', c.wait_for_text())
