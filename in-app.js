// Whether these scripts run inside the app on a phone (spec docs/specs/ios-app.md, IOS-R50). The app puts DCFRAME_APP there before any script of its drawing page runs, dcviet.Mobile/hinh/main.js; on the web it is not there.
// Only account.js asks: the app passes on one request and one answer at a time.
export const inApp = globalThis.DCFRAME_APP ?? null;
