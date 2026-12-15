import { NextFunction, Request, Response, Router } from 'express';
import { z } from 'zod';
import {
  ApplicationStatus,
  CreateJobCategorySchema,
  CreateJobLocationSchema,
  CreateJobReportSchema,
  EmployerVerificationStatus,
  JOBS_SOCKET_EVENTS,
  JobListingStatus,
  JobReportStatus,
  MarketplacePolicySchema,
  ModeratorPermission,
} from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { superAdminGuard } from '../../common/guards/super-admin.guard';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { NotFoundError } from '../../common/errors/app-error';
import { UserModel } from '../../database/models/user.model';
import { AuditLogModel } from '../../database/models/audit-log.model';
import {
  EmployerProfileModel,
  EmployerVerificationModel,
  JobSubscriptionOrderModel,
  RecruiterAssignmentModel,
} from '../../database/models/jobs/employer.model';
import { JobListingModel } from '../../database/models/jobs/job-listing.model';
import { JobSeekerProfileModel } from '../../database/models/jobs/job-seeker.model';
import {
  InterviewModel,
  JobApplicationModel,
  JobNotificationModel,
  JobReportModel,
} from '../../database/models/jobs/job-application.model';
import {
  JobCategoryModel,
  JobLocationModel,
  MarketplaceSettingsModel,
} from '../../database/models/jobs/job-taxonomy.model';
import { requireJobsModerator } from './jobs.guards';
import {
  dispatchJobNotification,
  ensureJobsTaxonomySeeded,
  invalidatePublicJobsCache,
  recordJobsAudit,
  slugifyText,
} from './jobs.helpers';

// ----------------------------------------------------------------------------
// 1. SUPER ADMIN & MODERATOR MARKETPLACE ROUTES (/api/v1/super-admin/...)
// ----------------------------------------------------------------------------
export const adminJobsRoutes = Router();

adminJobsRoutes.get(
  '/jobs',
  authGuard,
  requireJobsModerator(ModeratorPermission.MODERATE_JOBS),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await ensureJobsTaxonomySeeded();
      const filter: Record<string, any> = { isDeleted: false };
      if (typeof req.query.status === 'string' && req.query.status.trim()) {
        filter.status = req.query.status.trim();
      }
      if (typeof req.query.city === 'string' && req.query.city.trim()) {
        filter['location.city'] = new RegExp(req.query.city.trim(), 'i');
      }
      const jobs = await JobListingModel.find(filter)
        .populate('categoryId', 'name slug')
        .populate('employerId', 'companyName verificationStatus subscriptionTier')
        .sort({ createdAt: -1 })
        .limit(150)
        .lean();
      sendSuccess(res, jobs);
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.post(
  '/jobs/:id/approve',
  authGuard,
  requireJobsModerator(ModeratorPermission.MODERATE_JOBS),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const job = await JobListingModel.findById(req.params.id);
      if (!job) throw new NotFoundError('Job listing not found');

      const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' }).lean();
      const expiryDays = settings?.defaultExpiryDays || 30;
      const now = new Date();

      job.status = JobListingStatus.PUBLISHED;
      job.approvedBy = req.user!.userId as any;
      job.approvedAt = now;
      job.publishedAt = job.publishedAt || now;
      job.expiresAt = job.expiresAt || new Date(now.getTime() + expiryDays * 86400000);
      job.moderationNotes =
        typeof req.body?.notes === 'string' ? req.body.notes : 'Approved by marketplace moderation';
      await job.save();

      await invalidatePublicJobsCache();
      await dispatchJobNotification({
        userId: job.createdBy.toString(),
        tenantId: job.tenantId.toString(),
        eventType: JOBS_SOCKET_EVENTS.JOB_PUBLISHED,
        title: 'Job Vacancy Approved & Published',
        message: `"${job.title}" is now live on Barina Jobs.`,
        actionUrl: `/jobs/${job.slug}`,
        metadata: { jobId: job._id.toString() },
      });
      await recordJobsAudit({
        tenantId: job.tenantId.toString(),
        userId: req.user!.userId,
        userEmail: req.user!.email,
        action: 'ADMIN_JOB_APPROVED',
        resourceId: job._id.toString(),
      });

      sendSuccess(res, job, 'Job approved and published');
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.post(
  '/jobs/:id/reject',
  authGuard,
  requireJobsModerator(ModeratorPermission.MODERATE_JOBS),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const reason = typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim()
        : 'Does not meet marketplace posting guidelines';
      const job = await JobListingModel.findByIdAndUpdate(
        req.params.id,
        { $set: { status: JobListingStatus.REJECTED, moderationNotes: reason } },
        { new: true }
      );
      if (!job) throw new NotFoundError('Job listing not found');

      await invalidatePublicJobsCache();
      await recordJobsAudit({
        tenantId: job.tenantId.toString(),
        userId: req.user!.userId,
        userEmail: req.user!.email,
        action: 'ADMIN_JOB_REJECTED',
        resourceId: job._id.toString(),
        metadata: { reason },
      });

      sendSuccess(res, job, 'Job rejected');
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.post(
  '/jobs/:id/suspend',
  authGuard,
  requireJobsModerator(ModeratorPermission.MODERATE_JOBS),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const reason = typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim()
        : 'Suspended by moderation team';
      const job = await JobListingModel.findByIdAndUpdate(
        req.params.id,
        { $set: { status: JobListingStatus.SUSPENDED, moderationNotes: reason } },
        { new: true }
      );
      if (!job) throw new NotFoundError('Job listing not found');
      await invalidatePublicJobsCache();
      await recordJobsAudit({
        tenantId: job.tenantId.toString(),
        userId: req.user!.userId,
        userEmail: req.user!.email,
        action: 'ADMIN_JOB_SUSPENDED',
        resourceId: job._id.toString(),
        metadata: { reason },
      });
      sendSuccess(res, job, 'Job suspended');
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.post(
  '/jobs/:id/feature',
  authGuard,
  superAdminGuard,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const isFeatured = Boolean(req.body?.isFeatured ?? true);
      const job = await JobListingModel.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            isFeatured,
            featuredUntil: isFeatured ? new Date(Date.now() + 30 * 86400000) : undefined,
          },
        },
        { new: true }
      );
      if (!job) throw new NotFoundError('Job listing not found');
      sendSuccess(res, job, isFeatured ? 'Marked as featured job' : 'Removed featured status');
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.get(
  '/employers',
  authGuard,
  requireJobsModerator(ModeratorPermission.REVIEW_EMPLOYERS),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const employers = await EmployerProfileModel.find().sort({ createdAt: -1 }).limit(150).lean();
      const verifications = await EmployerVerificationModel.find()
        .sort({ createdAt: -1 })
        .limit(150)
        .lean();
      sendSuccess(res, { employers, verifications });
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.post(
  '/employers/:id/verify',
  authGuard,
  requireJobsModerator(ModeratorPermission.REVIEW_EMPLOYERS),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = z
        .enum([
          EmployerVerificationStatus.VERIFIED,
          EmployerVerificationStatus.REJECTED,
          EmployerVerificationStatus.ADDITIONAL_INFO_REQUIRED,
        ])
        .parse(req.body?.status || EmployerVerificationStatus.VERIFIED);
      const notes = typeof req.body?.notes === 'string' ? req.body.notes : '';

      const employer = await EmployerProfileModel.findById(req.params.id);
      if (!employer) throw new NotFoundError('Employer profile not found');

      employer.verificationStatus = status;
      if (status === EmployerVerificationStatus.VERIFIED) {
        employer.verifiedAt = new Date();
      }
      await employer.save();

      await EmployerVerificationModel.updateMany(
        { employerId: employer._id, status: EmployerVerificationStatus.PENDING_REVIEW },
        {
          $set: {
            status,
            reviewedBy: req.user!.userId,
            reviewNotes: notes,
            reviewedAt: new Date(),
          },
        }
      );

      await JobListingModel.updateMany(
        { employerId: employer._id },
        { $set: { employerVerified: status === EmployerVerificationStatus.VERIFIED } }
      );

      await dispatchJobNotification({
        userId: employer.createdBy.toString(),
        tenantId: employer.tenantId.toString(),
        eventType: JOBS_SOCKET_EVENTS.EMPLOYER_VERIFICATION_UPDATED,
        title: `Employer Verification: ${status}`,
        message: notes || `Your company verification status is now ${status}.`,
        actionUrl: '/employer/verification',
      });

      await recordJobsAudit({
        tenantId: employer.tenantId.toString(),
        userId: req.user!.userId,
        userEmail: req.user!.email,
        action: 'ADMIN_EMPLOYER_VERIFICATION_REVIEWED',
        resourceId: employer._id.toString(),
        metadata: { status, notes },
      });

      sendSuccess(res, employer, `Employer verification marked ${status}`);
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.post(
  '/employers/:id/suspend',
  authGuard,
  requireJobsModerator(ModeratorPermission.REVIEW_EMPLOYERS),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const suspend = Boolean(req.body?.suspend ?? true);
      const reason = typeof req.body?.reason === 'string' ? req.body.reason : '';
      const employer = await EmployerProfileModel.findByIdAndUpdate(
        req.params.id,
        { $set: { isSuspended: suspend, suspensionReason: suspend ? reason : undefined } },
        { new: true }
      );
      if (!employer) throw new NotFoundError('Employer profile not found');

      if (suspend) {
        await JobListingModel.updateMany(
          { employerId: employer._id, status: JobListingStatus.PUBLISHED },
          { $set: { status: JobListingStatus.SUSPENDED, moderationNotes: 'Employer suspended' } }
        );
      }

      await invalidatePublicJobsCache();
      sendSuccess(res, employer, suspend ? 'Employer suspended' : 'Employer reactivated');
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.get(
  '/job-seekers',
  authGuard,
  requireJobsModerator(ModeratorPermission.VIEW_ANALYTICS),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const profiles = await JobSeekerProfileModel.find({ isDeleted: false })
        .populate('userId', 'firstName lastName email phone isActive createdAt')
        .sort({ createdAt: -1 })
        .limit(150)
        .lean();
      sendSuccess(res, profiles);
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.get(
  '/recruiters',
  authGuard,
  requireJobsModerator(ModeratorPermission.VIEW_ANALYTICS),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const recruiters = await RecruiterAssignmentModel.find()
        .populate('userId', 'firstName lastName email phone')
        .populate('employerId', 'companyName city district verificationStatus')
        .sort({ createdAt: -1 })
        .limit(150)
        .lean();
      sendSuccess(res, recruiters);
    } catch (err) {
      next(err);
    }
  }
);

// Dynamic Category CRUD
adminJobsRoutes.get(
  '/categories',
  authGuard,
  requireJobsModerator(),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      await ensureJobsTaxonomySeeded();
      const categories = await JobCategoryModel.find().sort({ sortOrder: 1, name: 1 }).lean();
      sendSuccess(res, categories);
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.post(
  '/categories',
  authGuard,
  requireJobsModerator(ModeratorPermission.MANAGE_CATEGORIES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = CreateJobCategorySchema.parse(req.body || {});
      const slug = input.slug ? slugifyText(input.slug) : slugifyText(input.name);
      const cat = await JobCategoryModel.create({
        ...input,
        slug,
        createdBy: req.user!.userId,
      });
      await invalidatePublicJobsCache();
      sendCreated(res, cat, 'Job category created');
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.put(
  '/categories/:id',
  authGuard,
  requireJobsModerator(ModeratorPermission.MANAGE_CATEGORIES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = CreateJobCategorySchema.partial().parse(req.body || {});
      const cat = await JobCategoryModel.findByIdAndUpdate(
        req.params.id,
        { $set: { ...input, updatedBy: req.user!.userId } },
        { new: true }
      );
      if (!cat) throw new NotFoundError('Job category not found');
      await invalidatePublicJobsCache();
      sendSuccess(res, cat, 'Job category updated');
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.delete(
  '/categories/:id',
  authGuard,
  superAdminGuard,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cat = await JobCategoryModel.findByIdAndUpdate(
        req.params.id,
        { $set: { isActive: false } },
        { new: true }
      );
      if (!cat) throw new NotFoundError('Job category not found');
      await invalidatePublicJobsCache();
      sendSuccess(res, cat, 'Job category deactivated');
    } catch (err) {
      next(err);
    }
  }
);

// Dynamic Location Management
adminJobsRoutes.get(
  '/locations',
  authGuard,
  requireJobsModerator(),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      await ensureJobsTaxonomySeeded();
      const locations = await JobLocationModel.find()
        .sort({ isPrimaryLaunchCity: -1, state: 1, district: 1, city: 1 })
        .lean();
      sendSuccess(res, locations);
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.post(
  '/locations',
  authGuard,
  requireJobsModerator(ModeratorPermission.MANAGE_CATEGORIES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = CreateJobLocationSchema.parse(req.body || {});
      const loc = await JobLocationModel.create(input);
      await invalidatePublicJobsCache();
      sendCreated(res, loc, 'Location added to marketplace');
    } catch (err) {
      next(err);
    }
  }
);

// Reports / Fraud Review
adminJobsRoutes.get(
  '/marketplace/reports',
  authGuard,
  requireJobsModerator(ModeratorPermission.REVIEW_REPORTS),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const reports = await JobReportModel.find()
        .populate('reporterId', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .limit(150)
        .lean();
      sendSuccess(res, reports);
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.post(
  '/marketplace/reports/:id/resolve',
  authGuard,
  requireJobsModerator(ModeratorPermission.REVIEW_REPORTS),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = z.nativeEnum(JobReportStatus).parse(req.body?.status || JobReportStatus.ACTION_TAKEN);
      const resolutionNotes = typeof req.body?.resolutionNotes === 'string' ? req.body.resolutionNotes : '';
      const report = await JobReportModel.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            status,
            resolutionNotes,
            reviewedBy: req.user!.userId,
            resolvedAt: new Date(),
          },
        },
        { new: true }
      );
      if (!report) throw new NotFoundError('Report not found');

      await recordJobsAudit({
        userId: req.user!.userId,
        userEmail: req.user!.email,
        action: 'ADMIN_REPORT_RESOLVED',
        resourceId: report._id.toString(),
        metadata: { status, resolutionNotes },
      });

      sendSuccess(res, report, 'Report updated');
    } catch (err) {
      next(err);
    }
  }
);

// Real Persisted Marketplace Analytics (Section 20)
adminJobsRoutes.get(
  '/marketplace/analytics',
  authGuard,
  requireJobsModerator(ModeratorPermission.VIEW_ANALYTICS),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await ensureJobsTaxonomySeeded();
      const jobFilter: Record<string, any> = { isDeleted: false };
      if (typeof req.query.city === 'string' && req.query.city.trim()) {
        jobFilter['location.city'] = new RegExp(req.query.city.trim(), 'i');
      }
      if (typeof req.query.district === 'string' && req.query.district.trim()) {
        jobFilter['location.district'] = new RegExp(req.query.district.trim(), 'i');
      }

      const [
        totalCandidates,
        totalEmployers,
        verifiedEmployers,
        pendingVerification,
        totalListings,
        publishedJobs,
        pendingApprovals,
        rejectedListings,
        expiredVacancies,
        totalApplications,
        interviewsScheduled,
        successfulHires,
        ordersAgg,
        appsByCity,
        appsByCategory,
        orders,
      ] = await Promise.all([
        JobSeekerProfileModel.countDocuments({ isDeleted: false }),
        EmployerProfileModel.countDocuments(),
        EmployerProfileModel.countDocuments({ verificationStatus: EmployerVerificationStatus.VERIFIED }),
        EmployerProfileModel.countDocuments({ verificationStatus: EmployerVerificationStatus.PENDING_REVIEW }),
        JobListingModel.countDocuments(jobFilter),
        JobListingModel.countDocuments({ ...jobFilter, status: JobListingStatus.PUBLISHED }),
        JobListingModel.countDocuments({ ...jobFilter, status: JobListingStatus.PENDING_APPROVAL }),
        JobListingModel.countDocuments({ ...jobFilter, status: JobListingStatus.REJECTED }),
        JobListingModel.countDocuments({ ...jobFilter, status: JobListingStatus.EXPIRED }),
        JobApplicationModel.countDocuments(),
        InterviewModel.countDocuments(),
        JobApplicationModel.countDocuments({ status: ApplicationStatus.SELECTED }),
        JobSubscriptionOrderModel.aggregate([
          { $match: { status: 'PAID' } },
          { $group: { _id: '$orderType', revenueInr: { $sum: '$amountInr' }, count: { $sum: 1 } } },
        ]),
        JobListingModel.aggregate([
          { $match: { isDeleted: false } },
          { $group: { _id: '$location.city', jobs: { $sum: 1 }, applications: { $sum: '$applicationsCount' } } },
          { $sort: { applications: -1 } },
          { $limit: 12 },
        ]),
        JobListingModel.aggregate([
          { $match: { isDeleted: false } },
          { $group: { _id: '$categoryId', jobs: { $sum: 1 }, applications: { $sum: '$applicationsCount' } } },
          { $sort: { applications: -1 } },
          { $limit: 12 },
        ]),
        JobSubscriptionOrderModel.find().populate('employerId', 'companyName city').sort({ createdAt: -1 }).limit(100).lean(),
      ]);

      const subscriptionRevenueInr = ordersAgg
        .filter((o) => o._id === 'PLAN_UPGRADE')
        .reduce((acc, o) => acc + o.revenueInr, 0);
      const featuredRevenueInr = ordersAgg
        .filter((o) => o._id !== 'PLAN_UPGRADE')
        .reduce((acc, o) => acc + o.revenueInr, 0);

      sendSuccess(res, {
        kpis: {
          totalCandidates,
          totalEmployers,
          verifiedEmployers,
          pendingVerification,
          totalListings,
          publishedJobs,
          pendingApprovals,
          rejectedListings,
          expiredVacancies,
          totalApplications,
          interviewsScheduled,
          successfulHires,
          subscriptionRevenueInr,
          featuredRevenueInr,
        },
        appsByCity,
        appsByCategory,
        orders,
      });
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.get(
  '/marketplace/audit-logs',
  authGuard,
  superAdminGuard,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const logs = await AuditLogModel.find({ module: 'BARINA_JOBS' })
        .sort({ createdAt: -1 })
        .limit(150)
        .lean();
      sendSuccess(res, logs);
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.get(
  '/marketplace/settings',
  authGuard,
  superAdminGuard,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      await ensureJobsTaxonomySeeded();
      const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' })
        .populate('moderators.userId', 'firstName lastName email')
        .lean();
      sendSuccess(res, settings);
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.put(
  '/marketplace/settings',
  authGuard,
  superAdminGuard,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await ensureJobsTaxonomySeeded();
      const policy = MarketplacePolicySchema.partial().parse(req.body || {});
      const settings = await MarketplaceSettingsModel.findOneAndUpdate(
        { key: 'GLOBAL' },
        { $set: { ...policy, updatedBy: req.user!.userId } },
        { new: true }
      );
      sendSuccess(res, settings, 'Marketplace settings updated');
    } catch (err) {
      next(err);
    }
  }
);

adminJobsRoutes.post(
  '/marketplace/moderators',
  authGuard,
  superAdminGuard,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = z
        .object({
          email: z.string().trim().email(),
          permissions: z.array(z.nativeEnum(ModeratorPermission)).min(1),
        })
        .parse(req.body || {});

      const user = await UserModel.findOne({ email: body.email.toLowerCase(), isActive: true });
      if (!user) throw new NotFoundError('User account not found');

      await ensureJobsTaxonomySeeded();
      const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' });
      if (!settings) throw new NotFoundError('Settings not initialized');

      const existingIdx = settings.moderators.findIndex(
        (m) => m.userId.toString() === user._id.toString()
      );
      if (existingIdx >= 0) {
        settings.moderators[existingIdx].permissions = body.permissions;
        settings.moderators[existingIdx].isActive = true;
      } else {
        settings.moderators.push({
          userId: user._id as any,
          permissions: body.permissions,
          isActive: true,
          assignedAt: new Date(),
        });
      }
      await settings.save();
      sendSuccess(res, settings.moderators, 'Moderator permissions saved');
    } catch (err) {
      next(err);
    }
  }
);

// ----------------------------------------------------------------------------
// 2. USER REPORTS / TRUST & SAFETY (/api/v1/jobs-reports)
// ----------------------------------------------------------------------------
export const jobsReportsRoutes = Router();
jobsReportsRoutes.use(authGuard);

jobsReportsRoutes.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = CreateJobReportSchema.parse(req.body || {});
    const report = await JobReportModel.create({
      reporterId: req.user!.userId,
      targetType: input.targetType,
      targetId: input.targetId,
      reasonCode: input.reasonCode,
      description: input.description,
      evidenceUrls: input.evidenceUrls,
      status: JobReportStatus.OPEN,
    });
    sendCreated(res, report, 'Report submitted to Trust & Safety team');
  } catch (err) {
    next(err);
  }
});

// ----------------------------------------------------------------------------
// 3. IN-APP JOB NOTIFICATIONS (/api/v1/jobs-notifications)
// ----------------------------------------------------------------------------
export const jobsNotificationsRoutes = Router();
jobsNotificationsRoutes.use(authGuard);

jobsNotificationsRoutes.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const notifications = await JobNotificationModel.find({ userId: req.user!.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    sendSuccess(res, notifications);
  } catch (err) {
    next(err);
  }
});

jobsNotificationsRoutes.post('/:id/read', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await JobNotificationModel.updateOne(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: { isRead: true, readAt: new Date() } }
    );
    sendSuccess(res, { id: req.params.id }, 'Marked as read');
  } catch (err) {
    next(err);
  }
});
