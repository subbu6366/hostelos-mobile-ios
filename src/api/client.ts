import axios, { AxiosError } from 'axios';
import { Platform } from 'react-native';
import { getApiBase } from '../config';
import { useAuth } from '../store/auth';
import { useUpgrade } from '../store/upgrade';
import { tokenStore } from './tokens';
import { APP_NAME } from '../brand';

/**
 * The backend recognises the app through `X-Client: mobile`:
 *  - login/refresh responses include the refresh token in the JSON body (no cookies / CSRF cookie needed)
 *  - /auth/refresh and /auth/logout read the refresh token from the JSON body
 * Everything else (JWT access token, x-property-id, RBAC, tenancy) is identical to the website.
 */
const UA = `${APP_NAME} Mobile (${Platform.OS} ${String(Platform.Version)})`;
export const CLIENT_HEADERS = { 'X-Client': 'mobile', 'User-Agent': UA };

export const api = axios.create({ timeout: 20000 });

api.interceptors.request.use((cfg) => {
  cfg.baseURL = getApiBase();
  cfg.headers['X-Client'] = 'mobile';
  cfg.headers['User-Agent'] = UA;
  const { accessToken, propertyId } = useAuth.getState();
  if (accessToken) cfg.headers.Authorization = `Bearer ${accessToken}`;
  if (propertyId && !cfg.headers['x-property-id']) cfg.headers['x-property-id'] = propertyId; // a request may pin its own property
  return cfg;
});

export type RefreshOutcome = 'ok' | 'none' | 'offline';

async function runRefresh(): Promise<{ status: RefreshOutcome; token?: string }> {
  const rt = await tokenStore.getRefresh();
  if (!rt) { useAuth.getState().clear(); return { status: 'none' }; }
  try {
    const { data } = await axios.post(`${getApiBase()}/auth/refresh`, { refreshToken: rt }, { headers: CLIENT_HEADERS, timeout: 20000 });
    await tokenStore.setRefresh(data.refreshToken); // the server rotates it on every use
    useAuth.getState().setSession(data.accessToken, data.user);
    return { status: 'ok', token: data.accessToken };
  } catch (e) {
    const status = (e as AxiosError).response?.status;
    if (status === 401 || status === 403 || status === 423) {
      await tokenStore.clearRefresh();
      useAuth.getState().clear();
      return { status: 'none' };
    }
    return { status: 'offline' }; // no connection / server error: keep the stored login and let the user retry
  }
}

// Share refreshes across startup effects and concurrent 401s; the server rotates each refresh token.
let refreshInFlight: Promise<{ status: RefreshOutcome; token?: string }> | null = null;
function refreshOnce() {
  if (!refreshInFlight) refreshInFlight = runRefresh().finally(() => { refreshInFlight = null; });
  return refreshInFlight;
}
export const restoreSession = async (): Promise<RefreshOutcome> => (await refreshOnce()).status;
export const refreshSession = async (): Promise<string | null> => (await refreshOnce()).token ?? null;

const NO_REFRESH = ['/auth/login', '/auth/refresh', '/auth/logout', '/auth/verify-email', '/auth/resend-otp', '/auth/forgot-password', '/auth/reset-password', '/auth/accept-invite', '/auth/billing/'];
api.interceptors.response.use((r) => r, async (err: AxiosError & { config: any }) => {
  const cfg = err.config;
  // Credential endpoints must not trigger a refresh loop; /auth/sessions etc. (authenticated) should.
  const isAuthCall = NO_REFRESH.some((p) => cfg?.url?.startsWith(p));
  const body = err.response?.data as any;
  if (err.response?.status === 403 && body?.code === 'PLAN_UPGRADE_REQUIRED') { useAuth.getState().lockFeature(body.feature); useUpgrade.getState().show(body.feature); }
  if (err.response?.status === 401 && cfg && !cfg._retry && !isAuthCall) {
    cfg._retry = true;
    const token = await refreshSession();
    if (token) { cfg.headers.Authorization = `Bearer ${token}`; return api(cfg); }
  }
  return Promise.reject(err);
});

/** Sign in result handler shared by login + billing recovery */
export async function startSession(data: { accessToken: string; refreshToken: string; user: any }) {
  await tokenStore.setRefresh(data.refreshToken);
  useAuth.getState().setSession(data.accessToken, data.user);
}

export async function logout() {
  const rt = await tokenStore.getRefresh();
  try { if (rt) await api.post('/auth/logout', { refreshToken: rt }); } catch { /* already gone */ }
  await tokenStore.clearRefresh();
  useAuth.getState().clear();
}

export const NETWORK_MSG = 'Cannot reach the server. Check your internet connection and try again.';
export const errMsg = (e: any) => {
  const message = e?.response?.data?.error;
  if (typeof message === 'string' && message.trim()) return message;
  if (e?.response?.status >= 500) return 'The server could not complete this request. Check the invoice status before trying payment again, or contact the hostel administrator.';
  return e?.response ? 'Something went wrong. Please try again.' : NETWORK_MSG;
};
/** Prefer the first field-level validation message from the API (Zod issues) */
export const issueMsg = (e: any) => e?.response?.data?.issues?.[0]?.message || errMsg(e);
