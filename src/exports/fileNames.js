export const safeName = (title) => (title || 'report')
  .trim()
  .replace(/[^a-z0-9]+/gi, '-')
  .replace(/^-|-$/g, '')
  .toLowerCase() || 'report'

export const reportRows = (report) => report.rows.map((row) =>
  Object.fromEntries(report.columns.map((column) => [column.label, row[column.id] ?? ''])),
)
