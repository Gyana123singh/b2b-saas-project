import { NextFunction, Request, Response, Router } from 'express';
import { z } from 'zod';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { GateVisitorService } from './gate-visitor.service';

const router = Router();

const generateQrSchema = z.object({
  tenantKey: z.string().optional(),
  campusName: z.string().optional(),
  gateName: z.string().optional(),
  createdBy: z.string().optional(),
});

const publicCheckInSchema = z.object({
  tenantKey: z.string().optional(),
  gateCode: z.string().optional(),
  name: z.string().trim().min(2, 'Visitor full name is required'),
  address: z.string().trim().min(3, 'Visitor address is required'),
  phone: z.string().trim().min(6, 'Valid mobile number is required'),
  reason: z.string().trim().min(2, 'Reason for visit is required'),
  personToMeet: z.string().optional(),
  idType: z.enum(['AADHAAR', 'PAN', 'DRIVING_LICENSE', 'SELF_QR']).optional(),
  idNumber: z.string().optional(),
});

const publicCheckOutSchema = z.object({
  tenantKey: z.string().optional(),
  lookup: z.string().trim().min(2, 'Visitor ID, Pass QR Token, or Mobile Number is required'),
  verifiedExitBy: z.string().optional(),
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantKey = typeof req.query.tenantKey === 'string' ? req.query.tenantKey : undefined;
    const result = await GateVisitorService.listConsoleState(tenantKey);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

router.get('/gate-qr', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantKey = typeof req.query.tenantKey === 'string' ? req.query.tenantKey : undefined;
    const config = await GateVisitorService.getGateQrConfig(tenantKey);
    sendSuccess(res, config);
  } catch (err) {
    next(err);
  }
});

router.post('/gate-qr/generate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = generateQrSchema.parse(req.body || {});
    const result = await GateVisitorService.generateGateQrOnce(body);
    sendCreated(
      res,
      result,
      result.alreadyGenerated
        ? 'Permanent Gate QR already exists for this campus'
        : 'Permanent Gate QR generated successfully'
    );
  } catch (err) {
    next(err);
  }
});

router.post('/public/check-in', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = publicCheckInSchema.parse(req.body || {});
    const visitor = await GateVisitorService.publicCheckIn(body);
    sendCreated(res, visitor, `Checked in with Visitor ID ${visitor.visitorId}`);
  } catch (err) {
    next(err);
  }
});

router.post('/public/check-out', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = publicCheckOutSchema.parse(req.body || {});
    const visitor = await GateVisitorService.publicCheckOut(body);
    sendSuccess(res, visitor, `Exit stamped at ${visitor.exitTimeIst}`);
  } catch (err) {
    next(err);
  }
});

router.get('/public/pass', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const lookup = typeof req.query.lookup === 'string' ? req.query.lookup : '';
    const tenantKey = typeof req.query.tenantKey === 'string' ? req.query.tenantKey : undefined;
    const visitor = await GateVisitorService.lookupPass(lookup, tenantKey);
    sendSuccess(res, visitor);
  } catch (err) {
    next(err);
  }
});

export const gateVisitorRoutes = router;
