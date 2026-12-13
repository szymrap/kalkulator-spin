'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {defaults} = require('../js/scoring.js');
const {classify, addResult, finish, rulesChanged} = require('../js/ranking.js');

const perch = length => ({species: 'Okoń', length});
const entrant = (name, ...catches) => ({id: name, name, catches});

test('ranks by points, then measured length, with competition places and NK at N', () => {
  const rows = classify([
    entrant('NK 1'), entrant('Krótka', perch(201)), entrant('Remis A', perch(203)),
    entrant('Najwięcej punktów', perch(200), perch(200)), entrant('Remis B', perch(203)),
    entrant('NK 2', perch(199)),
  ], defaults);
  assert.deepEqual(rows.map(({name, place, total, longest}) => [name, place, total, longest?.length]), [
    ['Najwięcej punktów', 1, 200, 200],
    ['Remis A', 2, 120, 203], ['Remis B', 2, 120, 203], ['Krótka', 4, 120, 201],
    ['NK 1', 6, 0, undefined], ['NK 2', 6, 0, undefined],
  ]);
});

test('transfers the catch list and gives a new ranking a stable ID on its first entrant', () => {
  const state = {active: null, catches: [perch(201)]};
  const ids = ['ranking1', 'entrant1', 'entrant2'][Symbol.iterator]();
  const id = () => ids.next().value;
  const now = new Date('2026-12-13T14:30:00Z');
  addResult(state, 'Team A', id, now);
  assert.equal(state.active.id, 'ranking1');
  assert.match(state.active.name, /^Szybki ranking/);
  assert.deepEqual(state.catches, []);
  state.active.name = 'Puchar Koła';
  addResult(state, 'NK', id, now);
  assert.equal(state.active.id, 'ranking1');
  assert.equal(state.active.name, 'Puchar Koła');
  assert.deepEqual(state.active.entries, [
    {id: 'entrant1', name: 'Team A', catches: [perch(201)]},
    {id: 'entrant2', name: 'NK', catches: []},
  ]);
});

test('finishing freezes places, catches, points and rules before clearing the calculator', () => {
  const rules = structuredClone(defaults);
  const entry = entrant('Team A', perch(201));
  const state = {
    settings: {rules, limit: 15},
    active: {id: 'ranking1', name: 'Puchar Koła', createdAt: '2026-12-13T14:30:00Z', entries: [entry]},
    archives: [],
    catches: [perch(200)],
  };
  finish(state, new Date('2026-12-13T15:00:00Z'));
  state.settings.rules.Okoń.basePoints = 500;
  entry.catches[0].length = 205;
  const [archive] = state.archives;
  assert.equal(archive.id, 'ranking1');
  assert.equal(archive.finishedAt, '2026-12-13T15:00:00.000Z');
  assert.equal(archive.rules.Okoń.basePoints, 100);
  assert.equal(archive.rows[0].place, 1);
  assert.equal(archive.rows[0].total, 120);
  assert.equal(archive.rows[0].catches[0].length, 201);
  assert.equal(archive.rows[0].longest.length, 201);
  assert.equal(state.active, null);
  assert.deepEqual(state.catches, []);
});

test('compares scoring fields even when a scoring rule has a new object identity', () => {
  const rules = structuredClone(defaults);
  assert.equal(rulesChanged(defaults, rules), false);
  rules.Okoń.minimum += 1;
  assert.equal(rulesChanged(defaults, rules), true);
});
