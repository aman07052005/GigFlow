import { AuthRepository } from '../repositories/AuthRepository';
import { AuthUser } from '../entities/AuthUser';
import { ValidationError } from '../../core/errors/authErrors';

export class AuthUseCases {
  constructor(private readonly repository: AuthRepository) {}

  private validate(email: string, password: string): void {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      throw new ValidationError('Enter a valid email address.');
    }

    if (!password) {
      throw new ValidationError('Password is required.');
    }
  }

  async login(email: string, password: string): Promise<void> {
    this.validate(email, password);
    await this.repository.login(email.trim(), password);
  }

  async register(email: string, password: string): Promise<void> {
    this.validate(email, password);

    if (password.length < 6) {
      throw new ValidationError(
        'Password must contain at least 6 characters.'
      );
    }

    await this.repository.register(email.trim(), password);
  }

  logout(): Promise<void> {
    return this.repository.logout();
  }

  observe(
    onChange: (user: AuthUser | null) => void,
    onError: (error: unknown) => void
  ): () => void {
    return this.repository.observe(onChange, onError);
  }
}
