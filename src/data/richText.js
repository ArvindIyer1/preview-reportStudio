import { createElement } from 'react'

function parseBody(value) {
  const text = String(value ?? '')
  const wrapper = document.createElement('div')
  wrapper.innerHTML = text
  return wrapper
}

function serializeSafeNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = document.createElement('span')
    text.textContent = node.nodeValue
    return text.innerHTML
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return ''
  const tag = node.tagName.toLowerCase()
  if (tag === 'br') return '<br>'
  const children = [...node.childNodes].map(serializeSafeNode).join('')
  if (tag === 'strong' || tag === 'b') return `<strong>${children}</strong>`
  if (tag === 'em' || tag === 'i') return `<em>${children}</em>`
  if (tag === 'u') return `<u>${children}</u>`
  if (tag === 'div' || tag === 'p') return `${children}<br>`
  return children
}

export function normalizeRichText(value) {
  try {
    return [...parseBody(value).childNodes].map(serializeSafeNode).join('').replace(/(?:<br>)+$/, '')
  } catch {
    return String(value ?? '')
  }
}

function nodeToReact(node, key) {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue
  if (node.nodeType !== Node.ELEMENT_NODE) return null
  const tag = node.tagName.toLowerCase()
  if (tag === 'br') return createElement('br', { key })
  const children = [...node.childNodes].map((child, index) => nodeToReact(child, `${key}-${index}`))
  if (tag === 'b' || tag === 'strong') return createElement('strong', { key }, children)
  if (tag === 'i' || tag === 'em') return createElement('em', { key }, children)
  if (tag === 'u') return createElement('u', { key }, children)
  if (tag === 'div' || tag === 'p') return createElement('span', { key }, ...children, createElement('br', { key: `${key}-break` }))
  return createElement('span', { key }, children)
}

export function richTextToReact(value) {
  try {
    return [...parseBody(value).childNodes].map((node, index) => nodeToReact(node, `text-${index}`))
  } catch {
    return String(value ?? '')
  }
}

export function richTextRuns(value) {
  try {
    const wrapper = parseBody(value)
    const runs = []
    const visit = (node, style = {}) => {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.nodeValue) runs.push({ text: node.nodeValue, ...style })
        return
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return
      const tag = node.tagName.toLowerCase()
      if (tag === 'br' || tag === 'div' || tag === 'p') runs.push({ text: '\n', ...style })
      const nextStyle = {
        bold: style.bold || tag === 'b' || tag === 'strong',
        italic: style.italic || tag === 'i' || tag === 'em',
        underline: style.underline || tag === 'u',
      }
      node.childNodes.forEach((child) => visit(child, nextStyle))
    }
    wrapper.childNodes.forEach((node) => visit(node))
    return runs
  } catch {
    return [{ text: String(value ?? '') }]
  }
}
