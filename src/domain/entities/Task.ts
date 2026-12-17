export type Priority = 'low' | 'medium' | 'high';

export interface TaskInput {
  title: string;
  description: string;
  dueDate: string;
  priority: Priority;
}

export interface Task extends TaskInput {
  id: string;
  completed: boolean;
  createdAt: number;
  updatedAt: number;
}

export type PriorityFilter = Priority | 'all';
export type StatusFilter = 'all' | 'completed' | 'incomplete';
