'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {defaults} = require('../js/scoring.js');
const {classify, correctArchive} = require('../js/ranking.js');
const {serialize, parse, compare, merge} = require('../js/archive.js');

const id = number => '00000000-0000-4000-8000-' + String(number).padStart(12, '0');
const entry = (number, name, ...catches) => ({id: id(number), name, catches});
const pike = length => ({species: 'Szczupak', length});
const after = new Date('2026-12-13T20:00:00.000Z');

function archive(number) {
  const rules = structuredClone(defaults);
  return {
    id: id(number),
    name: 'Puchar Koła',
    createdAt: '2026-12-13T10:00:00.000Z',
    finishedAt: '2026-12-13T15:00:00.000Z',
    limit: 15,
    rules,
    rows: classify([entry(50, 'Zawodnik A', pike(481)), entry(51, 'Zawodnik B')], rules),
  };
}

test('one judge can add the fourth archive and safely import the same JSON again', () => {
  const local = [archive(1), archive(2), archive(3)];
  const incoming = parse(serialize([archive(4)]));
  const preview = compare(local, incoming);
  assert.equal(preview.additions.length, 1);
  const merged = merge(local, preview, new Set());
  assert.deepEqual(merged.map(item => item.id), [id(1), id(2), id(3), id(4)]);
  assert.equal(compare(merged, incoming).duplicates, 1);
  assert.deepEqual(local.map(item => item.id), [id(1), id(2), id(3)]);
});

test('a correction keeps the event identity and uses the historic minimum and scores', () => {
  const original = archive(1);
  original.rules.Szczupak.minimum = 460;
  original.rules.Szczupak.basePoints = 900;
  const imported = parse(serialize([original]))[0];
  const updated = correctArchive(imported, [
    entry(50, 'Zawodnik A', pike(459)),
    entry(51, 'Zawodnik B', pike(481)),
  ], after);
  assert.equal(updated.id, imported.id);
  assert.equal(updated.finishedAt, imported.finishedAt);
  assert.equal(updated.correctedAt, after.toISOString());
  assert.deepEqual(updated.rows.map(row => [row.name, row.total, row.place]), [
    ['Zawodnik B', 1100, 1], ['Zawodnik A', 0, 2],
  ]);
  assert.equal(updated.rows[1].catches[0].eligible, false);
  assert.equal(imported.rows[0].catches[0].length, 481);
});

test('a conflicting correction replaces the local copy only when selected', () => {
  const local = archive(1);
  const corrected = correctArchive(local, [entry(50, 'Zawodnik A', pike(490))], after);
  const incoming = parse(serialize([corrected]));
  const preview = compare([local], incoming);
  assert.equal(preview.conflicts.length, 1);
  assert.deepEqual(merge([local], preview, new Set()), [local]);
  assert.deepEqual(merge([local], preview, new Set([local.id])), incoming);
  assert.equal(compare(incoming, parse(serialize(incoming))).duplicates, 1);
});

test('rejects invalid archives, duplicate UUIDs and unsupported JSON formats', () => {
  const valid = JSON.parse(serialize([archive(1)]));
  const invalidDate = structuredClone(valid);
  invalidDate.rankings[0].createdAt = '2026-02-31T10:00:00.000Z';
  const invalidFish = structuredClone(valid);
  invalidFish.rankings[0].rows[0].catches[0].length = '481';
  const duplicates = {...valid, rankings: [valid.rankings[0], valid.rankings[0]]};
  for (const data of [{...valid, version: 2}, invalidDate, invalidFish, duplicates]) {
    assert.throws(() => parse(JSON.stringify(data)));
  }
  assert.throws(() => parse('{'), /JSON/);
});
