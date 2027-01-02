/**
 * Web Share Target Level 2 handler for POST /share (multipart/form-data).
 * Loaded via Workbox `importScripts` so OpenTWQR can receive shared QR images
 * as well as text/URLs from Android's system share sheet completely offline.
 */
const SHARE_CACHE_NAME = 'opentwqr-share-target';

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.pathname !== '/share' || event.request.method !== 'POST') return;

  event.respondWith(
    (async () => {
      try {
        const formData = await event.request.formData();
        const imageFile = formData.get('image');

        if (imageFile instanceof File && imageFile.size > 0) {
          const cache = await caches.open(SHARE_CACHE_NAME);
          const key = `/__shared-image/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          await cache.put(
            key,
            new Response(imageFile, {
              headers: { 'Content-Type': imageFile.type || 'image/png' },
            }),
          );
          return Response.redirect(`/share?imageKey=${encodeURIComponent(key)}`, 303);
        }

        const params = new URLSearchParams();
        for (const field of ['text', 'url', 'title']) {
          const val = formData.get(field);
          if (typeof val === 'string' && val.trim()) {
            params.set(field, val);
          }
        }
        const qs = params.toString();
        return Response.redirect(qs ? `/share?${qs}` : '/', 303);
      } catch {
        return Response.redirect('/', 303);
      }
    })(),
  );
});
