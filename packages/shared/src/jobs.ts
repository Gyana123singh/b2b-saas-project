import { z } from 'zod';

// ============================================================================
// BARINA JOBS — SHARED MARKETPLACE CONTRACTS, ENUMS & ZOD SCHEMAS
// ============================================================================

export enum MarketplaceRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN_MODERATOR = 'ADMIN_MODERATOR',
  EMPLOYER = 'EMPLOYER',
  RECRUITER = 'RECRUITER',
  JOB_SEEKER = 'JOB_SEEKER',
}

export enum ModeratorPermission {
  REVIEW_EMPLOYERS = 'REVIEW_EMPLOYERS',
  MODERATE_JOBS = 'MODERATE_JOBS',
  REVIEW_REPORTS = 'REVIEW_REPORTS',
  MANAGE_CATEGORIES = 'MANAGE_CATEGORIES',
  VIEW_ANALYTICS = 'VIEW_ANALYTICS',
}

export enum JobEmploymentType {
  FULL_TIME = 'FULL_TIME',
  PART_TIME = 'PART_TIME',
  WORK_FROM_HOME = 'WORK_FROM_HOME',
  HYBRID = 'HYBRID',
  FREELANCE = 'FREELANCE',
  INTERNSHIP = 'INTERNSHIP',
  APPRENTICESHIP = 'APPRENTICESHIP',
  CONTRACT = 'CONTRACT',
  TEMPORARY = 'TEMPORARY',
  PERMANENT = 'PERMANENT',
  DAILY_WAGE = 'DAILY_WAGE',
  WALK_IN_INTERVIEW = 'WALK_IN_INTERVIEW',
}

export enum WorkMode {
  ON_SITE = 'ON_SITE',
  REMOTE = 'REMOTE',
  HYBRID = 'HYBRID',
}

export enum SalaryType {
  MONTHLY = 'MONTHLY',
  YEARLY = 'YEARLY',
  DAILY = 'DAILY',
  HOURLY = 'HOURLY',
  PROJECT = 'PROJECT',
}

export enum SalaryVisibility {
  EXACT_RANGE = 'EXACT_RANGE',
  MINIMUM_ONLY = 'MINIMUM_ONLY',
  HIDDEN_NEGOTIABLE = 'HIDDEN_NEGOTIABLE',
}

export enum JobListingStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  PUBLISHED = 'PUBLISHED',
  REJECTED = 'REJECTED',
  PAUSED = 'PAUSED',
  CLOSED = 'CLOSED',
  EXPIRED = 'EXPIRED',
  SUSPENDED = 'SUSPENDED',
}

export enum ApplicationStatus {
  APPLIED = 'APPLIED',
  VIEWED = 'VIEWED',
  SHORTLISTED = 'SHORTLISTED',
  INTERVIEW_SCHEDULED = 'INTERVIEW_SCHEDULED',
  INTERVIEW_COMPLETED = 'INTERVIEW_COMPLETED',
  SELECTED = 'SELECTED',
  REJECTED = 'REJECTED',
  WITHDRAWN = 'WITHDRAWN',
}

export enum InterviewType {
  ONLINE = 'ONLINE',
  IN_PERSON = 'IN_PERSON',
  TELEPHONE = 'TELEPHONE',
  WALK_IN = 'WALK_IN',
}

export enum InterviewStatus {
  SCHEDULED = 'SCHEDULED',
  RESCHEDULED = 'RESCHEDULED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
}

export enum EmployerVerificationStatus {
  UNVERIFIED = 'UNVERIFIED',
  PENDING_REVIEW = 'PENDING_REVIEW',
  VERIFIED = 'VERIFIED',
  ADDITIONAL_INFO_REQUIRED = 'ADDITIONAL_INFO_REQUIRED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
}

export enum JobReportStatus {
  OPEN = 'OPEN',
  INVESTIGATING = 'INVESTIGATING',
  ACTION_TAKEN = 'ACTION_TAKEN',
  DISMISSED = 'DISMISSED',
  APPEALED = 'APPEALED',
}

export enum JobSubscriptionTier {
  FREE = 'FREE',
  STARTER = 'STARTER',
  BUSINESS = 'BUSINESS',
  PREMIUM = 'PREMIUM',
}

export const SUPPORTED_JOB_LANGUAGES = ['en', 'or', 'hi'] as const;
export type JobLanguageCode = (typeof SUPPORTED_JOB_LANGUAGES)[number];

export const JOBS_DISPLAY_TIMEZONE = 'Asia/Kolkata';

export const JOBS_SOCKET_EVENTS = {
  APPLICATION_CREATED: 'job.application.created',
  APPLICATION_VIEWED: 'job.application.viewed',
  APPLICATION_SHORTLISTED: 'job.application.shortlisted',
  APPLICATION_REJECTED: 'job.application.rejected',
  INTERVIEW_SCHEDULED: 'job.interview.scheduled',
  INTERVIEW_UPDATED: 'job.interview.updated',
  INTERVIEW_CANCELLED: 'job.interview.cancelled',
  JOB_PUBLISHED: 'job.published',
  JOB_EXPIRING: 'job.expiring',
  EMPLOYER_VERIFICATION_UPDATED: 'employer.verification.updated',
} as const;

export interface IJobPlanConfig {
  tier: JobSubscriptionTier;
  name: string;
  priceMonthlyInr: number;
  maxActiveListings: number;
  featuredCreditsPerMonth: number;
  advancedAnalytics: boolean;
  recruiterSeats: number;
  description: string;
}

export const DEFAULT_JOB_PLANS: IJobPlanConfig[] = [
  {
    tier: JobSubscriptionTier.FREE,
    name: 'Free Starter',
    priceMonthlyInr: 0,
    maxActiveListings: 1,
    featuredCreditsPerMonth: 0,
    advancedAnalytics: false,
    recruiterSeats: 1,
    description: '1 active job listing with basic applicant management and standard visibility.',
  },
  {
    tier: JobSubscriptionTier.STARTER,
    name: 'Starter Local',
    priceMonthlyInr: 499,
    maxActiveListings: 3,
    featuredCreditsPerMonth: 0,
    advancedAnalytics: false,
    recruiterSeats: 2,
    description: 'Up to 3 active job listings with candidate screening and interview scheduling.',
  },
  {
    tier: JobSubscriptionTier.BUSINESS,
    name: 'Business Growth',
    priceMonthlyInr: 999,
    maxActiveListings: 10,
    featuredCreditsPerMonth: 1,
    advancedAnalytics: true,
    recruiterSeats: 5,
    description: 'Up to 10 active job listings, pipeline tools, team access, and featured boost.',
  },
  {
    tier: JobSubscriptionTier.PREMIUM,
    name: 'Premium Recruiter',
    priceMonthlyInr: 1999,
    maxActiveListings: 25,
    featuredCreditsPerMonth: 3,
    advancedAnalytics: true,
    recruiterSeats: 15,
    description: 'Up to 25 active job listings, full recruitment analytics, and priority featured slots.',
  },
];

export interface IDefaultJobCategorySeed {
  name: string;
  slug: string;
  icon: string;
  description: string;
  sortOrder: number;
}

export const DEFAULT_JOB_CATEGORIES: IDefaultJobCategorySeed[] = [
  { name: 'Office & Administration', slug: 'office-administration', icon: 'Briefcase', description: 'Front desk, back office, clerk, data entry, and office coordinator roles.', sortOrder: 1 },
  { name: 'Sales & Marketing', slug: 'sales-marketing', icon: 'TrendingUp', description: 'Field sales, business development, digital marketing, and retail promoters.', sortOrder: 2 },
  { name: 'Hotel & Restaurant', slug: 'hotel-restaurant', icon: 'Utensils', description: 'Chefs, cooks, stewards, hospitality staff, and hotel operations.', sortOrder: 3 },
  { name: 'IT & Software', slug: 'it-software', icon: 'Code2', description: 'Developers, IT support, networking, QA, and software engineers.', sortOrder: 4 },
  { name: 'Healthcare & Medical', slug: 'healthcare-medical', icon: 'Stethoscope', description: 'Nurses, pharmacists, lab technicians, clinic receptionists, and doctors.', sortOrder: 5 },
  { name: 'Education & Training', slug: 'education-training', icon: 'GraduationCap', description: 'School teachers, coaching faculty, tutors, and academic coordinators.', sortOrder: 6 },
  { name: 'Delivery & Transportation', slug: 'delivery-transportation', icon: 'Truck', description: 'Delivery partners, commercial drivers, dispatchers, and fleet operators.', sortOrder: 7 },
  { name: 'Technical & Skilled Workers', slug: 'technical-skilled-workers', icon: 'Wrench', description: 'Electricians, plumbers, mechanics, welders, AC technicians, and fitters.', sortOrder: 8 },
  { name: 'Factory & Manufacturing', slug: 'factory-manufacturing', icon: 'Factory', description: 'Machine operators, assembly workers, supervisors, and quality inspectors.', sortOrder: 9 },
  { name: 'Domestic & Household', slug: 'domestic-household', icon: 'Home', description: 'Housekeeping, caretakers, cooks, gardeners, and home assistance.', sortOrder: 10 },
  { name: 'Beauty & Personal Care', slug: 'beauty-personal-care', icon: 'Sparkles', description: 'Salon stylists, beauticians, spa therapists, and makeup artists.', sortOrder: 11 },
  { name: 'Construction & Real Estate', slug: 'construction-real-estate', icon: 'Building2', description: 'Site supervisors, civil engineers, masons, property advisors, and surveyors.', sortOrder: 12 },
  { name: 'Banking & Finance', slug: 'banking-finance', icon: 'Landmark', description: 'Accountants, Tally operators, loan officers, auditors, and cashiers.', sortOrder: 13 },
  { name: 'Customer Support', slug: 'customer-support', icon: 'Headphones', description: 'Telecallers, helpdesk executives, BPO associates, and client support.', sortOrder: 14 },
  { name: 'Security Services', slug: 'security-services', icon: 'ShieldCheck', description: 'Security guards, gate supervisors, CCTV operators, and safety officers.', sortOrder: 15 },
  { name: 'Agriculture & Farming', slug: 'agriculture-farming', icon: 'Sprout', description: 'Agri-supervisors, dairy/poultry staff, tractor operators, and cold storage.', sortOrder: 16 },
  { name: 'Logistics & Warehouse', slug: 'logistics-warehouse', icon: 'Package', description: 'Inventory loaders, warehouse keepers, packers, and supply coordinators.', sortOrder: 17 },
  { name: 'Media & Creative', slug: 'media-creative', icon: 'Palette', description: 'Graphic designers, video editors, photographers, and content creators.', sortOrder: 18 },
  { name: 'Government & Public Sector', slug: 'government-public-sector', icon: 'Building', description: 'Authorized PSU contractual postings, civic project staff, and public notices.', sortOrder: 19 },
  { name: 'Other Jobs', slug: 'other-jobs', icon: 'Layers', description: 'General openings, trainee programs, and multi-skill opportunities.', sortOrder: 20 },
];

export const DEFAULT_JOB_LOCATIONS = [
  { country: 'India', state: 'Odisha', district: 'Ganjam', city: 'Berhampur', locality: 'Main Town / Gandhinagar', pincode: '760001', isPrimaryLaunchCity: true },
  { country: 'India', state: 'Odisha', district: 'Ganjam', city: 'Berhampur', locality: 'Bada Bazar / Aska Road', pincode: '760002', isPrimaryLaunchCity: true },
  { country: 'India', state: 'Odisha', district: 'Ganjam', city: 'Gopalpur', locality: 'Gopalpur-on-Sea', pincode: '761002', isPrimaryLaunchCity: false },
  { country: 'India', state: 'Odisha', district: 'Ganjam', city: 'Chhatrapur', locality: 'Chhatrapur HQ', pincode: '761020', isPrimaryLaunchCity: false },
  { country: 'India', state: 'Odisha', district: 'Ganjam', city: 'Hinjilicut', locality: 'Hinjilicut Market', pincode: '761102', isPrimaryLaunchCity: false },
  { country: 'India', state: 'Odisha', district: 'Ganjam', city: 'Digapahandi', locality: 'Digapahandi Town', pincode: '761012', isPrimaryLaunchCity: false },
] as const;

export const ALLOWED_APPLICATION_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  [ApplicationStatus.APPLIED]: [
    ApplicationStatus.VIEWED,
    ApplicationStatus.SHORTLISTED,
    ApplicationStatus.INTERVIEW_SCHEDULED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ],
  [ApplicationStatus.VIEWED]: [
    ApplicationStatus.SHORTLISTED,
    ApplicationStatus.INTERVIEW_SCHEDULED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ],
  [ApplicationStatus.SHORTLISTED]: [
    ApplicationStatus.INTERVIEW_SCHEDULED,
    ApplicationStatus.SELECTED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ],
  [ApplicationStatus.INTERVIEW_SCHEDULED]: [
    ApplicationStatus.INTERVIEW_COMPLETED,
    ApplicationStatus.SELECTED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ],
  [ApplicationStatus.INTERVIEW_COMPLETED]: [
    ApplicationStatus.SELECTED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ],
  [ApplicationStatus.SELECTED]: [],
  [ApplicationStatus.REJECTED]: [],
  [ApplicationStatus.WITHDRAWN]: [],
};

// ============================================================================
// ZOD VALIDATION SCHEMAS
// ============================================================================

export const CreateJobCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(60).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  parentCategoryId: z.string().trim().optional().nullable(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(320).optional(),
});

export const CreateJobLocationSchema = z.object({
  country: z.string().trim().min(2).default('India'),
  state: z.string().trim().min(2),
  district: z.string().trim().min(2),
  city: z.string().trim().min(2),
  locality: z.string().trim().optional(),
  pincode: z.string().trim().max(12).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  isActive: z.boolean().optional(),
});

export const JobLocationInputSchema = z.object({
  country: z.string().trim().default('India'),
  state: z.string().trim().min(2),
  district: z.string().trim().min(2),
  city: z.string().trim().min(2),
  locality: z.string().trim().optional(),
  address: z.string().trim().min(3),
  pincode: z.string().trim().max(12).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  remoteEligible: z.boolean().default(false),
});

export const ScreeningQuestionSchema = z.object({
  id: z.string().trim().min(1),
  question: z.string().trim().min(3).max(300),
  required: z.boolean().default(false),
  type: z.enum(['TEXT', 'YES_NO', 'NUMBER']).default('TEXT'),
});

export const CreateJobListingSchema = z.object({
  title: z.string().trim().min(3).max(160),
  categoryId: z.string().trim().min(1),
  subcategoryId: z.string().trim().optional(),
  description: z.string().trim().min(20).max(15000),
  responsibilities: z.array(z.string().trim().min(2)).default([]),
  requiredSkills: z.array(z.string().trim().min(1)).default([]),
  benefits: z.array(z.string().trim().min(1)).default([]),
  employmentType: z.nativeEnum(JobEmploymentType),
  workMode: z.nativeEnum(WorkMode).default(WorkMode.ON_SITE),
  experienceMinYears: z.number().min(0).max(50).default(0),
  experienceMaxYears: z.number().min(0).max(50).default(5),
  minimumEducation: z.string().trim().max(120).default('Any / 10th+'),
  requiredQualifications: z.array(z.string().trim()).default([]),
  vacanciesCount: z.number().int().min(1).max(500).default(1),
  salaryType: z.nativeEnum(SalaryType).default(SalaryType.MONTHLY),
  salaryMin: z.number().min(0).optional(),
  salaryMax: z.number().min(0).optional(),
  salaryNegotiable: z.boolean().default(false),
  salaryVisibility: z.nativeEnum(SalaryVisibility).default(SalaryVisibility.EXACT_RANGE),
  location: JobLocationInputSchema,
  applicationDeadline: z.string().datetime().optional(),
  interviewType: z.nativeEnum(InterviewType).default(InterviewType.IN_PERSON),
  walkInDetails: z.string().trim().max(1000).optional(),
  contactPerson: z.string().trim().max(120).optional(),
  contactPhone: z.string().trim().max(25).optional(),
  applicationMethod: z.enum(['IN_PLATFORM', 'WALK_IN', 'DIRECT_CALL']).default('IN_PLATFORM'),
  screeningQuestions: z.array(ScreeningQuestionSchema).default([]),
  preferredJoiningDate: z.string().optional(),
  isUrgent: z.boolean().default(false),
  submitForApproval: z.boolean().default(false),
});

export const UpdateJobListingSchema = CreateJobListingSchema.partial();

export const EducationEntrySchema = z.object({
  id: z.string().optional(),
  institution: z.string().trim().min(2),
  degree: z.string().trim().min(2),
  fieldOfStudy: z.string().trim().optional(),
  startYear: z.number().int().min(1950).max(2050).optional(),
  endYear: z.number().int().min(1950).max(2050).optional(),
  isCurrent: z.boolean().default(false),
  gradeOrPercentage: z.string().trim().optional(),
});

export const ExperienceEntrySchema = z.object({
  id: z.string().optional(),
  companyName: z.string().trim().min(2),
  roleTitle: z.string().trim().min(2),
  location: z.string().trim().optional(),
  startDate: z.string().trim().min(4),
  endDate: z.string().trim().optional(),
  isCurrent: z.boolean().default(false),
  summary: z.string().trim().max(2000).optional(),
});

export const JobSeekerProfileSchema = z.object({
  headline: z.string().trim().max(160).optional(),
  objective: z.string().trim().max(2000).optional(),
  phone: z.string().trim().min(6).max(25).optional(),
  whatsappNumber: z.string().trim().max(25).optional(),
  currentLocation: z
    .object({
      country: z.string().trim().default('India'),
      state: z.string().trim().default('Odisha'),
      district: z.string().trim().default('Ganjam'),
      city: z.string().trim().default('Berhampur'),
      locality: z.string().trim().optional(),
      pincode: z.string().trim().optional(),
    })
    .optional(),
  preferredLocations: z.array(z.string().trim()).default([]),
  preferredEmploymentTypes: z.array(z.nativeEnum(JobEmploymentType)).default([]),
  skills: z.array(z.string().trim().min(1)).default([]),
  certifications: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        issuer: z.string().trim().optional(),
        year: z.string().trim().optional(),
      })
    )
    .default([]),
  projects: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        summary: z.string().trim().optional(),
        url: z.string().trim().optional(),
      })
    )
    .default([]),
  languages: z.array(z.string().trim()).default(['English', 'Odia']),
  portfolioLinks: z.array(z.string().trim()).default([]),
  expectedSalaryMin: z.number().min(0).optional(),
  expectedSalaryMax: z.number().min(0).optional(),
  totalExperienceYears: z.number().min(0).max(50).default(0),
  highestEducation: z.string().trim().optional(),
  education: z.array(EducationEntrySchema).default([]),
  experience: z.array(ExperienceEntrySchema).default([]),
  profileVisibility: z.enum(['EMPLOYERS_ON_APPLY', 'VERIFIED_EMPLOYERS', 'HIDDEN']).default('EMPLOYERS_ON_APPLY'),
  notificationPreferences: z
    .object({
      inApp: z.boolean().default(true),
      email: z.boolean().default(true),
      sms: z.boolean().default(false),
      whatsapp: z.boolean().default(false),
      push: z.boolean().default(true),
    })
    .optional(),
});

export const EmployerProfileSchema = z.object({
  companyName: z.string().trim().min(2).max(160),
  tradeName: z.string().trim().max(160).optional(),
  organizationType: z.string().trim().max(80).default('Private Business'),
  industrySector: z.string().trim().max(100).optional(),
  tagline: z.string().trim().max(240).optional(),
  about: z.string().trim().max(4000).optional(),
  contactPerson: z.string().trim().min(2).max(120),
  businessEmail: z.string().trim().email(),
  businessPhone: z.string().trim().min(6).max(25),
  website: z.string().trim().max(300).optional(),
  address: z.string().trim().min(3).max(400),
  state: z.string().trim().default('Odisha'),
  district: z.string().trim().default('Ganjam'),
  city: z.string().trim().default('Berhampur'),
  locality: z.string().trim().optional(),
  pincode: z.string().trim().max(12).optional(),
  employeeCountRange: z.string().trim().optional(),
  foundedYear: z.number().int().min(1900).max(2050).optional(),
});

export const EmployerVerificationSubmitSchema = z.object({
  legalName: z.string().trim().min(2).max(180),
  registrationNumber: z.string().trim().max(100).optional(),
  gstOrPanNumber: z.string().trim().max(40).optional(),
  documentReferences: z
    .array(
      z.object({
        label: z.string().trim().min(2),
        fileName: z.string().trim().min(2),
        mimeType: z.string().trim(),
      })
    )
    .min(1, 'At least one verification document reference is required'),
  notes: z.string().trim().max(1000).optional(),
});

export const SubmitApplicationSchema = z.object({
  jobId: z.string().trim().min(1),
  resumeId: z.string().trim().optional(),
  coverNote: z.string().trim().max(2000).optional(),
  screeningAnswers: z
    .array(
      z.object({
        questionId: z.string().trim(),
        answer: z.string().trim().max(1000),
      })
    )
    .default([]),
});

export const UpdateApplicationStatusSchema = z.object({
  status: z.nativeEnum(ApplicationStatus),
  employerPrivateNote: z.string().trim().max(2000).optional(),
  candidateVisibleNote: z.string().trim().max(1000).optional(),
});

export const ScheduleInterviewSchema = z.object({
  applicationId: z.string().trim().min(1),
  interviewType: z.nativeEnum(InterviewType),
  interviewDate: z.string().trim().min(4),
  startTime: z.string().trim().min(3),
  endTime: z.string().trim().min(3),
  timezone: z.string().trim().default(JOBS_DISPLAY_TIMEZONE),
  meetingUrl: z.string().trim().max(500).optional(),
  interviewLocation: z.string().trim().max(400).optional(),
  instructions: z.string().trim().max(2000).optional(),
  interviewerName: z.string().trim().min(2).max(120),
});

export const CreateJobReportSchema = z.object({
  targetType: z.enum(['JOB_LISTING', 'EMPLOYER', 'CANDIDATE']),
  targetId: z.string().trim().min(1),
  reasonCode: z.enum([
    'FAKE_JOB',
    'ADVANCE_FEE_SCAM',
    'MISLEADING_SALARY',
    'DUPLICATE_LISTING',
    'INAPPROPRIATE_CONTENT',
    'UNAUTHORIZED_AGENT',
    'HARASSMENT',
    'OTHER',
  ]),
  description: z.string().trim().min(10).max(2000),
  evidenceUrls: z.array(z.string().trim()).default([]),
});

export const MarketplacePolicySchema = z.object({
  requireJobApprovalBeforePublish: z.boolean().default(true),
  requireEmployerVerificationForPosting: z.boolean().default(false),
  allowReapplyAfterWithdrawOrReject: z.boolean().default(false),
  defaultExpiryDays: z.number().int().min(7).max(365).default(30),
  featuredJobPriceInr: z.number().min(0).default(299),
  urgentBadgePriceInr: z.number().min(0).default(199),
  autoExpireEnabled: z.boolean().default(true),
});
