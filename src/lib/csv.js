/**
 * Génère et télécharge un fichier CSV lisible par Excel / LibreOffice.
 * Séparateur « ; » (locale française), BOM UTF-8 pour les accents.
 *
 * @param {string} filename nom du fichier (extension .csv ajoutée si absente)
 * @param {Array<{label: string, value: string|number}>} columns en-têtes
 * @param {Array<Array<string|number>>} rows lignes de valeurs
 */
export function downloadCsv(filename, columns, rows) {
  const escapeCell = (value) => {
    const text = value === null || value === undefined ? '' : String(value);
    if (/[";\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };

  const lines = [
    columns.map((column) => escapeCell(column.label)).join(';'),
    ...rows.map((row) => row.map(escapeCell).join(';')),
  ];

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = /\.csv$/i.test(filename) ? filename : `${filename}.csv`;
  link.href = url;
  link.download = safeName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Laisse au navigateur le temps de démarrer le téléchargement avant de révoquer l'URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default downloadCsv;
