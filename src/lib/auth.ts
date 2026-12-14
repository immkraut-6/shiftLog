export const passwordChecks = (p: string) => [
  { label: 'At least 8 characters', ok: p.length >= 8 },
  { label: 'At least one letter', ok: /[A-Za-z]/.test(p) },
  { label: 'At least one number', ok: /\d/.test(p) },
]

const messages: Record<string, string> = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/invalid-email': 'That email address is not valid.',
  'auth/email-already-in-use': 'This email already has an account. Log in, use Google, or reset the password.',
  'auth/weak-password': 'That password is too weak.',
  'auth/password-does-not-meet-requirements': 'That password does not meet the rules.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No internet connection. Connect once to sign in.',
  'auth/popup-closed-by-user': 'Google sign-in was closed before finishing.',
  'auth/popup-blocked': 'The browser blocked the Google window. Allow pop-ups, or use email.',
  'auth/unauthorized-domain': 'This web address is not allowed yet. Add it in Firebase → Authentication → Settings.',
  'auth/operation-not-allowed': 'This sign-in method is turned off in Firebase.',
}

export const authMessage = (error: unknown) =>
  messages[(error as { code?: string })?.code ?? ''] ?? 'Something went wrong. Please try again.'
