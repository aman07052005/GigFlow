import { BehaviorSubject, Subject, concatMap, from } from 'rxjs';

import {
  Task,
  TaskInput,
  PriorityFilter,
  StatusFilter,
} from '../../domain/entities/Task';

import {
  TaskUseCases,
  filterAndSortTasks,
} from '../../domain/usecases/TaskUseCases';

import { getTaskErrorMessage } from '../../core/errors/taskErrors';

type MutationEvent =
  | { type: 'CREATE'; input: TaskInput }
  | { type: 'UPDATE'; id: string; input: TaskInput }
  | { type: 'DELETE'; id: string }
  | { type: 'TOGGLE'; id: string; completed: boolean };

export type TaskEvent =
  | MutationEvent
  | { type: 'SET_PRIORITY'; priority: PriorityFilter }
  | { type: 'SET_STATUS'; status: StatusFilter }
  | { type: 'CLEAR_ERROR' };

export interface TaskState {
  tasks: Task[];
  visibleTasks: Task[];
  priorityFilter: PriorityFilter;
  statusFilter: StatusFilter;
  loading: boolean;
  busy: boolean;
  source: 'loading' | 'cache' | 'server';
  pendingWrites: boolean;
  error: string | null;
}

interface Mutation {
  event: MutationEvent;
  resolve: (successful: boolean) => void;
}

export class TaskBloc {
  private readonly events = new Subject<Mutation>();
  private connected = false;

  private readonly state = new BehaviorSubject<TaskState>({
    tasks: [],
    visibleTasks: [],
    priorityFilter: 'all',
    statusFilter: 'all',
    loading: true,
    busy: false,
    source: 'loading',
    pendingWrites: false,
    error: null,
  });

  constructor(private readonly useCases: TaskUseCases) {}

  getSnapshot = (): TaskState => this.state.value;

  subscribe = (listener: () => void): (() => void) => {
    const subscription = this.state.subscribe(() => listener());
    return () => subscription.unsubscribe();
  };

  private update(patch: Partial<TaskState>): void {
    const next = { ...this.state.value, ...patch };

    next.visibleTasks = filterAndSortTasks(
      next.tasks,
      next.priorityFilter,
      next.statusFilter
    );

    this.state.next(next);
  }

  connect = (): (() => void) => {
    this.connected = true;

    let active = true;
    let serverSeen = false;

    this.update({
      loading: true,
      source: 'loading',
    });

    const subscription = this.events.pipe(
      concatMap(mutation => from(this.handle(mutation)))
    ).subscribe();

    this.useCases.loadCached().then(tasks => {
      if (active && !serverSeen) {
        this.update({
          tasks,
          loading: false,
          source: 'cache',
        });
      }
    }).catch(error => {
      if (active && !serverSeen) {
        this.update({
          loading: false,
          error: getTaskErrorMessage(error),
        });
      }
    });

    const unsubscribe = this.useCases.observe(
      snapshot => {
        if (!active) return;

        if (!snapshot.fromCache) {
          serverSeen = true;
        }

        // Do not replace persistent local data with an empty
        // in-memory Firestore snapshot during initial loading.
        if (snapshot.fromCache && !serverSeen) {
          this.update({ source: 'cache' });
          return;
        }

        this.update({
          tasks: snapshot.tasks,
          loading: false,
          source: snapshot.fromCache ? 'cache' : 'server',
          pendingWrites: snapshot.pendingWrites,
        });
      },
      error => {
        if (active) {
          this.update({
            loading: false,
            source: 'cache',
            error: getTaskErrorMessage(error),
          });
        }
      }
    );

    return () => {
      active = false;
      this.connected = false;
      subscription.unsubscribe();
      unsubscribe();
    };
  };

  dispatch(event: TaskEvent): Promise<boolean> {
    switch (event.type) {
      case 'SET_PRIORITY':
        this.update({ priorityFilter: event.priority });
        return Promise.resolve(true);

      case 'SET_STATUS':
        this.update({ statusFilter: event.status });
        return Promise.resolve(true);

      case 'CLEAR_ERROR':
        this.update({ error: null });
        return Promise.resolve(true);
    }

    if (!this.connected || this.state.value.busy) {
      return Promise.resolve(false);
    }

    if (this.state.value.source !== 'server') {
      this.update({
        error: 'Connect to the internet to make changes.',
      });

      return Promise.resolve(false);
    }

    this.update({ busy: true, error: null });

    return new Promise(resolve => {
      this.events.next({ event, resolve });
    });
  }

  private async handle(mutation: Mutation): Promise<void> {
    const { event, resolve } = mutation;
    let successful = false;

    try {
      switch (event.type) {
        case 'CREATE':
          await this.useCases.create(event.input);
          break;

        case 'UPDATE':
          await this.useCases.update(event.id, event.input);
          break;

        case 'DELETE':
          await this.useCases.remove(event.id);
          break;

        case 'TOGGLE':
          await this.useCases.setCompleted(
            event.id,
            event.completed
          );
          break;
      }

      successful = true;
    } catch (error) {
      this.update({ error: getTaskErrorMessage(error) });
    } finally {
      this.update({ busy: false });
      resolve(successful);
    }
  }
}

