import { Router } from 'express';
import { TeacherController } from './teacher.controller';
import { authGuard } from '../../common/guards/auth.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { requireRoles } from '../../common/guards/rbac.guard';
import { UserRole } from '@businessos/shared';

const router = Router();

// Apply auth guard and tenant isolation context to all teacher endpoints
router.use(authGuard, tenantContextMiddleware);

// Restrict to Teacher, Staff, or Institution Administrators
router.use(
  requireRoles(
    UserRole.EMPLOYEE,
    UserRole.MANAGER,
    UserRole.TENANT_ADMIN,
    UserRole.TENANT_OWNER
  )
);

// Teacher Dashboard & KPIs
router.get('/dashboard', TeacherController.getDashboard);

// Assigned Classes & Classrooms
router.get('/classes', TeacherController.getClasses);

// Attendance submission (validates duplicates & locked records)
router.post('/attendance', TeacherController.submitAttendance);

// Assignments & Homework
router.post('/assignments', TeacherController.createAssignment);

// AI Teaching Assistant
router.post('/ai-assistant', TeacherController.generateWithAI);

export const teacherRoutes = router;
