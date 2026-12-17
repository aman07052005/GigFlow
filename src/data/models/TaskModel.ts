import { Task } from '../../domain/entities/Task';
import { isValidDateString } from '../../core/utils/dates';

export function parseTask(id: string, value: unknown): Task | null {
  if (typeof value !== 'object' || value === null) return null;

  const data = value as Record<string, unknown>;

  if (
    typeof data.title !== 'string' ||
    typeof data.description !== 'string' ||
    typeof data.dueDate !== 'string' ||
    !isValidDateString(data.dueDate) ||
    typeof data.completed !== 'boolean' ||
    typeof data.createdAt !== 'number' ||
    typeof data.updatedAt !== 'number' ||
    (
      data.priority !== 'low' &&
      data.priority !== 'medium' &&
      data.priority !== 'high'
    )
  ) {
    return null;
  }

  return {
    id,
    title: data.title,
    description: data.description,
    dueDate: data.dueDate,
    priority: data.priority,
    completed: data.completed,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}
