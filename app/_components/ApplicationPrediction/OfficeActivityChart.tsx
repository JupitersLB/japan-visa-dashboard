import { memo } from 'react'
import { DateTime } from 'luxon'
import type { TooltipComponentFormatterCallbackParams } from 'echarts'
import type { OfficeActivityMonth } from '@/utils/types'
import { ChartPanel } from './ChartPanel'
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
  selection,
}: {
  months: OfficeActivityMonth[]
  selection: string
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
    <ChartPanel
      headingId="office-history-title"
      title="Office applications by month"
      description={`${selection} · ${labels[0].toFormat('MMM yyyy')} – ${labels[labels.length - 1].toFormat('MMM yyyy')}`}
    >
      <div className="chart-result" data-testid="office-activity-chart">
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
        <div className="chart-canvas" aria-hidden="true">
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
            grid={{
              top: 10,
              bottom: 4,
              left: 4,
              right: 10,
              containLabel: true,
            }}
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
    </ChartPanel>
  )
})
