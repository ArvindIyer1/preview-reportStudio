import { jsPDF } from 'jspdf'
import { richTextRuns } from '../data/richText.js'

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const LEFT = 52
const RIGHT = 52
const CONTENT_TOP = 76
const CONTENT_BOTTOM = 780
const FOOTER_TOP = 808
const CONTENT_WIDTH = PAGE_WIDTH - LEFT - RIGHT

function color(hex) {
  const value = hex.replace('#', '')
  return [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16))
}

export function createDocumentLayout(report) {
  const measure = new jsPDF({ unit: 'pt', format: 'a4' })
  const pages = [{ blocks: [] }]
  let pageIndex = 0
  let y = CONTENT_TOP
  const page = () => pages[pageIndex]
  const nextPage = () => { pages.push({ blocks: [] }); pageIndex += 1; y = CONTENT_TOP }

  const wrap = (text, size, bold, width = CONTENT_WIDTH) => {
    measure.setFont('helvetica', bold ? 'bold' : 'normal')
    measure.setFontSize(size)
    return measure.splitTextToSize(String(text ?? ''), width)
  }

  const addText = (text, options = {}) => {
    const { size = 10, bold = false, lineHeight = size * 1.55, gap = 12, ink = '#34445b', keepWithNext = 0 } = options
    const lines = wrap(text, size, bold)
    if (lines.length === 0) { y += gap; return }
    if (keepWithNext && y + lines.length * lineHeight + gap + keepWithNext > CONTENT_BOTTOM) nextPage()
    let cursor = 0
    while (cursor < lines.length) {
      const capacity = Math.floor((CONTENT_BOTTOM - y) / lineHeight)
      if (!capacity) { nextPage(); continue }
      const chunk = lines.slice(cursor, cursor + capacity)
      page().blocks.push({ type: 'text', lines: chunk, top: y, left: LEFT, width: CONTENT_WIDTH, size, lineHeight, bold, ink })
      y += chunk.length * lineHeight
      cursor += chunk.length
      if (cursor < lines.length) nextPage()
    }
    y += gap
  }

  const addRichText = (text, options = {}) => {
    const { size = 10, lineHeight = size * 1.55, gap = 17, ink = '#526174' } = options
    const lines = [[]]
    let lineWidth = 0
    const pushRun = (target, run) => {
      const last = target[target.length - 1]
      if (last && last.bold === run.bold && last.italic === run.italic && last.underline === run.underline) last.text += run.text
      else target.push({ ...run })
    }
    richTextRuns(text).forEach((run) => {
      const parts = run.text.split(/(\s+)/).filter(Boolean)
      parts.forEach((part) => {
        if (part.includes('\n')) {
          part.split('\n').forEach((segment, index, all) => {
            if (segment) {
              measure.setFont('helvetica', run.bold && run.italic ? 'bolditalic' : run.bold ? 'bold' : run.italic ? 'italic' : 'normal')
              measure.setFontSize(size)
              pushRun(lines[lines.length - 1], { ...run, text: segment })
              lineWidth += measure.getTextWidth(segment)
            }
            if (index < all.length - 1) { lines.push([]); lineWidth = 0 }
          })
          return
        }
        measure.setFont('helvetica', run.bold && run.italic ? 'bolditalic' : run.bold ? 'bold' : run.italic ? 'italic' : 'normal')
        measure.setFontSize(size)
        const partWidth = measure.getTextWidth(part)
        if (!/^\s+$/.test(part) && lineWidth + partWidth > CONTENT_WIDTH && lines[lines.length - 1].length) {
          lines.push([])
          lineWidth = 0
          const trimmed = part.replace(/^\s+/, '')
          const trimmedWidth = measure.getTextWidth(trimmed)
          pushRun(lines[lines.length - 1], { ...run, text: trimmed })
          lineWidth += trimmedWidth
        } else {
          pushRun(lines[lines.length - 1], { ...run, text: part })
          lineWidth += partWidth
        }
      })
    })
    if (lines.length === 1 && !lines[0].length) lines[0].push({ text: '' })
    let cursor = 0
    while (cursor < lines.length) {
      const capacity = Math.floor((CONTENT_BOTTOM - y) / lineHeight)
      if (!capacity) { nextPage(); continue }
      const chunk = lines.slice(cursor, cursor + capacity)
      page().blocks.push({ type: 'rich-text', richLines: chunk, top: y, left: LEFT, width: CONTENT_WIDTH, size, lineHeight, ink })
      y += chunk.length * lineHeight
      cursor += chunk.length
      if (cursor < lines.length) nextPage()
    }
    y += gap
  }

  const title = report.title || 'Untitled report'
  addText(title, { size: 22, bold: true, lineHeight: 27, gap: 8, ink: '#17243a' })
  const subtitle = report.subtitle || report.description
  if (subtitle) addText(subtitle, { size: 10, lineHeight: 15, gap: 12, ink: '#64748b' })
  if (report.author) addText(`Prepared by ${report.author}${report.date ? `  ·  ${report.date}` : ''}`, { size: 9, lineHeight: 13, gap: 18, ink: '#64748b' })

  if (report.layout === 'form' && report.fields) {
    report.fields.forEach((field) => {
      const labelLines = wrap(field.label || 'Field', 9, false, CONTENT_WIDTH - 20)
      const valueLines = wrap(field.value || '—', 10, false, CONTENT_WIDTH - 20)
      const rowHeight = labelLines.length * 13 + valueLines.length * 15 + 15
      if (y + rowHeight > CONTENT_BOTTOM) nextPage()
      page().blocks.push({ type: 'field', top: y, left: LEFT, width: CONTENT_WIDTH, height: rowHeight, labelLines, valueLines })
      y += rowHeight + 5
    })
  } else {
    (report.sections || []).forEach((section) => {
      const heading = section.heading || 'Untitled section'
      const body = section.body || 'Add content to this section in the editor.'
      const bodyFirstLineHeight = 15.5
      addText(heading, { size: 13, bold: true, lineHeight: 19, gap: 7, ink: '#203045', keepWithNext: bodyFirstLineHeight })
      addRichText(body, { size: 10, lineHeight: 15.5, gap: 17, ink: '#526174' })
    })
  }

  if (report.columns?.length) {
    const rows = report.rows || []
    const widths = report.columns.map(() => CONTENT_WIDTH / report.columns.length)
    const numericColumns = report.columns.map((column) => {
      const values = rows.map((row) => String(row[column.id] ?? '').replace(/[,$%\s]/g, '')).filter(Boolean)
      return values.length > 0 && values.every((value) => /^-?\d+(\.\d+)?$/.test(value))
    })
    const headerCells = report.columns.map((column, index) => wrap(column.label, 9, true, widths[index] - 14))
    const rowHeight = (cells) => Math.max(...cells.map((lines) => lines.length), 1) * 14 + 12
    const addTableRow = (cells, type, forcedHeight) => {
      const height = forcedHeight ?? rowHeight(cells)
      if (height > CONTENT_BOTTOM - CONTENT_TOP) return false
      if (y + height > CONTENT_BOTTOM) nextPage()
      page().blocks.push({ type, top: y, left: LEFT, width: CONTENT_WIDTH, height, widths, cells, numericColumns })
      y += height
      return true
    }
    addTableRow(headerCells, 'table-header')
    rows.forEach((row) => {
      const cells = report.columns.map((column, index) => wrap(row[column.id] ?? '', 9, false, widths[index] - 14))
      const height = rowHeight(cells)
      if (height <= CONTENT_BOTTOM - CONTENT_TOP) {
        if (y + height > CONTENT_BOTTOM) { nextPage(); addTableRow(headerCells, 'table-header') }
        addTableRow(cells, 'table-row', height)
      } else {
        const maxLines = Math.max(...cells.map((lines) => lines.length))
        let offset = 0
        while (offset < maxLines) {
          if (y + 40 > CONTENT_BOTTOM) { nextPage(); addTableRow(headerCells, 'table-header') }
          const lineCapacity = Math.max(1, Math.floor((CONTENT_BOTTOM - y - 12) / 14))
          const fragment = cells.map((lines) => lines.slice(offset, offset + lineCapacity))
          const fragmentHeight = Math.max(...fragment.map((lines) => lines.length), 1) * 14 + 12
          addTableRow(fragment, 'table-row', fragmentHeight)
          offset += lineCapacity
        }
      }
    })
  }

  return { pages, pageWidth: PAGE_WIDTH, pageHeight: PAGE_HEIGHT, contentWidth: CONTENT_WIDTH, marginLeft: LEFT, marginRight: RIGHT, footerTop: FOOTER_TOP, header: 'REPORT STUDIO', date: report.date || '' }
}

export function drawDocumentLayout(pdf, layout) {
  layout.pages.forEach((page, index) => {
    if (index > 0) pdf.addPage('a4', 'portrait')
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8); pdf.setTextColor(0, 65, 192)
    pdf.text(layout.header, layout.marginLeft, 37)
    if (layout.date) { pdf.setFont('helvetica', 'normal'); pdf.setTextColor(100, 116, 139); pdf.text(layout.date, layout.pageWidth - layout.marginRight, 37, { align: 'right' }) }
    pdf.setDrawColor(221, 227, 236); pdf.setLineWidth(0.6); pdf.line(layout.marginLeft, 49, layout.pageWidth - layout.marginRight, 49)

    page.blocks.forEach((block) => {
      if (block.type === 'text') {
        pdf.setFont('helvetica', block.bold ? 'bold' : 'normal'); pdf.setFontSize(block.size); pdf.setTextColor(...color(block.ink))
        pdf.text(block.lines, block.left, block.top + block.size, { lineHeightFactor: block.lineHeight / block.size })
      } else if (block.type === 'rich-text') {
        block.richLines.forEach((line, lineIndex) => {
          let x = block.left
          const baseline = block.top + block.size + lineIndex * block.lineHeight
          line.forEach((run) => {
            const style = run.bold && run.italic ? 'bolditalic' : run.bold ? 'bold' : run.italic ? 'italic' : 'normal'
            pdf.setFont('helvetica', style); pdf.setFontSize(block.size); pdf.setTextColor(...color(block.ink))
            pdf.text(run.text, x, baseline)
            const width = pdf.getTextWidth(run.text)
            if (run.underline && width) { pdf.setDrawColor(...color(block.ink)); pdf.setLineWidth(0.5); pdf.line(x, baseline + 1, x + width, baseline + 1) }
            x += width
          })
        })
      } else if (block.type === 'field') {
        pdf.setDrawColor(221, 227, 236); pdf.line(block.left, block.top + block.height, block.left + block.width, block.top + block.height)
        pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); pdf.setTextColor(100, 116, 139); pdf.text(block.labelLines, block.left + 8, block.top + 12)
        pdf.setFontSize(10); pdf.setTextColor(52, 68, 91); pdf.text(block.valueLines, block.left + 8, block.top + 12 + block.labelLines.length * 13 + 2)
      } else {
        let x = block.left
        const header = block.type === 'table-header'
        if (header) { pdf.setFillColor(244, 246, 249); pdf.rect(block.left, block.top, block.width, block.height, 'F') }
        pdf.setDrawColor(221, 227, 236); pdf.setLineWidth(0.5); pdf.line(block.left, block.top + block.height, block.left + block.width, block.top + block.height)
        block.cells.forEach((lines, cellIndex) => {
          pdf.setFont('helvetica', header ? 'bold' : 'normal'); pdf.setFontSize(9); pdf.setTextColor(...(header ? [64, 81, 106] : [52, 68, 91]))
          const numeric = !header && block.numericColumns[cellIndex]
          pdf.text(lines, numeric ? x + block.widths[cellIndex] - 7 : x + 7, block.top + 14, { align: numeric ? 'right' : 'left', maxWidth: block.widths[cellIndex] - 14, lineHeightFactor: 14 / 9 })
          x += block.widths[cellIndex]
        })
      }
    })

    pdf.setDrawColor(221, 227, 236); pdf.setLineWidth(0.6); pdf.line(layout.marginLeft, layout.footerTop - 12, layout.pageWidth - layout.marginRight, layout.footerTop - 12)
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(100, 116, 139)
    pdf.text('Prepared with Report Studio', layout.marginLeft, layout.footerTop)
    pdf.text(`Page ${index + 1} of ${layout.pages.length}`, layout.pageWidth - layout.marginRight, layout.footerTop, { align: 'right' })
  })
}
