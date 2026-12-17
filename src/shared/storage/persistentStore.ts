import { useSyncExternalStore } from 'react';

import { deviceStorage, type KeyValueStorage } from './keyValueStorage';

const SCHEMA_VERSION = 1;

interface Envelope<T> {
  version: number;
  data: T;
}

export interface PersistentStore<T> {
  getSnapshot(): T;
  subscribe(listener: () => void): () => void;
  /** Loads the saved data. Must run once before the store is used. */
  hydrate(): Promise<void>;
  /** Updates memory right away and resolves once the change is saved. */
  update(change: (current: T) => T): Promise<void>;
}

interface Options<T> {
  key: string;
  initial: T;
  storage?: KeyValueStorage;
}

export function createPersistentStore<T>({
  key,
  initial,
  storage = deviceStorage,
}: Options<T>): PersistentStore<T> {
  let state = initial;
  let pendingWrite: Promise<void> = Promise.resolve();
  const listeners = new Set<() => void>();

  const setState = (next: T) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  return {
    getSnapshot: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    async hydrate() {
      const raw = await storage.get(key);
      if (raw === null) return;
      try {
        setState((JSON.parse(raw) as Envelope<T>).data);
      } catch {
        // Never throw away what the user had: keep the unreadable copy aside.
        await storage.set(`${key}.corrupted`, raw);
      }
    },

    update(change) {
      setState(change(state));
      const envelope: Envelope<T> = { version: SCHEMA_VERSION, data: state };
      const serialized = JSON.stringify(envelope);
      // Writes are queued so an older state can never land after a newer one.
      pendingWrite = pendingWrite.catch(() => undefined).then(() => storage.set(key, serialized));
      return pendingWrite;
    },
  };
}

export function useStore<T>(store: PersistentStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}
