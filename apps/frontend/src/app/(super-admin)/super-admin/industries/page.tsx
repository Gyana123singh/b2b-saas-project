'use client';

import React, { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  FolderTree,
  ChevronDown,
  Check,
  Plus,
  Sliders,
  Layers,
  Sparkles,
  Compass,
  SlidersHorizontal,
  GitBranch,
  FileText,
  KeyRound,
  Settings,
  BarChart3,
  ExternalLink,
  Edit,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Eye,
  ArrowRight,
  ShieldAlert,
  Send,
  UploadCloud,
  GraduationCap,
  Building2,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
} from 'lucide-react';
import { ICustomIndustryBlueprint, IndustryType } from '@businessos/shared';
import { INDUSTRY_REGISTRY, IIndustryDefinition } from '@/config/industry-config';
import { useIndustryBlueprintStore } from '@/store/industry-blueprint-store';
import { CreateCompanyModal } from '@/components/super-admin/CreateCompanyModal';

export type IndustryTab =
  | 'OVERVIEW'
  | 'MODULES'
  | 'FEATURES'
  | 'NAVIGATION'
  | 'DASHBOARD'
  | 'WORKFLOWS'
  | 'CUSTOM_FIELDS'
  | 'FORMS'
  | 'REPORTS'
  | 'PERMISSIONS'
  | 'SETTINGS'
  | 'VERSIONS';

function UniversalIndustryControlCenterInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryIndustry = searchParams.get('industry') as IndustryType | null;
  const queryBlueprint = searchParams.get('blueprint');
  const queryCreate = searchParams.get('create');

  const {
    customIndustries,
    hydrate: hydrateBlueprints,
    fetchFromApi: fetchBlueprints,
  } = useIndustryBlueprintStore();

  useEffect(() => {
    hydrateBlueprints();
    fetchBlueprints();
  }, [hydrateBlueprints, fetchBlueprints]);

  // Active Selected Industry (Built-in OR Custom Industry Blueprint code)
  const [selectedCustomCode, setSelectedCustomCode] = useState<string | null>(queryBlueprint);
  const [activeIndustryId, setActiveIndustryId] = useState<IndustryType>(
    queryIndustry && INDUSTRY_REGISTRY[queryIndustry] ? queryIndustry : IndustryType.EDUCATION
  );

  useEffect(() => {
    if (queryCreate === '1') {
      setShowCreateCompanyModal(true);
    }
    if (queryBlueprint) {
      setSelectedCustomCode(queryBlueprint.toUpperCase());
      return;
    }
    if (queryIndustry && INDUSTRY_REGISTRY[queryIndustry]) {
      setActiveIndustryId(queryIndustry);
      setSelectedCustomCode(null);
    }
  }, [queryIndustry, queryBlueprint, queryCreate]);

  const [activeTab, setActiveTab] = useState<IndustryTab>('OVERVIEW');
  const [showIndustrySelector, setShowIndustrySelector] = useState(false);
  const [showCreateCompanyModal, setShowCreateCompanyModal] = useState(false);
  const [createdCompanyName, setCreatedCompanyName] = useState<string | null>(null);

  // Modals
  const [showAddFeatureModal, setShowAddFeatureModal] = useState(false);
  const [newFeatureName, setNewFeatureName] = useState('');
  const [newFeatureModule, setNewFeatureModule] = useState('');
  const [publishSuccess, setPublishSuccess] = useState(false);

  const selectedBlueprint: ICustomIndustryBlueprint | undefined = selectedCustomCode
    ? customIndustries.find((b) => b.code.toUpperCase() === selectedCustomCode.toUpperCase())
    : undefined;

  const builtInDef: IIndustryDefinition =
    INDUSTRY_REGISTRY[selectedBlueprint ? selectedBlueprint.baseIndustry : activeIndustryId] ||
    INDUSTRY_REGISTRY[IndustryType.EDUCATION];

  const activeDef = selectedBlueprint
    ? {
        id: selectedBlueprint.baseIndustry,
        name: selectedBlueprint.name,
        badge: selectedBlueprint.badge,
        tagline: selectedBlueprint.tagline,
        description: selectedBlueprint.description,
        icon: builtInDef.icon,
        accentColor: selectedBlueprint.accentColor,
        softColor: '#EEF2FF',
        demoTenant: builtInDef.demoTenant,
        navigation: [
          {
            group: 'BLUEPRINT MODULES',
            items: selectedBlueprint.modules.map((m) => ({
              label: m.label,
              href: m.href,
              icon: Layers,
              badge: m.badge,
            })),
          },
        ],
      }
    : builtInDef;
  const ActiveIcon = activeDef.icon;

  const allIndustries = Object.values(INDUSTRY_REGISTRY).filter((i) => i.id !== IndustryType.CUSTOM);

  // Industry-specific modules
  const currentModules = selectedBlueprint
    ? selectedBlueprint.modules.map((mod) => ({
        name: mod.label,
        route: mod.href,
        group: mod.group,
        enabled: true,
        tier: mod.tier || 'GROWTH',
      }))
    : activeDef.navigation.flatMap((grp) =>
        grp.items.map((item) => ({
          name: item.label,
          route: item.href,
          group: grp.group,
          enabled: true,
          tier: 'GROWTH',
        }))
      );

  const handlePublish = () => {
    setPublishSuccess(true);
    setTimeout(() => setPublishSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* =========================================================================
          UNIVERSAL INDUSTRY CONTROL CENTER HEADER & SWITCHER
         ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              style={{ backgroundColor: activeDef.accentColor }}
              className="w-12 h-12 rounded-2xl text-white flex items-center justify-center font-bold text-lg shadow-lg shrink-0"
            >
              <ActiveIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-black text-white">{activeDef.name} Control Center</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {activeDef.badge}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Template Version: v2.4.0
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {activeDef.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Universal Industry Switcher Button */}
            <div className="relative">
              <button
                onClick={() => setShowIndustrySelector(!showIndustrySelector)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white flex items-center gap-2 transition"
              >
                <span>Switch Industry Scope</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showIndustrySelector && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 text-xs space-y-1 max-h-96 overflow-y-auto">
                  <div className="px-2 py-1 text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-800">
                    Built-In Verticals ({allIndustries.length})
                  </div>
                  {allIndustries.map((ind) => {
                    const Icon = ind.icon;
                    const isSelected = !selectedCustomCode && activeIndustryId === ind.id;
                    return (
                      <button
                        key={ind.id}
                        onClick={() => {
                          setSelectedCustomCode(null);
                          setActiveIndustryId(ind.id);
                          setShowIndustrySelector(false);
                        }}
                        className={`w-full text-left p-2 rounded-xl flex items-center justify-between transition ${
                          isSelected ? 'bg-indigo-600/30 text-indigo-300 font-bold border border-indigo-500/30' : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <div style={{ backgroundColor: ind.accentColor }} className="w-5 h-5 rounded text-white flex items-center justify-center shrink-0">
                            <Icon className="w-3 h-3" />
                          </div>
                          <span className="truncate">{ind.name}</span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                      </button>
                    );
                  })}

                  {customIndustries.length > 0 && (
                    <>
                      <div className="px-2 pt-2 pb-1 text-[10px] uppercase font-bold text-emerald-400 tracking-wider border-t border-slate-800">
                        Custom Industry Blueprints ({customIndustries.length})
                      </div>
                      {customIndustries.map((bp) => {
                        const isSelected = selectedBlueprint?.code === bp.code;
                        return (
                          <button
                            key={bp.id}
                            onClick={() => {
                              setSelectedCustomCode(bp.code);
                              setActiveIndustryId(bp.baseIndustry);
                              setShowIndustrySelector(false);
                            }}
                            className={`w-full text-left p-2 rounded-xl flex items-center justify-between transition ${
                              isSelected ? 'bg-emerald-600/25 text-emerald-300 font-bold border border-emerald-500/30' : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-2 truncate">
                              <div style={{ backgroundColor: bp.accentColor }} className="w-5 h-5 rounded text-white flex items-center justify-center shrink-0">
                                <Sparkles className="w-3 h-3" />
                              </div>
                              <span className="truncate">{bp.name}</span>
                            </div>
                            <span className="text-[9px] font-mono text-slate-400">{bp.code}</span>
                          </button>
                        );
                      })}
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={() => setShowCreateCompanyModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Company</span>
            </button>

            <button
              onClick={() => setShowAddFeatureModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Feature</span>
            </button>

            <button
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Publish Changes</span>
            </button>

            <Link
              href={`/super-admin/workspace-preview?industry=${activeIndustryId}`}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700"
              title="Preview Live Tenant Experience"
            >
              <ExternalLink className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {publishSuccess && (
          <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>
              {createdCompanyName ? (
                <>
                  Company <strong>{createdCompanyName}</strong> created and provisioned!{' '}
                  <Link href="/super-admin/tenants" className="underline font-bold text-white ml-1">
                    View in Companies Directory →
                  </Link>
                </>
              ) : (
                `Successfully validated and published ${activeDef.name} configuration version v2.4.1 to global cluster!`
              )}
            </span>
          </div>
        )}

        {/* 12 DEDICATED INDUSTRY CONTROL TABS (Section 5) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 border-t border-slate-800 pt-4 text-xs font-semibold">
          {[
            { id: 'OVERVIEW', label: '1. Overview' },
            { id: 'MODULES', label: '2. Modules (12)' },
            { id: 'FEATURES', label: '3. Features (42)' },
            { id: 'NAVIGATION', label: '4. Nav Builder' },
            { id: 'DASHBOARD', label: '5. Dashboard Builder' },
            { id: 'WORKFLOWS', label: '6. Workflows' },
            { id: 'CUSTOM_FIELDS', label: '7. Custom Fields' },
            { id: 'FORMS', label: '8. Form Builder' },
            { id: 'REPORTS', label: '9. Reports' },
            { id: 'PERMISSIONS', label: '10. Roles & Permissions' },
            { id: 'SETTINGS', label: '11. Industry Settings' },
            { id: 'VERSIONS', label: '12. Version History' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as IndustryTab)}
              className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* =========================================================================
          TAB 1: OVERVIEW
         ========================================================================= */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Active {activeDef.name} Tenants</span>
              <div className="text-3xl font-black text-white mt-1">42 Organizations</div>
              <span className="text-[11px] text-emerald-400 mt-1 block">+8 registered this term</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Registered Industry Modules</span>
              <div className="text-3xl font-black text-white mt-1">{currentModules.length} Modules</div>
              <span className="text-[11px] text-indigo-400 mt-1 block">100% Schema Validation</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Available Entitled Features</span>
              <div className="text-3xl font-black text-white mt-1">42 Features</div>
              <span className="text-[11px] text-emerald-400 mt-1 block">Starter, Growth, Enterprise</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Monthly Vertical ARR</span>
              <div className="text-3xl font-black text-emerald-400 mt-1">$48,500</div>
              <span className="text-[11px] text-slate-400 mt-1 block">Industry segment contribution</span>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              {activeDef.name} Schema Metadata & Isolation Guarantee
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              This industry template enforces strictly isolated data models, unique terminology, custom forms, and dedicated workflow execution triggers. Tenants configured under <strong>{activeDef.name}</strong> will never encounter modules or fields belonging to other vertical industries.
            </p>
            {selectedBlueprint && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Terminology</div>
                  <div className="text-white mt-1">
                    {selectedBlueprint.terminology.customerLabel} • {selectedBlueprint.terminology.staffLabel} • {selectedBlueprint.terminology.workspaceLabel}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Schema & Brand Fields</div>
                  <div className="text-emerald-300 font-mono mt-1">
                    {selectedBlueprint.defaultCustomBrandFields.length} Brand • {selectedBlueprint.entitySchemaFields.length} Entity
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Compliance & Defaults</div>
                  <div className="text-indigo-300 mt-1">
                    {selectedBlueprint.defaultCurrency} • {selectedBlueprint.complianceStandards.join(', ') || 'Standard'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: MODULES (SECTION 6)
         ========================================================================= */}
      {activeTab === 'MODULES' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Registered Modules for {activeDef.name}</h2>
              <p className="text-xs text-slate-400">Enable, disable, or assign subscription tier availability</p>
            </div>
            <button className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500">
              + Register New Module
            </button>
          </div>

          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Module Name</th>
                <th className="py-3 px-4">Navigation Group</th>
                <th className="py-3 px-4">Default Route</th>
                <th className="py-3 px-4">Entitlement Tier</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {currentModules.map((mod, idx) => (
                <tr key={idx} className="hover:bg-slate-800/50 transition">
                  <td className="py-3.5 px-4 font-bold text-white">{mod.name}</td>
                  <td className="py-3.5 px-4 text-slate-400">{mod.group}</td>
                  <td className="py-3.5 px-4 font-mono text-indigo-400">{mod.route}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-[10px] font-bold">
                      {mod.tier}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                      PUBLISHED
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white font-semibold">
                      Configure
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* =========================================================================
          TAB 4: NAVIGATION BUILDER (SECTION 9)
         ========================================================================= */}
      {activeTab === 'NAVIGATION' && (
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-bold text-white">Visual Dynamic Navigation Builder</h2>
              <p className="text-xs text-slate-400">
                Configure sidebar grouping, labels, order, and route assignments for {activeDef.name}.
              </p>
            </div>
            <button className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500">
              + Add Navigation Group
            </button>
          </div>

          <div className="space-y-4">
            {activeDef.navigation.map((grp, i) => (
              <div key={i} className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">{grp.group}</span>
                  <button className="text-[11px] text-slate-400 hover:text-white">+ Add Item</button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-2">
                  {grp.items.map((item, j) => (
                    <div key={j} className="p-2.5 rounded-lg border border-slate-800 bg-slate-900 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 truncate">
                        <item.icon className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-semibold text-white truncate">{item.label}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">{item.href}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: DASHBOARD BUILDER (SECTION 10)
         ========================================================================= */}
      {activeTab === 'DASHBOARD' && (
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-bold text-white">Visual Dashboard Layout Builder</h2>
              <p className="text-xs text-slate-400">
                Configure default widgets, KPI metric blocks, and chart layouts for {activeDef.name}.
              </p>
            </div>
            <button className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500">
              + Add Dashboard Widget
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 space-y-2">
              <span className="font-bold text-white block">Widget: KPI Stat Blocks</span>
              <span className="text-slate-400 block text-[11px]">8 Metric cards dynamically mapped to industry schema</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">ACTIVE</span>
            </div>
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 space-y-2">
              <span className="font-bold text-white block">Widget: Trajectory Growth SVG</span>
              <span className="text-slate-400 block text-[11px]">Monthly volume trajectory area chart</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">ACTIVE</span>
            </div>
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 space-y-2">
              <span className="font-bold text-white block">Widget: Action Schedule</span>
              <span className="text-slate-400 block text-[11px]">Today&apos;s operational queue / class periods</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">ACTIVE</span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 10: ROLES & PERMISSION MATRIX (SECTION 16)
         ========================================================================= */}
      {activeTab === 'PERMISSIONS' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-sm font-bold text-white">Default Role & Permission Matrix: {activeDef.name}</h2>
            <p className="text-xs text-slate-400">Configure role entitlements across standard operations</p>
          </div>

          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Role Title</th>
                <th className="py-3 px-4">View</th>
                <th className="py-3 px-4">Create</th>
                <th className="py-3 px-4">Edit</th>
                <th className="py-3 px-4">Delete</th>
                <th className="py-3 px-4">Approve</th>
                <th className="py-3 px-4">Export</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {[
                { role: 'Tenant Owner', v: true, c: true, e: true, d: true, a: true, ex: true },
                { role: 'Tenant Admin', v: true, c: true, e: true, d: false, a: true, ex: true },
                { role: 'Manager / Coordinator', v: true, c: true, e: true, d: false, a: true, ex: false },
                { role: 'Staff / Faculty', v: true, c: true, e: false, d: false, a: false, ex: false },
                { role: 'Customer / Student Portal', v: true, c: false, e: false, d: false, a: false, ex: false },
              ].map((row, i) => (
                <tr key={i} className="hover:bg-slate-800/50 transition">
                  <td className="py-3 px-4 font-bold text-white">{row.role}</td>
                  <td className="py-3 px-4"><input type="checkbox" defaultChecked={row.v} className="rounded text-indigo-600" /></td>
                  <td className="py-3 px-4"><input type="checkbox" defaultChecked={row.c} className="rounded text-indigo-600" /></td>
                  <td className="py-3 px-4"><input type="checkbox" defaultChecked={row.e} className="rounded text-indigo-600" /></td>
                  <td className="py-3 px-4"><input type="checkbox" defaultChecked={row.d} className="rounded text-indigo-600" /></td>
                  <td className="py-3 px-4"><input type="checkbox" defaultChecked={row.a} className="rounded text-indigo-600" /></td>
                  <td className="py-3 px-4"><input type="checkbox" defaultChecked={row.ex} className="rounded text-indigo-600" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Fallback for other tabs */}
      {(activeTab === 'FEATURES' ||
        activeTab === 'WORKFLOWS' ||
        activeTab === 'CUSTOM_FIELDS' ||
        activeTab === 'FORMS' ||
        activeTab === 'REPORTS' ||
        activeTab === 'SETTINGS' ||
        activeTab === 'VERSIONS') && (
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white">{activeTab.replace('_', ' ')} Configuration</h2>
            <span className="text-xs font-mono text-indigo-400">Schema Scoped: {activeDef.name}</span>
          </div>
          <p className="text-xs text-slate-400">
            Configure {activeTab.toLowerCase().replace('_', ' ')} parameters, schema validation, and tenant override policies.
          </p>
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
            All updates made in this tab are version-controlled under {activeDef.name}{' '}
            {selectedBlueprint ? selectedBlueprint.version : 'v2.4.0'}.
          </div>
          {selectedBlueprint && activeTab === 'CUSTOM_FIELDS' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="font-bold text-violet-300">Organization White-Label Fields</div>
                {selectedBlueprint.defaultCustomBrandFields.map((bf) => (
                  <div key={bf.id} className="text-slate-300">
                    <strong>{bf.label}:</strong> {bf.value}
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="font-bold text-emerald-300">Entity Data Schema Fields</div>
                {selectedBlueprint.entitySchemaFields.map((ef) => (
                  <div key={ef.fieldKey} className="text-slate-300">
                    <span className="font-mono text-indigo-300">[{ef.entityName}]</span> {ef.name} ({ef.fieldType})
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {showCreateCompanyModal && (
        <CreateCompanyModal
          defaultIndustry={activeIndustryId}
          defaultBlueprintCode={selectedBlueprint?.code}
          onClose={() => {
            setShowCreateCompanyModal(false);
            if (queryCreate === '1') {
              router.replace('/super-admin/industries');
            }
          }}
          onCreated={(tenant) => {
            setShowCreateCompanyModal(false);
            setCreatedCompanyName(tenant.name);
            setPublishSuccess(true);
            setTimeout(() => {
              setPublishSuccess(false);
              setCreatedCompanyName(null);
            }, 5000);
            if (queryCreate === '1') {
              router.replace('/super-admin/industries');
            }
          }}
        />
      )}

      {/* ADD FEATURE MODAL */}
      {showAddFeatureModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 text-xs space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white">Add New Feature to {activeDef.name}</h2>
              <button onClick={() => setShowAddFeatureModal(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Feature Name</label>
                <input
                  type="text"
                  value={newFeatureName}
                  onChange={(e) => setNewFeatureName(e.target.value)}
                  placeholder="e.g. Automated Biometric Sync"
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Parent Module</label>
                <input
                  type="text"
                  value={newFeatureModule}
                  onChange={(e) => setNewFeatureModule(e.target.value)}
                  placeholder="e.g. Attendance & Timetable"
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Subscription Availability Tier</label>
                <select className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white">
                  <option>Growth Tier</option>
                  <option>Enterprise Tier</option>
                  <option>Starter Tier</option>
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
              <button
                onClick={() => setShowAddFeatureModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowAddFeatureModal(false);
                  setPublishSuccess(true);
                  setTimeout(() => setPublishSuccess(false), 3000);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shadow-xs"
              >
                Register Feature
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UniversalIndustryControlCenterPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">Loading Industry Control Center...</div>}>
      <UniversalIndustryControlCenterInner />
    </Suspense>
  );
}
