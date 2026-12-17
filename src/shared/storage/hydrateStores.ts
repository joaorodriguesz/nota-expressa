import type { PersistentStore } from './persistentStore';

/** A store that fails to load keeps its initial data, so the app always opens. */
export async function hydrateStores(
  stores: Pick<PersistentStore<unknown>, 'hydrate'>[],
): Promise<void> {
  await Promise.allSettled(stores.map((store) => store.hydrate()));
}
