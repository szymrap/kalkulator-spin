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
  const archiveDialog = el('archiveDialog');
  const transfer = bindArchiveTransfer({read, change});
  const rankDate = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'medium', timeStyle: 'short'});
  let archiveId;
  let correction;
  let pngFiles = [];
  let imageRequest = 0;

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

  function editResult(row, {rules, limit}, save, allowUnqualified = false) {
    const list = el('resultCatches');
    const append = el('appendResultFish');
    const fields = new Map();
    list.replaceChildren();
    el('resultName').value = row.name;
    message('resultEditError');

    function appendFish(original) {
      const container = document.createElement('div');
      container.className = 'result-fish';
      const species = document.createElement('select');
      species.setAttribute('aria-label', 'Gatunek');
      for (const name of speciesNames) species.add(new Option(scoring.speciesLabel(name), name));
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
      }, {'aria-label': 'Usuń ' + scoring.speciesLabel(species.value) + ' z edytowanego wyniku'}));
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
        if (!fish.length || (!allowUnqualified && !unchanged && !scoring.qualifies(fish.length, rules[fish.species]))) {
          length.focus();
          if (!fish.length) throw new Error('Długość ryby musi być większa od zera.');
          throw new Error(scoring.speciesLabel(fish.species) + ': podaj długość co najmniej ' + cm(rules[fish.species].minimum) + '.');
        }
        return fish;
      });
      await save({name, catches});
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
      item.textContent = scoring.speciesLabel(fish.species);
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

  function showStandings(container, rows, actions = {}, bestContainer = container) {
    container.replaceChildren();
    if (bestContainer !== container) bestContainer.replaceChildren();
    if (!rows.length) return;
    const bestLength = rows.reduce((longest, row) => Math.max(longest, row.longest?.length ?? 0), 0);
    if (bestLength) {
      const names = rows.filter(row => row.longest?.length === bestLength).map(row => row.name);
      const summary = document.createElement('p');
      summary.className = 'ranking-best';
      summary.textContent = 'BIG FISH · ' + cm(bestLength) + ' · ' + names.join(', ');
      bestContainer.append(summary);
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
    if (actions.remove) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.setAttribute('aria-label', 'Akcje');
      headings.append(cell);
    }
    const body = table.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      tr.insertCell().textContent = row.longest ? row.place + '.' : 'NK (' + row.place + ')';
      const nameCell = tr.insertCell();
      nameCell.textContent = row.name;
      tr.insertCell().textContent = pts(row.total);
      const longestCell = tr.insertCell();
      longestCell.textContent = row.longest ? cm(row.longest.length) : '—';
      if (actions.edit) {
        const controls = document.createElement('div');
        controls.className = 'ranking-controls';
        controls.append(button('Edytuj', () => actions.edit(row), {'aria-label': 'Edytuj wynik: ' + row.name}));
        if (actions.remove) {
          controls.classList.add('standing-actions');
          controls.append(button('×', () => actions.remove(row), {
            class: 'standing-remove',
            title: 'Usuń wynik',
            'aria-label': 'Usuń wynik: ' + row.name,
          }));
          tr.insertCell().append(controls);
        } else {
          nameCell.append(controls);
        }
      }
      if (!actions.remove && row.catches.length) {
        nameCell.append(fishDetails(row));
      }
    }
    wrapper.append(table);
    container.append(wrapper);
  }

  const activeActions = {
    edit(row) {
      editResult(row, read().settings, result => change(state => {
        const entry = state.active.entries.find(entry => entry.id === row.id);
        Object.assign(entry, result);
      }));
    },
    remove(row) {
      confirmAction({
        title: 'Usunąć wynik zawodnika?',
        text: read().active.entries.length === 1
          ? row.name + '. Usunięcie ostatniego wyniku usunie też bieżący ranking.'
          : row.name,
        submitLabel: 'Usuń wynik',
        apply: state => {
          state.active.entries = state.active.entries.filter(entry => entry.id !== row.id);
          if (!state.active.entries.length) state.active = null;
        },
      });
    },
  };

  function currentArchive() {
    return read().archives.find(archive => archive.id === archiveId);
  }

  function renderArchive() {
    const archive = currentArchive();
    el('archiveTitle').textContent = archive.name;
    el('archiveDate').textContent = rankDate.format(new Date(archive.finishedAt))
      + (archive.correctedAt ? ' · Korekta: ' + rankDate.format(new Date(archive.correctedAt)) : '');
    el('reportActions').hidden = !!correction;
    el('startCorrection').hidden = !!correction;
    el('cancelCorrection').hidden = !correction;
    el('saveCorrection').hidden = !correction;
    const actions = correction ? {
      edit(row) {
        editResult(row, archive, result => {
          const entry = correction.find(entry => entry.id === row.id);
          Object.assign(entry, result);
          renderArchive();
        }, true);
      },
    } : undefined;
    const rows = correction ? rankingLogic.classify(correction, archive.rules) : archive.rows;
    showStandings(el('archiveStandings'), rows, actions, el('archiveBest'));
  }

  async function preparePng() {
    const request = ++imageRequest;
    const pngButton = el('archivePng');
    pngFiles = [];
    pngButton.disabled = true;
    try {
      const files = await rankingExport.pngPages(currentArchive());
      if (imageRequest !== request) return;
      pngFiles = files;
      pngButton.disabled = false;
      const label = canSharePng() ? 'Udostępnij PNG' : 'Pobierz PNG';
      pngButton.title = label;
      pngButton.setAttribute('aria-label', label);
    } catch (error) {
      if (imageRequest === request) message('archiveReportStatus', error.message);
    }
  }

  function canSharePng() {
    return typeof navigator.share === 'function' && navigator.canShare?.({files: pngFiles});
  }

  function downloadPng() {
    if (pngFiles.length === 1) {
      rankingExport.download(pngFiles[0], pngFiles[0].name);
      return;
    }
    const pages = el('pngPages');
    pages.replaceChildren();
    pngFiles.forEach((file, index) => {
      pages.append(button('Strona ' + (index + 1), () => rankingExport.download(file, file.name)));
    });
    el('pngPagesDialog').showModal();
  }

  function reportAction(id, action) {
    el(id).onclick = async () => {
      const control = el(id);
      control.disabled = true;
      message('archiveReportStatus');
      try {
        await action();
      } catch (error) {
        message('archiveReportStatus', error.message);
      } finally {
        control.disabled = false;
      }
    };
  }

  reportAction('archivePng', async () => {
    if (canSharePng()) {
      try {
        await navigator.share({files: pngFiles, title: currentArchive().name});
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    downloadPng();
  });
  reportAction('archivePdf', () => rankingExport.pdf(currentArchive()));
  reportAction('archiveExcel', () => rankingExport.excel(currentArchive()));

  el('startCorrection').onclick = () => {
    correction = structuredClone(currentArchive().rows);
    renderArchive();
  };
  el('cancelCorrection').onclick = () => {
    correction = undefined;
    renderArchive();
  };
  el('saveCorrection').onclick = () => confirmAction({
    title: 'Zapisać korektę wyników?',
    text: 'Klasyfikacja zostanie przeliczona według reguł zapisanych z zawodami.',
    submitLabel: 'Zapisz korektę',
    apply: state => {
      const index = state.archives.findIndex(archive => archive.id === archiveId);
      state.archives[index] = rankingLogic.correctArchive(state.archives[index], correction);
    },
    done: () => {
      correction = undefined;
      renderArchive();
      void preparePng();
      message('archiveReportStatus', 'Zapisano korektę.');
    },
  });
  archiveDialog.addEventListener('close', () => {
    if (archiveDialog.open) return;
    imageRequest++;
    archiveId = undefined;
    correction = undefined;
    pngFiles = [];
  });

  function render() {
    const {active, archives, settings} = read();
    el('currentRankingTitle').textContent = active?.name ?? 'Bieżący ranking';
    el('rankingControls').hidden = !active;
    el('rankingEmpty').hidden = !!active;
    showStandings(el('activeStandings'), active ? rankingLogic.classify(active.entries, settings.rules) : [], activeActions);
    transfer.render();
    el('noArchives').hidden = archives.length > 0;
    el('archives').replaceChildren();
    for (const archive of archives) {
      const item = document.createElement('li');
      const open = button(archive.name, () => {
        archiveId = archive.id;
        correction = undefined;
        message('archiveReportStatus');
        renderArchive();
        archiveDialog.showModal();
        void preparePng();
      });
      const details = document.createElement('small');
      const fishCount = archive.rows.reduce((total, row) => total + row.catches.length, 0);
      details.textContent = rankDate.format(new Date(archive.finishedAt))
        + ' · Uczestnicy: ' + archive.rows.length + ' · Ryby łącznie: ' + fishCount;
      const entry = document.createElement('div');
      entry.className = 'archive-entry';
      entry.append(open, details);
      const remove = button('×', () => confirmAction({
        title: 'Usunąć zakończony ranking?',
        text: 'Ranking „' + archive.name + '” zostanie usunięty. Nie będzie można go przywrócić, jeśli nie wyeksportowałeś archiwum.',
        submitLabel: 'Usuń ranking',
        apply: state => {
          state.archives = state.archives.filter(saved => saved.id !== archive.id);
        },
      }), {class: 'archive-remove', title: 'Usuń ranking', 'aria-label': 'Usuń ranking: ' + archive.name});
      item.append(entry, remove);
      el('archives').append(item);
    }
  }

  return {render};
}
