'use strict';

/**
 * Binds the active ranking and local archive to the shared calculator workspace.
 * The supplied change callback commits each action before the view is updated.
 */
function bindRankingView({read, change, speciesNames, button, cm, pts, onTransfer}) {
  const el = id => document.getElementById(id);
  const nameDialog = el('rankingNameDialog');
  const confirmDialog = el('rankingConfirmDialog');
  const editDialog = el('resultEditDialog');
  const rankDate = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'medium', timeStyle: 'short'});

  function message(id, text = '') {
    const status = el(id);
    status.textContent = text;
    status.hidden = !text;
  }

  function formAction(form, errorId, action) {
    form.onsubmit = async event => {
      event.preventDefault();
      const submit = form.querySelector('button.primary');
      if (submit.disabled) return;
      submit.disabled = true;
      message(errorId);
      try {
        await action();
      } catch (error) {
        message(errorId, error.message);
      } finally {
        submit.disabled = false;
      }
    };
  }

  function nameAction({title, label, submitLabel, value = '', apply, done}) {
    el('rankingNameTitle').textContent = title;
    el('rankingNameLabel').textContent = label;
    el('submitRankingName').textContent = submitLabel;
    el('rankingName').value = value;
    message('rankingNameError');
    formAction(el('rankingNameForm'), 'rankingNameError', async () => {
      const name = el('rankingName').value.trim();
      if (!name) throw new Error('Wpisz nazwę.');
      await change(state => apply(state, name));
      nameDialog.close();
      done?.(name);
    });
    nameDialog.showModal();
  }

  function confirmAction({title, text = '', submitLabel, apply, done}) {
    el('rankingConfirmTitle').textContent = title;
    el('submitRankingConfirm').textContent = submitLabel;
    message('rankingConfirmText', text);
    message('rankingConfirmError');
    formAction(el('rankingConfirmForm'), 'rankingConfirmError', async () => {
      await change(apply);
      confirmDialog.close();
      done?.();
    });
    confirmDialog.showModal();
  }

  el('cancelRankingName').onclick = () => nameDialog.close();
  el('cancelRankingConfirm').onclick = () => confirmDialog.close();
  el('cancelResultEdit').onclick = () => editDialog.close();
  el('addToRanking').onclick = () => nameAction({
    title: 'Dodaj do rankingu',
    label: 'Imię i nazwisko lub nazwa teamu',
    submitLabel: 'Zapisz wynik',
    apply: rankingLogic.addResult,
    done: name => onTransfer('Dodano do rankingu: ' + name + '.'),
  });
  el('renameRanking').onclick = () => nameAction({
    title: 'Zmień nazwę rankingu',
    label: 'Nazwa rankingu',
    submitLabel: 'Zapisz nazwę',
    value: read().active.name,
    apply: (state, name) => { state.active.name = name; },
  });
  el('finishRanking').onclick = () => confirmAction({
    title: 'Zakończyć ranking?',
    text: read().catches.length
      ? 'W kalkulatorze są jeszcze ryby. Zakończenie rankingu wyczyści listę. Aby uwzględnić wynik, anuluj i dodaj go do rankingu.'
      : 'Końcowa tabela i reguły punktacji trafią do zakończonych rankingów.',
    submitLabel: 'Zakończ ranking',
    apply: state => rankingLogic.finish(state),
    done: () => onTransfer(),
  });

  function editResult(row) {
    const list = el('resultCatches');
    const append = el('appendResultFish');
    const {rules, limit} = read().settings;
    const fields = new Map();
    list.replaceChildren();
    el('resultName').value = row.name;
    message('resultEditError');

    function appendFish(original) {
      const container = document.createElement('div');
      container.className = 'result-fish';
      const species = document.createElement('select');
      species.setAttribute('aria-label', 'Gatunek');
      for (const name of speciesNames) species.add(new Option(name, name));
      species.value = original?.species ?? 'Okoń';
      const length = document.createElement('input');
      length.setAttribute('aria-label', 'Długość (cm)');
      length.placeholder = 'Długość (cm)';
      length.inputMode = 'decimal';
      length.required = true;
      length.pattern = '[0-9]{1,3}([,.][0-9])?';
      length.value = original ? String(original.length / 10).replace('.', ',') : '';
      container.append(species, length, button('Usuń', () => {
        fields.delete(container);
        container.remove();
        append.disabled = fields.size >= limit;
      }, {'aria-label': 'Usuń ' + species.value + ' z edytowanego wyniku'}));
      list.append(container);
      fields.set(container, {species, length, original});
      append.disabled = fields.size >= limit;
      return length;
    }

    for (const fish of row.catches) appendFish(fish);
    append.disabled = fields.size >= limit;
    append.onclick = () => appendFish().focus();
    formAction(el('resultEditForm'), 'resultEditError', async () => {
      const name = el('resultName').value.trim();
      if (!name) throw new Error('Wpisz imię i nazwisko lub nazwę teamu.');
      const catches = Array.from(fields.values(), ({species, length, original}) => {
        const fish = {species: species.value, length: scoring.measurement(length.value.replace('.', ','))};
        const unchanged = original?.species === fish.species && original.length === fish.length;
        if (!unchanged && !scoring.qualifies(fish.length, rules[fish.species])) {
          length.focus();
          if (!fish.length) throw new Error('Długość ryby musi być większa od zera.');
          throw new Error(fish.species + ': podaj długość co najmniej ' + cm(rules[fish.species].minimum) + '.');
        }
        return fish;
      });
      await change(state => {
        const entry = state.active.entries.find(entry => entry.id === row.id);
        Object.assign(entry, {name, catches});
      });
      editDialog.close();
    });
    editDialog.showModal();
  }

  function fishDetails(row) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Ryby (' + row.catches.length + ')';
    const list = document.createElement('ul');
    for (const fish of row.catches) {
      const item = document.createElement('li');
      item.textContent = fish.species;
      for (const value of [cm(fish.length), pts(fish.points)]) {
        const measure = document.createElement('span');
        measure.className = 'fish-value';
        measure.textContent = value;
        item.append(' · ', measure);
      }
      if (!fish.eligible) item.append(' · poniżej minimum');
      list.append(item);
    }
    details.append(summary, list);
    return details;
  }

  function showStandings(container, rows, editable) {
    container.replaceChildren();
    if (!rows.length) return;
    const bestLength = rows.reduce((longest, row) => Math.max(longest, row.longest?.length ?? 0), 0);
    if (bestLength) {
      const names = rows.filter(row => row.longest?.length === bestLength).map(row => row.name);
      const summary = document.createElement('p');
      summary.className = 'ranking-best';
      summary.textContent = 'BIG FISH · ' + cm(bestLength) + ' · ' + names.join(', ');
      container.append(summary);
    }
    const wrapper = document.createElement('div');
    wrapper.className = 'standings-scroll';
    const table = document.createElement('table');
    const headings = table.createTHead().insertRow();
    for (const label of ['Miejsce', 'Zawodnik / team', 'Punkty', 'Najdłuższa ryba']) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      headings.append(cell);
    }
    const body = table.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      tr.insertCell().textContent = row.longest ? row.place + '.' : 'NK (' + row.place + ')';
      const nameCell = tr.insertCell();
      nameCell.textContent = row.name;
      if (editable) {
        const controls = document.createElement('div');
        controls.className = 'ranking-controls';
        controls.append(button('Edytuj', () => editResult(row), {'aria-label': 'Edytuj wynik: ' + row.name}));
        controls.append(button('Usuń', () => confirmAction({
          title: 'Usunąć wynik zawodnika?',
          text: read().active.entries.length === 1
            ? row.name + '. Usunięcie ostatniego wyniku usunie też bieżący ranking.'
            : row.name,
          submitLabel: 'Usuń wynik',
          apply: state => {
            state.active.entries = state.active.entries.filter(entry => entry.id !== row.id);
            if (!state.active.entries.length) state.active = null;
          },
        }), {'aria-label': 'Usuń wynik: ' + row.name}));
        nameCell.append(controls);
      } else if (row.catches.length) {
        nameCell.append(fishDetails(row));
      }
      tr.insertCell().textContent = pts(row.total);
      tr.insertCell().textContent = row.longest ? cm(row.longest.length) : '—';
    }
    wrapper.append(table);
    container.append(wrapper);
  }

  function render() {
    const {active, archives, settings} = read();
    el('currentRankingTitle').textContent = active?.name ?? 'Bieżący ranking';
    el('rankingControls').hidden = !active;
    el('rankingEmpty').hidden = !!active;
    showStandings(el('activeStandings'), active ? rankingLogic.classify(active.entries, settings.rules) : [], true);
    el('noArchives').hidden = archives.length > 0;
    el('archives').replaceChildren();
    for (const archive of archives) {
      const item = document.createElement('li');
      const open = button(archive.name, () => {
        el('archiveTitle').textContent = archive.name;
        el('archiveDate').textContent = rankDate.format(new Date(archive.finishedAt));
        showStandings(el('archiveStandings'), archive.rows, false);
        el('archiveDialog').showModal();
      });
      const details = document.createElement('small');
      const fishCount = archive.rows.reduce((total, row) => total + row.catches.length, 0);
      details.textContent = rankDate.format(new Date(archive.finishedAt))
        + ' · Uczestnicy: ' + archive.rows.length + ' · Ryby łącznie: ' + fishCount;
      item.append(open, details);
      el('archives').append(item);
    }
  }

  return {render};
}
