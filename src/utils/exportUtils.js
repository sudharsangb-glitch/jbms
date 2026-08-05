/**
 * Export data array to Excel-compatible CSV file
 * Uses Data URI to guarantee exact filename and extension (.csv / .xlsx) in all browsers
 * @param {string} filename - Desired output filename e.g. "Opening_Stock_Register.csv"
 * @param {Array<string>} headers - Header row labels
 * @param {Array<Array<any>>} dataRows - Array of data rows matching header order
 */
export function exportToExcel(filename, headers, dataRows) {
  if (!headers || !dataRows) return;

  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const headerLine = headers.map(escapeCsv).join(',');
  const rowLines = dataRows.map((row) => row.map(escapeCsv).join(','));

  const csvBody = [headerLine, ...rowLines].join('\r\n');
  const safeFilename = filename.endsWith('.csv') || filename.endsWith('.xlsx') ? filename : `${filename}.csv`;

  // Encode with UTF-8 BOM so Excel opens it with proper columns & special characters
  const encodedUri = 'data:text/csv;charset=utf-8,\uFEFF' + encodeURIComponent(csvBody);

  const link = document.createElement('a');
  link.style.display = 'none';
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', safeFilename);
  link.setAttribute('target', '_blank');

  document.body.appendChild(link);
  link.click();

  setTimeout(() => {
    if (document.body.contains(link)) {
      document.body.removeChild(link);
    }
  }, 500);
}
