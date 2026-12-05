import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { UserRole } from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { requireRoles } from '../../common/guards/rbac.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { AttendanceRecordModel } from '../../database/models/attendance-record.model';
import { HrmsStudentLeaveModel } from '../../database/models/hrms.model';
import { ConflictError, NotFoundError } from '../../common/errors/app-error';
import { sendCreated, sendSuccess } from '../../common/utils/response';

const router = Router();
router.use(authGuard, tenantContextMiddleware);

const ALL_CAMPUS = requireRoles(
  UserRole.TENANT_OWNER,
  UserRole.TENANT_ADMIN,
  UserRole.MANAGER,
  UserRole.EMPLOYEE,
  UserRole.CUSTOMER
);
const STAFF_REVIEWERS = requireRoles(
  UserRole.TENANT_OWNER,
  UserRole.TENANT_ADMIN,
  UserRole.MANAGER,
  UserRole.EMPLOYEE
);

const StudentLeaveSchema = z.object({
  studentId: z.string().min(1),
  studentName: z.string().min(1),
  rollNo: z.string().min(1),
  cohort: z.string().min(1),
  submittedByRole: z.enum(['STUDENT', 'PARENT']),
  submittedByName: z.string().min(1),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  leaveType: z.enum(['MEDICAL', 'FAMILY_EVENT', 'COMPETITION', 'CASUAL']),
  reason: z.string().min(3),
});

router.get('/records', ALL_CAMPUS, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query: any = { tenantId: req.tenantContext!.tenantId };
    if (req.query.date) query.date = req.query.date;
    if (req.query.classId) query.classId = req.query.classId;
    const rows = await AttendanceRecordModel.find(query)
      .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } })
      .sort({ date: -1 })
      .lean();

    // Customers (students/parents) see only matching student entries
    if (req.tenantContext!.role === UserRole.CUSTOMER && req.query.studentId) {
      const targetId = String(req.query.studentId);
      const scoped = rows.map((r) => ({
        ...r,
        students: (r.students || []).filter((s: any) => s.studentId === targetId),
      }));
      sendSuccess(res, scoped);
      return;
    }

    sendSuccess(res, rows);
  } catch (err) {
    next(err);
  }
});

router.get('/leaves', ALL_CAMPUS, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query: any = { tenantId: req.tenantContext!.tenantId };
    if (req.tenantContext!.role === UserRole.CUSTOMER) {
      query.submittedByUserId = req.tenantContext!.userId;
    } else if (req.query.studentId) {
      query.studentId = req.query.studentId;
    }
    const rows = await HrmsStudentLeaveModel.find(query)
      .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } })
      .sort({ createdAt: -1 })
      .lean();
    sendSuccess(res, rows);
  } catch (err) {
    next(err);
  }
});

router.post('/leaves', ALL_CAMPUS, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = StudentLeaveSchema.parse(req.body);
    const created = await HrmsStudentLeaveModel.create({
      ...payload,
      tenantId: req.tenantContext!.tenantId,
      submittedByUserId: req.tenantContext!.userId,
      status: 'PENDING',
    });
    sendCreated(res, created, 'Student leave application submitted');
  } catch (err) {
    next(err);
  }
});

router.patch('/leaves/:id/review', STAFF_REVIEWERS, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { decision } = z.object({ decision: z.enum(['APPROVED', 'REJECTED']) }).parse(req.body);
    const leave = await HrmsStudentLeaveModel.findOne({
      _id: req.params.id,
      tenantId: req.tenantContext!.tenantId,
    }).setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
    if (!leave) throw new NotFoundError('Student leave application not found');
    if (leave.status !== 'PENDING') throw new ConflictError(`Leave already ${leave.status}`);

    leave.status = decision;
    leave.reviewedBy = req.user?.email || 'Teacher';
    leave.reviewedAt = new Date().toISOString();
    await leave.save();

    if (decision === 'APPROVED') {
      // Sync daily excused status across date range cleanly
      const start = new Date(`${leave.fromDate}T00:00:00Z`);
      const end = new Date(`${leave.toDate}T00:00:00Z`);
      while (start <= end) {
        const ds = start.toISOString().slice(0, 10);
        await AttendanceRecordModel.findOneAndUpdate(
          {
            tenantId: req.tenantContext!.tenantId,
            classId: leave.cohort,
            date: ds,
            period: 'Daily Roll',
          },
          {
            $setOnInsert: {
              tenantId: req.tenantContext!.tenantId,
              classId: leave.cohort,
              className: leave.cohort,
              section: 'A',
              subjectId: 'General Roll',
              teacherId: req.tenantContext!.userId,
              teacherName: req.user?.email || 'Class Teacher',
              date: ds,
              period: 'Daily Roll',
              isLocked: false,
            },
            $push: {
              students: {
                studentId: leave.studentId,
                rollNo: leave.rollNo,
                studentName: leave.studentName,
                status: 'E',
                remarks: `Approved ${leave.leaveType}: ${leave.reason}`,
              },
            },
          },
          { upsert: true }
        ).setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
        start.setUTCDate(start.getUTCDate() + 1);
      }
    }

    sendSuccess(res, leave, `Student leave ${decision}`);
  } catch (err) {
    next(err);
  }
});

export const studentAttendanceRoutes = router;
