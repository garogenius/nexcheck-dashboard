import type { AccountType } from './types'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^\+?[0-9][0-9\s-]{8,18}$/

const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  'password123!',
  'qwerty123',
  'qwerty123!',
  'admin123',
  'admin123!',
  'welcome1',
  'welcome123!',
  '12345678',
  '123456789',
  'nexcheck123',
  'nexcheck123!',
])

export interface PasswordStrength {
  valid: boolean
  score: 0 | 1 | 2 | 3 | 4
  label: 'Too weak' | 'Weak' | 'Fair' | 'Good' | 'Strong'
  message: string | null
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return { valid: false, score: 0, label: 'Too weak', message: 'Password is required.' }
  }

  const minLength = password.length >= 8
  const maxLength = password.length <= 128
  const hasUpper = /[A-Z]/.test(password)
  const hasLower = /[a-z]/.test(password)
  const hasNumber = /\d/.test(password)
  const hasSpecial = /[^A-Za-z0-9]/.test(password)
  const notCommon = !COMMON_PASSWORDS.has(password.trim().toLowerCase())

  let message: string | null = null
  if (!minLength) message = 'Use at least 8 characters.'
  else if (!maxLength) message = 'Password must not exceed 128 characters.'
  else if (!hasUpper) message = 'Add at least one uppercase letter.'
  else if (!hasLower) message = 'Add at least one lowercase letter.'
  else if (!hasNumber) message = 'Add at least one number.'
  else if (!hasSpecial) message = 'Add at least one special character.'
  else if (!notCommon) message = 'Choose a less common password.'

  let passed = 0
  if (minLength) passed += 1
  if (hasUpper && hasLower) passed += 1
  if (hasNumber) passed += 1
  if (hasSpecial) passed += 1
  if (!notCommon || !maxLength) passed = Math.min(passed, 1)

  const score = Math.min(4, passed) as 0 | 1 | 2 | 3 | 4
  const labels: Record<0 | 1 | 2 | 3 | 4, PasswordStrength['label']> = {
    0: 'Too weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  }

  return {
    valid: message === null,
    score,
    label: labels[score],
    message,
  }
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim()
  if (!trimmed) return 'Email address is required.'
  if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address.'
  return null
}

export function validatePhoneNumber(phone: string): string | null {
  const trimmed = phone.trim()
  if (!trimmed) return 'Phone number is required.'
  if (!PHONE_REGEX.test(trimmed)) return 'Enter a valid phone number (e.g. +2348012345678).'
  return null
}

export function validateSignupForm(values: {
  accountType: AccountType
  fullName: string
  email: string
  phoneNumber: string
  organizationName: string
  password: string
  confirmPassword: string
  termsAccepted: boolean
}): Record<string, string> {
  const errors: Record<string, string> = {}

  if (!['INDIVIDUAL', 'BUSINESS_CORPORATE', 'BANKING_ENTERPRISE'].includes(values.accountType)) {
    errors.accountType = 'Select a valid account type.'
  }

  if (values.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.'
  }

  const emailError = validateEmail(values.email)
  if (emailError) errors.email = emailError

  const phoneError = validatePhoneNumber(values.phoneNumber)
  if (phoneError) errors.phoneNumber = phoneError

  if (
    (values.accountType === 'BUSINESS_CORPORATE' ||
      values.accountType === 'BANKING_ENTERPRISE') &&
    values.organizationName.trim().length < 2
  ) {
    errors.organizationName =
      values.accountType === 'BANKING_ENTERPRISE'
        ? 'Institution name is required.'
        : 'Business name is required.'
  }

  const strength = evaluatePasswordStrength(values.password)
  if (!strength.valid && strength.message) {
    errors.password = strength.message
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.'
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  if (!values.termsAccepted) {
    errors.termsAccepted = 'Accept the Terms & Conditions to continue.'
  }

  return errors
}

export function validateLoginForm(values: {
  email: string
  password: string
}): Record<string, string> {
  const errors: Record<string, string> = {}
  const emailError = validateEmail(values.email)
  if (emailError) errors.email = emailError
  if (!values.password) errors.password = 'Password is required.'
  return errors
}
