import { Schema } from 'mongoose';
import { getRequestIsolationContext } from '../../common/context/request-context';

/**
 * Branch Isolation Mongoose Plugin
 *
 * Automatically scopes operational queries and writes to the active branchId
 * resolved from AsyncLocalStorage (`requestContextStorage`) or explicit query options
 * (`setOptions({ branchContext: { branchId, isMainBranch } })`).
 *
 * - Secondary branches (Branch 2, 3, ...): strictly isolated (`branchId === activeBranchId`).
 * - Main HQ branch: includes legacy records created prior to multi-branch enablement (`branchId` unset).
 * - Owner/Admin in All-Branches HQ Consolidated mode (`branchId === undefined`): queries span all branches of the tenant.
 */
export function branchIsolationPlugin(schema: Schema) {
  if (!schema.path('branchId')) {
    schema.add({
      branchId: {
        type: String,
        index: true,
      },
    });
  }

  const applyBranchFilter = function (this: any) {
    if (this.options?.bypassBranchFilter === true || this.options?.bypassTenantFilter === true) {
      return;
    }

    const store = getRequestIsolationContext();
    const optBranchId = this.options?.branchContext?.branchId;
    const effectiveBranchId = optBranchId || store?.branchId;
    const isMainBranch =
      this.options?.branchContext?.isMainBranch !== undefined
        ? this.options.branchContext.isMainBranch
        : store?.isMainBranch;

    if (!effectiveBranchId) {
      return;
    }

    const filter = this.getFilter() || {};
    if (filter.branchId) {
      return;
    }

    if (isMainBranch) {
      this.and([{ $or: [{ branchId: effectiveBranchId }, { branchId: { $exists: false } }, { branchId: null }, { branchId: '' }] }]);
    } else {
      this.where({ branchId: effectiveBranchId });
    }
  };

  schema.pre('find', applyBranchFilter);
  schema.pre('findOne', applyBranchFilter);
  schema.pre('findOneAndUpdate', applyBranchFilter);
  schema.pre('findOneAndDelete', applyBranchFilter);
  schema.pre('countDocuments', applyBranchFilter);
  schema.pre('updateMany', applyBranchFilter);
  schema.pre('deleteMany', applyBranchFilter);

  schema.pre('validate', function (this: any) {
    const store = getRequestIsolationContext();
    if (!this.branchId && store?.branchId) {
      this.branchId = store.branchId;
    }
  });
}
