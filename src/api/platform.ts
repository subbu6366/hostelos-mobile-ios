import axios, { AxiosError } from 'axios';
import { getApiBase } from '../config';
import { usePlatformAdmin } from '../store/platformAdmin';
import { tokenStore } from './tokens';
import { CLIENT_HEADERS, NETWORK_MSG, RefreshOutcome } from './client';

/** Super Admin (platform) API: separate token pair from organization users, same mobile token mechanism. */
export const platformApi = axios.create({ timeout: 20000 });

platformApi.interceptors.request.use((config) => {
  config.baseURL = getApiBase();
  config.headers['X-Client'] = CLIENT_HEADERS['X-Client'];
  config.headers['User-Agent'] = CLIENT_HEADERS['User-Agent'];
  const token = usePlatformAdmin.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

async function runRestore(): Promise<{ status: RefreshOutcome; token?: string }> {
  const rt = await tokenStore.getPlatformRefresh();
  if (!rt) { usePlatformAdmin.getState().clear(); return { status: 'none' }; }
  try {
    const { data } = await axios.post(`${getApiBase()}/platform/auth/refresh`, { refreshToken: rt }, { headers: CLIENT_HEADERS, timeout: 20000 });
    await tokenStore.setPlatformRefresh(data.refreshToken);
    usePlatformAdmin.getState().setSession(data.accessToken, data.user.email);
    return { status: 'ok', token: data.accessToken };
  } catch (e) {
    const status = (e as AxiosError).response?.status;
    if (status === 401 || status === 403) {
      await tokenStore.clearPlatformRefresh();
      usePlatformAdmin.getState().clear();
      return { status: 'none' };
    }
    return { status: 'offline' };
  }
}

let inFlight: Promise<{ status: RefreshOutcome; token?: string }> | null = null;
const once = () => { if (!inFlight) inFlight = runRestore().finally(() => { inFlight = null; }); return inFlight; };
export const restorePlatformAdminSession = async (): Promise<RefreshOutcome> => (await once()).status;

platformApi.interceptors.response.use((response) => response, async (error) => {
  const config = error.config;
  const isAuthRequest = config?.url?.startsWith('/platform/auth/');
  if (error.response?.status === 401 && config && !config._retry && !isAuthRequest) {
    config._retry = true;
    const { token } = await once();
    if (token) { config.headers.Authorization = `Bearer ${token}`; return platformApi(config); }
  }
  if (error.response?.status === 401 && !isAuthRequest) usePlatformAdmin.getState().clear();
  return Promise.reject(error);
});

export async function startPlatformSession(data: { accessToken: string; refreshToken: string; user: { email: string } }) {
  await tokenStore.setPlatformRefresh(data.refreshToken);
  usePlatformAdmin.getState().setSession(data.accessToken, data.user.email);
}

export async function platformLogout() {
  const rt = await tokenStore.getPlatformRefresh();
  try { if (rt) await platformApi.post('/platform/auth/logout', { refreshToken: rt }); } catch { /* already gone */ }
  await tokenStore.clearPlatformRefresh();
  usePlatformAdmin.getState().clear();
}

export const platformErr = (e: any, fallback = 'Request failed.') => e?.response?.data?.error || (e?.response ? fallback : NETWORK_MSG);
