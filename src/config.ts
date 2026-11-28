import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const KEY = 'hostelos.serverUrl';

/** Accepts "192.168.1.5:5000", "http://host:5000/", "https://api.x.com/api/v1" and returns the bare origin. */
export function normalizeOrigin(input: string): string {
  let u = input.trim().replace(/\/+$/, '').replace(/\/api\/v1$/i, '');
  if (u && !/^https?:\/\//i.test(u)) u = `http://${u}`;
  return u;
}

export const defaultOrigin = (): string => normalizeOrigin(((Constants.expoConfig?.extra as any)?.apiUrl as string) || 'http://localhost:5000');

let origin = defaultOrigin();
export const getOrigin = () => origin;
export const getApiBase = () => `${origin}/api/v1`;

export async function loadServerUrl() {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) origin = normalizeOrigin(saved);
  } catch { /* keep default */ }
}
export async function saveServerUrl(url: string) {
  origin = normalizeOrigin(url);
  await AsyncStorage.setItem(KEY, origin);
}
export async function resetServerUrl() {
  origin = defaultOrigin();
  await AsyncStorage.removeItem(KEY);
}
