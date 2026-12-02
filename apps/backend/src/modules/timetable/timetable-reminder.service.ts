import {
  generateReminderJobsForDate,
  type IReminderDeliveryLog,
  type IReminderGlobalSettings,
  type IReminderTemplate,
  type ITeacherReminderOverride,
  type ITimetable,
  validateReminderTemplateVariables,
} from '@businessos/shared';
import {
  SubstituteAssignmentModel,
  TimetableModel,
  TimetableReminderJobModel,
  TimetableSettingsModel,
} from '../../database/models/timetable.model';
import { AuditLogModel } from '../../database/models/audit-log.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { socketServer } from '../../realtime/socket.server';
import { ForbiddenError, NotFoundError, ValidationError } from '../../common/errors/app-error';
import {
  DEFAULT_REMINDER_GLOBAL_SETTINGS,
  DEFAULT_REMINDER_TEMPLATES,
  DEFAULT_TIMETABLE_GENERAL_SETTINGS,
  DEFAULT_TIMETABLE_VISIBILITY_SETTINGS,
} from './timetable-defaults';

export class TimetableReminderService {
  private static workerInterval: NodeJS.Timeout | null = null;
  private static isProcessing = false;

  static async getOrCreateSettings(tenantId: string) {
    let doc = await TimetableSettingsModel.findOne({ tenantId }).setOptions({ tenantContext: { tenantId } });
    if (!doc) {
      doc = await TimetableSettingsModel.create({
        tenantId,
        general: DEFAULT_TIMETABLE_GENERAL_SETTINGS,
        visibility: DEFAULT_TIMETABLE_VISIBILITY_SETTINGS,
        reminderGlobal: DEFAULT_REMINDER_GLOBAL_SETTINGS,
        teacherOverrides: {},
        templates: DEFAULT_REMINDER_TEMPLATES,
      });
    }
    return doc;
  }

  static async updateReminderSettings(
    tenantId: string,
    actorId: string,
    actorEmail: string,
    patch: {
      reminderGlobal?: Partial<IReminderGlobalSettings>;
      teacherOverrides?: Record<string, ITeacherReminderOverride>;
      templates?: IReminderTemplate[];
    }
  ) {
    if (patch.templates) {
      for (const tpl of patch.templates) {
        const check = validateReminderTemplateVariables(tpl.body);
        if (!check.valid) {
          throw new ValidationError(
            `Template "${tpl.name}" contains unsupported variables: ${check.invalidVars.join(', ')}`
          );
        }
      }
    }

    const doc = await this.getOrCreateSettings(tenantId);
    if (patch.reminderGlobal) {
      doc.reminderGlobal = { ...doc.reminderGlobal, ...patch.reminderGlobal };
    }
    if (patch.teacherOverrides) {
      doc.teacherOverrides = { ...doc.teacherOverrides, ...patch.teacherOverrides };
    }
    if (patch.templates) {
      doc.templates = patch.templates;
    }
    doc.updatedBy = actorEmail;
    await doc.save();

    await AuditLogModel.create({
      tenantId,
      userId: actorId,
      userEmail: actorEmail,
      action: 'UPDATE_REMINDER_SETTINGS',
      module: 'TIMETABLE_REMINDERS',
      resourceId: doc._id.toString(),
      metadata: { updatedSections: Object.keys(patch) },
    });

    await this.recomputePendingJobsForTenant(tenantId);
    return doc;
  }

  /**
   * Cancels outdated pending reminder jobs for a timetable/tenant
   * and computes idempotent scheduled jobs for the active published versions.
   */
  static async recomputePendingJobsForTenant(tenantId: string, timetableId?: string) {
    const settings = await this.getOrCreateSettings(tenantId);
    const cancelFilter: Record<string, any> = {
      tenantId,
      status: { $in: ['SCHEDULED', 'QUEUED'] },
    };
    if (timetableId) cancelFilter.timetableId = timetableId;

    await TimetableReminderJobModel.updateMany(cancelFilter, {
      $set: { status: 'CANCELLED', failureReason: 'Superseded by updated timetable or reminder policy' },
    }).setOptions({ tenantContext: { tenantId } });

    const ttQuery: Record<string, any> = { tenantId, status: 'PUBLISHED' };
    if (timetableId) ttQuery._id = timetableId;

    const publishedDocs = await TimetableModel.find(ttQuery).setOptions({ tenantContext: { tenantId } });
    if (publishedDocs.length === 0) return { scheduledCount: 0 };

    const substitutes = await SubstituteAssignmentModel.find({
      tenantId,
      status: 'APPROVED',
    }).setOptions({ tenantContext: { tenantId } });

    const timetables: ITimetable[] = publishedDocs.map((d) => ({
      ...(d.toObject() as unknown as ITimetable),
      id: d._id.toString(),
      tenantId,
    }));

    const today = new Date();
    const dayKeys = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const scheduledDateIso = today.toISOString().slice(0, 10);
    const dayKey = dayKeys[today.getDay()];

    const generated = generateReminderJobsForDate({
      tenantId,
      collegeName: 'Nalanda Residential College',
      dateIso: scheduledDateIso,
      dayKey,
      timetables,
      substitutes: substitutes.map((s) => ({ ...(s.toObject() as any), id: s._id.toString() })),
      globalSettings: settings.reminderGlobal,
      teacherOverrides: settings.teacherOverrides || {},
      templates: settings.templates || DEFAULT_REMINDER_TEMPLATES,
    });

    let inserted = 0;
    for (const job of generated) {
      try {
        await TimetableReminderJobModel.updateOne(
          { idempotencyKey: job.idempotencyKey },
          { $setOnInsert: { ...job, tenantId } },
          { upsert: true }
        ).setOptions({ tenantContext: { tenantId } });
        inserted++;
      } catch {
        // Duplicate idempotencyKey safely skipped
      }
    }

    return { scheduledCount: inserted };
  }

  /**
   * Dispatch a single due reminder job via Outbox + Socket.IO, respecting channel & delivery tracking
   */
  static async dispatchJob(jobDoc: any) {
    const nowIso = new Date().toISOString();
    jobDoc.status = 'PROCESSING';
    await jobDoc.save();

    try {
      await OutboxService.recordEvent({
        tenantId: jobDoc.tenantId.toString(),
        eventType: 'TIMETABLE_TEACHER_REMINDER_DISPATCHED',
        routingKey: `timetable.reminder.${jobDoc.channel.toLowerCase()}`,
        payload: {
          jobId: jobDoc._id.toString(),
          idempotencyKey: jobDoc.idempotencyKey,
          teacherId: jobDoc.teacherId,
          teacherName: jobDoc.teacherName,
          channel: jobDoc.channel,
          message: jobDoc.renderedMessage,
          scheduledForIso: jobDoc.scheduledForIso,
        },
      });

      // In-app / real-time delivery arrives directly if socket server connected
      socketServer.emitToUser(jobDoc.teacherId, 'timetable:reminder', {
        id: jobDoc._id.toString(),
        subjectName: jobDoc.subjectName,
        className: jobDoc.className,
        sectionId: jobDoc.sectionId,
        periodTime: jobDoc.periodTime,
        reminderType: jobDoc.reminderType,
        message: jobDoc.renderedMessage,
      });

      // Never claim email/SMS/WhatsApp was DELIVERED before downstream webhook confirmation
      jobDoc.status = jobDoc.channel === 'IN_APP' ? 'DELIVERED' : 'ACCEPTED_BY_PROVIDER';
      jobDoc.processedAtIso = nowIso;
      jobDoc.providerResponse =
        jobDoc.channel === 'IN_APP'
          ? 'Persisted to teacher notification inbox'
          : `Accepted by ${jobDoc.channel} worker outbox`;
      await jobDoc.save();
    } catch (err: any) {
      jobDoc.retryCount += 1;
      jobDoc.failureReason = err.message || 'Dispatch failure';
      jobDoc.processedAtIso = nowIso;
      jobDoc.status = 'FAILED';
      await jobDoc.save();
    }
  }

  static async retryFailedJob(tenantId: string, jobId: string, actorId: string, actorEmail: string) {
    const job = await TimetableReminderJobModel.findOne({ _id: jobId, tenantId }).setOptions({
      tenantContext: { tenantId },
    });
    if (!job) throw new NotFoundError('Reminder delivery job not found');
    if (job.status !== 'FAILED') {
      throw new ValidationError('Only FAILED reminder notifications can be retried');
    }

    job.status = 'QUEUED';
    await job.save();
    await this.dispatchJob(job);

    await AuditLogModel.create({
      tenantId,
      userId: actorId,
      userEmail: actorEmail,
      action: 'RETRY_REMINDER_JOB',
      module: 'TIMETABLE_REMINDERS',
      resourceId: jobId,
      metadata: { retryCount: job.retryCount, resultingStatus: job.status },
    });

    return job;
  }

  static async getDeliveryHistory(
    tenantId: string,
    viewer: { role: string; teacherId?: string; isAdmin: boolean },
    filters: { teacherId?: string; status?: string; channel?: string }
  ) {
    const query: Record<string, any> = { tenantId };
    if (!viewer.isAdmin) {
      if (filters.teacherId && filters.teacherId !== viewer.teacherId) {
        throw new ForbiddenError('Teachers can only inspect their own reminder history');
      }
      query.teacherId = viewer.teacherId;
    } else if (filters.teacherId) {
      query.teacherId = filters.teacherId;
    }

    if (filters.status) query.status = filters.status;
    if (filters.channel) query.channel = filters.channel;

    const logs = await TimetableReminderJobModel.find(query)
      .sort({ scheduledForIso: -1 })
      .limit(200)
      .setOptions({ tenantContext: { tenantId } });

    return logs;
  }

  static startWorker(intervalMs = 15000): void {
    if (this.workerInterval) return;

    this.workerInterval = setInterval(async () => {
      if (this.isProcessing) return;
      this.isProcessing = true;
      try {
        const nowIso = new Date().toISOString().slice(0, 19);
        const dueJobs = await TimetableReminderJobModel.find({
          status: 'SCHEDULED',
          scheduledForIso: { $lte: nowIso },
        })
          .sort({ scheduledForIso: 1 })
          .limit(50)
          .setOptions({ bypassTenantFilter: true });

        for (const job of dueJobs) {
          await this.dispatchJob(job);
        }
      } catch {
        // Keep worker loop resilient if DB is offline during unit checks
      } finally {
        this.isProcessing = false;
      }
    }, intervalMs);

    console.log('[Timetable Reminder Worker] Background scheduled reminder engine started.');
  }

  static stopWorker(): void {
    if (this.workerInterval) {
      clearInterval(this.workerInterval);
      this.workerInterval = null;
    }
  }
}
