import { LineChart } from 'echarts/charts'
import {
  DataZoomComponent,
  DatasetComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from 'echarts/components'
import * as echarts from 'echarts/core'
import type { ECharts as CoreECharts } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import type {
  DataZoomComponentOption,
  DatasetComponentOption,
  EChartsCoreOption,
  EChartsOption,
  GridComponentOption,
  LegendComponentOption,
  SeriesOption,
  TooltipComponentOption,
  XAXisComponentOption,
  YAXisComponentOption,
} from 'echarts'
import React, {
  useRef,
  FC,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react'

echarts.use([
  LineChart,
  DataZoomComponent,
  DatasetComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  CanvasRenderer,
])

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

function subscribeToMotionPreference(onChange: () => void) {
  const preference = window.matchMedia(reducedMotionQuery)
  preference.addEventListener('change', onChange)
  return () => preference.removeEventListener('change', onChange)
}

export const JBChart: FC<{
  series: SeriesOption | SeriesOption[]
  tooltip?: TooltipComponentOption
  dataZoom?: DataZoomComponentOption | DataZoomComponentOption[]
  grid?: GridComponentOption | GridComponentOption[]
  xAxis?: XAXisComponentOption | XAXisComponentOption[]
  yAxis?: YAXisComponentOption | YAXisComponentOption[]
  legend?: LegendComponentOption
  dataset?: DatasetComponentOption
  media?: EChartsCoreOption['media']
}> = ({
  series,
  tooltip,
  dataZoom,
  grid,
  xAxis,
  yAxis,
  dataset,
  legend,
  media,
}) => {
  const chartRef = useRef<HTMLDivElement | null>(null)
  const chartInstanceRef = useRef<CoreECharts | null>(null)
  const reducedMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => true
  )
  const chartOption = useMemo<EChartsOption>(
    () => ({
      series,
      animation: !reducedMotion,
      animationDuration: 620,
      animationDurationUpdate: 360,
      ...(dataset && { dataset }),
      ...(tooltip && { tooltip }),
      ...(dataZoom && { dataZoom }),
      ...(grid && { grid }),
      ...(xAxis && { xAxis }),
      ...(yAxis && { yAxis }),
      ...(legend && { legend }),
      ...(media && { media }),
    }),
    [
      series,
      reducedMotion,
      tooltip,
      dataZoom,
      grid,
      xAxis,
      yAxis,
      dataset,
      legend,
      media,
    ]
  )

  // Initialize the chart
  useEffect(() => {
    if (!chartRef.current) return

    const chartHost = chartRef.current
    const chart = echarts.init(chartHost)
    const resizeObserver = new ResizeObserver(() => chart.resize())
    resizeObserver.observe(chartHost)
    chartInstanceRef.current = chart

    return () => {
      resizeObserver.disconnect()
      chart.dispose()
      chartInstanceRef.current = null
    }
  }, [])

  // Update chart options when props change
  useEffect(() => {
    const chart = chartInstanceRef.current
    if (chart) {
      chart.setOption(chartOption)
    }
  }, [chartOption])

  return <div ref={chartRef} className="w-full h-full" />
}
