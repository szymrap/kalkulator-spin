'use strict';

const {defaults, measurement, qualifies, score} = scoring;
const settings = settingsStorage.load();
const speciesNames = Object.keys(defaults).sort((a,b) => a.localeCompare(b,'pl'));
const session = openCalculatorSession(speciesNames);
const {catches} = session;
let input = '';
/** @type {number | null} Index of the catch being edited. */
let editing = null;
const el = (id) => document.getElementById(id);
const species = el('species');
const number = new Intl.NumberFormat('pl-PL');
const cm = value => String(value / 10).replace('.', ',') + ' cm';
const pts = value => number.format(value) + ' pkt';
function button(label, action, attrs = {}) {
  const item = document.createElement('button');
  item.textContent = label;
  item.type = 'button';
  for (const [name,value] of Object.entries(attrs)) item.setAttribute(name,value);
  item.addEventListener('click',action);
  return item;
}

for (const name of speciesNames) species.add(new Option(name,name));
species.value = 'Okoń';
for (const name of ['Okoń','Szczupak','Sandacz','Pstrąg potokowy','Kleń','Boleń']) {
  el('shortcuts').append(button(name, () => {species.value = name; renderEntry();}, {'data-species':name}));
}
function enter(key) {
  if (key === '⌫') input = input.slice(0,-1);
  else if (key === ',') {
    if (!input.includes(',')) input = (input || '0') + ',';
  } else if (input.includes(',')) {
    if (input.endsWith(',')) input += key;
  } else if (input.length < 3 || input === '0') {
    input = input === '0' ? key : input + key;
  }
  renderEntry();
}
for (const key of ['7','8','9','4','5','6','1','2','3',',','0','⌫']) {
  el('keys').append(button(key,() => enter(key), key === '⌫' ? {'aria-label':'Usuń ostatnią cyfrę'} : {}));
}
function notice(message = '') {
  el('notice').textContent = message;
  el('notice').hidden = !message;
}
function showSessionStatus(message = '') {
  const status = el('sessionStatus');
  status.textContent = message;
  status.hidden = !message;
}
function saveCatches() {
  const result = session.save();
  if (result === 'changed') {
    showSessionStatus('Zapis zmienił się w innej karcie. Zmiany w tej karcie są tylko tymczasowe.');
  } else if (result === 'unavailable') {
    showSessionStatus('Nie udało się zapisać wyniku. Następna zmiana ponowi próbę zapisu.');
  } else {
    showSessionStatus();
  }
}
function renderEntry() {
  const {rules, limit} = settings;
  const rule = rules[species.value];
  const value = measurement(input);
  const valid = value > 0 && qualifies(value,rule);
  el('length').textContent = input ? input + ' cm' : '—';
  el('points').textContent = input ? pts(score(value,rule)) : '—';
  const ruleHint = 'Minimum ' + cm(rule.minimum) + ' · ' + pts(rule.increment) + '/cm';
  el('rule').textContent = input && !valid
    ? 'Ryba poniżej wymiaru. ' + ruleHint + '.'
    : ruleHint + (valid ? ' · do punktacji ' + Math.ceil(value / 10) + ' cm' : '');
  for (const chip of el('shortcuts').children) chip.setAttribute('aria-pressed',chip.dataset.species === species.value);
  const full = editing === null && catches.length >= limit;
  el('add').disabled = !valid || full;
  el('add').textContent = editing === null ? '+ Dodaj rybę' : 'Zapisz zmianę';
  el('editHeading').hidden = editing === null;
  notice(full ? 'Osiągnięto limit zgłoszeń (' + number.format(limit) + ').' : '');
}
function resetEntry() {
  editing = null;
  input = '';
  renderEntry();
}
function renderResults() {
  const {rules, limit} = settings;
  let total = 0;
  let longest;
  let shortest;
  for (const fish of catches) {
    if (!qualifies(fish.length,rules[fish.species])) continue;
    if (!longest || fish.length > longest.length) longest = fish;
    if (!shortest || fish.length < shortest.length) shortest = fish;
  }
  el('fishList').replaceChildren();
  catches.forEach((fish,index) => {
    const rule = rules[fish.species];
    const valid = qualifies(fish.length,rule);
    const points = score(fish.length,rule);
    total += points;
    const li = document.createElement('li');
    const position = document.createElement('span');
    position.className = 'fish-number';
    position.textContent = (index + 1) + '.';
    const info = document.createElement('div');
    info.className = 'fish';
    const name = document.createElement('b');
    name.textContent = fish.species;
    const addTag = (label, className) => {
      const tag = document.createElement('span');
      tag.className = className;
      tag.textContent = label;
      name.append(tag);
    };
    if (fish === longest) addTag('BIG FISH','fish-tag');
    if (fish === shortest) addTag('MIN','fish-tag fish-tag-min');
    const details = document.createElement('small');
    details.textContent = cm(fish.length) + ' · ' + pts(points) + (valid ? '' : ' · poniżej minimum');
    info.append(name,details);
    const controls = document.createElement('div');
    controls.className = 'controls';
    controls.append(button('Edytuj', () => {
      editing = index;
      species.value = fish.species;
      input = String(fish.length / 10).replace('.',',');
      renderEntry();
      el('editHeading').scrollIntoView({block:'nearest'});
      species.focus({preventScroll:true});
    }, {'aria-label':'Edytuj rybę ' + (index + 1)}));
    controls.append(button('×', () => {
      const dialog = el('deleteFishDialog');
      el('deleteFishDetails').textContent = fish.species + ' ' + cm(fish.length).replace(' cm','cm');
      el('confirmDeleteFish').onclick = () => {
        dialog.close();
        catches.splice(index,1);
        saveCatches();
        if (editing === index) resetEntry();
        else if (editing !== null && editing > index) editing--;
        render();
      };
      dialog.showModal();
    }, {'aria-label':'Usuń rybę ' + (index + 1)}));
    li.append(position,info,controls);
    el('fishList').append(li);
  });
  el('total').textContent = pts(total);
  el('longest').textContent = longest ? cm(longest.length) : '—';
  el('longestSpecies').textContent = longest?.species ?? '';
  el('empty').hidden = catches.length > 0;
  el('fishNumberHeading').hidden = catches.length === 0;
  el('count').textContent = catches.length + ' / ' + limit;
}
function render() { renderEntry(); renderResults(); }
species.addEventListener('change',renderEntry);
el('clear').onclick = () => {input = ''; renderEntry();};
el('cancel').onclick = resetEntry;
el('add').onclick = () => {
  if (el('add').disabled) return;
  const fish = {species:species.value,length:measurement(input)};
  if (editing === null) catches.push(fish);
  else catches[editing] = fish;
  saveCatches();
  resetEntry();
  renderResults();
};
function startNextCompetitor() {
  catches.length = 0;
  saveCatches();
  species.value = 'Okoń';
  resetEntry();
  renderResults();
}
const nextCompetitorDialog = el('nextCompetitorDialog');
el('next').onclick = () => {
  if (catches.length) nextCompetitorDialog.showModal();
  else startNextCompetitor();
};
el('confirmNextCompetitor').onclick = () => {
  nextCompetitorDialog.close();
  startNextCompetitor();
};
document.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]') || event.ctrlKey || event.altKey || event.metaKey || event.target === species) return;
  if (/^[0-9.,]$/.test(event.key) || event.key === 'Backspace') {
    event.preventDefault();
    enter(event.key === 'Backspace' ? '⌫' : event.key === '.' ? ',' : event.key);
  } else if (event.key === '+' || (event.key === 'Enter' && event.target === document.body)) {
    event.preventDefault();
    el('add').click();
  }
});

bindSettingsDialog({settings, speciesNames, selectedSpecies: () => species.value, onChange: render});
if (!session.restored) showSessionStatus('Nie udało się odtworzyć zapisanego wyniku.');
render();
