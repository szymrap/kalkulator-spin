'use strict';

const rankingExport = (() => {
  const date = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'long', timeZone: 'Europe/Warsaw'});
  const number = new Intl.NumberFormat('pl-PL', {maximumFractionDigits: 1});
  const title = 'Protokół klasyfikacji zawodów';
  const headers = ['Lp.', 'Zawodnik / team', 'Najdłuższa ryba (cm)', 'Punkty za ryby', 'Punkty turowe', 'Miejsce'];
  const ink = '#142f30';
  const green = '#006454';
  const pale = '#edf5f2';
  const line = '#c9dad3';

  function report(archive) {
    const longest = archive.rows.reduce((max, row) => Math.max(max, row.longest?.length ?? 0), 0);
    const names = archive.rows.filter(row => row.longest?.length === longest).map(row => row.name);
    const fishCount = archive.rows.reduce((sum, row) => sum + row.catches.length, 0);
    const dates = date.format(new Date(archive.finishedAt))
      + (archive.correctedAt ? ' · Korekta: ' + date.format(new Date(archive.correctedAt)) : '');
    return {
      name: archive.name,
      dates,
      counts: 'Uczestnicy: ' + archive.rows.length + ' · Ryby łącznie: ' + fishCount,
      bigFish: longest ? 'BIG FISH · ' + number.format(longest / 10) + ' cm · ' + names.join(', ') : 'BIG FISH · —',
      rows: archive.rows.map((row, index) => [
        index + 1,
        row.name,
        row.longest ? row.longest.length / 10 : null,
        row.total,
        row.place,
        row.longest ? row.place : 'NK (' + row.place + ')',
      ]),
    };
  }

  function filename(archive) {
    return archive.name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').replace(/[. ]+$/g, '').slice(0, 100)
      || 'Ranking';
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function display(value) {
    if (value === null) return '—';
    return typeof value === 'number' ? number.format(value) : value;
  }

  function pngPages(archive) {
    const data = report(archive);
    const margin = 40;
    const width = 1080;
    const columns = [65, 395, 148, 135, 135, 122];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    function wrap(text, maxWidth) {
      const lines = [];
      let current = '';
      for (const word of text.split(/\s+/)) {
        const next = current ? current + ' ' + word : word;
        if (ctx.measureText(next).width <= maxWidth) {
          current = next;
          continue;
        }
        if (current) lines.push(current);
        current = '';
        for (const char of word) {
          if (current && ctx.measureText(current + char).width > maxWidth) {
            lines.push(current);
            current = '';
          }
          current += char;
        }
      }
      if (current) lines.push(current);
      return lines;
    }

    const styles = [
      [title.toUpperCase(), '600 23px sans-serif', 30],
      [data.name, 'bold 42px sans-serif', 48],
      [data.dates, '25px sans-serif', 32],
      [data.counts, '25px sans-serif', 32],
      [data.bigFish, 'bold 25px sans-serif', 32],
    ];
    const intro = styles.map(([text, font, height]) => {
      ctx.font = font;
      return {lines: wrap(text, width - margin * 2), font, height};
    });
    const introHeight = intro.reduce((sum, section) => sum + section.lines.length * section.height + 5, 0);
    const headerHeight = 95;
    const footerHeight = 52;
    const space = Math.max(100, 2450 - margin * 2 - introHeight - headerHeight - footerHeight);
    ctx.font = '26px sans-serif';
    const pages = [[]];
    let remaining = space;
    for (const row of data.rows) {
      const lines = wrap(row[1], columns[1] - 22);
      const height = Math.max(54, 18 + 30 * lines.length);
      if (height > remaining && pages.at(-1).length) {
        pages.push([]);
        remaining = space;
      }
      pages.at(-1).push({row, lines, height});
      remaining -= height;
    }

    return Promise.all(pages.map((rows, page) => {
      const image = document.createElement('canvas');
      image.width = width;
      image.height = margin * 2 + introHeight + headerHeight + footerHeight
        + rows.reduce((total, row) => total + row.height, 0);
      const context = image.getContext('2d');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, image.width, image.height);
      context.textBaseline = 'top';
      let y = margin;
      for (const section of intro) {
        context.font = section.font;
        context.fillStyle = ink;
        for (const text of section.lines) {
          context.fillText(text, margin, y);
          y += section.height;
        }
        y += 5;
      }
      context.fillStyle = green;
      context.fillRect(margin, y, width - margin * 2, headerHeight);
      context.fillStyle = '#ffffff';
      context.font = 'bold 23px sans-serif';
      context.textAlign = 'center';
      const groupStart = margin + columns[0] + columns[1];
      context.fillText('I TURA', groupStart + (columns[2] + columns[3] + columns[4]) / 2, y + 7);
      const labels = [['Lp.'], ['Zawodnik / team'], ['Najdłuższa ryba', '(cm)'], ['Punkty', 'za ryby'], ['Punkty', 'turowe'], ['Miejsce']];
      context.font = '600 20px sans-serif';
      let x = margin;
      labels.forEach((lines, index) => {
        lines.forEach((label, lineIndex) => context.fillText(label, x + columns[index] / 2, y + 37 + lineIndex * 25));
        x += columns[index];
      });
      y += headerHeight;
      rows.forEach(({row, lines, height}, index) => {
        if (index % 2 === 0) {
          context.fillStyle = pale;
          context.fillRect(margin, y, width - margin * 2, height);
        }
        context.fillStyle = ink;
        context.font = '26px sans-serif';
        let x = margin;
        row.forEach((value, column) => {
          context.textAlign = column === 1 ? 'left' : 'center';
          if (column === 1) {
            lines.forEach((text, i) => context.fillText(text, x + 11, y + 10 + i * 30));
          } else {
            context.fillText(display(value), x + columns[column] / 2, y + 10);
          }
          x += columns[column];
        });
        y += height;
      });
      context.font = '23px sans-serif';
      context.textAlign = 'right';
      context.fillText((page + 1) + ' / ' + pages.length, width - margin, y + 20);
      return new Promise((resolve, reject) => {
        image.toBlob(blob => {
          if (!blob) {
            reject(new Error('Nie udało się przygotować PNG.'));
            return;
          }
          const suffix = pages.length > 1 ? '-' + (page + 1) : '';
          resolve(new File([blob], filename(archive) + suffix + '.png', {type: 'image/png'}));
        }, 'image/png');
      });
    }));
  }

  function pdf(archive) {
    const data = report(archive);
    const label = {style: 'tableHeader'};
    const definition = {
      pageSize: 'A4',
      pageMargins: [36, 36, 36, 42],
      info: {title: data.name},
      defaultStyle: {fontSize: 10, color: ink},
      footer: (page, count) => ({text: page + ' / ' + count, alignment: 'right', margin: [0, 12, 36, 0]}),
      styles: {
        tableHeader: {bold: true, fontSize: 9, fillColor: pale, alignment: 'center', margin: [0, 4, 0, 4]},
      },
      content: [
        {text: title, bold: true, fontSize: 14},
        {text: data.name, bold: true, fontSize: 20, margin: [0, 4, 0, 6]},
        {text: data.dates, margin: [0, 0, 0, 4]},
        {text: data.counts, margin: [0, 0, 0, 4]},
        {text: data.bigFish, bold: true, margin: [0, 0, 0, 12]},
        {
          layout: {
            hLineColor: () => line, vLineColor: () => line,
            paddingTop: () => 4, paddingBottom: () => 4,
          },
          table: {
            widths: [23, '*', 72, 59, 62, 53],
            headerRows: 2,
            dontBreakRows: true,
            body: [
              [
                {...label, text: headers[0], rowSpan: 2}, {...label, text: headers[1], rowSpan: 2},
                {...label, text: 'I tura', colSpan: 3}, {}, {}, {...label, text: headers[5], rowSpan: 2},
              ],
              [{}, {}, ...headers.slice(2, 5).map(text => ({...label, text})), {}],
              ...data.rows.map(row => row.map((value, column) => ({
                text: display(value), alignment: column === 1 ? 'left' : 'center',
              }))),
            ],
          },
        },
      ],
    };
    pdfMake.createPdf(definition).download(filename(archive) + '.pdf');
  }

  async function excel(archive) {
    const data = report(archive);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Klasyfikacja', {
      views: [{state: 'frozen', ySplit: 8}],
      pageSetup: {paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '7:8'},
    });
    sheet.columns = [7, 42, 17, 15, 15, 13].map(width => ({width}));
    [title, data.name, data.dates, data.counts, data.bigFish].forEach((value, index) => {
      const n = index + 1;
      sheet.mergeCells(n, 1, n, 6);
      const cell = sheet.getCell(n, 1);
      cell.value = value;
      cell.font = {name: 'Calibri', size: index === 1 ? 18 : index === 0 ? 14 : 11, bold: index < 2 || index === 4};
      cell.alignment = {wrapText: true, vertical: 'middle'};
      sheet.getRow(n).height = Math.max(index === 1 ? 27 : 18, Math.ceil(value.length / 90) * 18);
    });
    for (const column of [1, 2, 6]) {
      sheet.mergeCells(7, column, 8, column);
      sheet.getCell(7, column).value = headers[column - 1];
    }
    sheet.mergeCells('C7:E7');
    sheet.getCell('C7').value = 'I tura';
    headers.slice(2, 5).forEach((text, column) => { sheet.getCell(8, column + 3).value = text; });
    const border = {style: 'thin', color: {argb: 'FFC9DAD3'}};
    for (const n of [7, 8]) {
      sheet.getRow(n).height = n === 7 ? 19 : 32;
      for (let column = 1; column <= 6; column++) {
        const cell = sheet.getCell(n, column);
        cell.font = {name: 'Calibri', bold: true, color: {argb: 'FFFFFFFF'}};
        cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FF006454'}};
        cell.alignment = {vertical: 'middle', horizontal: 'center', wrapText: true};
        cell.border = {top: border, right: border, bottom: border, left: border};
      }
    }
    for (const values of data.rows) {
      const row = sheet.addRow(values);
      row.height = Math.max(16, Math.ceil(values[1].length / 40) * 16);
      for (let column = 1; column <= 6; column++) {
        const cell = row.getCell(column);
        cell.font = {name: 'Calibri', size: 11};
        cell.alignment = {vertical: 'middle', horizontal: column === 2 ? 'left' : 'center', wrapText: true};
        cell.border = {top: border, right: border, bottom: border, left: border};
        if (row.number % 2) cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFEDF5F2'}};
      }
      row.getCell(3).numFmt = '0.0';
    }
    const bytes = await workbook.xlsx.writeBuffer();
    download(new Blob([bytes], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),
      filename(archive) + '.xlsx');
  }

  return {download, pngPages, pdf, excel};
})();
