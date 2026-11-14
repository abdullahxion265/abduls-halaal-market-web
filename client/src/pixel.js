// Meta (Facebook) Pixel. Does nothing unless VITE_META_PIXEL_ID is set at build time.
const ID = import.meta.env.VITE_META_PIXEL_ID;

export function initPixel() {
  if (!ID || window.fbq) return;
  const n = (window.fbq = function () {
    n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
  });
  n.queue = [];
  n.loaded = true;
  n.version = '2.0';
  n.push = n;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(s);
  window.fbq('init', ID);
}

export const track = (event, data) => {
  if (ID && window.fbq) window.fbq('track', event, data);
};
