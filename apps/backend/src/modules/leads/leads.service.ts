import crypto from 'crypto';
import { z } from 'zod';
import {
  IPlatformLeadDocument,
  PlatformLeadModel,
  PlatformLeadPriority,
  PlatformLeadStatus,
} from '../../database/models/platform-lead.model';
import { AuditLogModel } from '../../database/models/audit-log.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { socketServer } from '../../realtime/socket.server';
import { formatIstTimestamp } from '../gate-visitors/gate-visitor.service';

export const CaptureLeadSchema = z.object({
  fullName: z.string().trim().min(2, 'Full Name is required').max(140),
  organizationName: z.string().trim().max(180).optional(),
  phone: z.string().trim().min(6, 'Phone / WhatsApp number is required').max(30),
  email: z.string().trim().email('Please provide a valid email address').optional().or(z.literal('')),
  buildTarget: z.string().trim().min(2).max(160).default('One Unified SaaS Platform (BusinessOS)'),
  industryVertical: z.string().trim().min(2).max(120).default('General Business'),
  projectScope: z.string().trim().max(4000).optional(),
  sourceDomain: z.string().trim().max(200).optional(),
  sourcePageUrl: z.string().trim().max(500).optional(),
  referrerUrl: z.string().trim().max(500).optional(),
  utmSource: z.string().trim().max(120).optional(),
  utmMedium: z.string().trim().max(120).optional(),
  utmCampaign: z.string().trim().max(120).optional(),
  integrationMode: z.enum(['BARINA_LANDING', 'EXTERNAL_WIDGET', 'REST_API', 'MANUAL']).optional(),
  website_url: z.string().max(200).optional(), // Optional anti-bot honeypot
});

export const LEAD_STATUS_VALUES = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'DEMO_SCHEDULED',
  'PROPOSAL_SENT',
  'WON',
  'LOST',
  'ARCHIVED',
] as const;

export const UpdateLeadSchema = z.object({
  status: z.enum(LEAD_STATUS_VALUES).optional(),
  priority: z.enum(['HOT', 'WARM', 'COLD']).optional(),
  assignedTo: z.string().trim().max(120).optional(),
  estimatedValueInr: z.number().min(0).optional(),
  followUpDate: z.string().trim().max(40).optional(),
  nextAction: z.string().trim().max(300).optional(),
});

export const ManualLeadCreateSchema = CaptureLeadSchema.omit({ website_url: true }).extend({
  status: z.enum(LEAD_STATUS_VALUES).optional(),
  priority: z.enum(['HOT', 'WARM', 'COLD']).optional(),
  assignedTo: z.string().trim().max(120).optional(),
  estimatedValueInr: z.number().min(0).optional(),
  followUpDate: z.string().trim().max(40).optional(),
  nextAction: z.string().trim().max(300).optional(),
});

export function extractHost(urlOrHeader?: string): string {
  if (!urlOrHeader) return 'external-website';
  try {
    return new URL(urlOrHeader).hostname.toLowerCase();
  } catch {
    return urlOrHeader.trim().toLowerCase().slice(0, 120) || 'external-website';
  }
}

export function inferPriority(buildTarget: string, projectScope?: string): PlatformLeadPriority {
  const combined = `${buildTarget} ${projectScope || ''}`.toLowerCase();
  if (
    combined.includes('bundle') ||
    combined.includes('enterprise') ||
    combined.includes('white-label') ||
    combined.includes('urgent') ||
    combined.includes('saas')
  ) {
    return 'HOT';
  }
  return 'WARM';
}

export function buildLeadCode(existingCount: number, now = new Date()): string {
  const year = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(now);
  const seq = String(Math.max(0, existingCount) + 1).padStart(4, '0');
  const hex = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `BL-${year}-${seq}-${hex}`;
}

export function escapeCsvCell(value: unknown): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

// Lightweight per-IP sliding window limiter for unauthenticated public submissions
const ipHits = new Map<string, number[]>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_HITS = 25;

export function checkLeadCaptureRateLimit(
  ipKey: string,
  nowMs = Date.now(),
  maxHits = RATE_MAX_HITS,
  windowMs = RATE_WINDOW_MS
): { allowed: boolean; remaining: number } {
  const normalized = ipKey || 'unknown';
  const recent = (ipHits.get(normalized) || []).filter((ts) => nowMs - ts < windowMs);
  if (recent.length >= maxHits) {
    ipHits.set(normalized, recent);
    return { allowed: false, remaining: 0 };
  }
  recent.push(nowMs);
  ipHits.set(normalized, recent);
  if (ipHits.size > 5000) {
    const firstKey = ipHits.keys().next().value;
    if (firstKey) ipHits.delete(firstKey);
  }
  return { allowed: true, remaining: Math.max(0, maxHits - recent.length) };
}

export function resetLeadCaptureRateLimiter(): void {
  ipHits.clear();
}

export interface CreateCapturedLeadOptions {
  input: z.infer<typeof CaptureLeadSchema> & {
    status?: PlatformLeadStatus;
    priority?: PlatformLeadPriority;
    assignedTo?: string;
    estimatedValueInr?: number;
    followUpDate?: string;
    nextAction?: string;
  };
  originHeader?: string;
  refererHeader?: string;
  ipAddress?: string;
  actorUserId?: string;
  actorEmail?: string;
}

export async function createCapturedLead(opts: CreateCapturedLeadOptions): Promise<IPlatformLeadDocument> {
  const { input, originHeader, refererHeader, ipAddress, actorUserId, actorEmail } = opts;
  const total = await PlatformLeadModel.countDocuments();
  const leadCode = buildLeadCode(total);
  const originDomain = extractHost(
    input.sourceDomain || originHeader || input.sourcePageUrl || refererHeader
  );
  const createdAtIst = formatIstTimestamp();
  const priority = input.priority || inferPriority(input.buildTarget, input.projectScope);

  const lead = await PlatformLeadModel.create({
    fullName: input.fullName,
    organizationName: input.organizationName,
    phone: input.phone,
    email: input.email || undefined,
    buildTarget: input.buildTarget,
    industryVertical: input.industryVertical,
    projectScope: input.projectScope,
    sourcePageUrl: input.sourcePageUrl || refererHeader,
    referrerUrl: input.referrerUrl,
    utmSource: input.utmSource,
    utmMedium: input.utmMedium,
    utmCampaign: input.utmCampaign,
    leadCode,
    sourceDomain: originDomain,
    integrationMode: input.integrationMode || 'EXTERNAL_WIDGET',
    status: input.status || 'NEW',
    priority,
    assignedTo: input.assignedTo,
    estimatedValueInr: input.estimatedValueInr,
    followUpDate: input.followUpDate,
    nextAction: input.nextAction,
    createdAtIst,
    notes: [],
  });

  const leadObj = lead.toObject();
  socketServer.emitToSuperAdmin('platform:lead.created', leadObj);

  await OutboxService.recordEvent({
    eventType: 'platform.lead.created',
    routingKey: 'platform.lead.created',
    payload: {
      leadId: lead._id.toString(),
      leadCode,
      fullName: lead.fullName,
      organizationName: lead.organizationName,
      phone: lead.phone,
      sourceDomain: lead.sourceDomain,
    },
  });

  await AuditLogModel.create({
    userId: actorUserId,
    userEmail: actorEmail,
    action: actorUserId ? 'PLATFORM_LEAD_MANUAL_CREATED' : 'PLATFORM_LEAD_CAPTURED',
    module: 'BARINA_LEADS',
    resourceId: lead._id.toString(),
    ipAddress,
    metadata: { leadCode, sourceDomain: lead.sourceDomain, buildTarget: lead.buildTarget },
  });

  return lead;
}
