'use server'

import { supabaseServer } from '@/lib/supabase-server'

export type LookupResult =
  | {
      found: true
      referenceNumber: string
      serviceName: string
      status: string
      submittedAt: string
    }
  | { found: false; error: string }

const NOT_FOUND_MESSAGE =
  "We couldn't find a request with that reference number and email. Please check both and try again."

export async function lookupBooking(input: {
  referenceNumber: string
  email: string
}): Promise<LookupResult> {
  const referenceNumber = input.referenceNumber.trim().toUpperCase()
  const email = input.email.trim().toLowerCase()

  if (!referenceNumber || !email) {
    return { found: false, error: 'Please enter both your reference number and email.' }
  }

  const { data, error } = await supabaseServer
    .from('bookings')
    .select('reference_number, guest_email, status, created_at, services(name)')
    .eq('reference_number', referenceNumber)
    .maybeSingle()

  if (error) {
    console.error('Lookup failed:', error.message)
    return { found: false, error: 'Something went wrong. Please try again in a moment.' }
  }

  const storedEmail = String(data?.guest_email ?? '').trim().toLowerCase()

  if (!data || storedEmail !== email) {
    return { found: false, error: NOT_FOUND_MESSAGE }
  }

  const service = data.services as { name: string } | { name: string }[] | null
  const serviceName = Array.isArray(service)
    ? service[0]?.name ?? ''
    : service?.name ?? ''

  return {
    found: true,
    referenceNumber: data.reference_number,
    serviceName,
    status: data.status,
    submittedAt: data.created_at,
  }
}
