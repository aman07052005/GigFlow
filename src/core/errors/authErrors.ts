export class ValidationError extends Error {}

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof ValidationError) {
    return error.message;
  }

  const code = (error as { code?: string })?.code;

  switch (code) {
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email.';
    case 'auth/weak-password':
      return 'Password must contain at least 6 characters.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    case 'auth/operation-not-allowed':
      return 'Email/password authentication is not enabled.';
    case 'auth/invalid-api-key':
    case 'auth/api-key-not-valid':
      return 'Firebase configuration is invalid.';
    default:
      return 'Something went wrong. Please try again.';
  }
}
