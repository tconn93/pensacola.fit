/**
 * CSV generation utility (RFC 4180 compliant).
 * Properly escapes commas, double quotes, and newlines in values.
 */

/**
 * Escape a single CSV field value.
 * - Fields containing commas, double quotes, or newlines are wrapped in double quotes.
 * - Internal double quotes are doubled.
 */
function escapeField(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  // If the field contains a comma, double quote, or newline, it must be quoted
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generate an RFC 4180 compliant CSV string.
 * @param columns - header column names
 * @param rows - array of row arrays; each row must have the same length as columns
 * @returns CSV string with \r\n line endings per RFC 4180
 */
export function generateCSV(columns: string[], rows: unknown[][]): string {
  const header = columns.map(escapeField).join(',');
  const body = rows.map((row) => row.map(escapeField).join(','));
  return [header, ...body].join('\r\n') + '\r\n';
}
