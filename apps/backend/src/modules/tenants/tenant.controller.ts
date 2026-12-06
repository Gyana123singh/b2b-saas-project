import { Request, Response, NextFunction } from 'express';
import { TenantService } from './tenant.service';
import { sendSuccess, sendCreated } from '../../common/utils/response';
import {
  AssignMemberBranchesSchema,
  UpdateTenantSchema,
  CreateBranchSchema,
  UpdateBranchSchema,
  InviteMemberSchema,
  CreateCustomFieldSchema,
  WhiteLabelBrandingSchema,
  VerifyCustomDomainSchema,
} from '@businessos/shared';
import { getRequestIsolationContext } from '../../common/context/request-context';

export class TenantController {
  public static async getContext(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = await TenantService.getContext(req.tenantContext!.tenantId);
      sendSuccess(res, ctx);
    } catch (err) {
      next(err);
    }
  }

  public static async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const tenant = await TenantService.getProfile(req.tenantContext!.tenantId);
      sendSuccess(res, tenant);
    } catch (err) {
      next(err);
    }
  }

  public static async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = UpdateTenantSchema.parse(req.body);
      const updated = await TenantService.updateProfile(req.tenantContext!.tenantId, validated);
      sendSuccess(res, updated, 'Tenant profile updated successfully');
    } catch (err) {
      next(err);
    }
  }

  public static async getBranches(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const iso = getRequestIsolationContext();
      const branches = await TenantService.getBranches(
        req.tenantContext!.tenantId,
        iso?.assignedBranchIds || []
      );
      sendSuccess(res, branches);
    } catch (err) {
      next(err);
    }
  }

  public static async createBranch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = CreateBranchSchema.parse(req.body);
      const branch = await TenantService.createBranch(req.tenantContext!.tenantId, validated);
      sendCreated(res, branch, 'Branch created successfully');
    } catch (err) {
      next(err);
    }
  }

  public static async updateBranch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = UpdateBranchSchema.parse(req.body);
      const branch = await TenantService.updateBranch(req.tenantContext!.tenantId, req.params.branchId, validated);
      sendSuccess(res, branch, 'Branch updated successfully');
    } catch (err) {
      next(err);
    }
  }

  public static async deactivateBranch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const branch = await TenantService.deactivateBranch(req.tenantContext!.tenantId, req.params.branchId);
      sendSuccess(res, branch, 'Branch deactivated');
    } catch (err) {
      next(err);
    }
  }

  public static async getBranchesOverview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const overview = await TenantService.getBranchesOverview(req.tenantContext!.tenantId);
      sendSuccess(res, overview);
    } catch (err) {
      next(err);
    }
  }

  public static async assignMemberBranches(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = AssignMemberBranchesSchema.parse(req.body);
      const updated = await TenantService.assignMemberBranches(
        req.tenantContext!.tenantId,
        req.params.membershipId,
        validated
      );
      sendSuccess(res, updated, 'Member branch access updated');
    } catch (err) {
      next(err);
    }
  }

  public static async getMembers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const members = await TenantService.getMembers(req.tenantContext!.tenantId);
      sendSuccess(res, members);
    } catch (err) {
      next(err);
    }
  }

  public static async inviteMember(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = InviteMemberSchema.parse(req.body);
      const member = await TenantService.inviteMember(req.tenantContext!.tenantId, validated);
      sendCreated(res, member, 'Member invited successfully');
    } catch (err) {
      next(err);
    }
  }

  public static async getCustomFields(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { module, entityName } = req.query as { module?: string; entityName?: string };
      const fields = await TenantService.getCustomFields(req.tenantContext!.tenantId, module, entityName);
      sendSuccess(res, fields);
    } catch (err) {
      next(err);
    }
  }

  public static async createCustomField(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = CreateCustomFieldSchema.parse(req.body);
      const field = await TenantService.createCustomField(req.tenantContext!.tenantId, validated);
      sendCreated(res, field, 'Custom field registered successfully');
    } catch (err) {
      next(err);
    }
  }

  public static async getBranding(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const branding = await TenantService.getBranding(req.tenantContext!.tenantId);
      sendSuccess(res, branding);
    } catch (err) {
      next(err);
    }
  }

  public static async updateBranding(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = WhiteLabelBrandingSchema.parse(req.body);
      const branding = await TenantService.updateBranding(req.tenantContext!.tenantId, validated);
      sendSuccess(res, branding, 'White-label branding configuration updated');
    } catch (err) {
      next(err);
    }
  }

  public static async verifyDomain(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { customDomain } = VerifyCustomDomainSchema.parse(req.body);
      const verification = await TenantService.verifyCustomDomain(req.tenantContext!.tenantId, customDomain);
      sendSuccess(res, verification, 'Custom domain CNAME verified');
    } catch (err) {
      next(err);
    }
  }

  public static async resolvePublicBranding(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const domainOrSlug =
        (req.query.host as string) ||
        (req.query.domain as string) ||
        (req.query.slug as string) ||
        req.hostname;
      const result = await TenantService.resolvePublicBranding(domainOrSlug);
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }
}
