'use strict';

/**
 * @typedef {object} ScoringRule
 * @property {number} minimum Minimum qualifying length in integer millimetres.
 * @property {number} base Base length in integer millimetres.
 * @property {number} basePoints Points awarded at the base length.
 * @property {number} increment Extra points per started centimetre.
 */

const scoring = (() => {
  /** @type {Record<string, ScoringRule>} */
  const defaults = {};

  function group(names, base, basePoints, increment, offset = 1) {
    for (const name of names) {
      defaults[name] = {minimum: base * 10 + offset, base: base * 10, basePoints, increment};
    }
  }

  group(['Sum', 'Głowacica'], 70, 1000, 100);
  group(['Troć jeziorowa'], 50, 750, 50);
  group(['Szczupak', 'Sandacz'], 45, 500, 50);
  group(['Boleń', 'Brzana'], 40, 400, 50);
  group(['Łosoś', 'Troć'], 35, 350, 40);
  group(['Lipień', 'Pstrąg potokowy', 'Pstrąg tęczowy', 'Pstrąg źródlany'], 30, 300, 50);
  group(['Jaź', 'Kleń'], 25, 200, 40);
  group(['Okoń'], 20, 100, 20, 0);

  /** Returns the visible label for a stored species name. */
  function speciesLabel(name) {
    return name === 'Pstrąg potokowy' ? 'Pstrąg' : name;
  }

  /**
   * Converts centimetres from the keypad or settings to integer millimetres.
   * @param {string} value Validated input with at most one decimal digit and a comma separator.
   * @returns {number}
   */
  function measurement(value) {
    if (!value) return 0;
    const [whole, fraction = '0'] = value.split(',');
    return Number(whole) * 10 + Number(fraction);
  }

  /**
   * Checks the inclusive minimum against the measured length before rounding.
   * @param {number} length Length in integer millimetres.
   * @param {ScoringRule} rule
   * @returns {boolean}
   */
  function qualifies(length, rule) {
    return length > 0 && length >= rule.minimum;
  }

  /**
   * Scores qualifying fish using each started centimetre above the rounded base.
   * @param {number} length Length in integer millimetres.
   * @param {ScoringRule} rule
   * @returns {number}
   */
  function score(length, rule) {
    if (!qualifies(length, rule)) return 0;
    const extraCentimetres = Math.max(0, Math.ceil(length / 10) - Math.ceil(rule.base / 10));
    return rule.basePoints + extraCentimetres * rule.increment;
  }

  return {defaults, speciesLabel, measurement, qualifies, score};
})();

if (typeof module !== 'undefined' && module.exports) module.exports = scoring;
