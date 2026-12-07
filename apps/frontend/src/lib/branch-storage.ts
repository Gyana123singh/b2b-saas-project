import type { StateStorage } from 'zustand/middleware';

const AUTH_SESSION_STORAGE_KEY = 'businessos-auth-session-v1';

interface BranchScope {
  tenantId: string;
  branchId: string;
  isMainBranch: boolean;
}

interface RehydratableStore {
  getInitialState?: () => any;
  setState?: (...args: any[]) => unknown;
  persist?: {
    getOptions?: () => { name?: string };
    rehydrate: () => void | Promise<void>;
  };
}

const registeredBranchStores = new Set<RehydratableStore>();
let activeScopeOverride: BranchScope | null = null;

export function setActiveBranchScope(scope: BranchScope) {
  activeScopeOverride = scope;
}

export function registerBranchStore(store: RehydratableStore) {
  registeredBranchStores.add(store);
}

const PRESERVED_CONFIG_ARRAY_KEYS = new Set([
  'examTypes',
  'gradeScales',
  'accounts',
  'chartOfAccounts',
  'timeSlots',
  'periods',
  'workingDays',
  'feeCategories',
  'taxConfigs',
]);

function buildCleanSecondaryBranchState(initial: Record<string, any>): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [key, val] of Object.entries(initial)) {
    if (Array.isArray(val) && !PRESERVED_CONFIG_ARRAY_KEYS.has(key)) {
      cleaned[key] = [];
    } else {
      cleaned[key] = val;
    }
  }
  return cleaned;
}

export function rehydrateAllBranchStores() {
  if (typeof window === 'undefined') return;
  const { tenantId, branchId, isMainBranch } = readCurrentBranchScope();

  for (const store of registeredBranchStores) {
    try {
      const baseName = store.persist?.getOptions?.()?.name;
      const scopedKey = baseName ? `${baseName}::${tenantId}::${branchId}` : null;
      const hasSavedBranchData = scopedKey ? window.localStorage.getItem(scopedKey) !== null : false;

      if (typeof store.getInitialState === 'function' && typeof store.setState === 'function') {
        const initial = store.getInitialState();
        if (!isMainBranch && branchId !== 'ALL' && !hasSavedBranchData && initial && typeof initial === 'object') {
          // New/empty secondary branch starts strictly isolated with empty record lists (no Main HQ seed bleed)
          store.setState(buildCleanSecondaryBranchState(initial));
        } else {
          store.setState(initial);
        }
      }

      if (hasSavedBranchData || isMainBranch || branchId === 'ALL') {
        void store.persist?.rehydrate();
      }
    } catch {
      // Ignore individual store rehydrate errors cleanly
    }
  }
}

export function readCurrentBranchScope(): BranchScope {
  if (activeScopeOverride) {
    return activeScopeOverride;
  }
  if (typeof window === 'undefined') {
    return { tenantId: 'default', branchId: 'HQ-01', isMainBranch: true };
  }
  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return { tenantId: 'default', branchId: 'HQ-01', isMainBranch: true };
    const parsed = JSON.parse(raw);
    const st = parsed?.state || {};
    const tenantId = st.activeTenant?.id || 'default';
    const branchId = st.activeBranchId || 'HQ-01';
    const branches = st.branchesByTenant?.[tenantId] || [];
    const activeBranch = branches.find((b: any) => b.id === branchId || b.code === branchId);
    const isMainBranch =
      branchId === 'HQ-01' || branchId === 'ALL' || Boolean(activeBranch?.isMainBranch);
    return { tenantId, branchId, isMainBranch };
  } catch {
    return { tenantId: 'default', branchId: 'HQ-01', isMainBranch: true };
  }
}

/**
 * Branch-isolated localStorage adapter for Zustand persist middleware.
 * Partitions every operational store by `${baseName}::${tenantId}::${branchId}`
 * so switching branches never merges or overwrites another branch's data.
 */
export function createBranchScopedStorage(baseName: string): StateStorage {
  return {
    getItem: (name) => {
      if (typeof window === 'undefined') return null;
      const { tenantId, branchId, isMainBranch } = readCurrentBranchScope();
      const scopedKey = `${name || baseName}::${tenantId}::${branchId}`;
      const val = window.localStorage.getItem(scopedKey);
      if (val !== null) return val;
      // Backward compatibility: only the Main HQ branch falls back to legacy unscoped key
      if (isMainBranch) {
        return window.localStorage.getItem(name || baseName);
      }
      return null;
    },
    setItem: (name, value) => {
      if (typeof window === 'undefined') return;
      const { tenantId, branchId } = readCurrentBranchScope();
      const storePrefix = name || baseName;
      const scopedKey = `${storePrefix}::${tenantId}::${branchId}`;
      try {
        window.localStorage.setItem(scopedKey, value);
      } catch {
        // Evict legacy unscoped keys and inactive tenant/branch caches when localStorage 5MB quota is tight
        try {
          const currentSuffix = `::${tenantId}::${branchId}`;
          const keysToRemove: string[] = [];
          for (let i = 0; i < window.localStorage.length; i += 1) {
            const k = window.localStorage.key(i);
            if (!k || k === AUTH_SESSION_STORAGE_KEY || k === scopedKey) continue;
            if (k.startsWith('businessos-') && (!k.includes('::') || !k.endsWith(currentSuffix))) {
              keysToRemove.push(k);
            }
          }
          for (const k of keysToRemove) {
            window.localStorage.removeItem(k);
          }
          window.localStorage.setItem(scopedKey, value);
        } catch {
          // Never crash in-memory Zustand state updates or API provisioning if localStorage is full
        }
      }
    },
    removeItem: (name) => {
      if (typeof window === 'undefined') return;
      const { tenantId, branchId } = readCurrentBranchScope();
      const scopedKey = `${name || baseName}::${tenantId}::${branchId}`;
      window.localStorage.removeItem(scopedKey);
    },
  };
}
