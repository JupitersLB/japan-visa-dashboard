import React, { FC } from 'react'
import { FormWrapper } from '@/app/_components/form/FormWrapper'
import { FieldWrapper } from '@/app/_components/form/FieldWrapper'
import { JBSelect } from '@/app/_components/select'
import { PredictionFormData } from '@/utils/types'
import { applicationTypeOptions, locationOptions } from '@/utils/options'
import { DatePickerWrapper } from '../form/DatePickerWrapper'
import { DateTime } from 'luxon'

const initialValues: Pick<PredictionFormData, 'location' | 'application_type'> =
  {
    location: { value: 'tokyo', label: 'Tokyo' },
    application_type: {
      value: 'permanent_residence',
      label: 'Permanent residence',
    },
  }

export const PredictionForm: FC<{
  onFormSubmit: (formData: PredictionFormData) => void
  latestMonth: DateTime | null
}> = ({ onFormSubmit, latestMonth }) => {
  return (
    <FormWrapper<PredictionFormData>
      onSubmit={onFormSubmit}
      defaultValues={initialValues}
      submitButton={
        <button
          type="submit"
          disabled={!latestMonth}
          data-testid="prediction-submit"
          className="forecast-submit"
        >
          Run forecast <span aria-hidden="true">↗</span>
        </button>
      }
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
      {latestMonth ? (
        <FieldWrapper<DateTime | null>
          name="date"
          label="Submission month"
          defaultValue={DateTime.min(
            latestMonth,
            DateTime.now().startOf('year')
          )}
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
    </FormWrapper>
  )
}
