import {
  hashDemoCredentialPassword,
  IndustryType,
  ITenant,
  ITenantMembership,
  IUser,
  UserRole,
  verifyDemoCredentialPassword,
} from '@businessos/shared';
import { INDUSTRY_ROLES } from '@/config/industry-config';

export interface SeededIndustryAccount {
  id: string;
  email: string;
  defaultPassword: string;
  firstName: string;
  lastName: string;
  tenantId: string;
  industry: IndustryType;
  industryLabel: string;
  baseRole: UserRole;
  previewRoleId: string;
  designation: string;
}

export interface StoredLocalCredentialAccount {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  tenantId: string;
  industry: IndustryType;
  baseRole: UserRole;
  previewRoleId: string;
  designation: string;
  tenant?: ITenant;
  membership?: ITenantMembership;
  createdAt: string;
}

const LOCAL_ACCOUNTS_STORAGE_KEY = 'businessos-local-accounts-v1';

export const SEEDED_INDUSTRY_ACCOUNTS: SeededIndustryAccount[] = [
  {
    id: 'seed-rc-owner',
    email: 'director@nalanda.edu',
    defaultPassword: 'Campus@2026',
    firstName: 'Dr. Ramesh',
    lastName: 'Trustee',
    tenantId: 'tenant-rc',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    industryLabel: 'Residential College',
    baseRole: UserRole.TENANT_OWNER,
    previewRoleId: 'RC_OWNER',
    designation: 'College Trustee & Chief Warden',
  },
  {
    id: 'seed-rc-warden',
    email: 'warden@nalanda.edu',
    defaultPassword: 'Campus@2026',
    firstName: 'Ramesh',
    lastName: 'Chandra',
    tenantId: 'tenant-rc',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    industryLabel: 'Residential College (Warden)',
    baseRole: UserRole.MANAGER,
    previewRoleId: 'RC_WARDEN',
    designation: 'Chief Hostel Warden',
  },
  {
    id: 'seed-rc-student',
    email: 'student@nalanda.edu',
    defaultPassword: 'Campus@2026',
    firstName: 'Aarav',
    lastName: 'Sharma',
    tenantId: 'tenant-rc',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    industryLabel: 'Residential College (Student)',
    baseRole: UserRole.CUSTOMER,
    previewRoleId: 'RC_STUDENT',
    designation: 'Hostel & Academic Student',
  },
  {
    id: 'seed-rc-parent',
    email: 'parent@nalanda.edu',
    defaultPassword: 'Campus@2026',
    firstName: 'Vikram',
    lastName: 'Sharma',
    tenantId: 'tenant-rc',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    industryLabel: 'Residential College (Parent)',
    baseRole: UserRole.CUSTOMER,
    previewRoleId: 'RC_PARENT',
    designation: 'Guardian / Parent',
  },
  {
    id: 'seed-edu-owner',
    email: 'director@beaconacademy.edu',
    defaultPassword: 'Campus@2026',
    firstName: 'Dr. Alistair',
    lastName: 'Vance',
    tenantId: 'tenant-edu',
    industry: IndustryType.EDUCATION,
    industryLabel: 'School Management',
    baseRole: UserRole.TENANT_OWNER,
    previewRoleId: 'EDU_OWNER',
    designation: 'Principal & School Director',
  },
  {
    id: 'seed-re-owner',
    email: 'owner@apexrealty.com',
    defaultPassword: 'Campus@2026',
    firstName: 'Marcus',
    lastName: 'Sterling',
    tenantId: 'tenant-re',
    industry: IndustryType.REAL_ESTATE,
    industryLabel: 'Real Estate',
    baseRole: UserRole.TENANT_OWNER,
    previewRoleId: 'RE_OWNER',
    designation: 'Managing Partner & Founder',
  },
  {
    id: 'seed-rw-owner',
    email: 'coo@nexusretail.com',
    defaultPassword: 'Campus@2026',
    firstName: 'Sarah',
    lastName: 'Jenkins',
    tenantId: 'tenant-ret',
    industry: IndustryType.RETAIL_WHOLESALE,
    industryLabel: 'Retail & Wholesale',
    baseRole: UserRole.TENANT_OWNER,
    previewRoleId: 'RW_OWNER',
    designation: 'Chief Operating Officer',
  },
  {
    id: 'seed-med-owner',
    email: 'director@carewell.clinic',
    defaultPassword: 'Campus@2026',
    firstName: 'Dr. Maya',
    lastName: 'Chen',
    tenantId: 'tenant-health',
    industry: IndustryType.HEALTHCARE,
    industryLabel: 'Healthcare & Clinics',
    baseRole: UserRole.TENANT_OWNER,
    previewRoleId: 'MED_OWNER',
    designation: 'Chief Medical Director',
  },
  {
    id: 'seed-rh-owner',
    email: 'gm@grandviewhotel.com',
    defaultPassword: 'Campus@2026',
    firstName: 'Marco',
    lastName: 'Rossi',
    tenantId: 'tenant-rest',
    industry: IndustryType.RESTAURANT_HOTEL,
    industryLabel: 'Restaurant & Hospitality',
    baseRole: UserRole.TENANT_OWNER,
    previewRoleId: 'RH_OWNER',
    designation: 'General Manager',
  },
  {
    id: 'seed-sa-owner',
    email: 'partner@hyperionagency.com',
    defaultPassword: 'Campus@2026',
    firstName: 'Elena',
    lastName: 'Rostova',
    tenantId: 'tenant-agcy',
    industry: IndustryType.SERVICE_AGENCY,
    industryLabel: 'Digital & Service Agency',
    baseRole: UserRole.TENANT_OWNER,
    previewRoleId: 'SA_OWNER',
    designation: 'Managing Partner',
  },
  {
    id: 'seed-gym-owner',
    email: 'owner@ironcorefit.com',
    defaultPassword: 'Campus@2026',
    firstName: 'Vikram',
    lastName: 'Rathore',
    tenantId: 'tenant-gym',
    industry: IndustryType.GYM_FITNESS,
    industryLabel: 'Gym & Fitness Club',
    baseRole: UserRole.TENANT_OWNER,
    previewRoleId: 'GYM_OWNER',
    designation: 'Club Founder & Head Coach',
  },
  {
    id: 'seed-gym-member',
    email: 'member@ironcorefit.com',
    defaultPassword: 'Campus@2026',
    firstName: 'Ananya',
    lastName: 'Patra',
    tenantId: 'tenant-gym',
    industry: IndustryType.GYM_FITNESS,
    industryLabel: 'Gym & Fitness Club',
    baseRole: UserRole.CUSTOMER,
    previewRoleId: 'GYM_MEMBER',
    designation: 'Elite Annual Member',
  },
  {
    id: 'seed-apt-president',
    email: 'president@skylinecrest.in',
    defaultPassword: 'Campus@2026',
    firstName: 'Subhashish',
    lastName: 'Mohanty',
    tenantId: 'tenant-apt',
    industry: IndustryType.APARTMENT_SOCIETY,
    industryLabel: 'Apartment & Society ERP',
    baseRole: UserRole.TENANT_OWNER,
    previewRoleId: 'APT_PRESIDENT',
    designation: 'RWA President & Society Head',
  },
  {
    id: 'seed-apt-resident',
    email: 'resident@skylinecrest.in',
    defaultPassword: 'Campus@2026',
    firstName: 'Priyanka',
    lastName: 'Mishra',
    tenantId: 'tenant-apt',
    industry: IndustryType.APARTMENT_SOCIETY,
    industryLabel: 'Apartment & Society ERP',
    baseRole: UserRole.CUSTOMER,
    previewRoleId: 'APT_RESIDENT',
    designation: 'Resident • Flat A-402',
  },
];

function readLocalAccounts(): StoredLocalCredentialAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_ACCOUNTS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredLocalCredentialAccount[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAccounts(items: StoredLocalCredentialAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_ACCOUNTS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getLocalAccountPassword(email?: string): string | undefined {
  const clean = (email || '').trim().toLowerCase();
  if (!clean) return undefined;
  const localMatch = readLocalAccounts().find((a) => a.email === clean);
  if (localMatch?.tenant?.settings?.ownerInitialPassword) {
    return localMatch.tenant.settings.ownerInitialPassword;
  }
  const seededMatch = SEEDED_INDUSTRY_ACCOUNTS.find((a) => a.email.toLowerCase() === clean);
  return seededMatch?.defaultPassword;
}

export function registerLocalAccountCredential(params: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  tenant: ITenant;
  membership: ITenantMembership;
  previewRoleId?: string;
}): void {
  const email = params.email.trim().toLowerCase();
  const existing = readLocalAccounts().filter((a) => a.email !== email);
  const roles = INDUSTRY_ROLES[params.tenant.industry] || [];
  const matchedRole =
    roles.find((r) => r.id === params.previewRoleId) ||
    roles.find((r) => r.baseRole === params.membership.role) ||
    roles[0];

  existing.unshift({
    id: `local-${Date.now()}`,
    email,
    passwordHash: hashDemoCredentialPassword(email, params.password),
    firstName: params.firstName,
    lastName: params.lastName,
    tenantId: params.tenant.id,
    industry: params.tenant.industry,
    baseRole: params.membership.role,
    previewRoleId: matchedRole?.id || params.previewRoleId || 'EDU_OWNER',
    designation: params.membership.title || matchedRole?.label || 'Workspace Owner',
    tenant: params.tenant,
    membership: params.membership,
    createdAt: new Date().toISOString(),
  });

  writeLocalAccounts(existing);
}

export function authenticateLocalIndustryAccount(
  emailInput: string,
  password: string
): {
  matched: boolean;
  ok: boolean;
  account?: SeededIndustryAccount & { tenant?: ITenant; membership?: ITenantMembership };
  error?: string;
} {
  const email = emailInput.trim().toLowerCase();

  // 1. Registered local / provisioned accounts
  const registered = readLocalAccounts().find((a) => a.email === email);
  if (registered) {
    const valid = verifyDemoCredentialPassword(email, password, registered.passwordHash);
    if (!valid) {
      return { matched: true, ok: false, error: 'Incorrect password for this account.' };
    }
    return {
      matched: true,
      ok: true,
      account: {
        id: registered.id,
        email: registered.email,
        defaultPassword: '',
        firstName: registered.firstName,
        lastName: registered.lastName,
        tenantId: registered.tenantId,
        industry: registered.industry,
        industryLabel: registered.tenant?.name || registered.industry,
        baseRole: registered.baseRole,
        previewRoleId: registered.previewRoleId,
        designation: registered.designation,
        tenant: registered.tenant,
        membership: registered.membership,
      },
    };
  }

  // 2. Built-in seeded multi-industry accounts
  const seeded = SEEDED_INDUSTRY_ACCOUNTS.find((a) => a.email === email);
  if (!seeded) {
    return { matched: false, ok: false };
  }

  if (password !== seeded.defaultPassword) {
    return { matched: true, ok: false, error: 'Incorrect password for this industry account.' };
  }

  return { matched: true, ok: true, account: seeded };
}

export function resolvePostLoginRoute(
  user: IUser,
  activeTenant?: ITenant,
  activeMembership?: ITenantMembership,
  explicitPreviewRoleId?: string | null
): string {
  if (user.isPlatformAdmin) {
    return '/super-admin/dashboard';
  }
  const industry = activeTenant?.industry || IndustryType.EDUCATION;
  const roles = INDUSTRY_ROLES[industry] || [];
  const matched =
    (explicitPreviewRoleId && roles.find((r) => r.id === explicitPreviewRoleId)) ||
    (activeMembership && roles.find((r) => r.baseRole === activeMembership.role)) ||
    roles[0];

  return matched?.href || '/dashboard';
}
