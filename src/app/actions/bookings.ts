'use server'

import { supabaseServer } from '@/lib/supabase-server'

type AnswerInput = { questionId: string; answerText: string }

type QuoteRequestInput = {
  serviceId: string
  guestName: string
  guestEmail: string
  guestPhone: string
  answers: AnswerInput[]
}

type QuoteRequestResult =
  | { success: true; referenceNumber: string }
  | { success: false; error: string }

type QuestionRow = {
  id: string
  question_label: string
  field_type: string
  is_required: boolean
  options: unknown
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_SHORT_ANSWER = 200
const MAX_LONG_ANSWER = 2000
const ONE_DAY_MS = 24 * 60 * 60 * 1000

// options is stored as a JSON list of strings, e.g. ["Basic", "Comfortable"]
function toOptionList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string')
    : []
}

export async function submitQuoteRequest(
  input: QuoteRequestInput
): Promise<QuoteRequestResult> {
  const guestName = (input.guestName ?? '').trim()
  const guestEmail = (input.guestEmail ?? '').trim().toLowerCase()
  const guestPhone = (input.guestPhone ?? '').trim()

  if (!guestName || !guestEmail || !guestPhone) {
    return { success: false, error: 'Please fill in your name, email, and phone number.' }
  }

  if (
    guestName.length > MAX_SHORT_ANSWER ||
    guestPhone.length > 40 ||
    guestEmail.length > 254 ||
    !EMAIL_PATTERN.test(guestEmail)
  ) {
    return { success: false, error: 'Please check your name, email, and phone number.' }
  }

  // 1. The service must exist, be published, and accept quote requests
  const { data: service, error: serviceError } = await supabaseServer
    .from('services')
    .select('id, booking_type')
    .eq('id', input.serviceId)
    .eq('status', 'published')
    .maybeSingle()

  if (serviceError || !service || service.booking_type !== 'quote_request') {
    return { success: false, error: 'This service is not available right now. Please contact us.' }
  }

  // 2. Check every answer against the questions stored in the database,
  //    never against what the browser claims the questions are
  const { data: questions, error: questionsError } = await supabaseServer
    .from('service_questions')
    .select('id, question_label, field_type, is_required, options')
    .eq('service_id', service.id)

  if (questionsError || !questions) {
    console.error('Failed to load service questions:', questionsError)
    return { success: false, error: 'Something went wrong submitting your request. Please try again.' }
  }

  const submitted = new Map<string, string>()
  for (const answer of input.answers ?? []) {
    if (typeof answer?.questionId === 'string' && typeof answer?.answerText === 'string') {
      submitted.set(answer.questionId, answer.answerText.trim())
    }
  }

  const answerRows: { question_id: string; answer_text: string }[] = []

  for (const q of questions as QuestionRow[]) {
    const text = submitted.get(q.id) ?? ''

    if (!text) {
      if (q.is_required) {
        return { success: false, error: `Please answer: ${q.question_label}` }
      }
      continue
    }

    const limit = q.field_type === 'textarea' ? MAX_LONG_ANSWER : MAX_SHORT_ANSWER
    if (text.length > limit) {
      return { success: false, error: `Your answer to "${q.question_label}" is too long.` }
    }

    const options = toOptionList(q.options)
    const invalidChoice = { success: false as const, error: `Please choose a valid answer for: ${q.question_label}` }

    if (q.field_type === 'select' && options.length > 0 && !options.includes(text)) {
      return invalidChoice
    }

    if (q.field_type === 'checkbox' && options.length > 0) {
      const picked = text.split(', ')
      if (picked.some((choice) => !options.includes(choice))) {
        return invalidChoice
      }
    }

    if (q.field_type === 'number' && !/^\d+$/.test(text)) {
      return { success: false, error: `Please enter a whole number for: ${q.question_label}` }
    }

    if (q.field_type === 'date' || q.field_type === 'datetime') {
      const time = Date.parse(text)
      if (Number.isNaN(time)) {
        return { success: false, error: `Please enter a valid date for: ${q.question_label}` }
      }
      // One day of slack covers time-zone differences between the customer and our server
      if (time < Date.now() - ONE_DAY_MS) {
        return { success: false, error: `That date has already passed. Please check: ${q.question_label}` }
      }
    }

    answerRows.push({ question_id: q.id, answer_text: text })
  }

  // 3. Create the booking record itself
  const { data: booking, error: bookingError } = await supabaseServer
    .from('bookings')
    .insert({
      service_id: service.id,
      booking_type: 'quote_request',
      status: 'submitted',
      guest_name: guestName,
      guest_email: guestEmail,
      guest_phone: guestPhone,
    })
    .select('id, reference_number')
    .single()

  if (bookingError || !booking) {
    console.error('Failed to create booking:', bookingError)
    return { success: false, error: 'Something went wrong submitting your request. Please try again.' }
  }

  // 4. Save each answer, linked to the booking we just created
  if (answerRows.length > 0) {
    const { error: answersError } = await supabaseServer
      .from('booking_answers')
      .insert(answerRows.map((row) => ({ ...row, booking_id: booking.id })))

    if (answersError) {
      console.error('Failed to save booking answers:', answersError)
      // The booking record already exists, so staff can still follow up
      // even if saving an answer failed — we don't undo the booking.
    }
  }

  return { success: true, referenceNumber: booking.reference_number }
}
