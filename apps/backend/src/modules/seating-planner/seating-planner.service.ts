import {
  canDeletePhysicalRoom,
  CreatePhysicalRoomSchema,
  filterStudentOwnSeating,
  generatePhysicalSeatingPlan,
  type IExamStudentCandidate,
  type IPhysicalExaminationRoom,
  type ISeatingPlan,
  type ISeatingPlannerSettings,
  type ISeatingSlipPrintTemplate,
  type ISeparationRulesConfig,
  type IStudentPhysicalSeatAllocation,
  type PhysicalSeatingStrategy,
  type PrintOrderMode,
  UserRole,
  validateTableCapacityChange,
} from '@businessos/shared';
import {
  PhysicalExamRoomModel,
  SeatingAuditLogModel,
  SeatingPlanModel,
  SeatingPrintHistoryModel,
  SeatingPrintTemplateModel,
  SeatingSettingsModel,
  StudentPhysicalAllocationModel,
} from '../../database/models/seating-planner.model';
import { AuditLogModel } from '../../database/models/audit-log.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../common/errors/app-error';
import type { ExaminationActorContext } from '../examination/examination.service';

const ADMIN_OR_COORD = new Set<UserRole>([UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER]);

function toPlain<T>(doc: any, tenantId?: string): T {
  const obj = typeof doc?.toObject === 'function' ? doc.toObject() : { ...doc };
  return {
    ...obj,
    id: obj._id ? obj._id.toString() : obj.id,
    ...(tenantId ? { tenantId } : {}),
  } as T;
}

export class SeatingPlannerService {
  static async getOrCreateSettings(tenantId: string): Promise<ISeatingPlannerSettings> {
    let doc = await SeatingSettingsModel.findOne({ tenantId }).setOptions({ tenantContext: { tenantId } });
    if (!doc) {
      doc = await SeatingSettingsModel.create({ tenantId });
    }
    return toPlain<ISeatingPlannerSettings>(doc);
  }

  static async updateSettings(ctx: ExaminationActorContext, patch: Partial<ISeatingPlannerSettings>) {
    if (!ADMIN_OR_COORD.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators can update Seating Settings');
    }
    await this.getOrCreateSettings(ctx.tenantId);
    const updated = await SeatingSettingsModel.findOneAndUpdate(
      { tenantId: ctx.tenantId },
      { $set: patch },
      { new: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    return toPlain<ISeatingPlannerSettings>(updated);
  }

  // ==========================================
  // 1. PHYSICAL ROOMS, TABLES & LAYOUT DESIGNER
  // ==========================================

  static async listRooms(tenantId: string) {
    const docs = await PhysicalExamRoomModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => toPlain<IPhysicalExaminationRoom>(d, tenantId));
  }

  static async upsertRoom(ctx: ExaminationActorContext, payload: Partial<IPhysicalExaminationRoom> & { id?: string }) {
    if (!ADMIN_OR_COORD.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators can manage examination rooms and layouts');
    }
    if (!payload.id) {
      const parsed = CreatePhysicalRoomSchema.safeParse(payload);
      if (!parsed.success) throw new ValidationError('Invalid examination room fields', parsed.error.flatten());
    }

    if (payload.id && /^[a-f0-9]{24}$/i.test(payload.id)) {
      const existing = await PhysicalExamRoomModel.findOne({ _id: payload.id, tenantId: ctx.tenantId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      });
      if (!existing) throw new NotFoundError('Physical examination room not found');

      // Guard against shrinking table capacity while active draft/confirmed allocations sit beyond new count
      if (Array.isArray(payload.tables)) {
        const activeAllocs = await StudentPhysicalAllocationModel.find({
          tenantId: ctx.tenantId,
          roomId: payload.id,
        }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
        const plainAllocs = activeAllocs.map((a) => toPlain<IStudentPhysicalSeatAllocation>(a));
        for (const t of payload.tables) {
          const check = validateTableCapacityChange(t.id, t.seatCount, plainAllocs);
          if (!check.allowed) {
            throw new ConflictError(check.reason || 'Table capacity reduction blocked', check.affectedStudents);
          }
        }
      }

      const prevVersion = existing.layoutVersion || 1;
      const updated = await PhysicalExamRoomModel.findOneAndUpdate(
        { _id: payload.id, tenantId: ctx.tenantId },
        {
          $set: {
            ...payload,
            layoutVersion: prevVersion + 1,
            updatedAt: new Date().toISOString(),
          },
        },
        { new: true }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

      await SeatingAuditLogModel.create({
        tenantId: ctx.tenantId,
        roomId: payload.id,
        action: payload.tables ? 'LAYOUT_SAVED' : 'ROOM_UPDATED',
        actor: ctx.email,
        timestamp: new Date().toISOString(),
        previousState: `v${prevVersion} (${existing.tables?.length || 0} tables)`,
        newState: `v${prevVersion + 1} (${payload.tables?.length || existing.tables?.length || 0} tables)`,
      });

      return toPlain<IPhysicalExaminationRoom>(updated, ctx.tenantId);
    }

    const created = await PhysicalExamRoomModel.create({
      ...payload,
      tenantId: ctx.tenantId,
      layoutVersion: 1,
      updatedAt: new Date().toISOString(),
    });

    await SeatingAuditLogModel.create({
      tenantId: ctx.tenantId,
      roomId: created._id.toString(),
      action: 'ROOM_CREATED',
      actor: ctx.email,
      timestamp: new Date().toISOString(),
      newState: `${created.roomNumber} (${created.name})`,
    });

    return toPlain<IPhysicalExaminationRoom>(created, ctx.tenantId);
  }

  static async deleteRoom(ctx: ExaminationActorContext, roomId: string) {
    if (!ADMIN_OR_COORD.has(ctx.role)) throw new ForbiddenError('Only Administrators can delete examination rooms');
    const plansDocs = await SeatingPlanModel.find({ tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    const check = canDeletePhysicalRoom(
      roomId,
      plansDocs.map((d) => toPlain<ISeatingPlan>(d, ctx.tenantId))
    );
    if (!check.allowed) {
      throw new ConflictError(check.reason || 'Room cannot be deleted while referenced by confirmed seating plans');
    }

    const res = await PhysicalExamRoomModel.deleteOne({ _id: roomId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (res.deletedCount === 0) throw new NotFoundError('Physical examination room not found');

    await SeatingAuditLogModel.create({
      tenantId: ctx.tenantId,
      roomId,
      action: 'ROOM_DELETED',
      actor: ctx.email,
      timestamp: new Date().toISOString(),
    });
    return { deleted: true, roomId };
  }

  // ==========================================
  // 2. SEATING PLANS, GENERATION & MANUAL EDITS
  // ==========================================

  static async listPlans(ctx: ExaminationActorContext) {
    const query: Record<string, any> = { tenantId: ctx.tenantId };
    if (ctx.role === UserRole.CUSTOMER) {
      query.status = 'PUBLISHED';
    }
    const docs = await SeatingPlanModel.find(query).sort({ createdAt: -1 }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    return docs.map((d) => toPlain<ISeatingPlan>(d, ctx.tenantId));
  }

  static async generatePlan(
    ctx: ExaminationActorContext,
    payload: {
      planId?: string;
      title: string;
      academicYear: string;
      examId: string;
      examName: string;
      examDate: string;
      session: string;
      subjectOrGroup: string;
      applicableStreams: string[];
      applicableClassIds: string[];
      applicableSections: string[];
      selectedRoomIds: string[];
      strategy: PhysicalSeatingStrategy;
      separationRules: ISeparationRulesConfig;
      candidates: IExamStudentCandidate[];
      preserveManualConfirmed?: boolean;
    }
  ) {
    if (!ADMIN_OR_COORD.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators or Academic Coordinators can generate seating plans');
    }

    const roomDocs = await PhysicalExamRoomModel.find({
      tenantId: ctx.tenantId,
      _id: { $in: payload.selectedRoomIds },
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    const rooms = roomDocs.map((d) => toPlain<IPhysicalExaminationRoom>(d, ctx.tenantId));
    const planId = payload.planId && /^[a-f0-9]{24}$/i.test(payload.planId) ? payload.planId : undefined;

    const existingAllocsDocs = planId
      ? await StudentPhysicalAllocationModel.find({ tenantId: ctx.tenantId, seatingPlanId: planId }).setOptions({
          tenantContext: { tenantId: ctx.tenantId },
        })
      : [];

    const existingConfirmed = payload.preserveManualConfirmed
      ? existingAllocsDocs.map((d) => toPlain<IStudentPhysicalSeatAllocation>(d)).filter((a) => a.allocationStatus === 'CONFIRMED_MANUAL')
      : [];

    const tempPlanId = planId || `TMP-${Date.now()}`;
    const result = generatePhysicalSeatingPlan({
      seatingPlanId: tempPlanId,
      examId: payload.examId,
      examName: payload.examName,
      examDate: payload.examDate,
      session: payload.session,
      subjectOrGroup: payload.subjectOrGroup,
      candidates: payload.candidates,
      rooms,
      strategy: payload.strategy,
      separationRules: payload.separationRules,
      existingConfirmedAllocations: existingConfirmed,
    });

    const planDoc = planId
      ? await SeatingPlanModel.findOneAndUpdate(
          { _id: planId, tenantId: ctx.tenantId },
          {
            $set: {
              title: payload.title,
              selectedRoomIds: payload.selectedRoomIds,
              strategy: payload.strategy,
              separationRules: payload.separationRules,
              roomLayoutSnapshots: result.roomSnapshots,
              unallocatedStudentIds: result.unallocatedStudents.map((s) => s.id),
              eligibleStudentIds: payload.candidates.map((c) => c.id),
              status: 'PREVIEW',
            },
          },
          { new: true }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } })
      : await SeatingPlanModel.create({
          tenantId: ctx.tenantId,
          title: payload.title,
          academicYear: payload.academicYear,
          examId: payload.examId,
          examName: payload.examName,
          examDate: payload.examDate,
          session: payload.session,
          subjectOrGroup: payload.subjectOrGroup,
          applicableStreams: payload.applicableStreams,
          applicableClassIds: payload.applicableClassIds,
          applicableSections: payload.applicableSections,
          eligibleStudentIds: payload.candidates.map((c) => c.id),
          selectedRoomIds: payload.selectedRoomIds,
          strategy: payload.strategy,
          separationRules: payload.separationRules,
          status: 'PREVIEW',
          roomLayoutSnapshots: result.roomSnapshots,
          unallocatedStudentIds: result.unallocatedStudents.map((s) => s.id),
          createdBy: ctx.email,
        });

    const savedPlanId = planDoc!._id.toString();

    await StudentPhysicalAllocationModel.deleteMany({
      tenantId: ctx.tenantId,
      seatingPlanId: savedPlanId,
      ...(payload.preserveManualConfirmed ? { allocationStatus: { $ne: 'CONFIRMED_MANUAL' } } : {}),
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    const toInsert = result.allocations
      .filter((a) => !payload.preserveManualConfirmed || a.allocationStatus !== 'CONFIRMED_MANUAL')
      .map((a) => ({
        ...a,
        seatingPlanId: savedPlanId,
        tenantId: ctx.tenantId,
      }));
    if (toInsert.length > 0) {
      await StudentPhysicalAllocationModel.insertMany(toInsert as any);
    }

    await SeatingAuditLogModel.create({
      tenantId: ctx.tenantId,
      seatingPlanId: savedPlanId,
      action: 'SEATING_GENERATED',
      actor: ctx.email,
      timestamp: new Date().toISOString(),
      newState: `${result.allocations.length}/${payload.candidates.length} seated (${result.shortfallCount} unallocated)`,
    });

    return {
      plan: toPlain<ISeatingPlan>(planDoc, ctx.tenantId),
      ...result,
      allocations: result.allocations.map((a) => ({ ...a, seatingPlanId: savedPlanId })),
    };
  }

  static async listPlanAllocations(ctx: ExaminationActorContext, seatingPlanId: string) {
    const [planDoc, allocDocs, settings] = await Promise.all([
      SeatingPlanModel.findOne({ _id: seatingPlanId, tenantId: ctx.tenantId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      StudentPhysicalAllocationModel.find({ tenantId: ctx.tenantId, seatingPlanId })
        .sort({ physicalSortKey: 1 })
        .setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
      this.getOrCreateSettings(ctx.tenantId),
    ]);
    if (!planDoc) throw new NotFoundError('Seating plan not found');

    const viewerRole = ADMIN_OR_COORD.has(ctx.role)
      ? 'ADMIN'
      : ctx.linkedChildIds?.length
      ? 'PARENT'
      : 'STUDENT';

    const check = filterStudentOwnSeating({
      plan: toPlain<ISeatingPlan>(planDoc, ctx.tenantId),
      allocations: allocDocs.map((d) => toPlain<IStudentPhysicalSeatAllocation>(d)),
      viewerRole,
      studentId: ctx.studentId || ctx.userId,
      linkedChildIds: ctx.linkedChildIds || [],
      allowStudentsViewFullList: settings.allowStudentsViewFullSeatingList,
    });
    if (!check.allowed) throw new ForbiddenError(check.error || 'Access denied');
    return check.allocations;
  }

  static async approveOrPublishPlan(
    ctx: ExaminationActorContext,
    seatingPlanId: string,
    targetStatus: 'APPROVED' | 'PUBLISHED'
  ) {
    if (!ADMIN_OR_COORD.has(ctx.role)) throw new ForbiddenError('Only Principal or Administrators can approve/publish seating plans');
    const doc = await SeatingPlanModel.findOne({ _id: seatingPlanId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!doc) throw new NotFoundError('Seating plan not found');

    if (doc.unallocatedStudentIds.length > 0 && targetStatus === 'PUBLISHED') {
      throw new ConflictError(
        `Cannot publish seating plan while ${doc.unallocatedStudentIds.length} selected students remain unallocated.`
      );
    }

    const nowIso = new Date().toISOString();
    doc.status = targetStatus;
    if (targetStatus === 'APPROVED') doc.approvedBy = ctx.email;
    if (targetStatus === 'PUBLISHED') {
      doc.publishedBy = ctx.email;
      doc.publishedAt = nowIso;
    }
    await doc.save();

    await SeatingAuditLogModel.create({
      tenantId: ctx.tenantId,
      seatingPlanId,
      action: targetStatus === 'APPROVED' ? 'PLAN_APPROVED' : 'PLAN_PUBLISHED',
      actor: ctx.email,
      timestamp: nowIso,
      newState: targetStatus,
    });

    await AuditLogModel.create({
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      userEmail: ctx.email,
      action: `SEATING_PLAN_${targetStatus}`,
      module: 'EXAMINATION_SEATING_PLANNER',
      resourceId: seatingPlanId,
      metadata: { examId: doc.examId, title: doc.title },
    });

    if (targetStatus === 'PUBLISHED') {
      await OutboxService.recordEvent({
        tenantId: ctx.tenantId,
        eventType: 'EXAM_SEATING_PLAN_PUBLISHED',
        routingKey: 'examination.seating.published',
        payload: { seatingPlanId, examId: doc.examId, title: doc.title },
      });
    }

    return toPlain<ISeatingPlan>(doc, ctx.tenantId);
  }

  static async recordPrintActivity(
    ctx: ExaminationActorContext,
    payload: {
      seatingPlanId: string;
      templateId: string;
      printOrder: PrintOrderMode;
      scope: string;
      slipsCount: number;
      isReprint?: boolean;
    }
  ) {
    const entry = await SeatingPrintHistoryModel.create({
      ...payload,
      tenantId: ctx.tenantId,
      isReprint: Boolean(payload.isReprint),
      printedBy: ctx.email,
      printedAt: new Date().toISOString(),
    });
    await SeatingAuditLogModel.create({
      tenantId: ctx.tenantId,
      seatingPlanId: payload.seatingPlanId,
      action: payload.isReprint ? 'SLIP_REPRINTED' : 'SLIP_PRINTED',
      actor: ctx.email,
      timestamp: new Date().toISOString(),
      newState: `${payload.slipsCount} slips (${payload.printOrder}) — ${payload.scope}`,
    });
    return toPlain(entry);
  }

  static async listPrintTemplates(tenantId: string) {
    const docs = await SeatingPrintTemplateModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => toPlain<ISeatingSlipPrintTemplate>(d));
  }

  static async upsertPrintTemplate(ctx: ExaminationActorContext, payload: Partial<ISeatingSlipPrintTemplate> & { id?: string }) {
    if (!ADMIN_OR_COORD.has(ctx.role)) throw new ForbiddenError('Only Administrators can edit slip templates');
    if (payload.id && /^[a-f0-9]{24}$/i.test(payload.id)) {
      const updated = await SeatingPrintTemplateModel.findOneAndUpdate(
        { _id: payload.id, tenantId: ctx.tenantId },
        { $set: payload },
        { new: true }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
      if (!updated) throw new NotFoundError('Print template not found');
      return toPlain<ISeatingSlipPrintTemplate>(updated);
    }
    const created = await SeatingPrintTemplateModel.create({ ...payload, tenantId: ctx.tenantId });
    return toPlain<ISeatingSlipPrintTemplate>(created);
  }
}
