'use client';

import React, { useState } from 'react';
import {
  KeyRound,
  Shield,
  Save,
  RotateCcw,
  CheckCircle2,
  Sliders,
  Sparkles,
  Info,
  GraduationCap,
  Building2,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  Check,
  X,
  FileCode,
  Dumbbell,
  Home,
} from 'lucide-react';
import { IndustryType, UserRole } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';

type ActionType = 'view' | 'create' | 'edit' | 'delete' | 'export' | 'approve' | 'admin';

const ROLES: UserRole[] = [
  UserRole.TENANT_OWNER,
  UserRole.TENANT_ADMIN,
  UserRole.MANAGER,
  UserRole.EMPLOYEE,
  UserRole.CUSTOMER,
];

const ACTIONS: { key: ActionType; label: string; desc: string }[] = [
  { key: 'view', label: 'View / Read', desc: 'Can view records and reports' },
  { key: 'create', label: 'Create', desc: 'Can create new records' },
  { key: 'edit', label: 'Edit / Update', desc: 'Can edit existing records' },
  { key: 'delete', label: 'Delete / Archive', desc: 'Can delete or archive records' },
  { key: 'export', label: 'Export Data', desc: 'Can export CSV / PDF transcripts' },
  { key: 'approve', label: 'Approve Workflows', desc: 'Can execute approvals or releases' },
  { key: 'admin', label: 'Module Settings', desc: 'Can change module configuration' },
];

export default function PermissionsMatrixPage() {
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryType>(IndustryType.EDUCATION);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Matrix: [key] = Partial<Record<ActionType, boolean>>
  const [matrix, setMatrix] = useState<Record<string, Partial<Record<ActionType, boolean>>>>({});

  const currentInd = INDUSTRY_REGISTRY[selectedIndustry] || INDUSTRY_REGISTRY[IndustryType.EDUCATION];
  const IndIcon = currentInd.icon;

  const modules = currentInd.navigation.flatMap((g: any) =>
    g.items.map((i: any) => ({
      id: i.href.replace('/', ''),
      name: i.label,
      code: i.label.toUpperCase().replace(/\s+/g, '_'),
      description: `Access control rules and functional gates for ${i.label}`,
    }))
  );

  const isPermitted = (moduleId: string, role: UserRole, action: ActionType): boolean => {
    const key = `${selectedIndustry}_${moduleId}_${role}`;
    if (matrix[key]?.[action] !== undefined) {
      return Boolean(matrix[key]![action]);
    }
    // Baseline sensible defaults
    if (role === UserRole.TENANT_OWNER) return true;
    if (role === UserRole.TENANT_ADMIN) return action !== 'admin' || true;
    if (role === UserRole.MANAGER) return action !== 'delete' && action !== 'admin';
    if (role === UserRole.EMPLOYEE) return action === 'view' || action === 'create' || action === 'edit';
    if (role === UserRole.CUSTOMER) return action === 'view';
    return false;
  };

  const togglePermission = (moduleId: string, role: UserRole, action: ActionType) => {
    const key = `${selectedIndustry}_${moduleId}_${role}`;
    const currentVal = isPermitted(moduleId, role, action);
    setMatrix((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        [action]: !currentVal,
      },
    }));
  };

  const handleApplyPreset = (preset: 'strict' | 'standard' | 'open') => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleSavePolicy = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
              <KeyRound className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Universal Roles & Permissions Matrix</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-md border border-indigo-500/30">
                  RBAC Engine v3
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure fine-grained module access, CRUD operations, export policies, and workflow approval gates per industry role.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {saveSuccess && (
            <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Security policy committed!</span>
            </div>
          )}
          <button
            onClick={() => handleApplyPreset('strict')}
            className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 hover:text-white rounded-xl transition"
          >
            Apply Strict Preset
          </button>
          <button
            onClick={handleSavePolicy}
            className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white rounded-xl shadow-lg transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Publish Policy Matrix</span>
          </button>
        </div>
      </div>

      {/* INDUSTRY SELECTOR BAR */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 p-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl scrollbar-none">
        <span className="text-xs uppercase font-mono tracking-wider text-slate-500 pl-2 pr-1">Target Industry:</span>
        {(
          [
            { id: IndustryType.EDUCATION, label: 'Education & Coaching', icon: GraduationCap },
            { id: IndustryType.REAL_ESTATE, label: 'Real Estate', icon: Building2 },
            { id: IndustryType.RETAIL_WHOLESALE, label: 'Retail & Wholesale', icon: ShoppingBag },
            { id: IndustryType.HEALTHCARE, label: 'Healthcare & Clinics', icon: Stethoscope },
            { id: IndustryType.RESTAURANT_HOTEL, label: 'Restaurant & Hotel', icon: UtensilsCrossed },
            { id: IndustryType.SERVICE_AGENCY, label: 'Digital Agency', icon: Briefcase },
            { id: IndustryType.GYM_FITNESS, label: 'Gym & Fitness', icon: Dumbbell },
            { id: IndustryType.APARTMENT_SOCIETY, label: 'Apartment & Society', icon: Home },
          ] as const
        ).map((ind) => {
          const Icon = ind.icon;
          const isSelected = selectedIndustry === ind.id;
          return (
            <button
              key={ind.id}
              onClick={() => setSelectedIndustry(ind.id)}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                isSelected
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-slate-950/60 text-slate-400 hover:text-white border border-slate-800/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{ind.label}</span>
            </button>
          );
        })}
      </div>

      {/* MATRIX PER MODULE */}
      <div className="space-y-6">
        {modules.slice(0, 8).map((mod: any) => (
          <div key={mod.id} className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            {/* Module Header */}
            <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold font-mono text-xs">
                  {mod.code.split('_')[0]}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                    <span>{mod.name}</span>
                    <span className="text-[10px] font-mono text-slate-400 px-2 py-0.5 bg-slate-800 rounded">
                      {mod.code}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">{mod.description}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  SYSTEM CORE
                </span>
              </div>
            </div>

            {/* Permissions Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950/40 border-b border-slate-800/80 text-[11px] font-mono uppercase text-slate-400">
                    <th className="py-2.5 px-4 min-w-[160px]">Capability / Action</th>
                    {ROLES.map((role) => (
                      <th key={role} className="py-2.5 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded font-mono ${
                          role === UserRole.TENANT_OWNER ? 'bg-indigo-500/20 text-indigo-300' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {role}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {ACTIONS.map((action) => (
                    <tr key={action.key} className="hover:bg-slate-800/30 transition">
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-white">{action.label}</div>
                        <div className="text-[10px] text-slate-500 font-sans">{action.desc}</div>
                      </td>

                      {ROLES.map((role) => {
                        const active = isPermitted(mod.id, role, action.key);
                        return (
                          <td key={role} className="py-2.5 px-4 text-center">
                            <button
                              onClick={() => togglePermission(mod.id, role, action.key)}
                              className={`w-6 h-6 rounded-lg inline-flex items-center justify-center transition border ${
                                active
                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 shadow-xs'
                                  : 'bg-slate-950 border-slate-800 text-slate-600 hover:text-slate-400'
                              }`}
                            >
                              {active ? <Check className="w-3.5 h-3.5" /> : <X className="w-3 h-3" />}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
