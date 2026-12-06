import {
  calculatePagarBookPayrollLine,
  fromMinorUnits,
  roundMoney,
  toMinorUnits,
  type PagarAttendanceAutomationRules,
  type PagarMonthCalculationMode,
  type PagarSalaryBasis,
} from '@businessos/shared';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/app-error';
import { AuditLogModel } from '../../database/models/audit-log.model';
import {
  HrmsAdvanceLoanModel,
  HrmsAttendanceDailyModel,
  HrmsBiometricDeviceModel,
  HrmsBiometricSyncLogModel,
  HrmsCompensationModel,
  HrmsExitSettlementModel,
  HrmsLeaveApplicationModel,
  HrmsLeaveBalanceModel,
  HrmsLeaveLedgerModel,
  HrmsLeavePolicyModel,
  HrmsLoanLedgerModel,
  HrmsNotificationDispatchModel,
  HrmsOnboardingModel,
  HrmsPayrollLineModel,
  HrmsPayrollRunModel,
  HrmsReimbursementModel,
  HrmsSalaryRevisionModel,
  HrmsWorkBasisEntryModel,
} from '../../database/models/hrms.model';
import { StaffProfileModel } from '../../database/models/staff-profile.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { FinanceService } from '../finance/finance.service';
import {
  HrmsAttendanceService,
  type HrmsActorContext,
  runWithOptionalTransaction,
} from './hrms-attendance.service';

export class HrmsPayrollService {
  // ---------------- LEAVE POLICY, ACCRUAL, APPROVAL & CANCELLATION ----------------
  static async listLeavePolicies(tenantId: string) {
    return HrmsLeavePolicyModel.find({ tenantId })
      .setOptions({ tenantContext: { tenantId } })
      .lean();
  }

  static async upsertLeavePolicy(actor: HrmsActorContext, input: Record<string, any>) {
    return HrmsLeavePolicyModel.findOneAndUpdate(
      { tenantId: actor.tenantId, leaveType: input.leaveType },
      { $set: { ...input, tenantId: actor.tenantId } },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: actor.tenantId } });
  }

  static async runMonthlyLeaveAccrual(actor: HrmsActorContext, year: number, monthLabel: string) {
    const policies = await this.listLeavePolicies(actor.tenantId);
    const staffList = await StaffProfileModel.find({ tenantId: actor.tenantId, accountStatus: 'ACTIVE' })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();

    let updatedCount = 0;
    for (const stf of staffList) {
      let balDoc = await HrmsLeaveBalanceModel.findOne({
        tenantId: actor.tenantId,
        staffId: stf._id,
        year,
      }).setOptions({ tenantContext: { tenantId: actor.tenantId } });
      if (!balDoc) {
        balDoc = await HrmsLeaveBalanceModel.create({
          tenantId: actor.tenantId,
          staffId: stf._id,
          year,
          balances: { CL: 8, SL: 6, PL: 12, COMP_OFF: 0 },
        });
      }

      for (const pol of policies) {
        if (!pol.monthlyAccrualRate || pol.leaveType === 'UL') continue;
        const key = pol.leaveType as 'CL' | 'SL' | 'PL' | 'COMP_OFF';
        const nextVal = roundMoney((balDoc.balances?.[key] || 0) + pol.monthlyAccrualRate);
        (balDoc.balances as any)[key] = nextVal;

        await HrmsLeaveLedgerModel.create({
          tenantId: actor.tenantId,
          staffId: stf._id,
          leaveType: key,
          txType: 'ACCRUAL',
          deltaDays: pol.monthlyAccrualRate,
          runningBalance: nextVal,
          referenceId: `${year}-${monthLabel}`,
          actor: actor.email,
          notes: `Monthly accrual for ${year}-${monthLabel}`,
        });
      }
      await balDoc.save();
      updatedCount += 1;
    }
    return { staffUpdated: updatedCount, year, monthLabel };
  }

  static async applyLeave(
    actor: HrmsActorContext,
    input: {
      staffId: string;
      leaveType: 'CL' | 'SL' | 'PL' | 'COMP_OFF' | 'UL';
      fromDate: string;
      toDate: string;
      isHalfDay?: boolean;
      halfDaySlot?: 'FIRST_HALF' | 'SECOND_HALF';
      reason: string;
      attachmentKey?: string;
    }
  ) {
    const staff = await StaffProfileModel.findOne({ _id: input.staffId, tenantId: actor.tenantId })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (!staff) throw new NotFoundError('Staff profile not found');

    const start = new Date(`${input.fromDate}T00:00:00Z`);
    const end = new Date(`${input.toDate}T00:00:00Z`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      throw new ValidationError('Invalid leave date range.');
    }
    const rawDays = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
    const daysCount = input.isHalfDay ? 0.5 : rawDays;

    if (input.leaveType !== 'UL') {
      const year = start.getUTCFullYear();
      const policy = await HrmsLeavePolicyModel.findOne({
        tenantId: actor.tenantId,
        leaveType: input.leaveType,
      })
        .setOptions({ tenantContext: { tenantId: actor.tenantId } })
        .lean();
      const balDoc = await HrmsLeaveBalanceModel.findOne({
        tenantId: actor.tenantId,
        staffId: staff._id,
        year,
      })
        .setOptions({ tenantContext: { tenantId: actor.tenantId } })
        .lean();
      const currentBal = balDoc ? Number((balDoc.balances as any)[input.leaveType] ?? 0) : 10;
      if (currentBal < daysCount && !policy?.allowNegativeBalance) {
        throw new ValidationError(
          `Insufficient ${input.leaveType} balance (${currentBal} left, requested ${daysCount} days).`
        );
      }
    }

    return HrmsLeaveApplicationModel.create({
      tenantId: actor.tenantId,
      staffId: staff._id,
      staffName: staff.fullName,
      department: staff.department,
      leaveType: input.leaveType,
      fromDate: input.fromDate,
      toDate: input.toDate,
      isHalfDay: Boolean(input.isHalfDay),
      halfDaySlot: input.halfDaySlot,
      daysCount,
      reason: input.reason,
      attachmentKey: input.attachmentKey,
      status: 'PENDING',
    });
  }

  static async reviewLeave(
    actor: HrmsActorContext,
    leaveId: string,
    decision: 'APPROVED' | 'REJECTED' | 'CANCELLED'
  ) {
    return runWithOptionalTransaction(async (session) => {
      const leave = await HrmsLeaveApplicationModel.findOne({ _id: leaveId, tenantId: actor.tenantId })
        .session(session)
        .setOptions({ tenantContext: { tenantId: actor.tenantId } });
      if (!leave) throw new NotFoundError('Leave application not found');

      const previousStatus = leave.status;
      if (decision === 'APPROVED' && previousStatus !== 'PENDING' && previousStatus !== 'L1_APPROVED') {
        throw new ConflictError(`Cannot approve leave in status ${previousStatus}`);
      }

      const year = Number(leave.fromDate.slice(0, 4)) || 2026;
      if (decision === 'APPROVED' && leave.leaveType !== 'UL') {
        const balDoc = await HrmsLeaveBalanceModel.findOneAndUpdate(
          { tenantId: actor.tenantId, staffId: leave.staffId, year },
          { $setOnInsert: { tenantId: actor.tenantId, staffId: leave.staffId, year } },
          { new: true, upsert: true, session: session || undefined }
        ).setOptions({ tenantContext: { tenantId: actor.tenantId } });

        const key = leave.leaveType as 'CL' | 'SL' | 'PL' | 'COMP_OFF';
        const nextBal = Math.max(0, roundMoney(Number((balDoc.balances as any)[key] ?? 8) - leave.daysCount));
        (balDoc.balances as any)[key] = nextBal;
        await balDoc.save({ session: session || undefined });

        await HrmsLeaveLedgerModel.create(
          [
            {
              tenantId: actor.tenantId,
              staffId: leave.staffId,
              leaveType: key,
              txType: 'USAGE',
              deltaDays: -leave.daysCount,
              runningBalance: nextBal,
              referenceId: leave._id.toString(),
              actor: actor.email,
              notes: `Approved leave ${leave.fromDate} -> ${leave.toDate}`,
            },
          ],
          { session: session || undefined }
        );
      }

      if (decision === 'CANCELLED' && previousStatus === 'APPROVED' && leave.leaveType !== 'UL') {
        const balDoc = await HrmsLeaveBalanceModel.findOne({
          tenantId: actor.tenantId,
          staffId: leave.staffId,
          year,
        })
          .session(session)
          .setOptions({ tenantContext: { tenantId: actor.tenantId } });
        if (balDoc) {
          const key = leave.leaveType as 'CL' | 'SL' | 'PL' | 'COMP_OFF';
          const restored = roundMoney(Number((balDoc.balances as any)[key] ?? 0) + leave.daysCount);
          (balDoc.balances as any)[key] = restored;
          await balDoc.save({ session: session || undefined });
          await HrmsLeaveLedgerModel.create(
            [
              {
                tenantId: actor.tenantId,
                staffId: leave.staffId,
                leaveType: key,
                txType: 'REVERSAL',
                deltaDays: leave.daysCount,
                runningBalance: restored,
                referenceId: leave._id.toString(),
                actor: actor.email,
                notes: 'Cancelled previously approved leave',
              },
            ],
            { session: session || undefined }
          );
        }
      }

      // Sync daily attendance status when approved
      if (decision === 'APPROVED') {
        const staff = await StaffProfileModel.findOne({ _id: leave.staffId, tenantId: actor.tenantId })
          .session(session)
          .setOptions({ tenantContext: { tenantId: actor.tenantId } })
          .lean();
        if (staff) {
          const cursor = new Date(`${leave.fromDate}T00:00:00Z`);
          const end = new Date(`${leave.toDate}T00:00:00Z`);
          const mappedStatus = leave.leaveType === 'UL' ? 'UL' : leave.isHalfDay ? 'HD' : 'PL';
          while (cursor <= end) {
            const ds = cursor.toISOString().slice(0, 10);
            await HrmsAttendanceDailyModel.findOneAndUpdate(
              { tenantId: actor.tenantId, staffId: leave.staffId, date: ds },
              {
                $set: {
                  tenantId: actor.tenantId,
                  staffId: leave.staffId,
                  employeeCode: staff.employeeCode,
                  staffName: staff.fullName,
                  branchId: staff.branchId,
                  department: staff.department,
                  date: ds,
                  shiftId: staff.dutyShift || 'MORNING',
                  status: mappedStatus,
                  mode: 'AUTO_RULE',
                  workedMinutes: mappedStatus === 'PL' ? 480 : mappedStatus === 'HD' ? 240 : 0,
                  notes: `Leave (${leave.leaveType}): ${leave.reason}`,
                },
              },
              { upsert: true, session: session || undefined }
            ).setOptions({ tenantContext: { tenantId: actor.tenantId } });
            cursor.setUTCDate(cursor.getUTCDate() + 1);
          }
        }
      }

      leave.status = decision;
      leave.reviewedBy = actor.email;
      leave.reviewedAt = new Date().toISOString();
      await leave.save({ session: session || undefined });
      return leave;
    });
  }

  // ---------------- ADVANCES & LOANS (TRANSACTIONAL LEDGER) ----------------
  static async listLoans(tenantId: string, staffId?: string) {
    const query: any = { tenantId };
    if (staffId) query.staffId = staffId;
    return HrmsAdvanceLoanModel.find(query)
      .setOptions({ tenantContext: { tenantId } })
      .sort({ createdAt: -1 })
      .lean();
  }

  static async applyLoan(
    actor: HrmsActorContext,
    input: {
      staffId: string;
      loanType?: 'SALARY_ADVANCE' | 'PERSONAL_LOAN' | 'FESTIVAL_ADVANCE';
      principalAmount: number;
      monthlyEmi: number;
      reason: string;
    }
  ) {
    const staff = await StaffProfileModel.findOne({ _id: input.staffId, tenantId: actor.tenantId })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (!staff) throw new NotFoundError('Staff profile not found');
    const principalMinor = toMinorUnits(input.principalAmount);
    const monthlyEmiMinor = Math.min(principalMinor, toMinorUnits(input.monthlyEmi));

    return HrmsAdvanceLoanModel.create({
      tenantId: actor.tenantId,
      staffId: staff._id,
      staffName: staff.fullName,
      loanType: input.loanType || 'SALARY_ADVANCE',
      issuedDate: new Date().toISOString().slice(0, 10),
      principalMinor,
      monthlyEmiMinor,
      recoveredMinor: 0,
      outstandingMinor: principalMinor,
      reason: input.reason,
      status: 'REQUESTED',
    });
  }

  static async disburseLoan(actor: HrmsActorContext, loanId: string, disbursementRef: string) {
    return runWithOptionalTransaction(async (session) => {
      const loan = await HrmsAdvanceLoanModel.findOne({ _id: loanId, tenantId: actor.tenantId })
        .session(session)
        .setOptions({ tenantContext: { tenantId: actor.tenantId } });
      if (!loan) throw new NotFoundError('Advance / Loan record not found');
      if (loan.status !== 'REQUESTED' && loan.status !== 'APPROVED') {
        throw new ConflictError(`Loan already in status ${loan.status}`);
      }
      loan.status = 'ACTIVE';
      loan.disbursementRef = disbursementRef;
      loan.approvedBy = actor.email;
      await loan.save({ session: session || undefined });

      await HrmsLoanLedgerModel.create(
        [
          {
            tenantId: actor.tenantId,
            loanId: loan._id,
            staffId: loan.staffId,
            txType: 'DISBURSEMENT',
            amountMinor: loan.principalMinor,
            balanceAfterMinor: loan.outstandingMinor,
            referenceId: disbursementRef,
            actor: actor.email,
          },
        ],
        { session: session || undefined }
      );
      return loan;
    });
  }

  static async recordLoanRepayment(
    actor: HrmsActorContext,
    loanId: string,
    amount: number,
    referenceId: string
  ) {
    return runWithOptionalTransaction(async (session) => {
      const loan = await HrmsAdvanceLoanModel.findOne({ _id: loanId, tenantId: actor.tenantId })
        .session(session)
        .setOptions({ tenantContext: { tenantId: actor.tenantId } });
      if (!loan) throw new NotFoundError('Loan not found');
      if (loan.status !== 'ACTIVE') throw new ConflictError('Only ACTIVE loans can accept repayment.');

      const repayMinor = Math.min(loan.outstandingMinor, Math.max(0, toMinorUnits(amount)));
      if (repayMinor <= 0) throw new ValidationError('Repayment amount must be greater than zero.');

      loan.recoveredMinor += repayMinor;
      loan.outstandingMinor = Math.max(0, loan.outstandingMinor - repayMinor);
      if (loan.outstandingMinor === 0) loan.status = 'SETTLED';
      await loan.save({ session: session || undefined });

      await HrmsLoanLedgerModel.create(
        [
          {
            tenantId: actor.tenantId,
            loanId: loan._id,
            staffId: loan.staffId,
            txType: 'MANUAL_REPAYMENT',
            amountMinor: -repayMinor,
            balanceAfterMinor: loan.outstandingMinor,
            referenceId,
            actor: actor.email,
          },
        ],
        { session: session || undefined }
      );
      return loan;
    });
  }

  // ---------------- PAYROLL GENERATION, APPROVAL LIFECYCLE, LOCKING & REVERSAL ----------------
  static async listPayrollRuns(tenantId: string, monthYear?: string) {
    const query: any = { tenantId };
    if (monthYear) query.monthYear = monthYear;
    return HrmsPayrollRunModel.find(query)
      .setOptions({ tenantContext: { tenantId } })
      .sort({ createdAt: -1 })
      .lean();
  }

  static async getPayrollRunDetails(tenantId: string, runId: string) {
    const run = await HrmsPayrollRunModel.findOne({ _id: runId, tenantId })
      .setOptions({ tenantContext: { tenantId } })
      .lean();
    if (!run) throw new NotFoundError('Payroll run not found');
    const lines = await HrmsPayrollLineModel.find({ tenantId, runId: run._id })
      .setOptions({ tenantContext: { tenantId } })
      .lean();
    return { run, lines };
  }

  static async generatePayrollRun(
    actor: HrmsActorContext,
    input: {
      monthYear: string;
      monthMode?: PagarMonthCalculationMode;
      branchId?: string;
      departmentScope?: string;
      idempotencyKey: string;
    }
  ) {
    const dup = await HrmsPayrollRunModel.findOne({
      tenantId: actor.tenantId,
      idempotencyKey: input.idempotencyKey,
    })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (dup) {
      return this.getPayrollRunDetails(actor.tenantId, dup._id.toString());
    }

    const existingLocked = await HrmsPayrollRunModel.findOne({
      tenantId: actor.tenantId,
      monthYear: input.monthYear,
      branchId: input.branchId || 'ALL',
      departmentScope: input.departmentScope || 'ALL',
      status: { $in: ['FINALIZED', 'LOCKED', 'DISBURSED'] },
    })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (existingLocked) {
      throw new ConflictError(
        `Payroll run ${existingLocked.runNo} for ${input.monthYear} is already ${existingLocked.status} and cannot be overwritten.`
      );
    }

    const settings: any = await HrmsAttendanceService.getOrCreateSettings(actor.tenantId);
    const monthMode: PagarMonthCalculationMode =
      input.monthMode || settings.defaultMonthMode || 'CALENDAR_MONTH';
    const rules = settings.automationRules as PagarAttendanceAutomationRules;

    const staffQuery: any = { tenantId: actor.tenantId, accountStatus: { $ne: 'EXITED' } };
    if (input.branchId && input.branchId !== 'ALL') staffQuery.branchId = input.branchId;
    if (input.departmentScope && input.departmentScope !== 'ALL') {
      staffQuery.department = input.departmentScope;
    }

    const staffList = await StaffProfileModel.find(staffQuery)
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();

    return runWithOptionalTransaction(async (session) => {
      const countRuns = await HrmsPayrollRunModel.countDocuments({
        tenantId: actor.tenantId,
        monthYear: input.monthYear,
      })
        .session(session)
        .setOptions({ tenantContext: { tenantId: actor.tenantId } });

      const runNo = `PR-${input.monthYear.replace('-', '')}-${String(countRuns + 1).padStart(2, '0')}`;
      const runDoc = await HrmsPayrollRunModel.create(
        [
          {
            tenantId: actor.tenantId,
            runNo,
            monthYear: input.monthYear,
            monthMode,
            branchId: input.branchId || 'ALL',
            departmentScope: input.departmentScope || 'ALL',
            status: 'DRAFT',
            preparedBy: actor.email,
            approvalHistory: [
              {
                stage: 'DRAFT',
                actor: actor.email,
                role: actor.role,
                actedAt: new Date().toISOString(),
              },
            ],
            idempotencyKey: input.idempotencyKey,
          },
        ],
        { session: session || undefined }
      );
      const createdRun = runDoc[0];

      let totalGrossMinor = 0;
      let totalDeductionsMinor = 0;
      let totalNetMinor = 0;
      const savedLines: any[] = [];

      for (let i = 0; i < staffList.length; i += 1) {
        const prof = staffList[i];
        const comp: any = await HrmsCompensationModel.findOne({
          tenantId: actor.tenantId,
          staffId: prof._id,
        })
          .session(session)
          .setOptions({ tenantContext: { tenantId: actor.tenantId } })
          .lean();

        const dailyRows = await HrmsAttendanceDailyModel.find({
          tenantId: actor.tenantId,
          staffId: prof._id,
          date: { $regex: `^${input.monthYear}-` },
        })
          .session(session)
          .setOptions({ tenantContext: { tenantId: actor.tenantId } })
          .lean();

        const workEntries = await HrmsWorkBasisEntryModel.find({
          tenantId: actor.tenantId,
          staffId: prof._id,
          monthYear: input.monthYear,
          approved: true,
        })
          .session(session)
          .setOptions({ tenantContext: { tenantId: actor.tenantId } })
          .lean();

        const activeLoans = await HrmsAdvanceLoanModel.find({
          tenantId: actor.tenantId,
          staffId: prof._id,
          status: 'ACTIVE',
          outstandingMinor: { $gt: 0 },
        })
          .session(session)
          .setOptions({ tenantContext: { tenantId: actor.tenantId } })
          .lean();

        const activeOutstanding = fromMinorUnits(
          activeLoans.reduce((s, l) => s + l.outstandingMinor, 0)
        );
        const activeEmi = fromMinorUnits(
          activeLoans.reduce((s, l) => s + Math.min(l.outstandingMinor, l.monthlyEmiMinor), 0)
        );

        const workUnitsCount = workEntries.reduce((s, w) => s + w.units, 0);
        const monthlyGross =
          prof.basicPay +
          prof.hra +
          prof.da +
          prof.teachingAllowance +
          prof.hostelDutyAllowance +
          prof.nightDutyAllowance +
          prof.transportAllowance +
          prof.otherEarnings;

        const computed = calculatePagarBookPayrollLine({
          staffId: prof._id.toString(),
          employeeCode: prof.employeeCode,
          staffName: prof.fullName,
          department: prof.department,
          designation: prof.designation,
          staffCategory: prof.staffCategory as any,
          monthYear: input.monthYear,
          monthMode,
          weeklyOffDays: [0],
          salaryBasis: (comp?.salaryBasis || 'MONTHLY') as PagarSalaryBasis,
          basicPay: prof.basicPay,
          hra: prof.hra,
          da: prof.da,
          teachingAllowance: prof.teachingAllowance,
          hostelDutyAllowance: prof.hostelDutyAllowance,
          nightDutyAllowance: prof.nightDutyAllowance,
          transportAllowance: prof.transportAllowance,
          otherEarnings: prof.otherEarnings,
          dailyRate: comp?.dailyRate ?? Math.max(400, Math.round(monthlyGross / 26)),
          hourlyRate: comp?.hourlyRate ?? Math.max(80, Math.round(monthlyGross / 208)),
          workUnitRate: comp?.workUnitRate ?? 450,
          epfEmployeePct: prof.epfEmployeePct,
          esiEmployeePct: prof.esiEmployeePct,
          professionalTax: prof.professionalTax,
          tdsMonthly: prof.tdsMonthly,
          paymentMode: (comp?.paymentMode || 'BANK_TRANSFER') as any,
          records: dailyRows.map((d: any) => ({
            id: d._id.toString(),
            tenantId: actor.tenantId,
            staffId: prof._id.toString(),
            employeeCode: prof.employeeCode,
            staffName: prof.fullName,
            date: d.date,
            shiftId: d.shiftId,
            status: d.status,
            mode: d.mode,
            workedMinutes: d.workedMinutes || 0,
            lateMinutes: d.lateMinutes || 0,
            earlyExitMinutes: d.earlyExitMinutes || 0,
            overtimeMinutes: d.overtimeMinutes || 0,
            overtimeApproved: Boolean(d.overtimeApproved),
            fineAmount: d.fineAmount || 0,
            updatedAt: new Date().toISOString(),
          })),
          rules,
          workUnitsCount,
          bonusPay: comp?.customBonusDefault || 0,
          activeAdvanceOutstanding: activeOutstanding,
          activeAdvanceMonthlyEmi: activeEmi,
          payslipNo: `${runNo}-${String(i + 1).padStart(3, '0')}`,
        });

        // Map loan recovery split across active loans
        let remRecoveryMinor = toMinorUnits(computed.advanceRecovery);
        const loanRecoveriesApplied: { loanId: any; amountMinor: number }[] = [];
        for (const loan of activeLoans) {
          if (remRecoveryMinor <= 0) break;
          const cap = Math.min(loan.outstandingMinor, loan.monthlyEmiMinor, remRecoveryMinor);
          if (cap > 0) {
            loanRecoveriesApplied.push({ loanId: loan._id, amountMinor: cap });
            remRecoveryMinor -= cap;
          }
        }

        totalGrossMinor += toMinorUnits(computed.grossEarnings);
        totalDeductionsMinor += toMinorUnits(computed.totalDeductions);
        totalNetMinor += toMinorUnits(computed.netPay);

        const lineDoc = await HrmsPayrollLineModel.create(
          [
            {
              tenantId: actor.tenantId,
              runId: createdRun._id,
              monthYear: input.monthYear,
              staffId: prof._id,
              userId: prof.userId,
              snapshot: computed,
              loanRecoveriesApplied,
              paymentMode: computed.paymentMode,
            },
          ],
          { session: session || undefined }
        );
        savedLines.push(lineDoc[0]);
      }

      createdRun.totalGross = fromMinorUnits(totalGrossMinor);
      createdRun.totalDeductions = fromMinorUnits(totalDeductionsMinor);
      createdRun.totalNetPay = fromMinorUnits(totalNetMinor);
      await createdRun.save({ session: session || undefined });

      return { run: createdRun, lines: savedLines };
    });
  }

  static async transitionPayrollRun(
    actor: HrmsActorContext,
    runId: string,
    targetStage:
      | 'VALIDATED'
      | 'HR_REVIEW'
      | 'FINANCE_APPROVED'
      | 'FINALIZED'
      | 'LOCKED'
      | 'DISBURSED'
      | 'REVERSED',
    notes?: string
  ) {
    return runWithOptionalTransaction(async (session) => {
      const run = await HrmsPayrollRunModel.findOne({ _id: runId, tenantId: actor.tenantId })
        .session(session)
        .setOptions({ tenantContext: { tenantId: actor.tenantId } });
      if (!run) throw new NotFoundError('Payroll run not found');

      if (run.status === 'REVERSED') {
        throw new ConflictError('Reversed payroll runs are immutable.');
      }

      const now = new Date().toISOString();

      if (targetStage === 'FINALIZED' || targetStage === 'LOCKED') {
        // Lock daily attendance records for this month so payroll & attendance stay auditable
        await HrmsAttendanceDailyModel.updateMany(
          { tenantId: actor.tenantId, date: { $regex: `^${run.monthYear}-` } },
          { $set: { lockedByPayrollRunId: run._id.toString() } },
          { session: session || undefined }
        ).setOptions({ tenantContext: { tenantId: actor.tenantId } });
        run.lockedAt = now;
      }

      if (targetStage === 'DISBURSED') {
        if (run.status !== 'FINALIZED' && run.status !== 'LOCKED' && run.status !== 'FINANCE_APPROVED') {
          throw new ValidationError(
            `Payroll run must be FINANCE_APPROVED, FINALIZED, or LOCKED before disbursement (current: ${run.status}).`
          );
        }
        const lines = await HrmsPayrollLineModel.find({ tenantId: actor.tenantId, runId: run._id })
          .session(session)
          .setOptions({ tenantContext: { tenantId: actor.tenantId } });

        for (const line of lines) {
          for (const rec of line.loanRecoveriesApplied || []) {
            const loan = await HrmsAdvanceLoanModel.findOne({
              _id: rec.loanId,
              tenantId: actor.tenantId,
            })
              .session(session)
              .setOptions({ tenantContext: { tenantId: actor.tenantId } });
            if (loan && loan.status === 'ACTIVE') {
              const applied = Math.min(loan.outstandingMinor, rec.amountMinor);
              loan.recoveredMinor += applied;
              loan.outstandingMinor = Math.max(0, loan.outstandingMinor - applied);
              if (loan.outstandingMinor === 0) loan.status = 'SETTLED';
              await loan.save({ session: session || undefined });

              await HrmsLoanLedgerModel.create(
                [
                  {
                    tenantId: actor.tenantId,
                    loanId: loan._id,
                    staffId: loan.staffId,
                    txType: 'PAYROLL_EMI',
                    amountMinor: -applied,
                    balanceAfterMinor: loan.outstandingMinor,
                    referenceId: run.runNo,
                    actor: actor.email,
                  },
                ],
                { session: session || undefined }
              );
            }
          }
          line.paymentStatus = 'DISPATCHED';
          line.transactionRef = `PAY-${run.runNo}-${line.staffId.toString().slice(-6)}`;
          await line.save({ session: session || undefined });
        }

        run.disbursedAt = now;
        await OutboxService.recordEvent(
          {
            tenantId: actor.tenantId,
            eventType: 'HRMS_PAYROLL_DISBURSED',
            routingKey: 'hrms.payroll.disbursed',
            payload: { runId: run._id.toString(), runNo: run.runNo, monthYear: run.monthYear, totalNetPay: run.totalNetPay },
          },
          session || undefined
        );
      }

      if (targetStage === 'REVERSED') {
        await HrmsAttendanceDailyModel.updateMany(
          { tenantId: actor.tenantId, lockedByPayrollRunId: run._id.toString() },
          { $unset: { lockedByPayrollRunId: '' } },
          { session: session || undefined }
        ).setOptions({ tenantContext: { tenantId: actor.tenantId } });

        await HrmsPayrollLineModel.updateMany(
          { tenantId: actor.tenantId, runId: run._id },
          { $set: { paymentStatus: 'REVERSED' } },
          { session: session || undefined }
        ).setOptions({ tenantContext: { tenantId: actor.tenantId } });

        run.reversedAt = now;
        run.reversalReason = notes || 'Reversed by Finance / Admin';
      }

      run.status = targetStage;
      run.approvalHistory.push({
        stage: targetStage,
        actor: actor.email,
        role: actor.role,
        actedAt: now,
        notes,
      });
      await run.save({ session: session || undefined });

      if (
        targetStage === 'FINANCE_APPROVED' ||
        targetStage === 'FINALIZED' ||
        targetStage === 'DISBURSED' ||
        targetStage === 'REVERSED'
      ) {
        const grossPay = Number(run.totalGross || 0);
        const netPay = Number(run.totalNetPay || 0);
        const deductionsTotal = Number(run.totalDeductions || Math.max(0, roundMoney(grossPay - netPay)));
        await FinanceService.postPayrollGLFromHrms(
          { tenantId: actor.tenantId, email: actor.email, role: actor.role },
          {
            runNo: run.runNo,
            monthYear: run.monthYear,
            grossPay,
            netPay,
            deductionsTotal,
            stage: targetStage,
            session,
          }
        );
      }

      await AuditLogModel.create(
        [
          {
            tenantId: actor.tenantId,
            userId: actor.userId,
            userEmail: actor.email,
            action: `HRMS_PAYROLL_${targetStage}`,
            module: 'HRMS',
            resourceId: run._id.toString(),
            metadata: { runNo: run.runNo, monthYear: run.monthYear, notes },
          },
        ],
        { session: session || undefined }
      );

      return run;
    });
  }

  // ---------------- SALARY REVISIONS, REIMBURSEMENTS, ONBOARDING, EXIT & ANALYTICS ----------------
  static async requestSalaryRevision(actor: HrmsActorContext, input: Record<string, any>) {
    const staff = await StaffProfileModel.findOne({ _id: input.staffId, tenantId: actor.tenantId })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (!staff) throw new NotFoundError('Staff profile not found');

    return HrmsSalaryRevisionModel.create({
      tenantId: actor.tenantId,
      staffId: staff._id,
      staffName: staff.fullName,
      effectiveFromDate: input.effectiveFromDate,
      oldSnapshot: {
        basicPay: staff.basicPay,
        hra: staff.hra,
        da: staff.da,
        teachingAllowance: staff.teachingAllowance,
      },
      newSnapshot: input.newSnapshot,
      reason: input.reason,
      requestedBy: actor.email,
      status: 'PENDING',
    });
  }

  static async reviewSalaryRevision(
    actor: HrmsActorContext,
    revisionId: string,
    decision: 'APPROVED' | 'REJECTED'
  ) {
    return runWithOptionalTransaction(async (session) => {
      const rev = await HrmsSalaryRevisionModel.findOne({ _id: revisionId, tenantId: actor.tenantId })
        .session(session)
        .setOptions({ tenantContext: { tenantId: actor.tenantId } });
      if (!rev) throw new NotFoundError('Salary revision not found');
      if (rev.status !== 'PENDING') throw new ConflictError(`Revision already ${rev.status}`);

      if (decision === 'APPROVED' && rev.newSnapshot) {
        const s: any = rev.newSnapshot;
        await StaffProfileModel.updateOne(
          { _id: rev.staffId, tenantId: actor.tenantId },
          {
            $set: {
              ...(s.basicPay != null ? { basicPay: s.basicPay } : {}),
              ...(s.hra != null ? { hra: s.hra } : {}),
              ...(s.da != null ? { da: s.da } : {}),
              ...(s.teachingAllowance != null ? { teachingAllowance: s.teachingAllowance } : {}),
            },
          },
          { session: session || undefined }
        ).setOptions({ tenantContext: { tenantId: actor.tenantId } });
      }
      rev.status = decision;
      rev.approvedBy = actor.email;
      rev.approvedAt = new Date().toISOString();
      await rev.save({ session: session || undefined });
      return rev;
    });
  }

  static async initiateExitSettlement(
    actor: HrmsActorContext,
    input: {
      staffId: string;
      resignationDate: string;
      lastWorkingDate: string;
      noticePeriodDays?: number;
      reason: string;
    }
  ) {
    const staff = await StaffProfileModel.findOne({ _id: input.staffId, tenantId: actor.tenantId })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    if (!staff) throw new NotFoundError('Staff profile not found');

    const activeLoans = await HrmsAdvanceLoanModel.find({
      tenantId: actor.tenantId,
      staffId: staff._id,
      status: 'ACTIVE',
    })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    const loanRecoveryDeducted = fromMinorUnits(
      activeLoans.reduce((s, l) => s + l.outstandingMinor, 0)
    );

    const balDoc: any = await HrmsLeaveBalanceModel.findOne({
      tenantId: actor.tenantId,
      staffId: staff._id,
    })
      .setOptions({ tenantContext: { tenantId: actor.tenantId } })
      .lean();
    const encashablePlDays = Number(balDoc?.balances?.PL || 0);
    const perDay = roundMoney((staff.basicPay + staff.da) / 30);
    const leaveEncashmentAmount = roundMoney(encashablePlDays * perDay);
    const netFinalSettlement = Math.max(0, roundMoney(leaveEncashmentAmount - loanRecoveryDeducted));

    return HrmsExitSettlementModel.create({
      tenantId: actor.tenantId,
      staffId: staff._id,
      staffName: staff.fullName,
      resignationDate: input.resignationDate,
      lastWorkingDate: input.lastWorkingDate,
      noticePeriodDays: input.noticePeriodDays || 30,
      reason: input.reason,
      leaveEncashmentAmount,
      loanRecoveryDeducted,
      netFinalSettlement,
      status: 'INITIATED',
    });
  }

  static async finalizeExitSettlement(actor: HrmsActorContext, exitId: string) {
    return runWithOptionalTransaction(async (session) => {
      const exitDoc = await HrmsExitSettlementModel.findOne({ _id: exitId, tenantId: actor.tenantId })
        .session(session)
        .setOptions({ tenantContext: { tenantId: actor.tenantId } });
      if (!exitDoc) throw new NotFoundError('Exit record not found');
      if (exitDoc.status === 'SETTLED') throw new ConflictError('Exit settlement already completed.');

      // Recover active loans cleanly
      const activeLoans = await HrmsAdvanceLoanModel.find({
        tenantId: actor.tenantId,
        staffId: exitDoc.staffId,
        status: 'ACTIVE',
      })
        .session(session)
        .setOptions({ tenantContext: { tenantId: actor.tenantId } });
      for (const loan of activeLoans) {
        const applied = loan.outstandingMinor;
        loan.recoveredMinor += applied;
        loan.outstandingMinor = 0;
        loan.status = 'SETTLED';
        await loan.save({ session: session || undefined });
        await HrmsLoanLedgerModel.create(
          [
            {
              tenantId: actor.tenantId,
              loanId: loan._id,
              staffId: loan.staffId,
              txType: 'FF_RECOVERY',
              amountMinor: -applied,
              balanceAfterMinor: 0,
              referenceId: exitDoc._id.toString(),
              actor: actor.email,
            },
          ],
          { session: session || undefined }
        );
      }

      // Terminate staff access cleanly
      await StaffProfileModel.updateOne(
        { _id: exitDoc.staffId, tenantId: actor.tenantId },
        { $set: { accountStatus: 'EXITED' } },
        { session: session || undefined }
      ).setOptions({ tenantContext: { tenantId: actor.tenantId } });

      exitDoc.managerApproved = true;
      exitDoc.hrApproved = true;
      exitDoc.assetCleared = true;
      exitDoc.status = 'SETTLED';
      exitDoc.settledAt = new Date().toISOString();
      exitDoc.relievingLetterRef = `REL-${exitDoc._id.toString().slice(-6).toUpperCase()}`;
      await exitDoc.save({ session: session || undefined });
      return exitDoc;
    });
  }

  static async getHrAnalyticsOverview(tenantId: string, monthYear: string) {
    const [staffCount, dailyRows, runs, activeLoans] = await Promise.all([
      StaffProfileModel.countDocuments({ tenantId, accountStatus: { $ne: 'EXITED' } }).setOptions({
        tenantContext: { tenantId },
      }),
      HrmsAttendanceDailyModel.find({ tenantId, date: { $regex: `^${monthYear}-` } })
        .setOptions({ tenantContext: { tenantId } })
        .lean(),
      HrmsPayrollRunModel.find({ tenantId, monthYear })
        .setOptions({ tenantContext: { tenantId } })
        .lean(),
      HrmsAdvanceLoanModel.find({ tenantId, status: 'ACTIVE' })
        .setOptions({ tenantContext: { tenantId } })
        .lean(),
    ]);

    const lateCount = dailyRows.filter((r) => r.status === 'L' || r.lateMinutes > 0).length;
    const absentCount = dailyRows.filter((r) => r.status === 'A' || r.status === 'UL').length;
    const totalOtHours = roundMoney(
      dailyRows.reduce((s, r) => s + (r.overtimeMinutes || 0), 0) / 60
    );
    const outstandingAdvances = fromMinorUnits(
      activeLoans.reduce((s, l) => s + l.outstandingMinor, 0)
    );

    return {
      monthYear,
      activeStaffCount: staffCount,
      attendanceRecordsCount: dailyRows.length,
      lateCount,
      absentCount,
      totalOtHours,
      payrollRunsCount: runs.length,
      latestPayrollTotalNet: runs[0]?.totalNetPay || 0,
      outstandingAdvances,
    };
  }

  // ---------------- EMPLOYEE SELF-SERVICE (STRICTLY SELF-OWNED BY userId) ----------------
  static async resolveSelfProfile(tenantId: string, userId: string) {
    const profile = await StaffProfileModel.findOne({ tenantId, userId })
      .setOptions({ tenantContext: { tenantId } })
      .lean();
    if (!profile) {
      throw new ForbiddenError('No staff profile linked to your user account in this tenant.');
    }
    return profile;
  }

  static async getMyPayslips(tenantId: string, userId: string) {
    const profile = await this.resolveSelfProfile(tenantId, userId);
    return HrmsPayrollLineModel.find({ tenantId, staffId: profile._id })
      .setOptions({ tenantContext: { tenantId } })
      .sort({ monthYear: -1 })
      .lean();
  }

  // ---------------- PAYMENT SETTLEMENT, FAILURE / REVERSAL & BIOMETRIC REGISTRY ----------------
  static async reconcilePayrollLinePayment(
    actor: HrmsActorContext,
    lineId: string,
    input: {
      paymentStatus: 'SETTLED' | 'FAILED' | 'REVERSED';
      bankUtr?: string;
      notes?: string;
    }
  ) {
    return runWithOptionalTransaction(async (session) => {
      const line = await HrmsPayrollLineModel.findOne({ _id: lineId, tenantId: actor.tenantId })
        .session(session)
        .setOptions({ tenantContext: { tenantId: actor.tenantId } });
      if (!line) throw new NotFoundError('Payroll line item not found');

      const prevStatus = line.paymentStatus;
      line.paymentStatus = input.paymentStatus;
      if (input.bankUtr) line.bankUtr = input.bankUtr;
      if (input.paymentStatus === 'SETTLED') {
        line.settledAt = new Date().toISOString();
      }

      // If payment failed or reversed after EMI deduction, restore outstanding balance cleanly
      if (
        (input.paymentStatus === 'FAILED' || input.paymentStatus === 'REVERSED') &&
        prevStatus === 'DISPATCHED'
      ) {
        for (const rec of line.loanRecoveriesApplied || []) {
          const loan = await HrmsAdvanceLoanModel.findOne({
            _id: rec.loanId,
            tenantId: actor.tenantId,
          })
            .session(session)
            .setOptions({ tenantContext: { tenantId: actor.tenantId } });
          if (loan) {
            loan.recoveredMinor = Math.max(0, loan.recoveredMinor - rec.amountMinor);
            loan.outstandingMinor += rec.amountMinor;
            loan.status = 'ACTIVE';
            await loan.save({ session: session || undefined });

            await HrmsLoanLedgerModel.create(
              [
                {
                  tenantId: actor.tenantId,
                  loanId: loan._id,
                  staffId: loan.staffId,
                  txType: 'REVERSAL',
                  amountMinor: rec.amountMinor,
                  balanceAfterMinor: loan.outstandingMinor,
                  referenceId: line._id.toString(),
                  actor: actor.email,
                },
              ],
              { session: session || undefined }
            );
          }
        }
      }

      await line.save({ session: session || undefined });
      await AuditLogModel.create(
        [
          {
            tenantId: actor.tenantId,
            userId: actor.userId,
            userEmail: actor.email,
            action: `HRMS_PAYMENT_${input.paymentStatus}`,
            module: 'HRMS',
            resourceId: line._id.toString(),
            metadata: { prevStatus, bankUtr: input.bankUtr, notes: input.notes },
          },
        ],
        { session: session || undefined }
      );
      return line;
    });
  }

  static async registerBiometricDevice(
    actor: HrmsActorContext,
    input: {
      deviceCode: string;
      vendorAdapter: 'ESSL_BIOTIME' | 'ZKTECO_PUSH' | 'PAGARBOOK_LENS' | 'PAGARBOOK_ID' | 'GENERIC_WEBHOOK';
      branchId?: string;
      locationName: string;
      apiKeyHash: string;
    }
  ) {
    return HrmsBiometricDeviceModel.findOneAndUpdate(
      { tenantId: actor.tenantId, deviceCode: input.deviceCode },
      { $set: { ...input, tenantId: actor.tenantId, lastHeartbeatAt: new Date().toISOString() } },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: actor.tenantId } });
  }

  static async listBiometricDevicesAndLogs(tenantId: string) {
    const [devices, logs] = await Promise.all([
      HrmsBiometricDeviceModel.find({ tenantId })
        .setOptions({ tenantContext: { tenantId } })
        .lean(),
      HrmsBiometricSyncLogModel.find({ tenantId })
        .setOptions({ tenantContext: { tenantId } })
        .sort({ createdAt: -1 })
        .limit(25)
        .lean(),
    ]);
    return { devices, logs };
  }

  static async getForm24QSummary(tenantId: string, quarterYear: string) {
    const lines = await HrmsPayrollLineModel.find({
      tenantId,
      monthYear: { $regex: `^${quarterYear.slice(0, 4)}-` },
    })
      .setOptions({ tenantContext: { tenantId } })
      .lean();
    let totalGross = 0;
    let totalTds = 0;
    let totalEpf = 0;
    for (const l of lines) {
      const snap: any = l.snapshot || {};
      totalGross += Number(snap.grossEarnings || 0);
      totalTds += Number(snap.tdsDeduction || 0);
      totalEpf += Number(snap.epfDeduction || 0);
    }
    return {
      quarterYear,
      payslipsCount: lines.length,
      totalGross: roundMoney(totalGross),
      totalTdsDeducted: roundMoney(totalTds),
      totalEpfEmployee: roundMoney(totalEpf),
    };
  }
}
