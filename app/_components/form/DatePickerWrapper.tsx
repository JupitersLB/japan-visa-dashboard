import React, { FC } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { DateTime } from 'luxon'

interface DatePickerWrapperProps {
  id?: string
  value: DateTime | null
  onChange: (value: DateTime | null) => void
  placeholder?: string
  maxDate?: DateTime
  testId?: string
}

export const DatePickerWrapper: FC<DatePickerWrapperProps> = ({
  id,
  value,
  onChange,
  placeholder = 'Select a month',
  maxDate = DateTime.now().minus({ months: 2 }),
  testId,
}) => (
  <div data-testid={testId}>
    <DatePicker
      id={id}
      showIcon
      selected={value ? value.toJSDate() : null}
      onChange={(date: Date | null) => {
        if (date) {
          onChange(DateTime.fromJSDate(date).startOf('month'))
        } else {
          onChange(null) // Handle clearing the date
        }
      }}
      required
      showMonthYearPicker
      dateFormat="LLLL yyyy"
      placeholderText={placeholder}
      minDate={DateTime.fromISO('2020-11-01').toJSDate()}
      maxDate={maxDate.toJSDate()}
      className="react-datepicker-input"
      calendarClassName="react-datepicker"
      popperClassName="react-datepicker-popper"
    />
  </div>
)
