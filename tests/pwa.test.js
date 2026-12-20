'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const root = join(__dirname, '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const version = html.match(/name="application-version" content="([^"]+)"/)[1];
const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
const scope = 'https://example.test/kalkulator-spin/';
const cacheName = 'kalkulator-spin:' + scope + ':' + version;
const pageUrl = new URL('index.html?v=' + version, scope).href;
const dependencies = Array.from(html.matchAll(/(?:src|href)="([^"]+\?v=[^"]+)"/g), match => match[1]);
const icons = [...manifest.icons.map(icon => icon.src), 'icons/icon-180.png'];

function worker() {
  const handlers = new Map();
  const stored = new Map();
  let online = true;
  let page = html;
  let requests = 0;
  let claimed = false;
  const fetch = async input => {
    requests++;
    if (!online) throw new Error('Offline');
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname.endsWith('/index.html')) return new Response(page);
    const relative = url.pathname.slice(new URL(scope).pathname.length);
    return new Response(readFileSync(join(root, relative)));
  };
  const key = input => typeof input === 'string' ? input : input.url;
  const caches = {
    async open(name) {
      if (!stored.has(name)) stored.set(name, new Map());
      const entries = stored.get(name);
      return {
        async match(input) { return entries.get(key(input))?.clone(); },
        async put(input, response) { entries.set(key(input), response.clone()); },
        async addAll(inputs) {
          const responses = await Promise.all(inputs.map(fetch));
          inputs.forEach((input, index) => entries.set(key(input), responses[index]));
        },
      };
    },
    async keys() { return [...stored.keys()]; },
    async delete(name) { return stored.delete(name); },
  };
  const self = {
    registration: {scope},
    clients: {async claim() { claimed = true; }},
    addEventListener(type, handler) { handlers.set(type, handler); },
  };
  vm.runInNewContext(readFileSync(join(root, 'sw.js'), 'utf8'), {self, caches, fetch, Request, Response, URL, Promise});
  function dispatch(type, options = {}) {
    let task;
    handlers.get(type)({
      ...options,
      waitUntil(promise) { task = promise; },
      respondWith(promise) { task = promise; },
    });
    return task;
  }
  async function status() {
    let reply;
    await dispatch('message', {data: {type: 'offline-status'}, ports: [{postMessage(value) { reply = value; }}]});
    return reply;
  }
  return {
    stored, dispatch, status,
    setOnline(value) { online = value; },
    setPage(value) { page = value; },
    get requests() { return requests; },
    get claimed() { return claimed; },
  };
}

test('manifest, footer, versioned resources and icons agree with the release', async () => {
  assert.match(html, new RegExp('ver\\. ' + version.replaceAll('.', '\\.') + '\\b'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.name, 'DoMiary!');
  assert.equal(manifest.short_name, 'DoMiary!');
  assert.equal(manifest.id, './');
  assert.match(html, /<title>DoMiary!<\/title>/);
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  for (const resource of dependencies) {
    assert.equal(new URL(resource, scope).searchParams.get('v'), version);
  }
  for (const icon of manifest.icons) {
    const bytes = readFileSync(join(root, icon.src));
    const size = Number(icon.sizes.split('x')[0]);
    assert.equal(bytes.readUInt32BE(16), size);
    assert.equal(bytes.readUInt32BE(20), size);
  }
  const app = worker();
  await app.dispatch('install');
  const entries = app.stored.get(cacheName);
  for (const resource of [...dependencies, ...icons]) {
    assert.ok(entries.has(new URL(resource, scope).href), resource + ' is cached');
  }
  assert.ok(entries.has(pageUrl));
});

test('offline navigation and all versioned resources load without network requests', async () => {
  const app = worker();
  await app.dispatch('install');
  await app.dispatch('activate');
  app.setOnline(false);
  const requests = app.requests;
  const page = await app.dispatch('fetch', {request: {method: 'GET', mode: 'navigate', url: scope}});
  assert.equal(await page.text(), html);
  for (const resource of [...dependencies, ...icons]) {
    const response = await app.dispatch('fetch', {
      request: {method: 'GET', mode: 'cors', url: new URL(resource, scope).href},
    });
    assert.ok(response.ok);
  }
  assert.equal((await app.status()).ready, true);
  assert.equal(app.requests, requests);
  assert.equal(app.claimed, true);
  assert.equal(app.dispatch('fetch', {request: {method: 'GET', mode: 'navigate', url: 'https://example.test/other/'}}), undefined);
  assert.equal(app.dispatch('fetch', {request: {method: 'POST', mode: 'cors', url: scope}}), undefined);
});

test('new deployment keeps the old cache until activation and removes only its own previous releases', async () => {
  const app = worker();
  const old = 'kalkulator-spin:' + scope + ':0.5.2';
  app.stored.set(old, new Map());
  app.stored.set('other-site-cache', new Map());
  await app.dispatch('install');
  assert.ok(app.stored.has(old));
  await app.dispatch('activate');
  assert.ok(!app.stored.has(old));
  assert.ok(app.stored.has(cacheName));
  assert.ok(app.stored.has('other-site-cache'));
});

test('an incomplete deployment cannot activate over a previously installed version', async () => {
  const app = worker();
  const old = 'kalkulator-spin:' + scope + ':0.5.2';
  app.stored.set(old, new Map());
  app.setPage(html.replace('content="' + version + '"', 'content="0.5.2"'));
  await assert.rejects(app.dispatch('install'), /does not match/);
  assert.ok(app.stored.has(old));
  assert.equal(app.claimed, false);
});

test('offline readiness notices missing files and repairs the cache when connected', async () => {
  const app = worker();
  await app.dispatch('install');
  app.stored.get(cacheName).delete(new URL('icons/icon-512.png', scope).href);
  app.setOnline(false);
  assert.equal((await app.status()).ready, false);
  app.setOnline(true);
  assert.equal((await app.status()).ready, true);
});
