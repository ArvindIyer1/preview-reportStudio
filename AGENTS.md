# Report Studio - Project Instructions

## Project Overview
Build Report Studio, a clean and professional frontend application for generating, editing, previewing and downloading reports.

## Technology
- React with JavaScript (not TypeScript).
- JSX for React components.
- Vite.
- Tailwind CSS.
- shadcn/ui where appropriate.
- Lucide React for icons.
- Recharts for charts.
- jsPDF for PDF generation.
- SheetJS (xlsx) for Excel generation.

## Architecture
- Use reusable and modular React components.
- Keep application state, preview rendering and download logic separate.
- Maintain a single source of truth for generated report data.
- Use separate renderers for documents, tables, charts, PDFs and Excel.
- Do not introduce authentication, databases, file uploads or backend infrastructure unless explicitly requested.

## Design Guidelines
- Minimal, premium and professional interface.
- White and neutral backgrounds.
- Dark, readable typography.
- Consistent spacing and alignment.
- Subtle borders and shadows.
- Restrained accent colours.
- Responsive layouts.
- Clean, intuitive modal previews.
- Avoid excessive gradients, oversized cards, clutter and unnecessary animations.

## Code Quality
- Use modern JavaScript and React hooks.
- Use functional components.
- Avoid unnecessary dependencies.
- Keep components readable and maintainable.
- Handle loading, empty and error states.
- Ensure keyboard accessibility.
- Never claim a feature is complete if it is only a placeholder.

## Testing
- Run the production build after significant changes.
- Fix console errors and build errors.
- Verify all preview and download functionality.
- Ensure downloads use the latest application state.