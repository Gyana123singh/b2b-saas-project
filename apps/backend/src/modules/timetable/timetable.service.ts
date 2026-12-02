import {
  CreateTimetableConfigSchema,
  filterVisibleTimetablesForViewer,
  type IAcademicTeacherRef,
  type ISubstituteAssignment,
  type ITeacherSubjectMapping,
  type ITimetable,
  type ITimetableCellAssignment,
  type ITimetableColumnConfig,
  type ITimetableRowConfig,
  type ITimetableVisibilitySettings,
  TimetableVisibilitySchema,
  UserRole,
  validateTimetableGridConflicts,
} from '@businessos/shared';
import {
  SubstituteAssignmentModel,
  TeacherSubjectMappingModel,
  TimetableModel,
  TimetableVersionModel,
} from '../../database/models/timetable.model';
import { AuditLogModel } from '../../database/models/audit-log.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { socketServer } from '../../realtime/socket.server';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../common/errors/app-error';
import { TimetableReminderService } from './timetable-reminder.service';

export interface TimetableActorContext {
  tenantId: string;
  userId: string;
  email: string;
  role: UserRole;
}

const ADMIN_ROLES = new Set<UserRole>([UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER]);

export class TimetableService {
  static async createTimetable(ctx: TimetableActorContext, body: unknown) {
    if (!ADMIN_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators or Academic Coordinators can create timetables');
    }

    const parsed = CreateTimetableConfigSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError('Invalid timetable configuration', parsed.error.flatten());
    }

    const data = parsed.data;
    const presetDays: Record<string, { id: string; dayKey: string; label: string }[]> = {
      MON_FRI: [
        { id: 'MON', dayKey: 'MON', label: 'Monday' },
        { id: 'TUE', dayKey: 'TUE', label: 'Tuesday' },
        { id: 'WED', dayKey: 'WED', label: 'Wednesday' },
        { id: 'THU', dayKey: 'THU', label: 'Thursday' },
        { id: 'FRI', dayKey: 'FRI', label: 'Friday' },
      ],
      MON_SAT: [
        { id: 'MON', dayKey: 'MON', label: 'Monday' },
        { id: 'TUE', dayKey: 'TUE', label: 'Tuesday' },
        { id: 'WED', dayKey: 'WED', label: 'Wednesday' },
        { id: 'THU', dayKey: 'THU', label: 'Thursday' },
        { id: 'FRI', dayKey: 'FRI', label: 'Friday' },
        { id: 'SAT', dayKey: 'SAT', label: 'Saturday' },
      ],
      MON_SUN: [
        { id: 'MON', dayKey: 'MON', label: 'Monday' },
        { id: 'TUE', dayKey: 'TUE', label: 'Tuesday' },
        { id: 'WED', dayKey: 'WED', label: 'Wednesday' },
        { id: 'THU', dayKey: 'THU', label: 'Thursday' },
        { id: 'FRI', dayKey: 'FRI', label: 'Friday' },
        { id: 'SAT', dayKey: 'SAT', label: 'Saturday' },
        { id: 'SUN', dayKey: 'SUN', label: 'Sunday' },
      ],
    };

    const days = data.workingDaysPreset === 'CUSTOM' && data.customDays?.length
      ? data.customDays.map((d) => ({ id: d.toUpperCase().slice(0, 3), dayKey: d.toUpperCase().slice(0, 3), label: d }))
      : (presetDays[data.workingDaysPreset] || presetDays.MON_SAT);

    const columns: ITimetableColumnConfig[] = days.map((d) => ({
      ...d,
      columnType: d.dayKey === 'SUN' || d.dayKey === 'SAT' ? 'WEEKEND' : 'WORKING_DAY',
      widthPx: 190,
    }));

    const rows: ITimetableRowConfig[] = [
      { id: 'row-1', label: 'Period 1', periodNumber: 1, rowType: 'TEACHING_PERIOD', startTime: '09:00', endTime: '09:45' },
      { id: 'row-2', label: 'Period 2', periodNumber: 2, rowType: 'TEACHING_PERIOD', startTime: '09:45', endTime: '10:30' },
      { id: 'row-brk', label: 'Morning Break', rowType: 'BREAK', startTime: '10:30', endTime: '10:45' },
      { id: 'row-3', label: 'Period 3', periodNumber: 3, rowType: 'TEACHING_PERIOD', startTime: '10:45', endTime: '11:30' },
      { id: 'row-4', label: 'Period 4', periodNumber: 4, rowType: 'TEACHING_PERIOD', startTime: '11:30', endTime: '12:15' },
    ];

    const doc = await TimetableModel.create({
      tenantId: ctx.tenantId,
      name: data.name,
      academicYear: data.academicYear,
      admissionSession: data.admissionSession,
      stream: data.stream,
      classId: data.classId,
      className: data.className,
      sectionId: data.sectionId,
      semester: data.semester,
      timetableType: data.timetableType,
      workingDaysPreset: data.workingDaysPreset,
      effectiveStartDate: data.effectiveStartDate,
      effectiveEndDate: data.effectiveEndDate,
      defaultPeriodDurationMin: data.defaultPeriodDurationMin,
      defaultRoomId: data.defaultRoomId,
      status: 'DRAFT',
      version: 1,
      versionLock: 1,
      rows,
      columns,
      cells: {},
      createdBy: ctx.email,
      updatedBy: ctx.email,
    });

    await AuditLogModel.create({
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      userEmail: ctx.email,
      action: 'CREATE_TIMETABLE',
      module: 'TIMETABLE',
      resourceId: doc._id.toString(),
      metadata: { name: data.name, classId: data.classId, sectionId: data.sectionId },
    });

    return doc;
  }

  /**
   * Updates grid structure & cells with Optimistic Concurrency Control (`expectedVersionLock`).
   */
  static async saveDraftGrid(
    ctx: TimetableActorContext,
    timetableId: string,
    payload: {
      expectedVersionLock: number;
      rows?: ITimetableRowConfig[];
      columns?: ITimetableColumnConfig[];
      cells?: Record<string, ITimetableCellAssignment>;
      teachers?: IAcademicTeacherRef[];
    }
  ) {
    if (!ADMIN_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators or Academic Coordinators can modify timetables');
    }

    const doc = await TimetableModel.findOne({ _id: timetableId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!doc) throw new NotFoundError('Timetable not found');

    if (payload.expectedVersionLock !== undefined && doc.versionLock !== payload.expectedVersionLock) {
      throw new ConflictError(
        `Concurrent modification detected (expected lock v${payload.expectedVersionLock}, active lock v${doc.versionLock}). Reload latest timetable before saving.`
      );
    }

    if (payload.rows) doc.rows = payload.rows;
    if (payload.columns) doc.columns = payload.columns;
    if (payload.cells) doc.cells = payload.cells;
    doc.versionLock += 1;
    doc.updatedBy = ctx.email;
    await doc.save();

    return doc;
  }

  static async validateConflicts(
    ctx: TimetableActorContext,
    timetableId: string,
    teachers: IAcademicTeacherRef[] = []
  ) {
    const doc = await TimetableModel.findOne({ _id: timetableId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!doc) throw new NotFoundError('Timetable not found');

    const [allDocs, mappings, settings] = await Promise.all([
      TimetableModel.find({ tenantId: ctx.tenantId }).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
      TeacherSubjectMappingModel.find({ tenantId: ctx.tenantId, active: true }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      TimetableReminderService.getOrCreateSettings(ctx.tenantId),
    ]);

    const toDomain = (d: any): ITimetable => ({ ...(d.toObject() as any), id: d._id.toString(), tenantId: ctx.tenantId });
    return validateTimetableGridConflicts({
      timetable: toDomain(doc),
      otherTimetables: allDocs.map(toDomain),
      teachers,
      mappings: mappings.map((m) => ({ ...(m.toObject() as unknown as ITeacherSubjectMapping), id: m._id.toString() })),
      requireTeacherSubjectMapping: settings.general.requireTeacherSubjectMapping,
      allowOverlappingPeriods: settings.general.allowOverlappingPeriods,
    });
  }

  static async submitForReview(ctx: TimetableActorContext, timetableId: string) {
    if (!ADMIN_ROLES.has(ctx.role)) throw new ForbiddenError('Insufficient permission to submit for review');
    const doc = await TimetableModel.findOne({ _id: timetableId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!doc) throw new NotFoundError('Timetable not found');
    doc.status = 'UNDER_REVIEW';
    doc.reviewedBy = ctx.email;
    doc.versionLock += 1;
    await doc.save();
    return doc;
  }

  static async approveTimetable(ctx: TimetableActorContext, timetableId: string) {
    if (ctx.role !== UserRole.TENANT_OWNER && ctx.role !== UserRole.TENANT_ADMIN) {
      throw new ForbiddenError('Only Principal / College Admin can approve timetables');
    }
    const doc = await TimetableModel.findOne({ _id: timetableId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!doc) throw new NotFoundError('Timetable not found');
    doc.status = 'APPROVED';
    doc.approvedBy = ctx.email;
    doc.versionLock += 1;
    await doc.save();
    return doc;
  }

  static async publishTimetable(
    ctx: TimetableActorContext,
    timetableId: string,
    changeSummary = 'Published timetable revision'
  ) {
    if (!ADMIN_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators can publish timetables');
    }

    const settings = await TimetableReminderService.getOrCreateSettings(ctx.tenantId);
    const doc = await TimetableModel.findOne({ _id: timetableId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!doc) throw new NotFoundError('Timetable not found');

    if (
      settings.general.requirePrincipalApprovalToPublish &&
      doc.status !== 'APPROVED' &&
      doc.status !== 'PUBLISHED' &&
      ctx.role !== UserRole.TENANT_OWNER &&
      ctx.role !== UserRole.TENANT_ADMIN
    ) {
      throw new ForbiddenError('Principal approval is required before publication');
    }

    const conflictCheck = await this.validateConflicts(ctx, timetableId, []);
    if (!conflictCheck.isPublishReady) {
      throw new ConflictError('Cannot publish timetable while unresolved ERROR conflicts exist', conflictCheck.conflicts);
    }

    const nextVersion = doc.status === 'PUBLISHED' ? doc.version + 1 : doc.version;
    const nowIso = new Date().toISOString();

    doc.status = 'PUBLISHED';
    doc.version = nextVersion;
    doc.publishedBy = ctx.email;
    doc.publishedAt = nowIso;
    doc.versionLock += 1;
    await doc.save();

    await TimetableVersionModel.create({
      tenantId: ctx.tenantId,
      timetableId: doc._id.toString(),
      version: nextVersion,
      statusAtSnapshot: 'PUBLISHED',
      publishedBy: ctx.email,
      publishedAt: nowIso,
      changeSummary,
      rows: doc.rows,
      columns: doc.columns,
      cells: doc.cells,
    });

    await AuditLogModel.create({
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      userEmail: ctx.email,
      action: 'PUBLISH_TIMETABLE',
      module: 'TIMETABLE_PUBLICATION',
      resourceId: doc._id.toString(),
      metadata: { version: nextVersion, changeSummary },
    });

    await OutboxService.recordEvent({
      tenantId: ctx.tenantId,
      eventType: 'TIMETABLE_PUBLISHED',
      routingKey: 'timetable.published',
      payload: {
        timetableId: doc._id.toString(),
        name: doc.name,
        version: nextVersion,
        publishedBy: ctx.email,
      },
    });

    socketServer.emitToTenant(ctx.tenantId, 'timetable:published', {
      timetableId: doc._id.toString(),
      version: nextVersion,
    });

    await TimetableReminderService.recomputePendingJobsForTenant(ctx.tenantId, doc._id.toString());
    return doc;
  }

  static async restoreVersion(ctx: TimetableActorContext, timetableId: string, versionNumber: number) {
    if (!ADMIN_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators can restore previous timetable versions');
    }

    const snap = await TimetableVersionModel.findOne({
      tenantId: ctx.tenantId,
      timetableId,
      version: versionNumber,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    if (!snap) throw new NotFoundError(`Version v${versionNumber} snapshot not found`);

    const doc = await TimetableModel.findOne({ _id: timetableId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!doc) throw new NotFoundError('Timetable not found');

    doc.rows = snap.rows;
    doc.columns = snap.columns;
    doc.cells = snap.cells;
    await doc.save();

    return this.publishTimetable(ctx, timetableId, `Restored from snapshot v${versionNumber}`);
  }

  /**
   * API-LEVEL VISIBILITY AUTHORIZATION GUARD
   * Enforces OWN_ONLY / COMPLETE_COLLEGE / OWN_PLUS_AUTHORIZED_CLASSES and Student isolation at backend layer.
   */
  static async getVisibleScheduleForUser(
    ctx: TimetableActorContext,
    query: { requestedTeacherId?: string; requestedClassId?: string; studentClassId?: string; studentSectionId?: string }
  ) {
    const [allDocs, settings, substitutes] = await Promise.all([
      TimetableModel.find({ tenantId: ctx.tenantId }).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
      TimetableReminderService.getOrCreateSettings(ctx.tenantId),
      SubstituteAssignmentModel.find({ tenantId: ctx.tenantId, status: 'APPROVED' }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
    ]);

    const roleKind = ADMIN_ROLES.has(ctx.role)
      ? 'ADMIN'
      : ctx.role === UserRole.CUSTOMER
      ? 'STUDENT'
      : 'TEACHER';

    const result = filterVisibleTimetablesForViewer({
      timetables: allDocs.map((d) => ({ ...(d.toObject() as any), id: d._id.toString(), tenantId: ctx.tenantId })),
      visibility: settings.visibility,
      substitutes: substitutes.map((s) => ({ ...(s.toObject() as unknown as ISubstituteAssignment), id: s._id.toString() })),
      viewer: {
        role: roleKind,
        teacherId: ctx.userId,
        studentClassId: query.studentClassId,
        studentSectionId: query.studentSectionId,
        requestedTeacherId: query.requestedTeacherId,
        requestedClassId: query.requestedClassId,
      },
    });

    if (!result.allowed) {
      throw new ForbiddenError(result.error || 'Access denied by administrator timetable visibility settings');
    }

    return {
      visibilityPolicy: settings.visibility,
      timetables: result.timetables,
      periods: result.periods,
    };
  }

  static async updateVisibilitySettings(ctx: TimetableActorContext, body: unknown) {
    if (ctx.role !== UserRole.TENANT_OWNER && ctx.role !== UserRole.TENANT_ADMIN) {
      throw new ForbiddenError('Only Administrators can alter timetable visibility settings');
    }
    const parsed = TimetableVisibilitySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError('Invalid visibility settings', parsed.error.flatten());
    }
    const settings = await TimetableReminderService.getOrCreateSettings(ctx.tenantId);
    settings.visibility = parsed.data as ITimetableVisibilitySettings;
    settings.updatedBy = ctx.email;
    await settings.save();

    await AuditLogModel.create({
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      userEmail: ctx.email,
      action: 'UPDATE_TIMETABLE_VISIBILITY',
      module: 'TIMETABLE_VISIBILITY',
      resourceId: settings._id.toString(),
      metadata: { mode: parsed.data.mode },
    });

    return settings.visibility;
  }

  static async upsertTeacherMapping(ctx: TimetableActorContext, mapping: Omit<ITeacherSubjectMapping, 'id'>) {
    if (!ADMIN_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators can configure teacher-subject mappings');
    }
    const created = await TeacherSubjectMappingModel.create({ ...mapping, tenantId: ctx.tenantId });
    return created;
  }

  static async assignSubstitute(
    ctx: TimetableActorContext,
    input: Omit<ISubstituteAssignment, 'id' | 'status' | 'assignedBy' | 'createdAt'>
  ) {
    if (!ADMIN_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators can assign substitute teachers');
    }

    const sub = await SubstituteAssignmentModel.create({
      ...input,
      tenantId: ctx.tenantId,
      status: 'APPROVED',
      assignedBy: ctx.email,
    });

    await AuditLogModel.create({
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      userEmail: ctx.email,
      action: 'ASSIGN_SUBSTITUTE',
      module: 'TIMETABLE_SUBSTITUTE',
      resourceId: sub._id.toString(),
      metadata: { originalTeacherId: input.originalTeacherId, substituteTeacherId: input.substituteTeacherId, date: input.date },
    });

    await TimetableReminderService.recomputePendingJobsForTenant(ctx.tenantId, input.timetableId);
    return sub;
  }
}
