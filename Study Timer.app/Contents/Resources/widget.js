// Study Timer window (JavaScript for Automation). One window, two modes:
//   desktop - widget-sized, sits on the wallpaper under your other windows
//   float   - bigger, stays on top; closing it goes back to the desktop (timer keeps running)
ObjC.import('Cocoa');
ObjC.import('WebKit');
ObjC.import('CoreGraphics');

// default desktop spot, as fractions of the screen (drag the widget to change it)
const SPOT = { x: 0.10, y: 0.11 };
const MODES = {
  desktop: { w: 164, h: 164, level: -2147483602, behavior: 1 | 16 | 64, save: 'StudyTimerDesktop' },
  float:   { w: 230, h: 190, level: 3,           behavior: 1,           save: 'StudyTimerFloat' }
};

// centre of the top-left small system widget, so the first launch lands on top of it
function smallWidgetSpot() {
  try {
    const windows = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(1, 0)));
    const small = windows.filter(w => w.kCGWindowOwnerName === 'Notification Center')
      .map(w => w.kCGWindowBounds)
      .filter(b => b.Width >= 140 && b.Width <= 200 && Math.abs(b.Width - b.Height) < 10)
      .sort((a, b) => a.Y - b.Y || a.X - b.X);
    console.log('widgets ' + JSON.stringify(small));
    return small.length ? { x: small[0].X + small[0].Width / 2, y: small[0].Y + small[0].Height / 2 } : null;
  } catch (e) { console.log('widgets error ' + e); return null; }
}

function run(argv) {
  const app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyRegular);

  // keep the timer and dings running while the display is off (screen may sleep, Mac won't)
  const activity = $.NSProcessInfo.processInfo.beginActivityWithOptionsReason(0x00FFFFFF, $('Study timer'));

  let win, mode = null;

  function setMode(next) {
    const m = MODES[next];
    if (mode !== next) {
      mode = null; // don't save positions while moving
      const screen = $.NSScreen.screens.objectAtIndex(0).frame.size;
      let left, top;
      if (win.setFrameUsingName($(m.save))) {
        left = win.frame.origin.x;
        top = win.frame.origin.y + win.frame.size.height;
      } else if (next === 'desktop') {
        const spot = smallWidgetSpot();
        left = spot ? spot.x - m.w / 2 : screen.width * SPOT.x;
        top = screen.height - (spot ? spot.y - m.h / 2 : screen.height * SPOT.y);
      } else {
        left = (screen.width - m.w) / 2;
        top = (screen.height + m.h) / 2;
      }
      win.setFrameDisplay($.NSMakeRect(left, top - m.h, m.w, m.h), true);
      win.level = m.level;
      win.collectionBehavior = m.behavior;
      win.standardWindowButton(0).hidden = next === 'desktop';
      mode = next;
    }
    win.makeKeyAndOrderFront(null);
    if (next === 'float') app.activateIgnoringOtherApps(true);
  }

  ObjC.registerSubclass({
    name: 'StudyTimerDelegate',
    protocols: ['NSWindowDelegate', 'WKScriptMessageHandler', 'NSApplicationDelegate'],
    methods: {
      'windowShouldClose:': { types: ['bool', ['id']], implementation: function () { setMode('desktop'); return false; } },
      'windowDidMove:': { types: ['void', ['id']], implementation: function () { if (mode) win.saveFrameUsingName($(MODES[mode].save)); } },
      'userContentController:didReceiveScriptMessage:': { types: ['void', ['id', 'id']], implementation: function () { setMode('float'); } },
      'applicationShouldHandleReopen:hasVisibleWindows:': { types: ['bool', ['id', 'bool']], implementation: function () { setMode('float'); return false; } }
    }
  });
  const delegate = $.StudyTimerDelegate.alloc.init;

  const frame = $.NSMakeRect(0, 0, MODES.desktop.w, MODES.desktop.h);
  const style = $.NSWindowStyleMaskTitled | $.NSWindowStyleMaskClosable | $.NSWindowStyleMaskFullSizeContentView;
  win = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer(frame, style, $.NSBackingStoreBuffered, false);
  win.title = $('Study Timer');
  win.titlebarAppearsTransparent = true;
  win.titleVisibility = 1; // hidden
  win.backgroundColor = $.NSColor.colorWithSRGBRedGreenBlueAlpha(35 / 255, 58 / 255, 102 / 255, 1);
  win.standardWindowButton(1).hidden = true;
  win.standardWindowButton(2).hidden = true;

  const config = $.WKWebViewConfiguration.alloc.init;
  config.userContentController.addScriptMessageHandlerName(delegate, $('widget'));
  const web = $.WKWebView.alloc.initWithFrameConfiguration(frame, config);
  const url = $.NSURL.fileURLWithPath($(argv[0]));
  web.loadFileURLAllowingReadAccessToURL(url, url.URLByDeletingLastPathComponent);
  win.contentView = web;
  win.delegate = delegate;
  app.delegate = delegate;

  // menu: Cmd+W sends the window back to the desktop, Cmd+Q quits
  const bar = $.NSMenu.alloc.init;
  const item = $.NSMenuItem.alloc.init;
  const menu = $.NSMenu.alloc.init;
  menu.addItemWithTitleActionKeyEquivalent($('Back to Desktop'), 'performClose:', $('w'));
  menu.addItemWithTitleActionKeyEquivalent($('Quit Study Timer'), 'terminate:', $('q'));
  item.submenu = menu;
  bar.addItem(item);
  app.mainMenu = bar;

  setMode('desktop');
  console.log('frame ' + JSON.stringify(win.frame) + ' visible=' + win.isVisible);
  app.activateIgnoringOtherApps(true);
  app.run;
}
