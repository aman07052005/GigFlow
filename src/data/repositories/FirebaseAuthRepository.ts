import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';

import { auth } from '../../core/config/firebase';
import { AuthRepository } from '../../domain/repositories/AuthRepository';
import { AuthUser } from '../../domain/entities/AuthUser';

export class FirebaseAuthRepository implements AuthRepository {
  async login(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(auth, email, password);
  }

  async register(email: string, password: string): Promise<void> {
    await createUserWithEmailAndPassword(auth, email, password);
  }

  async logout(): Promise<void> {
    await signOut(auth);
  }

  observe(
    onChange: (user: AuthUser | null) => void,
    onError: (error: unknown) => void
  ): () => void {
    return onAuthStateChanged(
      auth,
      user => onChange(
        user ? { id: user.uid, email: user.email ?? '' } : null
      ),
      onError
    );
  }
}
