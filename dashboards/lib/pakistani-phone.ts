/**
 * Pakistani numbers come in different lengths:
 *   mobile    0300-1234567      11 digits
 *   landline  021-35891234      10-11 digits
 *   UAN       021-111-366-466   12 digits
 *
 * Keep in sync with src/utils/pakistani-phone.util.ts in the backend repo.
 */

/** 0 followed by anything but 3 (mobile) is a landline with a 3-digit area code. */
const isLandlinePrefix = (prefix: string) => /^0[124-9]/.test(prefix)

export const phonePrefixLength = (prefix: string) => (isLandlinePrefix(prefix) ? 3 : 4)
export const phoneSuffixLength = (prefix: string) => (isLandlinePrefix(prefix) ? 9 : 7)

/** UANs saved without their leading 0 under the old 11-digit cap, e.g. "2111-1366466". */
const UAN_MISSING_ZERO = /^(?!92)[2-9]\d11-1\d{6}$/

export function splitPakistaniPhone(value: string) {
  const digits = value.replace(/\D/g, '')

  // Respect the dash while typing, so editing the prefix never pulls digits
  // out of the rest of the number.
  const dash = value.indexOf('-')
  if (dash >= 0 && !UAN_MISSING_ZERO.test(value)) {
    const prefix = value.slice(0, dash).replace(/\D/g, '')
    if (prefix.length <= phonePrefixLength(prefix)) {
      return {
        prefix,
        suffix: value.slice(dash).replace(/\D/g, '').slice(0, phoneSuffixLength(prefix)),
      }
    }
  }

  const all = UAN_MISSING_ZERO.test(value) ? `0${digits}` : digits
  const prefixLength = phonePrefixLength(all)
  return {
    prefix: all.slice(0, prefixLength),
    suffix: all.slice(prefixLength, prefixLength + phoneSuffixLength(all)),
  }
}

export function buildPakistaniPhone(prefix: string, suffix: string) {
  const normalizedPrefix = prefix.replace(/\D/g, '').slice(0, phonePrefixLength(prefix))
  const normalizedSuffix = suffix.replace(/\D/g, '').slice(0, phoneSuffixLength(prefix))

  if (!normalizedPrefix && !normalizedSuffix) {
    return ''
  }
  if (!normalizedSuffix) {
    return normalizedPrefix
  }

  return `${normalizedPrefix}-${normalizedSuffix}`
}

export function isCompletePakistaniPhone(value: string) {
  const digits = value.replace(/\D/g, '')
  return /^03\d{9}$/.test(digits) || /^0[124-9]\d{8,10}$/.test(digits)
}
