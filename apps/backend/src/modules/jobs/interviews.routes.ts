import { NextFunction, Request, Response, Router } from 'express';
import { z } from 'zod';
import {
  ApplicationStatus,
  InterviewStatus,
  JOBS_DISPLAY_TIMEZONE,
  JOBS_SOCKET_EVENTS,
  ScheduleInterviewSchema,
} from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../common/errors/app-error';
import {
  InterviewModel,
  JobApplicationModel,
} from '../../database/models/jobs/job-application.model';
import { requireEmployerAccess } from './jobs.guards';
import { dispatchJobNotification, recordJobsAudit } from './jobs.helpers';

const router = Router();
router.use(authGuard);

const UpdateInterviewSchema = ScheduleInterviewSchema.partial().extend({
  status: z.nativeEnum(InterviewStatus).optional(),
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const scope = req.query.scope === 'candidate' ? 'candidate' : 'auto';

    if (scope === 'candidate') {
      const items = await InterviewModel.find({ candidateId: userId })
        .populate('jobId', 'title slug companyName location')
        .populate('employerId', 'companyName city district verificationStatus')
        .sort({ interviewDate: 1, startTime: 1 })
        .lean();
      return sendSuccess(res, items);
    }

    // Try employer-scoped interviews first; fall back to candidate interviews
    try {
      await new Promise<void>((resolve, reject) => {
        requireEmployerAccess(req, res, (err?: any) => (err ? reject(err) : resolve()));
      });
      const items = await InterviewModel.find({ employerId: req.employerAuth!.employer._id })
        .populate('jobId', 'title slug location')
        .populate('candidateId', 'firstName lastName email phone')
        .sort({ interviewDate: 1, startTime: 1 })
        .lean();
      return sendSuccess(res, items);
    } catch {
      const items = await InterviewModel.find({ candidateId: userId })
        .populate('jobId', 'title slug companyName location')
        .populate('employerId', 'companyName city district verificationStatus')
        .sort({ interviewDate: 1, startTime: 1 })
        .lean();
      return sendSuccess(res, items);
    }
  } catch (err) {
    next(err);
  }
});

router.post('/', requireEmployerAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { employer, recruiterAssignment } = req.employerAuth!;
    if (recruiterAssignment && !recruiterAssignment.canScheduleInterviews) {
      throw new ForbiddenError('Recruiter role does not permit scheduling interviews');
    }

    const input = ScheduleInterviewSchema.parse(req.body || {});
    const application = await JobApplicationModel.findOne({
      _id: input.applicationId,
      employerId: employer._id,
    });
    if (!application) throw new NotFoundError('Job application not found for this organization');

    const conflict = await InterviewModel.exists({
      applicationId: application._id,
      interviewDate: input.interviewDate,
      startTime: input.startTime,
      status: { $in: [InterviewStatus.SCHEDULED, InterviewStatus.RESCHEDULED] },
    });
    if (conflict) {
      throw new ConflictError(
        'An interview is already scheduled for this application at that date and time'
      );
    }

    const interview = await InterviewModel.create({
      applicationId: application._id,
      jobId: application.jobId,
      employerId: employer._id,
      tenantId: employer.tenantId,
      candidateId: application.candidateId,
      interviewType: input.interviewType,
      interviewDate: input.interviewDate,
      startTime: input.startTime,
      endTime: input.endTime,
      timezone: input.timezone || JOBS_DISPLAY_TIMEZONE,
      meetingUrl: input.meetingUrl,
      interviewLocation: input.interviewLocation,
      instructions: input.instructions,
      interviewerName: input.interviewerName,
      status: InterviewStatus.SCHEDULED,
      createdBy: req.user!.userId,
    });

    application.status = ApplicationStatus.INTERVIEW_SCHEDULED;
    application.statusHistory.push({
      status: ApplicationStatus.INTERVIEW_SCHEDULED,
      changedBy: req.user!.userId as any,
      changedAt: new Date(),
      note: `${input.interviewType} interview scheduled on ${input.interviewDate} (${input.startTime} ${interview.timezone})`,
    });
    await application.save();

    await dispatchJobNotification({
      userId: application.candidateId.toString(),
      tenantId: employer.tenantId.toString(),
      eventType: JOBS_SOCKET_EVENTS.INTERVIEW_SCHEDULED,
      title: 'Interview Scheduled',
      message: `${employer.companyName} scheduled an ${input.interviewType} interview on ${input.interviewDate} at ${input.startTime} IST.`,
      actionUrl: `/job-seeker/interviews`,
      metadata: { interviewId: interview._id.toString() },
    });

    await recordJobsAudit({
      tenantId: employer.tenantId.toString(),
      userId: req.user!.userId,
      userEmail: req.user!.email,
      action: 'JOB_INTERVIEW_SCHEDULED',
      resourceId: interview._id.toString(),
    });

    sendCreated(res, interview, 'Interview scheduled successfully');
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireEmployerAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employer = req.employerAuth!.employer;
    const input = UpdateInterviewSchema.parse(req.body || {});
    const interview = await InterviewModel.findOne({
      _id: req.params.id,
      employerId: employer._id,
    });
    if (!interview) throw new NotFoundError('Interview not found');

    Object.assign(interview, input, {
      updatedBy: req.user!.userId,
      status:
        input.status ||
        (input.interviewDate || input.startTime ? InterviewStatus.RESCHEDULED : interview.status),
    });
    await interview.save();

    if (interview.status === InterviewStatus.COMPLETED) {
      await JobApplicationModel.updateOne(
        { _id: interview.applicationId },
        {
          $set: { status: ApplicationStatus.INTERVIEW_COMPLETED },
          $push: {
            statusHistory: {
              status: ApplicationStatus.INTERVIEW_COMPLETED,
              changedBy: req.user!.userId,
              changedAt: new Date(),
              note: 'Interview marked completed',
            },
          },
        }
      );
    }

    await dispatchJobNotification({
      userId: interview.candidateId.toString(),
      tenantId: employer.tenantId.toString(),
      eventType: JOBS_SOCKET_EVENTS.INTERVIEW_UPDATED,
      title: 'Interview Updated',
      message: `Your interview schedule with ${employer.companyName} was updated (${interview.interviewDate} ${interview.startTime} ${interview.timezone}).`,
      actionUrl: `/job-seeker/interviews`,
      metadata: { interviewId: interview._id.toString() },
    });

    sendSuccess(res, interview, 'Interview updated');
  } catch (err) {
    next(err);
  }
});

router.post(
  '/:id/cancel',
  requireEmployerAccess,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const employer = req.employerAuth!.employer;
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : 'Cancelled by employer';
      const interview = await InterviewModel.findOne({
        _id: req.params.id,
        employerId: employer._id,
      });
      if (!interview) throw new NotFoundError('Interview not found');

      interview.status = InterviewStatus.CANCELLED;
      interview.cancellationReason = reason;
      interview.updatedBy = req.user!.userId as any;
      await interview.save();

      await dispatchJobNotification({
        userId: interview.candidateId.toString(),
        tenantId: employer.tenantId.toString(),
        eventType: JOBS_SOCKET_EVENTS.INTERVIEW_CANCELLED,
        title: 'Interview Cancelled',
        message: `${employer.companyName} cancelled your interview on ${interview.interviewDate}: ${reason}`,
        actionUrl: `/job-seeker/interviews`,
        metadata: { interviewId: interview._id.toString() },
      });

      sendSuccess(res, interview, 'Interview cancelled');
    } catch (err) {
      next(err);
    }
  }
);

export const interviewsRoutes = router;
