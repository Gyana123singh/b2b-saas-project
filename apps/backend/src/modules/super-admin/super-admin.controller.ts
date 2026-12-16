import { Request, Response, NextFunction } from 'express';
import { SuperAdminService } from './super-admin.service';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import {
  AssignTenantSubscriptionSchema,
  CreateIndustryBlueprintSchema,
  CreateSubscriptionPlanSchema,
  CreateSuperAdminTenantSchema,
  TenantStatus,
  UpdateIndustryBlueprintSchema,
  UpdateSubscriptionPlanSchema,
  UpdateSuperAdminCredentialsSchema,
  UpdateTenantSchema,
  VerifyCustomDomainSchema,
  WhiteLabelBrandingSchema,
} from '@businessos/shared';
import { z } from 'zod';

const UpdateTenantStatusSchema = z.object({
  status: z.nativeEnum(TenantStatus),
  statusReason: z.string().optional(),
});

export class SuperAdminController {
  public static async getDashboardStats(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const stats = await SuperAdminService.getDashboardStats();
      sendSuccess(res, stats);
    } catch (err) {
      next(err);
    }
  }

  public static async listTenants(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const { industry, status, search } = req.query as {
        industry?: string;
        status?: string;
        search?: string;
      };

      const result = await SuperAdminService.listTenants({
        page,
        limit,
        industry,
        status,
        search,
      });

      sendSuccess(res, result.tenants, undefined, 200, result.meta);
    } catch (err) {
      next(err);
    }
  }

  public static async updateTenantStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { tenantId } = req.params;
      const validated = UpdateTenantStatusSchema.parse(req.body);
      const updated = await SuperAdminService.updateTenantStatus(
        tenantId,
        validated.status,
        validated.statusReason
      );
      sendSuccess(res, updated, `Tenant status updated to ${validated.status}`);
    } catch (err) {
      next(err);
    }
  }

  public static async listPlans(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const plans = await SuperAdminService.listPlans();
      sendSuccess(res, plans);
    } catch (err) {
      next(err);
    }
  }

  public static async createPlan(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = CreateSubscriptionPlanSchema.parse(req.body);
      const created = await SuperAdminService.createPlan(validated);
      sendCreated(res, created, `Subscription plan '${created.name}' created`);
    } catch (err) {
      next(err);
    }
  }

  public static async updatePlan(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = UpdateSubscriptionPlanSchema.parse(req.body);
      const updated = await SuperAdminService.updatePlan(req.params.planId, validated);
      sendSuccess(res, updated, `Subscription plan '${updated.name}' updated`);
    } catch (err) {
      next(err);
    }
  }

  public static async deletePlan(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await SuperAdminService.deletePlan(req.params.planId);
      sendSuccess(res, result, 'Subscription plan deleted');
    } catch (err) {
      next(err);
    }
  }

  public static async assignTenantSubscription(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const validated = AssignTenantSubscriptionSchema.parse(req.body);
      const updated = await SuperAdminService.assignTenantSubscription(
        req.params.tenantId,
        validated
      );
      sendSuccess(res, updated, 'Tenant subscription plan & entitlements updated');
    } catch (err) {
      next(err);
    }
  }

  public static async updateTenantWhiteLabel(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const profile = req.body?.profile ? UpdateTenantSchema.parse(req.body.profile) : undefined;
      const branding = req.body?.branding
        ? WhiteLabelBrandingSchema.partial().parse(req.body.branding)
        : undefined;
      const result = await SuperAdminService.updateTenantWhiteLabel(req.params.tenantId, {
        profile,
        branding,
      });
      sendSuccess(res, result, 'Tenant white-label domain and identity updated by Super Admin');
    } catch (err) {
      next(err);
    }
  }

  public static async verifyTenantDomain(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { customDomain } = VerifyCustomDomainSchema.parse(req.body);
      const verification = await SuperAdminService.verifyTenantDomain(
        req.params.tenantId,
        customDomain
      );
      sendSuccess(res, verification, 'Tenant custom domain verified by Super Admin');
    } catch (err) {
      next(err);
    }
  }

  public static async provisionTenantOrganization(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const validated = CreateSuperAdminTenantSchema.parse(req.body);
      const created = await SuperAdminService.provisionTenantOrganization(validated);
      sendCreated(res, created, `Organization '${created.name}' provisioned cleanly`);
    } catch (err) {
      next(err);
    }
  }

  public static async listIndustries(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await SuperAdminService.listIndustryBlueprints();
      sendSuccess(res, items);
    } catch (err) {
      next(err);
    }
  }

  public static async createIndustry(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = CreateIndustryBlueprintSchema.parse(req.body);
      const created = await SuperAdminService.createIndustryBlueprint(validated);
      sendCreated(res, created, `Industry blueprint '${created.name}' created`);
    } catch (err) {
      next(err);
    }
  }

  public static async updateIndustry(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = UpdateIndustryBlueprintSchema.parse(req.body);
      const updated = await SuperAdminService.updateIndustryBlueprint(req.params.id, validated);
      sendSuccess(res, updated, `Industry blueprint '${updated.name}' updated`);
    } catch (err) {
      next(err);
    }
  }

  public static async deleteIndustry(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await SuperAdminService.deleteIndustryBlueprint(req.params.id);
      sendSuccess(res, result, 'Industry blueprint deleted');
    } catch (err) {
      next(err);
    }
  }

  public static async getCredentialsProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const profile = await SuperAdminService.getCredentialsProfile(req.user!.userId);
      sendSuccess(res, profile);
    } catch (err) {
      next(err);
    }
  }

  public static async updateCredentials(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = UpdateSuperAdminCredentialsSchema.parse(req.body);
      const updated = await SuperAdminService.updateCredentials(req.user!.userId, validated);
      sendSuccess(res, updated, 'Super Admin credentials updated successfully');
    } catch (err) {
      next(err);
    }
  }
}
