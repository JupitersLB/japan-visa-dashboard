import { memo } from 'react'
import { DateTime } from 'luxon'
import type { TooltipComponentFormatterCallbackParams } from 'echarts'
import type { OfficeActivityMonth } from '@/utils/types'
import { JBChart } from '../graphing/JBChart'
import { activityNumber, formatActivityCount } from './officeActivity'

const series = [
  {
    key: 'received',
    label: 'Received',
    color: '#f4b099',
    line: 'solid',
    symbol: 'circle',
  },
  {
    key: 'processed',
    label: 'Processed',
    color: '#89d9cf',
    line: 'dashed',
    symbol: 'diamond',
  },
] as const

export const OfficeActivityChart = memo(function OfficeActivityChart({
  months,
}: {
  months: OfficeActivityMonth[]
}) {
  const labels = months.map(({ month }) => DateTime.fromISO(month))
  const formatTooltip = (params: TooltipComponentFormatterCallbackParams) => {
    if (!Array.isArray(params) || !params[0]) return ''
    const index = params[0].dataIndex
    const row = months[index]
    return [
      labels[index].toFormat('MMMM yyyy'),
      ...series.map(
        ({ key, label }) => `${label}: ${formatActivityCount(row[key])}`
      ),
    ].join('\n')
  }

  return (
    <div
      className="office-activity-history"
      data-testid="office-activity-chart"
    >
      <h3>Received and processed by month</h3>
      <p className="backlog-description">
        {labels[0]?.toFormat('MMMM yyyy')} –{' '}
        {labels.at(-1)?.toFormat('MMMM yyyy')}
      </p>
      <ul className="chart-legend" aria-label="Chart series">
        {series.map(({ key, label, color, line }) => (
          <li key={key}>
            <span
              aria-hidden="true"
              style={{ borderColor: color, borderTopStyle: line }}
            />
            {label}
          </li>
        ))}
      </ul>
      <div className="chart-canvas office-activity-canvas" aria-hidden="true">
        <JBChart
          tooltip={{
            trigger: 'axis',
            renderMode: 'richText',
            confine: true,
            backgroundColor: '#211b31',
            borderColor: '#5c4d74',
            textStyle: { color: '#f4eef9', fontSize: 12 },
            formatter: formatTooltip,
          }}
          grid={{ top: 10, bottom: 4, left: 4, right: 10, containLabel: true }}
          series={series.map(({ key, label, color, line, symbol }) => ({
            type: 'line',
            name: label,
            data: months.map((row) => row[key]),
            connectNulls: false,
            showSymbol: true,
            symbol,
            symbolSize: 6,
            lineStyle: { color, width: 2, type: line },
            itemStyle: { color },
          }))}
          xAxis={{
            type: 'category',
            data: labels.map((month) => month.toFormat('MMM')),
            axisLabel: { color: '#c3b9d0', hideOverlap: true, fontSize: 11 },
            axisTick: { show: false },
            axisLine: { lineStyle: { color: '#4c405d' } },
          }}
          yAxis={{
            type: 'value',
            min: 0,
            minInterval: 1,
            splitNumber: 4,
            splitLine: { lineStyle: { color: '#332a44', type: 'dashed' } },
            axisLabel: {
              color: '#c3b9d0',
              fontSize: 11,
              formatter: (value: number) => activityNumber.format(value),
            },
          }}
        />
      </div>
      <details className="chart-data">
        <summary>View monthly activity data</summary>
        <table>
          <caption className="sr-only">
            Monthly applications received and processed
          </caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              {series.map(({ key, label }) => (
                <th scope="col" key={key}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {months.map((row, index) => (
              <tr key={row.month}>
                <th scope="row">{labels[index].toFormat('MMM yyyy')}</th>
                {series.map(({ key }) => (
                  <td key={key}>{formatActivityCount(row[key])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
})
