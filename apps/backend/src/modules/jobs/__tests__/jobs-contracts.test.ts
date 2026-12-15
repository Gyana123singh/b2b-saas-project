import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_APPLICATION_TRANSITIONS,
  ApplicationStatus,
  CreateJobListingSchema,
  DEFAULT_JOB_CATEGORIES,
  DEFAULT_JOB_PLANS,
  JobEmploymentType,
  JobSubscriptionTier,
  MarketplacePolicySchema,
  ModeratorPermission,
  ScheduleInterviewSchema,
  SubmitApplicationSchema,
} from '@businessos/shared';
import { computeSeekerCompletion, slugifyText } from '../jobs.helpers';
import { requireJobsModerator } from '../jobs.guards';

test('DEFAULT_JOB_CATEGORIES provides 20 unique categorized slugs', () => {
  assert.equal(DEFAULT_JOB_CATEGORIES.length, 20);
  const slugs = new Set(DEFAULT_JOB_CATEGORIES.map((c) => c.slug));
  assert.equal(slugs.size, 20);
});

test('DEFAULT_JOB_PLANS defines FREE, STARTER (499), BUSINESS (999), PREMIUM (1999)', () => {
  const byTier = new Map(DEFAULT_JOB_PLANS.map((p) => [p.tier, p]));
  assert.equal(byTier.get(JobSubscriptionTier.FREE)?.priceMonthlyInr, 0);
  assert.equal(byTier.get(JobSubscriptionTier.STARTER)?.priceMonthlyInr, 499);
  assert.equal(byTier.get(JobSubscriptionTier.BUSINESS)?.priceMonthlyInr, 999);
  assert.equal(byTier.get(JobSubscriptionTier.PREMIUM)?.priceMonthlyInr, 1999);
});

test('CreateJobListingSchema validates Berhampur job payload and rejects short descriptions', () => {
  const valid = CreateJobListingSchema.safeParse({
    title: 'Accounts & Tally Executive',
    categoryId: 'cat-13',
    description: 'Manage GST billing, Tally Prime entries, and daily cash reconciliation in Berhampur.',
    employmentType: JobEmploymentType.FULL_TIME,
    location: {
      state: 'Odisha',
      district: 'Ganjam',
      city: 'Berhampur',
      address: 'Main Road, Gandhinagar',
    },
  });
  assert.equal(valid.success, true);

  const invalid = CreateJobListingSchema.safeParse({
    title: 'Hi',
    categoryId: '',
    description: 'Too short',
    employmentType: JobEmploymentType.FULL_TIME,
    location: { state: 'Odisha', district: 'Ganjam', city: 'Berhampur', address: 'A' },
  });
  assert.equal(invalid.success, false);
});

test('Application lifecycle enforces valid forward transitions and locks terminal states', () => {
  assert.ok(ALLOWED_APPLICATION_TRANSITIONS[ApplicationStatus.APPLIED].includes(ApplicationStatus.SHORTLISTED));
  assert.equal(ALLOWED_APPLICATION_TRANSITIONS[ApplicationStatus.SELECTED].length, 0);
  assert.equal(ALLOWED_APPLICATION_TRANSITIONS[ApplicationStatus.WITHDRAWN].length, 0);
});

test('ScheduleInterviewSchema defaults timezone to Asia/Kolkata', () => {
  const parsed = ScheduleInterviewSchema.parse({
    applicationId: 'app-1',
    interviewType: 'IN_PERSON',
    interviewDate: '2026-12-20',
    startTime: '11:00',
    endTime: '11:45',
    interviewerName: 'HR Lead',
  });
  assert.equal(parsed.timezone, 'Asia/Kolkata');
});

test('SubmitApplicationSchema & MarketplacePolicySchema enforce strict defaults', () => {
  const policy = MarketplacePolicySchema.parse({});
  assert.equal(policy.requireJobApprovalBeforePublish, true);
  assert.equal(policy.allowReapplyAfterWithdrawOrReject, false);
  const app = SubmitApplicationSchema.parse({ jobId: 'job-123' });
  assert.deepEqual(app.screeningAnswers, []);
});

test('slugifyText and computeSeekerCompletion behave deterministically', () => {
  assert.equal(slugifyText('  Hotel & Restaurant Chef (Berhampur)!  '), 'hotel-restaurant-chef-berhampur');
  assert.equal(computeSeekerCompletion({}), 15);
  assert.equal(
    computeSeekerCompletion({
      headline: 'Java Developer',
      objective: 'Build SaaS',
      phone: '9876543210',
      currentLocation: { country: 'India', state: 'Odisha', district: 'Ganjam', city: 'Berhampur' },
      skills: ['TypeScript'],
      education: [{ institution: 'Berhampur Univ', degree: 'MCA', isCurrent: false }],
      experience: [{ companyName: 'BarinaTech', roleTitle: 'Dev', startDate: '2025-01', isCurrent: true }],
      expectedSalaryMin: 25000,
    }),
    100
  );
});

test('requireJobsModerator rejects unauthenticated requests and allows platform admins', async () => {
  const guard = requireJobsModerator(ModeratorPermission.MODERATE_JOBS);

  await new Promise<void>((resolve) => {
    guard({} as any, {} as any, (err?: any) => {
      assert.ok(err);
      assert.equal(err.statusCode, 401);
      resolve();
    });
  });

  await new Promise<void>((resolve) => {
    guard(
      { user: { userId: 'u-1', email: 'admin@barina.io', isPlatformAdmin: true } } as any,
      {} as any,
      (err?: any) => {
        assert.equal(err, undefined);
        resolve();
      }
    );
  });
});
