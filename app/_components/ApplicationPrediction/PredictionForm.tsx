import type { FC } from 'react'
import { FormProvider, type UseFormReturn } from 'react-hook-form'
import { FieldWrapper } from '@/app/_components/form/FieldWrapper'
import { JBSelect } from '@/app/_components/select'
import type { PredictionFormData } from '@/utils/types'
import { applicationTypeOptions, locationOptions } from '@/utils/options'
import { DatePickerWrapper } from '../form/DatePickerWrapper'
import type { DateTime } from 'luxon'

export const PredictionForm: FC<{
  onFormSubmit: (formData: PredictionFormData) => void
  latestMonth: DateTime | null
  form: UseFormReturn<PredictionFormData>
  initialDate: DateTime | null
}> = ({ onFormSubmit, latestMonth, form, initialDate }) => {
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
      </form>
    </FormProvider>
  )
}
