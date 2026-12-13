'use strict';

/**
 * @typedef {object} Catch
 * @property {string} species
 * @property {number} length Measured length in integer millimetres.
 */

const sessionStorageKey = 'kalkulator-spinningowy-sesja-v1';

/**
 * Opens the saved calculator session for this browser origin.
 * @param {string[]} speciesNames Species the calculator can display.
 * @param {() => Pick<Storage, 'getItem' | 'setItem'>} [getStorage]
 */
function openCalculatorSession(speciesNames, getStorage = () => window.localStorage) {
  const knownSpecies = new Set(speciesNames);
  /** @type {Catch[]} */
  let catches = [];
  /** @type {string | null} */
  let lastSaved = null;
  let restored = true;

  try {
    lastSaved = getStorage().getItem(sessionStorageKey);
    if (lastSaved !== null) {
      const saved = JSON.parse(lastSaved);
      if (!Array.isArray(saved) || !saved.every(fish =>
        knownSpecies.has(fish?.species) && Number.isSafeInteger(fish.length)
        && fish.length > 0 && fish.length <= 9999
      )) {
        throw new Error('Invalid catches in the saved calculator session.');
      }
      catches = saved;
    }
  } catch {
    restored = false;
  }

  /**
   * Saves the full list in one write and checks for changes made in another tab.
   * @returns {'saved' | 'unavailable' | 'changed'}
   */
  function save() {
    try {
      const storage = getStorage();
      if (storage.getItem(sessionStorageKey) !== lastSaved) return 'changed';
      const snapshot = JSON.stringify(catches);
      storage.setItem(sessionStorageKey, snapshot);
      lastSaved = snapshot;
      return 'saved';
    } catch {
      return 'unavailable';
    }
  }

  return {catches, restored, save};
}

if (typeof module !== 'undefined' && module.exports) module.exports = {openCalculatorSession};
