// Meta (Facebook) Pixel for VentrixHire.
// The pixel ID is public, so it lives in the Vercel env var VITE_META_PIXEL_ID.
// With no ID set, every function here does nothing.

const PIXEL_ID = String(import.meta.env.VITE_META_PIXEL_ID || "").trim();
let started = false;

function start() {
  if (started || !PIXEL_ID || typeof window === "undefined") return started;
  started = true;

  /* Meta's standard loader */
  /* eslint-disable */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = true;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  /* eslint-enable */

  window.fbq("init", PIXEL_ID);
  return true;
}

export function trackPageView() {
  if (start()) window.fbq("track", "PageView");
}

export function trackEvent(name, params) {
  if (start()) window.fbq("track", name, params || {});
}
