import type { DateTime } from 'luxon'

export function formatEstimate(
  averagePrediction?: DateTime | null,
  weightedPrediction?: DateTime | null
) {
  const validDates = [averagePrediction, weightedPrediction]
    .filter((date): date is DateTime => Boolean(date?.isValid))
    .sort((a, b) => a.toMillis() - b.toMillis())
  const months = new Set(validDates.map((date) => date.toFormat('MMMM yyyy')))
  return [...months].join(' - ')
}

export function PredictionDisplay({
  estimate,
  fallback,
  reportingMonth,
}: {
  estimate: string
  fallback: string
  reportingMonth?: string
}) {
  return (
    <div data-testid="prediction-estimation" className="estimate-card">
      <h2>Estimated clearance</h2>
      <p
        data-testid="prediction-estimation-value"
        className={estimate ? 'estimate-value' : 'estimate-unavailable'}
      >
        {estimate || fallback}
      </p>
      {reportingMonth && (
        <p className="estimate-cutoff">
          Processing rates through {reportingMonth}
        </p>
      )}
    </div>
  )
}
