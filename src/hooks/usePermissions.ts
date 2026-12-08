import { useAuth } from '../store/auth';
import { can } from '../utils/rbac';

export const usePermissions = () => {
  const role = useAuth((s) => s.user?.role);
  const plan = useAuth((s) => s.user?.plan);
  const features = useAuth((s) => s.user?.features);
  return { role, plan, can: (...m: string[]) => can(role, ...m), locked: (feature?: string) => !!feature && features?.[feature] === false };
};
