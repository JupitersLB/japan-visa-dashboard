import { memo } from 'react'
import { DateTime } from 'luxon'
import { JBChart } from '../graphing/JBChart'
import type { TooltipComponentFormatterCallbackParams } from 'echarts'
import type {
  BurnDownBandPoint,
  IBurnDownHash,
  PredictedData,
} from '@/utils/types'

const legacySeries = [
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

const bandSeries = [
  {
    key: 'remainingActual',
    label: 'Historical',
    color: '#f4b099',
    line: 'solid',
  },
  {
    key: 'remainingP20',
    label: 'Optimistic (P20)',
    color: '#89d9cf',
    line: 'dotted',
  },
  {
    key: 'remainingP50',
    label: 'Expected (P50)',
    color: '#c6b0ff',
    line: 'dashed',
  },
  {
    key: 'remainingP80',
    label: 'Conservative (P80)',
    color: '#e89fc7',
    line: 'dotted',
  },
] as const

type BandChartRow = {
  month: string
  remainingActual: number | null
  remainingP20: number | null
  remainingP50: number | null
  remainingP80: number | null
  bandBase: number | null
  bandSpan: number | null
}

const numberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })

const formatLegacyTooltip = (
  params: TooltipComponentFormatterCallbackParams
) => {
  const data = Array.isArray(params) ? params[0]?.value : null
  if (!data || typeof data !== 'object' || !('month' in data)) return ''
  const row = data as IBurnDownHash
  return [
    row.month,
    ...legacySeries.flatMap(({ key, label }) => {
      const value = row[key]
      return typeof value === 'number'
        ? [`${label}: ${numberFormat.format(value)}`]
        : []
    }),
  ].join('\n')
}

const formatBandTooltip = (params: TooltipComponentFormatterCallbackParams) => {
  const data = Array.isArray(params) ? params[0]?.value : null
  if (!data || typeof data !== 'object' || !('month' in data)) return ''
  const row = data as BandChartRow
  return [
    row.month,
    ...bandSeries.flatMap(({ key, label }) => {
      const value = row[key]
      return typeof value === 'number'
        ? [`${label}: ${numberFormat.format(value)}`]
        : []
    }),
  ].join('\n')
}

export const BurnDownChart = memo(function BurnDownChart({
  burnDownData,
  burnDownBands,
}: {
  burnDownData: PredictedData['burnDownData']
  burnDownBands?: BurnDownBandPoint[]
}) {
  const hasV2Bands = Boolean(
    burnDownBands?.some(({ remainingP20, remainingP50, remainingP80 }) =>
      [remainingP20, remainingP50, remainingP80].some(
        (value) => typeof value === 'number' && Number.isFinite(value)
      )
    )
  )

  if (hasV2Bands && burnDownBands) {
    const usesDisplayMonthLabel = burnDownData.some((row) =>
      /^[A-Z][a-z]{2} \d{4}$/.test(row.month)
    )
    const normalizeBandMonth = (month: string) => {
      if (!usesDisplayMonthLabel || !/^\d{4}-\d{2}$/.test(month)) return month
      const parsed = DateTime.fromFormat(month, 'yyyy-MM')
      return parsed.isValid
        ? parsed.toFormat('MMM yyyy', { locale: 'en' })
        : month
    }

    const mergedBands = new Map<string, BurnDownBandPoint>()
    // Seed historical observed backlog counts from legacy burn_down_data first so
    // the solid Historical line connects seamlessly into the P20–P80 fan.
    for (const row of burnDownData) {
      if (typeof row.remainingActual !== 'number') continue
      const previous = mergedBands.get(row.month)
      mergedBands.set(row.month, {
        month: row.month,
        remainingActual: row.remainingActual,
        remainingP20: previous?.remainingP20 ?? null,
        remainingP50: previous?.remainingP50 ?? null,
        remainingP80: previous?.remainingP80 ?? null,
      })
    }
    for (const row of burnDownBands) {
      const normalizedMonth = normalizeBandMonth(row.month)
      const previous = mergedBands.get(normalizedMonth)
      mergedBands.set(
        normalizedMonth,
        previous
          ? {
              month: normalizedMonth,
              remainingActual: row.remainingActual ?? previous.remainingActual,
              remainingP20: row.remainingP20 ?? previous.remainingP20,
              remainingP50: row.remainingP50 ?? previous.remainingP50,
              remainingP80: row.remainingP80 ?? previous.remainingP80,
            }
          : { ...row, month: normalizedMonth }
      )
    }

    const chartRows: BandChartRow[] = [...mergedBands.values()].map((row) => {
      const hasEnvelope =
        typeof row.remainingP20 === 'number' &&
        typeof row.remainingP80 === 'number'
      const low = hasEnvelope
        ? Math.min(row.remainingP20!, row.remainingP80!)
        : null
      const high = hasEnvelope
        ? Math.max(row.remainingP20!, row.remainingP80!)
        : null
      return {
        ...row,
        bandBase: low,
        bandSpan:
          low !== null && high !== null ? Math.max(0, high - low) : null,
      }
    })

    return (
      <div
        className="chart-result"
        data-testid="prediction-chart"
        data-chart-mode="v2-bands"
      >
        <ul className="chart-legend" aria-label="Chart series">
          {bandSeries.map(({ key, label, color, line }) => (
            <li key={key}>
              <span
                aria-hidden="true"
                style={{ borderColor: color, borderTopStyle: line }}
              />
              {label}
            </li>
          ))}
          <li>
            <span aria-hidden="true" className="chart-legend-band-swatch" />
            P20–P80 band
          </li>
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
              formatter: formatBandTooltip,
            }}
            grid={{
              top: 10,
              bottom: 4,
              left: 6,
              right: 16,
              containLabel: true,
            }}
            series={[
              {
                type: 'line',
                name: 'Band lower bound',
                stack: 'p20-p80-fan',
                showSymbol: false,
                silent: true,
                encode: { x: 'month', y: 'bandBase' },
                lineStyle: { opacity: 0 },
                itemStyle: { opacity: 0 },
              },
              {
                type: 'line',
                name: 'P20–P80 uncertainty band',
                stack: 'p20-p80-fan',
                showSymbol: false,
                silent: true,
                encode: { x: 'month', y: 'bandSpan' },
                lineStyle: { opacity: 0 },
                itemStyle: { opacity: 0 },
                areaStyle: { color: 'rgba(198, 176, 255, 0.18)' },
              },
              ...bandSeries.map(({ key, label, color, line }) => ({
                type: 'line' as const,
                name: label,
                showSymbol: line === 'solid' || chartRows.length === 1,
                symbol: 'circle',
                symbolSize: 5,
                encode: { x: 'month', y: key },
                lineStyle: {
                  color,
                  width: key === 'remainingP50' ? 2.6 : 2.2,
                  type: line,
                },
                itemStyle: { color },
              })),
            ]}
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
              Pending applications by month and quantile band
            </caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                {bandSeries.map(({ key, label }) => (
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
                  {bandSeries.map(({ key }) => {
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
  }

  // Legacy path: The API emits the historical reading and the starting projection as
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
        {legacySeries.map(({ key, label, color, line }) => (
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
            formatter: formatLegacyTooltip,
          }}
          grid={{ top: 10, bottom: 4, left: 6, right: 16, containLabel: true }}
          series={legacySeries.map(({ key, label, color, line }) => ({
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
              {legacySeries.map(({ key, label }) => (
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
                {legacySeries.map(({ key }) => {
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
