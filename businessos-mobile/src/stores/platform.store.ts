import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  IApprovalRequest,
  ICustomField,
  INotificationItem,
  IndustryType,
  SubscriptionPlanTier,
} from '@/types/domain';
import {
  IActivityItem,
  IBillingInvoiceItem,
  ICalendarEventItem,
  ICompanyItem,
  IContactItem,
  IDealItem,
  IDocumentItem,
  IEmployeeItem,
  ILeadItem,
  IStaffMailItem,
  INITIAL_ACTIVITIES,
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BILLING_INVOICES,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_COMPANIES,
  INITIAL_CONTACTS,
  INITIAL_CUSTOM_FIELDS,
  INITIAL_DEALS,
  INITIAL_DOCUMENTS,
  INITIAL_EMPLOYEES,
  INITIAL_FEATURE_REQUESTS,
  INITIAL_LEADS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SA_FEATURES,
  INITIAL_SA_MODULES,
  INITIAL_SETTLEMENTS,
  INITIAL_VENDORS,
  INITIAL_VERSION_HISTORY,
  INITIAL_WORKFLOWS,
  IWorkflowItem,
} from '@/mocks/platform';
import { buildMobileOnboardingEmail, hashMobileCredentialPassword } from '@/utils/credentials';

export interface INavBuilderItem {
  id: string;
  label: string;
  route: string;
  group: string;
  enabled: boolean;
}

export interface IDashWidget {
  id: string;
  title: string;
  type: 'metric' | 'chart' | 'table';
  width: '1/2' | 'full';
}

interface PlatformState {
  notifications: INotificationItem[];
  approvals: IApprovalRequest[];
  leads: ILeadItem[];
  deals: IDealItem[];
  contacts: IContactItem[];
  companies: ICompanyItem[];
  activities: IActivityItem[];
  employees: IEmployeeItem[];
  staffMailLogs: IStaffMailItem[];
  events: ICalendarEventItem[];
  workflows: IWorkflowItem[];
  customFields: ICustomField[];
  invoices: IBillingInvoiceItem[];
  documents: IDocumentItem[];

  // Super Admin state
  saModules: typeof INITIAL_SA_MODULES;
  saFeatures: typeof INITIAL_SA_FEATURES;
  featureRequests: typeof INITIAL_FEATURE_REQUESTS;
  settlements: typeof INITIAL_SETTLEMENTS;
  vendors: typeof INITIAL_VENDORS;
  auditLogs: typeof INITIAL_AUDIT_LOGS;
  versionHistory: typeof INITIAL_VERSION_HISTORY;
  permissionsMatrix: Record<string, Record<string, boolean>>;
  navBuilderItems: Record<IndustryType, INavBuilderItem[]>;
  dashboardWidgets: Record<IndustryType, IDashWidget[]>;
  saSettings: { brandName: string; supportEmail: string; mfaEnforced: boolean; sessionTimeoutMins: number };

  // Actions
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  decideApproval: (id: string, status: 'APPROVED' | 'REJECTED', comment?: string) => void;

  // CRM
  addLead: (input: Omit<ILeadItem, 'id' | 'status' | 'owner' | 'notes' | 'createdAt'>) => void;
  updateLeadStatus: (id: string, status: ILeadItem['status']) => void;
  addLeadNote: (id: string, note: string) => void;
  convertLeadToDeal: (leadId: string) => void;
  deleteLead: (id: string) => void;

  addDeal: (input: Omit<IDealItem, 'id' | 'probability' | 'owner'>) => void;
  advanceDealStage: (id: string) => void;
  deleteDeal: (id: string) => void;

  addContact: (input: Omit<IContactItem, 'id' | 'notes'>) => void;
  addContactNote: (id: string, note: string) => void;
  deleteContact: (id: string) => void;

  addCompany: (input: Omit<ICompanyItem, 'id'>) => void;
  logActivity: (input: Omit<IActivityItem, 'id' | 'timestamp' | 'bucket'>) => void;

  // Shared Ops
  inviteEmployee: (input: Omit<IEmployeeItem, 'id' | 'branchName' | 'status' | 'attendanceRate'>) => void;
  provisionStaffMember: (input: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    role: IEmployeeItem['role'];
    previewRoleId?: string;
    staffCategory?: string;
    department: string;
    title: string;
    branchName?: string;
    subjectsCsv?: string;
    hostelBuilding?: string;
    basicPay?: number;
    password: string;
    mustChangePassword?: boolean;
    sendWelcomeMail?: boolean;
    tenantName?: string;
    createdBy: string;
  }) => { employee: IEmployeeItem; mail?: IStaffMailItem };
  resetStaffPassword: (
    employeeId: string,
    newPassword: string,
    sendMail: boolean,
    sentBy: string,
    tenantName?: string
  ) => IStaffMailItem | undefined;
  toggleEmployeeStatus: (employeeId: string, status: IEmployeeItem['status']) => void;
  addCalendarEvent: (input: Omit<ICalendarEventItem, 'id'>) => void;
  deleteCalendarEvent: (id: string) => void;
  toggleWorkflow: (id: string) => void;
  addWorkflow: (input: Omit<IWorkflowItem, 'id' | 'enabled' | 'executions' | 'lastRun'>) => void;
  addCustomField: (field: Omit<ICustomField, 'id'>) => void;
  deleteCustomField: (id: string) => void;
  markInvoicePaid: (id: string) => void;
  addDocument: (doc: Omit<IDocumentItem, 'id' | 'updatedAt'>) => void;

  // Super Admin actions
  addSaModule: (mod: { name: string; code: string; industry: IndustryType; tier: SubscriptionPlanTier; description: string }) => void;
  toggleSaFeature: (id: string) => void;
  addSaFeature: (feat: { name: string; code: string; industry: IndustryType; parentModule: string; tier: SubscriptionPlanTier }) => void;
  updateFeatureRequestStage: (id: string, stage: typeof INITIAL_FEATURE_REQUESTS[number]['stage'] | 'REJECTED') => void;
  releaseSettlement: (id: string) => void;
  releaseAllSettlements: () => void;
  approveVendorKyc: (id: string) => void;
  toggleVendorActive: (id: string) => void;
  togglePermission: (industry: IndustryType, roleKey: string, actionKey: string) => void;
  toggleNavItemEnabled: (industry: IndustryType, id: string) => void;
  moveNavItem: (industry: IndustryType, id: string, dir: 'UP' | 'DOWN') => void;
  addNavItem: (industry: IndustryType, item: Omit<INavBuilderItem, 'id' | 'enabled'>) => void;
  addDashboardWidget: (industry: IndustryType, widget: Omit<IDashWidget, 'id'>) => void;
  moveDashboardWidget: (industry: IndustryType, id: string, dir: 'UP' | 'DOWN') => void;
  removeDashboardWidget: (industry: IndustryType, id: string) => void;
  updateSaSettings: (patch: Partial<PlatformState['saSettings']>) => void;
  appendAuditLog: (action: string, target: string, details: string, severity?: 'INFO' | 'WARNING' | 'CRITICAL') => void;
}

const DEFAULT_NAV_ITEMS: Record<IndustryType, INavBuilderItem[]> = {
  [IndustryType.EDUCATION]: [
    { id: 'nv-1', label: 'School Dashboard', route: '/(tenant)/dashboard', group: 'OVERVIEW', enabled: true },
    { id: 'nv-2', label: 'Students SIS', route: '/(tenant)/education/students', group: 'ACADEMICS', enabled: true },
    { id: 'nv-3', label: 'Report Card Builder', route: '/(tenant)/education/report-card-builder', group: 'EXAMS', enabled: true },
    { id: 'nv-4', label: 'Transport GPS', route: '/(tenant)/education/transport', group: 'FACILITIES', enabled: true },
  ],
  [IndustryType.RESIDENTIAL_COLLEGE]: [
    { id: 'nv-rc1', label: 'Warden Center', route: '/(tenant)/campus/hostel-dashboard', group: 'HOSTEL', enabled: true },
    { id: 'nv-rc2', label: 'Hostel Roll Call', route: '/(tenant)/campus/hostel-attendance', group: 'HOSTEL', enabled: true },
    { id: 'nv-rc3', label: 'QR Gate Passes', route: '/(tenant)/campus/leave-requests', group: 'SECURITY', enabled: true },
    { id: 'nv-rc4', label: 'Gate Console', route: '/(tenant)/gate/gate-dashboard', group: 'SECURITY', enabled: true },
  ],
  [IndustryType.HEALTHCARE]: [
    { id: 'nv-h1', label: 'Clinical Hub', route: '/(tenant)/healthcare', group: 'CARE', enabled: true },
    { id: 'nv-h2', label: 'Appointments', route: '/(tenant)/healthcare/appointments', group: 'CARE', enabled: true },
    { id: 'nv-h3', label: 'Prescriptions (RX)', route: '/(tenant)/healthcare/prescriptions', group: 'CARE', enabled: true },
  ],
  [IndustryType.REAL_ESTATE]: [
    { id: 'nv-r1', label: 'Properties Portfolio', route: '/(tenant)/real-estate/properties', group: 'PORTFOLIO', enabled: true },
    { id: 'nv-r2', label: 'Site Visits', route: '/(tenant)/real-estate/site-visits', group: 'FIELD', enabled: true },
    { id: 'nv-r3', label: 'Commissions', route: '/(tenant)/real-estate/commissions', group: 'SALES', enabled: true },
  ],
  [IndustryType.RETAIL_WHOLESALE]: [
    { id: 'nv-rw1', label: 'POS Terminal', route: '/(tenant)/retail/pos', group: 'SALES', enabled: true },
    { id: 'nv-rw2', label: 'Warehouse Stock', route: '/(tenant)/retail/inventory', group: 'INVENTORY', enabled: true },
    { id: 'nv-rw3', label: 'Purchase Orders', route: '/(tenant)/retail/purchase-orders', group: 'SUPPLY', enabled: true },
  ],
  [IndustryType.RESTAURANT_HOTEL]: [
    { id: 'nv-rh1', label: 'Floor Tables', route: '/(tenant)/restaurant/tables', group: 'DINING', enabled: true },
    { id: 'nv-rh2', label: 'Kitchen Display (KDS)', route: '/(tenant)/restaurant/kds', group: 'KITCHEN', enabled: true },
    { id: 'nv-rh3', label: 'Rooms & Suites', route: '/(tenant)/restaurant/rooms', group: 'HOTEL', enabled: true },
  ],
  [IndustryType.SERVICE_AGENCY]: [
    { id: 'nv-sa1', label: 'Clients & Retainers', route: '/(tenant)/agency/retainers', group: 'CLIENTS', enabled: true },
    { id: 'nv-sa2', label: 'Projects & Sprints', route: '/(tenant)/agency/projects', group: 'DELIVERY', enabled: true },
    { id: 'nv-sa3', label: 'Timesheets', route: '/(tenant)/agency/timesheets', group: 'DELIVERY', enabled: true },
  ],
};

const DEFAULT_WIDGETS: Record<IndustryType, IDashWidget[]> = {
  [IndustryType.EDUCATION]: [
    { id: 'w-1', title: 'Active Student Enrollment', type: 'metric', width: '1/2' },
    { id: 'w-2', title: 'Campus Attendance Rate', type: 'metric', width: '1/2' },
    { id: 'w-3', title: 'Monthly Enrollment Velocity', type: 'chart', width: 'full' },
    { id: 'w-4', title: 'Upcoming Examinations', type: 'table', width: 'full' },
  ],
  [IndustryType.RESIDENTIAL_COLLEGE]: [
    { id: 'w-rc1', title: 'Hostel Bed Occupancy', type: 'metric', width: '1/2' },
    { id: 'w-rc2', title: 'Active QR Gate Passes', type: 'metric', width: '1/2' },
    { id: 'w-rc3', title: 'Curfew Roll Call Trend', type: 'chart', width: 'full' },
  ],
  [IndustryType.HEALTHCARE]: [
    { id: 'w-h1', title: 'Scheduled Consultations', type: 'metric', width: '1/2' },
    { id: 'w-h2', title: 'Digital RX Issued', type: 'metric', width: '1/2' },
    { id: 'w-h3', title: 'Daily Outpatient Throughput', type: 'chart', width: 'full' },
  ],
  [IndustryType.REAL_ESTATE]: [
    { id: 'w-r1', title: 'Managed Portfolio Value', type: 'metric', width: '1/2' },
    { id: 'w-r2', title: 'Site Visits Today', type: 'metric', width: '1/2' },
    { id: 'w-r3', title: 'Pipeline Forecast', type: 'chart', width: 'full' },
  ],
  [IndustryType.RETAIL_WHOLESALE]: [
    { id: 'w-rw1', title: 'POS Daily Checkout Total', type: 'metric', width: '1/2' },
    { id: 'w-rw2', title: 'Low Stock SKU Alerts', type: 'metric', width: '1/2' },
    { id: 'w-rw3', title: 'Store Sales Velocity', type: 'chart', width: 'full' },
  ],
  [IndustryType.RESTAURANT_HOTEL]: [
    { id: 'w-rh1', title: 'Occupied Floor Tables', type: 'metric', width: '1/2' },
    { id: 'w-rh2', title: 'Hotel Room Occupancy', type: 'metric', width: '1/2' },
    { id: 'w-rh3', title: 'Kitchen Ticket Throughput', type: 'chart', width: 'full' },
  ],
  [IndustryType.SERVICE_AGENCY]: [
    { id: 'w-sa1', title: 'Monthly Retainer MRR', type: 'metric', width: '1/2' },
    { id: 'w-sa2', title: 'Team Utilization', type: 'metric', width: '1/2' },
    { id: 'w-sa3', title: 'Billable Hours Burn', type: 'chart', width: 'full' },
  ],
};

const DEAL_STAGE_ORDER: IDealItem['stage'][] = ['DISCOVERY', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON'];

export const usePlatformStore = create<PlatformState>()(
  persist(
    (set) => ({
      notifications: INITIAL_NOTIFICATIONS,
      approvals: INITIAL_APPROVALS,
      leads: INITIAL_LEADS,
      deals: INITIAL_DEALS,
      contacts: INITIAL_CONTACTS,
      companies: INITIAL_COMPANIES,
      activities: INITIAL_ACTIVITIES,
      employees: INITIAL_EMPLOYEES,
      staffMailLogs: [],
      events: INITIAL_CALENDAR_EVENTS,
      workflows: INITIAL_WORKFLOWS,
      customFields: INITIAL_CUSTOM_FIELDS,
      invoices: INITIAL_BILLING_INVOICES,
      documents: INITIAL_DOCUMENTS,

      saModules: INITIAL_SA_MODULES,
      saFeatures: INITIAL_SA_FEATURES,
      featureRequests: INITIAL_FEATURE_REQUESTS,
      settlements: INITIAL_SETTLEMENTS,
      vendors: INITIAL_VENDORS,
      auditLogs: INITIAL_AUDIT_LOGS,
      versionHistory: INITIAL_VERSION_HISTORY,
      permissionsMatrix: {},
      navBuilderItems: DEFAULT_NAV_ITEMS,
      dashboardWidgets: DEFAULT_WIDGETS,
      saSettings: {
        brandName: 'BusinessOS Universal SaaS',
        supportEmail: 'platform-ops@businessos.io',
        mfaEnforced: true,
        sessionTimeoutMins: 60,
      },

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        })),

      markAllNotificationsRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, isRead: true })),
        })),

      decideApproval: (id, status, comment) =>
        set((s) => ({
          approvals: s.approvals.map((a) => (a.id === id ? { ...a, status, comment } : a)),
        })),

      addLead: (input) =>
        set((s) => ({
          leads: [
            {
              ...input,
              id: `ld-${Date.now()}`,
              status: 'NEW',
              owner: 'Active Operator',
              notes: [],
              createdAt: new Date().toISOString().split('T')[0],
            },
            ...s.leads,
          ],
        })),

      updateLeadStatus: (id, status) =>
        set((s) => ({
          leads: s.leads.map((l) => (l.id === id ? { ...l, status } : l)),
        })),

      addLeadNote: (id, note) =>
        set((s) => ({
          leads: s.leads.map((l) => (l.id === id ? { ...l, notes: [note, ...l.notes] } : l)),
        })),

      convertLeadToDeal: (leadId) =>
        set((s) => {
          const lead = s.leads.find((l) => l.id === leadId);
          if (!lead) return s;
          const newDeal: IDealItem = {
            id: `dl-${Date.now()}`,
            title: `${lead.company} — Platform Rollout`,
            company: lead.company,
            amount: lead.value || 25000,
            stage: 'QUALIFIED',
            probability: 45,
            closeDate: '2026-12-30',
            owner: lead.owner,
          };
          return {
            leads: s.leads.map((l) => (l.id === leadId ? { ...l, status: 'WON' } : l)),
            deals: [newDeal, ...s.deals],
          };
        }),

      deleteLead: (id) => set((s) => ({ leads: s.leads.filter((l) => l.id !== id) })),

      addDeal: (input) =>
        set((s) => ({
          deals: [
            {
              ...input,
              id: `dl-${Date.now()}`,
              probability: input.stage === 'WON' ? 100 : input.stage === 'NEGOTIATION' ? 75 : 35,
              owner: 'Active Operator',
            },
            ...s.deals,
          ],
        })),

      advanceDealStage: (id) =>
        set((s) => ({
          deals: s.deals.map((d) => {
            if (d.id !== id) return d;
            const idx = DEAL_STAGE_ORDER.indexOf(d.stage);
            const nextStage = idx >= 0 && idx < DEAL_STAGE_ORDER.length - 1 ? DEAL_STAGE_ORDER[idx + 1] : d.stage;
            const probMap: Record<IDealItem['stage'], number> = {
              DISCOVERY: 20,
              QUALIFIED: 45,
              PROPOSAL: 65,
              NEGOTIATION: 80,
              WON: 100,
              LOST: 0,
            };
            return { ...d, stage: nextStage, probability: probMap[nextStage] };
          }),
        })),

      deleteDeal: (id) => set((s) => ({ deals: s.deals.filter((d) => d.id !== id) })),

      addContact: (input) =>
        set((s) => ({
          contacts: [{ ...input, id: `cnt-${Date.now()}`, notes: [] }, ...s.contacts],
        })),

      addContactNote: (id, note) =>
        set((s) => ({
          contacts: s.contacts.map((c) => (c.id === id ? { ...c, notes: [note, ...c.notes] } : c)),
        })),

      deleteContact: (id) => set((s) => ({ contacts: s.contacts.filter((c) => c.id !== id) })),

      addCompany: (input) =>
        set((s) => ({
          companies: [{ ...input, id: `cmp-${Date.now()}` }, ...s.companies],
        })),

      logActivity: (input) =>
        set((s) => ({
          activities: [
            { ...input, id: `act-${Date.now()}`, timestamp: 'Just now', bucket: 'TODAY' },
            ...s.activities,
          ],
        })),

      inviteEmployee: (input) =>
        set((s) => ({
          employees: [
            {
              ...input,
              id: `emp-${Date.now()}`,
              branchName: 'Main Branch',
              status: 'INVITED',
              attendanceRate: 100,
            },
            ...s.employees,
          ],
        })),

      provisionStaffMember: (input) => {
        const now = new Date().toISOString();
        const empId = `emp-${Date.now()}`;
        const code = `${input.staffCategory === 'TEACHING_FACULTY' ? 'FAC' : 'STF'}-${String(Date.now()).slice(-4)}`;
        const cleanEmail = input.email.trim().toLowerCase();
        const emp: IEmployeeItem = {
          id: empId,
          employeeCode: code,
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          email: cleanEmail,
          phone: input.phone,
          role: input.role,
          previewRoleId: input.previewRoleId || 'RC_TEACHER',
          staffCategory: input.staffCategory || 'GENERAL_STAFF',
          department: input.department.trim(),
          title: input.title.trim(),
          branchName: input.branchName || 'Main Campus',
          subjectsCsv: input.subjectsCsv,
          hostelBuilding: input.hostelBuilding,
          basicPay: input.basicPay ?? 0,
          passwordDigest: hashMobileCredentialPassword(cleanEmail, input.password),
          mustChangePassword: input.mustChangePassword ?? true,
          welcomeMailSent: Boolean(input.sendWelcomeMail),
          lastMailSentAt: input.sendWelcomeMail ? now : undefined,
          createdBy: input.createdBy,
          status: 'ACTIVE',
          attendanceRate: 100,
        };
        let mail: IStaffMailItem | undefined;
        if (input.sendWelcomeMail) {
          const emailData = buildMobileOnboardingEmail({
            tenantName: input.tenantName || 'Nalanda Residential College',
            fullName: `${emp.firstName} ${emp.lastName}`,
            employeeCode: code,
            email: cleanEmail,
            password: input.password,
            designation: emp.title,
            department: emp.department,
            sentBy: input.createdBy,
          });
          mail = {
            id: `mmail-${Date.now()}`,
            employeeId: empId,
            recipientEmail: cleanEmail,
            recipientName: `${emp.firstName} ${emp.lastName}`,
            subject: emailData.subject,
            bodyText: emailData.bodyText,
            sentBy: input.createdBy,
            sentAt: now,
          };
        }
        set((s) => ({
          employees: [emp, ...s.employees],
          staffMailLogs: mail ? [mail, ...s.staffMailLogs] : s.staffMailLogs,
        }));
        return { employee: emp, mail };
      },

      resetStaffPassword: (employeeId, newPassword, sendMail, sentBy, tenantName) => {
        const now = new Date().toISOString();
        let dispatchedMail: IStaffMailItem | undefined;
        set((s) => {
          const target = s.employees.find((e) => e.id === employeeId);
          if (!target) return s;
          if (sendMail) {
            const emailData = buildMobileOnboardingEmail({
              tenantName: tenantName || 'Nalanda Residential College',
              fullName: `${target.firstName} ${target.lastName}`,
              employeeCode: target.employeeCode || target.id.toUpperCase(),
              email: target.email,
              password: newPassword,
              designation: target.title,
              department: target.department,
              sentBy,
              isReset: true,
            });
            dispatchedMail = {
              id: `mmail-${Date.now()}`,
              employeeId,
              recipientEmail: target.email,
              recipientName: `${target.firstName} ${target.lastName}`,
              subject: emailData.subject,
              bodyText: emailData.bodyText,
              sentBy,
              sentAt: now,
            };
          }
          return {
            employees: s.employees.map((e) =>
              e.id === employeeId
                ? {
                    ...e,
                    passwordDigest: hashMobileCredentialPassword(e.email, newPassword),
                    mustChangePassword: true,
                    lastMailSentAt: sendMail ? now : e.lastMailSentAt,
                  }
                : e
            ),
            staffMailLogs: dispatchedMail ? [dispatchedMail, ...s.staffMailLogs] : s.staffMailLogs,
          };
        });
        return dispatchedMail;
      },

      toggleEmployeeStatus: (employeeId, status) =>
        set((s) => ({
          employees: s.employees.map((e) => (e.id === employeeId ? { ...e, status } : e)),
        })),

      addCalendarEvent: (input) =>
        set((s) => ({
          events: [{ ...input, id: `ev-${Date.now()}` }, ...s.events],
        })),

      deleteCalendarEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),

      toggleWorkflow: (id) =>
        set((s) => ({
          workflows: s.workflows.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w)),
        })),

      addWorkflow: (input) =>
        set((s) => ({
          workflows: [
            { ...input, id: `wf-${Date.now()}`, enabled: true, executions: 0, lastRun: 'Never' },
            ...s.workflows,
          ],
        })),

      addCustomField: (field) =>
        set((s) => ({
          customFields: [{ ...field, id: `cf-${Date.now()}` }, ...s.customFields],
        })),

      deleteCustomField: (id) =>
        set((s) => ({
          customFields: s.customFields.filter((f) => f.id !== id),
        })),

      markInvoicePaid: (id) =>
        set((s) => ({
          invoices: s.invoices.map((inv) => (inv.id === id ? { ...inv, status: 'PAID' } : inv)),
        })),

      addDocument: (doc) =>
        set((s) => ({
          documents: [{ ...doc, id: `doc-${Date.now()}`, updatedAt: 'Just now' }, ...s.documents],
        })),

      addSaModule: (mod) =>
        set((s) => ({
          saModules: [
            {
              ...mod,
              id: `mod-${Date.now()}`,
              version: '1.0.0',
              tenantsActive: 0,
              status: 'PUBLISHED',
            },
            ...s.saModules,
          ],
        })),

      toggleSaFeature: (id) =>
        set((s) => ({
          saFeatures: s.saFeatures.map((f) => (f.id === id ? { ...f, enabled: !f.enabled } : f)),
        })),

      addSaFeature: (feat) =>
        set((s) => ({
          saFeatures: [{ ...feat, id: `ft-${Date.now()}`, enabled: true }, ...s.saFeatures],
        })),

      updateFeatureRequestStage: (id, stage) =>
        set((s) => ({
          featureRequests: s.featureRequests.map((r) => (r.id === id ? ({ ...r, stage } as any) : r)),
        })),

      releaseSettlement: (id) =>
        set((s) => ({
          settlements: s.settlements.map((st) => (st.id === id ? ({ ...st, status: 'TRANSFERRED' } as any) : st)),
        })),

      releaseAllSettlements: () =>
        set((s) => ({
          settlements: s.settlements.map((st) =>
            st.status === 'PENDING_RELEASE' ? ({ ...st, status: 'TRANSFERRED' } as any) : st
          ),
        })),

      approveVendorKyc: (id) =>
        set((s) => ({
          vendors: s.vendors.map((v) => (v.id === id ? ({ ...v, kycStatus: 'VERIFIED' } as any) : v)),
        })),

      toggleVendorActive: (id) =>
        set((s) => ({
          vendors: s.vendors.map((v) => (v.id === id ? { ...v, active: !v.active } : v)),
        })),

      togglePermission: (industry, roleKey, actionKey) =>
        set((s) => {
          const indMap = s.permissionsMatrix[industry] ?? {};
          const key = `${roleKey}:${actionKey}`;
          const prev = indMap[key] ?? true;
          return {
            permissionsMatrix: {
              ...s.permissionsMatrix,
              [industry]: { ...indMap, [key]: !prev },
            },
          };
        }),

      toggleNavItemEnabled: (industry, id) =>
        set((s) => ({
          navBuilderItems: {
            ...s.navBuilderItems,
            [industry]: (s.navBuilderItems[industry] ?? []).map((item) =>
              item.id === id ? { ...item, enabled: !item.enabled } : item
            ),
          },
        })),

      moveNavItem: (industry, id, dir) =>
        set((s) => {
          const list = [...(s.navBuilderItems[industry] ?? [])];
          const idx = list.findIndex((i) => i.id === id);
          if (idx < 0) return s;
          const target = dir === 'UP' ? idx - 1 : idx + 1;
          if (target < 0 || target >= list.length) return s;
          const tmp = list[idx];
          list[idx] = list[target];
          list[target] = tmp;
          return { navBuilderItems: { ...s.navBuilderItems, [industry]: list } };
        }),

      addNavItem: (industry, item) =>
        set((s) => ({
          navBuilderItems: {
            ...s.navBuilderItems,
            [industry]: [...(s.navBuilderItems[industry] ?? []), { ...item, id: `nv-${Date.now()}`, enabled: true }],
          },
        })),

      addDashboardWidget: (industry, widget) =>
        set((s) => ({
          dashboardWidgets: {
            ...s.dashboardWidgets,
            [industry]: [...(s.dashboardWidgets[industry] ?? []), { ...widget, id: `w-${Date.now()}` }],
          },
        })),

      moveDashboardWidget: (industry, id, dir) =>
        set((s) => {
          const list = [...(s.dashboardWidgets[industry] ?? [])];
          const idx = list.findIndex((w) => w.id === id);
          if (idx < 0) return s;
          const target = dir === 'UP' ? idx - 1 : idx + 1;
          if (target < 0 || target >= list.length) return s;
          const tmp = list[idx];
          list[idx] = list[target];
          list[target] = tmp;
          return { dashboardWidgets: { ...s.dashboardWidgets, [industry]: list } };
        }),

      removeDashboardWidget: (industry, id) =>
        set((s) => ({
          dashboardWidgets: {
            ...s.dashboardWidgets,
            [industry]: (s.dashboardWidgets[industry] ?? []).filter((w) => w.id !== id),
          },
        })),

      updateSaSettings: (patch) =>
        set((s) => ({ saSettings: { ...s.saSettings, ...patch } })),

      appendAuditLog: (action, target, details, severity = 'INFO') =>
        set((s) => ({
          auditLogs: [
            {
              id: `AUD-${Math.floor(1000 + Math.random() * 9000)}`,
              action,
              actor: 'Alex Mercer (Super Admin)',
              ip: '10.42.8.14',
              target,
              severity,
              timestamp: 'Just now',
              details,
            },
            ...s.auditLogs,
          ],
        })),
    }),
    {
      name: 'businessos-platform-data',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
