'use strict';

const workspaceStorage = (() => {
  const databaseName = 'kalkulator-spinningowy';
  const storeName = 'workspace';
  const stateKey = 'current';

  /** @param {IDBDatabase} database */
  function write(database, update) {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const read = store.get(stateKey);
      let state;
      let failure;
      read.onsuccess = () => {
        try {
          state = update(read.result);
          if (state !== read.result) store.put(state, stateKey);
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
      transaction.oncomplete = () => resolve(state);
      transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('Zapis został przerwany.'));
    });
  }

  /**
   * Migrates the 0.3 calculator on first open. Later opens read the same workspace.
   * @param {object} initial Legacy catches and settings plus an empty ranking state.
   * @param {IDBFactory} [factory]
   */
  async function open(initial, factory = window.indexedDB) {
    const database = await new Promise((resolve, reject) => {
      const request = factory.open(databaseName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(storeName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    database.onversionchange = () => database.close();
    try {
      const state = await write(database, saved => saved ?? {...initial, revision: 0});
      return {
        state,
        save(expectedRevision, next) {
          return write(database, saved => {
            if (saved?.revision !== expectedRevision) {
              throw new Error('Zapis zmienił się w innej karcie. Odśwież stronę, aby wczytać najnowsze wyniki.');
            }
            return {...next, revision: expectedRevision + 1};
          });
        },
      };
    } catch (error) {
      database.close();
      throw error;
    }
  }

  return {open};
})();
