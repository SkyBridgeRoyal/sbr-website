'use client'

import { useState } from 'react'
import Link from 'next/link'
import DateAwareInput from './DateAwareInput'
import { submitQuoteRequest } from '@/app/actions/bookings'

type Question = {
  id: string
  question_label: string
  field_type: string
  is_required: boolean
  options: unknown
}

type Props = {
  serviceId: string
  questions: Question[]
}

type FormResult =
  | { success: true; referenceNumber: string }
  | { success: false; error: string }

const inputStyle = { width: '100%', padding: '0.5rem' }

// options is stored as a JSON list of strings, e.g. ["Basic", "Comfortable"]
function toOptionList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string')
    : []
}

function OptionalMark({ required }: { required: boolean }) {
  return required ? null : <span className="form-optional"> (optional)</span>
}

function QuestionField({ q }: { q: Question }) {
  const name = `question_${q.id}`
  const options = toOptionList(q.options)

  // "Choose any" list
  if (q.field_type === 'checkbox' && options.length > 0) {
    return (
      <fieldset className="form-fieldset">
        <legend className="form-label">
          {q.question_label}
          <OptionalMark required={q.is_required} />
        </legend>
        <p className="form-hint">Choose all that apply.</p>
        {options.map((option, index) => (
          <label key={option} htmlFor={`${name}_${index}`} className="choice-option">
            <input id={`${name}_${index}`} type="checkbox" name={name} value={option} />
            {option}
          </label>
        ))}
      </fieldset>
    )
  }

  // Single yes/no tick-box
  if (q.field_type === 'checkbox') {
    return (
      <label htmlFor={name} className="choice-option">
        <input id={name} type="checkbox" name={name} value="Yes" required={q.is_required} />
        {q.question_label}
      </label>
    )
  }

  const label = (
    <label htmlFor={name} className="form-label">
      {q.question_label}
      <OptionalMark required={q.is_required} />
    </label>
  )

  if (q.field_type === 'textarea') {
    return (
      <div>
        {label}
        <textarea
          id={name}
          name={name}
          required={q.is_required}
          rows={4}
          className="form-input"
          style={inputStyle}
        />
      </div>
    )
  }

  if (q.field_type === 'select') {
    return (
      <div>
        {label}
        <select
          id={name}
          name={name}
          required={q.is_required}
          defaultValue={options.length === 1 ? options[0] : ''}
          className="form-input"
          style={inputStyle}
        >
          <option value="">Choose one</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
    )
  }

  if (q.field_type === 'number') {
    return (
      <div>
        {label}
        <input
          id={name}
          name={name}
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          required={q.is_required}
          className="form-input"
          style={inputStyle}
        />
      </div>
    )
  }

  const inputType =
    q.field_type === 'date' ? 'date' : q.field_type === 'datetime' ? 'datetime-local' : 'text'

  return (
    <div>
      {label}
      <DateAwareInput
        id={name}
        name={name}
        type={inputType}
        required={q.is_required}
        className="form-input"
        style={inputStyle}
      />
    </div>
  )
}

export default function QuoteRequestForm({ serviceId, questions }: Props) {
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<FormResult | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setResult(null)

    const formData = new FormData(e.currentTarget)
    const answers: { questionId: string; answerText: string }[] = []

    for (const q of questions) {
      const name = `question_${q.id}`
      const text =
        q.field_type === 'checkbox'
          ? formData.getAll(name).map(String).join(', ')
          : String(formData.get(name) ?? '').trim()

      // The browser can't require "at least one" tick-box, so we check here
      if (q.is_required && !text) {
        setResult({ success: false, error: `Please answer: ${q.question_label}` })
        return
      }

      if (text) {
        answers.push({ questionId: q.id, answerText: text })
      }
    }

    setSubmitting(true)

    try {
      const response = await submitQuoteRequest({
        serviceId,
        guestName: String(formData.get('guestName') ?? ''),
        guestEmail: String(formData.get('guestEmail') ?? ''),
        guestPhone: String(formData.get('guestPhone') ?? ''),
        answers,
      })
      setResult(response)
    } catch {
      setResult({
        success: false,
        error: "We couldn't send your request. Please check your internet connection and try again.",
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (result?.success) {
    return (
      <div
        style={{
          border: '2px solid var(--color-gold)',
          borderRadius: '4px',
          padding: '1.5rem',
        }}
      >
        <h3 className="card-title">Request received!</h3>
        <p style={{ marginBottom: '1rem', lineHeight: 1.6 }}>
          Your reference number is <strong>{result.referenceNumber}</strong>. Save this
          number — our team will follow up by email or phone with a quote.
        </p>
        <Link href="/track" className="back-link">
          Check your request status →
        </Link>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}
    >
      <div>
        <label htmlFor="guestName" className="form-label">
          Full name
        </label>
        <input
          id="guestName"
          name="guestName"
          type="text"
          required
          autoComplete="name"
          className="form-input"
          style={inputStyle}
        />
      </div>

      <div>
        <label htmlFor="guestEmail" className="form-label">
          Email
        </label>
        <input
          id="guestEmail"
          name="guestEmail"
          type="email"
          required
          autoComplete="email"
          className="form-input"
          style={inputStyle}
        />
      </div>

      <div>
        <label htmlFor="guestPhone" className="form-label">
          Phone number
        </label>
        <input
          id="guestPhone"
          name="guestPhone"
          type="tel"
          required
          autoComplete="tel"
          className="form-input"
          style={inputStyle}
        />
      </div>

      {questions.map((q) => (
        <QuestionField key={q.id} q={q} />
      ))}

      {result && !result.success && (
        <p role="alert" className="form-error">
          {result.error}
        </p>
      )}

      <button type="submit" disabled={submitting} className="btn-navy">
        {submitting ? 'Submitting...' : 'Request a Quote'}
      </button>
    </form>
  )
}
