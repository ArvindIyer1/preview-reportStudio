import { ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'

const palette = ['#526fae', '#6f9b88', '#c28a5d', '#8979aa', '#bf7772']
const axisTick = { fill: '#737e8c', fontSize: 11 }
const tooltipStyle = { border: '1px solid #e2e6eb', borderRadius: 6, boxShadow: '0 4px 14px rgba(28, 39, 55, .10)', fontSize: 12, padding: '9px 12px' }
const legendStyle = { color: '#596575', fontSize: 11, paddingTop: 12 }

function ChartTooltip() {
  return <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#303b4a', fontWeight: 600, marginBottom: 4 }} itemStyle={{ color: '#596575', padding: '2px 0' }} cursor={{ fill: '#f4f6f9' }} />
}

export default function ChartView({ report }) {
  const data = report.labels.map((label, index) => ({
    label,
    ...Object.fromEntries(report.series.map((series) => [series.name, Number(series.values[index]) || 0])),
  }))
  const common = { data, margin: { top: 12, right: 10, left: -12, bottom: 2 } }
  const axes = <><CartesianGrid stroke="#e8ecf1" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} tickMargin={10} minTickGap={16} /><YAxis tickLine={false} axisLine={false} tick={axisTick} tickMargin={8} width={42} /><ChartTooltip /><Legend iconType="circle" iconSize={8} wrapperStyle={legendStyle} /></>

  return <div className="chart-frame">
    {report.chartType === 'pie'
      ? <ResponsiveContainer width="100%" height="100%"><PieChart>
        <Pie data={data} dataKey={report.series[0]?.name} nameKey="label" cx="50%" cy="46%" outerRadius="62%" innerRadius="0" paddingAngle={2} stroke="#fff" strokeWidth={2}>
          {data.map((entry, index) => <Cell key={entry.label} fill={palette[index % palette.length]} />)}
        </Pie>
        <ChartTooltip />
        <Legend iconType="circle" iconSize={8} wrapperStyle={legendStyle} />
      </PieChart></ResponsiveContainer>
      : report.chartType === 'line'
        ? <ResponsiveContainer width="100%" height="100%"><LineChart {...common}>
          {axes}
          {report.series.map((series, index) => <Line key={series.id} type="monotone" dataKey={series.name} stroke={palette[index % palette.length]} strokeWidth={2.5} dot={{ r: 3, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 5, strokeWidth: 0 }} />)}
        </LineChart></ResponsiveContainer>
        : <ResponsiveContainer width="100%" height="100%"><BarChart {...common}>
          {axes}
          {report.series.map((series, index) => <Bar key={series.id} dataKey={series.name} fill={palette[index % palette.length]} radius={[4, 4, 0, 0]} maxBarSize={54} />)}
        </BarChart></ResponsiveContainer>}
  </div>
}
