import { auth, getDocument } from './auth.js';
import { readAsset } from './asset.js';
// Produced from the two deployment contracts. Only the two sites opt in.
import { isProtected } from './routes.js';
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function deliver(request, url) {
  const path = decodeURIComponent(url.pathname);
  // Browser relative links require the trailing slash of directory URLs.
  if (request.mode === 'navigate' && !path.endsWith('/') && !path.split('/').pop().includes('.')) {
    url.pathname += '/';
    return Response.redirect(url.href, 302);
  }
  await auth.authStateReady();
  const answer = auth.currentUser
    ? await readAsset(request, url, getDocument)
    : new Response(null, { status: 401 });
  if ([401, 403].includes(answer.status) && request.mode === 'navigate') {
    const shell = await fetch('/espace-membre/verrou.html', { cache: 'no-store' });
    return new Response(shell.body, {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (answer.headers.has('Content-Type'))
    headers.set('Content-Type', answer.headers.get('Content-Type'));
  return new Response(answer.body, { status: answer.status, headers });
}
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (
    url.origin !== self.location.origin ||
    !['GET', 'HEAD'].includes(event.request.method) ||
    !isProtected(url.pathname)
  )
    return;
  event.respondWith(
    deliver(event.request, url).catch(
      () =>
        new Response('Le service membre est momentanément indisponible.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
        }),
    ),
  );
});
