'use client'

import { useState, type InputHTMLAttributes } from 'react'

// Empty date boxes in desktop browsers show a sample date in full colour,
// which looks like a real answer. This dims the text until a date is picked.
export default function DateAwareInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const isDateType = props.type === 'date' || props.type === 'datetime-local'
  const [isEmpty, setIsEmpty] = useState(true)

  const className = [props.className, isDateType && isEmpty ? 'date-empty' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <input
      {...props}
      className={className}
      onChange={(e) => {
        setIsEmpty(e.currentTarget.value === '')
        props.onChange?.(e)
      }}
    />
  )
}
