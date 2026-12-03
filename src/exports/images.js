import { safeName } from './fileNames.js'

export function downloadChartPng(dataUrl, report) {
  const anchor = document.createElement('a'); anchor.href = dataUrl; anchor.download = `${safeName(report.title)}.png`; anchor.click()
}

export function exportChartSvg(svg, report, format = 'png') {
  if (!svg) return
  const clone = svg.cloneNode(true)
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', '1200')
  clone.setAttribute('height', '640')
  const image = new Image()
  image.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 2400
    canvas.height = 1280
    const context = canvas.getContext('2d')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/png')
    if (format === 'png') downloadChartPng(dataUrl, report)
    else import('./pdf.js').then(({ downloadChartPdf }) => downloadChartPdf(dataUrl, report))
  }
  image.onerror = () => window.alert('The chart could not be exported. Please try again.')
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`
}
