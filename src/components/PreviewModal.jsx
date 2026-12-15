import { useEffect, useMemo, useRef, useState } from 'react'
import { Close, Description, Download, Edit, GridView, Image as ImageIcon } from '@mui/icons-material'
import { Button, IconButton } from '@mui/material'
import ChartView from './ChartView.jsx'
import { createDocumentLayout } from '../exports/documentLayout.js'

function PaginatedDocumentPreview({ layout }) {
  const firstPageRef = useRef(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const page = firstPageRef.current
    if (!page) return undefined
    const updateScale = () => setScale(page.clientWidth / layout.pageWidth)
    updateScale()
    const observer = new ResizeObserver(updateScale)
    observer.observe(page)
    return () => observer.disconnect()
  }, [layout.pageWidth, layout.pages.length])

  const renderBlock = (block, index) => {
    const style = { left: block.left * scale, top: block.top * scale, width: block.width * scale }
    if (block.type === 'text') return <div className="document-text-block" key={`${block.type}-${index}`} style={{ ...style, fontSize: block.size * scale, lineHeight: `${block.lineHeight * scale}px`, color: block.ink, fontWeight: block.bold ? 700 : 400 }}>{block.lines.map((line, lineIndex) => <div key={lineIndex}>{line || '\u00a0'}</div>)}</div>
    if (block.type === 'rich-text') return <div className="document-text-block document-rich-text-block" key={`${block.type}-${index}`} style={{ ...style, fontSize: block.size * scale, lineHeight: `${block.lineHeight * scale}px`, color: block.ink }}>{block.richLines.map((line, lineIndex) => <div key={lineIndex}>{line.map((run, runIndex) => <span key={runIndex} style={{ fontWeight: run.bold ? 700 : 400, fontStyle: run.italic ? 'italic' : 'normal', textDecoration: run.underline ? 'underline' : 'none' }}>{run.text}</span>)}</div>)}</div>
    if (block.type === 'field') return <div className="document-field-block" key={`${block.type}-${index}`} style={{ ...style, height: block.height * scale }}><div className="document-field-label" style={{ top: 2 * scale, left: 8 * scale, fontSize: 9 * scale, lineHeight: `${13 * scale}px` }}>{block.labelLines.map((line, lineIndex) => <div key={lineIndex}>{line}</div>)}</div><div className="document-field-value" style={{ top: (4 + block.labelLines.length * 13) * scale, left: 8 * scale, fontSize: 10 * scale, lineHeight: `${15 * scale}px` }}>{block.valueLines.map((line, lineIndex) => <div key={lineIndex}>{line}</div>)}</div></div>
    return <div className={`document-table-row ${block.type}`} key={`${block.type}-${index}`} style={{ ...style, height: block.height * scale, gridTemplateColumns: block.widths.map((width) => `${width * scale}px`).join(' ') }}>{block.cells.map((lines, cellIndex) => <div className={`document-table-cell ${block.numericColumns[cellIndex] && block.type !== 'table-header' ? 'is-numeric' : ''}`} key={cellIndex} style={{ fontSize: 9 * scale, lineHeight: `${14 * scale}px` }}>{lines.map((line, lineIndex) => <div key={lineIndex}>{line || '\u00a0'}</div>)}</div>)}</div>
  }

  return <div className="document-pages" aria-label={`Document preview, ${layout.pages.length} pages`}>
    {layout.pages.map((page, pageIndex) => <article className="paper paginated-document-page" key={pageIndex} ref={pageIndex === 0 ? firstPageRef : undefined} style={{ aspectRatio: `${layout.pageWidth} / ${layout.pageHeight}` }}>
      <div className="document-page-header" style={{ left: layout.marginLeft * scale, right: layout.marginRight * scale, top: 25 * scale, fontSize: 8 * scale }}><strong>{layout.header}</strong><span>{layout.date}</span></div>
      <div className="document-header-rule" style={{ left: layout.marginLeft * scale, right: layout.marginRight * scale, top: 49 * scale }} />
      {page.blocks.map(renderBlock)}
      <div className="document-footer-rule" style={{ left: layout.marginLeft * scale, right: layout.marginRight * scale, top: (layout.footerTop - 12) * scale }} />
      <footer className="document-page-footer" style={{ left: layout.marginLeft * scale, right: layout.marginRight * scale, top: layout.footerTop * scale, fontSize: 8 * scale }}><span>Prepared with Report Studio</span><span>Page {pageIndex + 1} of {layout.pages.length}</span></footer>
    </article>)}
  </div>
}

function ChartPreview({ report }) {
  return <div className="preview-chart-card">
    <div className="chart-preview-heading"><div><span className="eyebrow">CHART PREVIEW</span><h2>{report.title || 'Untitled chart'}</h2><p>{report.description}</p></div><span className="chart-kind">{report.chartType} chart</span></div>
    <div className="chart-preview-area"><ChartView report={report} /></div>
  </div>
}

function PdfPreview({ url }) {
  return url ? <div className="pdf-viewer"><iframe src={url} title="PDF report preview" /></div> : <div className="pdf-loading" role="status">Preparing your PDF preview…</div>
}

export default function PreviewModal({ report, onClose, onEdit }) {
  const modalRef = useRef(null)
  const [pdfUrl, setPdfUrl] = useState('')
  const documentLayout = useMemo(() => ['document', 'pdf', 'table', 'excel'].includes(report.type) ? createDocumentLayout(report) : null, [report])

  useEffect(() => {
    if (report.type !== 'pdf') { setPdfUrl(''); return undefined }
    let active = true
    let url = ''
    import('../exports/pdf.js').then(({ createPdfBlobUrl }) => {
      if (!active) return
      url = createPdfBlobUrl(report)
      setPdfUrl(url)
    })
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [report])

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const closeButton = modalRef.current?.querySelector('.modal-header button')
    closeButton?.focus()
    const keydown = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
      if (event.key !== 'Tab') return
      const controls = [...modalRef.current.querySelectorAll('button:not([disabled]), iframe')]
      if (!controls.length) return
      const first = controls[0]; const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', keydown)
    return () => { window.removeEventListener('keydown', keydown); previouslyFocused?.focus?.() }
  }, [])

  const download = (format) => {
    if (report.type === 'document' || report.type === 'pdf') import('../exports/pdf.js').then(({ downloadPdf }) => downloadPdf(report))
    else if (report.type === 'table' && format === 'csv') import('../exports/sheets.js').then(({ downloadTableCsv }) => downloadTableCsv(report))
    else if (report.type === 'table' || report.type === 'excel') import('../exports/sheets.js').then(({ downloadExcel }) => downloadExcel(report))
  }

  const exportChart = (format) => {
    const svg = modalRef.current?.querySelector('.chart-frame svg')
    if (!svg) return
    import('../exports/images.js').then(({ exportChartSvg }) => exportChartSvg(svg, report, format))
  }

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="preview-modal" ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="preview-title">
      <header className="modal-header"><div className="modal-heading"><span className="eyebrow">FINAL REVIEW</span><h2 id="preview-title">Preview report</h2></div>{documentLayout && <span className="document-page-count">{documentLayout.pages.length} {documentLayout.pages.length === 1 ? 'page' : 'pages'} · A4</span>}<IconButton className="icon-button" aria-label="Close preview" onClick={onClose}><Close sx={{ fontSize: 19 }} /></IconButton></header>
      <div className={`modal-content ${report.type === 'pdf' ? 'pdf-modal-content' : ''}`}>
        {report.type === 'document' ? <PaginatedDocumentPreview layout={documentLayout} />
          : report.type === 'pdf' ? <PdfPreview url={pdfUrl} />
            : report.type === 'chart' ? <ChartPreview report={report} />
              : <PaginatedDocumentPreview layout={documentLayout} />}
      </div>
      <footer className="modal-footer"><div className="preview-note"><span className="status-dot" />Preview reflects your latest edits</div><div className="modal-actions">
        <Button className="secondary-button" onClick={onEdit} startIcon={<Edit sx={{ fontSize: 15 }} />}>Edit</Button>
        {report.type === 'chart' ? <><Button className="secondary-button" onClick={() => exportChart('png')} startIcon={<ImageIcon sx={{ fontSize: 15 }} />}>PNG</Button><Button className="primary-button" onClick={() => exportChart('pdf')} startIcon={<Description sx={{ fontSize: 15 }} />}>PDF</Button></>
          : report.type === 'table' ? <><Button className="secondary-button" onClick={() => download('csv')} startIcon={<Description sx={{ fontSize: 15 }} />}>CSV</Button><Button className="primary-button" onClick={() => download('xlsx')} startIcon={<GridView sx={{ fontSize: 15 }} />}>XLSX</Button></>
            : <Button className="primary-button" onClick={() => download('pdf')} startIcon={<Download sx={{ fontSize: 16 }} />}>Download {report.type === 'excel' ? 'XLSX' : 'PDF'}</Button>}
      </div></footer>
    </section>
  </div>
}
