import Constants from 'expo-constants';

/** Accepts "192.168.1.5:5000", "http://host:5000/", "https://api.x.com/api/v1" and returns the bare origin. */
export function normalizeOrigin(input: string): string {
  let u = input.trim().replace(/\/+$/, '').replace(/\/api\/v1$/i, '');
  if (u && !/^https?:\/\//i.test(u)) u = `http://${u}`;
  return u;
}

/** The server address is fixed at build time (EXPO_PUBLIC_API_URL / app.config.js). Users cannot change it in the app. */
const origin = normalizeOrigin(((Constants.expoConfig?.extra as any)?.apiUrl as string) || 'http://localhost:5000');
export const getOrigin = () => origin;
export const getApiBase = () => `${origin}/api/v1`;
