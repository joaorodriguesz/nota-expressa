import AsyncStorage from '@react-native-async-storage/async-storage';

/** The only contract the app needs from storage. Swap this for an API when there is a backend. */
export interface KeyValueStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

export const deviceStorage: KeyValueStorage = {
  get: (key) => AsyncStorage.getItem(key),
  set: (key, value) => AsyncStorage.setItem(key, value),
};
