import { Schema } from 'mongoose';
import { branchIsolationPlugin } from './branch-isolation.plugin';

export interface TenantIsolationPluginOptions {
  branchScoped?: boolean;
}

/**
 * Tenant Isolation Mongoose Plugin
 * 
 * Automatically applies tenantId scoping (and branchId scoping via branchIsolationPlugin)
 * to all standard queries: find, findOne, findOneAndUpdate, findOneAndDelete, countDocuments, etc.
 * 
 * Prevents accidental cross-tenant and cross-branch data leaks at the ORM layer.
 */
export function tenantIsolationPlugin(schema: Schema, options: TenantIsolationPluginOptions = {}) {
  // Ensure tenantId exists on the schema
  if (!schema.path('tenantId')) {
    schema.add({
      tenantId: {
        type: Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true,
      },
    });
  }

  // Pre-find hook to enforce fail-closed tenant filtering
  const applyTenantFilter = function (this: any) {
    const filter = this.getFilter() || {};
    // Bypass only if explicitly requested by platform Super Admin operations
    if (this.options?.bypassTenantFilter === true) {
      return;
    }

    const ctxTenantId = this.options?.tenantContext?.tenantId;
    const effectiveTenantId = ctxTenantId || filter.tenantId;
    if (!effectiveTenantId) {
      throw new Error('Tenant isolation violation: query executed without tenantId or tenantContext');
    }
    if (ctxTenantId) {
      this.where({ tenantId: ctxTenantId });
    }
  };

  schema.pre('find', applyTenantFilter);
  schema.pre('findOne', applyTenantFilter);
  schema.pre('findOneAndUpdate', applyTenantFilter);
  schema.pre('findOneAndDelete', applyTenantFilter);
  schema.pre('countDocuments', applyTenantFilter);
  schema.pre('updateMany', applyTenantFilter);
  schema.pre('deleteMany', applyTenantFilter);

  if (options.branchScoped !== false) {
    branchIsolationPlugin(schema);
  }
}
