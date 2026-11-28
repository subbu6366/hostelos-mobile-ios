import { create } from 'zustand';

interface PlatformAdminState {
  accessToken: string | null;
  email: string | null;
  setSession: (accessToken: string, email: string) => void;
  clear: () => void;
}
export const usePlatformAdmin = create<PlatformAdminState>((set) => ({
  accessToken: null,
  email: null,
  setSession: (accessToken, email) => set({ accessToken, email }),
  clear: () => set({ accessToken: null, email: null }),
}));
