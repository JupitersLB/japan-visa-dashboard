import { memo } from 'react'
import { JBChart } from '../graphing/JBChart'
import type { TooltipComponentFormatterCallbackParams } from 'echarts'
import type { IBurnDownHash, PredictedData } from '@/utils/types'

const series = [
  {
    key: 'remainingActual',
    label: 'Historical',
    color: '#f4b099',
    line: 'solid',
  },
  {
    key: 'remainingAveragePredictedBurn',
    label: 'Average projection',
    color: '#c6b0ff',
    line: 'dashed',
  },
  {
    key: 'remainingWeightedPredictedBurn',
    label: 'Weighted projection',
    color: '#89d9cf',
    line: 'dotted',
  },
] as const
const numberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })

const formatTooltip = (params: TooltipComponentFormatterCallbackParams) => {
  const data = Array.isArray(params) ? params[0]?.value : null
  if (!data || typeof data !== 'object' || !('month' in data)) return ''
  const row = data as IBurnDownHash
  return [
    row.month,
    ...series.flatMap(({ key, label }) => {
      const value = row[key]
      return typeof value === 'number'
        ? [`${label}: ${numberFormat.format(value)}`]
        : []
    }),
  ].join('\n')
}

export const BurnDownChart = memo(function BurnDownChart({
  burnDownData,
}: {
  burnDownData: PredictedData['burnDownData']
}) {
  // The API emits the historical reading and the starting projection as
  // separate rows for the same month. Present them at one point on the axis.
  const months = new Map<string, IBurnDownHash>()
  for (const row of burnDownData) {
    const previous = months.get(row.month)
    months.set(
      row.month,
      previous
        ? {
            month: row.month,
            remainingActual: row.remainingActual ?? previous.remainingActual,
            remainingAveragePredictedBurn:
              row.remainingAveragePredictedBurn ??
              previous.remainingAveragePredictedBurn,
            remainingWeightedPredictedBurn:
              row.remainingWeightedPredictedBurn ??
              previous.remainingWeightedPredictedBurn,
          }
        : row
    )
  }
  const chartRows = [...months.values()]

  return (
    <div className="chart-result" data-testid="prediction-chart">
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
          dataset={{ source: chartRows }}
          tooltip={{
            trigger: 'axis',
            renderMode: 'richText',
            confine: true,
            backgroundColor: '#211b31',
            borderColor: '#5c4d74',
            textStyle: { color: '#f4eef9', fontSize: 12 },
            formatter: formatTooltip,
          }}
          grid={{ top: 10, bottom: 4, left: 6, right: 16, containLabel: true }}
          series={series.map(({ key, label, color, line }) => ({
            type: 'line',
            name: label,
            showSymbol: line === 'solid' || chartRows.length === 1,
            symbol: 'circle',
            symbolSize: 5,
            encode: { x: 'month', y: key },
            lineStyle: { color, width: 2.5, type: line },
            itemStyle: { color },
          }))}
          xAxis={{
            type: 'category',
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
              formatter: (value: number) => numberFormat.format(value),
            },
          }}
        />
      </div>
      <details className="chart-data">
        <summary>View chart data</summary>
        <table>
          <caption className="sr-only">
            Pending applications by month and series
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
            {chartRows.map((row) => (
              <tr key={row.month}>
                <th scope="row">{row.month}</th>
                {series.map(({ key }) => {
                  const value = row[key]
                  return (
                    <td key={key}>
                      {typeof value === 'number' ? (
                        numberFormat.format(value)
                      ) : (
                        <span aria-label="Unavailable">—</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
})
