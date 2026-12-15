import crypto from 'crypto';
import { NextFunction, Request, Response, Router } from 'express';
import { z } from 'zod';
import {
  ALLOWED_APPLICATION_TRANSITIONS,
  ApplicationStatus,
  CreateJobListingSchema,
  DEFAULT_JOB_PLANS,
  EmployerProfileSchema,
  EmployerVerificationStatus,
  EmployerVerificationSubmitSchema,
  IndustryType,
  InterviewStatus,
  JOBS_SOCKET_EVENTS,
  JobListingStatus,
  JobSubscriptionTier,
  SubscriptionStatus,
  TenantStatus,
  UpdateApplicationStatusSchema,
  UpdateJobListingSchema,
  UserRole,
} from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/app-error';
import { TenantModel } from '../../database/models/tenant.model';
import { BranchModel } from '../../database/models/branch.model';
import { TenantMembershipModel } from '../../database/models/tenant-membership.model';
import { UserModel } from '../../database/models/user.model';
import { PlanEntitlementService } from '../super-admin/plan-entitlement.service';
import {
  EmployerProfileModel,
  EmployerVerificationModel,
  JobSubscriptionOrderModel,
  RecruiterAssignmentModel,
} from '../../database/models/jobs/employer.model';
import { JobListingModel } from '../../database/models/jobs/job-listing.model';
import {
  InterviewModel,
  JobApplicationModel,
} from '../../database/models/jobs/job-application.model';
import {
  JobCategoryModel,
  MarketplaceSettingsModel,
} from '../../database/models/jobs/job-taxonomy.model';
import { requireEmployerAccess } from './jobs.guards';
import {
  dispatchJobNotification,
  ensureJobsTaxonomySeeded,
  invalidatePublicJobsCache,
  recordJobsAudit,
  slugifyText,
} from './jobs.helpers';

const router = Router();
router.use(authGuard);

const AssignRecruiterSchema = z.object({
  email: z.string().trim().email(),
  assignedJobIds: z.array(z.string()).default([]),
  canCreateJobs: z.boolean().default(true),
  canManageApplications: z.boolean().default(true),
  canScheduleInterviews: z.boolean().default(true),
});

function checkRecruiterJobScope(req: Request, jobId: string) {
  const assignment = req.employerAuth?.recruiterAssignment;
  if (!assignment) return;
  if (
    assignment.assignedJobIds.length > 0 &&
    !assignment.assignedJobIds.some((id) => id.toString() === jobId)
  ) {
    throw new ForbiddenError('Recruiter access is restricted to assigned job vacancies only');
  }
}

/**
 * Onboards an authenticated user as an Employer by creating/linking an existing BusinessOS Tenant
 * + TenantMembership + EmployerProfile (reuses existing Tenant & Membership models).
 */
router.post('/onboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureJobsTaxonomySeeded();
    const userId = req.user!.userId;
    const input = EmployerProfileSchema.parse(req.body || {});

    let membership = await TenantMembershipModel.findOne({
      userId,
      isActive: true,
    }).sort({ createdAt: 1 });

    let tenantId = membership?.tenantId?.toString();

    if (!tenantId) {
      const baseSlug = slugifyText(input.companyName);
      const existsSlug = await TenantModel.exists({ slug: baseSlug });
      const tenantSlug = existsSlug
        ? `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`
        : baseSlug;

      const defaultPlan = await PlanEntitlementService.getDefaultSignupPlan();
      const tenant = await TenantModel.create({
        name: input.companyName,
        slug: tenantSlug,
        industry: IndustryType.SERVICE_AGENCY,
        ownerId: userId,
        status: TenantStatus.ACTIVE,
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        enabledModules: defaultPlan.allowedModules,
        subscription: {
          planId: defaultPlan.id,
          planCode: defaultPlan.code,
          status: SubscriptionStatus.ACTIVE,
          currentPeriodStart: new Date().toISOString(),
        },
        settings: {},
      });

      const hqBranch = await BranchModel.create({
        tenantId: tenant._id,
        name: `${input.city} Head Office`,
        code: 'HQ',
        isHeadquarters: true,
        isActive: true,
        phone: input.businessPhone,
        email: input.businessEmail,
      });

      membership = await TenantMembershipModel.create({
        tenantId: tenant._id,
        userId,
        role: UserRole.TENANT_OWNER,
        branchIds: [hqBranch._id],
        title: 'Employer Owner',
        isActive: true,
      });
      tenantId = tenant._id.toString();
    }

    let employer = await EmployerProfileModel.findOne({ tenantId });
    if (!employer) {
      const baseSlug = slugifyText(input.companyName);
      const slugBusy = await EmployerProfileModel.exists({ slug: baseSlug });
      const slug = slugBusy
        ? `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`
        : baseSlug;

      employer = await EmployerProfileModel.create({
        ...input,
        tenantId,
        slug,
        verificationStatus: EmployerVerificationStatus.UNVERIFIED,
        subscriptionTier: JobSubscriptionTier.FREE,
        activeListingsLimit: 1,
        featuredCreditsRemaining: 0,
        createdBy: userId,
      });
    } else {
      Object.assign(employer, input, { updatedBy: userId });
      await employer.save();
    }

    await recordJobsAudit({
      tenantId,
      userId,
      userEmail: req.user!.email,
      action: 'EMPLOYER_ONBOARDED',
      resourceId: employer._id.toString(),
    });

    sendCreated(res, { employer, tenantId }, 'Employer organization ready');
  } catch (err) {
    next(err);
  }
});

// All remaining routes require active Employer Admin or assigned Recruiter access
router.use(requireEmployerAccess);

router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { employer, role, recruiterAssignment } = req.employerAuth!;
    const [
      verification,
      activeVacancies,
      pendingApprovals,
      totalApplications,
      newApplications,
      shortlistedCandidates,
      interviewsScheduled,
      positionsFilled,
      recruiterCount,
    ] = await Promise.all([
      EmployerVerificationModel.findOne({ employerId: employer._id }).sort({ createdAt: -1 }).lean(),
      JobListingModel.countDocuments({ employerId: employer._id, status: JobListingStatus.PUBLISHED, isDeleted: false }),
      JobListingModel.countDocuments({ employerId: employer._id, status: JobListingStatus.PENDING_APPROVAL, isDeleted: false }),
      JobApplicationModel.countDocuments({ employerId: employer._id }),
      JobApplicationModel.countDocuments({ employerId: employer._id, status: ApplicationStatus.APPLIED }),
      JobApplicationModel.countDocuments({ employerId: employer._id, status: ApplicationStatus.SHORTLISTED }),
      InterviewModel.countDocuments({ employerId: employer._id, status: { $in: [InterviewStatus.SCHEDULED, InterviewStatus.RESCHEDULED] } }),
      JobApplicationModel.countDocuments({ employerId: employer._id, status: ApplicationStatus.SELECTED }),
      RecruiterAssignmentModel.countDocuments({ employerId: employer._id, isActive: true }),
    ]);

    sendSuccess(res, {
      employer,
      verification,
      role,
      recruiterAssignment,
      stats: {
        activeVacancies,
        pendingApprovals,
        totalApplications,
        newApplications,
        shortlistedCandidates,
        interviewsScheduled,
        positionsFilled,
        recruiterCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.employerAuth!.role === 'RECRUITER') {
      throw new ForbiddenError('Only Employer Owners or Admins can modify company profile');
    }
    const input = EmployerProfileSchema.parse(req.body || {});
    const employer = req.employerAuth!.employer;
    Object.assign(employer, input, { updatedBy: req.user!.userId });
    await employer.save();

    await JobListingModel.updateMany(
      { employerId: employer._id },
      { $set: { companyName: employer.companyName } }
    );

    sendSuccess(res, employer, 'Company profile updated');
  } catch (err) {
    next(err);
  }
});

router.get('/verification', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const records = await EmployerVerificationModel.find({
      employerId: req.employerAuth!.employer._id,
    })
      .sort({ createdAt: -1 })
      .lean();
    sendSuccess(res, records);
  } catch (err) {
    next(err);
  }
});

router.post('/verification', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.employerAuth!.role === 'RECRUITER') {
      throw new ForbiddenError('Only Employer Owners or Admins can submit verification');
    }
    const input = EmployerVerificationSubmitSchema.parse(req.body || {});
    const employer = req.employerAuth!.employer;

    const record = await EmployerVerificationModel.create({
      employerId: employer._id,
      tenantId: employer.tenantId,
      submittedBy: req.user!.userId,
      legalName: input.legalName,
      registrationNumber: input.registrationNumber,
      gstOrPanNumber: input.gstOrPanNumber,
      documentReferences: input.documentReferences,
      notes: input.notes,
      status: EmployerVerificationStatus.PENDING_REVIEW,
    });

    employer.verificationStatus = EmployerVerificationStatus.PENDING_REVIEW;
    await employer.save();

    await recordJobsAudit({
      tenantId: employer.tenantId.toString(),
      userId: req.user!.userId,
      userEmail: req.user!.email,
      action: 'EMPLOYER_VERIFICATION_SUBMITTED',
      resourceId: record._id.toString(),
    });

    sendCreated(res, record, 'Verification dossier submitted for admin review');
  } catch (err) {
    next(err);
  }
});

router.get('/jobs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { employer, recruiterAssignment } = req.employerAuth!;
    const filter: Record<string, any> = { employerId: employer._id, isDeleted: false };
    if (typeof req.query.status === 'string' && req.query.status.trim()) {
      filter.status = req.query.status.trim();
    }
    if (recruiterAssignment && recruiterAssignment.assignedJobIds.length > 0) {
      filter._id = { $in: recruiterAssignment.assignedJobIds };
    }

    const jobs = await JobListingModel.find(filter)
      .populate('categoryId', 'name slug icon')
      .sort({ createdAt: -1 })
      .lean();
    sendSuccess(res, jobs);
  } catch (err) {
    next(err);
  }
});

router.post('/jobs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureJobsTaxonomySeeded();
    const { employer, recruiterAssignment } = req.employerAuth!;
    if (recruiterAssignment && !recruiterAssignment.canCreateJobs) {
      throw new ForbiddenError('Your recruiter role does not permit creating vacancies');
    }

    const input = CreateJobListingSchema.parse(req.body || {});
    const category = await JobCategoryModel.findById(input.categoryId);
    if (!category) throw new NotFoundError('Selected job category not found');

    const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' }).lean();
    if (
      settings?.requireEmployerVerificationForPosting &&
      employer.verificationStatus !== EmployerVerificationStatus.VERIFIED
    ) {
      throw new ForbiddenError('Verified employer badge is required before creating job vacancies');
    }

    if (input.submitForApproval) {
      const currentActiveCount = await JobListingModel.countDocuments({
        employerId: employer._id,
        status: { $in: [JobListingStatus.PENDING_APPROVAL, JobListingStatus.PUBLISHED] },
        isDeleted: false,
      });
      if (currentActiveCount >= employer.activeListingsLimit) {
        throw new ForbiddenError(
          `Your current ${employer.subscriptionTier} plan allows up to ${employer.activeListingsLimit} active/pending vacancies. Upgrade your plan to post more.`
        );
      }
    }

    const baseSlug = `${slugifyText(input.title)}-${slugifyText(input.location.city)}`;
    const slug = `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;

    const initialStatus = input.submitForApproval
      ? settings?.requireJobApprovalBeforePublish === false
        ? JobListingStatus.PUBLISHED
        : JobListingStatus.PENDING_APPROVAL
      : JobListingStatus.DRAFT;

    const expiryDays = settings?.defaultExpiryDays || 30;
    const publishedAt = initialStatus === JobListingStatus.PUBLISHED ? new Date() : undefined;
    const expiresAt =
      initialStatus === JobListingStatus.PUBLISHED
        ? new Date(Date.now() + expiryDays * 86400000)
        : undefined;

    const job = await JobListingModel.create({
      ...input,
      employerId: employer._id,
      tenantId: employer.tenantId,
      slug,
      companyName: employer.companyName,
      companySlug: employer.slug,
      employerVerified: employer.verificationStatus === EmployerVerificationStatus.VERIFIED,
      status: initialStatus,
      publishedAt,
      expiresAt,
      createdBy: req.user!.userId,
    });

    if (initialStatus === JobListingStatus.PUBLISHED) {
      await invalidatePublicJobsCache();
    }

    await recordJobsAudit({
      tenantId: employer.tenantId.toString(),
      userId: req.user!.userId,
      userEmail: req.user!.email,
      action: 'JOB_VACANCY_CREATED',
      resourceId: job._id.toString(),
      metadata: { status: initialStatus },
    });

    sendCreated(res, job, `Vacancy created in ${initialStatus} status`);
  } catch (err) {
    next(err);
  }
});

router.put('/jobs/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employer = req.employerAuth!.employer;
    checkRecruiterJobScope(req, String(req.params.id));

    const job = await JobListingModel.findOne({
      _id: req.params.id,
      employerId: employer._id,
      isDeleted: false,
    });
    if (!job) throw new NotFoundError('Job vacancy not found');

    const input = UpdateJobListingSchema.parse(req.body || {});
    Object.assign(job, input, { updatedBy: req.user!.userId });

    // Editing a previously rejected/published job requires re-approval if moderation policy is enabled
    const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' }).lean();
    if (input.submitForApproval) {
      job.status =
        settings?.requireJobApprovalBeforePublish === false
          ? JobListingStatus.PUBLISHED
          : JobListingStatus.PENDING_APPROVAL;
    }

    await job.save();
    await invalidatePublicJobsCache();
    sendSuccess(res, job, 'Job vacancy updated');
  } catch (err) {
    next(err);
  }
});

router.post('/jobs/:id/submit', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employer = req.employerAuth!.employer;
    checkRecruiterJobScope(req, String(req.params.id));

    const job = await JobListingModel.findOne({
      _id: req.params.id,
      employerId: employer._id,
      isDeleted: false,
    });
    if (!job) throw new NotFoundError('Job vacancy not found');

    const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' }).lean();
    const currentActiveCount = await JobListingModel.countDocuments({
      _id: { $ne: job._id },
      employerId: employer._id,
      status: { $in: [JobListingStatus.PENDING_APPROVAL, JobListingStatus.PUBLISHED] },
      isDeleted: false,
    });
    if (currentActiveCount >= employer.activeListingsLimit) {
      throw new ForbiddenError(
        `Plan limit reached (${employer.activeListingsLimit} active vacancies on ${employer.subscriptionTier}).`
      );
    }

    if (settings?.requireJobApprovalBeforePublish === false) {
      job.status = JobListingStatus.PUBLISHED;
      job.publishedAt = new Date();
      job.expiresAt = new Date(Date.now() + (settings.defaultExpiryDays || 30) * 86400000);
    } else {
      job.status = JobListingStatus.PENDING_APPROVAL;
    }
    job.updatedBy = req.user!.userId as any;
    await job.save();

    sendSuccess(res, job, `Vacancy status is now ${job.status}`);
  } catch (err) {
    next(err);
  }
});

router.post('/jobs/:id/close', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employer = req.employerAuth!.employer;
    checkRecruiterJobScope(req, String(req.params.id));
    const job = await JobListingModel.findOneAndUpdate(
      { _id: req.params.id, employerId: employer._id, isDeleted: false },
      { $set: { status: JobListingStatus.CLOSED, updatedBy: req.user!.userId } },
      { new: true }
    );
    if (!job) throw new NotFoundError('Job vacancy not found');
    await invalidatePublicJobsCache();
    sendSuccess(res, job, 'Job vacancy closed');
  } catch (err) {
    next(err);
  }
});

router.post('/jobs/:id/pause', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employer = req.employerAuth!.employer;
    checkRecruiterJobScope(req, String(req.params.id));
    const job = await JobListingModel.findOneAndUpdate(
      { _id: req.params.id, employerId: employer._id, isDeleted: false },
      { $set: { status: JobListingStatus.PAUSED, updatedBy: req.user!.userId } },
      { new: true }
    );
    if (!job) throw new NotFoundError('Job vacancy not found');
    await invalidatePublicJobsCache();
    sendSuccess(res, job, 'Job vacancy paused');
  } catch (err) {
    next(err);
  }
});

router.get('/applications', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { employer, recruiterAssignment } = req.employerAuth!;
    const filter: Record<string, any> = { employerId: employer._id };
    if (typeof req.query.jobId === 'string' && req.query.jobId.trim()) {
      checkRecruiterJobScope(req, req.query.jobId.trim());
      filter.jobId = req.query.jobId.trim();
    } else if (recruiterAssignment && recruiterAssignment.assignedJobIds.length > 0) {
      filter.jobId = { $in: recruiterAssignment.assignedJobIds };
    }

    if (typeof req.query.status === 'string' && req.query.status.trim()) {
      filter.status = req.query.status.trim();
    }

    const applications = await JobApplicationModel.find(filter)
      .select('+employerPrivateNote')
      .populate('jobId', 'title slug location employmentType')
      .populate('candidateId', 'firstName lastName email phone')
      .populate('candidateProfileId', 'headline currentLocation totalExperienceYears skills highestEducation expectedSalaryMin expectedSalaryMax')
      .populate('resumeId', 'label originalFileName mimeType sizeBytes')
      .sort({ createdAt: -1 })
      .lean();

    sendSuccess(res, applications);
  } catch (err) {
    next(err);
  }
});

router.get('/applications/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { employer } = req.employerAuth!;
    const app = await JobApplicationModel.findOne({
      _id: req.params.id,
      employerId: employer._id,
    })
      .select('+employerPrivateNote')
      .populate('jobId', 'title slug location employmentType')
      .populate('candidateId', 'firstName lastName email phone')
      .populate('candidateProfileId')
      .populate('resumeId', 'label originalFileName mimeType sizeBytes');

    if (!app) throw new NotFoundError('Application not found');
    checkRecruiterJobScope(req, app.jobId.toString());

    // First review transition: APPLIED -> VIEWED
    if (app.status === ApplicationStatus.APPLIED) {
      app.status = ApplicationStatus.VIEWED;
      app.viewedAt = new Date();
      app.statusHistory.push({
        status: ApplicationStatus.VIEWED,
        changedBy: req.user!.userId as any,
        changedAt: new Date(),
        note: 'Viewed by employer',
      });
      await app.save();

      await dispatchJobNotification({
        userId: (app.candidateId as any)?._id?.toString() || app.candidateId.toString(),
        tenantId: employer.tenantId.toString(),
        eventType: JOBS_SOCKET_EVENTS.APPLICATION_VIEWED,
        title: 'Application Viewed',
        message: `${employer.companyName} viewed your job application.`,
        actionUrl: `/job-seeker/applications`,
        metadata: { applicationId: app._id.toString() },
      });
    }

    sendSuccess(res, app);
  } catch (err) {
    next(err);
  }
});

router.post('/applications/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { employer, recruiterAssignment } = req.employerAuth!;
    if (recruiterAssignment && !recruiterAssignment.canManageApplications) {
      throw new ForbiddenError('Recruiter role cannot modify application statuses');
    }

    const input = UpdateApplicationStatusSchema.parse(req.body || {});
    const app = await JobApplicationModel.findOne({
      _id: req.params.id,
      employerId: employer._id,
    }).select('+employerPrivateNote');

    if (!app) throw new NotFoundError('Application not found');
    checkRecruiterJobScope(req, app.jobId.toString());

    const allowedNext = ALLOWED_APPLICATION_TRANSITIONS[app.status] || [];
    if (app.status !== input.status && !allowedNext.includes(input.status)) {
      throw new ValidationError(
        `Invalid status transition from ${app.status} to ${input.status}`
      );
    }

    app.status = input.status;
    if (input.status === ApplicationStatus.SHORTLISTED) app.shortlistedAt = new Date();
    if (input.status === ApplicationStatus.VIEWED && !app.viewedAt) app.viewedAt = new Date();
    if (input.employerPrivateNote !== undefined) {
      app.employerPrivateNote = input.employerPrivateNote;
    }
    if (input.candidateVisibleNote !== undefined) {
      app.candidateVisibleNote = input.candidateVisibleNote;
    }

    app.statusHistory.push({
      status: input.status,
      changedBy: req.user!.userId as any,
      changedAt: new Date(),
      note: input.candidateVisibleNote || `Status updated to ${input.status}`,
    });
    await app.save();

    const eventType =
      input.status === ApplicationStatus.SHORTLISTED
        ? JOBS_SOCKET_EVENTS.APPLICATION_SHORTLISTED
        : input.status === ApplicationStatus.REJECTED
        ? JOBS_SOCKET_EVENTS.APPLICATION_REJECTED
        : JOBS_SOCKET_EVENTS.APPLICATION_VIEWED;

    await dispatchJobNotification({
      userId: app.candidateId.toString(),
      tenantId: employer.tenantId.toString(),
      eventType,
      title: `Application ${input.status.replace('_', ' ')}`,
      message: `${employer.companyName} updated your application status to ${input.status}.`,
      actionUrl: `/job-seeker/applications`,
      metadata: { applicationId: app._id.toString(), status: input.status },
    });

    await recordJobsAudit({
      tenantId: employer.tenantId.toString(),
      userId: req.user!.userId,
      userEmail: req.user!.email,
      action: 'JOB_APPLICATION_STATUS_UPDATED',
      resourceId: app._id.toString(),
      metadata: { status: input.status },
    });

    sendSuccess(res, app, 'Application status updated');
  } catch (err) {
    next(err);
  }
});

// Recruiter / Team Management
router.get('/team', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const assignments = await RecruiterAssignmentModel.find({
      employerId: req.employerAuth!.employer._id,
    })
      .populate('userId', 'firstName lastName email phone isActive')
      .sort({ createdAt: -1 })
      .lean();
    sendSuccess(res, assignments);
  } catch (err) {
    next(err);
  }
});

router.post('/team', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.employerAuth!.role === 'RECRUITER') {
      throw new ForbiddenError('Only Employer Owners or Admins can assign recruiters');
    }
    const employer = req.employerAuth!.employer;
    const input = AssignRecruiterSchema.parse(req.body || {});
    const targetUser = await UserModel.findOne({ email: input.email.toLowerCase(), isActive: true });
    if (!targetUser) {
      throw new NotFoundError('No active user account found with that email address');
    }

    const existing = await RecruiterAssignmentModel.findOne({
      employerId: employer._id,
      userId: targetUser._id,
    });
    if (existing) {
      throw new ConflictError('This user is already assigned as a recruiter for your organization');
    }

    const assignment = await RecruiterAssignmentModel.create({
      tenantId: employer.tenantId,
      employerId: employer._id,
      userId: targetUser._id,
      assignedJobIds: input.assignedJobIds,
      canCreateJobs: input.canCreateJobs,
      canManageApplications: input.canManageApplications,
      canScheduleInterviews: input.canScheduleInterviews,
      assignedBy: req.user!.userId,
    });

    sendCreated(res, assignment, 'Recruiter authorized for organization');
  } catch (err) {
    next(err);
  }
});

// Subscriptions, Promotions & Recruitment Analytics
router.get('/plans', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' }).lean();
    sendSuccess(res, {
      plans: settings?.plans || DEFAULT_JOB_PLANS,
      featuredJobPriceInr: settings?.featuredJobPriceInr ?? 299,
      urgentBadgePriceInr: settings?.urgentBadgePriceInr ?? 199,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/subscriptions/upgrade', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.employerAuth!.role === 'RECRUITER') {
      throw new ForbiddenError('Only Employer Owners or Admins can manage billing');
    }
    const tier = z.nativeEnum(JobSubscriptionTier).parse(req.body?.tier);
    const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' }).lean();
    const plans = settings?.plans || DEFAULT_JOB_PLANS;
    const plan = plans.find((p) => p.tier === tier);
    if (!plan) throw new NotFoundError('Selected subscription tier not found');

    const employer = req.employerAuth!.employer;
    employer.subscriptionTier = plan.tier;
    employer.activeListingsLimit = plan.maxActiveListings;
    employer.featuredCreditsRemaining += plan.featuredCreditsPerMonth;
    employer.planExpiresAt = new Date(Date.now() + 30 * 86400000);
    await employer.save();

    const order = await JobSubscriptionOrderModel.create({
      employerId: employer._id,
      tenantId: employer.tenantId,
      orderType: 'PLAN_UPGRADE',
      tier: plan.tier,
      amountInr: plan.priceMonthlyInr,
      status: 'PAID',
      paymentReference: `BJ-ORD-${Date.now()}`,
      paidAt: new Date(),
      createdBy: req.user!.userId,
    });

    sendSuccess(res, { employer, order }, `Upgraded to ${plan.name} plan`);
  } catch (err) {
    next(err);
  }
});

router.post('/jobs/:id/promote', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employer = req.employerAuth!.employer;
    const type = z.enum(['FEATURED', 'URGENT']).parse(req.body?.type);
    const job = await JobListingModel.findOne({
      _id: req.params.id,
      employerId: employer._id,
      isDeleted: false,
    });
    if (!job) throw new NotFoundError('Job vacancy not found');

    const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' }).lean();
    let amountInr = 0;

    if (type === 'FEATURED') {
      if (employer.featuredCreditsRemaining > 0) {
        employer.featuredCreditsRemaining -= 1;
        await employer.save();
      } else {
        amountInr = settings?.featuredJobPriceInr ?? 299;
      }
      job.isFeatured = true;
      job.featuredUntil = new Date(Date.now() + 14 * 86400000);
    } else {
      amountInr = settings?.urgentBadgePriceInr ?? 199;
      job.isUrgent = true;
    }

    await job.save();
    const order = await JobSubscriptionOrderModel.create({
      employerId: employer._id,
      tenantId: employer.tenantId,
      orderType: type === 'FEATURED' ? 'FEATURED_BOOST' : 'URGENT_BOOST',
      jobId: job._id,
      amountInr,
      status: 'PAID',
      paymentReference: `BJ-BST-${Date.now()}`,
      paidAt: new Date(),
      createdBy: req.user!.userId,
    });

    sendSuccess(res, { job, order }, `Applied ${type} boost to vacancy`);
  } catch (err) {
    next(err);
  }
});

router.get('/billing/orders', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await JobSubscriptionOrderModel.find({
      employerId: req.employerAuth!.employer._id,
    })
      .sort({ createdAt: -1 })
      .lean();
    sendSuccess(res, orders);
  } catch (err) {
    next(err);
  }
});

router.get('/analytics', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employerId = req.employerAuth!.employer._id;
    const [statusBreakdown, jobViewsAgg] = await Promise.all([
      JobApplicationModel.aggregate([
        { $match: { employerId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      JobListingModel.aggregate([
        { $match: { employerId, isDeleted: false } },
        {
          $group: {
            _id: null,
            totalViews: { $sum: '$viewsCount' },
            totalApplications: { $sum: '$applicationsCount' },
            totalListings: { $sum: 1 },
          },
        },
      ]),
    ]);

    sendSuccess(res, {
      statusBreakdown,
      summary: jobViewsAgg[0] || { totalViews: 0, totalApplications: 0, totalListings: 0 },
    });
  } catch (err) {
    next(err);
  }
});

export const employersRoutes = router;
