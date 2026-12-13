'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {openCalculatorSession} = require('../js/session.js');

const key = 'kalkulator-spinningowy-sesja-v1';
const species = ['Okoń', 'Szczupak'];
const perch = {species: 'Okoń', length: 201};
const pike = {species: 'Szczupak', length: 451};

function memoryStorage(initial) {
  const entries = new Map(Object.entries(initial ?? {}));
  return {
    getItem: name => entries.get(name) ?? null,
    setItem: (name, value) => entries.set(name, value),
  };
}

test('restores added, edited and deleted catches in order and persists a reset', () => {
  const settingsKey = 'kalkulator-spinningowy-ustawienia-v3';
  const storage = memoryStorage({[settingsKey]: '{"limit":1}'});
  const open = () => openCalculatorSession(species, () => storage);
  const session = open();
  assert.equal(session.restored, true);
  assert.deepEqual(session.catches, []);

  session.catches.push(perch, pike);
  assert.equal(session.save(), 'saved');
  assert.deepEqual(open().catches, [perch, pike]);

  const editedPike = {...pike, length: 470};
  session.catches[1] = editedPike;
  assert.equal(session.save(), 'saved');
  assert.deepEqual(open().catches, [perch, editedPike]);

  session.catches.splice(0, 1);
  assert.equal(session.save(), 'saved');
  assert.deepEqual(open().catches, [editedPike]);

  session.catches.length = 0;
  assert.equal(session.save(), 'saved');
  assert.deepEqual(open().catches, []);
  assert.equal(storage.getItem(settingsKey), '{"limit":1}');
});

test('rejects invalid snapshots and allows a new result to replace them', () => {
  const invalidFish = [
    null,
    {...perch, species: 'Nieznany'},
    {...perch, length: '201'},
    {...perch, length: 20.1},
    {...perch, length: 0},
    {...perch, length: 10000},
  ];
  const invalidSnapshots = ['{', 'null', '{"catches":[]}', ...invalidFish.map(fish => JSON.stringify([fish]))];
  for (const raw of invalidSnapshots) {
    const storage = memoryStorage({[key]: raw});
    const open = () => openCalculatorSession(species, () => storage);
    const session = open();
    assert.equal(session.restored, false, raw);
    assert.deepEqual(session.catches, []);
    session.catches.push(perch);
    assert.equal(session.save(), 'saved');
    assert.deepEqual(open().catches, [perch]);
  }
});

test('keeps unsaved changes in memory and retries the full list after storage recovers', () => {
  const storage = memoryStorage({[key]: JSON.stringify([perch])});
  let blocked = true;
  const session = openCalculatorSession(species, () => ({
    getItem: storage.getItem,
    setItem(name, value) {
      if (blocked) throw new Error('Storage write blocked');
      storage.setItem(name, value);
    },
  }));
  session.catches.push(pike);
  assert.equal(session.save(), 'unavailable');
  assert.deepEqual(session.catches, [perch, pike]);
  assert.deepEqual(JSON.parse(storage.getItem(key)), [perch]);

  blocked = false;
  assert.equal(session.save(), 'saved');
  assert.deepEqual(JSON.parse(storage.getItem(key)), [perch, pike]);
});

test('a stale tab does not overwrite a newer saved result', () => {
  const storage = memoryStorage();
  const first = openCalculatorSession(species, () => storage);
  const second = openCalculatorSession(species, () => storage);
  first.catches.push(perch);
  assert.equal(first.save(), 'saved');
  second.catches.push(pike);
  assert.equal(second.save(), 'changed');
  assert.deepEqual(JSON.parse(storage.getItem(key)), [perch]);
  assert.deepEqual(second.catches, [pike]);
});

test('unavailable storage still allows using the calculator in memory', () => {
  const session = openCalculatorSession(species, () => { throw new Error('Storage blocked'); });
  assert.equal(session.restored, false);
  session.catches.push(perch);
  assert.equal(session.save(), 'unavailable');
  assert.deepEqual(session.catches, [perch]);
});
