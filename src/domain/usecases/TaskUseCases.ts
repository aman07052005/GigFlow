import {
  Task,
  TaskInput,
  PriorityFilter,
  StatusFilter,
} from '../entities/Task';

import {
  TaskRepository,
  TaskSnapshot,
} from '../repositories/TaskRepository';

import { ValidationError } from '../../core/errors/authErrors';
import { isValidDateString } from '../../core/utils/dates';

export function validateTaskInput(input: TaskInput): TaskInput {
  const title = input.title.trim();
  const description = input.description.trim();

  if (!title || title.length > 120) {
    throw new ValidationError(
      'Title must contain between 1 and 120 characters.'
    );
  }

  if (!description || description.length > 2000) {
    throw new ValidationError(
      'Description must contain between 1 and 2000 characters.'
    );
  }

  if (!isValidDateString(input.dueDate)) {
    throw new ValidationError('Select a valid due date.');
  }

  if (!['low', 'medium', 'high'].includes(input.priority)) {
    throw new ValidationError('Select a valid priority.');
  }

  return {
    title,
    description,
    dueDate: input.dueDate,
    priority: input.priority,
  };
}

export function filterAndSortTasks(
  tasks: Task[],
  priority: PriorityFilter,
  status: StatusFilter
): Task[] {
  return tasks.filter(task => {
    const matchesPriority =
      priority === 'all' || task.priority === priority;

    const matchesStatus =
      status === 'all' ||
      (status === 'completed' && task.completed) ||
      (status === 'incomplete' && !task.completed);

    return matchesPriority && matchesStatus;
  }).sort((a, b) =>
    a.dueDate.localeCompare(b.dueDate)
    || a.createdAt - b.createdAt
    || a.id.localeCompare(b.id)
  );
}

export class TaskUseCases {
  constructor(private readonly repository: TaskRepository) {}

  loadCached(): Promise<Task[]> {
    return this.repository.loadCached();
  }

  observe(
    onChange: (snapshot: TaskSnapshot) => void,
    onError: (error: unknown) => void
  ): () => void {
    return this.repository.observe(onChange, onError);
  }

  async create(input: TaskInput): Promise<void> {
    await this.repository.create(validateTaskInput(input));
  }

  async update(id: string, input: TaskInput): Promise<void> {
    await this.repository.update(id, validateTaskInput(input));
  }

  remove(id: string): Promise<void> {
    return this.repository.remove(id);
  }

  setCompleted(id: string, completed: boolean): Promise<void> {
    return this.repository.setCompleted(id, completed);
  }
}
