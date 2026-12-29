/**
 * Turns what the user typed into a link target, or null if it isn't usable.
 * Only web, email and phone links are allowed, so imported or typed text can never become a
 * `javascript:` (or other) link in the editor or in the PDF.
 */
export function normalizeUrl(input: string): string | null {
  const value = input.trim()
  if (!value) return null
  if (/^(https?:\/\/|mailto:|tel:)\S+$/i.test(value)) return value
  if (/^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(value)) return `mailto:${value}`
  if (/^\+?[\d\s().-]{6,}$/.test(value) && /\d{5,}/.test(value.replace(/\D/g, ''))) {
    return `tel:${value.replace(/[^\d+]/g, '')}`
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(value) && !/^[^:]+:\d/.test(value)) return null // another scheme
  if (/\s/.test(value) || !value.includes('.')) return null
  return `https://${value}`
}
