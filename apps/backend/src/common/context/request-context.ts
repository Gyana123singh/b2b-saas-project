import { AsyncLocalStorage } from 'node:async_hooks';
import { UserRole } from '@businessos/shared';

export interface RequestIsolationContext {
  tenantId: string;
  branchId?: string;
  isMainBranch?: boolean;
  userId: string;
  role: UserRole;
  assignedBranchIds: string[];
  isAllBranchAdmin: boolean;
}

export const requestContextStorage = new AsyncLocalStorage<RequestIsolationContext>();

export function getRequestIsolationContext(): RequestIsolationContext | undefined {
  return requestContextStorage.getStore();
}
