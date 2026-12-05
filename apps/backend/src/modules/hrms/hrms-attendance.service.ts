import mongoose from 'mongoose';
import {
  calculateDistanceMeters,
  detectShiftOverlap,
  evaluateStaffPunch,
  type PagarAttendanceAutomationRules,
  type PagarShiftConfig,
  type PagarStaffAttendanceStatus,
  UserRole,
} from '@businessos/shared';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/app-error';
import { AuditLogModel } from '../../database/models/audit-log.model';
import {
  HrmsAttendanceDailyModel,
  HrmsPayrollRunModel,
  HrmsPunchEventModel,
  HrmsRegularizationModel,
  HrmsRosterAssignmentModel,
  HrmsSettingsModel,
  HrmsShiftModel,
} from '../../database/models/hrms.model';
import { StaffProfileModel } from '../../database/models/staff-profile.model';

export interface HrmsActorContext {
  tenantId: string;
  userId: string;
  email: string;
  role: UserRole;
  branchId?: string;
}

export async function runWithOptionalTransaction<T>(
  work: (session: mongoose.ClientSession | null) => Promise<T>
): Promise<T> {
  try {
    const session = await mongoose.startSession();
    try {
      let result!: T;
      await session.withTransaction(async () => {
        result = await work(session);
      });
      return result;
    } catch (err: any) {
      if (
        String(err?.message || '').includes('Transaction numbers') ||
        String(err?.codeName || '') === 'IllegalOperation'
      ) {
        return work(null);
      }
      throw err;
    } finally {
      await session.endSession();
    }
  } catch {
    return work(null);
  }
}

export class HrmsAttendanceService {
  static async getOrCreateSettings(tenantId: string) {
    let settings = await HrmsSettingsModel.findOne({ tenantId })
      .setOptions({ tenantContext: { tenantId } })
      .lean();
    if (!settings) {
      const created = await HrmsSettingsModel.create({ tenantId });
      settings = created.toObject() as any;
    }
    return settings;
  }

  static async updateSettings(actor: HrmsActorContext, patch: Record<string, any>) {
    const updated = await HrmsSettingsModel.findOneAndUpdate(
      { tenantId: actor.tenantId },
      { $set: patch },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: actor.tenantId } });

    await AuditLogModel.create({
      tenantId: actor.tenantId,
      userId: actor.userId,
      userEmail: actor.email,
      action: 'HRMS_SETTINGS_UPDATED',
      module: 'HRMS',
      resourceId: updated._id.toString(),
      metadata: patch,
    });
    return updated;
  }

  static async listShifts(tenantId: string) {
    return HrmsShiftModel.find({ tenantId })
      .setOptions({ tenantContext: { tenantId } })
      .sort({ createdAt: 1 })
      .lean();
  }

  static async upsertShift(actor: HrmsActorContext, payload: Record<string, any>) {
    const doc = await HrmsShiftModel.findOneAndUpdate(
      { tenantId: actor.tenantId, code: payload.code },
      { $set: { ...payload, tenantId: actor.tenantId } },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: actor.tenantId } });

    await AuditLogModel.create({
      tenantId: actor.tenantId,
      userId: actor.userId,
      userEmail: actor.email,
      action: 'HRMS_SHIFT_UPSERTED',
      module: 'HRMS',
      resourceId: doc._id.toString(),
      metadata: { code: payload.code, shiftType: payload.shiftType },
    });
    return doc;
  }

  static async assignRoster(
    actor: HrmsActorContext,
    input: {
      staffId: string;
      shiftId: string;
      effectiveDate: string;
      assignmentType?: 'DEFAULT' | 'ROTATIONAL' | 'SWAP' | 'TEMPORARY';
      swapWithStaffId?: string;
      notes?: string;
    }
  ) {
    const staff = await StaffProfileModel.findOne({ _id: input.staffId, tenantId: actor.tenantId })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (!staff) throw new NotFoundError('Staff profile not found');

    const shift = await HrmsShiftModel.findOne({ _id: input.shiftId, tenantId: actor.tenantId })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (!shift) throw new NotFoundError('Shift template not found');

    // Shift conflict detection against existing assignment on same date
    const existing = await HrmsRosterAssignmentModel.findOne({
      tenantId: actor.tenantId,
      staffId: input.staffId,
      effectiveDate: input.effectiveDate,
      status: 'ACTIVE',
    })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();

    if (existing && String(existing.shiftId) === String(input.shiftId)) {
      throw new ConflictError('Staff member is already assigned to this shift on that date.');
    }
    if (existing) {
      const existingShift = await HrmsShiftModel.findOne({ _id: existing.shiftId, tenantId: actor.tenantId })
        .setOptions({ tenantContext: { tenantId: actor.tenantId } })
        .lean();
      if (existingShift && input.assignmentType !== 'SWAP' && detectShiftOverlap(existingShift, shift as any)) {
        throw new ConflictError(
          `Shift conflict detected: ${shift.startTime}-${shift.endTime} overlaps existing assignment ${existingShift.startTime}-${existingShift.endTime}.`
        );
      }
    }

    const assignment = await HrmsRosterAssignmentModel.findOneAndUpdate(
      { tenantId: actor.tenantId, staffId: input.staffId, effectiveDate: input.effectiveDate },
      {
        $set: {
          tenantId: actor.tenantId,
          staffId: input.staffId,
          shiftId: input.shiftId,
          branchId: staff.branchId,
          department: staff.department,
          effectiveDate: input.effectiveDate,
          assignmentType: input.assignmentType || 'DEFAULT',
          swapWithStaffId: input.swapWithStaffId,
          status: input.assignmentType === 'SWAP' ? 'PENDING_APPROVAL' : 'ACTIVE',
          approvedBy: input.assignmentType === 'SWAP' ? undefined : actor.email,
          notes: input.notes,
        },
      },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: actor.tenantId } });

    return assignment;
  }

  static async assertMonthNotLocked(tenantId: string, dateYYYYMMDD: string) {
    const monthYear = dateYYYYMMDD.slice(0, 7);
    const lockedRun = await HrmsPayrollRunModel.findOne({
      tenantId,
      monthYear,
      status: { $in: ['FINALIZED', 'LOCKED', 'DISBURSED'] },
    })
      .setOptions({ tenantContext: { tenantId } })
      .lean();
    if (lockedRun) {
      throw new ConflictError(
        `Attendance for ${monthYear} is locked by payroll run ${lockedRun.runNo} (${lockedRun.status}). Submit an adjustment or reverse the payroll run first.`
      );
    }
  }

  static async recordPunch(
    actor: HrmsActorContext,
    input: {
      staffId: string;
      date: string;
      timeHHMM: string;
      action: 'IN' | 'OUT' | 'BREAK_START' | 'BREAK_END';
      source: 'MANUAL' | 'SELFIE_KIOSK' | 'GPS_GEOFENCE' | 'BIOMETRIC_DEVICE' | 'REGULARIZATION';
      lat?: number;
      lng?: number;
      deviceId?: string;
      selfieStorageKey?: string;
      idempotencyKey: string;
    }
  ) {
    await this.assertMonthNotLocked(actor.tenantId, input.date);

    // Idempotent duplicate punch guard
    const duplicate = await HrmsPunchEventModel.findOne({
      tenantId: actor.tenantId,
      idempotencyKey: input.idempotencyKey,
    })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (duplicate) {
      const daily = await HrmsAttendanceDailyModel.findOne({
        tenantId: actor.tenantId,
        staffId: input.staffId,
        date: input.date,
      })
        .setOptions({ tenantContext: { tenantId: actor.tenantId } })
        .lean();
      return { punch: duplicate, daily, deduplicated: true };
    }

    const staff = await StaffProfileModel.findOne({ _id: input.staffId, tenantId: actor.tenantId })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (!staff) throw new NotFoundError('Staff profile not found');

    const settings: any = await this.getOrCreateSettings(actor.tenantId);
    const rules = settings.automationRules as PagarAttendanceAutomationRules;

    let distanceMeters: number | undefined;
    let withinGeofence: boolean | undefined;

    if (input.source === 'GPS_GEOFENCE') {
      if (input.lat == null || input.lng == null) {
        throw new ValidationError('Latitude and longitude are required for GPS geo-fence punches.');
      }
      const geofence =
        (settings.geofences || []).find((g: any) => g.active && g.branchId === staff.branchId) || {
          lat: rules.campusLat,
          lng: rules.campusLng,
          radiusMeters: rules.geofenceRadiusMeters,
          name: rules.campusName,
        };
      distanceMeters = calculateDistanceMeters(geofence.lat, geofence.lng, input.lat, input.lng);
      withinGeofence = distanceMeters <= geofence.radiusMeters;
      if (!withinGeofence) {
        throw new ForbiddenError(
          `GPS Geo-Fence validation failed: ${distanceMeters}m from ${geofence.name} (limit ${geofence.radiusMeters}m).`
        );
      }
    }

    const roster = await HrmsRosterAssignmentModel.findOne({
      tenantId: actor.tenantId,
      staffId: staff._id,
      effectiveDate: input.date,
      status: 'ACTIVE',
    })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();

    const shiftDoc: any = roster
      ? await HrmsShiftModel.findOne({ _id: roster.shiftId, tenantId: actor.tenantId })
          .setOptions({ tenantContext: { tenantId: actor.tenantId } })
          .lean()
      : null;

    const shift: PagarShiftConfig = shiftDoc
      ? {
          id: shiftDoc._id.toString(),
          name: shiftDoc.name,
          shiftType: shiftDoc.shiftType,
          startTime: shiftDoc.startTime,
          endTime: shiftDoc.endTime,
          targetMinutes: shiftDoc.targetMinutes,
          graceMinutes: shiftDoc.graceMinutes,
          halfDayThresholdMinutes: shiftDoc.halfDayThresholdMinutes,
          absentThresholdMinutes: shiftDoc.absentThresholdMinutes,
          weeklyOffDays: shiftDoc.weeklyOffDays,
          alternateSaturdayOff: shiftDoc.alternateSaturdayOff,
          applicableCategories: shiftDoc.applicableCategories || [],
        }
      : {
          id: 'default-shift',
          name: 'Default Institutional Shift',
          shiftType: 'PRECISE',
          startTime: staff.workingHoursStart || '08:30',
          endTime: staff.workingHoursEnd || '16:30',
          targetMinutes: 480,
          graceMinutes: 15,
          halfDayThresholdMinutes: 240,
          absentThresholdMinutes: 120,
          weeklyOffDays: [0],
          applicableCategories: [],
        };

    const existingDaily = await HrmsAttendanceDailyModel.findOne({
      tenantId: actor.tenantId,
      staffId: staff._id,
      date: input.date,
    })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();

    const punchInTime =
      input.action === 'IN' ? input.timeHHMM : existingDaily?.punchInTime || shift.startTime;
    const punchOutTime =
      (input.action === 'OUT' ? input.timeHHMM : existingDaily?.punchOutTime) || undefined;

    const dow = new Date(`${input.date}T00:00:00Z`).getUTCDay();
    const isWeeklyOff = shift.weeklyOffDays.includes(dow);
    const isHoliday = (settings.holidays || []).some((h: any) => h.date === input.date);

    const evaluated = evaluateStaffPunch({
      shift,
      rules,
      punchInTime,
      punchOutTime,
      isWeeklyOff,
      isHoliday,
    });

    const punch = await HrmsPunchEventModel.create({
      tenantId: actor.tenantId,
      staffId: staff._id,
      userId: staff.userId,
      branchId: staff.branchId,
      date: input.date,
      timeHHMM: input.timeHHMM,
      action: input.action,
      source: input.source,
      lat: input.lat,
      lng: input.lng,
      distanceMeters,
      withinGeofence,
      deviceId: input.deviceId,
      selfieStorageKey: input.selfieStorageKey,
      verificationStatus:
        input.source === 'SELFIE_KIOSK'
          ? input.selfieStorageKey
            ? 'VERIFIED'
            : 'UNVERIFIED_SIMULATED'
          : 'VERIFIED',
      idempotencyKey: input.idempotencyKey,
    });

    const nextDailyStatus: PagarStaffAttendanceStatus =
      input.action === 'IN' && !punchOutTime ? (evaluated.lateMinutes > 0 ? 'L' : 'P') : evaluated.status;

    const daily = await HrmsAttendanceDailyModel.findOneAndUpdate(
      { tenantId: actor.tenantId, staffId: staff._id, date: input.date },
      {
        $set: {
          tenantId: actor.tenantId,
          staffId: staff._id,
          employeeCode: staff.employeeCode,
          staffName: staff.fullName,
          branchId: staff.branchId,
          department: staff.department,
          date: input.date,
          shiftId: shift.id,
          status: nextDailyStatus,
          mode: input.source,
          punchInTime,
          punchOutTime,
          workedMinutes: input.action === 'OUT' ? evaluated.workedMinutes : shift.targetMinutes,
          lateMinutes: evaluated.lateMinutes,
          earlyExitMinutes: input.action === 'OUT' ? evaluated.earlyExitMinutes : 0,
          overtimeMinutes: input.action === 'OUT' ? evaluated.overtimeMinutes : 0,
          overtimeApproved: !rules.requireOtApproval,
          fineAmount: evaluated.fineAmount,
        },
      },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: actor.tenantId } });

    return { punch, daily, deduplicated: false };
  }

  static async markAttendanceBulk(
    actor: HrmsActorContext,
    input: {
      date: string;
      records: Array<{
        staffId: string;
        status: PagarStaffAttendanceStatus;
        overtimeMinutes?: number;
        overtimeApproved?: boolean;
        fineAmount?: number;
        notes?: string;
      }>;
    }
  ) {
    await this.assertMonthNotLocked(actor.tenantId, input.date);
    const updatedRecords: any[] = [];

    for (const item of input.records) {
      const staff = await StaffProfileModel.findOne({ _id: item.staffId, tenantId: actor.tenantId })
        .setOptions({ tenantContext: { tenantId: actor.tenantId } })
        .lean();
      if (!staff) continue;

      const doc = await HrmsAttendanceDailyModel.findOneAndUpdate(
        { tenantId: actor.tenantId, staffId: staff._id, date: input.date },
        {
          $set: {
            tenantId: actor.tenantId,
            staffId: staff._id,
            employeeCode: staff.employeeCode,
            staffName: staff.fullName,
            branchId: staff.branchId,
            department: staff.department,
            date: input.date,
            shiftId: staff.dutyShift || 'MORNING',
            status: item.status,
            mode: 'MANUAL',
            workedMinutes: item.status === 'P' || item.status === 'L' ? 480 : item.status === 'HD' ? 240 : 0,
            overtimeMinutes: item.overtimeMinutes ?? 0,
            overtimeApproved: item.overtimeApproved ?? false,
            fineAmount: item.fineAmount ?? 0,
            notes: item.notes,
          },
        },
        { new: true, upsert: true }
      ).setOptions({ tenantContext: { tenantId: actor.tenantId } });

      updatedRecords.push(doc);
    }

    await AuditLogModel.create({
      tenantId: actor.tenantId,
      userId: actor.userId,
      userEmail: actor.email,
      action: 'HRMS_ATTENDANCE_BULK_MARKED',
      module: 'HRMS',
      resourceId: input.date,
      metadata: { count: updatedRecords.length, date: input.date },
    });

    return updatedRecords;
  }

  static async getMonthlyMuster(tenantId: string, monthYear: string, branchId?: string, department?: string) {
    const query: any = { tenantId, date: { $regex: `^${monthYear}-` } };
    if (branchId && branchId !== 'ALL') query.branchId = branchId;
    if (department && department !== 'ALL') query.department = department;
    return HrmsAttendanceDailyModel.find(query)
      .setOptions({ tenantContext: { tenantId } })
      .sort({ date: 1 })
      .lean();
  }

  static async submitRegularization(
    actor: HrmsActorContext,
    input: {
      staffId: string;
      date: string;
      requestType: 'MISSED_PUNCH' | 'WRONG_STATUS' | 'LATE_WAIVER' | 'SHIFT_CHANGE';
      requestedInTime?: string;
      requestedOutTime?: string;
      requestedStatus?: 'P' | 'HD' | 'PL' | 'WO' | 'H';
      reason: string;
      attachmentKey?: string;
    }
  ) {
    await this.assertMonthNotLocked(actor.tenantId, input.date);
    const staff = await StaffProfileModel.findOne({ _id: input.staffId, tenantId: actor.tenantId })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (!staff) throw new NotFoundError('Staff profile not found');

    const before = await HrmsAttendanceDailyModel.findOne({
      tenantId: actor.tenantId,
      staffId: staff._id,
      date: input.date,
    })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();

    return HrmsRegularizationModel.create({
      tenantId: actor.tenantId,
      staffId: staff._id,
      staffName: staff.fullName,
      date: input.date,
      requestType: input.requestType,
      requestedInTime: input.requestedInTime,
      requestedOutTime: input.requestedOutTime,
      requestedStatus: input.requestedStatus || 'P',
      reason: input.reason,
      attachmentKey: input.attachmentKey,
      status: 'PENDING',
      auditBeforeSnapshot: before || null,
    });
  }

  static async listRegularizations(tenantId: string, staffId?: string) {
    const query: any = { tenantId };
    if (staffId) query.staffId = staffId;
    return HrmsRegularizationModel.find(query)
      .setOptions({ tenantContext: { tenantId } })
      .sort({ createdAt: -1 })
      .lean();
  }

  static async reviewRegularization(
    actor: HrmsActorContext,
    regId: string,
    decision: 'APPROVED' | 'REJECTED'
  ) {
    return runWithOptionalTransaction(async (session) => {
      const reqDoc = await HrmsRegularizationModel.findOne({ _id: regId, tenantId: actor.tenantId })
        .session(session)
        .setOptions({ tenantContext: { tenantId: actor.tenantId } });
      if (!reqDoc) throw new NotFoundError('Regularization request not found');
      if (reqDoc.status !== 'PENDING') {
        throw new ConflictError(`Regularization request is already ${reqDoc.status}.`);
      }

      if (decision === 'APPROVED') {
        await this.assertMonthNotLocked(actor.tenantId, reqDoc.date);
        const staff = await StaffProfileModel.findOne({ _id: reqDoc.staffId, tenantId: actor.tenantId })
          .session(session)
          .setOptions({ tenantContext: { tenantId: actor.tenantId } })
          .lean();
        if (!staff) throw new NotFoundError('Staff profile not found');

        const updatedDaily = await HrmsAttendanceDailyModel.findOneAndUpdate(
          { tenantId: actor.tenantId, staffId: reqDoc.staffId, date: reqDoc.date },
          {
            $set: {
              tenantId: actor.tenantId,
              staffId: reqDoc.staffId,
              employeeCode: staff.employeeCode,
              staffName: staff.fullName,
              branchId: staff.branchId,
              department: staff.department,
              date: reqDoc.date,
              shiftId: staff.dutyShift || 'MORNING',
              status: reqDoc.requestedStatus || 'P',
              mode: 'REGULARIZATION',
              punchInTime: reqDoc.requestedInTime || staff.workingHoursStart || '08:30',
              punchOutTime: reqDoc.requestedOutTime || staff.workingHoursEnd || '16:30',
              workedMinutes: reqDoc.requestedStatus === 'HD' ? 240 : 480,
              lateMinutes: 0,
              fineAmount: 0,
              notes: `Regularized (${reqDoc.requestType}): ${reqDoc.reason}`,
            },
          },
          { new: true, upsert: true, session: session || undefined }
        ).setOptions({ tenantContext: { tenantId: actor.tenantId } });

        reqDoc.auditAfterSnapshot = updatedDaily.toObject();
      }

      reqDoc.status = decision;
      reqDoc.reviewedBy = actor.email;
      reqDoc.reviewedAt = new Date().toISOString();
      await reqDoc.save({ session: session || undefined });

      await AuditLogModel.create(
        [
          {
            tenantId: actor.tenantId,
            userId: actor.userId,
            userEmail: actor.email,
            action: `HRMS_REGULARIZATION_${decision}`,
            module: 'HRMS',
            resourceId: reqDoc._id.toString(),
            metadata: {
              staffId: reqDoc.staffId.toString(),
              date: reqDoc.date,
              before: reqDoc.auditBeforeSnapshot,
              after: reqDoc.auditAfterSnapshot,
            },
          },
        ],
        { session: session || undefined }
      );

      return reqDoc;
    });
  }
}
