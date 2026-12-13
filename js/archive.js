'use strict';

const archiveFiles = (({defaults}) => {
  const format = 'kalkulator-spinningowy-archive';
  const version = 1;
  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
  const speciesNames = Object.keys(defaults);
  const speciesSet = new Set(speciesNames);
  const ruleFields = ['minimum', 'base', 'basePoints', 'increment'];
  const integer = (value, min, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(value) && value >= min && value <= max;
  const date = value => typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value;
  const name = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 100;

  function verify(condition) {
    if (!condition) throw new Error('Plik zawiera nieprawidłowe dane zakończonych rankingów.');
  }

  function rulesFrom(source) {
    return Object.fromEntries(speciesNames.map(species => {
      const rule = source?.[species];
      verify(ruleFields.every(field => integer(rule?.[field], 0, field === 'minimum' || field === 'base' ? 9999 : 999999)));
      return [species, Object.fromEntries(ruleFields.map(field => [field, rule[field]]))];
    }));
  }

  function snapshot(source) {
    verify(source && typeof source.id === 'string' && uuid.test(source.id) && name(source.name)
      && date(source.createdAt) && date(source.finishedAt) && (source.correctedAt == null || date(source.correctedAt))
      && integer(source.limit, 1) && Array.isArray(source.rows) && source.rows.length > 0);
    const rules = rulesFrom(source.rules);
    const entrantIds = new Set();
    const rows = source.rows.map(row => {
      verify(row && typeof row.id === 'string' && uuid.test(row.id) && !entrantIds.has(row.id)
        && name(row.name) && Array.isArray(row.catches) && integer(row.place, 1, source.rows.length)
        && integer(row.total, 0));
      entrantIds.add(row.id);
      let total = 0;
      let longest = null;
      const catches = row.catches.map(fish => {
        verify(fish && speciesSet.has(fish.species) && integer(fish.length, 1, 9999)
          && integer(fish.points, 0) && typeof fish.eligible === 'boolean' && (fish.eligible || fish.points === 0));
        const {species, length, points, eligible} = fish;
        const saved = {species, length, points, eligible};
        total += points;
        if (eligible && length > (longest?.length ?? 0)) longest = saved;
        return saved;
      });
      verify(total === row.total && (longest || row.place === source.rows.length));
      return {id: row.id, name: row.name, catches, total, longest, place: row.place};
    });
    const {id, createdAt, finishedAt} = source;
    return {id, name: source.name, createdAt, finishedAt, correctedAt: source.correctedAt ?? null, rules, limit: source.limit, rows};
  }

  function serialize(rankings) {
    return JSON.stringify({format, version, rankings: rankings.map(snapshot)}, null, 2);
  }

  function parse(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Nie udało się odczytać JSON.');
    }
    if (data?.format !== format || data.version !== version || !Array.isArray(data.rankings)) {
      throw new Error('Ten plik nie jest obsługiwaną kopią archiwum.');
    }
    const ids = new Set();
    return data.rankings.map(source => {
      const archive = snapshot(source);
      verify(!ids.has(archive.id));
      ids.add(archive.id);
      return archive;
    });
  }

  /**
   * Builds the import preview. Existing entries are replaced only when the
   * operator explicitly selects those conflicts.
   */
  function compare(local, incoming) {
    const byId = new Map(local.map(archive => [archive.id, archive]));
    const additions = [];
    const conflicts = [];
    let duplicates = 0;
    for (const archive of incoming) {
      const existing = byId.get(archive.id);
      if (!existing) additions.push(archive);
      else if (JSON.stringify(snapshot(existing)) === JSON.stringify(archive)) duplicates++;
      else conflicts.push({existing, incoming: archive});
    }
    return {additions, conflicts, duplicates};
  }

  function merge(local, preview, replacements) {
    const byId = new Map(local.map(archive => [archive.id, archive]));
    for (const archive of preview.additions) byId.set(archive.id, archive);
    for (const {incoming} of preview.conflicts) {
      if (replacements.has(incoming.id)) byId.set(incoming.id, incoming);
    }
    return [...byId.values()].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  }

  return {serialize, parse, compare, merge};
})(typeof module !== 'undefined' && module.exports ? require('./scoring.js') : scoring);

if (typeof module !== 'undefined' && module.exports) module.exports = archiveFiles;
