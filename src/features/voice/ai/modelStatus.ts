import { useSyncExternalStore } from 'react';

import { installModel, isModelInstalled, isModelSupported, removeModel } from './localModel';

export type ModelStatus =
  | { name: 'unsupported' | 'missing' | 'installed' | 'failed' }
  | { name: 'downloading'; percent: number };

const readStatus = (): ModelStatus => {
  if (!isModelSupported) return { name: 'unsupported' };
  return { name: isModelInstalled() ? 'installed' : 'missing' };
};

/** Lives outside the screens, so closing the panel does not lose track of a download. */
let status = readStatus();
const listeners = new Set<() => void>();

function setStatus(next: ModelStatus) {
  status = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getStatus = () => status;

export const useModelStatus = (): ModelStatus =>
  useSyncExternalStore(subscribe, getStatus, getStatus);

export async function turnModelOn(): Promise<void> {
  if (status.name === 'downloading') return;
  setStatus({ name: 'downloading', percent: 0 });
  try {
    await installModel((fraction) =>
      setStatus({ name: 'downloading', percent: Math.round(fraction * 100) }),
    );
    setStatus({ name: 'installed' });
  } catch {
    setStatus({ name: 'failed' });
  }
}

export async function turnModelOff(): Promise<void> {
  await removeModel();
  setStatus({ name: 'missing' });
}
