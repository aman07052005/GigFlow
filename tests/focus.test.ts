import { describe, expect, it } from '@jest/globals';
import type { Task } from '../src/domain/entities/Task';
import { filterTaskDiscovery } from '../src/domain/usecases/TaskDiscovery';
import { TASK_TEMPLATES } from '../src/domain/entities/TaskTemplate';
import { toDateString } from '../src/core/utils/dates';
import { TaskDiscoveryBloc } from '../src/presentation/blocs/TaskDiscoveryBloc';

const today = '2026-12-17';

function task(id: string, title: string, description: string, dueDate: string, completed = false): Task {
  return { id, title, description, dueDate, completed, priority: 'medium', createdAt: 100, updatedAt: 100 };
}

const example = [
  task('1', 'Client invoice', 'Confirm the receipt', '2026-12-16'),
  task('2', 'Design delivery', 'Share final CLIENT files', today),
  task('3', 'Portfolio update', 'Publish new project', '2026-12-20'),
  task('4', 'Client feedback', 'Review notes', '2026-12-15', true),
  task('5', 'Client meeting', 'Discuss deliverables', today, true),
];

describe('Smart task discovery', () => {
  it('searches both title and description without case sensitivity', () => {
    expect(filterTaskDiscovery(example, 'CLIENT', 'all', today).map(item => item.id))
      .toEqual(['1', '2', '4', '5']);
  });

  it('combines multiple search terms across both task fields', () => {
    expect(filterTaskDiscovery(example, '  client   files  ', 'all', today).map(item => item.id))
      .toEqual(['2']);
  });

  it('shows tasks due today, including completed ones', () => {
    expect(filterTaskDiscovery(example, '', 'today', today).map(item => item.id))
      .toEqual(['2', '5']);
  });

  it('excludes completed tasks and current-day tasks from overdue', () => {
    expect(filterTaskDiscovery(example, '', 'overdue', today).map(item => item.id))
      .toEqual(['1']);
  });

  it('shows future due dates in upcoming', () => {
    expect(filterTaskDiscovery(example, '', 'upcoming', today).map(item => item.id))
      .toEqual(['3']);
  });

  it('composes with priority and completion filters', () => {
    const filtered = example.filter(item => item.priority === 'medium' && !item.completed)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    expect(filterTaskDiscovery(filtered, 'client', 'today', today).map(item => item.id))
      .toEqual(['2']);
  });

  it('preserves the earliest-due ordering and original input', () => {
    const sorted = [...example].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    expect(filterTaskDiscovery(sorted, 'client', 'all', today).map(item => item.id))
      .toEqual(['4', '1', '2', '5']);
    expect(example.map(item => item.id)).toEqual(['1', '2', '3', '4', '5']);
  });

  it('returns no matches when search terms do not exist', () => {
    expect(filterTaskDiscovery(example, 'unmatched query', 'all', today)).toEqual([]);
  });
});

describe('Gig-worker templates', () => {
  it('provides unique, valid and editable task defaults', () => {
    expect(new Set(TASK_TEMPLATES.map(template => template.id)).size).toBe(TASK_TEMPLATES.length);
    expect(TASK_TEMPLATES.length).toBe(3);

    for (const template of TASK_TEMPLATES) {
      expect(template.title.trim().length).toBeGreaterThan(0);
      expect(template.description.trim().length).toBeGreaterThan(0);
      expect(['low', 'medium', 'high']).toContain(template.priority);
    }
  });
});

describe('Focus workspace BLoC events', () => {
  it('composes discovery with required filters and resets discovery state', () => {
    const bloc = new TaskDiscoveryBloc();
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const currentDate = toDateString(now);
    const futureDate = toDateString(tomorrow);
    const tasks = [
      task('a', 'Client work', 'Prepare output', currentDate),
      task('b', 'Client follow-up', 'Send notes', futureDate),
      task('c', 'Personal notes', 'Review', currentDate, true),
    ];

    const filtered = tasks.filter(item => item.priority === 'medium' && !item.completed)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const visible = () => {
      const { query, deadlineView, today } = bloc.getSnapshot();
      return filterTaskDiscovery(filtered, query, deadlineView, today);
    };

    let updates = 0;
    const disconnect = bloc.subscribe(() => { updates += 1; });
    try {
      bloc.dispatch({ type: 'SET_QUERY', query: 'client' });
      bloc.dispatch({ type: 'SET_DEADLINE', deadline: 'today' });
      expect(visible().map(item => item.id)).toEqual(['a']);

      bloc.dispatch({ type: 'SET_DEADLINE', deadline: 'upcoming' });
      expect(visible().map(item => item.id)).toEqual(['b']);

      bloc.dispatch({ type: 'RESET' });
      expect(bloc.getSnapshot()).toMatchObject({ query: '', deadlineView: 'all' });
      expect(visible().map(item => item.id)).toEqual(['a', 'b']);
      expect(updates).toBeGreaterThanOrEqual(4);
    } finally {
      disconnect();
    }
  });
});
