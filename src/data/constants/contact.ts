/**
 * Single source of truth for business contact details.
 *
 * TODO(backend): replace with `GET /api/settings/contact` once Laravel lands.
 */

export interface PhoneContact {
  /** Shown to visitors, e.g. "+91 99284 75806". */
  display: string
  /** Dial/wa.me friendly digits with country code, e.g. "919928475806". */
  digits: string
  /** Number the WhatsApp buttons open. */
  whatsapp?: boolean
  /** Team name shown next to the number (optional). */
  label?: string
}

export interface ContactConfig {
  companyName: string
  legalNote: string
  email: string
  /** Every callable number, first one is the primary contact. */
  phoneNumbers: PhoneContact[]
  /** Kept for simple single-number rendering. */
  phoneDisplay: string | null
  whatsappNumber: string | null
  whatsappDisplay: string | null
  addressLines: string[]
  cityRegion: string
  isVerified: boolean
}

const PHONE_NUMBERS: PhoneContact[] = [
  { display: '+91 99284 75806', digits: '919928475806', whatsapp: true },
  { display: '+91 63788 08001', digits: '916378808001' },
]

const PRIMARY_PHONE = PHONE_NUMBERS[0]
const WHATSAPP_PHONE = PHONE_NUMBERS.find((phone) => phone.whatsapp) ?? PRIMARY_PHONE

export const CONTACT: ContactConfig = {
  companyName: 'Pushp Narayan Stone Suppliers',
  legalNote:
    'Complete Natural Stone, Marble & Flooring Solutions — Wholesale & Retail Inquiries Welcome',
  email: 'pushpnarayanstonesuppliers@gmail.com',
  phoneNumbers: PHONE_NUMBERS,
  phoneDisplay: PRIMARY_PHONE?.display ?? null,
  whatsappNumber: WHATSAPP_PHONE?.digits ?? null,
  whatsappDisplay: WHATSAPP_PHONE?.display ?? null,
  addressLines: [
    'Industrial Area, Nimana Road',
    'Teh. Ramganjmandi',
    'Kota, Rajasthan - 326519',
  ],
  cityRegion: 'Kota, Rajasthan, India',
  isVerified: true,
}

/** `tel:` link for a number from `CONTACT.phoneNumbers`. */
export function telHref(digits: string): string {
  return `tel:+${digits.replace(/[^\d]/g, '')}`
}

/**
 * WhatsApp CTA behaviour.
 *
 * When WhatsApp is configured, CTAs open a native wa.me link. Otherwise,
 * they fall back to the inquiry form with the product pre-filled.
 */
export function whatsappHref(prefill?: {
  product?: string
  source?: string
  /** Pick a specific number, defaults to the WhatsApp-enabled one. */
  digits?: string
}): string {
  const text = [
    'Hello Pushp Narayan Stone Supplier,',
    prefill?.product ? `I am interested in: ${prefill.product}.` : '',
    'Please share quotation and availability details.',
  ]
    .filter(Boolean)
    .join(' ')

  const number = prefill?.digits
    ? prefill.digits.replace(/[^\d]/g, '')
    : CONTACT.whatsappNumber

  if (number) {
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
  }

  const params = new URLSearchParams()
  if (prefill?.product) params.set('product', prefill.product)
  if (prefill?.source) params.set('source', prefill.source)
  params.set('message', text)
  return `/contact?${params.toString()}#inquiry`
}
