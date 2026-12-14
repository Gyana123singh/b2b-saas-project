'use client';

import React, { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ExternalLink,
  ShieldAlert,
  ArrowLeft,
  ChevronRight,
  UserCheck,
  Building2,
  RefreshCw,
  Sliders,
  CheckCircle2,
  GraduationCap,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  AlertCircle,
  Eye,
  Maximize2,
  Dumbbell,
  Home,
} from 'lucide-react';
import { IndustryType, UserRole } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { useAuthStore } from '@/store/auth-store';

function WorkspacePreviewInner() {
  const searchParams = useSearchParams();
  const urlTenantId = searchParams.get('tenantId');
  const urlIndustry = searchParams.get('industry') as IndustryType | null;

  const { activeTenant, switchIndustry, setUserRole, activeMembership } = useAuthStore();

  const [selectedIndustry, setSelectedIndustry] = useState<IndustryType>(
    urlIndustry || activeTenant?.industry || IndustryType.EDUCATION
  );
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    activeMembership?.role || UserRole.TENANT_OWNER
  );
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (urlIndustry && urlIndustry !== selectedIndustry) {
      setSelectedIndustry(urlIndustry);
    }
  }, [urlIndustry]);

  const handleApplyContext = (ind: IndustryType, role: UserRole) => {
    setSelectedIndustry(ind);
    setSelectedRole(role);
    switchIndustry(ind);
    setUserRole(role);
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 400);
  };

  const indMeta = INDUSTRY_REGISTRY[selectedIndustry] || INDUSTRY_REGISTRY[IndustryType.EDUCATION];
  const IndIcon = indMeta.icon;

  const tenantSlug = activeTenant?.slug || 'preview-workspace';

  return (
    <div className="space-y-4">
      {/* IMPERSONATION CONTROL BAR */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg backdrop-blur-sm">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                Universal Super Admin Workspace Impersonator
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                ISOLATED SANDBOX
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Simulating tenant workspace as <strong className="text-white">{selectedRole}</strong> under{' '}
              <strong className="text-white">{indMeta.name}</strong>. Zero mutation of live customer data.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 flex-wrap">
          {/* Quick Exit */}
          <Link
            href="/super-admin/dashboard"
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Super Admin</span>
          </Link>

          {/* Open Real Tenant App in New Tab */}
          <Link
            href="/dashboard"
            target="_blank"
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-xs font-medium text-white rounded-xl shadow-lg transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in Full Workspace</span>
          </Link>
        </div>
      </div>

      {/* SELECTOR TOOLBAR */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        {/* Industry Switcher */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <span className="text-xs font-mono uppercase text-slate-500 pl-1 pr-1">Industry:</span>
          {(
            [
              { id: IndustryType.EDUCATION, label: 'Education', icon: GraduationCap },
              { id: IndustryType.REAL_ESTATE, label: 'Real Estate', icon: Building2 },
              { id: IndustryType.RETAIL_WHOLESALE, label: 'Retail POS', icon: ShoppingBag },
              { id: IndustryType.HEALTHCARE, label: 'Healthcare', icon: Stethoscope },
              { id: IndustryType.RESTAURANT_HOTEL, label: 'Restaurant', icon: UtensilsCrossed },
              { id: IndustryType.SERVICE_AGENCY, label: 'Agency', icon: Briefcase },
              { id: IndustryType.GYM_FITNESS, label: 'Gym & Fitness', icon: Dumbbell },
              { id: IndustryType.APARTMENT_SOCIETY, label: 'Apartment & Society', icon: Home },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const isSelected = selectedIndustry === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleApplyContext(item.id, selectedRole)}
                className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800/80'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Role Switcher */}
        <div className="flex items-center space-x-1.5">
          <span className="text-xs font-mono uppercase text-slate-500">Role:</span>
          {(
            [
              UserRole.TENANT_OWNER,
              UserRole.TENANT_ADMIN,
              UserRole.MANAGER,
              UserRole.EMPLOYEE,
              UserRole.CUSTOMER,
            ] as const
          ).map((r) => {
            const isSelected = selectedRole === r;
            return (
              <button
                key={r}
                onClick={() => handleApplyContext(selectedIndustry, r)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition ${
                  isSelected
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {r.replace('TENANT_', '')}
              </button>
            );
          })}
        </div>

        {/* Viewport Width Controls */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setPreviewDevice('desktop')}
            className={`px-2.5 py-1 rounded-lg transition ${previewDevice === 'desktop' ? 'bg-slate-800 text-white' : 'text-slate-500'}`}
          >
            Desktop (100%)
          </button>
          <button
            onClick={() => setPreviewDevice('tablet')}
            className={`px-2.5 py-1 rounded-lg transition ${previewDevice === 'tablet' ? 'bg-slate-800 text-white' : 'text-slate-500'}`}
          >
            Tablet (768px)
          </button>
        </div>
      </div>

      {/* PREVIEW FRAME CONTAINER */}
      <div className="flex justify-center bg-slate-950 rounded-3xl p-4 border border-slate-800/80 shadow-2xl min-h-[720px]">
        <div
          className={`transition-all duration-300 w-full rounded-2xl overflow-hidden border border-slate-800 bg-white flex flex-col ${
            previewDevice === 'tablet' ? 'max-w-[768px]' : 'max-w-full'
          }`}
        >
          {/* SIMULATED BROWSER CHROME */}
          <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex items-center justify-between text-xs text-slate-600 select-none">
            <div className="flex items-center space-x-2">
              <div className="flex space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400 inline-block"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 inline-block"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-green-400 inline-block"></span>
              </div>
              <span className="text-[11px] font-mono text-slate-400 pl-2">
                https://{tenantSlug}.businessos.app/dashboard
              </span>
            </div>

            <div className="flex items-center space-x-2 text-[11px]">
              <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 font-medium">
                {indMeta.name}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-mono">
                {selectedRole}
              </span>
            </div>
          </div>

          {/* SIMULATED CONTENT IFRAME EMBED */}
          <div className="flex-1 min-h-[660px] relative bg-slate-50">
            {isRefreshing ? (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex items-center justify-center z-10">
                <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin" />
              </div>
            ) : null}

            {/* Embedded Live Iframe of the Tenant Workspace */}
            <iframe
              src="/dashboard"
              className="w-full h-full min-h-[660px] border-none"
              title="Tenant Workspace Live Preview"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WorkspacePreviewPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">Loading workspace preview...</div>}>
      <WorkspacePreviewInner />
    </Suspense>
  );
}
