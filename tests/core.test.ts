import { describe, it, expect, jest } from '@jest/globals';

import {
  validateTaskInput,
  filterAndSortTasks,
  TaskUseCases,
} from '../src/domain/usecases/TaskUseCases';

import { AuthUseCases } from '../src/domain/usecases/AuthUseCases';
import { parseTask } from '../src/data/models/TaskModel';
import { isValidDateString } from '../src/core/utils/dates';
import { TaskBloc } from '../src/presentation/blocs/TaskBloc';

import type {
  Task,
  TaskInput,
  Priority,
} from '../src/domain/entities/Task';

import type {
  TaskSnapshot,
} from '../src/domain/repositories/TaskRepository';

const sample: TaskInput = {
  title: 'Client meeting',
  description: 'Discuss requirements',
  dueDate: '2026-12-18',
  priority: 'high',
};

function makeTask(
  id: string,
  dueDate: string,
  priority: Priority,
  completed = false
): Task {
  return {
    ...sample,
    id,
    dueDate,
    priority,
    completed,
    createdAt: 100,
    updatedAt: 100,
  };
}

const sampleTasks = [
  makeTask('1', '2026-12-20', 'medium'),
  makeTask('2', '2026-12-17', 'low'),
  makeTask('3', '2026-12-18', 'high', true),
];

describe('Task validation', () => {
  it('accepts valid task data', () => {
    expect(validateTaskInput(sample)).toEqual(sample);
  });

  it('trims title and description', () => {
    const result = validateTaskInput({
      ...sample,
      title: '  Meeting  ',
      description: '  Discuss requirements  ',
    });

    expect(result.title).toBe('Meeting');
    expect(result.description).toBe('Discuss requirements');
  });

  it('rejects empty title', () => {
    expect(() =>
      validateTaskInput({ ...sample, title: ' ' })
    ).toThrow();
  });

  it('rejects oversized title', () => {
    expect(() =>
      validateTaskInput({ ...sample, title: 'a'.repeat(121) })
    ).toThrow();
  });

  it('rejects empty description', () => {
    expect(() =>
      validateTaskInput({ ...sample, description: '' })
    ).toThrow();
  });

  it('rejects invalid dates', () => {
    expect(() =>
      validateTaskInput({ ...sample, dueDate: '2026-02-30' })
    ).toThrow();
  });

  it('rejects invalid priority', () => {
    expect(() =>
      validateTaskInput({
        ...sample,
        priority: 'urgent' as Priority,
      })
    ).toThrow();
  });

  it('validates leap-year dates', () => {
    expect(isValidDateString('2028-02-29')).toBe(true);
    expect(isValidDateString('2027-02-29')).toBe(false);
  });
});

describe('Task filtering and sorting', () => {
  it('sorts tasks by earliest due date', () => {
    const result = filterAndSortTasks(sampleTasks, 'all', 'all');
    expect(result.map(task => task.id)).toEqual(['2', '3', '1']);
  });

  it('filters by high priority', () => {
    const result = filterAndSortTasks(sampleTasks, 'high', 'all');
    expect(result.map(task => task.id)).toEqual(['3']);
  });

  it('filters completed tasks', () => {
    const result = filterAndSortTasks(
      sampleTasks, 'all', 'completed'
    );

    expect(result.map(task => task.id)).toEqual(['3']);
  });

  it('filters incomplete tasks', () => {
    const result = filterAndSortTasks(
      sampleTasks, 'all', 'incomplete'
    );

    expect(result.map(task => task.id)).toEqual(['2', '1']);
  });

  it('combines priority and status filters', () => {
    expect(
      filterAndSortTasks(sampleTasks, 'high', 'completed')
        .map(task => task.id)
    ).toEqual(['3']);

    expect(
      filterAndSortTasks(sampleTasks, 'high', 'incomplete')
    ).toEqual([]);
  });

  it('does not mutate the original task list', () => {
    filterAndSortTasks(sampleTasks, 'all', 'all');

    expect(sampleTasks.map(task => task.id))
      .toEqual(['1', '2', '3']);
  });
});

describe('Task data model', () => {
  it('parses valid stored tasks', () => {
    expect(parseTask('1', sampleTasks[0]))
      .toEqual(sampleTasks[0]);
  });

  it('rejects malformed stored data', () => {
    expect(parseTask('1', { title: 'Incomplete data' }))
      .toBeNull();
  });
});

function createAuthRepository() {
  return {
    login: jest.fn(async (_email: string, _password: string) => {}),
    register: jest.fn(async (_email: string, _password: string) => {}),
    logout: jest.fn(async () => {}),
    observe: jest.fn(() => () => {}),
  };
}

describe('Authentication use cases', () => {
  it('passes valid credentials to the repository', async () => {
    const repository = createAuthRepository();
    const service = new AuthUseCases(repository);

    await service.login('  test@example.com  ', 'password');

    expect(repository.login)
      .toHaveBeenCalledWith('test@example.com', 'password');
  });

  it('rejects invalid email addresses', async () => {
    const service = new AuthUseCases(createAuthRepository());

    await expect(service.login('invalid', 'password'))
      .rejects.toThrow();
  });

  it('rejects weak registration passwords', async () => {
    const service = new AuthUseCases(createAuthRepository());

    await expect(service.register('test@example.com', '123'))
      .rejects.toThrow();
  });

  it('calls logout on the repository', async () => {
    const repository = createAuthRepository();
    const service = new AuthUseCases(repository);

    await service.logout();

    expect(repository.logout).toHaveBeenCalledTimes(1);
  });
});

function createTaskRepository(
  fromCache = false,
  cached: Task[] = []
) {
  return {
    loadCached: jest.fn(async () => cached),

    observe: jest.fn(
      (onChange: (snapshot: TaskSnapshot) => void) => {
        onChange({
          tasks: fromCache ? [] : sampleTasks,
          fromCache,
          pendingWrites: false,
        });

        return () => {};
      }
    ),

    create: jest.fn(async (_input: TaskInput) => {}),
    update: jest.fn(async (_id: string, _input: TaskInput) => {}),
    remove: jest.fn(async (_id: string) => {}),
    setCompleted: jest.fn(
      async (_id: string, _completed: boolean) => {}
    ),
  };
}

describe('Task BLoC', () => {
  it('loads and filters tasks from the repository', async () => {
    const repository = createTaskRepository();

    const bloc = new TaskBloc(new TaskUseCases(repository));
    const disconnect = bloc.connect();

    try {
      await bloc.dispatch({
        type: 'SET_PRIORITY',
        priority: 'high',
      });

      await bloc.dispatch({
        type: 'SET_STATUS',
        status: 'completed',
      });

      expect(bloc.getSnapshot().visibleTasks.map(task => task.id))
        .toEqual(['3']);
    } finally {
      disconnect();
    }
  });

  it('processes consecutive CRUD events', async () => {
    const repository = createTaskRepository();

    const bloc = new TaskBloc(new TaskUseCases(repository));
    const disconnect = bloc.connect();

    try {
      expect(await bloc.dispatch({
        type: 'CREATE',
        input: sample,
      })).toBe(true);

      expect(await bloc.dispatch({
        type: 'UPDATE',
        id: '1',
        input: sample,
      })).toBe(true);

      expect(await bloc.dispatch({
        type: 'TOGGLE',
        id: '1',
        completed: true,
      })).toBe(true);

      expect(await bloc.dispatch({
        type: 'DELETE',
        id: '1',
      })).toBe(true);

      expect(repository.create).toHaveBeenCalledTimes(1);
      expect(repository.update).toHaveBeenCalledTimes(1);
      expect(repository.setCompleted).toHaveBeenCalledTimes(1);
      expect(repository.remove).toHaveBeenCalledTimes(1);
    } finally {
      disconnect();
    }
  });

  it('retains cached tasks while offline', async () => {
    const repository = createTaskRepository(true, sampleTasks);

    const bloc = new TaskBloc(new TaskUseCases(repository));
    const disconnect = bloc.connect();

    try {
      await Promise.resolve();

      expect(bloc.getSnapshot().tasks).toEqual(sampleTasks);
      expect(bloc.getSnapshot().source).toBe('cache');

      expect(await bloc.dispatch({
        type: 'CREATE',
        input: sample,
      })).toBe(false);

      expect(repository.create).not.toHaveBeenCalled();
    } finally {
      disconnect();
    }
  });
});
