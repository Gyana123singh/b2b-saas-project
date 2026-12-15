import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextFunction, Request, Response, Router } from 'express';
import { z } from 'zod';
import {
  ApplicationStatus,
  InterviewStatus,
  JobSeekerProfileSchema,
} from '@businessos/shared';
import { env } from '../../config/env';
import { authGuard } from '../../common/guards/auth.guard';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/app-error';
import { UserModel } from '../../database/models/user.model';
import {
  CandidateResumeModel,
  JobSeekerProfileModel,
  SavedJobModel,
} from '../../database/models/jobs/job-seeker.model';
import {
  InterviewModel,
  JobApplicationModel,
} from '../../database/models/jobs/job-application.model';
import { EmployerProfileModel } from '../../database/models/jobs/employer.model';
import { TenantMembershipModel } from '../../database/models/tenant-membership.model';
import { computeSeekerCompletion, recordJobsAudit } from './jobs.helpers';

const router = Router();

const RESUME_STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'resumes');
const ALLOWED_RESUME_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const ALLOWED_RESUME_EXTS = new Set(['.pdf', '.doc', '.docx']);
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

const RegisterSeekerSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(6).max(25).optional(),
  city: z.string().trim().default('Berhampur'),
  district: z.string().trim().default('Ganjam'),
  state: z.string().trim().default('Odisha'),
});

const UploadResumeSchema = z.object({
  label: z.string().trim().min(1).max(100).default('Primary Resume'),
  fileName: z.string().trim().min(3).max(180),
  mimeType: z.string().trim().min(3),
  base64Data: z.string().min(8),
  setAsDefault: z.boolean().default(true),
});

async function ensureSeekerProfile(userId: string) {
  let profile = await JobSeekerProfileModel.findOne({ userId, isDeleted: false });
  if (!profile) {
    const user = await UserModel.findById(userId).select('phone').lean();
    profile = await JobSeekerProfileModel.create({
      userId,
      phone: user?.phone,
      profileCompletionPct: user?.phone ? 25 : 15,
    });
  }
  return profile;
}

/**
 * Public Job Seeker registration using global UserModel + JWT auth without duplicate identity models.
 */
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = RegisterSeekerSchema.parse(req.body || {});
    const email = input.email.toLowerCase();

    const existing = await UserModel.findOne({ email });
    if (existing) {
      throw new ConflictError('An account with this email address already exists. Please sign in.');
    }

    const passwordHash = await bcrypt.hash(input.password, env.PASSWORD_SALT_ROUNDS);
    const user = await UserModel.create({
      email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
      isPlatformAdmin: false,
      isActive: true,
    });

    const profile = await JobSeekerProfileModel.create({
      userId: user._id,
      phone: input.phone,
      currentLocation: {
        country: 'India',
        state: input.state,
        district: input.district,
        city: input.city,
      },
      preferredLocations: [input.city],
      profileCompletionPct: input.phone ? 35 : 25,
    });

    const payload = {
      userId: user._id.toString(),
      email: user.email,
      isPlatformAdmin: false,
    };
    const accessToken = jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as any,
    });
    const refreshToken = jwt.sign(payload, env.REFRESH_TOKEN_SECRET, {
      expiresIn: env.REFRESH_TOKEN_EXPIRES_IN as any,
    });

    await recordJobsAudit({
      userId: user._id.toString(),
      userEmail: user.email,
      action: 'JOB_SEEKER_REGISTERED',
      resourceId: profile._id.toString(),
      ipAddress: req.ip,
    });

    sendCreated(
      res,
      {
        user: {
          id: user._id.toString(),
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          isPlatformAdmin: false,
          isActive: true,
        },
        profile,
        tokens: { accessToken, refreshToken, expiresIn: env.JWT_EXPIRES_IN },
      },
      'Job seeker account created successfully'
    );
  } catch (err) {
    next(err);
  }
});

// Protected routes below require valid JWT authentication
router.use(authGuard);

router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const user = await UserModel.findById(userId)
      .select('email firstName lastName phone avatarUrl isActive createdAt')
      .lean();
    if (!user) throw new NotFoundError('User account not found');

    const profile = await ensureSeekerProfile(userId);
    const [resumes, applicationsSubmitted, applicationsViewed, shortlistedCount, upcomingInterviews, savedJobsCount] =
      await Promise.all([
        CandidateResumeModel.find({ userId, isDeleted: false })
          .select('-storageKey')
          .sort({ isDefault: -1, createdAt: -1 })
          .lean(),
        JobApplicationModel.countDocuments({ candidateId: userId }),
        JobApplicationModel.countDocuments({
          candidateId: userId,
          status: { $in: [ApplicationStatus.VIEWED, ApplicationStatus.SHORTLISTED, ApplicationStatus.INTERVIEW_SCHEDULED, ApplicationStatus.INTERVIEW_COMPLETED, ApplicationStatus.SELECTED] },
        }),
        JobApplicationModel.countDocuments({
          candidateId: userId,
          status: { $in: [ApplicationStatus.SHORTLISTED, ApplicationStatus.INTERVIEW_SCHEDULED, ApplicationStatus.SELECTED] },
        }),
        InterviewModel.countDocuments({
          candidateId: userId,
          status: { $in: [InterviewStatus.SCHEDULED, InterviewStatus.RESCHEDULED] },
        }),
        SavedJobModel.countDocuments({ candidateId: userId }),
      ]);

    sendSuccess(res, {
      user,
      profile,
      resumes,
      stats: {
        profileCompletionPct: profile.profileCompletionPct,
        applicationsSubmitted,
        applicationsViewed,
        shortlistedCount,
        upcomingInterviews,
        savedJobsCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const input = JobSeekerProfileSchema.parse(req.body || {});
    const profile = await ensureSeekerProfile(userId);

    Object.assign(profile, input);
    profile.profileCompletionPct = computeSeekerCompletion(profile);
    await profile.save();

    if (input.phone) {
      await UserModel.updateOne({ _id: userId }, { $set: { phone: input.phone } });
    }

    sendSuccess(res, profile, 'Profile updated successfully');
  } catch (err) {
    next(err);
  }
});

router.post('/resumes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const input = UploadResumeSchema.parse(req.body || {});

    const ext = path.extname(input.fileName).toLowerCase();
    if (!ALLOWED_RESUME_EXTS.has(ext) || !ALLOWED_RESUME_MIMES.has(input.mimeType.toLowerCase())) {
      throw new ValidationError('Only PDF, DOC, and DOCX resume files are permitted.');
    }

    const rawBase64 = input.base64Data.includes(',')
      ? input.base64Data.split(',')[1]
      : input.base64Data;
    const buffer = Buffer.from(rawBase64, 'base64');

    if (!buffer.length || buffer.length > MAX_RESUME_BYTES) {
      throw new ValidationError('Resume file must be non-empty and under 5 MB.');
    }

    const profile = await ensureSeekerProfile(userId);
    const userDir = path.join(RESUME_STORAGE_ROOT, userId);
    fs.mkdirSync(userDir, { recursive: true });

    const safeBaseName = path
      .basename(input.fileName, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 60);
    const storedFileName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBaseName}${ext}`;
    const fullDiskPath = path.join(userDir, storedFileName);
    fs.writeFileSync(fullDiskPath, buffer);

    if (input.setAsDefault) {
      await CandidateResumeModel.updateMany(
        { userId, isDeleted: false },
        { $set: { isDefault: false } }
      );
    }

    const resume = await CandidateResumeModel.create({
      userId,
      profileId: profile._id,
      label: input.label,
      originalFileName: path.basename(input.fileName),
      storedFileName,
      mimeType: input.mimeType,
      sizeBytes: buffer.length,
      storageKey: path.join(userId, storedFileName),
      isDefault: input.setAsDefault,
    });

    const sanitized = resume.toObject();
    delete (sanitized as any).storageKey;
    sendCreated(res, sanitized, 'Resume uploaded securely');
  } catch (err) {
    next(err);
  }
});

router.get('/resumes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const resumes = await CandidateResumeModel.find({
      userId: req.user!.userId,
      isDeleted: false,
    })
      .select('-storageKey')
      .sort({ isDefault: -1, createdAt: -1 })
      .lean();
    sendSuccess(res, resumes);
  } catch (err) {
    next(err);
  }
});

router.get('/resumes/:id/download', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const resume = await CandidateResumeModel.findOne({
      _id: req.params.id,
      isDeleted: false,
    });
    if (!resume) throw new NotFoundError('Resume not found');

    const requesterId = req.user!.userId;
    let authorized =
      req.user!.isPlatformAdmin || resume.userId.toString() === requesterId;

    if (!authorized) {
      // Allow only if the requester is an authorized Employer/Recruiter for an application linked to this resume (or candidate)
      const memberships = await TenantMembershipModel.find({
        userId: requesterId,
        isActive: true,
      })
        .select('tenantId')
        .lean();
      const tenantIds = memberships.map((m) => m.tenantId);

      if (tenantIds.length > 0) {
        const employer = await EmployerProfileModel.findOne({
          tenantId: { $in: tenantIds },
          isSuspended: false,
        })
          .select('_id')
          .lean();

        if (employer) {
          const matchingApp = await JobApplicationModel.exists({
            employerId: employer._id,
            candidateId: resume.userId,
          });
          if (matchingApp) authorized = true;
        }
      }
    }

    if (!authorized) {
      throw new ForbiddenError('You are not authorized to download this candidate resume');
    }

    const fullPath = path.resolve(RESUME_STORAGE_ROOT, resume.storageKey);
    if (!fullPath.startsWith(RESUME_STORAGE_ROOT) || !fs.existsSync(fullPath)) {
      throw new NotFoundError('Resume file is no longer available on storage');
    }

    res.setHeader('Content-Type', resume.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${resume.originalFileName.replace(/"/g, '')}"`
    );
    fs.createReadStream(fullPath).pipe(res);
  } catch (err) {
    next(err);
  }
});

router.delete('/resumes/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const resume = await CandidateResumeModel.findOne({
      _id: req.params.id,
      userId: req.user!.userId,
      isDeleted: false,
    });
    if (!resume) throw new NotFoundError('Resume not found');

    resume.isDeleted = true;
    await resume.save();
    sendSuccess(res, { id: resume._id }, 'Resume deleted');
  } catch (err) {
    next(err);
  }
});

router.get('/applications', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const apps = await JobApplicationModel.find({ candidateId: req.user!.userId })
      .select('-employerPrivateNote')
      .populate('jobId', 'title slug companyName location employmentType workMode salaryMin salaryMax salaryVisibility status')
      .sort({ createdAt: -1 })
      .lean();
    sendSuccess(res, apps);
  } catch (err) {
    next(err);
  }
});

router.get('/interviews', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const interviews = await InterviewModel.find({ candidateId: req.user!.userId })
      .populate('jobId', 'title slug companyName location')
      .sort({ interviewDate: 1, startTime: 1 })
      .lean();
    sendSuccess(res, interviews);
  } catch (err) {
    next(err);
  }
});

router.get('/saved-jobs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const saved = await SavedJobModel.find({ candidateId: req.user!.userId })
      .populate({
        path: 'jobId',
        populate: { path: 'categoryId', select: 'name slug icon' },
      })
      .sort({ createdAt: -1 })
      .lean();
    sendSuccess(res, saved.filter((s) => Boolean(s.jobId)));
  } catch (err) {
    next(err);
  }
});

router.post('/saved-jobs/:jobId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await SavedJobModel.findOneAndUpdate(
      { candidateId: req.user!.userId, jobId: req.params.jobId },
      { candidateId: req.user!.userId, jobId: req.params.jobId },
      { upsert: true, new: true }
    );
    sendCreated(res, { jobId: req.params.jobId }, 'Job saved');
  } catch (err) {
    next(err);
  }
});

router.delete('/saved-jobs/:jobId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await SavedJobModel.deleteOne({
      candidateId: req.user!.userId,
      jobId: req.params.jobId,
    });
    sendSuccess(res, { jobId: req.params.jobId }, 'Removed from saved jobs');
  } catch (err) {
    next(err);
  }
});

export const jobSeekersRoutes = router;
