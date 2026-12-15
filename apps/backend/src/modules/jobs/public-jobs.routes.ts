import { NextFunction, Request, Response, Router } from 'express';
import { JobEmploymentType, JobListingStatus } from '@businessos/shared';
import { sendSuccess } from '../../common/utils/response';
import { NotFoundError } from '../../common/errors/app-error';
import { JobListingModel } from '../../database/models/jobs/job-listing.model';
import { EmployerProfileModel } from '../../database/models/jobs/employer.model';
import {
  JobCategoryModel,
  JobLocationModel,
} from '../../database/models/jobs/job-taxonomy.model';
import { ensureJobsTaxonomySeeded } from './jobs.helpers';
import { redisService } from '../../cache/redis.service';

const router = Router();

function buildPublishedFilter(query: Request['query']) {
  const now = new Date();
  const filter: Record<string, any> = {
    status: JobListingStatus.PUBLISHED,
    isDeleted: false,
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: now } }],
  };

  if (typeof query.q === 'string' && query.q.trim()) {
    const q = query.q.trim();
    const safeRegex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { title: safeRegex },
        { companyName: safeRegex },
        { requiredSkills: safeRegex },
        { 'location.city': safeRegex },
        { 'location.locality': safeRegex },
        { description: safeRegex },
      ],
    });
  }

  if (typeof query.categoryId === 'string' && query.categoryId.trim()) {
    filter.categoryId = query.categoryId.trim();
  }

  if (typeof query.city === 'string' && query.city.trim()) {
    filter['location.city'] = new RegExp(`^${escapeRx(query.city.trim())}$`, 'i');
  }

  if (typeof query.district === 'string' && query.district.trim()) {
    filter['location.district'] = new RegExp(`^${escapeRx(query.district.trim())}$`, 'i');
  }

  if (typeof query.state === 'string' && query.state.trim()) {
    filter['location.state'] = new RegExp(`^${escapeRx(query.state.trim())}$`, 'i');
  }

  if (typeof query.pincode === 'string' && query.pincode.trim()) {
    filter['location.pincode'] = query.pincode.trim();
  }

  if (typeof query.employmentType === 'string' && query.employmentType.trim()) {
    filter.employmentType = query.employmentType.trim();
  }

  if (typeof query.workMode === 'string' && query.workMode.trim()) {
    filter.workMode = query.workMode.trim();
  }

  if (typeof query.education === 'string' && query.education.trim()) {
    filter.minimumEducation = new RegExp(escapeRx(query.education.trim()), 'i');
  }

  if (typeof query.companySlug === 'string' && query.companySlug.trim()) {
    filter.companySlug = query.companySlug.trim().toLowerCase();
  }

  if (query.verifiedOnly === 'true') {
    filter.employerVerified = true;
  }

  if (query.urgentOnly === 'true') {
    filter.isUrgent = true;
  }

  if (query.walkInOnly === 'true') {
    filter.employmentType = JobEmploymentType.WALK_IN_INTERVIEW;
  }

  if (typeof query.minSalary === 'string' && !Number.isNaN(Number(query.minSalary))) {
    filter.salaryMax = { $gte: Number(query.minSalary) };
  }

  if (typeof query.maxSalary === 'string' && !Number.isNaN(Number(query.maxSalary))) {
    filter.salaryMin = { $lte: Number(query.maxSalary) };
  }

  if (typeof query.minExp === 'string' && !Number.isNaN(Number(query.minExp))) {
    filter.experienceMaxYears = { $gte: Number(query.minExp) };
  }

  if (typeof query.postedWithinDays === 'string' && !Number.isNaN(Number(query.postedWithinDays))) {
    const days = Math.max(1, Math.min(365, Number(query.postedWithinDays)));
    filter.publishedAt = { $gte: new Date(Date.now() - days * 86400000) };
  }

  return filter;
}

function escapeRx(val: string): string {
  return val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureJobsTaxonomySeeded();

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const skip = (page - 1) * limit;

    const filter = buildPublishedFilter(req.query);

    if (typeof req.query.category === 'string' && req.query.category.trim()) {
      const cat = await JobCategoryModel.findOne({ slug: req.query.category.trim().toLowerCase() })
        .select('_id')
        .lean();
      if (cat) {
        filter.categoryId = cat._id;
      } else {
        return sendSuccess(res, { items: [], total: 0, page, limit, totalPages: 0 });
      }
    }

    const sortKey = typeof req.query.sort === 'string' ? req.query.sort : 'recent';
    let sortObj: Record<string, 1 | -1> = { isFeatured: -1, publishedAt: -1 };
    if (sortKey === 'salary_asc') sortObj = { salaryMin: 1, publishedAt: -1 };
    else if (sortKey === 'salary_desc') sortObj = { salaryMax: -1, publishedAt: -1 };
    else if (sortKey === 'relevant') sortObj = { isFeatured: -1, isUrgent: -1, publishedAt: -1 };

    const [items, total] = await Promise.all([
      JobListingModel.find(filter)
        .populate('categoryId', 'name slug icon')
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      JobListingModel.countDocuments(filter),
    ]);

    sendSuccess(res, {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/featured', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureJobsTaxonomySeeded();
    const items = await JobListingModel.find({
      status: JobListingStatus.PUBLISHED,
      isDeleted: false,
      isFeatured: true,
    })
      .populate('categoryId', 'name slug icon')
      .sort({ publishedAt: -1 })
      .limit(12)
      .lean();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

router.get('/urgent', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureJobsTaxonomySeeded();
    const items = await JobListingModel.find({
      status: JobListingStatus.PUBLISHED,
      isDeleted: false,
      isUrgent: true,
    })
      .populate('categoryId', 'name slug icon')
      .sort({ publishedAt: -1 })
      .limit(20)
      .lean();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

router.get('/walk-in', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureJobsTaxonomySeeded();
    const items = await JobListingModel.find({
      status: JobListingStatus.PUBLISHED,
      isDeleted: false,
      employmentType: JobEmploymentType.WALK_IN_INTERVIEW,
    })
      .populate('categoryId', 'name slug icon')
      .sort({ publishedAt: -1 })
      .limit(20)
      .lean();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureJobsTaxonomySeeded();
    const cached = await redisService.get<any[]>('jobs:categories:public');
    if (cached) {
      return sendSuccess(res, cached);
    }

    const categories = await JobCategoryModel.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    const counts = await JobListingModel.aggregate([
      { $match: { status: JobListingStatus.PUBLISHED, isDeleted: false } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const enriched = categories.map((cat) => ({
      ...cat,
      activeJobCount: countMap.get(String(cat._id)) || 0,
    }));

    await redisService.set('jobs:categories:public', enriched, 120);
    sendSuccess(res, enriched);
  } catch (err) {
    next(err);
  }
});

router.get('/locations', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureJobsTaxonomySeeded();
    const cached = await redisService.get<any[]>('jobs:locations:public');
    if (cached) {
      return sendSuccess(res, cached);
    }

    const locations = await JobLocationModel.find({ isActive: true })
      .sort({ isPrimaryLaunchCity: -1, state: 1, district: 1, city: 1 })
      .lean();

    await redisService.set('jobs:locations:public', locations, 180);
    sendSuccess(res, locations);
  } catch (err) {
    next(err);
  }
});

router.get('/companies', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const filter: Record<string, any> = { isSuspended: false };
    if (typeof req.query.city === 'string' && req.query.city.trim()) {
      filter.city = new RegExp(`^${escapeRx(req.query.city.trim())}$`, 'i');
    }
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const safe = new RegExp(escapeRx(req.query.q.trim()), 'i');
      filter.$or = [{ companyName: safe }, { industrySector: safe }, { city: safe }];
    }

    const [companies, total] = await Promise.all([
      EmployerProfileModel.find(filter)
        .select('companyName tradeName slug organizationType industrySector tagline city district state verificationStatus employeeCountRange website logoUrl')
        .sort({ verificationStatus: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      EmployerProfileModel.countDocuments(filter),
    ]);

    sendSuccess(res, { items: companies, total, page, limit });
  } catch (err) {
    next(err);
  }
});

router.get('/companies/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const company = await EmployerProfileModel.findOne({
      slug: String(req.params.slug).toLowerCase(),
      isSuspended: false,
    })
      .select('companyName tradeName slug organizationType industrySector tagline about city district state locality address website employeeCountRange foundedYear verificationStatus logoUrl')
      .lean();

    if (!company) {
      throw new NotFoundError('Company profile not found');
    }

    const activeJobs = await JobListingModel.find({
      employerId: company._id,
      status: JobListingStatus.PUBLISHED,
      isDeleted: false,
    })
      .populate('categoryId', 'name slug icon')
      .sort({ publishedAt: -1 })
      .limit(50)
      .lean();

    sendSuccess(res, { company, jobs: activeJobs });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = String(req.params.slug).toLowerCase();
    const job = await JobListingModel.findOne({
      slug,
      status: JobListingStatus.PUBLISHED,
      isDeleted: false,
    })
      .populate('categoryId', 'name slug icon')
      .populate('employerId', 'companyName slug city district state verificationStatus organizationType industrySector website tagline logoUrl')
      .lean();

    if (!job) {
      throw new NotFoundError('Job listing not found or no longer active');
    }

    await JobListingModel.updateOne({ _id: job._id }, { $inc: { viewsCount: 1 } });
    sendSuccess(res, job);
  } catch (err) {
    next(err);
  }
});

export const publicJobsRoutes = router;
