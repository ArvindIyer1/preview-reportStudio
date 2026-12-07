import { Bold, Italic, Plus, Trash2, Underline } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { normalizeRichText } from '../data/richText.js'

function TextField({ label, value, onChange, multiline = false, placeholder, className = '' }) {
  const Control = multiline ? 'textarea' : 'input'
  return <label className={`field ${className}`}><span>{label}</span><Control value={value ?? ''} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} rows={multiline ? 4 : undefined} /></label>
}
function AutoResizeTextarea({ value, onChange, label, className = '' }) {
  const textareaRef = useRef(null)
  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    const fitContent = () => {
      textarea.style.height = 'auto'
      textarea.style.height = `${textarea.scrollHeight}px`
    }
    fitContent()
    const observer = new ResizeObserver(fitContent)
    observer.observe(textarea)
    return () => observer.disconnect()
  }, [value])
  return <textarea ref={textareaRef} className={className} aria-label={label} value={value ?? ''} rows={1} wrap="soft" onChange={(event) => onChange(event.target.value)} />
}

function TableEditor({ report, update }) {
  const changeColumn = (id, label) => update({ ...report, columns: report.columns.map((column) => column.id === id ? { ...column, label } : column) })
  const changeCell = (rowId, columnId, value) => update({ ...report, rows: report.rows.map((row) => row.id === rowId ? { ...row, [columnId]: value } : row) })
  const addColumn = () => { const id = `col-${Date.now()}`; update({ ...report, columns: [...report.columns, { id, label: 'New column' }], rows: report.rows.map((row) => ({ ...row, [id]: '' })) }) }
  const addRow = () => update({ ...report, rows: [...report.rows, { id: `row-${Date.now()}`, ...Object.fromEntries(report.columns.map((column) => [column.id, ''])) }] })
  const actionWidth = 32
  const dataWidth = `calc((100% - ${actionWidth}px) / ${Math.max(report.columns.length, 1)})`
  return <><div className="grid-scroll"><table className="edit-table"><colgroup>{report.columns.map((column) => <col key={column.id} style={{ width: dataWidth }} />)}<col style={{ width: `${actionWidth}px` }} /></colgroup><thead><tr>{report.columns.map((column) => <th key={column.id}><AutoResizeTextarea className="table-edit-control table-header-control" label="Column name" value={column.label} onChange={(value) => changeColumn(column.id, value)} /></th>)}<th className="row-action-head" aria-hidden="true" /></tr></thead><tbody>{report.rows.map((row) => <tr key={row.id}>{report.columns.map((column) => <td key={column.id}><AutoResizeTextarea className="table-edit-control" label={`${column.label} value`} value={row[column.id]} onChange={(value) => changeCell(row.id, column.id, value)} /></td>)}<td className="row-action-cell"><button className="icon-button small" aria-label="Remove row" onClick={() => update({ ...report, rows: report.rows.filter((item) => item.id !== row.id) })}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div><div className="inline-actions"><button className="text-button" onClick={addRow}><Plus size={15} /> Add row</button><button className="text-button" onClick={addColumn}><Plus size={15} /> Add column</button></div></>
}

function RichTextField({ value, onChange, label }) {
  const editorRef = useRef(null)
  const nextChangeMode = useRef('typing')
  const [activeFormats, setActiveFormats] = useState({ bold: false, italic: false, underline: false })

  useLayoutEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    const normalized = normalizeRichText(value)
    if (normalizeRichText(editor.innerHTML) !== normalized) editor.innerHTML = normalized
  }, [value])

  const updateFormats = () => {
    setActiveFormats({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
    })
  }
  const commit = () => {
    onChange(normalizeRichText(editorRef.current?.innerHTML), { coalesceKey: nextChangeMode.current === 'typing' ? `rich:${label}` : null })
    nextChangeMode.current = 'typing'
  }
  const format = (command) => {
    editorRef.current?.focus()
    nextChangeMode.current = 'format'
    document.execCommand(command, false)
    commit()
    updateFormats()
  }

  return <div className="rich-text-field">
    <div className="format-toolbar" role="toolbar" aria-label={`${label} formatting`}>
      <button type="button" className={`format-button ${activeFormats.bold ? 'active' : ''}`} aria-label="Bold" title="Bold" aria-pressed={activeFormats.bold} onMouseDown={(event) => event.preventDefault()} onClick={() => format('bold')}><Bold size={16} /></button>
      <button type="button" className={`format-button ${activeFormats.italic ? 'active' : ''}`} aria-label="Italic" title="Italic" aria-pressed={activeFormats.italic} onMouseDown={(event) => event.preventDefault()} onClick={() => format('italic')}><Italic size={16} /></button>
      <button type="button" className={`format-button ${activeFormats.underline ? 'active' : ''}`} aria-label="Underline" title="Underline" aria-pressed={activeFormats.underline} onMouseDown={(event) => event.preventDefault()} onClick={() => format('underline')}><Underline size={16} /></button>
    </div>
    <div ref={editorRef} className="rich-text-editor" contentEditable role="textbox" aria-label={label} aria-multiline="true" suppressContentEditableWarning onInput={commit} onKeyUp={updateFormats} onMouseUp={updateFormats} onFocus={updateFormats} />
  </div>
}

function SectionsEditor({ report, update }) {
  const edit = (id, key, value, options) => update({ ...report, sections: report.sections.map((section) => section.id === id ? { ...section, [key]: value } : section) }, options)
  return <div className="section-editor-list">{report.sections.map((section, index) => <div className="section-editor" key={section.id}><div className="section-editor-heading"><span>Section {index + 1}</span><button className="icon-button small destructive-button" aria-label={`Remove section ${index + 1}`} title="Remove section" onClick={() => update({ ...report, sections: report.sections.filter((item) => item.id !== section.id) })}><Trash2 size={14} /></button></div><TextField label="Heading" value={section.heading} onChange={(value) => edit(section.id, 'heading', value)} placeholder="Section heading" /><label className="field"><span>Content</span><RichTextField label={`Section ${index + 1} content`} value={section.body} onChange={(value, options) => edit(section.id, 'body', value, options)} /></label></div>)}<button className="text-button add-section-button" onClick={() => update({ ...report, sections: [...report.sections, { id: `section-${Date.now()}`, heading: 'New section', body: '' }] })}><Plus size={15} /> Add section</button></div>
}

function FormFieldsEditor({ report, update }) {
  const updateField = (id, key, value) => update({
    ...report,
    fields: report.fields.map((field) => field.id === id ? { ...field, [key]: value } : field),
  })
  return <div className="section-editor-list">
    {report.fields.map((field, index) => <div className="section-editor" key={field.id}>
      <div className="section-editor-heading"><span>FIELD {String(index + 1).padStart(2, '0')}</span><button className="icon-button small" aria-label="Remove form field" onClick={() => update({ ...report, fields: report.fields.filter((item) => item.id !== field.id) })}><Trash2 size={14} /></button></div>
      <TextField label="Label" value={field.label} onChange={(value) => updateField(field.id, 'label', value)} placeholder="Field label" />
      <TextField label="Value" value={field.value} onChange={(value) => updateField(field.id, 'value', value)} placeholder="Enter a value" />
    </div>)}
    <button className="text-button" onClick={() => update({ ...report, fields: [...report.fields, { id: `field-${Date.now()}`, label: 'New field', value: '' }] })}><Plus size={15} /> Add field</button>
  </div>
}

export default function TypeEditor({ report, update }) {
  const fields = <><TextField className={report.type === 'document' ? 'document-title-field' : ''} label="Title" value={report.title} onChange={(value) => update({ ...report, title: value })} placeholder="Give your report a title" /><TextField className={report.type === 'document' ? 'document-subtitle-field' : ''} label={report.type === 'document' || report.type === 'pdf' ? 'Subtitle' : 'Description'} value={report.subtitle ?? report.description} onChange={(value) => update({ ...report, ...(report.subtitle !== undefined ? { subtitle: value } : { description: value }) })} placeholder="Add a short description" /></>
  if (report.type === 'document' || report.type === 'pdf') return <>
    <div className="field-stack">
      {fields}
      {report.type === 'document' && <>
        <label className="field"><span>Content format</span><select value={report.layout || 'document'} onChange={(event) => update({ ...report, layout: event.target.value, fields: event.target.value === 'form' ? (report.fields || [{ id: `field-${Date.now()}`, label: 'Name', value: '' }]) : report.fields })}><option value="document">Document</option><option value="form">Form</option></select></label>
        <div className="two-fields"><TextField label="Author" value={report.author} onChange={(value) => update({ ...report, author: value })} placeholder="Your name" /><TextField label="Date" value={report.date} onChange={(value) => update({ ...report, date: value })} placeholder="Date" /></div>
      </>}
    </div>
    {report.type === 'document' && report.layout === 'form'
      ? <FormFieldsEditor report={report} update={update} />
      : <SectionsEditor report={report} update={update} />}
  </>
  if (report.type === 'table' || report.type === 'excel') return <><div className="field-stack">{fields}</div><TableEditor report={report} update={update} /></>
  return <><div className="field-stack">{fields}<label className="field"><span>Chart style</span><select value={report.chartType} onChange={(e) => update({ ...report, chartType: e.target.value })}><option value="bar">Bar chart</option><option value="line">Line chart</option><option value="pie">Pie chart</option></select></label></div><div className="chart-data-editor"><div className="chart-data-title">Chart data <span>Values separated with commas</span></div>{report.series.map((series) => <div className="series-row" key={series.id}><TextField label="Series name" value={series.name} onChange={(value) => update({ ...report, series: report.series.map((item) => item.id === series.id ? { ...item, name: value } : item) })} /><TextField label="Values" value={series.values.join(', ')} onChange={(value) => update({ ...report, series: report.series.map((item) => item.id === series.id ? { ...item, values: value.split(',').map((number) => Number(number.trim()) || 0) } : item) })} placeholder="32, 41, 37, 54" /></div>)}<TextField label="Category labels" value={report.labels.join(', ')} onChange={(value) => update({ ...report, labels: value.split(',').map((label) => label.trim()) })} placeholder="Jan, Feb, Mar" /></div></>
}
