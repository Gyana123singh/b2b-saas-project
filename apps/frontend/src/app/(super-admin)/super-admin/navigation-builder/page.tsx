'use client';

import React, { useState } from 'react';
import {
  Compass,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Eye,
  Save,
  RotateCcw,
  Download,
  CheckCircle2,
  FolderPlus,
  Sliders,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Shield,
  Layers,
  GraduationCap,
  Building2,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  HelpCircle,
  FileCode,
  Check,
  Dumbbell,
  Home,
} from 'lucide-react';
import { IndustryType, UserRole } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';

interface EditableNavItem {
  id: string;
  label: string;
  href: string;
  iconName: string;
  badge?: string;
  badgeColor?: string;
  allowedRoles: string[];
  enabled: boolean;
}

interface EditableNavGroup {
  id: string;
  group: string;
  items: EditableNavItem[];
}

export default function NavigationBuilderPage() {
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryType>(IndustryType.EDUCATION);
  const [activeTab, setActiveTab] = useState<'editor' | 'preview' | 'json'>('editor');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Load nav groups from registry or initialize state
  const [navSchema, setNavSchema] = useState<Record<IndustryType, EditableNavGroup[]>>(() => {
    const initial: Partial<Record<IndustryType, EditableNavGroup[]>> = {};
    Object.values(INDUSTRY_REGISTRY).forEach((ind) => {
      if (ind.id === IndustryType.CUSTOM) return;
      initial[ind.id] = ind.navigation.map((g: any, gIdx: number) => ({
        id: `g-${ind.id}-${gIdx}`,
        group: g.group,
        items: g.items.map((item: any, iIdx: number) => ({
          id: `item-${ind.id}-${gIdx}-${iIdx}`,
          label: item.label,
          href: item.href,
          iconName: item.icon?.name || 'FileText',
          badge: item.badge,
          badgeColor: 'bg-indigo-500/20 text-indigo-400',
          allowedRoles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'],
          enabled: true,
        })),
      }));
    });
    return initial as Record<IndustryType, EditableNavGroup[]>;
  });

  // Modal States
  const [showAddGroupModal, setShowAddGroupModal] = useState(false);
  const [newGroupTitle, setNewGroupTitle] = useState('');

  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [targetGroupId, setTargetGroupId] = useState<string>('');
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemHref, setNewItemHref] = useState('');
  const [newItemIcon, setNewItemIcon] = useState('FileText');
  const [newItemBadge, setNewItemBadge] = useState('');
  const [newItemRoles, setNewItemRoles] = useState<string[]>(['OWNER', 'ADMIN', 'MANAGER']);

  const currentGroups = navSchema[selectedIndustry] || [];

  const handleMoveItem = (groupId: string, itemIdx: number, direction: 'up' | 'down') => {
    setNavSchema((prev) => {
      const current = prev[selectedIndustry].map((g) => {
        if (g.id !== groupId) return g;
        const newItems = [...g.items];
        const targetIdx = direction === 'up' ? itemIdx - 1 : itemIdx + 1;
        if (targetIdx < 0 || targetIdx >= newItems.length) return g;
        const temp = newItems[itemIdx];
        newItems[itemIdx] = newItems[targetIdx];
        newItems[targetIdx] = temp;
        return { ...g, items: newItems };
      });
      return { ...prev, [selectedIndustry]: current };
    });
  };

  const handleToggleItem = (groupId: string, itemId: string) => {
    setNavSchema((prev) => {
      const current = prev[selectedIndustry].map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          items: g.items.map((item) =>
            item.id === itemId ? { ...item, enabled: !item.enabled } : item
          ),
        };
      });
      return { ...prev, [selectedIndustry]: current };
    });
  };

  const handleDeleteItem = (groupId: string, itemId: string) => {
    setNavSchema((prev) => {
      const current = prev[selectedIndustry].map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          items: g.items.filter((item) => item.id !== itemId),
        };
      });
      return { ...prev, [selectedIndustry]: current };
    });
  };

  const handleAddGroup = () => {
    if (!newGroupTitle.trim()) return;
    const newGroup: EditableNavGroup = {
      id: `g-${selectedIndustry}-${Date.now()}`,
      group: newGroupTitle.toUpperCase(),
      items: [],
    };
    setNavSchema((prev) => ({
      ...prev,
      [selectedIndustry]: [...prev[selectedIndustry], newGroup],
    }));
    setNewGroupTitle('');
    setShowAddGroupModal(false);
  };

  const handleAddItem = () => {
    if (!newItemLabel.trim() || !newItemHref.trim() || !targetGroupId) return;
    const newItem: EditableNavItem = {
      id: `item-${Date.now()}`,
      label: newItemLabel,
      href: newItemHref,
      iconName: newItemIcon,
      badge: newItemBadge || undefined,
      badgeColor: 'bg-indigo-500/20 text-indigo-400',
      allowedRoles: newItemRoles,
      enabled: true,
    };

    setNavSchema((prev) => ({
      ...prev,
      [selectedIndustry]: prev[selectedIndustry].map((g) =>
        g.id === targetGroupId ? { ...g, items: [...g.items, newItem] } : g
      ),
    }));

    setNewItemLabel('');
    setNewItemHref('');
    setNewItemBadge('');
    setShowAddItemModal(false);
  };

  const handleSave = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const currentIndMeta = INDUSTRY_REGISTRY[selectedIndustry];
  const IndIcon = currentIndMeta.icon;

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
              <Compass className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Dynamic Navigation & Menu Builder</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-md border border-indigo-500/30">
                  Schema Engine v2.4
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Design, customize, and reorder industry-specific sidebar menus, visibility roles, and custom route links.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {saveSuccess && (
            <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Menu schema committed!</span>
            </div>
          )}
          <button
            onClick={() => {
              const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(currentGroups, null, 2));
              const downloadAnchor = document.createElement('a');
              downloadAnchor.setAttribute('href', dataStr);
              downloadAnchor.setAttribute('download', `${selectedIndustry.toLowerCase()}-nav-schema.json`);
              document.body.appendChild(downloadAnchor);
              downloadAnchor.click();
              downloadAnchor.remove();
            }}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 hover:text-white rounded-xl transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            onClick={handleSave}
            className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white rounded-xl shadow-lg shadow-indigo-600/25 transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Publish Navigation</span>
          </button>
        </div>
      </div>

      {/* INDUSTRY SELECTOR ROW */}
      <div className="flex items-center justify-between flex-wrap gap-3 p-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl backdrop-blur-sm">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <span className="text-xs uppercase font-mono tracking-wider text-slate-500 pl-2 pr-1">Target Industry:</span>
          {(
            [
              { id: IndustryType.EDUCATION, label: 'Education & Coaching', icon: GraduationCap, color: 'text-emerald-400' },
              { id: IndustryType.REAL_ESTATE, label: 'Real Estate', icon: Building2, color: 'text-amber-400' },
              { id: IndustryType.RETAIL_WHOLESALE, label: 'Retail & Wholesale', icon: ShoppingBag, color: 'text-blue-400' },
              { id: IndustryType.HEALTHCARE, label: 'Healthcare & Clinics', icon: Stethoscope, color: 'text-rose-400' },
              { id: IndustryType.RESTAURANT_HOTEL, label: 'Restaurant & Hotel', icon: UtensilsCrossed, color: 'text-orange-400' },
              { id: IndustryType.SERVICE_AGENCY, label: 'Digital Agency', icon: Briefcase, color: 'text-purple-400' },
              { id: IndustryType.GYM_FITNESS, label: 'Gym & Fitness', icon: Dumbbell, color: 'text-rose-400' },
              { id: IndustryType.APARTMENT_SOCIETY, label: 'Apartment & Society', icon: Home, color: 'text-sky-400' },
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
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'bg-slate-950/60 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : ind.color}`} />
                <span>{ind.label}</span>
              </button>
            );
          })}
        </div>

        {/* VIEW TABS */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('editor')}
            className={`px-3 py-1 rounded-lg transition ${activeTab === 'editor' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-white'}`}
          >
            Visual Builder
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={`px-3 py-1 rounded-lg transition ${activeTab === 'preview' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-white'}`}
          >
            Live Preview
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`px-3 py-1 rounded-lg transition ${activeTab === 'json' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-white'}`}
          >
            Raw Schema
          </button>
        </div>
      </div>

      {/* CONTENT TABS */}
      {activeTab === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* LEFT 2 COLUMNS: GROUP & ITEM EDITOR */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <IndIcon className="w-5 h-5 text-indigo-400" />
                <h2 className="text-sm font-semibold text-white">
                  {currentIndMeta.name} — Navigation Schema ({currentGroups.length} Groups)
                </h2>
              </div>
              <button
                onClick={() => setShowAddGroupModal(true)}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs text-indigo-300 transition"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Add Navigation Group</span>
              </button>
            </div>

            {currentGroups.map((group) => (
              <div key={group.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                <div className="flex items-center justify-between px-4 py-3 bg-slate-950/70 border-b border-slate-800">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
                      {group.group}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-800 text-slate-400 rounded-full">
                      {group.items.length} items
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        setTargetGroupId(group.id);
                        setShowAddItemModal(true);
                      }}
                      className="flex items-center space-x-1 px-2.5 py-1 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-[11px] text-indigo-300 rounded-lg transition"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Route Item</span>
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-800/60 p-2 space-y-1">
                  {group.items.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-500">
                      No route items in this group. Click &quot;Add Route Item&quot; to configure pages.
                    </div>
                  ) : (
                    group.items.map((item, idx) => (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border transition ${
                          item.enabled
                            ? 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
                            : 'bg-slate-950/20 border-dashed border-slate-800/50 opacity-60'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className="flex flex-col space-y-0.5">
                            <button
                              disabled={idx === 0}
                              onClick={() => handleMoveItem(group.id, idx, 'up')}
                              className="text-slate-500 hover:text-slate-300 disabled:opacity-20"
                            >
                              <MoveUp className="w-3 h-3" />
                            </button>
                            <button
                              disabled={idx === group.items.length - 1}
                              onClick={() => handleMoveItem(group.id, idx, 'down')}
                              className="text-slate-500 hover:text-slate-300 disabled:opacity-20"
                            >
                              <MoveDown className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="w-7 h-7 rounded-lg bg-slate-800/80 flex items-center justify-center text-indigo-400">
                            <span className="text-xs font-mono font-semibold">{item.label.charAt(0)}</span>
                          </div>

                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-semibold text-white">{item.label}</span>
                              {item.badge && (
                                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${item.badgeColor || 'bg-slate-800 text-slate-300'}`}>
                                  {item.badge}
                                </span>
                              )}
                              {!item.enabled && (
                                <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 bg-rose-500/20 text-rose-400 rounded">
                                  Disabled
                                </span>
                              )}
                            </div>
                            <div className="flex items-center space-x-2 mt-0.5">
                              <code className="text-[11px] text-slate-400 font-mono">{item.href}</code>
                              <span className="text-slate-600">•</span>
                              <div className="flex items-center space-x-1">
                                {item.allowedRoles.slice(0, 3).map((r) => (
                                  <span key={r} className="text-[9px] font-mono bg-slate-800/60 text-slate-400 px-1 rounded">
                                    {r}
                                  </span>
                                ))}
                                {item.allowedRoles.length > 3 && (
                                  <span className="text-[9px] font-mono text-slate-500">+{item.allowedRoles.length - 3}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-1.5">
                          <button
                            onClick={() => handleToggleItem(group.id, item.id)}
                            className={`p-1.5 rounded-lg border text-xs transition ${
                              item.enabled
                                ? 'bg-slate-800/60 border-slate-700 text-slate-300 hover:text-white'
                                : 'bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/20'
                            }`}
                            title={item.enabled ? 'Click to disable' : 'Click to enable'}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(group.id, item.id)}
                            className="p-1.5 rounded-lg border border-slate-800 hover:border-rose-500/30 bg-slate-900 hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition"
                            title="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* RIGHT 1 COLUMN: LIVE TENANT SIDEBAR SIMULATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sticky top-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">Live Sidebar Preview</h3>
              </div>
              <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded-md border border-slate-800">
                Tenant: {currentIndMeta.name.split(' ')[0]}
              </span>
            </div>

            <div className="mt-4 bg-slate-950 rounded-xl p-3 border border-slate-800/80 max-h-[580px] overflow-y-auto">
              <div className="flex items-center space-x-2.5 px-2 py-2 mb-4 bg-slate-900/60 rounded-xl border border-slate-800/60">
                <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                  <IndIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white leading-tight">Apex Academy</div>
                  <div className="text-[10px] text-slate-400">{currentIndMeta.name}</div>
                </div>
              </div>

              <div className="space-y-4">
                {currentGroups.map((group) => {
                  const visibleItems = group.items.filter((i) => i.enabled);
                  if (visibleItems.length === 0) return null;
                  return (
                    <div key={group.id} className="space-y-1">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-2">
                        {group.group}
                      </div>
                      <div className="space-y-0.5">
                        {visibleItems.map((item, idx) => (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
                              idx === 0
                                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                            }`}
                          >
                            <div className="flex items-center space-x-2 truncate">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-600"></span>
                              <span className="truncate">{item.label}</span>
                            </div>
                            {item.badge && (
                              <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded-full ${item.badgeColor || 'bg-slate-800 text-slate-400'}`}>
                                {item.badge}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl text-[11px] text-slate-400 flex items-start space-x-2">
              <Shield className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <span>
                Changes made here immediately alter the navigation schema dispatched to all tenants registered under <strong className="text-white">{currentIndMeta.name}</strong>.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW TAB */}
      {activeTab === 'preview' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <h2 className="text-sm font-semibold text-white mb-2">Simulated Multi-Tenant View</h2>
          <p className="text-xs text-slate-400 mb-6">
            Review how this navigation renders across different screen sizes and authorization role levels.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(['OWNER', 'ADMIN', 'EMPLOYEE'] as const).map((role) => (
              <div key={role} className="bg-slate-950 border border-slate-800 rounded-2xl p-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
                  <span className="text-xs font-bold text-white">{role} View</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded">
                    Permitted Routes
                  </span>
                </div>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {currentGroups.map((g) => {
                    const filtered = g.items.filter((item) => item.enabled && item.allowedRoles.includes(role));
                    if (filtered.length === 0) return null;
                    return (
                      <div key={g.id} className="space-y-1">
                        <div className="text-[10px] font-mono text-slate-500 uppercase">{g.group}</div>
                        {filtered.map((item) => (
                          <div key={item.id} className="px-2 py-1 bg-slate-900/60 rounded text-xs text-slate-300 flex justify-between">
                            <span>{item.label}</span>
                            <span className="text-[10px] text-slate-500 font-mono">{item.href}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* JSON SCHEMA TAB */}
      {activeTab === 'json' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
              <FileCode className="w-4 h-4 text-indigo-400" />
              <span>Current JSON Navigation Specification: {selectedIndustry}</span>
            </h2>
            <button
              onClick={() => navigator.clipboard.writeText(JSON.stringify(currentGroups, null, 2))}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-mono"
            >
              Copy to Clipboard
            </button>
          </div>
          <pre className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-xs font-mono text-emerald-400 overflow-x-auto max-h-[500px]">
            {JSON.stringify(currentGroups, null, 2)}
          </pre>
        </div>
      )}

      {/* ADD GROUP MODAL */}
      {showAddGroupModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <FolderPlus className="w-4 h-4 text-indigo-400" />
              <span>Create Navigation Group</span>
            </h3>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Group Title (e.g., ADMISSIONS & ACADEMICS)</label>
              <input
                type="text"
                value={newGroupTitle}
                onChange={(e) => setNewGroupTitle(e.target.value)}
                placeholder="Enter group label..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setShowAddGroupModal(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleAddGroup}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white rounded-xl"
              >
                Add Group
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD ITEM MODAL */}
      {showAddItemModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Plus className="w-4 h-4 text-indigo-400" />
              <span>Add New Route Item</span>
            </h3>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Item Label</label>
                <input
                  type="text"
                  value={newItemLabel}
                  onChange={(e) => setNewItemLabel(e.target.value)}
                  placeholder="e.g., Hall Ticket Allocations"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Route Path (URL)</label>
                <input
                  type="text"
                  value={newItemHref}
                  onChange={(e) => setNewItemHref(e.target.value)}
                  placeholder="/examinations/hall-tickets"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Badge (Optional)</label>
                  <input
                    type="text"
                    value={newItemBadge}
                    onChange={(e) => setNewItemBadge(e.target.value)}
                    placeholder="e.g., NEW, BETA"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Target Group</label>
                  <select
                    value={targetGroupId}
                    onChange={(e) => setTargetGroupId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    {currentGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.group}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Role Visibility</label>
                <div className="flex flex-wrap gap-2">
                  {['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE', 'CUSTOMER'].map((role) => {
                    const isSelected = newItemRoles.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          setNewItemRoles((prev) =>
                            isSelected ? prev.filter((r) => r !== role) : [...prev, role]
                          );
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition ${
                          isSelected
                            ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                            : 'bg-slate-950 border-slate-800 text-slate-500'
                        }`}
                      >
                        {role}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowAddItemModal(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleAddItem}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white rounded-xl"
              >
                Insert Item
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
