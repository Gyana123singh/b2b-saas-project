import crypto from 'crypto';
import {
  assertTeacherSubjectPermission,
  calculateClassResultSheet,
  CreateExaminationSchema,
  filterResultsForStudentOrParent,
  generateSeatingAllocations,
  type IAssessmentComponentConfig,
  type ICalculationPolicy,
  type IExamStudentCandidate,
  type IExamination,
  type IExaminationRoom,
  type IExaminationSettings,
  type IExamSubjectConfig,
  type IGradingScheme,
  type IInvigilatorAssignment,
  type IMarksEntry,
  type ISeatingAllocation,
  type IStudentExaminationResult,
  type MarksApprovalStatus,
  type MarksCellStatus,
  type SeatingStrategy,
  UserRole,
  validateExamScheduleAndInvigilation,
  validateGradingRanges,
} from '@businessos/shared';
import {
  CalculationPolicyModel,
  ExaminationAttendanceModel,
  ExaminationModel,
  ExaminationResultModel,
  ExaminationRoomModel,
  ExaminationSettingsModel,
  ExaminationTypeModel,
  GradingSchemeModel,
  InvigilatorAssignmentModel,
  MarksCorrectionLogModel,
  MarksEntryModel,
  SeatingAllocationModel,
} from '../../database/models/examination.model';
import { GeneratedReportCardModel } from '../../database/models/generated-report-card.model';
import { ReportCardTemplateModel } from '../../database/models/report-card-template.model';
import { AuditLogModel } from '../../database/models/audit-log.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../common/errors/app-error';

export interface ExaminationActorContext {
  tenantId: string;
  userId: string;
  email: string;
  role: UserRole;
  teacherId?: string;
  studentId?: string;
  linkedChildIds?: string[];
}

const ADMIN_OR_COORD = new Set<UserRole>([UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER]);

function toPlain<T>(doc: any, tenantId?: string): T {
  const obj = typeof doc?.toObject === 'function' ? doc.toObject() : { ...doc };
  return {
    ...obj,
    id: obj._id ? obj._id.toString() : obj.id,
    ...(tenantId ? { tenantId } : {}),
  } as T;
}

function mapRoleForEngine(role: UserRole): 'ADMIN' | 'PRINCIPAL' | 'COORDINATOR' | 'TEACHER' | 'STUDENT' {
  if (role === UserRole.TENANT_OWNER) return 'PRINCIPAL';
  if (role === UserRole.TENANT_ADMIN) return 'ADMIN';
  if (role === UserRole.MANAGER) return 'COORDINATOR';
  if (role === UserRole.EMPLOYEE) return 'TEACHER';
  return 'STUDENT';
}

export class ExaminationService {
  // ==========================================
  // 1. SETTINGS, GRADING SCHEMES & POLICIES
  // ==========================================

  static async getOrCreateSettings(tenantId: string): Promise<IExaminationSettings> {
    let doc = await ExaminationSettingsModel.findOne({ tenantId }).setOptions({ tenantContext: { tenantId } });
    if (!doc) {
      doc = await ExaminationSettingsModel.create({
        tenantId,
        academicYear: '2026-27',
        defaultDurationMin: 180,
        timeFormat: '24H',
        timezone: 'Asia/Kolkata',
        allowDecimalMarks: true,
        seatLabelFormat: 'R{row}-C{col}-S{seat}',
        allowMixedClassSeating: true,
        maxInvigilationDutiesPerDay: 2,
        allowSubjectTeacherInvigilateOwnSubject: false,
        requireMarksApprovalBeforeResult: true,
        requirePrincipalApprovalToPublish: true,
        showRankOnReportCard: true,
        defaultReportCardTemplateId: 'rc-tpl-college-std',
        subjectTeacherPermissions: {},
      });
    }
    return toPlain<IExaminationSettings>(doc);
  }

  static async updateSettings(ctx: ExaminationActorContext, patch: Partial<IExaminationSettings>) {
    if (!ADMIN_OR_COORD.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators or Academic Coordinators can modify examination settings');
    }
    await this.getOrCreateSettings(ctx.tenantId);
    const updated = await ExaminationSettingsModel.findOneAndUpdate(
      { tenantId: ctx.tenantId },
      { $set: patch },
      { new: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await AuditLogModel.create({
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      userEmail: ctx.email,
      action: 'UPDATE_EXAM_SETTINGS',
      module: 'EXAMINATION_SETTINGS',
      resourceId: updated?._id?.toString(),
      metadata: { updatedKeys: Object.keys(patch) },
    });

    return toPlain<IExaminationSettings>(updated);
  }

  static async listGradingSchemes(tenantId: string) {
    const docs = await GradingSchemeModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => toPlain<IGradingScheme>(d));
  }

  static async upsertGradingScheme(ctx: ExaminationActorContext, payload: Partial<IGradingScheme> & { id?: string }) {
    if (!ADMIN_OR_COORD.has(ctx.role)) throw new ForbiddenError('Insufficient permission to configure grading schemes');
    const ranges = payload.ranges || [];
    const check = validateGradingRanges(ranges);
    if (!check.valid) {
      throw new ValidationError('Grading scheme contains invalid or overlapping ranges', { errors: check.errors });
    }

    if (payload.id && /^[a-f0-9]{24}$/i.test(payload.id)) {
      const updated = await GradingSchemeModel.findOneAndUpdate(
        { _id: payload.id, tenantId: ctx.tenantId },
        { $set: payload },
        { new: true }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
      if (!updated) throw new NotFoundError('Grading scheme not found');
      return toPlain<IGradingScheme>(updated);
    }

    const created = await GradingSchemeModel.create({ ...payload, tenantId: ctx.tenantId });
    return toPlain<IGradingScheme>(created);
  }

  static async listCalculationPolicies(tenantId: string) {
    const docs = await CalculationPolicyModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => toPlain<ICalculationPolicy>(d));
  }

  static async upsertCalculationPolicy(
    ctx: ExaminationActorContext,
    payload: Partial<ICalculationPolicy> & { id?: string }
  ) {
    if (!ADMIN_OR_COORD.has(ctx.role)) {
      throw new ForbiddenError('Insufficient permission to configure calculation policies');
    }
    if (payload.id && /^[a-f0-9]{24}$/i.test(payload.id)) {
      const updated = await CalculationPolicyModel.findOneAndUpdate(
        { _id: payload.id, tenantId: ctx.tenantId },
        { $set: payload },
        { new: true }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
      if (!updated) throw new NotFoundError('Calculation policy not found');
      return toPlain<ICalculationPolicy>(updated);
    }
    const created = await CalculationPolicyModel.create({ ...payload, tenantId: ctx.tenantId });
    return toPlain<ICalculationPolicy>(created);
  }

  // ==========================================
  // 2. EXAMINATION TYPES & EXAM LIFECYCLE
  // ==========================================

  static async listExamTypes(tenantId: string) {
    const docs = await ExaminationTypeModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => toPlain(d));
  }

  static async createExamType(ctx: ExaminationActorContext, payload: Record<string, any>) {
    if (!ADMIN_OR_COORD.has(ctx.role)) throw new ForbiddenError('Only Administrators can create examination types');
    const created = await ExaminationTypeModel.create({ ...payload, tenantId: ctx.tenantId });
    return toPlain(created);
  }

  static async listExaminations(ctx: ExaminationActorContext) {
    const docs = await ExaminationModel.find({ tenantId: ctx.tenantId })
      .sort({ startDate: -1 })
      .setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    const all = docs.map((d) => toPlain<IExamination>(d, ctx.tenantId));
    if (ADMIN_OR_COORD.has(ctx.role)) return all;

    if (ctx.role === UserRole.CUSTOMER) {
      return all.filter(
        (ex) => ex.status !== 'DRAFT' && ex.timetableStatus === 'PUBLISHED'
      );
    }

    // Teacher sees non-draft exams + exams they have assigned subjects on
    return all.filter(
      (ex) =>
        ex.status !== 'DRAFT' ||
        (ctx.teacherId && ex.subjects.some((s) => s.teacherId === ctx.teacherId))
    );
  }

  static async createExamination(ctx: ExaminationActorContext, body: Record<string, any>) {
    if (!ADMIN_OR_COORD.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators or Academic Coordinators can create examinations');
    }
    const parsed = CreateExaminationSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError('Invalid examination creation payload', parsed.error.flatten());
    }

    const existingCode = await ExaminationModel.findOne({
      tenantId: ctx.tenantId,
      code: parsed.data.code,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (existingCode) {
      throw new ConflictError(`Examination code "${parsed.data.code}" already exists.`);
    }

    const doc = await ExaminationModel.create({
      ...parsed.data,
      examTypeName: body.examTypeName || parsed.data.examTypeId,
      category: body.category || 'CUSTOM',
      eligibleStudentIds: Array.isArray(body.eligibleStudentIds) ? body.eligibleStudentIds : [],
      subjects: Array.isArray(body.subjects) ? body.subjects : [],
      gradingSchemeId: body.gradingSchemeId || 'gs-default',
      calculationPolicyId: body.calculationPolicyId || 'pol-default',
      description: body.description || '',
      instructions: body.instructions || '',
      status: 'DRAFT',
      timetableStatus: 'DRAFT',
      resultStatus: 'PENDING',
      createdBy: ctx.email,
      tenantId: ctx.tenantId,
      versionLock: 1,
    });

    await AuditLogModel.create({
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      userEmail: ctx.email,
      action: 'CREATE_EXAMINATION',
      module: 'EXAMINATION',
      resourceId: doc._id.toString(),
      metadata: { name: doc.name, code: doc.code },
    });

    return toPlain<IExamination>(doc, ctx.tenantId);
  }

  static async updateExamTimetable(
    ctx: ExaminationActorContext,
    examId: string,
    subjects: IExamSubjectConfig[],
    expectedVersionLock?: number
  ) {
    if (!ADMIN_OR_COORD.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators or Academic Coordinators can edit exam timetables');
    }
    const doc = await ExaminationModel.findOne({ _id: examId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!doc) throw new NotFoundError('Examination not found');

    if (expectedVersionLock !== undefined && doc.versionLock !== expectedVersionLock) {
      throw new ConflictError('Concurrent modification on examination timetable. Reload latest state.');
    }

    const [invigilators, settings] = await Promise.all([
      InvigilatorAssignmentModel.find({ tenantId: ctx.tenantId, examId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      this.getOrCreateSettings(ctx.tenantId),
    ]);

    const candidateExam: IExamination = {
      ...toPlain<IExamination>(doc, ctx.tenantId),
      subjects,
    };
    const conflictReport = validateExamScheduleAndInvigilation({
      exam: candidateExam,
      invigilators: invigilators.map((d) => toPlain<IInvigilatorAssignment>(d)),
      settings,
    });

    doc.subjects = subjects;
    doc.versionLock += 1;
    await doc.save();

    return {
      examination: toPlain<IExamination>(doc, ctx.tenantId),
      conflicts: conflictReport.conflicts,
    };
  }

  static async publishExamTimetable(ctx: ExaminationActorContext, examId: string) {
    if (!ADMIN_OR_COORD.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators or Academic Coordinators can publish exam timetables');
    }
    const doc = await ExaminationModel.findOne({ _id: examId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!doc) throw new NotFoundError('Examination not found');

    const [invigilators, settings] = await Promise.all([
      InvigilatorAssignmentModel.find({ tenantId: ctx.tenantId, examId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      this.getOrCreateSettings(ctx.tenantId),
    ]);

    const examDomain = toPlain<IExamination>(doc, ctx.tenantId);
    const { conflicts } = validateExamScheduleAndInvigilation({
      exam: examDomain,
      invigilators: invigilators.map((d) => toPlain<IInvigilatorAssignment>(d)),
      settings,
    });

    const blockingErrors = conflicts.filter((c) => c.severity === 'ERROR');
    if (blockingErrors.length > 0) {
      throw new ConflictError('Resolve blocking schedule or invigilation errors before publishing timetable', blockingErrors);
    }

    doc.timetableStatus = 'PUBLISHED';
    if (doc.status === 'DRAFT') doc.status = 'SCHEDULED';
    doc.versionLock += 1;
    await doc.save();

    await OutboxService.recordEvent({
      tenantId: ctx.tenantId,
      eventType: 'EXAM_TIMETABLE_PUBLISHED',
      routingKey: 'examination.timetable.published',
      payload: {
        examId: doc._id.toString(),
        examName: doc.name,
        publishedBy: ctx.email,
      },
    });

    return toPlain<IExamination>(doc, ctx.tenantId);
  }

  // ==========================================
  // 3. EXAM ROOMS & AUTOMATIC SEATING ENGINE
  // ==========================================

  static async listRooms(tenantId: string) {
    const docs = await ExaminationRoomModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => toPlain<IExaminationRoom>(d));
  }

  static async upsertRoom(ctx: ExaminationActorContext, payload: Partial<IExaminationRoom> & { id?: string }) {
    if (!ADMIN_OR_COORD.has(ctx.role)) throw new ForbiddenError('Only Administrators can configure exam rooms');
    const totalCapacity =
      payload.totalCapacity ?? (payload.rows || 1) * (payload.columns || 1) * (payload.seatsPerBench || 1);

    if (payload.id && /^[a-f0-9]{24}$/i.test(payload.id)) {
      const updated = await ExaminationRoomModel.findOneAndUpdate(
        { _id: payload.id, tenantId: ctx.tenantId },
        { $set: { ...payload, totalCapacity, availableSeats: payload.availableSeats ?? totalCapacity } },
        { new: true }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
      if (!updated) throw new NotFoundError('Exam room not found');
      return toPlain<IExaminationRoom>(updated);
    }

    const created = await ExaminationRoomModel.create({
      ...payload,
      totalCapacity,
      availableSeats: payload.availableSeats ?? totalCapacity,
      tenantId: ctx.tenantId,
    });
    return toPlain<IExaminationRoom>(created);
  }

  static async generateSeating(
    ctx: ExaminationActorContext,
    examId: string,
    payload: {
      examDate: string;
      session: string;
      subjectId?: string;
      strategy: SeatingStrategy;
      candidates: IExamStudentCandidate[];
      emptySeatSpacing?: number;
      avoidConsecutiveSameClass?: boolean;
      overwriteExisting?: boolean;
    }
  ) {
    if (!ADMIN_OR_COORD.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators or Coordinators can generate exam seating arrangements');
    }

    const [roomsDocs, existingDocs] = await Promise.all([
      ExaminationRoomModel.find({ tenantId: ctx.tenantId, status: 'ACTIVE' }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      SeatingAllocationModel.find({
        tenantId: ctx.tenantId,
        examId,
        examDate: payload.examDate,
        session: payload.session,
      }).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
    ]);

    if (existingDocs.length > 0 && !payload.overwriteExisting) {
      throw new ConflictError(
        `Existing seating arrangement found for ${payload.examDate} (${payload.session}). Pass overwriteExisting: true to regenerate.`
      );
    }

    const rooms = roomsDocs.map((d) => toPlain<IExaminationRoom>(d));
    const confirmedExisting = payload.overwriteExisting
      ? existingDocs.map((d) => toPlain<ISeatingAllocation>(d)).filter((a) => a.confirmedManual)
      : existingDocs.map((d) => toPlain<ISeatingAllocation>(d));

    const result = generateSeatingAllocations({
      examId,
      examDate: payload.examDate,
      session: payload.session,
      subjectId: payload.subjectId,
      candidates: payload.candidates,
      rooms,
      strategy: payload.strategy,
      emptySeatSpacing: payload.emptySeatSpacing,
      avoidConsecutiveSameClass: payload.avoidConsecutiveSameClass,
      existingConfirmedAllocations: confirmedExisting,
    });

    await SeatingAllocationModel.deleteMany({
      tenantId: ctx.tenantId,
      examId,
      examDate: payload.examDate,
      session: payload.session,
      ...(payload.overwriteExisting ? { confirmedManual: { $ne: true } } : {}),
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    const toInsert = result.allocations
      .filter((a) => !a.confirmedManual)
      .map((a) => ({ ...a, tenantId: ctx.tenantId }));
    if (toInsert.length > 0) {
      await SeatingAllocationModel.insertMany(toInsert);
    }

    await AuditLogModel.create({
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      userEmail: ctx.email,
      action: 'GENERATE_SEATING_ARRANGEMENT',
      module: 'EXAMINATION_SEATING',
      resourceId: examId,
      metadata: {
        examDate: payload.examDate,
        session: payload.session,
        strategy: payload.strategy,
        allocated: result.allocations.length,
        unallocated: result.unallocatedStudents.length,
      },
    });

    return result;
  }

  static async listSeating(ctx: ExaminationActorContext, examId: string) {
    const query: Record<string, any> = { tenantId: ctx.tenantId, examId };
    if (ctx.role === UserRole.CUSTOMER) {
      const allowedIds = ctx.linkedChildIds?.length ? ctx.linkedChildIds : [ctx.studentId || ''];
      query.studentId = { $in: allowedIds };
    }
    const docs = await SeatingAllocationModel.find(query)
      .sort({ roomNumber: 1, rowNum: 1, colNum: 1 })
      .setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    return docs.map((d) => toPlain<ISeatingAllocation>(d));
  }

  static async swapSeating(
    ctx: ExaminationActorContext,
    examId: string,
    allocationAId: string,
    allocationBId: string
  ) {
    if (!ADMIN_OR_COORD.has(ctx.role)) throw new ForbiddenError('Only Administrators can modify seating allocations');
    const [a, b] = await Promise.all([
      SeatingAllocationModel.findOne({ _id: allocationAId, examId, tenantId: ctx.tenantId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      SeatingAllocationModel.findOne({ _id: allocationBId, examId, tenantId: ctx.tenantId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
    ]);
    if (!a || !b) throw new NotFoundError('Seating allocation record not found for swap');

    const aStudent = {
      studentId: a.studentId,
      studentName: a.studentName,
      rollNo: a.rollNo,
      admissionNo: a.admissionNo,
      classId: a.classId,
      className: a.className,
      sectionId: a.sectionId,
      stream: a.stream,
    };

    // Temporarily vacate a.studentId to avoid duplicate student index violation mid-swap
    a.studentId = `SWAP-TMP-${Date.now()}`;
    await a.save();

    a.studentId = b.studentId;
    a.studentName = b.studentName;
    a.rollNo = b.rollNo;
    a.admissionNo = b.admissionNo;
    a.classId = b.classId;
    a.className = b.className;
    a.sectionId = b.sectionId;
    a.stream = b.stream;
    a.confirmedManual = true;

    b.studentId = aStudent.studentId;
    b.studentName = aStudent.studentName;
    b.rollNo = aStudent.rollNo;
    b.admissionNo = aStudent.admissionNo;
    b.classId = aStudent.classId;
    b.className = aStudent.className;
    b.sectionId = aStudent.sectionId;
    b.stream = aStudent.stream;
    b.confirmedManual = true;

    await b.save();
    await a.save();
    return { swapped: [toPlain(a), toPlain(b)] };
  }

  // ==========================================
  // 4. INVIGILATOR DUTIES & EXAM ATTENDANCE
  // ==========================================

  static async assignInvigilator(ctx: ExaminationActorContext, payload: Omit<IInvigilatorAssignment, 'id'>) {
    if (!ADMIN_OR_COORD.has(ctx.role)) throw new ForbiddenError('Only Administrators can assign invigilators');

    const [examDoc, existingInvDocs, settings] = await Promise.all([
      ExaminationModel.findOne({ _id: payload.examId, tenantId: ctx.tenantId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      InvigilatorAssignmentModel.find({ tenantId: ctx.tenantId, examId: payload.examId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      this.getOrCreateSettings(ctx.tenantId),
    ]);
    if (!examDoc) throw new NotFoundError('Examination not found');

    const proposed: IInvigilatorAssignment = { ...payload, id: 'proposed-duty' };
    const { conflicts } = validateExamScheduleAndInvigilation({
      exam: toPlain<IExamination>(examDoc, ctx.tenantId),
      invigilators: [...existingInvDocs.map((d) => toPlain<IInvigilatorAssignment>(d)), proposed],
      settings,
    });

    const invErrors = conflicts.filter((c) => c.severity === 'ERROR' && c.id.startsWith('inv-'));
    if (invErrors.length > 0) {
      throw new ConflictError('Invigilator duty conflict detected', invErrors);
    }

    const created = await InvigilatorAssignmentModel.create({ ...payload, tenantId: ctx.tenantId });
    return toPlain<IInvigilatorAssignment>(created);
  }

  static async listInvigilators(ctx: ExaminationActorContext, examId: string) {
    const query: Record<string, any> = { tenantId: ctx.tenantId, examId };
    if (ctx.role === UserRole.EMPLOYEE && ctx.teacherId) {
      query.$or = [{ mainInvigilatorId: ctx.teacherId }, { assistantInvigilatorId: ctx.teacherId }];
    }
    const docs = await InvigilatorAssignmentModel.find(query).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    return docs.map((d) => toPlain<IInvigilatorAssignment>(d));
  }

  static async recordAttendance(
    ctx: ExaminationActorContext,
    records: {
      examId: string;
      examDate: string;
      roomId: string;
      studentId: string;
      studentName: string;
      rollNo: string;
      className: string;
      sectionId: string;
      seatLabel: string;
      status: string;
      remarks?: string;
    }[]
  ) {
    if (!ADMIN_OR_COORD.has(ctx.role) && ctx.role !== UserRole.EMPLOYEE) {
      throw new ForbiddenError('Only Teachers, Invigilators, or Administrators can record exam attendance');
    }
    const nowIso = new Date().toISOString();
    const ops = records.map((r) => ({
      updateOne: {
        filter: { tenantId: ctx.tenantId, examId: r.examId, examDate: r.examDate, studentId: r.studentId },
        update: { $set: { ...r, tenantId: ctx.tenantId, markedBy: ctx.email, markedAt: nowIso } },
        upsert: true,
      },
    }));
    if (ops.length > 0) await ExaminationAttendanceModel.bulkWrite(ops as any);
    return { updatedCount: ops.length };
  }

  // ==========================================
  // 5. SUBJECT-RESTRICTED MARKS ENTRY & AUDIT
  // ==========================================

  static async upsertMarksEntry(
    ctx: ExaminationActorContext,
    payload: {
      examId: string;
      subjectConfigId: string;
      subjectId: string;
      subjectName: string;
      classId: string;
      sectionId: string;
      studentId: string;
      studentName: string;
      rollNo: string;
      componentMarks: Record<string, number>;
      status: MarksCellStatus;
      expectedVersionLock?: number;
      correctionReason?: string;
    }
  ) {
    const [examDoc, settings] = await Promise.all([
      ExaminationModel.findOne({ _id: payload.examId, tenantId: ctx.tenantId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      this.getOrCreateSettings(ctx.tenantId),
    ]);
    if (!examDoc) throw new NotFoundError('Examination not found');

    const examDomain = toPlain<IExamination>(examDoc, ctx.tenantId);
    const perm = assertTeacherSubjectPermission({
      role: mapRoleForEngine(ctx.role),
      teacherId: ctx.teacherId || ctx.userId,
      targetSubjectId: payload.subjectId,
      targetClassId: payload.classId,
      exam: examDomain,
      settings,
    });
    if (!perm.allowed) {
      throw new ForbiddenError(perm.error || 'Subject marks access denied');
    }

    const subCfg = examDomain.subjects.find(
      (s) => s.id === payload.subjectConfigId || (s.subjectId === payload.subjectId && s.classId === payload.classId)
    );
    if (!subCfg) throw new NotFoundError('Subject configuration not found in examination');

    // Validate component bounds
    subCfg.components.forEach((comp: IAssessmentComponentConfig) => {
      const val = Number(payload.componentMarks[comp.key] ?? 0);
      if (Number.isNaN(val) || val < 0 || val > comp.maxMarks) {
        throw new ValidationError(
          `Invalid marks (${val}) for ${comp.label}: must be between 0 and ${comp.maxMarks}`
        );
      }
      if (!settings.allowDecimalMarks && !Number.isInteger(val)) {
        throw new ValidationError(`Decimal marks disabled by policy for ${comp.label}`);
      }
    });

    const obtainedTotal = Object.values(payload.componentMarks).reduce((acc, v) => acc + Number(v || 0), 0);
    const existing = await MarksEntryModel.findOne({
      tenantId: ctx.tenantId,
      examId: payload.examId,
      subjectId: payload.subjectId,
      studentId: payload.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    if (existing) {
      if (existing.approvalStatus === 'LOCKED' && !ADMIN_OR_COORD.has(ctx.role)) {
        throw new ForbiddenError('Marks entry is LOCKED by Examination Controller');
      }
      if (payload.expectedVersionLock !== undefined && existing.versionLock !== payload.expectedVersionLock) {
        throw new ConflictError('Concurrent marks edit detected. Refresh sheet before saving.');
      }

      const wasSubmittedOrEntered = existing.status !== 'PENDING' || existing.approvalStatus !== 'DRAFT';
      if (wasSubmittedOrEntered && existing.obtainedTotal !== obtainedTotal) {
        if (!payload.correctionReason?.trim()) {
          throw new ValidationError('Correction reason is required when editing previously saved or approved marks');
        }
        await MarksCorrectionLogModel.create({
          tenantId: ctx.tenantId,
          examId: payload.examId,
          studentId: payload.studentId,
          studentName: payload.studentName,
          subjectId: payload.subjectId,
          subjectName: payload.subjectName,
          previousValue: existing.componentMarks,
          newValue: payload.componentMarks,
          previousTotal: existing.obtainedTotal,
          newTotal: obtainedTotal,
          changedBy: ctx.email,
          reason: payload.correctionReason,
          timestamp: new Date().toISOString(),
        });
      }

      existing.componentMarks = payload.componentMarks;
      existing.obtainedTotal = obtainedTotal;
      existing.maxTotal = subCfg.maxMarks;
      existing.status = payload.status;
      existing.versionLock += 1;
      existing.updatedAt = new Date().toISOString();
      await existing.save();
      return toPlain<IMarksEntry>(existing);
    }

    const created = await MarksEntryModel.create({
      tenantId: ctx.tenantId,
      examId: payload.examId,
      subjectConfigId: subCfg.id,
      subjectId: payload.subjectId,
      subjectName: payload.subjectName,
      classId: payload.classId,
      sectionId: payload.sectionId,
      studentId: payload.studentId,
      studentName: payload.studentName,
      rollNo: payload.rollNo,
      componentMarks: payload.componentMarks,
      obtainedTotal,
      maxTotal: subCfg.maxMarks,
      status: payload.status,
      approvalStatus: 'DRAFT',
      enteredByTeacherId: ctx.teacherId || ctx.userId,
      enteredByName: ctx.email,
      versionLock: 1,
      updatedAt: new Date().toISOString(),
    });
    return toPlain<IMarksEntry>(created);
  }

  static async reviewMarks(
    ctx: ExaminationActorContext,
    examId: string,
    subjectId: string,
    approvalStatus: MarksApprovalStatus,
    rejectionReason?: string
  ) {
    if (!ADMIN_OR_COORD.has(ctx.role) && !(ctx.role === UserRole.EMPLOYEE && approvalStatus === 'SUBMITTED')) {
      throw new ForbiddenError('Insufficient permission for marks review transition');
    }

    const res = await MarksEntryModel.updateMany(
      { tenantId: ctx.tenantId, examId, subjectId },
      {
        $set: {
          approvalStatus,
          ...(rejectionReason ? { rejectionReason } : {}),
          updatedAt: new Date().toISOString(),
        },
        $inc: { versionLock: 1 },
      }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    return { modifiedCount: res.modifiedCount, approvalStatus };
  }

  // ==========================================
  // 6. RESULT CALCULATION, APPROVAL & PUBLISH
  // ==========================================

  static async calculateResults(
    ctx: ExaminationActorContext,
    examId: string,
    candidates: IExamStudentCandidate[]
  ) {
    if (!ADMIN_OR_COORD.has(ctx.role)) {
      throw new ForbiddenError('Only Administrators or Academic Coordinators can calculate exam results');
    }

    const examDoc = await ExaminationModel.findOne({ _id: examId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!examDoc) throw new NotFoundError('Examination not found');

    const [marksDocs, existingResultDocs, policyDocs, schemeDocs, settings] = await Promise.all([
      MarksEntryModel.find({ tenantId: ctx.tenantId, examId }).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
      ExaminationResultModel.find({ tenantId: ctx.tenantId, examId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      CalculationPolicyModel.find({ tenantId: ctx.tenantId }).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
      GradingSchemeModel.find({ tenantId: ctx.tenantId }).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
      this.getOrCreateSettings(ctx.tenantId),
    ]);

    const marksEntries = marksDocs.map((d) => toPlain<IMarksEntry>(d));
    if (settings.requireMarksApprovalBeforeResult) {
      const unapproved = marksEntries.filter(
        (m) => m.approvalStatus !== 'APPROVED' && m.approvalStatus !== 'LOCKED'
      );
      if (unapproved.length > 0 && marksEntries.length > 0) {
        throw new ConflictError(
          `Institutional policy requires all marks entries (${unapproved.length} unapproved) to be APPROVED before result calculation.`
        );
      }
    }

    const policy =
      policyDocs.map((d) => toPlain<ICalculationPolicy>(d)).find((p) => p.id === examDoc.calculationPolicyId) ||
      ({
        id: 'pol-default',
        name: 'Default Component Policy',
        method: 'COMPONENT_WISE',
        includeOptionalSubjects: false,
        excludeExemptedFromTotal: true,
        treatAbsentAsZero: true,
        requireSeparateTheoryPracticalPass: true,
        requireInternalSeparatePass: false,
        requireAllSubjectsPass: true,
        minSubjectsToPass: 1,
        overallPassingPct: 33,
        graceMarksMax: 3,
        allowDecimalMarks: true,
        roundingMode: 'NEAREST_HALF',
      } satisfies ICalculationPolicy);

    const scheme =
      schemeDocs.map((d) => toPlain<IGradingScheme>(d)).find((g) => g.id === examDoc.gradingSchemeId) ||
      ({
        id: 'gs-default',
        name: 'Default Scale',
        applicableCategories: [],
        applicableStreams: [],
        applicableClasses: [],
        academicYear: examDoc.academicYear,
        active: true,
        ranges: [
          { id: 'r1', gradeName: 'A+', minPercentage: 90, maxPercentage: 100, gradePoint: 10, description: 'Outstanding', isPass: true, remarks: 'Outstanding' },
          { id: 'r2', gradeName: 'A', minPercentage: 75, maxPercentage: 89.99, gradePoint: 9, description: 'Excellent', isPass: true, remarks: 'Excellent' },
          { id: 'r3', gradeName: 'B', minPercentage: 60, maxPercentage: 74.99, gradePoint: 8, description: 'Very Good', isPass: true, remarks: 'Very Good' },
          { id: 'r4', gradeName: 'C', minPercentage: 45, maxPercentage: 59.99, gradePoint: 6, description: 'Good', isPass: true, remarks: 'Good' },
          { id: 'r5', gradeName: 'D', minPercentage: 33, maxPercentage: 44.99, gradePoint: 4, description: 'Pass', isPass: true, remarks: 'Pass' },
          { id: 'r6', gradeName: 'F', minPercentage: 0, maxPercentage: 32.99, gradePoint: 0, description: 'Needs Improvement', isPass: false, remarks: 'Re-exam' },
        ],
      } satisfies IGradingScheme);

    const calculated = calculateClassResultSheet({
      exam: toPlain<IExamination>(examDoc, ctx.tenantId),
      students: candidates,
      marksEntries,
      policy,
      gradingScheme: scheme,
      existingResults: existingResultDocs.map((d) => toPlain<IStudentExaminationResult>(d)),
    });

    const ops = calculated.map((res) => ({
      updateOne: {
        filter: { tenantId: ctx.tenantId, examId, studentId: res.studentId },
        update: { $set: { ...res, tenantId: ctx.tenantId } },
        upsert: true,
      },
    }));
    if (ops.length > 0) await ExaminationResultModel.bulkWrite(ops as any);

    examDoc.resultStatus = 'CALCULATED';
    await examDoc.save();

    return calculated;
  }

  static async publishResults(ctx: ExaminationActorContext, examId: string) {
    const settings = await this.getOrCreateSettings(ctx.tenantId);
    if (
      settings.requirePrincipalApprovalToPublish &&
      ctx.role !== UserRole.TENANT_OWNER &&
      ctx.role !== UserRole.TENANT_ADMIN
    ) {
      throw new ForbiddenError('Principal or College Admin approval is required to publish final examination results');
    }

    const examDoc = await ExaminationModel.findOne({ _id: examId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!examDoc) throw new NotFoundError('Examination not found');

    const nowIso = new Date().toISOString();
    await ExaminationResultModel.updateMany(
      { tenantId: ctx.tenantId, examId },
      { $set: { approvalStatus: 'PUBLISHED', publishedAt: nowIso } }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await MarksEntryModel.updateMany(
      { tenantId: ctx.tenantId, examId },
      { $set: { approvalStatus: 'LOCKED' } }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    examDoc.status = 'PUBLISHED';
    examDoc.resultStatus = 'PUBLISHED';
    examDoc.publishedBy = ctx.email;
    examDoc.publishedAt = nowIso;
    await examDoc.save();

    // Sync published results into existing GeneratedReportCardModel when template exists
    const [resultsDocs, activeTemplate] = await Promise.all([
      ExaminationResultModel.find({ tenantId: ctx.tenantId, examId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
      ReportCardTemplateModel.findOne({ tenantId: ctx.tenantId, isPublished: true }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      }),
    ]);

    if (activeTemplate) {
      for (const r of resultsDocs) {
        const hash = crypto
          .createHash('sha256')
          .update(`${ctx.tenantId}:${examId}:${r.studentId}:${nowIso}`)
          .digest('hex')
          .slice(0, 16);
        await GeneratedReportCardModel.create({
          tenantId: ctx.tenantId,
          studentId: r.studentId,
          studentName: r.studentName,
          rollNo: r.rollNo,
          classId: r.classId,
          className: r.className,
          section: r.sectionId,
          examinationType: examDoc.name,
          academicSession: examDoc.academicYear,
          templateId: activeTemplate._id,
          templateVersion: 1,
          templateSnapshot: activeTemplate.toObject(),
          resultSnapshot: r.toObject(),
          qrVerificationHash: hash,
          generatedBy: ctx.email,
          status: 'Published',
          generatedAt: new Date(),
          publishedAt: new Date(),
        });
      }
    }

    await AuditLogModel.create({
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      userEmail: ctx.email,
      action: 'PUBLISH_EXAM_RESULTS',
      module: 'EXAMINATION_RESULTS',
      resourceId: examId,
      metadata: { publishedCount: resultsDocs.length },
    });

    await OutboxService.recordEvent({
      tenantId: ctx.tenantId,
      eventType: 'EXAM_RESULTS_PUBLISHED',
      routingKey: 'examination.results.published',
      payload: {
        examId,
        examName: examDoc.name,
        publishedCount: resultsDocs.length,
        publishedAt: nowIso,
      },
    });

    return { examId, status: 'PUBLISHED', publishedCount: resultsDocs.length };
  }

  static async getVisibleResults(ctx: ExaminationActorContext, examId: string, requestedStudentId?: string) {
    const query: Record<string, any> = { tenantId: ctx.tenantId, examId };
    if (requestedStudentId && ADMIN_OR_COORD.has(ctx.role)) {
      query.studentId = requestedStudentId;
    }

    const docs = await ExaminationResultModel.find(query)
      .sort({ rank: 1, rollNo: 1 })
      .setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    const all = docs.map((d) => toPlain<IStudentExaminationResult>(d));
    const viewerRole = ADMIN_OR_COORD.has(ctx.role)
      ? 'ADMIN'
      : ctx.linkedChildIds?.length
      ? 'PARENT'
      : 'STUDENT';

    const filtered = filterResultsForStudentOrParent({
      results: all,
      viewerRole,
      studentId: ctx.studentId || ctx.userId,
      linkedChildIds: ctx.linkedChildIds || [],
    });

    if (!filtered.allowed) {
      throw new ForbiddenError(filtered.error || 'Result access denied');
    }
    return filtered.results;
  }
}
