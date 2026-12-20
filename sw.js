'use strict';

const version = '0.7.2.2';
const scope = new URL(self.registration.scope);
const cachePrefix = 'kalkulator-spin:' + scope.href + ':';
const cacheName = cachePrefix + version;
const pageUrl = new URL('index.html?v=' + version, scope).href;
const assets = [
  'css/style.css',
  'vendor/pdfmake/pdfmake.min.js',
  'vendor/pdfmake/vfs_fonts.js',
  'vendor/exceljs/exceljs.min.js',
  'vendor/firebase/auth.min.js',
  'js/account.js',
  'js/scoring.js',
  'js/settings.js',
  'js/session.js',
  'js/workspace.js',
  'js/ranking.js',
  'js/archive.js',
  'js/ranking-export.js',
  'js/archive-view.js',
  'js/ranking-view.js',
  'js/app.js',
  'js/pwa.js',
].map(path => new URL(path + '?v=' + version, scope).href);
assets.push(
  new URL('manifest.webmanifest?v=' + version, scope).href,
  new URL('icons/icon-180.png', scope).href,
  new URL('icons/icon-192.png', scope).href,
  new URL('icons/icon-512.png', scope).href,
);
const assetUrls = new Set(assets);
let preparation;

async function prepareOffline() {
  const cache = await caches.open(cacheName);
  const page = await fetch(pageUrl, {cache: 'reload'});
  const html = page.ok ? await page.clone().text() : '';
  if (!html.includes('<meta name="application-version" content="' + version + '">')) {
    throw new Error('The published HTML does not match the service worker version.');
  }
  await cache.addAll(assets.map(url => new Request(url, {cache: 'reload'})));
  await cache.put(pageUrl, page);
}

function prepare() {
  if (!preparation) {
    preparation = prepareOffline().finally(() => { preparation = undefined; });
  }
  return preparation;
}

async function offlineReady() {
  const cache = await caches.open(cacheName);
  const responses = await Promise.all([pageUrl, ...assets].map(url => cache.match(url)));
  return responses.every(Boolean);
}

self.addEventListener('install', event => {
  event.waitUntil(prepare());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin) return;
  const navigation = request.mode === 'navigate'
    && (url.pathname === scope.pathname || url.pathname === new URL('index.html', scope).pathname);
  if (!navigation && !assetUrls.has(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(navigation ? pageUrl : url.href);
    return cached || fetch(request);
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type !== 'offline-status' || !event.ports[0]) return;
  event.waitUntil((async () => {
    let ready = false;
    try {
      if (!await offlineReady()) await prepare();
      ready = await offlineReady();
    } catch {
      // Offline cache may have been cleared or downloading may have failed.
    }
    event.ports[0].postMessage({version, ready});
  })());
});
