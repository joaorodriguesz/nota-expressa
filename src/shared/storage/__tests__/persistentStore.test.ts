import type { KeyValueStorage } from '../keyValueStorage';
import { createPersistentStore } from '../persistentStore';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const storage: KeyValueStorage = {
    get: async (key) => data.get(key) ?? null,
    set: async (key, value) => void data.set(key, value),
  };
  return { data, storage };
}

describe('createPersistentStore', () => {
  it('brings data back after the app is closed', async () => {
    const { storage } = memoryStorage();
    await createPersistentStore<string[]>({ key: 'k', initial: [], storage }).update(() => ['a']);

    const reopened = createPersistentStore<string[]>({ key: 'k', initial: [], storage });
    await reopened.hydrate();
    expect(reopened.getSnapshot()).toEqual(['a']);
  });

  it('saves the latest state when several changes happen at once', async () => {
    const { storage, data } = memoryStorage();
    const store = createPersistentStore({ key: 'k', initial: 0, storage });
    await Promise.all([1, 2, 3].map((step) => store.update((value) => value + step)));
    expect(JSON.parse(data.get('k') ?? '')).toEqual({ version: 1, data: 6 });
  });

  it('sets unreadable data aside instead of losing it', async () => {
    const { storage, data } = memoryStorage({ k: '{broken' });
    const store = createPersistentStore({ key: 'k', initial: 'default', storage });
    await store.hydrate();
    expect(store.getSnapshot()).toBe('default');
    expect(data.get('k.corrupted')).toBe('{broken');
  });

  it('notifies subscribers until they leave', async () => {
    const { storage } = memoryStorage();
    const store = createPersistentStore({ key: 'k', initial: 0, storage });
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);
    await store.update(() => 1);
    unsubscribe();
    await store.update(() => 2);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
