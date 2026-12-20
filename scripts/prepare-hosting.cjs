'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const output = path.join(root, '.hosting-public');

// Only the files served by the application belong in the public deployment.
// The versioned dependency list in index.html and the app manifest determine
// the JavaScript, CSS, library and icon assets to include.
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const dependencies = Array.from(html.matchAll(/(?:src|href)="([^"]+\?v=[^"]+)"/g), match => match[1].split('?')[0]);
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
const files = new Set([
  'index.html', 'sw.js', 'manifest.webmanifest', 'icons/icon-180.png',
  ...dependencies, ...manifest.icons.map(icon => icon.src),
]);

// Include distributable license files alongside the bundled libraries.
for (const directory of ['vendor/pdfmake', 'vendor/exceljs', 'vendor/firebase']) {
  for (const entry of fs.readdirSync(path.join(root, directory))) {
    if (/license|\.legal\./i.test(entry)) files.add(directory + '/' + entry);
  }
}

fs.rmSync(output, {recursive: true, force: true});
fs.mkdirSync(output, {recursive: true});
for (const file of files) {
  const target = path.join(output, file);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.copyFileSync(path.join(root, file), target);
}
console.log('Prepared ' + files.size + ' public Hosting files.');
