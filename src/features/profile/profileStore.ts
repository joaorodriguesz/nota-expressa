import { createPersistentStore, useStore } from '@/shared/storage/persistentStore';

/** The company details, filled in once and printed on every quote. */
export interface Profile {
  businessName: string;
  document: string;
  pixKey: string;
  phone: string;
  /** False until the first-run screen is completed or skipped. */
  hasOnboarded: boolean;
}

export const profileStore = createPersistentStore<Profile>({
  key: 'express-note/profile',
  initial: { businessName: '', document: '', pixKey: '', phone: '', hasOnboarded: false },
});

export const useProfile = () => useStore(profileStore);

export const updateProfile = (patch: Partial<Profile>) =>
  profileStore.update((profile) => ({ ...profile, ...patch }));
