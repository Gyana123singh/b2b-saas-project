import { NextFunction, Request, Response, Router } from 'express';
import { z } from 'zod';
import { authGuard } from '../../common/guards/auth.guard';
import { superAdminGuard } from '../../common/guards/super-admin.guard';
import { AppError, NotFoundError } from '../../common/errors/app-error';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { PlatformLeadModel } from '../../database/models/platform-lead.model';
import { AuditLogModel } from '../../database/models/audit-log.model';
import { socketServer } from '../../realtime/socket.server';
import { formatIstTimestamp } from '../gate-visitors/gate-visitor.service';
import {
  CaptureLeadSchema,
  ManualLeadCreateSchema,
  UpdateLeadSchema,
  checkLeadCaptureRateLimit,
  createCapturedLead,
  escapeCsvCell,
} from './leads.service';

// ----------------------------------------------------------------------------
// 1. PUBLIC LEAD CAPTURE & EXTERNAL WEBSITE EMBED SNIPPET (/api/v1/leads/public)
// ----------------------------------------------------------------------------
export const publicLeadsRoutes = Router();

publicLeadsRoutes.post('/capture', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientIp =
      String(req.headers['x-forwarded-for'] || req.ip || 'unknown').split(',')[0].trim();
    const rate = checkLeadCaptureRateLimit(clientIp);
    if (!rate.allowed) {
      throw new AppError('Too many inquiry submissions from this IP. Please try again in a few minutes.', 429, 'RATE_LIMIT_EXCEEDED');
    }

    const input = CaptureLeadSchema.parse(req.body || {});

    // Silent honeypot filter for automated bots
    if (input.website_url && input.website_url.trim().length > 0) {
      sendCreated(
        res,
        {
          id: 'ignored',
          leadCode: 'BL-FILTERED',
          fullName: input.fullName,
          createdAtIst: formatIstTimestamp(),
          status: 'NEW',
        },
        'Inquiry received'
      );
      return;
    }

    const lead = await createCapturedLead({
      input,
      originHeader: req.headers.origin as string | undefined,
      refererHeader: req.headers.referer as string | undefined,
      ipAddress: clientIp,
    });

    sendCreated(
      res,
      {
        id: lead._id.toString(),
        leadCode: lead.leadCode,
        fullName: lead.fullName,
        createdAtIst: lead.createdAtIst,
        status: lead.status,
      },
      'Inquiry submitted successfully to BarinaTech CRM'
    );
  } catch (err) {
    next(err);
  }
});

/**
 * Self-contained JavaScript snippet script that can be embedded on barinatech.online OR
 * any external website (<script src="https://api.barinatech.online/api/v1/leads/public/widget.js" defer></script>).
 */
publicLeadsRoutes.get('/widget.js', (req: Request, res: Response) => {
  const host = req.get('x-forwarded-host') || req.get('host') || 'api.barinatech.online';
  const rawProto = String(req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
  const isLocalHost = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const proto = isLocalHost ? rawProto : 'https';
  const endpoint = `${proto}://${host}/api/v1/leads/public/capture`;

  const script = `/*! BarinaTech Real-Time Lead Capture Snippet v1.1 */
(function (win, doc) {
  var ENDPOINT = ${JSON.stringify(endpoint)};

  function getUtm() {
    try {
      var p = new URLSearchParams(win.location.search);
      return {
        utmSource: p.get('utm_source') || undefined,
        utmMedium: p.get('utm_medium') || undefined,
        utmCampaign: p.get('utm_campaign') || undefined
      };
    } catch (e) { return {}; }
  }

  function sendLead(payload) {
    var utm = getUtm();
    var body = Object.assign({
      sourceDomain: win.location.hostname || 'external-website',
      sourcePageUrl: win.location.href,
      referrerUrl: doc.referrer || undefined,
      integrationMode: 'EXTERNAL_WIDGET'
    }, utm, payload);

    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (json) {
        if (!r.ok || !json.success) {
          throw new Error((json && json.error && json.error.message) || 'Submission failed');
        }
        try {
          win.dispatchEvent(new CustomEvent('barina:lead-captured', { detail: json.data }));
        } catch (e) {}
        return json.data;
      });
    });
  }

  function bindExistingForms() {
    var forms = doc.querySelectorAll('form[data-barina-leads="true"]');
    forms.forEach(function (form) {
      if (form.__barinaBound) return;
      form.__barinaBound = true;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(form);
        var submitBtn = form.querySelector('[type="submit"]');
        var origText = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending...'; }
        sendLead({
          fullName: String(fd.get('fullName') || fd.get('name') || ''),
          organizationName: String(fd.get('organizationName') || fd.get('organization') || fd.get('company') || ''),
          phone: String(fd.get('phone') || fd.get('mobile') || ''),
          email: String(fd.get('email') || ''),
          buildTarget: String(fd.get('buildTarget') || fd.get('serviceType') || 'Custom Website & Web Application'),
          industryVertical: String(fd.get('industryVertical') || fd.get('industry') || 'General Business'),
          projectScope: String(fd.get('projectScope') || fd.get('message') || ''),
          website_url: String(fd.get('website_url') || '')
        }).then(function (data) {
          var statusEl = form.querySelector('[data-barina-status]');
          if (statusEl) {
            statusEl.textContent = 'Submitted! Reference: ' + data.leadCode;
            statusEl.style.color = '#059669';
          }
          form.reset();
        }).catch(function (err) {
          var statusEl = form.querySelector('[data-barina-status]');
          if (statusEl) {
            statusEl.textContent = err.message || 'Unable to submit right now.';
            statusEl.style.color = '#dc2626';
          }
        }).finally(function () {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origText; }
        });
      });
    });
  }

  function renderDropInWidgets() {
    var containers = doc.querySelectorAll('#barina-lead-form, [data-barina-widget="true"]');
    containers.forEach(function (root) {
      if (root.__barinaRendered) return;
      root.__barinaRendered = true;
      var sourceLabel = root.getAttribute('data-source') || win.location.hostname || 'external-website';
      root.innerHTML =
        '<form style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;padding:24px;box-shadow:0 10px 25px rgba(15,23,42,0.06);">' +
          '<div style="font-size:18px;font-weight:800;color:#0f172a;margin-bottom:4px;">Request a Demo or Project Quote</div>' +
          '<div style="font-size:12px;color:#64748b;margin-bottom:16px;">Powered by BarinaTech Real-Time Lead CRM</div>' +
          '<input name="website_url" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;width:1px;height:1px;" />' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:10px;">' +
            '<input name="fullName" required placeholder="Full Name *" style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;" />' +
            '<input name="organizationName" placeholder="Organization / Company" style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;" />' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:10px;">' +
            '<input name="phone" required placeholder="Phone / WhatsApp *" style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;" />' +
            '<input name="email" type="email" placeholder="Email (Optional)" style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;" />' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:10px;">' +
            '<select name="buildTarget" style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;background:#fff;">' +
              '<option>One Unified SaaS Platform (BusinessOS)</option>' +
              '<option>Custom Website &amp; Web Application</option>' +
              '<option>Native Mobile Application (iOS &amp; Android)</option>' +
              '<option>Complete Web + Mobile + SaaS Bundle</option>' +
            '</select>' +
            '<input name="industryVertical" placeholder="Industry (e.g. Education, Retail)" style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;" />' +
          '</div>' +
          '<textarea name="projectScope" rows="3" placeholder="Project scope &amp; requirements..." style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;margin-bottom:12px;"></textarea>' +
          '<button type="submit" style="width:100%;padding:12px;border:none;border-radius:12px;background:linear-gradient(90deg,#2563eb,#6d28d9);color:#fff;font-weight:700;font-size:14px;cursor:pointer;">Request Live Demo &amp; Proposal</button>' +
          '<div data-barina-status style="margin-top:10px;font-size:12px;font-weight:600;"></div>' +
        '</form>';
      var form = root.querySelector('form');
      form.setAttribute('data-barina-leads', 'true');
      form.__barinaBound = true;
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var fd = new FormData(form);
        var btn = form.querySelector('button[type="submit"]');
        var st = form.querySelector('[data-barina-status]');
        btn.disabled = true; btn.textContent = 'Submitting...';
        sendLead({
          sourceDomain: sourceLabel,
          fullName: String(fd.get('fullName') || ''),
          organizationName: String(fd.get('organizationName') || ''),
          phone: String(fd.get('phone') || ''),
          email: String(fd.get('email') || ''),
          buildTarget: String(fd.get('buildTarget') || 'One Unified SaaS Platform (BusinessOS)'),
          industryVertical: String(fd.get('industryVertical') || 'General Business'),
          projectScope: String(fd.get('projectScope') || ''),
          website_url: String(fd.get('website_url') || '')
        }).then(function (d) {
          st.textContent = 'Received! Reference ID: ' + d.leadCode + ' (' + d.createdAtIst + ')';
          st.style.color = '#059669';
          form.reset();
        }).catch(function (err) {
          st.textContent = err.message || 'Submission error';
          st.style.color = '#dc2626';
        }).finally(function () {
          btn.disabled = false; btn.textContent = 'Request Live Demo & Proposal';
        });
      });
    });
  }

  win.BarinaLeads = { capture: sendLead, init: function () { bindExistingForms(); renderDropInWidgets(); } };

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', win.BarinaLeads.init);
  } else {
    win.BarinaLeads.init();
  }
})(window, document);
`;

  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=120');
  res.send(script);
});

// ----------------------------------------------------------------------------
// 2. PROTECTED SUPER ADMIN LEADS MANAGEMENT (/api/v1/super-admin/leads)
// ----------------------------------------------------------------------------
export const superAdminLeadsRoutes = Router();
superAdminLeadsRoutes.use(authGuard, superAdminGuard);

superAdminLeadsRoutes.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const includeArchived = req.query.status === 'ARCHIVED';
    const filter: Record<string, any> = includeArchived ? {} : { isDeleted: false };
    if (typeof req.query.status === 'string' && req.query.status.trim()) {
      filter.status = req.query.status.trim();
    }
    if (typeof req.query.priority === 'string' && req.query.priority.trim()) {
      filter.priority = req.query.priority.trim();
    }
    if (typeof req.query.sourceDomain === 'string' && req.query.sourceDomain.trim()) {
      filter.sourceDomain = req.query.sourceDomain.trim().toLowerCase();
    }
    if (typeof req.query.buildTarget === 'string' && req.query.buildTarget.trim()) {
      filter.buildTarget = req.query.buildTarget.trim();
    }
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const safe = new RegExp(req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { leadCode: safe },
        { fullName: safe },
        { organizationName: safe },
        { phone: safe },
        { email: safe },
        { industryVertical: safe },
        { projectScope: safe },
        { sourceDomain: safe },
      ];
    }

    const [
      items,
      totalLeads,
      newLeads,
      hotLeads,
      demoScheduled,
      wonLeads,
      pipelineAgg,
      byBuildTarget,
      bySource,
      byIndustry,
      byStatus,
    ] = await Promise.all([
      PlatformLeadModel.find(filter).sort({ createdAt: -1 }).limit(200).lean(),
      PlatformLeadModel.countDocuments({ isDeleted: false }),
      PlatformLeadModel.countDocuments({ isDeleted: false, status: 'NEW' }),
      PlatformLeadModel.countDocuments({ isDeleted: false, priority: 'HOT' }),
      PlatformLeadModel.countDocuments({ isDeleted: false, status: 'DEMO_SCHEDULED' }),
      PlatformLeadModel.countDocuments({ isDeleted: false, status: 'WON' }),
      PlatformLeadModel.aggregate([
        { $match: { isDeleted: false, status: { $nin: ['LOST', 'ARCHIVED'] } } },
        { $group: { _id: null, totalValue: { $sum: { $ifNull: ['$estimatedValueInr', 0] } } } },
      ]),
      PlatformLeadModel.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$buildTarget', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      PlatformLeadModel.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$sourceDomain', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      PlatformLeadModel.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$industryVertical', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      PlatformLeadModel.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const conversionRatePct = totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 1000) / 10 : 0;

    sendSuccess(res, {
      items,
      kpis: {
        totalLeads,
        newLeads,
        hotLeads,
        demoScheduled,
        wonLeads,
        conversionRatePct,
        pipelineValueInr: pipelineAgg[0]?.totalValue || 0,
      },
      analytics: {
        byBuildTarget,
        bySource,
        byIndustry,
        byStatus,
      },
    });
  } catch (err) {
    next(err);
  }
});

superAdminLeadsRoutes.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = ManualLeadCreateSchema.parse(req.body || {});
    const lead = await createCapturedLead({
      input: {
        ...input,
        sourceDomain: input.sourceDomain || 'super-admin-manual',
        integrationMode: input.integrationMode || 'MANUAL',
      },
      ipAddress: req.ip,
      actorUserId: req.user!.userId,
      actorEmail: req.user!.email,
    });
    sendCreated(res, lead.toObject(), 'Manual lead created');
  } catch (err) {
    next(err);
  }
});

superAdminLeadsRoutes.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = UpdateLeadSchema.parse(req.body || {});
    const updatePayload: Record<string, any> = { ...input };
    if (input.status && input.status !== 'ARCHIVED') {
      updatePayload.isDeleted = false;
    } else if (input.status === 'ARCHIVED') {
      updatePayload.isDeleted = true;
    }

    const lead = await PlatformLeadModel.findOneAndUpdate(
      { _id: req.params.id },
      { $set: updatePayload },
      { new: true }
    );
    if (!lead) throw new NotFoundError('Lead inquiry not found');

    const obj = lead.toObject();
    socketServer.emitToSuperAdmin('platform:lead.updated', obj);
    await AuditLogModel.create({
      userId: req.user!.userId,
      userEmail: req.user!.email,
      action: 'PLATFORM_LEAD_UPDATED',
      module: 'BARINA_LEADS',
      resourceId: lead._id.toString(),
      metadata: input,
    });

    sendSuccess(res, obj, 'Lead updated');
  } catch (err) {
    next(err);
  }
});

superAdminLeadsRoutes.post('/:id/notes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const text = z.string().trim().min(1).max(2000).parse(req.body?.text);
    const note = {
      id: `note-${Date.now()}`,
      author: req.user!.email || 'Super Admin',
      text,
      createdAtIst: formatIstTimestamp(),
    };

    const lead = await PlatformLeadModel.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { $push: { notes: { $each: [note], $position: 0 } } },
      { new: true }
    );
    if (!lead) throw new NotFoundError('Lead inquiry not found');

    const obj = lead.toObject();
    socketServer.emitToSuperAdmin('platform:lead.updated', obj);
    sendSuccess(res, obj, 'Note added');
  } catch (err) {
    next(err);
  }
});

superAdminLeadsRoutes.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const lead = await PlatformLeadModel.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { $set: { isDeleted: true, status: 'ARCHIVED' } },
      { new: true }
    );
    if (!lead) throw new NotFoundError('Lead inquiry not found');
    socketServer.emitToSuperAdmin('platform:lead.deleted', { id: lead._id.toString() });
    sendSuccess(res, { id: lead._id.toString() }, 'Lead archived');
  } catch (err) {
    next(err);
  }
});

superAdminLeadsRoutes.get('/export.csv', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await PlatformLeadModel.find({ isDeleted: false }).sort({ createdAt: -1 }).lean();
    const header = [
      'Lead Code',
      'Full Name',
      'Organization',
      'Phone',
      'Email',
      'Build Target',
      'Industry Vertical',
      'Source Domain',
      'Status',
      'Priority',
      'Assigned To',
      'Estimated Value (INR)',
      'Follow-Up Date',
      'Next Action',
      'Created At (IST)',
      'Project Scope',
    ].join(',');

    const body = rows
      .map((r) =>
        [
          r.leadCode,
          r.fullName,
          r.organizationName || '',
          r.phone,
          r.email || '',
          r.buildTarget,
          r.industryVertical,
          r.sourceDomain,
          r.status,
          r.priority,
          r.assignedTo || '',
          r.estimatedValueInr ?? 0,
          r.followUpDate || '',
          r.nextAction || '',
          r.createdAtIst,
          r.projectScope || '',
        ]
          .map(escapeCsvCell)
          .join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="barinatech-leads.csv"');
    res.send(`${header}\n${body}`);
  } catch (err) {
    next(err);
  }
});
