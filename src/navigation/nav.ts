import type { Role } from '../store/auth';
import { can } from '../utils/rbac';
import { APP_NAME } from '../brand';

// Same modules + permission rules as the website sidebar (components/RoleAwareSidebar.tsx).
export interface NavItem { screen: string; label: string; icon: string; mod: string[]; desc: string; hideForOwner?: boolean; feature?: string /* Premium-only: shown with a lock on Basic, tap opens the Upgrade sheet */ }
export const NAV: NavItem[] = [
  { screen: 'Beds', label: 'Bed matrix', icon: 'BedDouble', mod: ['inventory', 'inventory_view'], desc: 'Every bed, live' },
  { screen: 'Enquiries', label: 'Enquiries & holds', icon: 'Inbox', mod: ['crm'], desc: 'Leads and 24h holds' },
  { screen: 'Admissions', label: 'Admissions', icon: 'FileSignature', mod: ['admissions', 'admissions_view', 'checkin'], desc: 'Residents, agreements, check-in' },
  { screen: 'Billing', label: 'Billing & dues', icon: 'Receipt', mod: ['billing'], desc: 'Invoices and payments' },
  { screen: 'Checkout', label: 'Checkout', icon: 'DoorOpen', mod: ['checkout_fin', 'checkout_phys'], desc: 'Settle and release beds' },
  { screen: 'Approvals', label: 'Leaves & visitors', icon: 'CalendarCheck', mod: ['ops', 'visitors'], desc: 'Approve requests' },
  { screen: 'Scanner', label: 'Gate scanner', icon: 'ScanLine', mod: ['ops', 'visitors'], desc: 'Scan resident & visitor passes' },
  { screen: 'Complaints', label: 'Complaints', icon: 'Wrench', mod: ['complaints'], desc: 'Track and resolve' },
  { screen: 'AI', label: 'AI assistant', icon: 'Sparkles', mod: ['ai'], desc: 'Ask about your hostel', feature: 'ai_assistant' },
  { screen: 'Properties', label: 'Properties', icon: 'Building', mod: ['properties_admin'], desc: 'Manage properties' },
  { screen: 'PlatformBilling', label: 'Platform invoices', icon: 'Receipt', mod: ['properties_admin'], desc: `Your ${APP_NAME} subscription` },
  { screen: 'Agreements', label: 'Agreements', icon: 'FileText', mod: ['properties_admin'], desc: 'Agreement template' },
  { screen: 'Team', label: 'Team & roles', icon: 'Users', mod: ['staff'], desc: 'Invite and manage staff', feature: 'staff_management' },
  { screen: 'Audit', label: 'Audit log', icon: 'ShieldCheck', mod: ['staff'], desc: 'Security events', hideForOwner: true },
];
export const navFor = (role: Role | undefined) => NAV.filter((n) => can(role, ...n.mod) && !(n.hideForOwner && role === 'OWNER'));
