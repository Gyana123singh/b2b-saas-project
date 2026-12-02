export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  TENANT_OWNER = 'TENANT_OWNER',
  TENANT_ADMIN = 'TENANT_ADMIN',
  MANAGER = 'MANAGER',
  EMPLOYEE = 'EMPLOYEE',
  CUSTOMER = 'CUSTOMER',
}

export enum IndustryType {
  EDUCATION = 'EDUCATION',
  RESIDENTIAL_COLLEGE = 'RESIDENTIAL_COLLEGE',
  HEALTHCARE = 'HEALTHCARE',
  REAL_ESTATE = 'REAL_ESTATE',
  RETAIL_WHOLESALE = 'RETAIL_WHOLESALE',
  RESTAURANT_HOTEL = 'RESTAURANT_HOTEL',
  SERVICE_AGENCY = 'SERVICE_AGENCY',
}

export enum SubscriptionPlanTier {
  FREE = 'FREE',
  STARTER = 'STARTER',
  GROWTH = 'GROWTH',
  PROFESSIONAL = 'PROFESSIONAL',
  ENTERPRISE = 'ENTERPRISE',
}

export enum SubscriptionStatus {
  TRIAL = 'TRIAL',
  ACTIVE = 'ACTIVE',
  PAYMENT_PENDING = 'PAYMENT_PENDING',
  PAST_DUE = 'PAST_DUE',
  SUSPENDED = 'SUSPENDED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
}

export enum TenantStatus {
  ONBOARDING = 'ONBOARDING',
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  ARCHIVED = 'ARCHIVED',
}

export enum CustomFieldType {
  TEXT = 'TEXT',
  NUMBER = 'NUMBER',
  EMAIL = 'EMAIL',
  PHONE = 'PHONE',
  DATE = 'DATE',
  DATETIME = 'DATETIME',
  DROPDOWN = 'DROPDOWN',
  MULTISELECT = 'MULTISELECT',
  CHECKBOX = 'CHECKBOX',
  RADIO = 'RADIO',
  CURRENCY = 'CURRENCY',
  FILE_UPLOAD = 'FILE_UPLOAD',
  URL = 'URL',
  TEXTAREA = 'TEXTAREA',
}

export enum WorkflowTriggerType {
  RECORD_CREATED = 'RECORD_CREATED',
  RECORD_UPDATED = 'RECORD_UPDATED',
  STATUS_CHANGED = 'STATUS_CHANGED',
  PAYMENT_RECEIVED = 'PAYMENT_RECEIVED',
  DEADLINE_REACHED = 'DEADLINE_REACHED',
  APPROVAL_SUBMITTED = 'APPROVAL_SUBMITTED',
  SCHEDULED_EVENT = 'SCHEDULED_EVENT',
  EXTERNAL_WEBHOOK = 'EXTERNAL_WEBHOOK',
}

export enum WorkflowActionType {
  SEND_NOTIFICATION = 'SEND_NOTIFICATION',
  ASSIGN_EMPLOYEE = 'ASSIGN_EMPLOYEE',
  UPDATE_RECORD = 'UPDATE_RECORD',
  CREATE_TASK = 'CREATE_TASK',
  SEND_EMAIL = 'SEND_EMAIL',
  SEND_WHATSAPP = 'SEND_WHATSAPP',
  REQUEST_APPROVAL = 'REQUEST_APPROVAL',
  CALL_INTEGRATION = 'CALL_INTEGRATION',
}

export enum PermissionAction {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  EXPORT = 'export',
  MANAGE = 'manage',
}

export type IndustryRoleId =
  | 'SUPER_ADMIN'
  // School Management (K-12) (8)
  | 'EDU_OWNER'
  | 'EDU_ADMIN'
  | 'EDU_ACAD_COORD'
  | 'EDU_TEACHER'
  | 'EDU_CLASS_TEACHER'
  | 'EDU_ACCOUNTANT'
  | 'EDU_PARENT'
  | 'EDU_STUDENT'
  // Residential College ERP & Campus Management (10)
  | 'RC_OWNER'
  | 'RC_ADMIN'
  | 'RC_ACAD_COORD'
  | 'RC_TEACHER'
  | 'RC_CLASS_TEACHER'
  | 'RC_ACCOUNTANT'
  | 'RC_PARENT'
  | 'RC_STUDENT'
  | 'RC_WARDEN'
  | 'RC_WATCHMAN'
  // Healthcare (5)
  | 'MED_OWNER'
  | 'MED_ADMIN'
  | 'MED_CMO'
  | 'MED_DOCTOR'
  | 'MED_PATIENT'
  // Real Estate (5)
  | 'RE_OWNER'
  | 'RE_ADMIN'
  | 'RE_MANAGER'
  | 'RE_AGENT'
  | 'RE_CLIENT'
  // Retail (5)
  | 'RW_OWNER'
  | 'RW_ADMIN'
  | 'RW_MANAGER'
  | 'RW_CASHIER'
  | 'RW_CUSTOMER'
  // Restaurant & Hotel (5)
  | 'RH_OWNER'
  | 'RH_ADMIN'
  | 'RH_MANAGER'
  | 'RH_CHEF'
  | 'RH_GUEST'
  // Service Agency (5)
  | 'SA_OWNER'
  | 'SA_ADMIN'
  | 'SA_MANAGER'
  | 'SA_CREATIVE'
  | 'SA_CLIENT';

export type RoleCategory = 'SUPER_ADMIN' | 'ADMIN' | 'STAFF' | 'PORTAL';

export interface IUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isPlatformAdmin: boolean;
  avatarInitials: string;
  isActive: boolean;
}

export interface IBranch {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  isMainBranch: boolean;
  isActive: boolean;
}

export type CustomBrandFieldScope =
  | 'login'
  | 'sidebar'
  | 'portal'
  | 'receipt'
  | 'gate_pass'
  | 'email'
  | 'mobile';

export interface ICustomBrandField {
  id: string;
  key: string;
  label: string;
  value: string;
  fieldType: 'text' | 'link' | 'badge' | 'date';
  visibilityScopes: CustomBrandFieldScope[];
  sortOrder: number;
  isActive: boolean;
}

export interface IOrganizationProfile {
  legalName?: string;
  officialEmail?: string;
  supportPhone?: string;
  address?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  registrationCode?: string;
  affiliationCode?: string;
  signatoryName?: string;
  signatoryTitle?: string;
  customVisibleFields?: ICustomBrandField[];
}

export interface ISubscriptionFeatureFlags {
  customDomainEnabled: boolean;
  hidePlatformBadgeAllowed: boolean;
  customBrandFieldsEnabled: boolean;
  advancedAnalytics: boolean;
  multiBranchEnabled: boolean;
}

export interface ISubscriptionPlan {
  id: string;
  code: string;
  name: string;
  tier: SubscriptionPlanTier;
  monthlyUsd: number;
  annualUsd: number;
  allowedModules: string[];
  featureFlags: ISubscriptionFeatureFlags;
  maxUsers: number;
  maxBranches: number;
  maxCustomBrandFields: number;
}

export interface ITenantEntitlements {
  planId: string;
  planCode: string;
  planName: string;
  tier: SubscriptionPlanTier;
  allowedModules: string[];
  allowAllModules: boolean;
  featureFlags: ISubscriptionFeatureFlags;
  maxCustomBrandFields: number;
}

export interface IWhiteLabelTerminology {
  customerLabel: string;
  staffLabel: string;
  workspaceLabel: string;
}

export interface IWhiteLabelBranding {
  enabled: boolean;
  appName: string;
  tagline: string;
  customDomain: string;
  domainVerified: boolean;
  cnameTarget: string;
  verificationToken: string;
  logoUri?: string;
  primaryColor: string;
  secondaryColor: string;
  welcomeHeadline: string;
  welcomeDescription: string;
  supportEmail: string;
  supportPhone?: string;
  legalName?: string;
  addressSummary?: string;
  footerText: string;
  terminology: IWhiteLabelTerminology;
  hidePlatformBadge?: boolean;
  customVisibleFields?: ICustomBrandField[];
}

export interface ITenant {
  id: string;
  name: string;
  slug: string;
  industry: IndustryType;
  status: TenantStatus;
  statusReason?: string;
  plan: SubscriptionPlanTier;
  mrr: number;
  usersCount: number;
  storageGb: number;
  currency: string;
  timezone: string;
  taxIdentifier?: string;
  website?: string;
  customDomain?: string;
  logoUri?: string;
  branding?: IWhiteLabelBranding;
  organizationProfile?: IOrganizationProfile;
  entitlements?: ITenantEntitlements;
  enabledModules: string[];
  createdAt: string;
}

export interface ITenantMembership {
  id: string;
  tenantId: string;
  userId: string;
  role: UserRole;
  industryRoleId: IndustryRoleId;
  branchIds: string[]; // empty means all branches
  department?: string;
  title: string;
  isActive: boolean;
}

export interface IDemoAccount {
  id: string;
  label: string;
  subtitle: string;
  email: string;
  password: string;
  user: IUser;
  tenantId: string;
  industry: IndustryType;
  roleId: IndustryRoleId;
  baseRole: UserRole;
  branchId: string;
}

export interface IRoleDefinition {
  id: IndustryRoleId;
  industry: IndustryType | 'PLATFORM';
  label: string;
  shortLabel: string;
  subtitle: string;
  baseRole: UserRole;
  category: RoleCategory;
  badge: string;
  homeRoute: string;
  allRoutes?: boolean;
  allowedRoutes: string[];
}

export interface ICustomField {
  id: string;
  module: string;
  entityName: string;
  name: string;
  fieldKey: string;
  fieldType: CustomFieldType;
  required: boolean;
  min?: number;
  max?: number;
  regex?: string;
  options?: string[];
  defaultValue?: string;
  isVisible: boolean;
  isFilterable: boolean;
}

export interface INotificationItem {
  id: string;
  title: string;
  body: string;
  category: 'SYSTEM' | 'APPROVAL' | 'FINANCE' | 'OPERATIONS' | 'ALERT';
  timestamp: string;
  isRead: boolean;
  targetRoute?: string;
  industry?: IndustryType | 'ALL';
}

export interface IApprovalRequest {
  id: string;
  type: 'ADMISSION' | 'LEAVE' | 'FEE_CONCESSION' | 'MARKS_VERIFICATION' | 'PURCHASE' | 'DISCOUNT';
  title: string;
  requester: string;
  department: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  details: string;
  amountOrMetric?: string;
  comment?: string;
}
