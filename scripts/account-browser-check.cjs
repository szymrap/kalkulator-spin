const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {mkdtempSync, readFileSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {join, extname} = require('node:path');
const {pathToFileURL} = require('node:url');
const http = require('node:http');
const root = join(__dirname, '..');
const temp = mkdtempSync(join(tmpdir(), 'domiary-account-browser-'));
const profile = join(temp, 'profile');
let available = true;
let current;
const server = http.createServer((request, response) => {
  if (!available) { request.socket.destroy(); return; }
  const url = new URL(request.url, 'http://localhost');
  const path = url.pathname.replace(/^\/kalkulator-spin\//, '') || 'index.html';
  if (!/^(index\.html|sw\.js|manifest\.webmanifest|css\/style\.css|js\/[\w-]+\.js|icons\/icon-\d+\.png|vendor\/(pdfmake|exceljs|firebase)\/[\w.-]+\.js)$/.test(path)) {
    response.writeHead(404).end();
    return;
  }
  const bytes = readFileSync(join(root, path));
  const mime = {'.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png'}[extname(path)];
  response.writeHead(200, {'Content-Type': mime, 'Cache-Control': 'no-cache'}).end(bytes);
});

async function browser(initialUrl, userProfile = profile, setup) {
  const child = spawn(process.env.DOMIARY_CHROME || 'google-chrome', [
    '--headless', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run',
    '--disable-background-networking', '--remote-debugging-pipe',
    '--user-data-dir=' + userProfile, 'about:blank',
  ], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe']});
  current = child;
  const exited = once(child, 'exit');
  let session;
  let id = 0;
  let buffer = '';
  let onLoad;
  const pending = new Map();
  const exceptions = [];
  function send(method, params = {}, targetSession = session) {
    const requestId = ++id;
    return new Promise((resolve, reject) => {
      pending.set(requestId, {resolve, reject});
      child.stdio[3].write(JSON.stringify({id: requestId, method, params, sessionId: targetSession ?? undefined}) + '\0');
    });
  }
  child.stdio[3].on('error', () => {});
  child.on('exit', (code, signal) => {
    for (const {reject} of pending.values()) reject(new Error('Chrome exited: ' + (code ?? signal)));
  });
  child.stdio[4].setEncoding('utf8');
  child.stdio[4].on('data', chunk => {
    buffer += chunk;
    for (let delimiter = buffer.indexOf('\0'); delimiter >= 0; delimiter = buffer.indexOf('\0')) {
      const message = JSON.parse(buffer.slice(0, delimiter));
      buffer = buffer.slice(delimiter + 1);
      const request = pending.get(message.id);
      if (request) {
        pending.delete(message.id);
        if (message.error) request.reject(new Error(message.error.message));
        else request.resolve(message.result);
      } else if (message.method === 'Page.loadEventFired' && onLoad) {
        onLoad();
      } else if (message.method === 'Runtime.exceptionThrown') {
        exceptions.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
      }
    }
  });
  const targets = await send('Target.getTargets');
  ({sessionId: session} = await send('Target.attachToTarget', {targetId: targets.targetInfos.find(item => item.type === 'page').targetId, flatten: true}));
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Network.enable');
  if (setup) await send('Page.addScriptToEvaluateOnNewDocument', {source: setup});
  async function navigate(url) {
    const loaded = new Promise(resolve => { onLoad = resolve; });
    const result = await send('Page.navigate', {url});
    if (result.errorText) throw new Error(result.errorText);
    await loaded;
    onLoad = undefined;
  }
  if (initialUrl) await navigate(initialUrl);
  return {
    send, navigate, pid: child.pid,
    async evaluate(expression) {
      const {result, exceptionDetails} = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    },
    async close() {
      assert.deepEqual(exceptions, []);
      await send('Browser.close', {}, null);
      assert.deepEqual(await exited, [0, null]);
    },
  };
}

const ui = (b, body) => b.evaluate(`(async () => {
  const el = id => document.getElementById(id);
  const click = id => el(id).click();
  const text = id => el(id).textContent;
  const check = (condition, name) => { if (!condition) throw new Error(name); };
  const wait = async (condition, name) => {
    for (let attempt = 0; attempt < 400; attempt++) {
      if (condition()) return;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    throw new Error(name + ' (status: ' + el('pwaStatus')?.textContent + ')');
  };
  const ready = () => wait(() => !el('settings').disabled, 'App loaded');
  const press = async input => {
    for (const key of input) [...el('keys').children].find(button => button.textContent === key).click();
    click('add');
    await wait(() => text('length') === '—', 'Fish save');
  };
  ${body}
})()`);
const emulator = 'http://127.0.0.1:9099';
const email = 'judge-' + Date.now() + '@example.test';
const firstPassword = 'LocalTest-Safe-1234';
const secondPassword = 'LocalTest-Safe-5678';

async function codeFor(type) {
  const response = await fetch(emulator + '/emulator/v1/projects/demo-domiary/oobCodes');
  assert.ok(response.ok, 'Authentication emulator is available');
  const {oobCodes} = await response.json();
  const code = oobCodes.findLast(item => item.email === email && item.requestType === type);
  assert.ok(code?.oobCode, 'Emulator generated ' + type + ' email');
  return code.oobCode;
}

async function applyCode(method, payload) {
  const response = await fetch(emulator + '/identitytoolkit.googleapis.com/v1/accounts:' + method + '?key=demo-domiary-key', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload),
  });
  assert.ok(response.ok, 'Emulator accepted ' + method);
}

const deadline = setTimeout(() => {
  current?.kill();
  server.close();
  process.exitCode = 1;
  console.error('Browser test timeout');
}, 70000);

(async () => {
  // Always use a demo project. The test must never register a real Firebase user.
  await fetch(emulator + '/emulator/v1/projects/demo-domiary/oobCodes').then(response => {
    assert.ok(response.ok, 'Start the Firebase Auth emulator on port 9099 before running this test');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/kalkulator-spin/?auth-emulator=1';
  const first = await browser(url);
  await first.send('Emulation.setDeviceMetricsOverride', {width: 320, height: 844, mobile: false, deviceScaleFactor: 1});
  await ui(first, `
    await ready();
    check(document.title === 'DoMiary!' && document.querySelector('h1').textContent === 'DoMiary!', 'New app branding');
    await press('25');
    click('addToRanking');
    el('rankingName').value = 'Test archiwum przed logowaniem';
    el('rankingNameForm').requestSubmit();
    await wait(() => !el('rankingNameDialog').open, 'Result transferred');
    click('rankingTab');
    click('finishRanking');
    el('rankingConfirmForm').requestSubmit();
    await wait(() => !el('rankingConfirmDialog').open, 'Ranking archived');
    check(text('archives').includes('Uczestnicy: 1'), 'Archive created before account registration');
    click('calculatorTab');
    await press('26');
    click('settings');
    await wait(() => !el('openAccount').disabled, 'Account initialized');
    check(!el('rulesForm').contains(el('accountSection')), 'Account section separate from scoring');
    click('openAccount');
    check(el('accountDialog').open, 'Account opened');
    check(el('accountDialog').scrollWidth <= el('accountDialog').clientWidth, 'Account fits 320 px');
    click('accountGoRegister');
    el('accountEmail').value = ${JSON.stringify(email)};
    el('accountPassword').value = ${JSON.stringify(firstPassword)};
    el('accountConfirmPassword').value = 'DifferentPassword';
    el('accountForm').requestSubmit();
    check(text('accountStatus').includes('jednakowe'), 'Mismatched passwords rejected');
    el('accountConfirmPassword').value = ${JSON.stringify(firstPassword)};
    el('accountForm').requestSubmit();
    await wait(() => text('accountStatus').includes('Konto utworzone.') && !el('accountResend').disabled, 'Account registered and email sent');
    check(!el('accountDetails').hidden && text('accountSignedInEmail') === ${JSON.stringify(email)}, 'Account identity is visible');
    check(text('accountVerified').includes('Potwierdź'), 'Verification prompted');
    check(!el('accountPassword').value && !el('accountConfirmPassword').value, 'Passwords cleared');
  `);
  await applyCode('update', {oobCode: await codeFor('VERIFY_EMAIL')});
  await ui(first, `
    click('accountCheckVerification');
    await wait(() => text('accountVerified').includes('potwierdzony') && !el('accountSignOut').disabled, 'Verification reflected in UI');
    check(el('accountVerifyActions').hidden, 'Verified account no longer needs resend');
    click('accountSignOut');
    await wait(() => !el('accountForm').hidden && !el('accountSubmit').disabled, 'Signed out');
    el('accountEmail').value = ${JSON.stringify(email)};
    el('accountPassword').value = 'WrongPassword';
    el('accountForm').requestSubmit();
    await wait(() => text('accountStatus').includes('Nieprawidłowy') && !el('accountSubmit').disabled, 'Wrong password handled');
    click('accountGoReset');
    el('accountEmail').value = ${JSON.stringify(email)};
    el('accountForm').requestSubmit();
    await wait(() => text('accountStatus').includes('Jeśli konto istnieje') && !el('accountSubmit').disabled, 'Password reset requested');
  `);
  await applyCode('resetPassword', {oobCode: await codeFor('PASSWORD_RESET'), newPassword: secondPassword});
  await ui(first, `
    click('accountGoLogin');
    el('accountEmail').value = ${JSON.stringify(email)};
    el('accountPassword').value = ${JSON.stringify(secondPassword)};
    el('accountForm').requestSubmit();
    await wait(() => !el('accountDetails').hidden && !el('accountSignOut').disabled, 'Sign in with new password');
    check(text('accountVerified').includes('potwierdzony'), 'Account stays verified');
    click('closeAccount'); click('closeRules');
    check(text('count') === '1 / 15', 'Local catch retained during account actions');
    await wait(() => navigator.serviceWorker.controller && el('pwaStatus').hidden && !text('pwaStatus'), 'App cached for offline restart');
  `);
  await first.close();

  available = false;
  const offline = await browser(undefined);
  await offline.send('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0});
  await offline.navigate(url);
  await ui(offline, `
    await ready();
    check(text('count') === '1 / 15', 'Local catch restored offline');
    click('rankingTab');
    check(text('archives').includes('Uczestnicy: 1') && text('archives').includes('Ryby łącznie: 1'), 'Pre-login archive restored offline');
    click('calculatorTab');
    click('settings');
    await wait(() => !el('openAccount').disabled, 'Persisted account loaded offline');
    check(text('accountSummary').includes(${JSON.stringify(email)}), 'Account survives full offline browser restart');
    click('openAccount');
    check(!el('accountConnectivity').hidden && !el('accountDetails').hidden, 'Signed in offline with cached account');
    click('closeAccount'); click('closeRules');
    await press('27');
    check(text('count') === '2 / 15', 'Calculator works offline with account');
  `);
  await offline.close();

  available = true;
  const last = await browser(url);
  await ui(last, `
    await ready();
    check(text('count') === '2 / 15', 'Local offline changes retained');
    click('settings');
    await wait(() => !el('openAccount').disabled, 'Persisted session restored');
    click('openAccount');
    check(text('accountSignedInEmail') === ${JSON.stringify(email)}, 'Account restored online');
    click('accountSignOut');
    await wait(() => !el('accountForm').hidden && !el('accountSubmit').disabled, 'Final sign out');
    click('closeAccount'); click('closeRules'); click('rankingTab');
    check(text('archives').includes('Uczestnicy: 1'), 'Local archive retained after logout');
  `);
  await last.close();

  const file = await browser(pathToFileURL(join(root, 'index.html')).href, join(temp, 'file-profile'));
  await ui(file, `
    await ready();
    click('settings');
    check(el('openAccount').disabled && text('accountSummary').includes('localhost'), 'Account disabled for direct file access');
    click('closeRules');
    await press('26');
    check(text('count') === '1 / 15', 'Direct file calculator still works');
  `);
  await file.close();
  console.log('Account browser test passed: registration, verification, password reset, login, offline session, logout, local catches and archive, direct file access.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
  current?.kill();
}).finally(() => {
  clearTimeout(deadline);
  server.close();
});
