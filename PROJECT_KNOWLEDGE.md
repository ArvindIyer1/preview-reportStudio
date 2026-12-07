# Report Studio: Project Knowledge Guide

This guide describes the implementation in this repository as inspected on 4 December 2026. It is grounded in `src/`, `package.json`, Vite/Tailwind configuration, and `index.html`. References use repository-relative paths. No application source was changed to create this document.

## 1. What the application is

Report Studio is a browser-only React application for editing one in-memory document, table, or chart at a time, seeing a live canvas, opening a more print-oriented preview, and exporting selected formats. Its starter examples are a quarterly review, a project delivery table, and monthly revenue chart.

The problem it addresses is assembling a small report in a single interface and quickly checking/exporting it. The likely user is someone preparing a simple internal update or presentation artifact. That audience is an inference from the UI and sample content, not a user restriction implemented in code.

This is a front-end prototype, not a hosted report service. There is no server, database, sign-in, cloud save, collaboration, uploaded data, or persistence across reloads. “New report” resets the document example; it does not create a named report collection. Browser state disappears when the page reloads.

### Main implemented capabilities

- Edit document title, subtitle, author/date, sections, or switch document to a simple form and edit its fields.
- Edit table title/description, column labels, cell values, and add/remove rows or add columns.
- Edit chart title/description, chart style (bar, line, pie), series names/numeric values, and category labels.
- View an always-rendered live canvas and a modal preview.
- Export document and the `pdf` sample as PDF; table as CSV or XLSX; chart as PNG or PDF from the modal.
- Keyboard shortcut Ctrl/Cmd+Enter opens the preview; Escape closes it.

The sidebar exposes only `document`, `table`, and `chart`. Although `src/data/reports.js` seeds `pdf` and `excel` objects, there is no sidebar route to them. The `pdf`/`excel` branches in editors/previews/exports therefore exist but are not reachable through the ordinary navigation. There is no standalone “PDF format workspace” or “Excel format workspace.”

## 2. Full user workflow

1. `index.html` loads `/src/main.jsx`; React mounts `App` in `#root`.
2. `App` clones `initialReports`, selects `document`, and shows the editor plus `Canvas`.
3. The user switches among the three visible formats in the sidebar. Each format has its own object in the `reports` state map.
4. The user edits controlled inputs. `TypeEditor` and its child editors call `update`; `App.updateReport` replaces the current entry in `reports`.
5. React renders the editor and live canvas from the updated `report` object. No save button is needed; updates are in memory immediately.
6. Preview opens `PreviewModal` with the current object. The modal selects a document/table layout, chart rendering, or generated PDF viewer based on `report.type`.
7. Download action selects an export function. Those functions build a file from the passed report object and ask the browser to download it.
8. Switching formats preserves their separate in-memory objects. “New report” resets only the document object and selects it.

## 3. Startup and deployment model

`index.html` provides metadata, title, viewport settings, a `#root` div, and the module script. `src/main.jsx` imports CSS, calls `createRoot(...)`, and renders `<App />` inside `React.StrictMode`. Vite serves this during development and bundles it for production. Strict Mode can intentionally repeat some development lifecycle work to reveal unsafe effects; it is not a second production app.

`vite.config.js` enables the React plugin and manually splits Recharts, D3 packages, and React packages into chunks. `package.json` provides `npm run dev`, `npm run build`, and `npm run preview` scripts. Tailwind scans the HTML and JS/JSX files, while `src/styles.css` contains the actual extensive custom CSS design. There is no `vercel.json` or deployment workflow in this repository. Vercel deployment is therefore a reasonable hosting route, not something configured or verified by these files: connect the repository, use `npm run build`, and publish Vite’s default `dist` output. No Vercel-specific redirects, environment settings, or backend functions are implemented.

## 4. Architecture and dependency map

```mermaid
flowchart TD
  HTML[index.html] --> Main[src/main.jsx]
  Main --> App[src/App.jsx]
  Data[src/data/reports.js] --> App
  App --> Editors[components/Editors.jsx]
  App --> Canvas[DocumentCanvas / TableCanvas / ChartCanvas]
  ChartCanvas --> ChartView[components/ChartView.jsx]
  App --> Modal[components/PreviewModal.jsx]
  Modal --> Layout[exports/documentLayout.js]
  Modal --> ChartView
  App --> PDF[exports/pdf.js]
  App --> Sheets[exports/sheets.js]
  App --> Images[exports/images.js]
  Modal --> PDF
  Modal --> Sheets
  Modal --> Images
  PDF --> Layout
  PDF --> Names[exports/fileNames.js]
  Sheets --> Names
  Images --> Names
  CSS[src/styles.css] --> Main
```

State and UI orchestration are concentrated in `App.jsx`; editing controls are grouped in `Editors.jsx`; chart drawing is shared by live canvas and modal; document pagination is a shared layout model used for preview and PDF drawing; exports are separate utility modules. This is a lightweight component architecture, not a formal state-management library or a layered backend architecture.

## 5. File-by-file guide

| File | Purpose, contents, and connections |
|---|---|
| `index.html` | Browser entry document, metadata and `#root`; loads `src/main.jsx`. |
| `src/main.jsx` | React entry point; imports `App` and `styles.css`, creates the React root, renders in Strict Mode. Receives no application data. |
| `src/App.jsx` | Main application, report-state owner, navigation, top bar, live canvases, shortcut, download dispatch. Initializes from `initialReports`; passes current `report` and `updateReport` to editor, `report` to canvas/modal. |
| `src/data/reports.js` | `reportTypes` labels and `initialReports` object containing five sample shapes. No behavior; consumed by `App`. |
| `src/components/Editors.jsx` | `TextField`, auto-sizing textarea, `TableEditor`, `SectionsEditor`, `FormFieldsEditor`, default `TypeEditor`. Receives `report` and `update`; emits new report values through callbacks. |
| `src/components/ChartView.jsx` | Recharts rendering shared by chart canvas and chart modal. Receives a report; maps labels and series to Recharts row objects. |
| `src/components/PreviewModal.jsx` | Dialog, preview selection, scaling, PDF blob preview, focus/keyboard handling, preview export buttons. Receives `report`, `onClose`, `onEdit`; local state is PDF URL. |
| `src/exports/documentLayout.js` | Computes A4-sized pages and blocks from report content, then draws those blocks to jsPDF. Exports `createDocumentLayout` and `drawDocumentLayout`; used by PDF and modal preview. |
| `src/exports/pdf.js` | `buildPdf`, `downloadPdf`, `createPdfBlobUrl`, and `downloadChartPdf`. Uses jsPDF and shared layout. |
| `src/exports/sheets.js` | Converts table rows to CSV/XLSX via SheetJS. Creates a Blob URL for CSV and workbook for XLSX. |
| `src/exports/images.js` | Serializes Recharts SVG, rasterizes it through browser `Image` and `canvas`, downloads PNG or passes PNG data URL to chart PDF generation. |
| `src/exports/fileNames.js` | Sanitizes download filenames and maps internal table row keys to displayed column labels. |
| `src/styles.css` | Tailwind directives plus custom CSS for shell, editors, canvas, modal, chart, and responsive breakpoints. Imported by `main.jsx`. |
| `package.json` | Scripts and exact runtime/dev dependency declarations. No test or lint script is declared. |
| `vite.config.js` | React plugin and manual code splitting rules. |
| `tailwind.config.js` | Tailwind scan paths and empty theme extensions/plugins. |
| `postcss.config.js` | Runs Tailwind and Autoprefixer. |
| `AGENTS.md` | Project constraints/design direction. It says tests/build should be run after significant application changes; this documentation task does not change application code. |

### Important functions and components

- `App`: `isNumericColumn(report, column)`, `DocumentCanvas`, `TableCanvas`, `ChartCanvas`, `Canvas`, default `App`; state values `reports`, `activeType`, `isPreviewOpen`; callback `updateReport`; effects/listener; `downloadCurrent`.
- `Editors.jsx`: `TextField`, `AutoResizeTextarea`, `TableEditor`, `SectionsEditor`, `FormFieldsEditor`, `TypeEditor`.
- `PreviewModal.jsx`: `PaginatedDocumentPreview`, `ChartPreview`, `PdfPreview`, default `PreviewModal`.
- `ChartView.jsx`: `ChartTooltip`, default `ChartView`.
- Export functions: `createDocumentLayout`, `drawDocumentLayout`, `buildPdf`, `downloadPdf`, `createPdfBlobUrl`, `downloadChartPdf`, `downloadTableCsv`, `downloadExcel`, `downloadChartPng`, `exportChartSvg`, `safeName`, `reportRows`.

## 6. Component explanations

### `App`

`App` is the parent and owns the source of truth: `reports`, selected `activeType`, and `isPreviewOpen`. It derives `report = reports[activeType]`. `updateReport(nextReport)` uses a functional state setter to replace only the active key. The component renders navigation, title input, editor, and the live canvas. It passes `{ report, update }` to `TypeEditor`; the modal receives the same current `report` and close callbacks. The top title input directly changes `report.title` using an object spread. The `useEffect` adds/removes the global Ctrl/Cmd+Enter listener.

### Navigation and editor workspace

Navigation is inline in `App`, not a separate Navigation component. `visibleTypes` filters the data list to three IDs. Clicking an item changes `activeType`; active styling and `aria-current` follow that value. The “New report” button changes active type to document and resets that object from `initialReports.document`, overriding its title with “Untitled report.”

The workspace is also inline: `.editor-layout` contains an editor section and canvas section. `TypeEditor` chooses controls by `report.type` and, for documents, `report.layout`. It has no local state; its props are `report` and `update`. The editor’s small child functions receive values and callbacks. `TextField` is controlled (`value` and `onChange`). `AutoResizeTextarea` uses `useRef` and `useLayoutEffect` plus `ResizeObserver` to fit its height to content.

### Document and form editor

For `document` and the otherwise unreachable `pdf` report shape, `TypeEditor` renders title and subtitle/description fields and `SectionsEditor`. For `document`, it additionally renders format, author, and date. Choosing `form` initializes `fields` if absent; `FormFieldsEditor` edits labels/values, adds a field, and removes a field. `SectionsEditor` edits section heading/body and adds/removes sections. All updates use new arrays/objects and call the parent callback.

### Table editor

`TableEditor` edits labels with `changeColumn`, cells with `changeCell`, appends a column and empty values to every existing row with `addColumn`, creates an empty row with `addRow`, and removes rows with a filtered array. It receives the report and update callback. There is no remove-column control. It uses `Date.now()` IDs, which can collide if multiple items are added within the same millisecond.

### Chart editor and chart view

The chart editor is the final branch of `TypeEditor`: it edits title, description, chart style, series names/values, and labels. Comma-separated values are converted with `Number(trimmed) || 0`; invalid/blank values become zero. `ChartView` receives the chart report, maps labels into data records using `Object.fromEntries`, and chooses `BarChart`, `LineChart`, or `PieChart`. Series values are keyed by series name. A pie chart uses only the first series. Recharts supplies responsive SVG charts, tooltip, axes, grid, legend, and colored cells.

### Live canvases

`Canvas` selects `ChartCanvas`, `TableCanvas`, or `DocumentCanvas` by type. These are preview-like renderers, not editable document surfaces. `TableCanvas` shows at most eight rows; table modal and sheet exports use all rows. `DocumentCanvas` shows sections/form fields in a styled fixed-size paper area. The toolbar says “Page 1” regardless of content; the live canvas does not paginate.

### Preview modal

`PreviewModal` receives a report snapshot reference and callbacks. `useMemo` creates `documentLayout` for document/pdf/table/excel report types. A `useEffect` dynamically imports PDF generation to build a Blob URL only for `pdf` type. Another effect focuses the close button, closes on Escape, wraps Tab among a limited set of controls, and restores previous focus on cleanup. Clicking backdrop closes the dialog. `onEdit` is wired to the same close action.

It renders `PaginatedDocumentPreview` for document and table/excel types; a real generated PDF iframe for `pdf`; and `ChartPreview` for chart. Note: table modal therefore uses the paginated document table layout, while the app’s live table canvas uses a distinct HTML table. Footer buttons vary by type. There is no dedicated table preview component despite stale table-preview CSS rules.

## 7. Data flow and state management

The source of truth is `reports` in `App`, initialized lazily with `structuredClone(initialReports)`. It is a map keyed by report type. `activeType` selects one object. Edits are immutable replacements, not mutations of the old object.

```mermaid
flowchart LR
  Initial[src/data/reports.js: initialReports] --> Clone[structuredClone]
  Clone --> State[App: reports state]
  State --> Select[report = reports[activeType]]
  Select --> Editor[TypeEditor report prop]
  Editor --> Callback[update(nextReport)]
  Callback --> Update[setReports current => {...current, [activeType]: nextReport}]
  Update --> State
  Select --> Canvas[Canvas render]
  Select --> Modal[PreviewModal report prop]
  Select --> Export[downloadCurrent / modal download]
```

Examples:

- Title: top-level input calls `updateReport({ ...report, title: event.target.value })`.
- Table cell: `changeCell` maps `report.rows`; the matching row is copied and updated with computed property `[columnId]`; `update` sends a copied report upward.
- Row add/remove: `addRow` appends a row whose keys come from `report.columns`; removal filters by row ID.
- Chart data: the editor maps the matching series into a new series array. Values are parsed from comma-separated text. Labels likewise split and trim.
- Preview: `PreviewModal` receives the current derived `report` on render, so React rerenders it after edits. The note “Preview reflects your latest edits” is backed by this prop flow.
- Export: `downloadCurrent` closes over the render’s `report` value; click handlers in the modal similarly use their `report` prop. Each edit causes a new render with updated handlers, so ordinary clicks use latest state. There is no separate persisted export cache. Dynamic imports delay loading code, but the closure still passes the report captured by the current handler invocation.

`useMemo` avoids recalculating document layout unless the `report` object identity changes. `useCallback` is not used. The functional setter in `updateReport` protects against merging based on stale `reports` state, but the object supplied is derived from the current render. No external store, reducer, context, or local storage is used.

## 8. Preview and pagination details

Clicking Preview sets `isPreviewOpen` true; the modal mounts with the selected report. Ctrl/Cmd+Enter does the same. The modal chooses content by `report.type`.

`createDocumentLayout` in `exports/documentLayout.js` uses jsPDF’s text measurement (`splitTextToSize`) and point units. A4 is represented as 595.28 × 841.89 points. Content margins/constants are `LEFT=52`, `RIGHT=52`, `CONTENT_TOP=76`, `CONTENT_BOTTOM=780`, footer at 808. Text is wrapped and split into blocks. `addText` moves to a new page when blocks exceed available capacity; headings can request a small `keepWithNext` allowance. Form fields move as a whole if they do not fit. Table rows move to the next page, repeat header rows, and exceptionally tall cells are split across fragments. The page count is based on generated blocks.

The same `layout` is drawn in `PaginatedDocumentPreview` and `drawDocumentLayout` for PDF, keeping pagination/content structure aligned. Preview pages use `aspectRatio` from point dimensions and absolutely position scaled blocks. `ResizeObserver` measures the first page width and sets the scale; CSS width is constrained to 210mm. A4 dimensions are thus real in the layout model, though on-screen pixels depend on modal width and browser rendering.

Table and Excel type previews also call `createDocumentLayout`; the data table is appended after title/description. `TableCanvas` shows only eight rows, but modal layout and export include all rows. Long text wraps in the layout model. There are limits: oversized individual text chunks are split by line capacity; tall table rows are fragmented. Form field content is not split across pages as a field block; if an individual field exceeds an entire content page, `nextPage` is called and the oversized block can overflow. `DocumentCanvas` is a non-paginated live canvas and long content can extend beyond its paper presentation.

For the `pdf` report type only, the modal builds a PDF Blob URL and displays browser PDF UI in an iframe. URL cleanup revokes the prior generated URL on effect cleanup. The promise chain has no `.catch`, so PDF generation failure can leave a loading message and unhandled rejection.

## 9. Export system

| Format | Entry point | Transformation and browser download |
|---|---|---|
| Document PDF | `downloadCurrent` → `downloadPdf` → `buildPdf` | `createDocumentLayout(report)` creates positioned blocks; `drawDocumentLayout` draws text, lines, fields, and table rows into jsPDF A4; `pdf.save(...)` downloads a sanitized `.pdf`. |
| `pdf` sample PDF | Modal effect builds Blob URL; modal download uses `downloadPdf` | Same layout pipeline. The iframe preview is built from `buildPdf(report).output('blob')` and `URL.createObjectURL`. |
| Table CSV | App download or modal CSV button → `downloadTableCsv` | `reportRows` maps internal IDs to column labels; SheetJS `json_to_sheet` then `sheet_to_csv`; UTF-8 BOM is prepended; Blob URL and temporary anchor trigger download; URL revoked after 1 second. |
| Table XLSX | Modal XLSX button → `downloadExcel` | SheetJS makes workbook and worksheet from `reportRows`, appends one sheet (name capped at 31 characters), and `XLSX.writeFile` downloads `.xlsx`. |
| Chart PNG | Modal export or top Download → `exportChartSvg` | Finds Recharts SVG, clones it, sets namespace and 1200×640 dimensions, serializes XML to a data URL, loads it into `Image`, paints white background onto 2400×1280 canvas, converts with `toDataURL('image/png')`, triggers anchor download. |
| Chart PDF | Chart modal PDF button → `exportChartSvg` → `downloadChartPdf` | Same PNG raster image is embedded in a landscape A4 jsPDF with title/description, then saved. It is a raster chart inside PDF, not vector chart output. |

There is no `html-to-image` dependency or use. Browser `Blob`, object URLs, anchors, `Image`, `XMLSerializer`, and canvas are used directly. `downloadChartPng` accepts a data URL; chart path calls it after rasterization. The top Download for chart queries the live canvas SVG; if absent, it opens preview. The modal queries its own SVG. Exports dynamically import modules to defer loading until needed. There is no direct XLSX top-level download button, but XLSX is available from table modal.

Potential consistency caveat: PDF uses the shared layout model. Chart image is rasterized from whichever SVG is selected, and table export uses raw string cell values with displayed headings. The table live canvas caps visible rows at eight; CSV/XLSX and paginated preview do not. Thus “same source data” is true, but every presentation is not pixel-identical.

## 10. JavaScript and React concepts present

| Concept | Actual use |
|---|---|
| Functional components and JSX | All UI is functions returning JSX, e.g. `App`, `TypeEditor`, `ChartView`. |
| Props | `TypeEditor({ report, update })`, `PreviewModal({ report, onClose, onEdit })`, `ChartView({ report })`. |
| State / `useState` | `reports`, `activeType`, `isPreviewOpen`, preview `pdfUrl`, page `scale`. |
| `useEffect` | Global shortcut listener; PDF URL setup/cleanup; modal keyboard/focus; ResizeObserver setup in preview. |
| `useLayoutEffect` | Autosizes table textareas before paint. |
| `useMemo` | Caches computed document layout while `report` identity stays the same. |
| `useRef` | DOM references to textarea, modal, and first preview page. |
| `useCallback` | Not used. |
| Event handlers | Input `onChange`, button `onClick`, window `keydown`, backdrop `onMouseDown`. |
| Conditional rendering | Branching on report type/layout; modal and chart variants; optional author and active bar. |
| Lists and keys | `map` renders report types, sections, fields, rows, columns, series; IDs/indexes serve as keys. |
| Controlled inputs | Values derive from report props; events call parent update functions. |
| Composition | `App` composes editor, canvas and modal; shared `ChartView` appears in two contexts. |
| Mapping and array methods | `map`, `filter`, `forEach`, `slice`, `every`, `join`, `split`; `Object.fromEntries` builds rows. |
| Destructuring | Props and imported modules/functions use destructuring. |
| Spread/computed properties | `{ ...report, title }`; `{ ...row, [columnId]: value }`. |
| Immutable updates | New object/array copies are made for edits; nested matching row/section/series is copied. |
| Async operations | Dynamic `import()` and image `onload`/`onerror`; PDF preview import promise. |
| Error handling | Chart image errors call `window.alert`; missing chart SVG is guarded. Most promise operations do not catch failures; no general error boundary. |

## 11. Technology choices and trade-offs

These are partly evidence and partly reasoned interpretation. Evidence: dependencies/config are in `package.json` and `vite.config.js`. Rationale is inferred unless specifically stated.

| Choice | Why reasonable here / alternatives | Trade-offs and limits |
|---|---|---|
| React 18 + JSX | Component composition and reactive rendering suit an editor with live preview. Alternatives include vanilla JS or Vue. | App state is centralized in one component; no persistence or reducer. |
| Vite | Simple dev server/build for a browser app. Alternative: other bundlers/frameworks. | No server rendering/backend behavior is present. |
| Tailwind + custom CSS | Tailwind is configured, while most visual styles are custom CSS. Alternative: component CSS system. | Tailwind is mostly directives/config here; custom stylesheet is the principal design system. |
| Recharts | Existing declarative React charts cover bar/line/pie with responsive containers. Alternatives: D3 directly or chart libraries. | SVG export has to be manually rasterized; one series is used for pie; chart labels/values are not robustly validated. |
| jsPDF | Client-side PDF generation and text measurement supports offline-style export without server. Alternative: server PDF renderer/browser print. | Layout is custom and font set is limited to built-in Helvetica; manual pagination requires maintenance. |
| SheetJS `xlsx` | Converts JSON-shaped rows to CSV and workbook easily. Alternative: hand-written CSV or server exports. | Values are exported as strings; no formatting/formulas/schema validation. |
| Lucide React | Consistent icons as React components. Alternative: inline SVG or another icon set. | Small dependency; icons need accessible labels where controls are icon-only. |
| Dynamic imports | Export modules are loaded at action time, and Vite chunk splitting is configured. | Async failures are mostly not handled; first-click work may take longer. |
| Browser-only state | Keeps prototype simple and avoids infrastructure. | Reload loses work; no multi-user access or shareable saved report. |

## 12. Honest limitations and review findings

- `pdf` and `excel` sample objects are not selectable from sidebar. `visibleTypes` intentionally includes only document/table/chart. Their editor/preview code is mostly unreachable through UI.
- `reportTypes` includes PDF/Spreadsheet entries, but they are hidden, which can mislead maintainers.
- `TableCanvas` displays only the first eight rows; its toolbar always says “Page 1.” There is no live canvas pagination.
- No table-preview component appears to exist; modal table preview is rendered as paginated document blocks.
- “New report” only resets document content; there are no multiple named documents, autosave, restore, undo, or persistence.
- No remove-column feature; no multiple chart series add/remove control; chart series are seeded as one.
- Chart text parsing maps invalid/empty numeric values to zero, which can conceal bad input. Series length and label count are not checked. Pie draws only series 0.
- Date and sample report content are hardcoded. `Date` is not generated dynamically.
- Generated IDs use `Date.now()`, potentially producing duplicate IDs on rapid repeated additions.
- A4 positions are fixed. Extremely long form-field values may overflow because fields are moved whole but not fragmented. Live canvas layout differs from export layout.
- Modal focus trap only queries buttons and iframe, not all potentially focusable descendants; there is no explicit backdrop/body scroll lock. It does restore focus and support Escape/Tab wrapping in common cases.
- If `documentLayout` became null while the modal were rendered, `PaginatedDocumentPreview` would dereference it; normal branch selection prevents this for currently reachable types.
- PDF preview dynamic import has no rejection handler; chart export has an image error alert, but canvas context/toDataURL failure is not handled.
- CSV Blob URL is revoked after a fixed second; browsers generally handle this but it is timing-based. XLSX uses library-generated download behavior.
- CSV/XLSX values are strings from the editor. No type inference, formula policy, or spreadsheet styling exists.
- No automated tests, lint config/script, type checking, or error boundary is declared. Do not claim these are present.
- CSS includes responsive breakpoints, but editor grid starts with `minmax(560px, 44%)`; on narrow widths the media queries must rearrange it. At narrow viewport sizes, dense table editors and modal actions may still require scrolling. Actual responsive quality should be checked in a browser before claiming full mobile support.
- Some modal focus behavior is present, but not all interaction/accessibility needs are addressed (for example, there is no explicit live announcement for many changes; icon-only buttons rely on `aria-label`).
- Security exposure is limited because there is no backend or user upload. Still, this is not an access-controlled/private storage product; report content is only in browser memory. No secrets or env values are needed.
- Vercel configuration/deployment is absent from repo; deployment instructions are inferred from standard Vite output, not proof of a deployed site.

## 13. Interview preparation: 50 questions and answers

Each item has a short spoken answer and a deeper answer grounded in code. “Follow-up” prompts are included where useful.

### Project overview

1. **What is Report Studio?** Short: “A browser-based editor for simple documents, tables, and charts with previews and exports.” Deep: `App.jsx` edits three selectable report types; export modules create PDF/CSV/XLSX/PNG. It has no backend. Files: `App.jsx`, `reports.js`.
2. **What problem does it solve?** Short: “It brings editing, review, and basic export into one workspace.” Deep: State drives both live canvas and modal; users do not need a separate preview renderer for each edit. It is suited to small report artifacts, not a full document-management workflow. Files: `App.jsx`, `PreviewModal.jsx`.
3. **Who is the target user?** Short: “Someone making a straightforward internal report.” Deep: That is inferred from sample reports/UI; there is no role system or enforced audience. File: `reports.js`.
4. **What are the main user actions?** Short: “Choose a format, edit content, preview, and download.” Deep: Sidebar changes `activeType`; controlled inputs call `updateReport`; Preview mounts modal; `downloadCurrent` or modal buttons dispatch exports. File: `App.jsx`.
5. **What does ‘New report’ do?** Short: “It resets the document example and selects it.” Deep: It replaces `reports.document` with a clone of the seed document titled “Untitled report.” It does not create a list or save a new record. File: `App.jsx`.

### Architecture

6. **Where is the source of truth?** Short: “In `App`’s `reports` state.” Deep: A keyed object holds report objects; `activeType` picks one. Child editors receive the current object and an update callback. File: `App.jsx`.
7. **Why separate editors and exports?** Short: “It keeps input controls and file generation out of the app shell.” Deep: `Editors.jsx` emits data changes; `exports/*` modules transform report objects into files; App orchestrates. This is separation by responsibility, though App still contains canvas implementations and dispatch logic.
8. **Is this a client/server architecture?** Short: “No, it is a client-only SPA.” Deep: Vite bundles static assets; all state, rendering, and exports run in the browser. There are no API calls or backend files in the inspected implementation.
9. **How are report types represented?** Short: “As objects keyed by type, each with its own fields.” Deep: `initialReports` provides document/table/chart/pdf/excel shapes; `activeType` indexes the map. Only three are shown in `visibleTypes`. Files: `reports.js`, `App.jsx`.
10. **What is the dependency map?** Short: “App composes editors, canvases, modal, and export helpers.” Deep: See architecture diagram above. `ChartView` is shared; PDF and preview share `createDocumentLayout`; filename helpers support exports.

### React

11. **Why functional components?** Short: “They keep UI and hooks in straightforward functions.” Deep: Every major UI unit returns JSX; state/effects use React hooks. Examples: `App`, `TypeEditor`, `PreviewModal`.
12. **What are props here?** Short: “Inputs passed from a parent component.” Deep: `TypeEditor` receives `report` and `update`; `PreviewModal` receives report and callbacks. Props keep editor controls from owning duplicate report state.
13. **What is controlled input?** Short: “React supplies the value and handles every change.” Deep: `TextField` renders `value={value}` and forwards `event.target.value`; parent state then rerenders it. File: `Editors.jsx`.
14. **How does conditional rendering work?** Short: “The selected report type chooses the editor and preview.” Deep: `TypeEditor` branches on `report.type`; `Canvas` branches on type; modal branches on type and chart type. Files: `App.jsx`, `Editors.jsx`, `PreviewModal.jsx`.
15. **Why are keys used in lists?** Short: “They help React identify list items between renders.” Deep: Sections, rows, columns, series, and page blocks map to JSX with IDs or indexes as keys. Some generated IDs can collide if added rapidly. Files: `Editors.jsx`, `PreviewModal.jsx`.
16. **Which hooks are used?** Short: “State, effect, memo, refs, and layout effect.” Deep: `useState` stores app/modal state; `useEffect` handles listeners/URL/focus; `useMemo` caches layout; `useRef` stores DOM refs; `useLayoutEffect` sizes textareas. `useCallback` is absent.
17. **Why use `useLayoutEffect` in the textarea?** Short: “To measure and resize before the browser paints.” Deep: It resets height, reads `scrollHeight`, sets new height, and observes resizing; cleanup disconnects observer. File: `Editors.jsx`.
18. **What is `StrictMode` doing?** Short: “It enables extra development checks around React behavior.” Deep: `main.jsx` wraps `App` in `React.StrictMode`; it does not add application features and production behavior differs.

### JavaScript

19. **How do you avoid mutating state?** Short: “I create new objects and arrays.” Deep: Spreads copy report/row/section; `map` replaces matching entries and `filter` removes entries. This lets React detect a changed reference. Files: `App.jsx`, `Editors.jsx`.
20. **Explain the spread operator example.** Short: “It copies existing properties, then replaces the edited field.” Deep: `{ ...report, title: value }` preserves other report properties while overriding title. A matching row similarly gets `{ ...row, [columnId]: value }`.
21. **What is a computed property?** Short: “A property name comes from a variable.” Deep: `[columnId]` updates whichever table column was edited; it avoids hardcoding every column key. File: `Editors.jsx`.
22. **What does `Object.fromEntries` do here?** Short: “It turns key/value pairs into an object.” Deep: `addRow` uses it to build one empty cell per column ID. File: `Editors.jsx`.
23. **How are chart numbers parsed?** Short: “Comma-separated text is trimmed and converted to numbers.” Deep: `split(',').map(number => Number(number.trim()) || 0)` defaults invalid/zero-like values to zero; this is simple but hides invalid input. File: `Editors.jsx`.
24. **Where is async JavaScript used?** Short: “Export code is dynamically imported, and chart SVG rasterization waits for image loading.” Deep: `import()` returns promises; `Image.onload` proceeds to canvas. Most import promises do not catch errors. Files: `App.jsx`, `PreviewModal.jsx`, `images.js`.

### State management

25. **How does a title edit reach the report?** Short: “The input sends a copied report with the new title to App.” Deep: Top bar calls `updateReport`; functional `setReports` replaces `[activeType]`; render derives the updated report. File: `App.jsx`.
26. **How does a table cell edit work?** Short: “Map rows, copy the matching row, then update the report.” Deep: `changeCell(rowId, columnId, value)` maps rows, checks ID, returns a copied row with a computed property, and sends copied report upward. File: `Editors.jsx`.
27. **How are rows added and removed?** Short: “Add appends an empty row; remove filters out its ID.” Deep: Row shape comes from `report.columns`; IDs use `Date.now()`. File: `Editors.jsx`.
28. **Why use a functional state setter?** Short: “It merges against the latest state value.” Deep: `setReports(current => ({ ...current, [activeType]: nextReport }))` avoids relying on a possibly old `reports` closure for the outer map. File: `App.jsx`.
29. **Can data survive reload?** Short: “No, it is held only in React memory.” Deep: There is no localStorage, IndexedDB, API, or database persistence in inspected code.
30. **How do exports get current data?** Short: “Handlers pass the current report from the latest render.” Deep: App derives `report` and passes it to current callbacks/modal. Each edit triggers a render with new props/handlers; no export cache exists. File: `App.jsx`.

### Preview system

31. **What happens when Preview is clicked?** Short: “A state flag mounts the modal with the selected report.” Deep: `setPreviewOpen(true)` makes conditional JSX render `PreviewModal`; modal chooses its renderer by type. File: `App.jsx`.
32. **How are document pages computed?** Short: “A shared layout helper wraps text and places blocks into A4 pages.” Deep: `createDocumentLayout` measures via jsPDF and tracks vertical position against `CONTENT_BOTTOM`; it emits page blocks. File: `documentLayout.js`.
33. **How does pagination handle headings and paragraphs?** Short: “Text is wrapped and split at available line capacity; headings reserve room for a following line.” Deep: `addText` calls `splitTextToSize`, fills page capacity, and starts a new page as needed; `keepWithNext` gives headings a small constraint. File: `documentLayout.js`.
34. **How does table pagination work?** Short: “Rows move to the next page and headers repeat.” Deep: Table row heights derive from wrapped cell lines; oversized rows split into fragments; headers are re-added after page breaks. File: `documentLayout.js`.
35. **Is the live canvas paginated?** Short: “No; pagination is in the modal layout and PDF.” Deep: Canvas toolbar hardcodes “Page 1”; `DocumentCanvas` renders sections in normal flow. Modal uses `PaginatedDocumentPreview`.
36. **How is preview scaled?** Short: “It measures the first page and scales point coordinates to its width.” Deep: `ResizeObserver` sets `scale = clientWidth / pageWidth`; all coordinates and font sizes multiply by scale. File: `PreviewModal.jsx`.
37. **How does the PDF preview differ?** Short: “The `pdf` type embeds a generated PDF in an iframe.” Deep: Effect imports `createPdfBlobUrl`; other document/table types render HTML blocks. This branch is not reachable in sidebar currently. File: `PreviewModal.jsx`.

### PDF generation

38. **How is a document PDF created?** Short: “Build a shared layout, draw it with jsPDF, then save.” Deep: `buildPdf` creates A4 jsPDF, calls layout and draw helpers; `downloadPdf` calls `.save()` with safe filename. Files: `pdf.js`, `documentLayout.js`.
39. **Why share a layout between preview and PDF?** Short: “It keeps page breaks and content placement aligned.” Deep: Both renderers consume the same pages/blocks, but use HTML vs jsPDF drawing, so exact typography can still differ.
40. **How is A4 represented?** Short: “In points, approximately 595 by 842.” Deep: Constants are 595.28 × 841.89; margins and content/footer positions are in points. File: `documentLayout.js`.
41. **What are PDF limitations?** Short: “It is custom layout with limited fonts and edge cases.” Deep: Helvetica is used; no rich text/images; very long form fields may overflow; text rendering can differ from browser CSS. Files: `documentLayout.js`, `pdf.js`.

### Excel and table functionality

42. **How is CSV generated?** Short: “SheetJS converts displayed row objects to CSV, then a Blob download starts.” Deep: `reportRows` maps column IDs to labels; `json_to_sheet` and `sheet_to_csv` serialize; BOM helps spreadsheet apps recognize UTF-8. File: `sheets.js`.
43. **How is XLSX generated?** Short: “SheetJS creates a workbook and one worksheet.” Deep: `book_new`, `json_to_sheet`, `book_append_sheet`, `writeFile`; sheet name is truncated to 31 characters. File: `sheets.js`.
44. **Are spreadsheet values typed?** Short: “Editor values are strings; there is no explicit schema inference.” Deep: `reportRows` passes cell values as provided; inputs are textareas; formulas/formatting are not configured.
45. **Does table preview show every row?** Short: “The live canvas shows eight; paginated preview and exports use all rows.” Deep: `TableCanvas` uses `slice(0, 8)`; layout iterates `report.rows`; `reportRows` maps all rows. Files: `App.jsx`, `documentLayout.js`, `fileNames.js`.

### Chart rendering

46. **How are charts drawn?** Short: “Recharts renders SVG from labels and series.” Deep: `ChartView` builds rows, then branches to BarChart, LineChart, or PieChart. File: `ChartView.jsx`.
47. **How is PNG exported?** Short: “Clone SVG, load it as an image, draw onto a high-resolution canvas, download.” Deep: `exportChartSvg` serializes SVG data URL; canvas is 2400×1280; white background is painted first. File: `images.js`.
48. **Is chart PDF vector?** Short: “No, it embeds the rasterized PNG.” Deep: The chart is converted to PNG data URL, then `downloadChartPdf` adds it to landscape A4 jsPDF. Files: `images.js`, `pdf.js`.
49. **What chart input edge cases exist?** Short: “Invalid numbers become zero, and mismatched labels/series aren’t validated.” Deep: data map indexes values per label; missing values become zero; pie uses first series only. Files: `Editors.jsx`, `ChartView.jsx`.

### UI/UX decisions

50. **How is keyboard accessibility handled?** Short: “There are focus styles, modal focus management, Escape, and a preview shortcut.” Deep: CSS has `:focus-visible`; modal focuses close button, traps Tab among limited controls, restores prior focus; shortcut supports Meta/Ctrl+Enter. Some focusable descendants and broader accessibility behaviors are not covered. Files: `styles.css`, `PreviewModal.jsx`, `App.jsx`.
51. **What responsive behavior exists?** Short: “CSS has breakpoints and the modal has viewport constraints.” Deep: `styles.css` includes breakpoints at 1000, 760, and 620 px and uses scroll containers, but usability should be browser-checked; dense table controls can be difficult on small screens.
52. **Why show both editor and canvas?** Short: “It gives immediate visual feedback while entering data.” Deep: Both receive the current report from App; modal adds a print-oriented paginated review.

### Deployment

53. **How does the app build?** Short: “Vite bundles the React entry and assets into `dist`.” Deep: `npm run build` runs `vite build`; config adds React plugin and manual chunks. Package scripts are in `package.json`.
54. **Is Vercel deployment configured here?** Short: “No Vercel-specific config is committed.” Deep: No `vercel.json` or deployment workflow is present. Standard Vite deployment would use build command and `dist`, but that is guidance, not verified deployment evidence.

### Limitations and improvements

55. **What is the biggest product limitation?** Short: “Reports are not saved.” Deep: State is initialized from constants and stays in memory. A next step could add browser persistence or a backend after defining privacy and data requirements.
56. **What would you improve first?** Short: “Add validation, save/restore, and tests around pagination and exports.” Deep: Chart validation and IDs are immediate correctness concerns; persistence turns the app into a useful workflow; regression tests should cover page breaks and export contents.
57. **How would you handle large datasets?** Short: “I would measure and optimize before choosing a rendering strategy.” Deep: Current table maps every row into editor/modal/export; live canvas slices rows, but editor and layout are unvirtualized. Pagination/virtualization and export limits may be needed.
58. **How would you improve error handling?** Short: “Catch export failures and show an actionable UI message.” Deep: Add promise catches around dynamic imports/PDF creation, validate canvas context and serialization, and avoid relying only on `alert`.
59. **What security claim can you make?** Short: “The inspected app has no backend or upload flow.” Deep: It processes the report locally in page state, but that does not make it a secure storage product; there is no authentication or controlled persistence. Avoid entering sensitive data into a public deployment unless the hosting/privacy model is reviewed.
60. **What is the hardest follow-up: is preview identical to download?** Short: “They share the layout model, but not the same rendering engine.” Deep: Document/table modal preview and PDF share page/block calculation; HTML text metrics/CSS and jsPDF font drawing can differ. Chart PDF is raster. So page structure is aligned by design, but pixel identity is not guaranteed.

## 14. Meeting-ready explanation

“Report Studio is a client-side React application for editing a document, table, or chart and exporting it. `App` owns a map of report objects as the single source of truth. Editors receive the selected report and callbacks that return immutable copies; React rerenders both the live canvas and preview from that updated object. A shared layout helper wraps and paginates document and table content on A4-sized pages for modal preview and jsPDF output. SheetJS produces CSV/XLSX, while Recharts renders SVG charts that the browser canvas rasterizes for PNG or chart PDF. The current version is a prototype: it has no persistence or backend, and PDF/Excel sample workspaces are seeded but not selectable in the navigation.”

## 15. Suggested learning sequence

1. Trace startup: `index.html` → `main.jsx` → `App.jsx`.
2. Trace one title edit through state and canvas.
3. Trace one table-cell edit through immutable nested updates.
4. Follow Preview through `createDocumentLayout` and `PaginatedDocumentPreview`.
5. Follow one export end-to-end (document PDF, table CSV, then chart PNG).
6. Explain the limitations without claiming unimplemented persistence or deployment features.

