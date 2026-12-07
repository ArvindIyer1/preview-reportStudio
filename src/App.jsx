import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, BarChart3, Eye, FilePlus2, FileSpreadsheet, FileText, LayoutGrid, MoreHorizontal, Table2 } from 'lucide-react'
import TypeEditor from './components/Editors.jsx'
import ChartView from './components/ChartView.jsx'
import PreviewModal from './components/PreviewModal.jsx'
import { initialReports, reportTypes } from './data/reports.js'
import { loadReports, saveReports } from './data/reportStorage.js'

const icons = { document: FileText, table: Table2, chart: BarChart3, pdf: FileText, excel: FileSpreadsheet }
const visibleTypes = reportTypes.filter(({ id }) => ['document', 'table', 'chart'].includes(id))

function isNumericColumn(report, column) {
  const values = report.rows.map((row) => String(row[column.id] ?? '').replace(/[,$%\s]/g, '')).filter(Boolean)
  return values.length > 0 && values.every((value) => /^-?\d+(\.\d+)?$/.test(value))
}

function DocumentCanvas({ report }) {
  const isForm = report.layout === 'form'
  return <article className="paper canvas-document">
    <div className="canvas-doc-top"><span className="eyebrow">{isForm ? 'FORM' : 'REPORT STUDIO'}</span><span className="doc-page-mark">{report.date || 'DRAFT'}</span></div>
    <h1>{report.title || 'Untitled report'}</h1>
    <p className="paper-subtitle">{report.subtitle || report.description || 'Add a subtitle to introduce your report.'}</p>
    {report.author && <div className="canvas-byline">Prepared by <strong>{report.author}</strong><span>·</span>{report.date}</div>}
    {isForm ? <div className="canvas-form-fields">{report.fields.map((field, index) => <div className="canvas-form-field" key={field.id}><span>{String(index + 1).padStart(2, '0')} · {field.label || 'Field label'}</span><strong>{field.value || 'Enter a value'}</strong></div>)}</div> : <>
      <div className="canvas-rule" />
      {report.sections.map((section, index) => <section key={section.id} className="canvas-section"><div className="canvas-section-count">{String(index + 1).padStart(2, '0')}</div><div><h2>{section.heading || 'Section heading'}</h2><p>{section.body || 'Your writing will appear here as you edit.'}</p></div></section>)}
    </>}
    <div className="canvas-bottom"><span>CONFIDENTIAL · FOR REVIEW</span><span>01</span></div>
  </article>
}

function TableCanvas({ report }) {
  const numericColumns = new Set(report.columns.filter((column) => isNumericColumn(report, column)).map((column) => column.id))
  return <article className="paper canvas-table">
    <div className="canvas-doc-top"><span className="eyebrow">DATA TABLE</span><span className="doc-page-mark">REPORT STUDIO</span></div>
    <h1>{report.title || 'Untitled report'}</h1>
    <p className="paper-subtitle">{report.description || 'Add a description to give this report context.'}</p>
    <div className="canvas-preview-table"><table className="preview-table"><thead><tr>{report.columns.map((column) => <th className={numericColumns.has(column.id) ? 'is-numeric' : ''} key={column.id}>{column.label}</th>)}</tr></thead><tbody>{report.rows.slice(0, 8).map((row) => <tr key={row.id}>{report.columns.map((column) => <td className={numericColumns.has(column.id) ? 'is-numeric' : ''} key={column.id}>{row[column.id] || '—'}</td>)}</tr>)}</tbody></table></div>
    <span className="canvas-footnote">{report.rows.length} {report.rows.length === 1 ? 'record' : 'records'}</span>
  </article>
}

function ChartCanvas({ report }) {
  return <article className="paper canvas-chart">
    <div className="canvas-chart-header"><span className="eyebrow">{report.chartType.toUpperCase()} CHART</span><h1>{report.title || 'Untitled chart'}</h1><p>{report.description}</p></div>
    <div className="canvas-chart-plot"><ChartView report={report} /></div>
  </article>
}

function Canvas({ report }) {
  if (report.type === 'chart') return <ChartCanvas report={report} />
  if (report.type === 'table') return <TableCanvas report={report} />
  return <DocumentCanvas report={report} />
}

export default function App() {
  const [loaded] = useState(loadReports)
  const [reports, setReports] = useState(() => loaded.reports)
  const reportsRef = useRef(reports)
  reportsRef.current = reports
  const [saveStatus, setSaveStatus] = useState(() => loaded.error
    ? { state: 'failed', message: loaded.error, savedAt: null }
    : { state: loaded.source === 'storage' ? 'saved' : 'idle', message: '', savedAt: null })
  const [activeType, setActiveType] = useState('document')
  const [isPreviewOpen, setPreviewOpen] = useState(false)
  const report = reports[activeType]
  const updateReport = (nextReport) => setReports((current) => ({ ...current, [activeType]: nextReport }))

  useEffect(() => {
    setSaveStatus((current) => ({ ...current, state: 'saving', message: '' }))
    const timeout = window.setTimeout(() => {
      const result = saveReports(reports)
      setSaveStatus(result.ok
        ? { state: 'saved', message: '', savedAt: new Date() }
        : { state: 'failed', message: result.error, savedAt: null })
    }, 400)
    return () => window.clearTimeout(timeout)
  }, [reports])

  useEffect(() => {
    const flushSave = () => {
      const result = saveReports(reportsRef.current)
      setSaveStatus(result.ok
        ? { state: 'saved', message: '', savedAt: new Date() }
        : { state: 'failed', message: result.error, savedAt: null })
    }
    window.addEventListener('pagehide', flushSave)
    return () => window.removeEventListener('pagehide', flushSave)
  }, [])

  const resetReports = (event) => {
    event.currentTarget.closest('details')?.removeAttribute('open')
    const confirmed = window.confirm('Reset to Default Reports? Your current locally saved reports will be replaced with the original default reports.')
    if (!confirmed) return
    const defaults = structuredClone(initialReports)
    setReports(defaults)
    setActiveType('document')
    setSaveStatus({ state: 'saving', message: '', savedAt: null })
    const result = saveReports(defaults)
    setSaveStatus(result.ok
      ? { state: 'saved', message: '', savedAt: new Date() }
      : { state: 'failed', message: result.error, savedAt: null })
  }

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault()
        setPreviewOpen(true)
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  const downloadCurrent = async () => {
    if (report.type === 'document') {
      const { downloadPdf } = await import('./exports/pdf.js')
      downloadPdf(report)
    } else if (report.type === 'table') {
      const { downloadTableCsv } = await import('./exports/sheets.js')
      downloadTableCsv(report)
    } else {
      const svg = document.querySelector('.canvas-area .chart-frame svg')
      if (!svg) { setPreviewOpen(true); return }
      const { exportChartSvg } = await import('./exports/images.js')
      exportChartSvg(svg, report, 'png')
    }
  }

  const ActiveIcon = icons[activeType]
  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><LayoutGrid size={17} strokeWidth={2.3} /></div><span>Report Studio</span></div>
      <div className="topbar-divider" />
      <div className="topbar-title"><ActiveIcon size={17} /><input className="report-title-input" aria-label="Report title" value={report.title} onChange={(event) => updateReport({ ...report, title: event.target.value })} /></div>
      <div className="topbar-spacer" />
      <div className="topbar-actions">
        <div className="save-status" role="status" aria-live="polite" title={saveStatus.message || undefined}>
          <span className={`save-status-dot ${saveStatus.state}`} />
          <span>{saveStatus.state === 'idle' ? 'Loading...' : saveStatus.state === 'saving' ? 'Saving...' : saveStatus.state === 'failed' ? 'Save failed' : 'Saved'}</span>
          {saveStatus.state === 'saved' && saveStatus.savedAt && <time dateTime={saveStatus.savedAt.toISOString()}> · {saveStatus.savedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>}
        </div>
        <details className="settings-menu">
          <summary aria-label="Report settings"><MoreHorizontal size={17} /><span>More</span></summary>
          <div className="settings-popover"><button type="button" onClick={resetReports}>Reset to Default Reports</button></div>
        </details>
        <button className="secondary-button download-button" onClick={downloadCurrent}><ArrowDownToLine size={16} />Download</button><button className="primary-button preview-button" onClick={() => setPreviewOpen(true)}><Eye size={16} />Preview</button>
      </div>
    </header>

    <div className="app-body">
      <aside className="sidebar" aria-label="Report navigation">
        <button className="new-report-button" aria-label="Create new report" title="Create new report" onClick={() => { setActiveType('document'); setReports((current) => ({ ...current, document: { ...structuredClone(initialReports.document), title: 'Untitled report' } })) }}><FilePlus2 size={17} /><span>New report</span></button>
        <div className="side-section-label">CONTENT</div>
        <nav className="format-nav" aria-label="Report formats">{visibleTypes.map((item) => {
          const ItemIcon = icons[item.id]
          return <button key={item.id} className={`format-item ${activeType === item.id ? 'active' : ''}`} aria-current={activeType === item.id ? 'page' : undefined} onClick={() => setActiveType(item.id)}><ItemIcon size={17} /><span>{item.label}</span>{activeType === item.id && <span className="active-bar" />}</button>
        })}</nav>
      </aside>

      <main className="main-area">
        <div className="editor-layout">
          <section className="editor-panel" aria-label="Report editor">
            <div className="panel-title-row"><div><span className="eyebrow">{report.type === 'document' ? (report.layout === 'form' ? 'FORM CONTENT' : 'DOCUMENT CONTENT') : `${report.type.toUpperCase()} DATA`}</span><h2>Edit {report.type === 'document' && report.layout === 'form' ? 'form' : report.type}</h2></div></div>
            <div className="editor-scroll"><TypeEditor report={report} update={updateReport} /></div>
          </section>
          <section className="canvas-area" aria-label="Document canvas">
            <div className="canvas-toolbar"><span className="canvas-live-label"><span className="status-dot" />Live canvas</span><span className="canvas-page-label">Page 1</span></div>
            <div className="paper-stage"><Canvas report={report} /></div>
          </section>
        </div>
      </main>
    </div>
    {isPreviewOpen && <PreviewModal report={report} onClose={() => setPreviewOpen(false)} onEdit={() => setPreviewOpen(false)} />}
  </div>
}
