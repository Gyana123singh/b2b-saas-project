import bcrypt from 'bcryptjs';
import {
  buildOnboardingCredentialEmail,
  canManageStaffProvisioning,
  CreateStaffFacultySchema,
  generateStrongStaffPassword,
  ResetStaffPasswordSchema,
  UpdateStaffFacultySchema,
  UserRole,
} from '@businessos/shared';
import { z } from 'zod';
import { env } from '../../config/env';
import { ConflictError, ForbiddenError, NotFoundError } from '../../common/errors/app-error';
import { UserModel } from '../../database/models/user.model';
import { TenantModel } from '../../database/models/tenant.model';
import { TenantMembershipModel } from '../../database/models/tenant-membership.model';
import {
  StaffAuditLogModel,
  StaffMailDispatchModel,
  StaffProfileModel,
} from '../../database/models/staff-profile.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { getRequestIsolationContext } from '../../common/context/request-context';

export interface StaffActorContext {
  tenantId: string;
  userId: string;
  actorEmail: string;
  role: UserRole;
}

function assertAdminOrOwner(actor: StaffActorContext) {
  if (!canManageStaffProvisioning(actor.role)) {
    throw new ForbiddenError('Only Tenant Owner or Administrator may provision or manage staff credentials.');
  }
}

export interface StaffViewerScope {
  userId: string;
  role: UserRole;
  branchId?: string;
}

export function sanitizeStaffForViewer(doc: any, viewer?: StaffViewerScope) {
  if (!viewer) return doc;
  const isPrivileged = canManageStaffProvisioning(viewer.role);
  const isSelf = String(doc.userId) === String(viewer.userId);
  if (isPrivileged || isSelf) {
    return doc;
  }
  // Redact sensitive salary, tax, KYC, and bank fields from peer/manager directory queries
  const {
    basicPay,
    hra,
    da,
    teachingAllowance,
    hostelDutyAllowance,
    nightDutyAllowance,
    transportAllowance,
    otherEarnings,
    epfEmployeePct,
    esiEmployeePct,
    professionalTax,
    tdsMonthly,
    panNumber,
    aadhaarLast4,
    epfUan,
    bankName,
    bankAccountMasked,
    ifscCode,
    personalEmail,
    alternatePhone,
    emergencyContactPhone,
    address,
    dateOfBirth,
    ...safePublicProfile
  } = doc;
  return {
    ...safePublicProfile,
    compensationRedacted: true,
  };
}

export class StaffService {
  static async listStaff(
    tenantId: string,
    filters?: { category?: string; status?: string; search?: string },
    viewer?: StaffViewerScope
  ) {
    const query: any = { tenantId };
    if (filters?.category && filters.category !== 'ALL') {
      query.staffCategory = filters.category;
    }
    if (filters?.status && filters.status !== 'ALL') {
      query.accountStatus = filters.status;
    }
    if (filters?.search?.trim()) {
      const rx = new RegExp(filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { fullName: rx },
        { workEmail: rx },
        { employeeCode: rx },
        { designation: rx },
        { department: rx },
      ];
    }
    const rows = await StaffProfileModel.find(query).sort({ createdAt: -1 }).lean();
    return rows.map((row) => sanitizeStaffForViewer(row, viewer));
  }

  static async getStaffById(tenantId: string, staffId: string, viewer?: StaffViewerScope) {
    const doc = await StaffProfileModel.findOne({ _id: staffId, tenantId }).lean();
    if (!doc) throw new NotFoundError('Staff / faculty profile not found');
    if (viewer?.branchId && doc.branchId && doc.branchId !== viewer.branchId) {
      throw new ForbiddenError('Access denied: staff profile belongs to another campus branch');
    }
    return sanitizeStaffForViewer(doc, viewer);
  }

  static async createStaffOrFaculty(
    actor: StaffActorContext,
    rawInput: z.infer<typeof CreateStaffFacultySchema>
  ) {
    assertAdminOrOwner(actor);
    const input = CreateStaffFacultySchema.parse(rawInput);

    const tenant = await TenantModel.findById(actor.tenantId);
    if (!tenant) throw new NotFoundError('Tenant workspace not found');

    const cleanEmail = input.workEmail.toLowerCase().trim();
    const existingStaff = await StaffProfileModel.findOne({ tenantId: actor.tenantId, workEmail: cleanEmail });
    if (existingStaff) {
      throw new ConflictError(`A staff/faculty profile with email ${cleanEmail} already exists in this workspace.`);
    }

    const existingUser = await UserModel.findOne({ email: cleanEmail });
    if (existingUser) {
      const existingMembership = await TenantMembershipModel.findOne({
        tenantId: actor.tenantId,
        userId: existingUser._id,
      });
      if (existingMembership) {
        throw new ConflictError(`User ${cleanEmail} already has an active membership in this workspace.`);
      }
      throw new ConflictError(
        `Email ${cleanEmail} is already registered to another organization. Use a distinct institutional email address.`
      );
    }

    const passwordHash = await bcrypt.hash(input.password, env.PASSWORD_SALT_ROUNDS);
    const user = await UserModel.create({
      email: cleanEmail,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
      isPlatformAdmin: false,
      isActive: input.accountStatus === 'ACTIVE',
      mustChangePassword: input.mustChangePassword,
      passwordUpdatedAt: new Date(),
    });

    const reqCtx = getRequestIsolationContext();
    const effectiveBranchId =
      reqCtx?.branchId && reqCtx.branchId !== 'ALL' ? reqCtx.branchId : input.branchId;
    const lockMemberToBranch =
      Boolean(effectiveBranchId && effectiveBranchId !== 'HQ-01' && effectiveBranchId !== 'ALL');

    const membership = await TenantMembershipModel.create({
      tenantId: actor.tenantId,
      userId: user._id,
      role: input.baseRole,
      branchIds: lockMemberToBranch ? [effectiveBranchId as any] : [],
      title: input.designation,
      isActive: input.accountStatus === 'ACTIVE',
    });

    const seqCount = (await StaffProfileModel.countDocuments({ tenantId: actor.tenantId })) + 1;
    const prefix = input.staffCategory === 'TEACHING_FACULTY' ? 'FAC' : 'STF';
    const employeeCode =
      input.employeeCode?.toUpperCase() || `${prefix}-${String(seqCount).padStart(4, '0')}`;
    const fullName = `${input.firstName} ${input.lastName}`.trim();
    const nowIso = new Date().toISOString();

    const profile = await StaffProfileModel.create({
      tenantId: actor.tenantId,
      userId: user._id,
      membershipId: membership._id,
      employeeCode,
      firstName: input.firstName,
      lastName: input.lastName,
      fullName,
      workEmail: cleanEmail,
      personalEmail: input.personalEmail || undefined,
      phone: input.phone,
      alternatePhone: input.alternatePhone,
      emergencyContactName: input.emergencyContactName,
      emergencyContactPhone: input.emergencyContactPhone,
      dateOfBirth: input.dateOfBirth,
      gender: input.gender,
      bloodGroup: input.bloodGroup,
      address: input.address,

      mustChangePassword: input.mustChangePassword,
      accountStatus: input.accountStatus,
      welcomeMailSent: input.sendWelcomeMail,
      lastMailSentAt: input.sendWelcomeMail ? nowIso : undefined,

      staffCategory: input.staffCategory,
      baseRole: input.baseRole,
      previewRoleId: input.previewRoleId,
      designation: input.designation,
      department: input.department,
      branchId: effectiveBranchId || input.branchId || 'HQ-01',
      branchName: input.branchName || 'Main Campus',
      reportingManager: input.reportingManager,
      allowedModules: input.allowedModules,

      qualification: input.qualification,
      specialization: input.specialization,
      experienceYears: input.experienceYears,
      subjectsTaught: input.subjectsTaught,
      assignedStreams: input.assignedStreams,
      assignedBatches: input.assignedBatches,
      isClassTeacher: input.isClassTeacher,
      classTeacherFor: input.classTeacherFor,
      maxWeeklyPeriods: input.maxWeeklyPeriods,
      workingHoursStart: input.workingHoursStart,
      workingHoursEnd: input.workingHoursEnd,
      canInvigilateExams: input.canInvigilateExams,
      canVerifyMarks: input.canVerifyMarks,

      hostelRoleCategory: input.hostelRoleCategory,
      hostelBuildingId: input.hostelBuildingId,
      hostelBuildingName: input.hostelBuildingName,
      dutyShift: input.dutyShift,
      weeklyOff: input.weeklyOff,
      isEscalationContact: input.isEscalationContact,

      employmentType: input.employmentType,
      dateOfJoining: input.dateOfJoining,
      panNumber: input.panNumber,
      aadhaarLast4: input.aadhaarLast4,
      epfUan: input.epfUan,
      bankName: input.bankName,
      bankAccountMasked: input.bankAccountMasked,
      ifscCode: input.ifscCode,
      basicPay: input.basicPay,
      hra: input.hra,
      da: input.da,
      teachingAllowance: input.teachingAllowance,
      hostelDutyAllowance: input.hostelDutyAllowance,
      nightDutyAllowance: input.nightDutyAllowance,
      transportAllowance: input.transportAllowance,
      otherEarnings: input.otherEarnings,
      epfEmployeePct: input.epfEmployeePct,
      esiEmployeePct: input.esiEmployeePct,
      professionalTax: input.professionalTax,
      tdsMonthly: input.tdsMonthly,

      createdBy: actor.actorEmail,
      createdByRole: actor.role,
    });

    let mailDispatch: any = null;
    if (input.sendWelcomeMail) {
      const workspaceDomain = tenant.customDomain || `${tenant.slug}.businessos.io`;
      const emailContent = buildOnboardingCredentialEmail({
        institutionName: tenant.name,
        workspaceDomain,
        fullName,
        employeeCode,
        workEmail: cleanEmail,
        password: input.password,
        roleLabel: input.previewRoleId,
        designation: input.designation,
        department: input.department,
        portalPath: '/dashboard',
        createdBy: actor.actorEmail,
        mustChangePassword: input.mustChangePassword,
      });

      mailDispatch = await StaffMailDispatchModel.create({
        tenantId: actor.tenantId,
        staffId: profile._id.toString(),
        employeeCode,
        recipientEmail: cleanEmail,
        recipientName: fullName,
        mailType: 'ONBOARDING_CREDENTIALS',
        subject: emailContent.subject,
        bodyText: emailContent.bodyText,
        workspaceUrl: `https://${workspaceDomain}/login`,
        sentBy: actor.actorEmail,
        sentAt: nowIso,
        status: 'DISPATCHED',
        includesTempPassword: true,
      });

      await OutboxService.recordEvent({
        tenantId: actor.tenantId,
        eventType: 'staff.provisioned',
        routingKey: 'staff.provisioned',
        payload: {
          staffId: profile._id.toString(),
          employeeCode,
          recipientEmail: cleanEmail,
          fullName,
          role: input.baseRole,
          designation: input.designation,
          subject: emailContent.subject,
        },
      });
    }

    await StaffAuditLogModel.create({
      tenantId: actor.tenantId,
      timestamp: nowIso,
      actor: actor.actorEmail,
      actorRole: actor.role,
      action: 'CREATED',
      targetStaffId: profile._id.toString(),
      details: `Provisioned ${fullName} (${employeeCode}) • ${input.staffCategory} • Email ${cleanEmail}`,
    });

    return { profile, mailDispatch };
  }

  static async updateStaffProfile(
    actor: StaffActorContext,
    staffId: string,
    rawPatch: z.infer<typeof UpdateStaffFacultySchema>
  ) {
    assertAdminOrOwner(actor);
    const patch = UpdateStaffFacultySchema.parse(rawPatch);
    const existing = await StaffProfileModel.findOne({ _id: staffId, tenantId: actor.tenantId });
    if (!existing) throw new NotFoundError('Staff / faculty profile not found');

    const fullName =
      patch.firstName || patch.lastName
        ? `${patch.firstName ?? existing.firstName} ${patch.lastName ?? existing.lastName}`.trim()
        : existing.fullName;

    Object.assign(existing, patch, { fullName });
    await existing.save();

    if (patch.firstName || patch.lastName || patch.phone || patch.accountStatus) {
      await UserModel.findByIdAndUpdate(existing.userId, {
        ...(patch.firstName ? { firstName: patch.firstName } : {}),
        ...(patch.lastName ? { lastName: patch.lastName } : {}),
        ...(patch.phone ? { phone: patch.phone } : {}),
        ...(patch.accountStatus ? { isActive: patch.accountStatus === 'ACTIVE' } : {}),
      });
    }

    if (patch.baseRole || patch.designation || patch.accountStatus) {
      await TenantMembershipModel.findByIdAndUpdate(existing.membershipId, {
        ...(patch.baseRole ? { role: patch.baseRole } : {}),
        ...(patch.designation ? { title: patch.designation } : {}),
        ...(patch.accountStatus ? { isActive: patch.accountStatus === 'ACTIVE' } : {}),
      });
    }

    await StaffAuditLogModel.create({
      tenantId: actor.tenantId,
      timestamp: new Date().toISOString(),
      actor: actor.actorEmail,
      actorRole: actor.role,
      action: 'UPDATED',
      targetStaffId: staffId,
      details: `Updated HR/role details for ${existing.fullName} (${existing.employeeCode})`,
    });

    return existing;
  }

  static async resetPassword(
    actor: StaffActorContext,
    staffId: string,
    rawBody: z.infer<typeof ResetStaffPasswordSchema>
  ) {
    assertAdminOrOwner(actor);
    const body = ResetStaffPasswordSchema.parse(rawBody);
    const existing = await StaffProfileModel.findOne({ _id: staffId, tenantId: actor.tenantId });
    if (!existing) throw new NotFoundError('Staff / faculty profile not found');

    // Ensure User only belongs to this tenant before rewriting global User credentials
    const otherMemberships = await TenantMembershipModel.countDocuments({
      userId: existing.userId,
      tenantId: { $ne: actor.tenantId },
      isActive: true,
    });
    if (otherMemberships > 0) {
      throw new ForbiddenError('Cannot reset password directly because user has memberships in other workspaces.');
    }

    const passwordHash = await bcrypt.hash(body.newPassword, env.PASSWORD_SALT_ROUNDS);
    const nowIso = new Date().toISOString();

    await UserModel.findByIdAndUpdate(existing.userId, {
      passwordHash,
      mustChangePassword: body.mustChangePassword,
      passwordUpdatedAt: new Date(),
    });

    existing.mustChangePassword = body.mustChangePassword;
    existing.lastPasswordResetAt = nowIso;

    let mailDispatch: any = null;
    if (body.sendMail) {
      const tenant = await TenantModel.findById(actor.tenantId);
      const workspaceDomain = tenant?.customDomain || `${tenant?.slug || 'campus'}.businessos.io`;
      const emailContent = buildOnboardingCredentialEmail({
        institutionName: tenant?.name || 'BusinessOS Institution',
        workspaceDomain,
        fullName: existing.fullName,
        employeeCode: existing.employeeCode,
        workEmail: existing.workEmail,
        password: body.newPassword,
        roleLabel: existing.previewRoleId,
        designation: existing.designation,
        department: existing.department,
        portalPath: '/dashboard',
        createdBy: actor.actorEmail,
        mustChangePassword: body.mustChangePassword,
        isReset: true,
      });

      mailDispatch = await StaffMailDispatchModel.create({
        tenantId: actor.tenantId,
        staffId: existing._id.toString(),
        employeeCode: existing.employeeCode,
        recipientEmail: existing.workEmail,
        recipientName: existing.fullName,
        mailType: 'PASSWORD_RESET',
        subject: emailContent.subject,
        bodyText: emailContent.bodyText,
        workspaceUrl: `https://${workspaceDomain}/login`,
        sentBy: actor.actorEmail,
        sentAt: nowIso,
        status: 'DISPATCHED',
        includesTempPassword: true,
      });

      existing.lastMailSentAt = nowIso;

      await OutboxService.recordEvent({
        tenantId: actor.tenantId,
        eventType: 'staff.password_reset',
        routingKey: 'staff.password_reset',
        payload: {
          staffId: existing._id.toString(),
          recipientEmail: existing.workEmail,
          subject: emailContent.subject,
        },
      });
    }

    await existing.save();

    await StaffAuditLogModel.create({
      tenantId: actor.tenantId,
      timestamp: nowIso,
      actor: actor.actorEmail,
      actorRole: actor.role,
      action: 'PASSWORD_RESET',
      targetStaffId: staffId,
      details: `Reset password for ${existing.workEmail}${body.reason ? ` (${body.reason})` : ''}`,
    });

    return { profile: existing, mailDispatch };
  }

  static async updateStatus(
    actor: StaffActorContext,
    staffId: string,
    status: 'ACTIVE' | 'SUSPENDED' | 'ON_LEAVE' | 'LOCKED' | 'EXITED'
  ) {
    assertAdminOrOwner(actor);
    const existing = await StaffProfileModel.findOne({ _id: staffId, tenantId: actor.tenantId });
    if (!existing) throw new NotFoundError('Staff / faculty profile not found');

    const prevStatus = existing.accountStatus;
    existing.accountStatus = status;
    await existing.save();

    const active = status === 'ACTIVE' || status === 'ON_LEAVE';
    await UserModel.findByIdAndUpdate(existing.userId, { isActive: active });
    await TenantMembershipModel.findByIdAndUpdate(existing.membershipId, { isActive: active });

    await StaffAuditLogModel.create({
      tenantId: actor.tenantId,
      timestamp: new Date().toISOString(),
      actor: actor.actorEmail,
      actorRole: actor.role,
      action: 'STATUS_CHANGED',
      targetStaffId: staffId,
      details: `Account status changed ${prevStatus} -> ${status} for ${existing.workEmail}`,
    });

    return existing;
  }

  static async resendOnboardingMail(actor: StaffActorContext, staffId: string) {
    assertAdminOrOwner(actor);
    const existing = await StaffProfileModel.findOne({ _id: staffId, tenantId: actor.tenantId });
    if (!existing) throw new NotFoundError('Staff / faculty profile not found');

    const tempPassword = generateStrongStaffPassword(existing.firstName);
    return this.resetPassword(actor, staffId, {
      newPassword: tempPassword,
      mustChangePassword: true,
      sendMail: true,
      reason: 'Onboarding credentials mail re-dispatched with fresh temporary password',
    });
  }

  static async listMailDispatches(tenantId: string, staffId?: string) {
    const query: any = { tenantId };
    if (staffId) query.staffId = staffId;
    return StaffMailDispatchModel.find(query).sort({ createdAt: -1 }).limit(100).lean();
  }

  static async listAuditLogs(tenantId: string) {
    return StaffAuditLogModel.find({ tenantId }).sort({ createdAt: -1 }).limit(150).lean();
  }
}
