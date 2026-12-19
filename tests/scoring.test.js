'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {defaults, speciesLabel, measurement, qualifies, score} = require('../js/scoring.js');

test('the short trout label preserves the existing species key and the other trout labels', () => {
  assert.equal(speciesLabel('Pstrąg potokowy'), 'Pstrąg');
  assert.equal(speciesLabel('Pstrąg tęczowy'), 'Pstrąg tęczowy');
  assert.equal(speciesLabel('Pstrąg źródlany'), 'Pstrąg źródlany');
  assert.equal(score(301, defaults['Pstrąg potokowy']), 350);
  assert.equal(defaults['Pstrąg'], undefined);
});

test('keypad measurements are converted to integer millimetres', () => {
  for (const [input, length] of [['', 0], ['0,1', 1], ['20', 200], ['20,', 200], ['45,1', 451], ['999,9', 9999]]) {
    assert.equal(measurement(input), length, input);
  }
});

test('all 16 default species enforce their inclusive minimum in millimetres', () => {
  assert.equal(Object.keys(defaults).length, 16);
  for (const [species, rule] of Object.entries(defaults)) {
    assert.equal(rule.minimum - rule.base, species === 'Okoń' ? 0 : 1, species);
    assert.equal(qualifies(rule.minimum - 1, rule), false, species);
    assert.equal(score(rule.minimum - 1, rule), 0, species);
    assert.equal(qualifies(rule.minimum, rule), true, species);
  }
});

test('scoring checks the measured minimum before rounding up started centimetres', () => {
  const examples = {
    Okoń: [[199, 0], [200, 100], [201, 120], [240, 180]],
    Szczupak: [[450, 0], [451, 550], [500, 750], [501, 800], [520, 850]],
  };
  for (const [species, cases] of Object.entries(examples)) {
    for (const [length, expected] of cases) {
      assert.equal(score(length, defaults[species]), expected, `${species}, ${length} mm`);
    }
  }
});

test('custom minima remain independent of bases and extra points stay non-negative', () => {
  const rule = {base: 203, minimum: 0, basePoints: 100, increment: 20};
  assert.equal(qualifies(0, rule), false);
  assert.equal(score(199, rule), 100);
  assert.equal(score(210, rule), 100);
  assert.equal(score(211, rule), 120);
});
