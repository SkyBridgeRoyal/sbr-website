'use client'

import { useState } from 'react'
import Link from 'next/link'
import { submitQuoteRequest } from '@/app/actions/bookings'

type Question = {
  id: string
  question_label: string
  field_type: string
  is_required: boolean
}

type Props = {
  serviceId: string
  questions: Question[]
}

type FormResult =
  | { success: true; referenceNumber: string }
  | { success: false; error: string }

export default function QuoteRequestForm({ serviceId, questions }: Props) {
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<FormResult | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitting(true)

    const formData = new FormData(e.currentTarget)

    const answers = questions.map((q) => ({
      questionId: q.id,
      answerText: (formData.get(`question_${q.id}`) as string) || '',
    }))

    const response = await submitQuoteRequest({
      serviceId,
      guestName: formData.get('guestName') as string,
      guestEmail: formData.get('guestEmail') as string,
      guestPhone: formData.get('guestPhone') as string,
      answers,
    })

    setResult(response)
    setSubmitting(false)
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
          style={{ width: '100%', padding: '0.5rem' }}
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
          style={{ width: '100%', padding: '0.5rem' }}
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
          style={{ width: '100%', padding: '0.5rem' }}
        />
      </div>

      {questions.map((q) => (
        <div key={q.id}>
          <label htmlFor={`question_${q.id}`} className="form-label">
            {q.question_label}
          </label>
          {q.field_type === 'textarea' ? (
            <textarea
              id={`question_${q.id}`}
              name={`question_${q.id}`}
              required={q.is_required}
              rows={4}
              className="form-input"
              style={{ width: '100%', padding: '0.5rem' }}
            />
          ) : (
            <input
              id={`question_${q.id}`}
              name={`question_${q.id}`}
              type="text"
              required={q.is_required}
              className="form-input"
              style={{ width: '100%', padding: '0.5rem' }}
            />
          )}
        </div>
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
