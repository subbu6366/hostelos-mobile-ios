import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Role = 'OWNER' | 'MANAGER' | 'ACCOUNTANT' | 'WARDEN' | 'RECEPTIONIST' | 'MAINTENANCE' | 'RESIDENT';
export interface User { id: string; name: string; email: string; role: Role; organizationId: string; propertyIds: string[] }

interface AuthState {
  accessToken: string | null; // access token lives ONLY in memory; the refresh token is in the OS keychain/keystore (SecureStore)
  user: User | null;
  propertyId: string | null;
  ready: boolean;
  /** 'offline' = the server could not be reached while restoring the session (stored login is kept) */
  bootStatus: 'loading' | 'ok' | 'offline';
  setSession: (t: string, u: User) => void;
  setProperty: (id: string) => void;
  setReady: (status?: 'ok' | 'offline') => void;
  clear: () => void;
}

let savedProperty: string | null = null; // a non-secret UI preference
export const loadSavedProperty = async () => { try { savedProperty = await AsyncStorage.getItem('hostelos.property'); } catch { /* ignore */ } };

export const useAuth = create<AuthState>((set, get) => ({
  accessToken: null, user: null, propertyId: null, ready: false, bootStatus: 'loading',
  setSession: (accessToken, user) => {
    const propertyId = get().propertyId || (savedProperty && user.propertyIds.includes(savedProperty) ? savedProperty : user.propertyIds[0] || null);
    set({ accessToken, user, propertyId });
  },
  setProperty: (id) => { savedProperty = id; AsyncStorage.setItem('hostelos.property', id).catch(() => {}); set({ propertyId: id }); },
  setReady: (status = 'ok') => set({ ready: true, bootStatus: status }),
  clear: () => set({ accessToken: null, user: null, propertyId: null }),
}));
