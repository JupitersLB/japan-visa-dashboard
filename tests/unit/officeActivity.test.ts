import { describe, expect, it } from 'vitest'
import {
  activityChange,
  officeActivity,
} from '@/app/_components/ApplicationPrediction/officeActivity'
import type { OfficeTrends } from '@/utils/types'

const trends: OfficeTrends = {
  reportingMonth: '2026-09',
  months: [
    { month: '2025-10', received: 125, processed: 110 },
    { month: '2025-11', received: 125, processed: 110 },
    { month: '2025-12', received: 125, processed: 110 },
    { month: '2026-01', received: 125, processed: 110 },
    { month: '2026-02', received: 125, processed: 110 },
    { month: '2026-03', received: 125, processed: 110 },
    { month: '2026-04', received: 125, processed: 110 },
    { month: '2026-05', received: 125, processed: 110 },
    { month: '2026-06', received: 125, processed: 110 },
    { month: '2026-07', received: 120, processed: 120 },
    { month: '2026-08', received: 115, processed: 130 },
    { month: '2026-09', received: 240, processed: 125 },
  ],
  priorReceivedRecord: 300,
  priorReceivedMonths: 60,
  seasonalReceived: { min: 110, max: 250, count: 4 },
  previousForecast: null,
}

describe('office activity', () => {
  it('recognizes a large jump against three preceding calendar months below a historical peak', () => {
    const result = officeActivity(trends)
    expect(result.headline).toBe(
      'September intake was at least double the recent average'
    )
    expect(result.surgeBaseline).toBe(120)
    expect(result.priorHigh).toBe(300)
    expect(result.net).toBe(115)
    expect(result.summary).toBe(
      'Fewer applications were processed in September, though the three-month pace rose.'
    )
  })

  it('reports a tied high as a tie', () => {
    expect(
      officeActivity({ ...trends, priorReceivedRecord: 240 }).headline
    ).toBe('September intake matched the previous high')
  })

  it('uses complete calendar windows and treats explicit zeros as observations', () => {
    const months = [
      ...trends.months.slice(0, -2),
      { month: '2026-08', received: null, processed: null },
      { month: '2026-09', received: 0, processed: 0 },
    ]
    const result = officeActivity({
      ...trends,
      months,
      priorReceivedRecord: 0,
      priorReceivedMonths: 1,
      seasonalReceived: { min: 0, max: 0, count: 1 },
    })
    expect(result).toMatchObject({
      net: 0,
      latestAverage: null,
      priorAverage: 110,
      previous: null,
      previousReceived: null,
      priorHigh: null,
      seasonal: null,
      surgeBaseline: null,
    })
    months[10] = { month: '2026-08', received: 0, processed: 0 }
    expect(officeActivity({ ...trends, months })).toMatchObject({
      latestAverage: 40,
      previousReceived: 0,
    })
  })

  it('formats counts for tiny bases and gives zero its own valid comparison', () => {
    expect(activityChange(3, 1)).toBe('2 more')
    expect(activityChange(17, 0)).toBe('17 more')
    expect(activityChange(0, 0)).toBe('No change')
    expect(activityChange(2088, 3054)).toBe('About 32% fewer')
  })
})
