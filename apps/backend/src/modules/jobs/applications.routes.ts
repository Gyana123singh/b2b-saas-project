import { NextFunction, Request, Response, Router } from 'express';
import {
  ApplicationStatus,
  JOBS_SOCKET_EVENTS,
  JobListingStatus,
  SubmitApplicationSchema,
} from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/app-error';
import { JobListingModel } from '../../database/models/jobs/job-listing.model';
import {
  CandidateResumeModel,
  JobSeekerProfileModel,
} from '../../database/models/jobs/job-seeker.model';
import { JobApplicationModel } from '../../database/models/jobs/job-application.model';
import { MarketplaceSettingsModel } from '../../database/models/jobs/job-taxonomy.model';
import { EmployerProfileModel } from '../../database/models/jobs/employer.model';
import { TenantMembershipModel } from '../../database/models/tenant-membership.model';
import { dispatchJobNotification, recordJobsAudit } from './jobs.helpers';

const router = Router();
router.use(authGuard);

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const candidateId = req.user!.userId;
    const input = SubmitApplicationSchema.parse(req.body || {});

    const job = await JobListingModel.findOne({
      _id: input.jobId,
      status: JobListingStatus.PUBLISHED,
      isDeleted: false,
    });
    if (!job) {
      throw new NotFoundError('Job vacancy is unavailable or no longer accepting applications');
    }

    if (job.applicationDeadline && new Date(job.applicationDeadline) < new Date()) {
      throw new ValidationError('The application deadline for this vacancy has passed');
    }

    const existingApp = await JobApplicationModel.findOne({
      candidateId,
      jobId: job._id,
    });
    const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' }).lean();
    if (existingApp) {
      const canReapply =
        Boolean(settings?.allowReapplyAfterWithdrawOrReject) &&
        (existingApp.status === ApplicationStatus.WITHDRAWN ||
          existingApp.status === ApplicationStatus.REJECTED);
      if (!canReapply) {
        throw new ConflictError('You have already applied to this job vacancy');
      }
    }

    let profile = await JobSeekerProfileModel.findOne({ userId: candidateId, isDeleted: false });
    if (!profile) {
      profile = await JobSeekerProfileModel.create({ userId: candidateId });
    }

    let resumeId = input.resumeId;
    if (resumeId) {
      const ownedResume = await CandidateResumeModel.findOne({
        _id: resumeId,
        userId: candidateId,
        isDeleted: false,
      });
      if (!ownedResume) {
        throw new ForbiddenError('Selected resume does not belong to your account');
      }
    } else {
      const defaultResume = await CandidateResumeModel.findOne({
        userId: candidateId,
        isDeleted: false,
        isDefault: true,
      });
      resumeId = defaultResume?._id.toString();
    }

    const application = existingApp
      ? await JobApplicationModel.findByIdAndUpdate(
          existingApp._id,
          {
            $set: {
              resumeId,
              coverNote: input.coverNote,
              screeningAnswers: input.screeningAnswers,
              status: ApplicationStatus.APPLIED,
              appliedAt: new Date(),
            },
            $push: {
              statusHistory: {
                status: ApplicationStatus.APPLIED,
                changedBy: candidateId,
                changedAt: new Date(),
                note: 'Candidate re-applied',
              },
            },
          },
          { new: true }
        )
      : await JobApplicationModel.create({
          jobId: job._id,
          employerId: job.employerId,
          tenantId: job.tenantId,
          candidateId,
          candidateProfileId: profile._id,
          resumeId,
          coverNote: input.coverNote,
          screeningAnswers: input.screeningAnswers,
          status: ApplicationStatus.APPLIED,
          statusHistory: [
            {
              status: ApplicationStatus.APPLIED,
              changedBy: candidateId,
              changedAt: new Date(),
              note: 'Application submitted',
            },
          ],
          appliedAt: new Date(),
        });

    if (!existingApp) {
      await JobListingModel.updateOne({ _id: job._id }, { $inc: { applicationsCount: 1 } });
    }

    const employer = await EmployerProfileModel.findById(job.employerId).select('createdBy').lean();
    await dispatchJobNotification({
      userId: employer?.createdBy?.toString(),
      tenantId: job.tenantId.toString(),
      eventType: JOBS_SOCKET_EVENTS.APPLICATION_CREATED,
      title: 'New Job Application Received',
      message: `New candidate applied for ${job.title}`,
      actionUrl: `/employer/applications`,
      metadata: { jobId: job._id.toString(), applicationId: application?._id.toString() },
    });

    await recordJobsAudit({
      tenantId: job.tenantId.toString(),
      userId: candidateId,
      userEmail: req.user!.email,
      action: 'JOB_APPLICATION_SUBMITTED',
      resourceId: application?._id.toString(),
    });

    const sanitized = application?.toObject();
    if (sanitized) delete (sanitized as any).employerPrivateNote;
    sendCreated(res, sanitized, 'Application submitted successfully');
  } catch (err) {
    next(err);
  }
});

router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const apps = await JobApplicationModel.find({ candidateId: req.user!.userId })
      .select('-employerPrivateNote')
      .populate('jobId', 'title slug companyName location employmentType status')
      .sort({ createdAt: -1 })
      .lean();
    sendSuccess(res, apps);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const app = await JobApplicationModel.findById(req.params.id)
      .select('+employerPrivateNote')
      .populate('jobId', 'title slug companyName location employmentType status')
      .populate('candidateId', 'firstName lastName email phone')
      .populate('candidateProfileId')
      .populate('resumeId', '-storageKey')
      .lean();

    if (!app) throw new NotFoundError('Application not found');

    const candidateRefId =
      typeof app.candidateId === 'object' && app.candidateId !== null
        ? String((app.candidateId as any)._id)
        : String(app.candidateId);

    if (candidateRefId === userId) {
      delete (app as any).employerPrivateNote;
      return sendSuccess(res, app);
    }

    const isOrgMember = await TenantMembershipModel.exists({
      tenantId: app.tenantId,
      userId,
      isActive: true,
    });

    if (!isOrgMember && !req.user!.isPlatformAdmin) {
      throw new ForbiddenError('Access denied to this application record');
    }

    sendSuccess(res, app);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/withdraw', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const app = await JobApplicationModel.findOne({
      _id: req.params.id,
      candidateId: userId,
    });
    if (!app) throw new NotFoundError('Application not found');

    if (
      app.status === ApplicationStatus.WITHDRAWN ||
      app.status === ApplicationStatus.SELECTED ||
      app.status === ApplicationStatus.REJECTED
    ) {
      throw new ValidationError(`Cannot withdraw application in ${app.status} status`);
    }

    app.status = ApplicationStatus.WITHDRAWN;
    app.withdrawnAt = new Date();
    app.statusHistory.push({
      status: ApplicationStatus.WITHDRAWN,
      changedBy: userId as any,
      changedAt: new Date(),
      note: 'Withdrawn by candidate',
    });
    await app.save();

    const sanitized = app.toObject();
    delete (sanitized as any).employerPrivateNote;
    sendSuccess(res, sanitized, 'Application withdrawn');
  } catch (err) {
    next(err);
  }
});

export const applicationsRoutes = router;
