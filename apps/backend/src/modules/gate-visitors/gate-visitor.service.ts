import crypto from 'crypto';
import {
  GateStationConfigModel,
  GateVisitorModel,
  IGateStationConfig,
  IGateVisitor,
} from '../../database/models/gate-visitor.model';
import { ConflictError, NotFoundError } from '../../common/errors/app-error';

export function formatIstTimestamp(date: Date = new Date()): string {
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);
  return `${formatted} IST`;
}

function getIstYear(): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
  }).format(new Date());
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : phone.trim();
}

function sanitizeTenantKey(raw?: string): string {
  const clean = (raw || 'nalanda-campus')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-');
  return clean || 'nalanda-campus';
}

export class GateVisitorService {
  /**
   * Retrieve the permanent Gate QR configuration for a tenant (null if not yet generated).
   */
  public static async getGateQrConfig(tenantKey?: string): Promise<IGateStationConfig | null> {
    const cleanKey = sanitizeTenantKey(tenantKey);
    return GateStationConfigModel.findOne({ tenantKey: cleanKey }).lean<IGateStationConfig | null>();
  }

  /**
   * Generates the campus's single permanent Gate QR code ONCE.
   * Subsequent calls return the existing permanent QR config rather than regenerating it.
   */
  public static async generateGateQrOnce(params: {
    tenantKey?: string;
    campusName?: string;
    gateName?: string;
    createdBy?: string;
  }): Promise<{ alreadyGenerated: boolean; config: IGateStationConfig }> {
    const tenantKey = sanitizeTenantKey(params.tenantKey);
    const existing = await GateStationConfigModel.findOne({ tenantKey }).lean<IGateStationConfig | null>();
    if (existing) {
      return { alreadyGenerated: true, config: existing };
    }

    const prefix = tenantKey.replace(/[^a-z0-9]/gi, '').slice(0, 8).toUpperCase() || 'CAMPUS';
    const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const gateCode = `GATE-${prefix}-${randomSuffix}`;

    const created = await GateStationConfigModel.create({
      tenantKey,
      campusName: params.campusName?.trim() || 'Residential Campus',
      gateCode,
      gateName: params.gateName?.trim() || 'Main Gate #1',
      createdBy: params.createdBy?.trim() || 'System Owner',
      createdAtIst: formatIstTimestamp(),
      scanCount: 0,
      isLocked: true,
    });

    return { alreadyGenerated: false, config: created.toObject() };
  }

  /**
   * Metro-style Entry Scan: Visitor scans the single permanent Gate QR, submits
   * Name, Address, Mobile, Reason -> IST Entry Time is stamped automatically and a
   * unique Visitor ID + personal Metro Exit Token is generated.
   */
  public static async publicCheckIn(input: {
    tenantKey?: string;
    gateCode?: string;
    name: string;
    address: string;
    phone: string;
    reason: string;
    personToMeet?: string;
    idType?: 'AADHAAR' | 'PAN' | 'DRIVING_LICENSE' | 'SELF_QR';
    idNumber?: string;
  }): Promise<IGateVisitor> {
    let config: IGateStationConfig | null = null;
    if (input.gateCode) {
      config = await GateStationConfigModel.findOne({ gateCode: input.gateCode.trim() });
    }
    const tenantKey = sanitizeTenantKey(config?.tenantKey || input.tenantKey);

    if (!config) {
      const ensured = await this.generateGateQrOnce({ tenantKey });
      config = await GateStationConfigModel.findOne({ gateCode: ensured.config.gateCode });
    }

    if (config) {
      await GateStationConfigModel.updateOne({ _id: config._id }, { $inc: { scanCount: 1 } });
    }

    const now = new Date();
    const entryTimestamp = now.getTime();
    const entryTimeIst = formatIstTimestamp(now);
    const year = getIstYear();

    // Generate guaranteed unique separate Visitor ID & Metro Token QR
    const totalCount = await GateVisitorModel.countDocuments({ tenantKey });
    const seq = String(totalCount + 1).padStart(4, '0');
    const shortRand = crypto.randomBytes(2).toString('hex').toUpperCase();
    const visitorId = `VIS-${year}-${seq}-${shortRand}`;
    const passQrToken = `BARINA-${visitorId}`;

    const doc = await GateVisitorModel.create({
      tenantKey,
      gateCode: config?.gateCode || input.gateCode || 'MAIN-GATE-01',
      visitorId,
      passQrToken,
      name: input.name.trim(),
      address: input.address.trim(),
      phone: input.phone.trim(),
      reason: input.reason.trim(),
      personToMeet: input.personToMeet?.trim() || 'Main Gate Reception',
      idType: input.idType || 'SELF_QR',
      idNumber: input.idNumber?.trim() || 'QR-SELF-SCAN',
      entryTimeIst,
      entryTimestamp,
      status: 'INSIDE',
    });

    return doc.toObject();
  }

  /**
   * Metro-style Return / Exit Scan: Visitor (or watchman) scans the Gate QR or personal
   * Visitor ID / Metro Token on exit -> verifies token is currently INSIDE, stamps IST exit time,
   * computes visit duration, and closes/consumes the token (single-trip metro style).
   */
  public static async publicCheckOut(input: {
    tenantKey?: string;
    lookup: string;
    verifiedExitBy?: string;
  }): Promise<IGateVisitor> {
    const cleanLookup = input.lookup.trim();
    const phoneDigits = normalizePhone(cleanLookup);
    const tenantFilter = input.tenantKey ? { tenantKey: sanitizeTenantKey(input.tenantKey) } : {};

    const matchQuery = {
      ...tenantFilter,
      $or: [
        { visitorId: { $regex: new RegExp(`^${escapeRegex(cleanLookup)}$`, 'i') } },
        { passQrToken: { $regex: new RegExp(`^${escapeRegex(cleanLookup)}$`, 'i') } },
        { phone: cleanLookup },
        ...(phoneDigits.length >= 8 ? [{ phone: { $regex: new RegExp(`${escapeRegex(phoneDigits)}$`) } }] : []),
      ],
    };

    // Prefer active INSIDE token (like metro exit gate reading active token)
    const activeVisitor = await GateVisitorModel.findOne({
      ...matchQuery,
      status: 'INSIDE',
    }).sort({ entryTimestamp: -1 });

    if (!activeVisitor) {
      const alreadyExited = await GateVisitorModel.findOne({
        ...matchQuery,
        status: 'EXITED',
      }).sort({ entryTimestamp: -1 });

      if (alreadyExited) {
        throw new ConflictError(
          `Metro Token ${alreadyExited.visitorId} is already exited/completed (${alreadyExited.exitTimeIst || 'completed'}). Scan Gate QR to check in again for a new visit.`
        );
      }

      throw new NotFoundError(`No active visitor entry found matching "${cleanLookup}".`);
    }

    const now = new Date();
    const exitTimestamp = now.getTime();
    const exitTimeIst = formatIstTimestamp(now);
    const durationMinutes = Math.max(1, Math.round((exitTimestamp - activeVisitor.entryTimestamp) / 60000));

    activeVisitor.status = 'EXITED';
    activeVisitor.exitTimeIst = exitTimeIst;
    activeVisitor.exitTimestamp = exitTimestamp;
    activeVisitor.durationMinutes = durationMinutes;
    activeVisitor.verifiedExitBy = input.verifiedExitBy?.trim() || 'Gate QR Return Scan';
    await activeVisitor.save();

    return activeVisitor.toObject();
  }

  /**
   * Look up a visitor pass status by Visitor ID, Pass QR Token, or Mobile Number.
   */
  public static async lookupPass(lookup: string, tenantKey?: string): Promise<IGateVisitor | null> {
    const cleanLookup = lookup.trim();
    if (!cleanLookup) return null;
    const phoneDigits = normalizePhone(cleanLookup);
    const tenantFilter = tenantKey ? { tenantKey: sanitizeTenantKey(tenantKey) } : {};

    const matchQuery = {
      ...tenantFilter,
      $or: [
        { visitorId: { $regex: new RegExp(`^${escapeRegex(cleanLookup)}$`, 'i') } },
        { passQrToken: { $regex: new RegExp(`^${escapeRegex(cleanLookup)}$`, 'i') } },
        { phone: cleanLookup },
        ...(phoneDigits.length >= 8 ? [{ phone: { $regex: new RegExp(`${escapeRegex(phoneDigits)}$`) } }] : []),
      ],
    };

    const inside = await GateVisitorModel.findOne({ ...matchQuery, status: 'INSIDE' })
      .sort({ entryTimestamp: -1 })
      .lean<IGateVisitor | null>();
    if (inside) return inside;

    return GateVisitorModel.findOne(matchQuery)
      .sort({ entryTimestamp: -1 })
      .lean<IGateVisitor | null>();
  }

  /**
   * List visitors & gate configuration for the Gate Security Console.
   */
  public static async listConsoleState(tenantKey?: string): Promise<{
    gateConfig: IGateStationConfig | null;
    visitors: IGateVisitor[];
  }> {
    const cleanKey = sanitizeTenantKey(tenantKey);
    const [gateConfig, visitors] = await Promise.all([
      GateStationConfigModel.findOne({ tenantKey: cleanKey }).lean<IGateStationConfig | null>(),
      GateVisitorModel.find({ tenantKey: cleanKey })
        .sort({ entryTimestamp: -1 })
        .limit(100)
        .lean<IGateVisitor[]>(),
    ]);
    return { gateConfig, visitors };
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
