import { jsPDF } from 'jspdf'
import { safeName } from './fileNames.js'
import { createDocumentLayout, drawDocumentLayout } from './documentLayout.js'

export function buildPdf(report) {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' })
  const layout = createDocumentLayout(report)
  drawDocumentLayout(pdf, layout)
  return pdf
}

export function downloadPdf(report) {
  buildPdf(report).save(`${safeName(report.title)}.pdf`)
}

export function createPdfBlobUrl(report) {
  return URL.createObjectURL(buildPdf(report).output('blob'))
}

export function downloadChartPdf(dataUrl, report) {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  const width = pdf.internal.pageSize.getWidth(); const height = pdf.internal.pageSize.getHeight()
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(20); pdf.setTextColor(25, 33, 45); pdf.text(report.title || 'Chart', 44, 50)
  if (report.description) { pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10); pdf.setTextColor(105, 115, 129); pdf.text(report.description, 44, 70) }
  pdf.addImage(dataUrl, 'PNG', 48, 92, width - 96, height - 140)
  pdf.save(`${safeName(report.title)}.pdf`)
}
