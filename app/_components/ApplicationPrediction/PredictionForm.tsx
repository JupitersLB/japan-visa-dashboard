import type { FC } from 'react'
import { FormProvider, type UseFormReturn } from 'react-hook-form'
import { FieldWrapper } from '@/app/_components/form/FieldWrapper'
import { JBSelect } from '@/app/_components/select'
import type { PredictionFormData, SubmissionTiming } from '@/utils/types'
import { applicationTypeOptions, locationOptions } from '@/utils/options'
import { DatePickerWrapper } from '../form/DatePickerWrapper'
import type { DateTime } from 'luxon'

const timingOptions: {
  value: SubmissionTiming
  label: string
  hint: string
}[] = [
  { value: 'early', label: 'Early', hint: 'Days 1–10' },
  { value: 'mid', label: 'Mid', hint: 'Days 11–20' },
  { value: 'late', label: 'Late', hint: 'Days 21–31' },
]

export const PredictionForm: FC<{
  onFormSubmit: (formData: PredictionFormData) => void
  latestMonth: DateTime | null
  form: UseFormReturn<PredictionFormData>
  initialDate: DateTime | null
  showSubmissionTiming?: boolean
  submissionTiming?: SubmissionTiming
  onSubmissionTimingChange?: (timing: SubmissionTiming) => void
}> = ({
  onFormSubmit,
  latestMonth,
  form,
  initialDate,
  showSubmissionTiming = false,
  submissionTiming = 'mid',
  onSubmissionTimingChange,
}) => {
  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit(onFormSubmit)}
        className="application-form"
      >
        <FieldWrapper<PredictionFormData['location']>
          name="location"
          label="Location"
        >
          {({ value, onChange }) => (
            <JBSelect
              name="location"
              testId="location-select"
              options={locationOptions}
              value={value}
              onChange={(selectedValue) => {
                if (selectedValue) onChange(selectedValue)
              }}
            />
          )}
        </FieldWrapper>
        <FieldWrapper<PredictionFormData['application_type']>
          name="application_type"
          label="Application type"
        >
          {({ value, onChange }) => (
            <JBSelect
              name="application_type"
              testId="application-type-select"
              options={applicationTypeOptions}
              value={value}
              onChange={(selectedValue) => {
                if (selectedValue) onChange(selectedValue)
              }}
            />
          )}
        </FieldWrapper>
        {latestMonth && initialDate ? (
          <FieldWrapper<DateTime | null>
            name="date"
            label="Submission month"
            defaultValue={initialDate}
          >
            {({ value, onChange }) => (
              <DatePickerWrapper
                id="date"
                testId="submission-date-input"
                onChange={onChange}
                value={value}
                maxDate={latestMonth}
              />
            )}
          </FieldWrapper>
        ) : (
          <div className="forecast-field">
            <label htmlFor="date">Submission month</label>
            <input
              id="date"
              className="submission-unavailable"
              data-testid="submission-date-input"
              placeholder="Select a month"
              disabled
            />
          </div>
        )}
        <button
          type="submit"
          disabled={!latestMonth}
          data-testid="prediction-submit"
          className="forecast-submit"
        >
          Update forecast
        </button>
        {showSubmissionTiming && (
          <fieldset
            className="submission-timing-row"
            data-testid="submission-timing-selector"
          >
            <legend className="submission-timing-legend">
              Submission timing in month
            </legend>
            <div
              className="submission-timing-options"
              role="radiogroup"
              aria-label="Submission timing in month"
            >
              {timingOptions.map((option) => {
                const active = submissionTiming === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-active={active ? 'true' : 'false'}
                    data-testid={`submission-timing-${option.value}`}
                    className="submission-timing-button"
                    disabled={!latestMonth}
                    onClick={() => {
                      form.setValue('submission_timing', option.value)
                      onSubmissionTimingChange?.(option.value)
                    }}
                  >
                    <span>{option.label}</span>
                    <small>{option.hint}</small>
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}
      </form>
    </FormProvider>
  )
}
