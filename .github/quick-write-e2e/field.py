# small native-Wayland text field; reports what is typed into it. Never touches other windows.
import gi,sys,os
os.environ.setdefault('GDK_BACKEND','wayland')
gi.require_version('Gtk','3.0')
from gi.repository import Gtk,Gdk,GLib
w=Gtk.Window(title='Quick Write test (closes itself)'); w.set_default_size(420,90); e=Gtk.Entry(); w.add(e)
w.show_all(); w.present(); print('display',type(Gdk.Display.get_default()).__name__,flush=True)
GLib.timeout_add(500,lambda:(print('active',w.is_active(),'text',repr(e.get_text()),flush=True),True)[1])
GLib.timeout_add(int(sys.argv[1]),Gtk.main_quit); Gtk.main(); print('FINAL',repr(e.get_text()))
