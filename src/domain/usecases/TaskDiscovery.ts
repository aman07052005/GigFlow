import type { Task } from '../entities/Task';

export type DeadlineView = 'all' | 'today' | 'overdue' | 'upcoming';

/**
 * Applies search and deadline views to an already priority/status-filtered
 * and due-date-sorted task list. Never changes the original collection.
 *
 * Today and Upcoming are date views (they include completed tasks unless
 * the status filter excludes them). Overdue represents unfinished tasks
 * whose due date is before the current local date.
 */
export function filterTaskDiscovery(
  tasks: readonly Task[],
  query: string,
  deadline: DeadlineView,
  today: string
): Task[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  return tasks.filter(task => {
    const content = (task.title + ' ' + task.description).toLowerCase();

    if (!terms.every(term => content.includes(term))) return false;

    switch (deadline) {
      case 'today':
        return task.dueDate === today;
      case 'overdue':
        return !task.completed && task.dueDate < today;
      case 'upcoming':
        return task.dueDate > today;
      default:
        return true;
    }
  });
}
