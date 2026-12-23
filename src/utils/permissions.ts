import type { NavSection, UserRole } from '../types/sms';

export type PermissionAction =
  | 'students:view'
  | 'students:write'
  | 'students:delete'
  | 'admissions:write'
  | 'teachers:view'
  | 'teachers:write'
  | 'teachers:delete'
  | 'academics:write'
  | 'attendance:view'
  | 'attendance:mark'
  | 'attendance:edit'
  | 'fees:view'
  | 'fees:manage'
  | 'fees:verify'
  | 'fees:submit'
  | 'exams:manage'
  | 'exams:marks'
  | 'exams:publish'
  | 'results:view'
  | 'routine:write'
  | 'notices:write'
  | 'idcards:view'
  | 'reports:view'
  | 'settings:manage'
  | 'audit:view'
  | 'ecommerce:manage';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  accountant: 'Accountant',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent / Guardian',
};

export const ROLE_PERMISSIONS: Record<UserRole, PermissionAction[]> = {
  super_admin: [
    'students:view', 'students:write', 'students:delete', 'admissions:write',
    'teachers:view', 'teachers:write', 'teachers:delete', 'academics:write',
    'attendance:view', 'attendance:mark', 'attendance:edit',
    'fees:view', 'fees:manage', 'fees:verify', 'fees:submit',
    'exams:manage', 'exams:marks', 'exams:publish', 'results:view',
    'routine:write', 'notices:write', 'idcards:view', 'reports:view',
    'settings:manage', 'audit:view', 'ecommerce:manage',
  ],
  admin: [
    'students:view', 'students:write', 'students:delete', 'admissions:write',
    'teachers:view', 'teachers:write', 'academics:write',
    'attendance:view', 'attendance:mark', 'attendance:edit',
    'fees:view', 'fees:manage', 'fees:verify',
    'exams:manage', 'exams:marks', 'exams:publish', 'results:view',
    'routine:write', 'notices:write', 'idcards:view', 'reports:view',
    'settings:manage', 'audit:view', 'ecommerce:manage',
  ],
  accountant: [
    'students:view',
    'fees:view', 'fees:manage', 'fees:verify', 'fees:submit',
    'reports:view', 'notices:write',
  ],
  teacher: [
    'students:view', 'teachers:view',
    'attendance:view', 'attendance:mark', 'attendance:edit',
    'exams:marks', 'results:view',
    'notices:write', 'idcards:view', 'reports:view',
  ],
  student: [
    'attendance:view', 'fees:submit', 'results:view', 'idcards:view',
  ],
  parent: [
    'attendance:view', 'fees:submit', 'results:view', 'idcards:view',
  ],
};

export function hasPermission(role: UserRole, action: PermissionAction): boolean {
  return ROLE_PERMISSIONS[role].includes(action);
}

export function canAccessNav(role: UserRole, section: NavSection): boolean {
  switch (section) {
    case 'overview':
      return role === 'super_admin' || role === 'admin' || role === 'accountant' || role === 'teacher';
    case 'students':
      return role === 'super_admin' || role === 'admin' || role === 'accountant' || role === 'teacher';
    case 'admissions':
      return role === 'super_admin' || role === 'admin';
    case 'teachers':
      return role === 'super_admin' || role === 'admin' || role === 'teacher';
    case 'academics':
    case 'subjects':
      return role === 'super_admin' || role === 'admin' || role === 'teacher';
    case 'attendance':
      return role === 'super_admin' || role === 'admin' || role === 'teacher';
    case 'fees':
      return role === 'super_admin' || role === 'admin' || role === 'accountant';
    case 'exams':
      return role === 'super_admin' || role === 'admin' || role === 'teacher';
    case 'results':
      return true;
    case 'routine':
      return true;
    case 'notices':
      return true;
    case 'id-cards':
      return true;
    case 'reports':
      return role === 'super_admin' || role === 'admin' || role === 'accountant' || role === 'teacher';
    case 'parent-portal':
      return role === 'super_admin' || role === 'admin' || role === 'parent' || role === 'student';
    case 'settings':
      return role === 'super_admin' || role === 'admin';
    case 'ecommerce':
      return role === 'super_admin' || role === 'admin';
    case 'coaching-overview':
    case 'coaching-students':
    case 'coaching-batches':
    case 'coaching-payments':
    case 'coaching-dues':
    case 'coaching-finance':
    case 'coaching-subscription':
    case 'coaching-reports':
    case 'coaching-settings':
      return role === 'super_admin' || role === 'admin' || role === 'accountant' || role === 'teacher';
    default:
      return false;
  }
}

export function defaultNavForRole(role: UserRole): NavSection {
  if (role === 'parent' || role === 'student') return 'coaching-overview';
  if (role === 'accountant') return 'coaching-payments';
  return 'coaching-overview';
}
