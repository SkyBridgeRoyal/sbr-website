'use client'

import { useState } from 'react'
import { lookupBooking, type LookupResult } from '@/app/actions/lookup'

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  submitted: "Submitted — we've received your request",
  under_review: 'Under review — our team is checking the details',
  more_information_required: 'More information needed — please check your email or phone',
  quote_sent: 'Quote sent — please check your email',
  awaiting_payment: 'Awaiting payment',
  confirmed: 'Confirmed',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
  declined: 'Declined',
}

export default function TrackPage() {
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<LookupResult | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setResult(null)

    const formData = new FormData(event.currentTarget)
    const response = await lookupBooking({
      referenceNumber: String(formData.get('referenceNumber') ?? ''),
      email: String(formData.get('email') ?? ''),
    })

    setResult(response)
    setSubmitting(false)
  }

  return (
    <main style={{ maxWidth: '700px', margin: '0 auto', padding: '3rem 2rem' }}>
      <h1 style={{ marginBottom: '0.5rem' }}>Check Your Request</h1>
      <p style={{ marginBottom: '2rem', lineHeight: 1.6 }}>
        Enter the reference number you received and the email you used.
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <label htmlFor="referenceNumber" style={{ display: 'block', marginBottom: '0.25rem' }}>
            Reference number
          </label>
          <input
            id="referenceNumber"
            name="referenceNumber"
            type="text"
            required
            autoComplete="off"
            placeholder="e.g. D80F47AE"
            className="form-input"
            style={{ width: '100%', padding: '0.5rem', textTransform: 'uppercase' }}
          />
        </div>

        <div>
          <label htmlFor="email" style={{ display: 'block', marginBottom: '0.25rem' }}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="form-input"
            style={{ width: '100%', padding: '0.5rem' }}
          />
        </div>

        <button type="submit" disabled={submitting} className="btn-navy">
          {submitting ? 'Checking...' : 'Check Status'}
        </button>
      </form>

      {result && !result.found && (
        <p role="alert" style={{ color: '#B91C1C' }}>
          {result.error}
        </p>
      )}

      {result && result.found && (
        <div
          style={{
            border: '1px solid var(--color-gold)',
            borderTop: '4px solid var(--color-gold)',
            borderRadius: '4px',
            padding: '1.5rem',
          }}
        >
          <p style={{ marginBottom: '0.5rem' }}>
            <strong>Reference:</strong> {result.referenceNumber}
          </p>
          <p style={{ marginBottom: '0.5rem' }}>
            <strong>Service:</strong> {result.serviceName}
          </p>
          <p style={{ marginBottom: '0.5rem' }}>
            <strong>Status:</strong> {STATUS_LABELS[result.status] ?? result.status}
          </p>
          <p>
            <strong>Submitted:</strong>{' '}
            {new Date(result.submittedAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
      )}
    </main>
  )
}
