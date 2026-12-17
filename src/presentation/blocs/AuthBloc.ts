import { BehaviorSubject, Subject, exhaustMap, from } from 'rxjs';
import { AuthUser } from '../../domain/entities/AuthUser';
import { AuthUseCases } from '../../domain/usecases/AuthUseCases';
import { getAuthErrorMessage } from '../../core/errors/authErrors';

export type AuthEvent =
  | { type: 'LOGIN'; email: string; password: string }
  | { type: 'REGISTER'; email: string; password: string }
  | { type: 'LOGOUT' }
  | { type: 'CLEAR_ERROR' };

export interface AuthState {
  user: AuthUser | null;
  initializing: boolean;
  busy: boolean;
  error: string | null;
}

export class AuthBloc {
  private readonly events = new Subject<AuthEvent>();

  private readonly state = new BehaviorSubject<AuthState>({
    user: null,
    initializing: true,
    busy: false,
    error: null,
  });

  constructor(private readonly useCases: AuthUseCases) {}

  getSnapshot = (): AuthState => this.state.value;

  subscribe = (listener: () => void): (() => void) => {
    const subscription = this.state.subscribe(() => listener());
    return () => subscription.unsubscribe();
  };

  private update(patch: Partial<AuthState>): void {
    this.state.next({ ...this.state.value, ...patch });
  }

  connect = (): (() => void) => {
    this.update({ initializing: true });

    const subscription = this.events.pipe(
      exhaustMap(event => from(this.handle(event)))
    ).subscribe();

    const unsubscribeAuth = this.useCases.observe(
      user => this.update({ user, initializing: false }),
      error => this.update({
        initializing: false,
        error: getAuthErrorMessage(error),
      })
    );

    return () => {
      subscription.unsubscribe();
      unsubscribeAuth();
    };
  };

  dispatch(event: AuthEvent): void {
    if (event.type === 'CLEAR_ERROR') {
      this.update({ error: null });
      return;
    }

    this.events.next(event);
  }

  private async handle(event: AuthEvent): Promise<void> {
    this.update({ busy: true, error: null });

    try {
      switch (event.type) {
        case 'LOGIN':
          await this.useCases.login(event.email, event.password);
          break;

        case 'REGISTER':
          await this.useCases.register(event.email, event.password);
          break;

        case 'LOGOUT':
          await this.useCases.logout();
          break;
      }
    } catch (error) {
      this.update({ error: getAuthErrorMessage(error) });
    } finally {
      this.update({ busy: false });
    }
  }
}
