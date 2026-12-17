import { BehaviorSubject } from 'rxjs';
import type { DeadlineView } from '../../domain/usecases/TaskDiscovery';
import { toDateString } from '../../core/utils/dates';

export interface TaskDiscoveryState {
  query: string;
  deadlineView: DeadlineView;
  today: string;
}

export type TaskDiscoveryEvent =
  | { type: 'SET_QUERY'; query: string }
  | { type: 'SET_DEADLINE'; deadline: DeadlineView }
  | { type: 'RESET' }
  | { type: 'REFRESH_DATE' };

export class TaskDiscoveryBloc {
  private readonly state = new BehaviorSubject<TaskDiscoveryState>({
    query: '',
    deadlineView: 'all',
    today: toDateString(new Date()),
  });

  getSnapshot = (): TaskDiscoveryState => this.state.value;

  subscribe = (listener: () => void): (() => void) => {
    const subscription = this.state.subscribe(() => listener());
    return () => subscription.unsubscribe();
  };

  dispatch(event: TaskDiscoveryEvent): void {
    const current = this.state.value;
    switch (event.type) {
      case 'SET_QUERY':
        this.state.next({ ...current, query: event.query });
        break;
      case 'SET_DEADLINE':
        this.state.next({ ...current, deadlineView: event.deadline });
        break;
      case 'RESET':
        this.state.next({ query: '', deadlineView: 'all', today: toDateString(new Date()) });
        break;
      case 'REFRESH_DATE': {
        const today = toDateString(new Date());
        if (today !== current.today) this.state.next({ ...current, today });
        break;
      }
    }
  }
}
