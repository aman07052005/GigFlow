import { AuthUser } from '../entities/AuthUser';

export interface AuthRepository {
  login(email: string, password: string): Promise<void>;
  register(email: string, password: string): Promise<void>;
  logout(): Promise<void>;

  observe(
    onChange: (user: AuthUser | null) => void,
    onError: (error: unknown) => void
  ): () => void;
}
