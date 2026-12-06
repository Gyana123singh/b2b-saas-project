'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Crown,
  Edit3,
  Globe,
  Layers,
  Lock,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  IBranch,
  resolveTenantEntitlements,
  UserRole,
} from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { useSubscriptionStore } from '@/store/subscription-store';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { apiClient } from '@/lib/api-client';
import { hasRealBackendJwt } from '@/lib/hrms-api';

interface BranchFormState {
  name: string;
  code: string;
  city: string;
  state: string;
  postalCode: string;
  line1: string;
  phone: string;
  email: string;
  isMainBranch: boolean;
  managerFirstName: string;
  managerLastName: string;
  managerEmail: string;
  managerPassword: string;
}

const EMPTY_FORM: BranchFormState = {
  name: '',
  code: '',
  city: '',
  state: '',
  postalCode: '',
  line1: '',
  phone: '',
  email: '',
  isMainBranch: false,
  managerFirstName: '',
  managerLastName: '',
  managerEmail: '',
  managerPassword: '',
};

export default function BranchesManagementPage() {
  const {
    activeTenant,
    activeMembership,
    activeBranchId,
    branchesByTenant,
    loadBranches,
    createBranch,
    updateBranch,
    deactivateBranch,
    setActiveBranch,
  } = useAuthStore();
  const { plans, hydrate: hydratePlans } = useSubscriptionStore();

  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<IBranch | null>(null);
  const [formState, setFormState] = useState<BranchFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const tenantId = activeTenant?.id || '';
  const branches = (tenantId && branchesByTenant[tenantId]) || [];
  const entitlements =
    activeTenant?.entitlements ||
    resolveTenantEntitlements(activeTenant, null, plans || DEFAULT_SUBSCRIPTION_PLANS);
  const industryConfig =
    (activeTenant?.industry && INDUSTRY_REGISTRY[activeTenant.industry]) ||
    Object.values(INDUSTRY_REGISTRY)[0];

  const isOwnerRole =
    activeMembership?.role === UserRole.TENANT_OWNER ||
    activeMembership?.role === UserRole.SUPER_ADMIN;
  const isAdminRole = activeMembership?.role === UserRole.TENANT_ADMIN;
  const restrictedBranchIds = activeMembership?.branchIds || [];
  const isBranchRestricted = !isOwnerRole && restrictedBranchIds.length > 0;
  const canManageBranches = isOwnerRole || (isAdminRole && restrictedBranchIds.length === 0);

  const visibleBranches = useMemo(() => {
    const base = isBranchRestricted
      ? branches.filter((b) => restrictedBranchIds.includes(b.id) || restrictedBranchIds.includes(b.code))
      : branches;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        (b.address?.city || '').toLowerCase().includes(q) ||
        (b.address?.state || '').toLowerCase().includes(q),
    );
  }, [branches, isBranchRestricted, restrictedBranchIds, searchQuery]);

  const activeBranchObj = useMemo(
    () => branches.find((b) => b.id === activeBranchId || b.code === activeBranchId) || null,
    [branches, activeBranchId],
  );

  // Quick-launch all features for the active industry so after switching branch, the owner sees every module
  const allIndustryFeatures = useMemo(() => {
    const items: Array<{ label: string; href: string; section: string }> = [];
    for (const sec of industryConfig.navigation) {
      for (const item of sec.items) {
        if (item.href !== '/branches') {
          items.push({ label: item.label, href: item.href, section: sec.group });
        }
      }
    }
    return items;
  }, [industryConfig]);

  useEffect(() => {
    hydratePlans();
    setLoading(true);
    void loadBranches().finally(() => setLoading(false));
  }, [hydratePlans, loadBranches, tenantId]);

  useEffect(() => {
    if (!canManageBranches || !hasRealBackendJwt()) return;
    let mounted = true;
    apiClient
      .get<{ success: boolean; data: any[] }>('/tenants/members')
      .then((res) => {
        if (mounted && res.data?.success && Array.isArray(res.data.data)) {
          setMembers(res.data.data);
        }
      })
      .catch(() => {
        // Non-blocking if backend is offline
      });
    return () => {
      mounted = false;
    };
  }, [canManageBranches, tenantId]);

  const showNotice = (msg: string) => {
    setErrorBanner(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const openCreateModal = () => {
    if (!canManageBranches) return;
    if (branches.length >= entitlements.quotas.maxBranches) {
      setErrorBanner(
        `Branch limit (${entitlements.quotas.maxBranches}) reached for plan ${entitlements.planName}.`,
      );
      return;
    }
    setEditingBranch(null);
    setFormState({
      ...EMPTY_FORM,
      city: activeTenant?.organizationProfile?.address?.city || '',
      state: activeTenant?.organizationProfile?.address?.state || '',
    });
    setShowCreateModal(true);
  };

  const openEditModal = (branch: IBranch) => {
    setEditingBranch(branch);
    setFormState({
      name: branch.name,
      code: branch.code,
      city: branch.address?.city || '',
      state: branch.address?.state || '',
      postalCode: branch.address?.postalCode || '',
      line1: branch.address?.line1 || '',
      phone: branch.phone || '',
      email: branch.email || '',
      isMainBranch: Boolean(branch.isMainBranch),
      managerFirstName: '',
      managerLastName: '',
      managerEmail: '',
      managerPassword: '',
    });
    setShowCreateModal(true);
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.code.trim()) return;
    setSubmitting(true);
    setErrorBanner(null);

    try {
      if (editingBranch) {
        const res = await updateBranch(editingBranch.id, {
          name: formState.name.trim(),
          phone: formState.phone.trim() || undefined,
          email: formState.email.trim() || undefined,
          isMainBranch: formState.isMainBranch,
          city: formState.city.trim() || undefined,
          state: formState.state.trim() || undefined,
        });
        if (!res.ok) {
          setErrorBanner(res.error || 'Could not update branch.');
          return;
        }
        setShowCreateModal(false);
        setEditingBranch(null);
        showNotice(`Updated branch "${formState.name.trim()}".`);
      } else {
        if (!formState.managerEmail.trim() || formState.managerPassword.length < 6) {
          setErrorBanner('Please enter a valid Branch Login Email and Password (minimum 6 characters).');
          setSubmitting(false);
          return;
        }
        const res = await createBranch({
          name: formState.name.trim(),
          code: formState.code.trim().toUpperCase(),
          city: formState.city.trim() || 'Branch Campus',
          state: formState.state.trim() || '',
          phone: formState.phone.trim() || undefined,
          email: formState.email.trim() || formState.managerEmail.trim() || undefined,
          isMainBranch: formState.isMainBranch,
          managerFirstName: formState.managerFirstName.trim() || undefined,
          managerLastName: formState.managerLastName.trim() || undefined,
          managerEmail: formState.managerEmail.trim(),
          managerPassword: formState.managerPassword,
        });
        if (!res.ok) {
          setErrorBanner(res.error || 'Could not create branch.');
          return;
        }
        setShowCreateModal(false);
        showNotice(
          `Created isolated branch "${res.branch?.name}" (${res.branch?.code}) with branch login ${formState.managerEmail.trim()}.`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchBranch = (branchIdOrAll: string, label: string) => {
    setActiveBranch(branchIdOrAll);
    if (branchIdOrAll === 'ALL') {
      showNotice('Switched to All Branches (Consolidated HQ View). All owner features are active.');
    } else {
      showNotice(`Switched to isolated branch "${label}". All workspace features are now scoped to this branch.`);
    }
  };

  const handleMemberBranchChange = async (memberId: string, fullName: string, val: string) => {
    const branchIds = val === 'ALL' ? [] : [val];
    setSavingMemberId(memberId);
    try {
      const res = await apiClient.patch<{ success: boolean; data: any }>(
        `/tenants/members/${memberId}/branches`,
        { branchIds },
      );
      if (res.data?.success) {
        setMembers((prev) =>
          prev.map((x) => ((x._id?.toString() || x.id) === memberId ? res.data.data : x)),
        );
        showNotice(`Updated branch access for ${fullName}.`);
      }
    } catch (err: any) {
      setErrorBanner(err?.response?.data?.message || 'Could not update member branch access.');
    } finally {
      setSavingMemberId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold mb-2">
            <Building2 className="w-3.5 h-3.5" />
            <span>Multi-Branch Isolation Console • {industryConfig.name}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Branches & Campus Isolation
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Create isolated branches with zero data merge or conflict. Switch into any branch to manage all its features, or use Consolidated HQ view.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {canManageBranches && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Create Branch</span>
            </button>
          )}
        </div>
      </div>

      {/* Banners */}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {errorBanner && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-center justify-between gap-2">
          <span>{errorBanner}</span>
          <button type="button" onClick={() => setErrorBanner(null)} className="text-rose-700 hover:text-rose-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Active Branches
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900">{visibleBranches.length}</span>
            <span className="text-xs font-semibold text-slate-400">
              / {entitlements.quotas.maxBranches} quota
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">Plan: {entitlements.planName}</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Current Active Scope
          </div>
          <div className="mt-1.5 text-base font-extrabold text-blue-700 truncate">
            {activeBranchId === 'ALL'
              ? 'All Branches (Consolidated HQ)'
              : activeBranchObj?.name || activeBranchId}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>{activeBranchId === 'ALL' ? 'Cross-branch owner visibility' : 'Strict branch data isolation'}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Available Owner Features
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {allIndustryFeatures.length}
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Full {industryConfig.name} suite active in every branch
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Workspace Members
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">{members.length}</div>
          <div className="mt-2 text-[11px] text-slate-500">
            {canManageBranches ? 'Owner/Admin branch access control' : 'Branch-scoped membership'}
          </div>
        </div>
      </div>

      {/* Consolidated HQ Banner for Owners */}
      {canManageBranches && (
        <div
          className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition ${
            activeBranchId === 'ALL'
              ? 'bg-gradient-to-r from-slate-900 to-slate-800 text-white border-slate-900 shadow-md'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                activeBranchId === 'ALL' ? 'bg-white/15 text-amber-300' : 'bg-amber-50 text-amber-600'
              }`}
            >
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-sm sm:text-base">
                  All Branches (Consolidated HQ Mode)
                </h2>
                {activeBranchId === 'ALL' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                    Active Now
                  </span>
                )}
              </div>
              <p
                className={`text-xs mt-0.5 ${
                  activeBranchId === 'ALL' ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                As Workspace Owner/Admin, switch to Consolidated HQ to inspect combined metrics across all branches, or switch into a specific branch below for isolated operations.
              </p>
            </div>
          </div>

          {activeBranchId !== 'ALL' && (
            <button
              type="button"
              onClick={() => handleSwitchBranch('ALL', 'All Branches')}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0 transition"
            >
              Switch to Consolidated HQ
            </button>
          )}
        </div>
      )}

      {/* Search Bar & Branch Directory */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <span>All Branches ({visibleBranches.length})</span>
          </h2>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search branch by name, code, or city..."
            className="w-full sm:w-72 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        {loading && visibleBranches.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            Loading branches...
          </div>
        ) : visibleBranches.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
            <p className="text-sm font-bold text-slate-800">No branches found</p>
            <p className="text-xs text-slate-500">
              Create your first branch to organize isolated operations across campuses or locations.
            </p>
            {canManageBranches && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Branch</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleBranches.map((branch) => {
              const isSelected = activeBranchId === branch.id || activeBranchId === branch.code;
              const assignedCount = members.filter((m) =>
                Array.isArray(m.branchIds) &&
                m.branchIds.some((id: any) => (id?._id?.toString() || id?.toString()) === branch.id),
              ).length;

              return (
                <div
                  key={branch.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                    isSelected
                      ? 'bg-blue-50/50 border-blue-400 ring-2 ring-blue-500/15 shadow-sm'
                      : 'bg-white border-slate-200/80 hover:border-slate-300 shadow-xs'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                            {branch.code}
                          </span>
                          {branch.isMainBranch && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                              Main HQ
                            </span>
                          )}
                          {isSelected && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              Active Scope
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 mt-2">
                          {branch.name}
                        </h3>
                      </div>

                      {canManageBranches && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(branch)}
                            title="Edit branch"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {!branch.isMainBranch && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await deactivateBranch(branch.id);
                                if (!res.ok) setErrorBanner(res.error || 'Could not deactivate branch.');
                                else showNotice(`Deactivated branch "${branch.name}".`);
                              }}
                              title="Remove branch"
                              className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {[branch.address?.line1, branch.address?.city, branch.address?.state]
                            .filter(Boolean)
                            .join(', ') || 'Location not specified'}
                        </span>
                      </div>
                      {branch.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{branch.phone}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="text-[11px] text-slate-500">
                          Isolated database & storage partition
                          {canManageBranches ? ` • ${assignedCount} assigned staff` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isSelected}
                      onClick={() => handleSwitchBranch(branch.id, branch.name)}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition ${
                        isSelected
                          ? 'bg-emerald-600 text-white cursor-default'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      {isSelected ? 'Active Branch' : 'Switch to Branch'}
                    </button>

                    {canManageBranches && !branch.isMainBranch && (
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await updateBranch(branch.id, { isMainBranch: true });
                          if (r.ok) showNotice(`${branch.name} promoted to Main HQ.`);
                        }}
                        className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 transition"
                      >
                        Set HQ
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Member Branch Access Matrix (Owner/Admin Only) */}
      {canManageBranches && members.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Staff & Member Branch Access ({members.length})</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Lock staff members to a single isolated branch, or grant All Branches access to Owners/Admins.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {members.map((m) => {
              const mId = m._id?.toString() || m.id;
              const currentBranchId =
                Array.isArray(m.branchIds) && m.branchIds.length > 0
                  ? m.branchIds[0]?._id?.toString() || m.branchIds[0]?.toString() || ''
                  : 'ALL';
              const fullName = m.userId
                ? `${m.userId.firstName || ''} ${m.userId.lastName || ''}`.trim() || m.userId.email
                : 'Workspace Member';

              return (
                <div
                  key={mId}
                  className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{fullName}</div>
                    <div className="text-[10px] font-mono text-slate-500 truncate">
                      {m.role} {m.userId?.email ? `• ${m.userId.email}` : ''}
                    </div>
                  </div>
                  <select
                    disabled={savingMemberId === mId}
                    value={currentBranchId}
                    onChange={(e) => handleMemberBranchChange(mId, fullName, e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold text-[11px]"
                  >
                    <option value="ALL">All Branches (Owner/Admin)</option>
                    {branches.map((br) => (
                      <option key={br.id} value={br.id}>
                        Locked to: {br.name} ({br.code})
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create / Edit Branch Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {editingBranch ? `Edit ${editingBranch.name}` : 'Create Isolated Branch'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Each branch gets strict data isolation with zero cross-branch merge.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBranch} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Branch Name *</label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                    placeholder="e.g. North Science Campus"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Branch Code *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingBranch)}
                    value={formState.code}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, code: e.target.value.toUpperCase() }))
                    }
                    placeholder="e.g. NORTH-01"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono uppercase disabled:bg-slate-50 disabled:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Address Line</label>
                <input
                  type="text"
                  value={formState.line1}
                  onChange={(e) => setFormState((s) => ({ ...s, line1: e.target.value }))}
                  placeholder="Street, Campus Road, Sector..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={formState.city}
                    onChange={(e) => setFormState((s) => ({ ...s, city: e.target.value }))}
                    placeholder="City"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={formState.state}
                    onChange={(e) => setFormState((s) => ({ ...s, state: e.target.value }))}
                    placeholder="State"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Postal Code</label>
                  <input
                    type="text"
                    value={formState.postalCode}
                    onChange={(e) => setFormState((s) => ({ ...s, postalCode: e.target.value }))}
                    placeholder="PIN / ZIP"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={formState.phone}
                    onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                    placeholder="+91 98..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Branch Email</label>
                  <input
                    type="email"
                    value={formState.email}
                    onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                    placeholder="branch@org.edu"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={formState.isMainBranch}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, isMainBranch: e.target.checked }))
                  }
                />
                <span>Set as Main HQ Branch</span>
              </label>

              {!editingBranch && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">
                        Branch Login Credentials (Email &amp; Password)
                      </div>
                      <div className="text-[11px] text-slate-500">
                        This account signs in directly at /login locked strictly to this branch.
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Branch Head First Name
                      </label>
                      <input
                        type="text"
                        value={formState.managerFirstName}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, managerFirstName: e.target.value }))
                        }
                        placeholder="e.g. Dr. Kavita"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Branch Head Last Name
                      </label>
                      <input
                        type="text"
                        value={formState.managerLastName}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, managerLastName: e.target.value }))
                        }
                        placeholder="e.g. Rao"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Branch Login Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={formState.managerEmail}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, managerEmail: e.target.value }))
                        }
                        placeholder="branch-admin@org.edu"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Branch Login Password *
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={formState.managerPassword}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, managerPassword: e.target.value }))
                        }
                        placeholder="Min. 6 characters"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving...'
                    : editingBranch
                    ? 'Save Changes'
                    : 'Provision Isolated Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
