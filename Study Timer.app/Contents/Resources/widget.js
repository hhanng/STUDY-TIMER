// Small always-on-top window that shows index.html (JavaScript for Automation).
ObjC.import('Cocoa');
ObjC.import('WebKit');

function run(argv) {
  const app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyRegular);

  // keep the timer and dings running while the display is off (screen may sleep, Mac won't)
  const activity = $.NSProcessInfo.processInfo.beginActivityWithOptionsReason(0x00FFFFFF, $('Study timer'));

  ObjC.registerSubclass({
    name: 'StudyTimerDelegate',
    protocols: ['NSWindowDelegate'],
    methods: {
      'windowWillClose:': { types: ['void', ['id']], implementation: function () { $.NSApp.terminate(null); } }
    }
  });

  const frame = $.NSMakeRect(0, 0, 420, 340);
  const style = $.NSWindowStyleMaskTitled | $.NSWindowStyleMaskClosable |
                $.NSWindowStyleMaskMiniaturizable | $.NSWindowStyleMaskResizable;
  const win = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer(frame, style, $.NSBackingStoreBuffered, false);
  win.title = $('Study Timer');
  win.titlebarAppearsTransparent = true;
  win.titleVisibility = 1; // hidden
  win.backgroundColor = $.NSColor.colorWithSRGBRedGreenBlueAlpha(35 / 255, 58 / 255, 102 / 255, 1);
  win.contentMinSize = $.NSMakeSize(360, 300);
  win.level = 3;              // float above other windows
  win.collectionBehavior = 1; // show on every desktop Space

  const web = $.WKWebView.alloc.initWithFrameConfiguration(frame, $.WKWebViewConfiguration.alloc.init);
  const url = $.NSURL.fileURLWithPath($(argv[0]));
  web.loadFileURLAllowingReadAccessToURL(url, url.URLByDeletingLastPathComponent);
  win.contentView = web;

  const delegate = $.StudyTimerDelegate.alloc.init;
  win.delegate = delegate;

  // menu, so Cmd+Q works
  const bar = $.NSMenu.alloc.init;
  const item = $.NSMenuItem.alloc.init;
  const menu = $.NSMenu.alloc.init;
  menu.addItemWithTitleActionKeyEquivalent($('Quit Study Timer'), 'terminate:', $('q'));
  item.submenu = menu;
  bar.addItem(item);
  app.mainMenu = bar;

  win.center;
  win.setFrameAutosaveName($('StudyTimerWindow')); // remember where you put it
  win.makeKeyAndOrderFront(null);
  app.activateIgnoringOtherApps(true);
  app.run;
}
