import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { HrmsAttendanceService, type HrmsActorContext } from './hrms-attendance.service';
import { HrmsPayrollService } from './hrms-payroll.service';
import {
  HrmsLeaveApplicationModel,
  HrmsLeaveBalanceModel,
  HrmsOnboardingModel,
  HrmsReimbursementModel,
  HrmsRosterAssignmentModel,
  HrmsSalaryRevisionModel,
} from '../../database/models/hrms.model';

function actorFromReq(req: Request): HrmsActorContext {
  return {
    tenantId: req.tenantContext!.tenantId,
    userId: req.tenantContext!.userId,
    email: req.user?.email || 'staff@institution.edu',
    role: req.tenantContext!.role,
    branchId: req.tenantContext?.branchId,
  };
}

const PunchSchema = z.object({
  staffId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeHHMM: z.string().regex(/^\d{2}:\d{2}$/),
  action: z.enum(['IN', 'OUT', 'BREAK_START', 'BREAK_END']),
  source: z.enum(['MANUAL', 'SELFIE_KIOSK', 'GPS_GEOFENCE', 'BIOMETRIC_DEVICE', 'REGULARIZATION']),
  lat: z.number().optional(),
  lng: z.number().optional(),
  deviceId: z.string().optional(),
  selfieStorageKey: z.string().optional(),
  idempotencyKey: z.string().min(4),
});

const BulkAttendanceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  records: z.array(
    z.object({
      staffId: z.string().min(1),
      status: z.enum(['P', 'L', 'HD', 'PL', 'UL', 'A', 'WO', 'H']),
      overtimeMinutes: z.number().min(0).optional(),
      overtimeApproved: z.boolean().optional(),
      fineAmount: z.number().min(0).optional(),
      notes: z.string().optional(),
    })
  ),
});

const RegularizationSchema = z.object({
  staffId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  requestType: z.enum(['MISSED_PUNCH', 'WRONG_STATUS', 'LATE_WAIVER', 'SHIFT_CHANGE']),
  requestedInTime: z.string().optional(),
  requestedOutTime: z.string().optional(),
  requestedStatus: z.enum(['P', 'HD', 'PL', 'WO', 'H']).optional(),
  reason: z.string().min(3),
  attachmentKey: z.string().optional(),
});

const GeneratePayrollSchema = z.object({
  monthYear: z.string().regex(/^\d{4}-\d{2}$/),
  monthMode: z.enum(['CALENDAR_MONTH', 'FIXED_30_DAYS', 'EXCLUDE_WEEKLY_OFFS']).optional(),
  branchId: z.string().optional(),
  departmentScope: z.string().optional(),
  idempotencyKey: z.string().min(4),
});

export class HrmsController {
  // Settings, Shifts & Rosters
  static async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsAttendanceService.getOrCreateSettings(req.tenantContext!.tenantId);
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsAttendanceService.updateSettings(actorFromReq(req), req.body || {});
      sendSuccess(res, data, 'HRMS settings updated');
    } catch (err) {
      next(err);
    }
  }

  static async listShifts(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsAttendanceService.listShifts(req.tenantContext!.tenantId);
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async upsertShift(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsAttendanceService.upsertShift(actorFromReq(req), req.body);
      sendSuccess(res, data, 'Shift configuration saved');
    } catch (err) {
      next(err);
    }
  }

  static async listRosters(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsRosterAssignmentModel.find({ tenantId: req.tenantContext!.tenantId })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } })
        .sort({ effectiveDate: -1 })
        .lean();
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async assignRoster(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsAttendanceService.assignRoster(actorFromReq(req), req.body);
      sendCreated(res, data, 'Roster assignment saved');
    } catch (err) {
      next(err);
    }
  }

  // Staff Attendance, Punches & Regularization
  static async recordPunch(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = PunchSchema.parse(req.body);
      const data = await HrmsAttendanceService.recordPunch(actorFromReq(req), payload);
      sendCreated(res, data, 'Punch recorded');
    } catch (err) {
      next(err);
    }
  }

  static async markBulkAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = BulkAttendanceSchema.parse(req.body);
      const data = await HrmsAttendanceService.markAttendanceBulk(actorFromReq(req), payload);
      sendSuccess(res, data, 'Staff attendance updated');
    } catch (err) {
      next(err);
    }
  }

  static async getMonthlyMuster(req: Request, res: Response, next: NextFunction) {
    try {
      const monthYear = (req.query.monthYear as string) || new Date().toISOString().slice(0, 7);
      const branchId = req.query.branchId as string | undefined;
      const department = req.query.department as string | undefined;
      const data = await HrmsAttendanceService.getMonthlyMuster(
        req.tenantContext!.tenantId,
        monthYear,
        branchId,
        department
      );
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async submitRegularization(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = RegularizationSchema.parse(req.body);
      const data = await HrmsAttendanceService.submitRegularization(actorFromReq(req), payload);
      sendCreated(res, data, 'Attendance regularization request submitted');
    } catch (err) {
      next(err);
    }
  }

  static async listRegularizations(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsAttendanceService.listRegularizations(
        req.tenantContext!.tenantId,
        req.query.staffId as string | undefined
      );
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async reviewRegularization(req: Request, res: Response, next: NextFunction) {
    try {
      const { decision } = z.object({ decision: z.enum(['APPROVED', 'REJECTED']) }).parse(req.body);
      const data = await HrmsAttendanceService.reviewRegularization(
        actorFromReq(req),
        req.params.id,
        decision
      );
      sendSuccess(res, data, `Regularization ${decision}`);
    } catch (err) {
      next(err);
    }
  }

  // Leave Policies, Accrual, Applications & Ledger
  static async listLeavePolicies(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.listLeavePolicies(req.tenantContext!.tenantId);
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async upsertLeavePolicy(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.upsertLeavePolicy(actorFromReq(req), req.body);
      sendSuccess(res, data, 'Leave policy saved');
    } catch (err) {
      next(err);
    }
  }

  static async runAccrual(req: Request, res: Response, next: NextFunction) {
    try {
      const { year, monthLabel } = z
        .object({ year: z.number(), monthLabel: z.string().min(2) })
        .parse(req.body);
      const data = await HrmsPayrollService.runMonthlyLeaveAccrual(actorFromReq(req), year, monthLabel);
      sendSuccess(res, data, 'Monthly leave accrual processed');
    } catch (err) {
      next(err);
    }
  }

  static async listLeaves(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsLeaveApplicationModel.find({ tenantId: req.tenantContext!.tenantId })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } })
        .sort({ createdAt: -1 })
        .lean();
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async applyLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.applyLeave(actorFromReq(req), req.body);
      sendCreated(res, data, 'Leave request submitted');
    } catch (err) {
      next(err);
    }
  }

  static async reviewLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const { decision } = z
        .object({ decision: z.enum(['APPROVED', 'REJECTED', 'CANCELLED']) })
        .parse(req.body);
      const data = await HrmsPayrollService.reviewLeave(actorFromReq(req), req.params.id, decision);
      sendSuccess(res, data, `Leave request ${decision}`);
    } catch (err) {
      next(err);
    }
  }

  // Advances & Loans
  static async listLoans(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.listLoans(req.tenantContext!.tenantId);
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async applyLoan(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.applyLoan(actorFromReq(req), req.body);
      sendCreated(res, data, 'Advance / loan request recorded');
    } catch (err) {
      next(err);
    }
  }

  static async disburseLoan(req: Request, res: Response, next: NextFunction) {
    try {
      const { disbursementRef } = z.object({ disbursementRef: z.string().min(3) }).parse(req.body);
      const data = await HrmsPayrollService.disburseLoan(
        actorFromReq(req),
        req.params.id,
        disbursementRef
      );
      sendSuccess(res, data, 'Loan disbursed & ledger posted');
    } catch (err) {
      next(err);
    }
  }

  static async repayLoan(req: Request, res: Response, next: NextFunction) {
    try {
      const { amount, referenceId } = z
        .object({ amount: z.number().positive(), referenceId: z.string().min(3) })
        .parse(req.body);
      const data = await HrmsPayrollService.recordLoanRepayment(
        actorFromReq(req),
        req.params.id,
        amount,
        referenceId
      );
      sendSuccess(res, data, 'Manual loan repayment posted');
    } catch (err) {
      next(err);
    }
  }

  // Payroll Lifecycle
  static async listPayrollRuns(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.listPayrollRuns(
        req.tenantContext!.tenantId,
        req.query.monthYear as string | undefined
      );
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async getPayrollRun(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.getPayrollRunDetails(
        req.tenantContext!.tenantId,
        req.params.id
      );
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async generatePayrollRun(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = GeneratePayrollSchema.parse(req.body);
      const data = await HrmsPayrollService.generatePayrollRun(actorFromReq(req), payload);
      sendCreated(res, data, 'Payroll draft generated from authoritative attendance');
    } catch (err) {
      next(err);
    }
  }

  static async transitionPayrollRun(req: Request, res: Response, next: NextFunction) {
    try {
      const { targetStage, notes } = z
        .object({
          targetStage: z.enum([
            'VALIDATED',
            'HR_REVIEW',
            'FINANCE_APPROVED',
            'FINALIZED',
            'LOCKED',
            'DISBURSED',
            'REVERSED',
          ]),
          notes: z.string().optional(),
        })
        .parse(req.body);
      const data = await HrmsPayrollService.transitionPayrollRun(
        actorFromReq(req),
        req.params.id,
        targetStage,
        notes
      );
      sendSuccess(res, data, `Payroll transitioned to ${targetStage}`);
    } catch (err) {
      next(err);
    }
  }

  static async reconcilePayment(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = z
        .object({
          paymentStatus: z.enum(['SETTLED', 'FAILED', 'REVERSED']),
          bankUtr: z.string().optional(),
          notes: z.string().optional(),
        })
        .parse(req.body);
      const data = await HrmsPayrollService.reconcilePayrollLinePayment(
        actorFromReq(req),
        req.params.lineId,
        payload
      );
      sendSuccess(res, data, `Payment line marked ${payload.paymentStatus}`);
    } catch (err) {
      next(err);
    }
  }

  static async listDevices(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.listBiometricDevicesAndLogs(req.tenantContext!.tenantId);
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async registerDevice(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.registerBiometricDevice(actorFromReq(req), req.body);
      sendCreated(res, data, 'Biometric device registered');
    } catch (err) {
      next(err);
    }
  }

  static async form24QSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const quarterYear = (req.query.year as string) || '2026';
      const data = await HrmsPayrollService.getForm24QSummary(
        req.tenantContext!.tenantId,
        quarterYear
      );
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  // Salary Revisions, Reimbursements, Onboarding, Exit & Analytics
  static async listRevisions(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsSalaryRevisionModel.find({ tenantId: req.tenantContext!.tenantId })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } })
        .sort({ createdAt: -1 })
        .lean();
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async requestRevision(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.requestSalaryRevision(actorFromReq(req), req.body);
      sendCreated(res, data, 'Salary revision submitted');
    } catch (err) {
      next(err);
    }
  }

  static async reviewRevision(req: Request, res: Response, next: NextFunction) {
    try {
      const { decision } = z.object({ decision: z.enum(['APPROVED', 'REJECTED']) }).parse(req.body);
      const data = await HrmsPayrollService.reviewSalaryRevision(
        actorFromReq(req),
        req.params.id,
        decision
      );
      sendSuccess(res, data, `Salary revision ${decision}`);
    } catch (err) {
      next(err);
    }
  }

  static async listReimbursements(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsReimbursementModel.find({ tenantId: req.tenantContext!.tenantId })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } })
        .sort({ createdAt: -1 })
        .lean();
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async submitReimbursement(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsReimbursementModel.create({
        ...req.body,
        tenantId: req.tenantContext!.tenantId,
      });
      sendCreated(res, data, 'Reimbursement claim submitted');
    } catch (err) {
      next(err);
    }
  }

  static async listOnboarding(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsOnboardingModel.find({ tenantId: req.tenantContext!.tenantId })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } })
        .lean();
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async initiateExit(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.initiateExitSettlement(actorFromReq(req), req.body);
      sendCreated(res, data, 'Employee exit & F&F estimate initiated');
    } catch (err) {
      next(err);
    }
  }

  static async finalizeExit(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.finalizeExitSettlement(actorFromReq(req), req.params.id);
      sendSuccess(res, data, 'Exit settlement finalized & access terminated');
    } catch (err) {
      next(err);
    }
  }

  static async analyticsOverview(req: Request, res: Response, next: NextFunction) {
    try {
      const monthYear = (req.query.monthYear as string) || new Date().toISOString().slice(0, 7);
      const data = await HrmsPayrollService.getHrAnalyticsOverview(
        req.tenantContext!.tenantId,
        monthYear
      );
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  // ---------------- EMPLOYEE SELF-SERVICE (/api/v1/ess/*) ----------------
  static async essProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await HrmsPayrollService.resolveSelfProfile(
        req.tenantContext!.tenantId,
        req.tenantContext!.userId
      );
      sendSuccess(res, profile);
    } catch (err) {
      next(err);
    }
  }

  static async essPunch(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await HrmsPayrollService.resolveSelfProfile(
        req.tenantContext!.tenantId,
        req.tenantContext!.userId
      );
      const payload = PunchSchema.parse({ ...req.body, staffId: profile._id.toString() });
      const data = await HrmsAttendanceService.recordPunch(actorFromReq(req), payload);
      sendCreated(res, data, 'Self punch recorded');
    } catch (err) {
      next(err);
    }
  }

  static async essLeaveBalances(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await HrmsPayrollService.resolveSelfProfile(
        req.tenantContext!.tenantId,
        req.tenantContext!.userId
      );
      const year = Number(req.query.year || new Date().getFullYear());
      const data = await HrmsLeaveBalanceModel.findOne({
        tenantId: req.tenantContext!.tenantId,
        staffId: profile._id,
        year,
      })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } })
        .lean();
      sendSuccess(res, data || { year, balances: { CL: 8, SL: 6, PL: 12, COMP_OFF: 0 } });
    } catch (err) {
      next(err);
    }
  }

  static async essPayslips(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrmsPayrollService.getMyPayslips(
        req.tenantContext!.tenantId,
        req.tenantContext!.userId
      );
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }
}
