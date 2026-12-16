import express, { Application, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env';
import { errorHandler } from './common/middleware/error-handler.middleware';
import { NotFoundError } from './common/errors/app-error';
import { TenantModel } from './database/models/tenant.model';
import { authRoutes } from './modules/auth/auth.routes';
import { tenantRoutes } from './modules/tenants/tenant.routes';
import { superAdminRoutes } from './modules/super-admin/super-admin.routes';
import { teacherRoutes } from './modules/teacher/teacher.routes';
import { reportCardRoutes } from './modules/report-cards/report-card.routes';
import { timetableRoutes } from './modules/timetable/timetable.routes';
import { examinationRoutes } from './modules/examination/examination.routes';
import { seatingPlannerRoutes } from './modules/seating-planner/seating-planner.routes';
import { financeRoutes } from './modules/finance/finance.routes';
import { staffRoutes } from './modules/staff/staff.routes';
import { hrmsRoutes } from './modules/hrms/hrms.routes';
import { essRoutes } from './modules/hrms/ess.routes';
import { studentAttendanceRoutes } from './modules/hrms/student-attendance.routes';
import { gateVisitorRoutes } from './modules/gate-visitors/gate-visitor.routes';
import { publicJobsRoutes } from './modules/jobs/public-jobs.routes';
import { jobSeekersRoutes } from './modules/jobs/job-seekers.routes';
import { applicationsRoutes } from './modules/jobs/applications.routes';
import { employersRoutes } from './modules/jobs/employers.routes';
import { interviewsRoutes } from './modules/jobs/interviews.routes';
import {
  adminJobsRoutes,
  jobsNotificationsRoutes,
  jobsReportsRoutes,
} from './modules/jobs/admin-jobs.routes';
import { publicLeadsRoutes, superAdminLeadsRoutes } from './modules/leads/leads.routes';

export function createApp(): Application {
  const app = express();

  // Public cross-origin lead capture & embeddable widget script (for barinatech.online + external sites)
  app.use(
    `${env.API_PREFIX}/leads/public`,
    helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }),
    cors({
      origin: '*',
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-Barina-Widget-Key'],
    }),
    express.json({ limit: '1mb' }),
    publicLeadsRoutes
  );

  // Security Middleware
  app.use(helmet());
  const staticOrigins = [env.CLIENT_URL, env.SUPER_ADMIN_URL].map((u) => {
    try {
      return new URL(u).origin;
    } catch {
      return u;
    }
  });
  app.use(
    cors({
      origin: async (requestOrigin, callback) => {
        if (!requestOrigin) return callback(null, true);
        if (staticOrigins.includes(requestOrigin)) return callback(null, true);
        try {
          const hostname = new URL(requestOrigin).hostname.toLowerCase();
          if (env.NODE_ENV !== 'production' && (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.local'))) {
            return callback(null, true);
          }
          const verifiedTenant = await TenantModel.exists({
            customDomain: hostname,
            'branding.domainVerified': true,
          });
          if (verifiedTenant) return callback(null, true);
        } catch {
          // Malformed origin rejected cleanly below
        }
        return callback(new Error(`Origin ${requestOrigin} not permitted by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-Id', 'X-Branch-Id', 'X-Tenant-Host'],
    })
  );

  // Body Parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Basic Liveness / Readiness Health Check
  const healthCheckHandler = (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'healthy',
      platform: 'BusinessOS',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  };

  app.get('/health', healthCheckHandler);
  app.get(`${env.API_PREFIX}/health`, healthCheckHandler);

  // Register Core Module Routes
  app.use(`${env.API_PREFIX}/auth`, authRoutes);
  app.use(`${env.API_PREFIX}/tenants`, tenantRoutes);
  app.use(`${env.API_PREFIX}/super-admin`, adminJobsRoutes);
  app.use(`${env.API_PREFIX}/super-admin/leads`, superAdminLeadsRoutes);
  app.use(`${env.API_PREFIX}/super-admin`, superAdminRoutes);
  app.use(`${env.API_PREFIX}/teacher`, teacherRoutes);
  app.use(`${env.API_PREFIX}/report-cards`, reportCardRoutes);
  app.use(`${env.API_PREFIX}/timetable`, timetableRoutes);
  app.use(`${env.API_PREFIX}/seating-planner`, seatingPlannerRoutes);
  app.use(`${env.API_PREFIX}/examinations`, examinationRoutes);
  app.use(`${env.API_PREFIX}/finance`, financeRoutes);
  app.use(`${env.API_PREFIX}/staff`, staffRoutes);
  app.use(`${env.API_PREFIX}/hrms`, hrmsRoutes);
  app.use(`${env.API_PREFIX}/ess`, essRoutes);
  app.use(`${env.API_PREFIX}/student-attendance`, studentAttendanceRoutes);
  app.use(`${env.API_PREFIX}/gate-visitors`, gateVisitorRoutes);

  // Barina Jobs Marketplace Modules
  app.use(`${env.API_PREFIX}/jobs`, publicJobsRoutes);
  app.use(`${env.API_PREFIX}/job-seekers`, jobSeekersRoutes);
  app.use(`${env.API_PREFIX}/applications`, applicationsRoutes);
  app.use(`${env.API_PREFIX}/employers`, employersRoutes);
  app.use(`${env.API_PREFIX}/interviews`, interviewsRoutes);
  app.use(`${env.API_PREFIX}/jobs-reports`, jobsReportsRoutes);
  app.use(`${env.API_PREFIX}/jobs-notifications`, jobsNotificationsRoutes);

  // Handle Undefined Routes
  app.use((req: Request) => {
    throw new NotFoundError(`Endpoint not found: ${req.method} ${req.originalUrl}`);
  });

  // Central Error Handler
  app.use(errorHandler);

  return app;
}
