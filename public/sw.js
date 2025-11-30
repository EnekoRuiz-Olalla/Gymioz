// Minimal service worker for PWA installability
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Optional: network-first for navigation fallback
self.addEventListener("fetch", () => {
  // No-op caching; extend later if needed
});
