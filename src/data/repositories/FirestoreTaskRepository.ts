import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';

import { db } from '../../core/config/firebase';
import { Task, TaskInput } from '../../domain/entities/Task';

import {
  TaskRepository,
  TaskSnapshot,
} from '../../domain/repositories/TaskRepository';

import { TaskCache } from '../datasources/TaskCache';
import { parseTask } from '../models/TaskModel';

export class FirestoreTaskRepository implements TaskRepository {
  private readonly cache: TaskCache;

  constructor(private readonly userId: string) {
    this.cache = new TaskCache(userId);
  }

  private get tasksCollection() {
    return collection(db, 'users', this.userId, 'tasks');
  }

  private taskDocument(id: string) {
    return doc(db, 'users', this.userId, 'tasks', id);
  }

  loadCached(): Promise<Task[]> {
    return this.cache.load();
  }

  observe(
    onChange: (snapshot: TaskSnapshot) => void,
    onError: (error: unknown) => void
  ): () => void {
    return onSnapshot(
      this.tasksCollection,
      { includeMetadataChanges: true },
      snapshot => {
        const tasks = snapshot.docs.flatMap(document => {
          const task = parseTask(document.id, document.data());
          return task ? [task] : [];
        });

        const fromCache = snapshot.metadata.fromCache;
        const pendingWrites = snapshot.metadata.hasPendingWrites;

        // Only persist server-confirmed data.
        if (!fromCache && !pendingWrites) {
          this.cache.save(tasks).catch(() => {
            console.warn('Unable to save local task cache.');
          });
        }

        onChange({ tasks, fromCache, pendingWrites });
      },
      onError
    );
  }

  async create(input: TaskInput): Promise<void> {
    const now = Date.now();

    await addDoc(this.tasksCollection, {
      ...input,
      completed: false,
      createdAt: now,
      updatedAt: now,
    });
  }

  async update(id: string, input: TaskInput): Promise<void> {
    await updateDoc(this.taskDocument(id), {
      ...input,
      updatedAt: Date.now(),
    });
  }

  async remove(id: string): Promise<void> {
    await deleteDoc(this.taskDocument(id));
  }

  async setCompleted(
    id: string,
    completed: boolean
  ): Promise<void> {
    await updateDoc(this.taskDocument(id), {
      completed,
      updatedAt: Date.now(),
    });
  }
}
