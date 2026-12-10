'use client'

import React from 'react'
import type {
  GroupBase,
  OnChangeValue,
  OptionProps,
  SelectComponentsConfig,
  StylesConfig,
} from 'react-select'
import Select, { components as ReactSelectComponents } from 'react-select'
import type { SelectOption } from '@/utils/types'

type JBSelectOption = SelectOption<string>

const getCustomStyles = <
  TOption extends JBSelectOption,
  TIsMulti extends boolean,
>(): StylesConfig<TOption, TIsMulti> => ({
  control: (styles, { isFocused }) => ({
    ...styles,
    padding: '0 0.625rem',
    width: '100%',
    backgroundColor: 'var(--field-surface)',
    color: 'var(--foreground)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: isFocused ? 'var(--focus)' : 'var(--secondary)',
    borderRadius: '0.625rem',
    outline: 'none',
    boxShadow: isFocused ? '0 0 0 2px var(--focus-ring)' : 'none',
    minHeight: 'var(--field-height)',
    fontSize: '0.9375rem',
    '@media (max-width: 490px)': {
      fontSize: '1rem',
    },
    cursor: 'pointer',
    transition: 'border-color 160ms, box-shadow 160ms',
    '&:hover': {
      borderColor: isFocused ? 'var(--focus)' : 'var(--muted)',
    },
  }),
  menu: (styles) => ({
    ...styles,
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--secondary)',
    borderRadius: '0.625rem',
    marginTop: '4px',
    zIndex: 3,
    overflow: 'hidden',
  }),
  menuList: (styles) => ({
    ...styles,
    padding: 0,
    backgroundColor: 'var(--neutral)',
  }),
  option: (styles, { isFocused, isSelected }) => ({
    ...styles,
    backgroundColor: isSelected
      ? 'var(--primary-dark)'
      : isFocused
        ? 'var(--highlight)'
        : 'var(--background)',
    color: isSelected || isFocused ? 'white' : 'var(--foreground)',
    padding: '11px 12px',
    overflowWrap: 'anywhere',
    cursor: 'pointer',
  }),
  valueContainer: (styles) => ({
    ...styles,
    padding: '4px 0',
  }),
  singleValue: (styles) => ({
    ...styles,
    color: 'var(--foreground)',
    margin: 0,
    whiteSpace: 'normal',
    lineHeight: 1.2,
  }),
  input: (styles) => ({
    ...styles,
    color: 'var(--foreground)',
    margin: 0,
    padding: 0,
  }),
  indicatorSeparator: () => ({
    display: 'none',
  }),
  dropdownIndicator: (styles, { isFocused }) => ({
    ...styles,
    padding: 0,
    svg: {
      fill: isFocused ? 'var(--focus)' : 'var(--muted)',
    },
  }),
})

type JBSelectProps<
  TOption extends JBSelectOption,
  TIsMulti extends boolean = false,
> = {
  name?: string
  options: readonly TOption[]
  isMulti?: TIsMulti
  value?: OnChangeValue<TOption, TIsMulti>
  onChange?: (value: OnChangeValue<TOption, TIsMulti>) => void
  testId?: string
}

const getSelectComponents = <
  TOption extends JBSelectOption,
  TIsMulti extends boolean,
>(
  name: string | undefined
): SelectComponentsConfig<TOption, TIsMulti, GroupBase<TOption>> => ({
  Option: (props: OptionProps<TOption, TIsMulti>) => (
    <ReactSelectComponents.Option
      {...props}
      innerProps={
        {
          ...props.innerProps,
          'data-testid': name
            ? `${name}-option-${props.data.value}`
            : undefined,
        } as typeof props.innerProps & { 'data-testid'?: string }
      }
    />
  ),
})

export const JBSelect = <
  TOption extends JBSelectOption,
  TIsMulti extends boolean = false,
>({
  name,
  options,
  isMulti,
  value,
  onChange,
  testId,
}: JBSelectProps<TOption, TIsMulti>) => {
  const id = React.useId()
  return (
    <div data-testid={testId}>
      <Select<TOption, TIsMulti>
        instanceId={name ?? id}
        inputId={name}
        name={name}
        options={options}
        isMulti={isMulti}
        value={value}
        onChange={onChange}
        styles={getCustomStyles<TOption, TIsMulti>()}
        components={getSelectComponents<TOption, TIsMulti>(name)}
        classNamePrefix="react-select"
        menuPlacement="auto"
      />
    </div>
  )
}
