/**
 * Single source of truth for business contact details.
 *
 * TODO(backend): replace with `GET /api/settings/contact` once Laravel lands.
 */

export interface ContactConfig {
  companyName: string
  legalNote: string
  email: string
  phoneDisplay: string | null
  whatsappNumber: string | null
  whatsappDisplay: string | null
  addressLines: string[]
  cityRegion: string
  isVerified: boolean
}

export const CONTACT: ContactConfig = {
  companyName: 'Pushp Narayan Stone Suppliers',
  legalNote:
    'Complete Natural Stone, Marble & Flooring Solutions — Wholesale & Retail Inquiries Welcome',
  email: 'pushpnarayanstonesuppliers@gmail.com',
  phoneDisplay: '+91 99284 75806',
  whatsappNumber: '919928475806',
  whatsappDisplay: '+91 992847d5806',
  addressLines: [
    'Industrial Area, Nimana Road',
    'Teh. Ramganjmandi',
    'Kota, Rajasthan - 326519',
  ],
  cityRegion: 'Kota, Rajasthan, India',
  isVerified: true,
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
}): string {
  const text = [
    'Hello Pushp Narayan Stone Supplier,',
    prefill?.product ? `I am interested in: ${prefill.product}.` : '',
    'Please share quotation and availability details.',
  ]
    .filter(Boolean)
    .join(' ')

  if (CONTACT.whatsappNumber) {
    return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(text)}`
  }

  const params = new URLSearchParams()
  if (prefill?.product) params.set('product', prefill.product)
  if (prefill?.source) params.set('source', prefill.source)
  params.set('message', text)
  return `/contact?${params.toString()}#inquiry`
}
