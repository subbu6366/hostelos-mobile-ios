import { restoreSession } from './api/client';
import { restorePlatformAdminSession } from './api/platform';
import { loadServerUrl } from './config';
import { loadSavedProperty, useAuth } from './store/auth';

/** Runs once at launch (and on "Try again"): server address, saved property, then silently restore any stored login. */
export async function bootstrap() {
  await Promise.all([loadServerUrl(), loadSavedProperty()]);
  const [org, platform] = await Promise.all([restoreSession(), restorePlatformAdminSession()]);
  useAuth.getState().setReady(org === 'offline' || platform === 'offline' ? 'offline' : 'ok');
}
