import { useAuth } from '../store/auth';
import { can } from '../utils/rbac';

export const usePermissions = () => {
  const role = useAuth((s) => s.user?.role);
  return { role, can: (...m: string[]) => can(role, ...m) };
};
