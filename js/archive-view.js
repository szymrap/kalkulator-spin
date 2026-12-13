'use strict';

/**
 * Handles transferring archive records between browsers. Imports are previewed
 * before the selected additions and replacements are committed together.
 */
function bindArchiveTransfer({read, change}) {
  const el = id => document.getElementById(id);
  const exportDialog = el('archiveExportDialog');
  const importDialog = el('archiveImportDialog');
  const fileInput = el('archiveFileInput');
  const date = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'medium', timeStyle: 'short'});
  const timestamp = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'medium', timeStyle: 'medium'});

  function message(id, text = '') {
    const status = el(id);
    status.textContent = text;
    status.hidden = !text;
  }

  function checkbox(title, checked = false) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    label.className = 'check';
    input.type = 'checkbox';
    input.checked = checked;
    label.append(input, title);
    return {label, input};
  }

  function description(archive) {
    return archive.name + ' · ' + date.format(new Date(archive.finishedAt));
  }

  function revisionDetails(label, archive) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    const lastChange = archive.correctedAt
      ? 'korekta ' + timestamp.format(new Date(archive.correctedAt))
      : 'zakończono ' + timestamp.format(new Date(archive.finishedAt));
    summary.textContent = label + ' · ' + archive.name + ' · ' + lastChange;
    const list = document.createElement('ul');
    for (const row of archive.rows) {
      const item = document.createElement('li');
      const place = row.longest ? row.place + '.' : 'NK (' + row.place + ')';
      item.textContent = place + ' ' + row.name + ' · ' + row.total + ' pkt';
      list.append(item);
    }
    details.append(summary, list);
    return details;
  }

  el('exportArchive').onclick = () => {
    const archives = read().archives;
    const list = el('archiveExportItems');
    const all = el('selectAllArchives');
    const submit = el('submitArchiveExport');
    message('archiveTransferStatus');
    message('archiveExportError');
    list.replaceChildren();
    const selected = archives.map(archive => {
      const {label, input} = checkbox(description(archive), true);
      list.append(label);
      input.onchange = updateSelection;
      return {archive, input};
    });

    function updateSelection() {
      const count = selected.filter(({input}) => input.checked).length;
      submit.disabled = count === 0;
      all.checked = count === selected.length;
      all.indeterminate = count > 0 && count < selected.length;
    }

    all.onchange = () => {
      for (const {input} of selected) input.checked = all.checked;
      updateSelection();
    };
    updateSelection();
    el('archiveExportForm').onsubmit = event => {
      event.preventDefault();
      try {
        const chosen = selected.filter(({input}) => input.checked).map(({archive}) => archive);
        const contents = archiveFiles.serialize(chosen);
        const name = 'kalkulator-spin-archiwum-' + new Date().toISOString().slice(0, 10) + '.json';
        rankingExport.download(new Blob([contents], {type: 'application/json'}), name);
        exportDialog.close();
      } catch (error) {
        message('archiveExportError', error.message);
      }
    };
    exportDialog.showModal();
  };
  el('cancelArchiveExport').onclick = () => exportDialog.close();
  el('importArchive').onclick = () => {
    fileInput.value = '';
    fileInput.click();
  };
  el('cancelArchiveImport').onclick = () => importDialog.close();

  fileInput.onchange = async () => {
    const [file] = fileInput.files;
    if (!file) return;
    message('archiveTransferStatus');
    try {
      const incoming = archiveFiles.parse(await file.text());
      const current = read();
      const preview = archiveFiles.compare(current.archives, incoming);
      const summary = el('archiveImportSummary');
      const additions = el('archiveImportAdditions');
      const conflicts = el('archiveImportConflicts');
      const submit = el('submitArchiveImport');
      message('archiveImportError');
      summary.textContent = 'Nowe: ' + preview.additions.length + ' · Identyczne: ' + preview.duplicates
        + ' · Konflikty: ' + preview.conflicts.length;
      additions.replaceChildren();
      for (const archive of preview.additions) {
        const item = document.createElement('li');
        item.textContent = description(archive);
        additions.append(item);
      }
      conflicts.replaceChildren();
      const replacementFields = preview.conflicts.map(({existing, incoming}) => {
        const {label, input} = checkbox('Zastąp lokalną wersję rankingu „' + existing.name + '”');
        const item = document.createElement('div');
        item.className = 'archive-conflict';
        item.append(label, revisionDetails('Lokalnie', existing), revisionDetails('W pliku', incoming));
        conflicts.append(item);
        return {id: existing.id, input};
      });

      el('archiveImportForm').onsubmit = async event => {
        event.preventDefault();
        if (submit.disabled) return;
        const replacements = new Set(replacementFields.filter(({input}) => input.checked).map(({id}) => id));
        submit.disabled = true;
        try {
          if (preview.additions.length || replacements.size) {
            await change(state => {
              if (state.revision !== current.revision) {
                throw new Error('Archiwum się zmieniło. Otwórz plik jeszcze raz, aby odświeżyć podgląd.');
              }
              state.archives = archiveFiles.merge(state.archives, preview, replacements);
            });
          }
          importDialog.close();
          message('archiveTransferStatus', 'Dodano: ' + preview.additions.length + ' · Pominięto: '
            + (preview.duplicates + preview.conflicts.length - replacements.size) + ' · Konflikty: '
            + preview.conflicts.length + ' · Zastąpiono: ' + replacements.size);
        } catch (error) {
          message('archiveImportError', error.message);
        } finally {
          submit.disabled = false;
        }
      };
      importDialog.showModal();
    } catch (error) {
      message('archiveTransferStatus', error.message);
    }
  };

  return {
    render() {
      const state = read();
      el('exportArchive').disabled = !state.archives.length;
      el('importArchive').disabled = state.revision === undefined;
    },
  };
}
