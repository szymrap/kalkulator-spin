'use strict';

const rankingLogic = (({qualifies, score}) => {
  /**
   * Ranks entrants by points and the measured length of their longest eligible fish.
   * Each row includes the catches, points and place to preserve in an archive.
   */
  function classify(entries, rules) {
    const rows = entries.map(entry => {
      let total = 0;
      let longest = null;
      const catches = entry.catches.map(fish => {
        const rule = rules[fish.species];
        const eligible = qualifies(fish.length, rule);
        const points = score(fish.length, rule);
        const scored = {...fish, points, eligible};
        total += points;
        if (eligible && (!longest || fish.length > longest.length)) longest = scored;
        return scored;
      });
      return {...entry, catches, total, longest};
    }).sort((a, b) => b.total - a.total || (b.longest?.length ?? 0) - (a.longest?.length ?? 0));

    return rows.map((row, index) => {
      const previous = rows[index - 1];
      if (!row.longest) row.place = rows.length;
      else if (previous?.total === row.total && previous.longest?.length === row.longest.length) {
        row.place = previous.place;
      } else {
        row.place = index + 1;
      }
      return row;
    });
  }

  const date = new Intl.DateTimeFormat('pl-PL', {day: '2-digit', month: '2-digit', year: 'numeric'});

  function defaultRankingName(archives, now) {
    const base = 'Nowy ranking · ' + date.format(now);
    const names = new Set(archives.map(archive => archive.name));
    let name = base;
    for (let number = 2; names.has(name); number++) {
      name = base + ' (' + number + ')';
    }
    return name;
  }

  function addResult(state, name, createId = () => crypto.randomUUID(), now = new Date()) {
    state.active ??= {
      id: createId(),
      name: defaultRankingName(state.archives, now),
      createdAt: now.toISOString(),
      entries: [],
    };
    state.active.entries.push({id: createId(), name, catches: state.catches});
    state.catches = [];
  }

  function finish(state, now = new Date()) {
    const {id, name, createdAt, entries} = state.active;
    const {rules, limit} = state.settings;
    state.archives.unshift({
      id, name, createdAt, finishedAt: now.toISOString(),
      rules: structuredClone(rules), limit, rows: classify(entries, rules),
    });
    state.active = null;
    state.catches = [];
  }

  /** Recalculates a correction using the archived rules and keeps the event identity. */
  function correctArchive(archive, entries, now = new Date()) {
    return {...archive, correctedAt: now.toISOString(), rows: classify(entries, archive.rules)};
  }

  function rulesChanged(previous, next) {
    return Object.entries(previous).some(([species, rule]) =>
      ['minimum', 'base', 'basePoints', 'increment'].some(key => rule[key] !== next[species][key]));
  }

  return {classify, addResult, finish, correctArchive, rulesChanged};
})(typeof module !== 'undefined' && module.exports ? require('./scoring.js') : scoring);

if (typeof module !== 'undefined' && module.exports) module.exports = rankingLogic;
