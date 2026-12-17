import { ValidationError } from './authErrors';

export function getTaskErrorMessage(error: unknown): string {
  if (error instanceof ValidationError) {
    return error.message;
  }

  const code = (error as { code?: string })?.code;

  switch (code) {
    case 'permission-denied':
      return 'You do not have permission to access these tasks.';
    case 'unavailable':
    case 'deadline-exceeded':
      return 'Connection unavailable. Please try again.';
    case 'not-found':
      return 'This task no longer exists.';
    default:
      return 'Unable to complete the operation. Please try again.';
  }
}
