export const reportTypes = [
  { id: 'document', label: 'Document', description: 'Notes, briefs & forms' },
  { id: 'table', label: 'Table', description: 'Organized data' },
  { id: 'chart', label: 'Chart', description: 'Visualize a dataset' },
  { id: 'pdf', label: 'PDF document', description: 'Ready to share' },
  { id: 'excel', label: 'Spreadsheet', description: 'Workbook data' },
]

export const initialReports = {
  document: {
    type: 'document', layout: 'document', title: 'Quarterly business review', subtitle: 'A clear view of the quarter and what comes next.', author: 'Studio team', date: 'December 2026',
    sections: [
      { id: 's1', heading: 'Executive summary', body: 'This quarter brought steady progress across our core priorities. Customer retention strengthened, delivery became more predictable, and the team laid a solid foundation for the next phase of growth.' },
      { id: 's2', heading: 'Highlights', body: 'Revenue grew 18% year over year. Customer satisfaction reached a new high, and the product team shipped improvements to the onboarding experience.' },
      { id: 's3', heading: 'Looking ahead', body: 'Next quarter, we will focus on deepening customer relationships, improving operational efficiency, and investing in the product foundations that support sustainable growth.' },
    ],
  },
  table: {
    type: 'table', title: 'Project delivery overview', description: 'Current status across active workstreams.',
    columns: [{ id: 'project', label: 'Project' }, { id: 'owner', label: 'Owner' }, { id: 'status', label: 'Status' }, { id: 'due', label: 'Due date' }],
    rows: [
      { id: 'r1', project: 'Customer research', owner: 'Maya Chen', status: 'Complete', due: 'Dec 08, 2026' },
      { id: 'r2', project: 'Design system refresh', owner: 'Alex Morgan', status: 'In progress', due: 'Dec 18, 2026' },
      { id: 'r3', project: 'Q1 planning', owner: 'Jordan Lee', status: 'In review', due: 'Dec 22, 2026' },
      { id: 'r4', project: 'Launch readiness', owner: 'Sam Rivera', status: 'Not started', due: 'Jan 05, 2027' },
    ],
  },
  chart: {
    type: 'chart', title: 'Monthly revenue', description: 'Revenue performance across the last six months.', chartType: 'bar',
    labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], series: [{ id: 'revenue', name: 'Revenue', values: [32, 41, 37, 54, 48, 67] }],
  },
  pdf: {
    type: 'pdf', title: 'Project status report', subtitle: 'December 2026 · Prepared by Studio team',
    sections: [
      { id: 'p1', heading: 'Overview', body: 'The project is progressing on schedule. Core discovery work is complete, and the team is now focused on implementation and stakeholder review.' },
      { id: 'p2', heading: 'Key updates', body: 'Research synthesis is complete. The first design review is scheduled for next week. Current delivery risks are being tracked and have clear owners.' },
      { id: 'p3', heading: 'Next steps', body: 'Complete the design review, confirm the launch checklist, and share the updated delivery plan with project stakeholders.' },
    ],
  },
  excel: {
    type: 'excel', title: 'Marketing campaign performance', description: 'Campaign results for the current quarter.',
    columns: [{ id: 'campaign', label: 'Campaign' }, { id: 'channel', label: 'Channel' }, { id: 'spend', label: 'Spend ($)' }, { id: 'leads', label: 'Leads' }],
    rows: [
      { id: 'e1', campaign: 'Autumn launch', channel: 'Email', spend: '4,200', leads: '318' },
      { id: 'e2', campaign: 'Product stories', channel: 'Social', spend: '6,800', leads: '524' },
      { id: 'e3', campaign: 'Customer voices', channel: 'Paid search', spend: '8,100', leads: '692' },
      { id: 'e4', campaign: 'Year-end review', channel: 'Content', spend: '3,600', leads: '241' },
    ],
  },
}
