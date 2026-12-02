import { IndustryRoleId } from '@/types/domain';

export function canManageMobileStaffProvisioning(roleId?: IndustryRoleId | string | null): boolean {
  if (!roleId) return false;
  return roleId === 'SUPER_ADMIN' || roleId.endsWith('_OWNER') || roleId.endsWith('_ADMIN');
}

export function generateMobileTempPassword(hint = 'Staff'): string {
  const clean = hint.replace(/[^A-Za-z]/g, '').slice(0, 4);
  const prefix = clean ? clean[0].toUpperCase() + clean.slice(1).toLowerCase() : 'Camp';
  const num = String(1000 + Math.floor(Math.random() * 8999));
  return `${prefix}@${num}Erp`;
}

export function hashMobileCredentialPassword(email: string, password: string): string {
  const payload = `BOS-CRED-V1|${email.trim().toLowerCase()}|${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i << 1);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `bos$${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function buildMobileOnboardingEmail(params: {
  tenantName: string;
  fullName: string;
  employeeCode: string;
  email: string;
  password: string;
  designation: string;
  department: string;
  sentBy: string;
  isReset?: boolean;
}): { subject: string; bodyText: string } {
  const subject = params.isReset
    ? `[${params.tenantName}] Password Reset — Portal Credentials (${params.employeeCode})`
    : `[${params.tenantName}] Welcome Aboard — ERP Login Credentials (${params.employeeCode})`;
  const bodyText = [
    `Dear ${params.fullName},`,
    '',
    params.isReset
      ? `Your password was reset by ${params.sentBy}.`
      : `Your account has been created by ${params.sentBy}.`,
    `Employee Code : ${params.employeeCode}`,
    `Role / Dept   : ${params.designation} (${params.department})`,
    `Login Email   : ${params.email}`,
    `Password      : ${params.password}`,
  ].join('\n');
  return { subject, bodyText };
}
