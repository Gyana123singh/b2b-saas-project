import mongoose from 'mongoose';
import {
  DEFAULT_JOB_CATEGORIES,
  DEFAULT_JOB_LOCATIONS,
  DEFAULT_JOB_PLANS,
} from '@businessos/shared';
import {
  JobCategoryModel,
  JobLocationModel,
  MarketplaceSettingsModel,
} from '../../database/models/jobs/job-taxonomy.model';
import { JobNotificationModel } from '../../database/models/jobs/job-application.model';
import { IJobSeekerProfileDocument } from '../../database/models/jobs/job-seeker.model';
import { AuditLogModel } from '../../database/models/audit-log.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { socketServer } from '../../realtime/socket.server';
import { redisService } from '../../cache/redis.service';

let taxonomyBootstrapDone = false;

export async function ensureJobsTaxonomySeeded(): Promise<void> {
  if (taxonomyBootstrapDone || mongoose.connection.readyState !== 1) {
    return;
  }

  try {
    const settingsExists = await MarketplaceSettingsModel.exists({ key: 'GLOBAL' });
    if (!settingsExists) {
      await MarketplaceSettingsModel.create({
        key: 'GLOBAL',
        plans: DEFAULT_JOB_PLANS,
      });
    }

    const catCount = await JobCategoryModel.countDocuments();
    if (catCount === 0) {
      await JobCategoryModel.insertMany(
        DEFAULT_JOB_CATEGORIES.map((c) => ({
          ...c,
          isActive: true,
          activeJobCount: 0,
        }))
      );
    }

    const locCount = await JobLocationModel.countDocuments();
    if (locCount === 0) {
      await JobLocationModel.insertMany(
        DEFAULT_JOB_LOCATIONS.map((l) => ({
          ...l,
          isActive: true,
          activeJobCount: 0,
        }))
      );
    }

    taxonomyBootstrapDone = true;
  } catch (err: any) {
    console.warn('[BarinaJobs] Taxonomy bootstrap warning:', err?.message || err);
  }
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

export function computeSeekerCompletion(profile: Partial<IJobSeekerProfileDocument>): number {
  let score = 15; // Base registered account
  if (profile.headline) score += 10;
  if (profile.objective) score += 10;
  if (profile.phone) score += 10;
  if (profile.currentLocation?.city) score += 10;
  if (profile.skills && profile.skills.length > 0) score += 15;
  if (profile.education && profile.education.length > 0) score += 15;
  if (profile.experience && profile.experience.length > 0) score += 10;
  if (profile.expectedSalaryMin || profile.expectedSalaryMax) score += 5;
  return Math.min(100, score);
}

export async function dispatchJobNotification(params: {
  userId?: string;
  tenantId?: string;
  eventType: string;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
}): Promise<void> {
  try {
    if (params.userId && mongoose.isValidObjectId(params.userId)) {
      await JobNotificationModel.create({
        userId: params.userId,
        tenantId: params.tenantId && mongoose.isValidObjectId(params.tenantId) ? params.tenantId : undefined,
        eventType: params.eventType,
        title: params.title,
        message: params.message,
        actionUrl: params.actionUrl,
        metadata: params.metadata,
        isRead: false,
      });

      socketServer.emitToUser(params.userId, params.eventType, {
        title: params.title,
        message: params.message,
        actionUrl: params.actionUrl,
        metadata: params.metadata,
        timestamp: new Date().toISOString(),
      });
    }

    if (params.tenantId && mongoose.isValidObjectId(params.tenantId)) {
      socketServer.emitToTenant(params.tenantId, params.eventType, {
        title: params.title,
        message: params.message,
        actionUrl: params.actionUrl,
        metadata: params.metadata,
        timestamp: new Date().toISOString(),
      });
    }

    await OutboxService.recordEvent({
      tenantId: params.tenantId && mongoose.isValidObjectId(params.tenantId) ? params.tenantId : undefined,
      eventType: params.eventType,
      routingKey: params.eventType,
      payload: {
        userId: params.userId,
        tenantId: params.tenantId,
        title: params.title,
        message: params.message,
        metadata: params.metadata,
      },
    });
  } catch (err: any) {
    console.warn('[BarinaJobs] Notification dispatch warning:', err?.message || err);
  }
}

export async function recordJobsAudit(params: {
  tenantId?: string;
  userId?: string;
  userEmail?: string;
  action: string;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}): Promise<void> {
  try {
    await AuditLogModel.create({
      tenantId: params.tenantId && mongoose.isValidObjectId(params.tenantId) ? params.tenantId : undefined,
      userId: params.userId && mongoose.isValidObjectId(params.userId) ? params.userId : undefined,
      userEmail: params.userEmail,
      action: params.action,
      module: 'BARINA_JOBS',
      resourceId: params.resourceId,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      metadata: params.metadata,
    });
  } catch (err: any) {
    console.warn('[BarinaJobs] Audit log warning:', err?.message || err);
  }
}

export async function invalidatePublicJobsCache(): Promise<void> {
  await redisService.del('jobs:categories:public');
  await redisService.del('jobs:locations:public');
}
