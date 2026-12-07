import { initialReports } from './reports.js'

export const REPORTS_STORAGE_KEY = 'report-studio-reports-v1'

function cloneReports(reports) {
  return structuredClone(reports)
}

function isValidReportCollection(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return Object.entries(initialReports).every(([key]) => {
    const report = value[key]
    if (!report || typeof report !== 'object' || Array.isArray(report)
      || report.type !== key || typeof report.title !== 'string') return false
    if (key === 'document' || key === 'pdf') {
      if (key === 'document' && report.layout === 'form') {
        return Array.isArray(report.fields) && report.fields.every((field) => field && typeof field.id === 'string')
      }
      return Array.isArray(report.sections) && report.sections.every((section) => section && typeof section.id === 'string')
    }
    if (key === 'table' || key === 'excel') {
      return Array.isArray(report.columns) && report.columns.every((column) => column && typeof column.id === 'string')
        && Array.isArray(report.rows) && report.rows.every((row) => row && typeof row.id === 'string')
    }
    return Array.isArray(report.labels) && Array.isArray(report.series)
      && report.series.every((series) => series && typeof series.id === 'string' && Array.isArray(series.values))
  })
}

export function loadReports() {
  try {
    const serialized = window.localStorage.getItem(REPORTS_STORAGE_KEY)
    if (serialized === null) return { reports: cloneReports(initialReports), source: 'defaults', error: null }
    const parsed = JSON.parse(serialized)
    if (!isValidReportCollection(parsed)) {
      return { reports: cloneReports(initialReports), source: 'defaults', error: 'Saved reports were invalid. Defaults were loaded.' }
    }
    return { reports: parsed, source: 'storage', error: null }
  } catch (error) {
    return { reports: cloneReports(initialReports), source: 'defaults', error: 'Saved reports could not be read from this browser.' }
  }
}

export function saveReports(reports) {
  try {
    window.localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(reports))
    return { ok: true, error: null }
  } catch (error) {
    return { ok: false, error: 'Reports could not be saved. Browser storage may be unavailable or full.' }
  }
}

export function clearSavedReports() {
  try {
    window.localStorage.removeItem(REPORTS_STORAGE_KEY)
    return { ok: true, error: null }
  } catch (error) {
    return { ok: false, error: 'Saved reports could not be cleared.' }
  }
}
