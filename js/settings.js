'use strict';

/** @typedef {import('./scoring.js').ScoringRule} ScoringRule */

/**
 * @typedef {object} CalculatorSettings
 * @property {Record<string, ScoringRule>} rules Rules by species name.
 * @property {number} limit Maximum number of fish per competitor.
 */

const settingsStorage = (({defaults}) => {
  const storageKey = 'kalkulator-spinningowy-ustawienia-v3';
  const defaultLimit = 15;

  /** @returns {CalculatorSettings} */
  function createDefaults() {
    const rules = Object.fromEntries(
      Object.entries(defaults).map(([name, rule]) => [name, {...rule}]),
    );
    return {rules, limit: defaultLimit};
  }

  /**
   * Reads current settings or migrates either legacy format in memory.
   * @param {() => Pick<Storage, 'getItem'>} [getStorage] Accesses storage inside the error handler.
   * @returns {CalculatorSettings}
   */
  function load(getStorage = () => window.localStorage) {
    const settings = createDefaults();
    try {
      const storage = getStorage();
      const saved = storage.getItem(storageKey);
      if (saved !== null) {
        const {rules, limit} = JSON.parse(saved);
        settings.rules = {...settings.rules, ...rules};
        if (Number.isSafeInteger(limit) && limit > 0) settings.limit = limit;
        return settings;
      }

      const previous = storage.getItem('kalkulator-spinningowy-reguly-v2');
      if (previous !== null) {
        settings.rules = {...settings.rules, ...JSON.parse(previous)};
        return settings;
      }

      const legacy = JSON.parse(storage.getItem('kalkulator-spinningowy-reguly-v1')) ?? {};
      for (const [name, rule] of Object.entries(legacy)) {
        if (!Object.hasOwn(defaults, name)) continue;
        const base = rule.base * 10;
        const currentDefault = defaults[name];
        const previousDefaultWasExclusive = name === 'Szczupak' || name === 'Sandacz';
        if (base === currentDefault.base && rule.minimum === base
            && rule.exclusive === previousDefaultWasExclusive
            && rule.basePoints === currentDefault.basePoints && rule.increment === currentDefault.increment) {
          continue;
        }
        settings.rules[name] = {
          base,
          minimum: rule.minimum + Number(rule.exclusive),
          basePoints: rule.basePoints,
          increment: rule.increment,
        };
      }
    } catch {
      // The calculator can still run when settings are unreadable.
    }
    return settings;
  }

  /**
   * Saves settings and reports whether they will survive a page reload.
   * @param {CalculatorSettings} settings
   * @param {() => Pick<Storage, 'setItem'>} [getStorage]
   * @returns {boolean}
   */
  function save(settings, getStorage = () => window.localStorage) {
    try {
      getStorage().setItem(storageKey, JSON.stringify(settings));
      return true;
    } catch {
      return false;
    }
  }

  return {createDefaults, load, save};
})(typeof module !== 'undefined' && module.exports ? require('./scoring.js') : scoring);

/**
 * Binds the settings dialog to the calculator's shared settings.
 * @param {object} options
 * @param {CalculatorSettings} options.settings
 * @param {string[]} options.speciesNames
 * @param {() => string} options.selectedSpecies
 * @param {() => void} options.onChange Refreshes the calculator after applying settings.
 */
function bindSettingsDialog({settings, speciesNames, selectedSpecies, onChange}) {
  const el = id => document.getElementById(id);
  const dialog = el('rulesDialog');
  const ruleSpecies = el('ruleSpecies');
  const form = el('rulesForm');
  const base = el('base');
  const minimum = el('minimum');
  const basePoints = el('basePoints');
  const increment = el('increment');
  const catchLimit = el('catchLimit');
  const status = el('settingsStatus');
  const number = new Intl.NumberFormat('pl-PL');

  for (const name of speciesNames) ruleSpecies.add(new Option(name, name));

  function loadRule() {
    const rule = settings.rules[ruleSpecies.value];
    minimum.value = (rule.minimum / 10).toFixed(1).replace('.', ',');
    base.value = (rule.base / 10).toFixed(1).replace('.', ',');
    basePoints.value = rule.basePoints;
    increment.value = rule.increment;
    status.textContent = '';
  }

  function persist(success) {
    status.textContent = settingsStorage.save(settings) ? success : 'Zapisano na czas tej sesji.';
    onChange();
  }

  el('settings').onclick = () => {
    ruleSpecies.value = selectedSpecies();
    loadRule();
    catchLimit.value = settings.limit;
    dialog.showModal();
  };
  el('closeRules').onclick = () => dialog.close();
  ruleSpecies.onchange = loadRule;
  form.onsubmit = event => {
    event.preventDefault();
    const nextLimit = catchLimit.valueAsNumber;
    if (!Number.isSafeInteger(nextLimit) || nextLimit < 1) {
      status.textContent = 'Podaj dodatnią, całkowitą liczbę ryb.';
      catchLimit.focus();
      return;
    }
    settings.rules[ruleSpecies.value] = {
      minimum: scoring.measurement(minimum.value.replace('.', ',')),
      base: scoring.measurement(base.value.replace('.', ',')),
      basePoints: basePoints.valueAsNumber,
      increment: increment.valueAsNumber,
    };
    settings.limit = nextLimit;
    persist('Zapisano ustawienia. Limit zgłoszeń: ' + number.format(settings.limit) + '.');
  };
  el('restore').onclick = () => {
    if (!confirm('Przywrócić domyślne reguły dla wszystkich gatunków i domyślny limit zgłoszeń?')) return;
    Object.assign(settings, settingsStorage.createDefaults());
    loadRule();
    catchLimit.value = settings.limit;
    persist('Przywrócono domyślne ustawienia.');
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = settingsStorage;
