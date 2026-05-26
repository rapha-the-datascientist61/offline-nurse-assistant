// Tiny CSV builder. Pure functions — no Expo / RN deps.
// Output is UTF-8 with a BOM so Excel/Sheets detect the encoding correctly
// (otherwise accented patient names render as mojibake on Windows Excel).

const BOM = '﻿';

export type CsvCell = string | number | boolean | null | undefined;

export function escapeCsvCell(value: CsvCell): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.length === 0) return '';
  const needsQuotes = /[",\r\n]/.test(str);
  if (!needsQuotes) return str;
  return `"${str.replace(/"/g, '""')}"`;
}

export function buildCsv(headers: string[], rows: CsvCell[][]): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  // CRLF line endings — most universally compatible with desktop spreadsheets.
  return BOM + lines.join('\r\n') + '\r\n';
}
