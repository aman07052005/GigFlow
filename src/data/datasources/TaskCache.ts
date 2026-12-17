import AsyncStorage from '@react-native-async-storage/async-storage';
import { Task } from '../../domain/entities/Task';
import { parseTask } from '../models/TaskModel';

export class TaskCache {
  private readonly key: string;
  private queue: Promise<void> = Promise.resolve();

  constructor(userId: string) {
    this.key = `gigflow:v1:tasks:${userId}`;
  }

  async load(): Promise<Task[]> {
    try {
      const raw = await AsyncStorage.getItem(this.key);

      if (!raw) return [];

      const data: unknown = JSON.parse(raw);

      if (!Array.isArray(data)) return [];

      return data.flatMap(item => {
        if (!item || typeof item.id !== 'string') return [];

        const task = parseTask(item.id, item);
        return task ? [task] : [];
      });
    } catch {
      return [];
    }
  }

  save(tasks: Task[]): Promise<void> {
    const operation = this.queue.then(() =>
      AsyncStorage.setItem(this.key, JSON.stringify(tasks))
    );

    this.queue = operation.catch(() => {});
    return operation;
  }
}
