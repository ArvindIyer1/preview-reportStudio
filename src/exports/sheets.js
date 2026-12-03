import * as XLSX from 'xlsx'
import { safeName, reportRows } from './fileNames.js'

export function downloadTableCsv(report) {
  const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(reportRows(report)))
  const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${safeName(report.title)}.csv`; anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadExcel(report) {
  const workbook = XLSX.utils.book_new()
  const sheet = XLSX.utils.json_to_sheet(reportRows(report))
  XLSX.utils.book_append_sheet(workbook, sheet, (report.title || 'Report').slice(0, 31) || 'Report')
  XLSX.writeFile(workbook, `${safeName(report.title)}.xlsx`)
}
