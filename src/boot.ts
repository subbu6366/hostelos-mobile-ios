import { restoreSession } from './api/client';
import { restorePlatformAdminSession } from './api/platform';
import { loadSavedProperty, useAuth } from './store/auth';

/** Runs once at launch (and on "Try again"): saved property, then silently restore any stored login. */
export async function bootstrap() {
  await loadSavedProperty();
  const [org, platform] = await Promise.all([restoreSession(), restorePlatformAdminSession()]);
  useAuth.getState().setReady(org === 'offline' || platform === 'offline' ? 'offline' : 'ok');
}
