import { Router } from 'express';
import { UserRole } from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { requireRoles } from '../../common/guards/rbac.guard';
import { requireAnyModuleAccess } from '../../common/guards/entitlement.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { ExaminationController } from './examination.controller';

const router = Router();
router.use(authGuard, tenantContextMiddleware, requireAnyModuleAccess(['examinations', 'results']));

const ADMIN_OR_COORD = requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER);
const FACULTY_AND_ADMIN = requireRoles(
  UserRole.TENANT_OWNER,
  UserRole.TENANT_ADMIN,
  UserRole.MANAGER,
  UserRole.EMPLOYEE
);
const ALL_CAMPUS_ROLES = requireRoles(
  UserRole.TENANT_OWNER,
  UserRole.TENANT_ADMIN,
  UserRole.MANAGER,
  UserRole.EMPLOYEE,
  UserRole.CUSTOMER
);

// Config & Settings
router.get('/types', ALL_CAMPUS_ROLES, ExaminationController.listTypes);
router.post('/types', ADMIN_OR_COORD, ExaminationController.createType);
router.get('/grading-schemes', ALL_CAMPUS_ROLES, ExaminationController.listGradingSchemes);
router.post('/grading-schemes', ADMIN_OR_COORD, ExaminationController.upsertGradingScheme);
router.get('/calculation-policies', ALL_CAMPUS_ROLES, ExaminationController.listPolicies);
router.post('/calculation-policies', ADMIN_OR_COORD, ExaminationController.upsertPolicy);
router.get('/settings', ALL_CAMPUS_ROLES, ExaminationController.getSettings);
router.put('/settings', ADMIN_OR_COORD, ExaminationController.updateSettings);

// Rooms & Layouts
router.get('/rooms', ALL_CAMPUS_ROLES, ExaminationController.listRooms);
router.post('/rooms', ADMIN_OR_COORD, ExaminationController.upsertRoom);

// Examinations & Timetables
router.get('/', ALL_CAMPUS_ROLES, ExaminationController.listExaminations);
router.post('/', ADMIN_OR_COORD, ExaminationController.createExamination);
router.put('/:id/timetable', ADMIN_OR_COORD, ExaminationController.updateTimetable);
router.post('/:id/timetable/publish', ADMIN_OR_COORD, ExaminationController.publishTimetable);

// Seating Arrangement
router.get('/:id/seating', ALL_CAMPUS_ROLES, ExaminationController.listSeating);
router.post('/:id/seating/generate', ADMIN_OR_COORD, ExaminationController.generateSeating);
router.post('/:id/seating/swap', ADMIN_OR_COORD, ExaminationController.swapSeating);

// Invigilators & Attendance
router.get('/:id/invigilators', FACULTY_AND_ADMIN, ExaminationController.listInvigilators);
router.post('/:id/invigilators', ADMIN_OR_COORD, ExaminationController.assignInvigilator);
router.get('/:id/attendance', FACULTY_AND_ADMIN, ExaminationController.listAttendance);
router.post('/:id/attendance', FACULTY_AND_ADMIN, ExaminationController.recordAttendance);

// Marks Entry, Review & Correction Logs
router.get('/:id/marks', FACULTY_AND_ADMIN, ExaminationController.listMarks);
router.post('/:id/marks', FACULTY_AND_ADMIN, ExaminationController.upsertMarks);
router.post('/:id/marks/review', FACULTY_AND_ADMIN, ExaminationController.reviewMarks);
router.get('/:id/correction-logs', ADMIN_OR_COORD, ExaminationController.listCorrectionLogs);

// Results & Publication (RBAC-filtered per student/parent/admin)
router.get('/:id/results', ALL_CAMPUS_ROLES, ExaminationController.listResults);
router.post('/:id/results/calculate', ADMIN_OR_COORD, ExaminationController.calculateResults);
router.post('/:id/results/publish', requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN), ExaminationController.publishResults);

export const examinationRoutes = router;
