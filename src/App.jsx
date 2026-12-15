import { useEffect, useRef, useState } from 'react'
import { BarChart as BarChartIcon, Download, Description, GridView, MoreHoriz, DarkMode, Redo, TableChart, Undo, Visibility, WbSunny, Add } from '@mui/icons-material'
import { Button, CssBaseline, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, TextField, ThemeProvider, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { useMemo } from 'react'
import { createAppTheme } from './theme.js'
import TypeEditor from './components/Editors.jsx'
import ChartView from './components/ChartView.jsx'
import PreviewModal from './components/PreviewModal.jsx'
import { initialReports, reportTypes } from './data/reports.js'
import { loadReports, saveReports } from './data/reportStorage.js'
import { loadTheme, saveTheme } from './data/themeStorage.js'
import { richTextToReact } from './data/richText.js'

const icons = { document: Description, table: TableChart, chart: BarChartIcon, pdf: Description, excel: GridView }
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
      {report.sections.map((section, index) => <section key={section.id} className="canvas-section"><div className="canvas-section-count">{String(index + 1).padStart(2, '0')}</div><div><h2>{section.heading || 'Section heading'}</h2><p>{richTextToReact(section.body || 'Your writing will appear here as you edit.')}</p></div></section>)}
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

function AppContent({ setThemeMode }) {
  const [loaded] = useState(loadReports)
  const [reports, setReports] = useState(() => loaded.reports)
  const reportsRef = useRef(reports)
  reportsRef.current = reports
  const historyRef = useRef({ past: [], future: [], groupKey: '', lastAt: 0 })
  const [historyRevision, setHistoryRevision] = useState(0)
  const [theme, setTheme] = useState(() => {
    const preference = loadTheme()
    document.documentElement.dataset.theme = preference
    return preference
  })
  const [saveStatus, setSaveStatus] = useState(() => loaded.error
    ? { state: 'failed', message: loaded.error, savedAt: null }
    : { state: loaded.source === 'storage' ? 'saved' : 'idle', message: '', savedAt: null })
  const [activeType, setActiveType] = useState('document')
  const [isPreviewOpen, setPreviewOpen] = useState(false)
  const [mobilePane, setMobilePane] = useState('editor')
  const [zoom, setZoom] = useState('fit')
  const [settingsAnchor, setSettingsAnchor] = useState(null)
  const [fitScale, setFitScale] = useState(1)
  const paperStageRef = useRef(null)
  const report = reports[activeType]
  const updateReport = (nextReport, options = {}) => {
    const current = reportsRef.current
    if (JSON.stringify(current[activeType]) === JSON.stringify(nextReport)) return
    const history = historyRef.current
    const now = Date.now()
    const grouped = options.coalesceKey && history.groupKey === options.coalesceKey && now - history.lastAt < 900
    if (!grouped) history.past = [...history.past, structuredClone(current)].slice(-100)
    history.future = []
    history.groupKey = options.coalesceKey || ''
    history.lastAt = now
    const updated = { ...current, [activeType]: nextReport }
    reportsRef.current = updated
    setReports(updated)
    setHistoryRevision((value) => value + 1)
  }

  const replaceReports = (next) => {
    const current = reportsRef.current
    historyRef.current.past = [...historyRef.current.past, structuredClone(current)].slice(-100)
    historyRef.current.future = []
    historyRef.current.groupKey = ''
    reportsRef.current = next
    setReports(next)
    setHistoryRevision((value) => value + 1)
  }

  const undo = () => {
    const history = historyRef.current
    if (!history.past.length) return
    const past = [...history.past]
    const previous = past.pop()
    history.future = [...history.future, structuredClone(reportsRef.current)]
    history.past = past
    history.groupKey = ''
    reportsRef.current = previous
    setReports(previous)
    setHistoryRevision((value) => value + 1)
  }

  const redo = () => {
    const history = historyRef.current
    if (!history.future.length) return
    const future = [...history.future]
    const next = future.pop()
    history.past = [...history.past, structuredClone(reportsRef.current)]
    history.future = future
    history.groupKey = ''
    reportsRef.current = next
    setReports(next)
    setHistoryRevision((value) => value + 1)
  }

  const changeTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = nextTheme
    setTheme(nextTheme)
    setThemeMode(nextTheme)
    saveTheme(nextTheme)
  }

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

  useEffect(() => {
    const stage = paperStageRef.current
    if (!stage) return undefined
    const updateFit = () => setFitScale(Math.min(1, Math.max(0.35, (stage.clientWidth - 44) / 595)))
    updateFit()
    const observer = new ResizeObserver(updateFit)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  const resetReports = (event) => {
    event.currentTarget.closest('details')?.removeAttribute('open')
    const confirmed = window.confirm('Reset to Default Reports? Your current locally saved reports will be replaced with the original default reports.')
    if (!confirmed) return
    const defaults = structuredClone(initialReports)
    replaceReports(defaults)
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
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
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
  return <div className="app-shell" data-theme={theme} data-history-revision={historyRevision}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><GridView sx={{ fontSize: 17 }} /></div><span>Report Studio</span></div>
      <div className="topbar-divider" />
      <div className="topbar-title"><ActiveIcon sx={{ fontSize: 17 }} /><TextField className="report-title-input" aria-label="Report title" variant="standard" value={report.title} onChange={(event) => updateReport({ ...report, title: event.target.value })} /></div>
      <div className="topbar-spacer" />
      <div className="topbar-actions">
        <div className="save-status" role="status" aria-live="polite" title={saveStatus.message || undefined}>
          <span className={`save-status-dot ${saveStatus.state}`} />
          <span>{saveStatus.state === 'idle' ? 'Loading...' : saveStatus.state === 'saving' ? 'Saving...' : saveStatus.state === 'failed' ? 'Save failed' : 'Saved'}</span>
          {saveStatus.state === 'saved' && saveStatus.savedAt && <time dateTime={saveStatus.savedAt.toISOString()}> · {saveStatus.savedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>}
        </div>
        <div className="history-actions" aria-label="Edit history">
          <IconButton className="icon-button" aria-label="Undo" title="Undo (⌘Z)" disabled={!historyRef.current.past.length} onClick={undo}><Undo sx={{ fontSize: 17 }} /></IconButton>
          <IconButton className="icon-button" aria-label="Redo" title="Redo (⌘⇧Z)" disabled={!historyRef.current.future.length} onClick={redo}><Redo sx={{ fontSize: 17 }} /></IconButton>
        </div>
        <IconButton className="icon-button theme-toggle" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} onClick={changeTheme}>{theme === 'dark' ? <WbSunny sx={{ fontSize: 17 }} /> : <DarkMode sx={{ fontSize: 17 }} />}</IconButton>
        <div className="settings-menu"><Button className="settings-trigger" aria-label="Report settings" onClick={(event) => setSettingsAnchor(event.currentTarget)}><MoreHoriz sx={{ fontSize: 17 }} /><span>More</span></Button><Menu anchorEl={settingsAnchor} open={Boolean(settingsAnchor)} onClose={() => setSettingsAnchor(null)}><MenuItem onClick={(event) => { setSettingsAnchor(null); resetReports(event) }}>Reset to Default Reports</MenuItem></Menu></div>
        <Button className="primary-button download-button" onClick={downloadCurrent} startIcon={<Download sx={{ fontSize: 16 }} />}>Download</Button><Button className="secondary-button preview-button" onClick={() => setPreviewOpen(true)} startIcon={<Visibility sx={{ fontSize: 16 }} />}>Preview</Button>
      </div>
    </header>

    <div className="app-body">
      <aside className="sidebar" aria-label="Report navigation">
        <Button className="new-report-button" aria-label="Create new report" title="Create new report" onClick={() => { setActiveType('document'); replaceReports({ ...reportsRef.current, document: { ...structuredClone(initialReports.document), title: 'Untitled report' } }) }} startIcon={<Add sx={{ fontSize: 17 }} />}><span>New report</span></Button>
        <div className="side-section-label">CONTENT</div>
        <nav className="format-nav" aria-label="Report formats"><List disablePadding>{visibleTypes.map((item) => {
          const ItemIcon = icons[item.id]
          return <ListItemButton key={item.id} className={`format-item ${activeType === item.id ? 'active' : ''}`} aria-current={activeType === item.id ? 'page' : undefined} onClick={() => setActiveType(item.id)}><ListItemIcon><ItemIcon sx={{ fontSize: 17 }} /></ListItemIcon><ListItemText primary={item.label} />{activeType === item.id && <span className="active-bar" />}</ListItemButton>
        })}</List></nav>
      </aside>

      <main className="main-area">
        <ToggleButtonGroup className="mobile-workspace-switch" exclusive value={mobilePane} aria-label="Workspace view" onChange={(_, value) => { if (value) setMobilePane(value) }}><ToggleButton value="editor">Editor</ToggleButton><ToggleButton value="preview">Preview</ToggleButton></ToggleButtonGroup>
        <div className={`editor-layout mobile-${mobilePane}`}>
          <section className="editor-panel" aria-label="Report editor">
            <div className="panel-title-row"><div><span className="eyebrow">{report.type === 'document' ? (report.layout === 'form' ? 'FORM CONTENT' : 'DOCUMENT CONTENT') : `${report.type.toUpperCase()} DATA`}</span><h2>Edit {report.type === 'document' && report.layout === 'form' ? 'form' : report.type}</h2></div></div>
            <div className={`editor-scroll ${report.type === 'document' && report.layout !== 'form' ? 'document-editor' : ''}`}><TypeEditor report={report} update={updateReport} /></div>
          </section>
          <section className="canvas-area" aria-label="Document canvas">
            <div className="canvas-toolbar"><span className="canvas-live-label"><span className="status-dot" />Live canvas</span><label className="zoom-control"><span>Zoom</span><TextField select size="small" variant="outlined" value={zoom} onChange={(event) => setZoom(event.target.value)} aria-label="Preview zoom">{[{ value: 'fit', label: 'Fit' }, { value: '0.75', label: '75%' }, { value: '0.9', label: '90%' }, { value: '1', label: '100%' }].map((option) => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}</TextField></label></div>
            <div className="paper-stage" ref={paperStageRef} style={{ '--preview-zoom': zoom === 'fit' ? fitScale : Number(zoom) }}><Canvas report={report} /></div>
          </section>
        </div>
      </main>
    </div>
    {isPreviewOpen && <PreviewModal report={report} onClose={() => setPreviewOpen(false)} onEdit={() => setPreviewOpen(false)} />}
  </div>
}

export default function App() {
  const [mode, setMode] = useState(() => loadTheme())
  const theme = useMemo(() => createAppTheme(mode), [mode])
  return <ThemeProvider theme={theme}><CssBaseline /><AppContent setThemeMode={setMode} /></ThemeProvider>
}
