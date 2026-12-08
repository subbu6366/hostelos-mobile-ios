import type { Role } from '../store/auth';
// Mirrors backend/utils/rbac.js. The server is the authority; this only hides UI the user can't use.
const PERMS: Record<Role, string[]> = {
  OWNER: ['*'],
  MANAGER: ['inventory', 'inventory_view', 'crm', 'admissions', 'admissions_view', 'checkin', 'ops', 'complaints', 'visitors', 'ai'],
  ACCOUNTANT: ['billing', 'ledger', 'checkout_fin', 'admissions_view', 'ai'],
  WARDEN: ['ops', 'checkin', 'checkout_phys', 'complaints', 'visitors', 'admissions_view', 'inventory_view', 'ai'],
  RECEPTIONIST: ['crm', 'visitors', 'admissions_view', 'inventory_view'],
  MAINTENANCE: ['complaints', 'inventory_view'],
  RESIDENT: ['self'],
};
export const can = (role: Role | undefined, ...mods: string[]) => !!role && mods.some((m) => PERMS[role].includes('*') || PERMS[role].includes(m));
// Premium-only features (mirrors backend/services/plans.js). The server enforces; this only draws the locks.
export const FEATURE_LABEL: Record<string, string> = { ai_assistant: 'AI Assistant', whatsapp_automation: 'WhatsApp notification automation', staff_management: 'Staff management (Warden, Accountant, Staff)' };
export const ROLE_LABEL: Record<Role, string> = { OWNER: 'Owner', MANAGER: 'Manager', ACCOUNTANT: 'Accountant', WARDEN: 'Warden', RECEPTIONIST: 'Receptionist', MAINTENANCE: 'Maintenance', RESIDENT: 'Resident' };
