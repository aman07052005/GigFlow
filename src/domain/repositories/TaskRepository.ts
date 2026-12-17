import { Task, TaskInput } from '../entities/Task';

export interface TaskSnapshot {
  tasks: Task[];
  fromCache: boolean;
  pendingWrites: boolean;
}

export interface TaskRepository {
  loadCached(): Promise<Task[]>;

  observe(
    onChange: (snapshot: TaskSnapshot) => void,
    onError: (error: unknown) => void
  ): () => void;

  create(input: TaskInput): Promise<void>;
  update(id: string, input: TaskInput): Promise<void>;
  remove(id: string): Promise<void>;
  setCompleted(id: string, completed: boolean): Promise<void>;
}
