/**
 * One CSV cell. Two separate dangers are handled:
 * 1. Commas, quotes and new lines would break the file, so such cells are quoted.
 * 2. Excel and Sheets run cells starting with = + - @ (or tab / return) as formulas.
 *    A leading apostrophe makes them plain text.
 */
export function csvCell(value: string): string {
  const safe = /^\s*[=+\-@\t\r]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: string[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
