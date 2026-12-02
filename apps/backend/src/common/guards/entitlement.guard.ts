import { Request, Response, NextFunction } from 'express';
import {
  isModuleAllowedByEntitlements,
  ISubscriptionFeatureFlags,
} from '@businessos/shared';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error';

/**
 * Blocks access if the tenant's active Super Admin subscription plan
 * excludes the requested module route or key.
 */
export function requireModuleAccess(moduleKey: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.tenantContext) {
      return next(new UnauthorizedError('Tenant context required'));
    }

    const entitlements = req.tenantContext.entitlements;
    if (entitlements && !isModuleAllowedByEntitlements(moduleKey, entitlements)) {
      return next(
        new ForbiddenError(
          `The '${moduleKey}' module is not included in your current subscription plan (${entitlements.planName}).`,
          {
            code: 'PLAN_MODULE_RESTRICTED',
            moduleKey,
            planCode: entitlements.planCode,
            planName: entitlements.planName,
          }
        )
      );
    }

    next();
  };
}

/**
 * Blocks access if the tenant's active Super Admin subscription plan
 * excludes ALL of the candidate module keys.
 */
export function requireAnyModuleAccess(moduleKeys: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.tenantContext) {
      return next(new UnauthorizedError('Tenant context required'));
    }

    const entitlements = req.tenantContext.entitlements;
    if (
      entitlements &&
      !moduleKeys.some((key) => isModuleAllowedByEntitlements(key, entitlements))
    ) {
      return next(
        new ForbiddenError(
          `None of [${moduleKeys.join(', ')}] are included in your current subscription plan (${entitlements.planName}).`,
          {
            code: 'PLAN_MODULE_RESTRICTED',
            moduleKeys,
            planCode: entitlements.planCode,
            planName: entitlements.planName,
          }
        )
      );
    }

    next();
  };
}

/**
 * Blocks access if a subscription feature flag (e.g. customDomainEnabled,
 * hidePlatformBadgeAllowed, multiBranchEnabled) is disabled by the tenant's plan.
 */
export function requirePlanFeature(featureKey: keyof ISubscriptionFeatureFlags, friendlyName?: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.tenantContext) {
      return next(new UnauthorizedError('Tenant context required'));
    }

    const entitlements = req.tenantContext.entitlements;
    if (entitlements && !entitlements.featureFlags?.[featureKey]) {
      return next(
        new ForbiddenError(
          `${friendlyName || featureKey} requires an upgraded subscription plan (current: ${entitlements.planName}).`,
          {
            code: 'PLAN_FEATURE_RESTRICTED',
            featureKey,
            planCode: entitlements.planCode,
            planName: entitlements.planName,
          }
        )
      );
    }

    next();
  };
}
