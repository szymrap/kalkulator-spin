'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {createDefaults, load, save} = require('../js/settings.js');

const currentKey = 'kalkulator-spinningowy-ustawienia-v3';
const previousKey = 'kalkulator-spinningowy-reguly-v2';
const legacyKey = 'kalkulator-spinningowy-reguly-v1';
const customPerch = {minimum: 231, base: 220, basePoints: 110, increment: 25};

function memoryStorage(initial) {
  const entries = new Map(Object.entries(initial ?? {}));
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
}

test('current settings round-trip under the existing key and override legacy settings', () => {
  const storage = memoryStorage({[previousKey]: JSON.stringify({Okoń: customPerch})});
  const settings = createDefaults();
  settings.limit = 9;
  settings.rules.Okoń.basePoints = 222;
  assert.equal(save(settings, () => storage), true);
  assert.deepEqual(JSON.parse(storage.getItem(currentKey)), settings);
  assert.deepEqual(load(() => storage), settings);
  assert.equal(createDefaults().rules.Okoń.basePoints, 100);
});

test('loads partial v3 rules and keeps the default limit for invalid saved limits', () => {
  for (const limit of [0, -2, 1.5, '8', Number.MAX_SAFE_INTEGER + 1]) {
    const storage = memoryStorage({[currentKey]: JSON.stringify({rules: {Okoń: customPerch}, limit})});
    const settings = load(() => storage);
    assert.equal(settings.limit, 15);
    assert.deepEqual(settings.rules.Okoń, customPerch);
    assert.deepEqual(settings.rules.Szczupak, createDefaults().rules.Szczupak);
  }
});

test('reads v2 rules in millimetres and supplies the default limit', () => {
  const storage = memoryStorage({[previousKey]: JSON.stringify({Okoń: customPerch})});
  const defaults = createDefaults();
  assert.deepEqual(load(() => storage), {...defaults, rules: {...defaults.rules, Okoń: customPerch}});
});

test('migrates v1 custom rules and replaces untouched defaults with current ones', () => {
  const rules = {
    Boleń: {minimum: 400, base: 40, basePoints: 400, increment: 50, exclusive: false},
    Szczupak: {minimum: 450, base: 45, basePoints: 500, increment: 50, exclusive: true},
    Okoń: {minimum: 230, base: 22, basePoints: 110, increment: 25, exclusive: true},
    Kleń: {minimum: 270, base: 25, basePoints: 200, increment: 40, exclusive: false},
    Unknown: {minimum: 0, base: 0, basePoints: 0, increment: 0, exclusive: false},
  };
  const storage = memoryStorage({[legacyKey]: JSON.stringify(rules)});
  const defaults = createDefaults();
  assert.deepEqual(load(() => storage), {
    ...defaults,
    rules: {...defaults.rules, Okoń: customPerch, Kleń: {...defaults.rules.Kleń, minimum: 270}},
  });
});

test('uses defaults for unreadable settings and reports a failed save', () => {
  const unavailable = () => { throw new Error('Storage unavailable'); };
  const storage = memoryStorage({[currentKey]: '{'});
  const defaults = createDefaults();
  assert.deepEqual(load(unavailable), defaults);
  assert.deepEqual(load(() => storage), defaults);
  assert.equal(save(defaults, unavailable), false);
});
