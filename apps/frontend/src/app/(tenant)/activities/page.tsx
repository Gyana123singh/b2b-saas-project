'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Activity,
  Phone,
  Mail,
  Calendar,
  FileText,
  Filter,
  Search,
  Plus,
  Clock,
  CheckCircle2,
  Sparkles,
  User,
  Building2,
  Layers,
  ChevronRight,
  Send,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export type ActivityType = 'CALL' | 'MEETING' | 'EMAIL' | 'NOTE' | 'STATUS_CHANGE';

export interface IActivityItem {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  entityName: string;
  entityType: 'Lead' | 'Deal' | 'Company' | 'Contact';
  entityLink: string;
  user: { name: string; avatar: string };
  time: string;
  group: 'TODAY' | 'YESTERDAY' | 'THIS_WEEK' | 'EARLIER';
}

const INITIAL_ACTIVITIES: IActivityItem[] = [
  {
    id: 'act-1',
    type: 'CALL',
    title: 'Completed Discovery Phone Call',
    description: 'Discussed zoning compliance and 4,500 sq ft industrial lease requirements with CFO Marcus Vance.',
    entityName: 'Marcus Vance',
    entityType: 'Contact',
    entityLink: '/contacts',
    user: { name: 'Alex Chen', avatar: 'AC' },
    time: '10:15 AM',
    group: 'TODAY',
  },
  {
    id: 'act-2',
    type: 'STATUS_CHANGE',
    title: 'Deal Advanced to Negotiation',
    description: "Elena Rostova moved deal 'Metropolitan Medical Wing B' to Negotiation stage ($240,000 ARR).",
    entityName: 'Metropolitan Medical Wing B',
    entityType: 'Deal',
    entityLink: '/deals',
    user: { name: 'Elena Rostova', avatar: 'ER' },
    time: '08:45 AM',
    group: 'TODAY',
  },
  {
    id: 'act-3',
    type: 'MEETING',
    title: 'Executive Board Presentation Delivered',
    description: 'Conducted video walkthrough of Eco-Park Suites 12A architecture for senior investment committee.',
    entityName: 'Good Place Sustainable Living',
    entityType: 'Company',
    entityLink: '/companies',
    user: { name: 'Elena Rostova', avatar: 'ER' },
    time: 'Yesterday, 03:30 PM',
    group: 'YESTERDAY',
  },
  {
    id: 'act-4',
    type: 'EMAIL',
    title: 'Sent Formal RFP Pricing & Terms',
    description: 'Dispatched complete proposal breakdown and draft lease terms to Dr. Sarah Smith.',
    entityName: 'CareWell Polyclinic Network',
    entityType: 'Company',
    entityLink: '/companies',
    user: { name: 'Alex Chen', avatar: 'AC' },
    time: 'Yesterday, 11:00 AM',
    group: 'YESTERDAY',
  },
  {
    id: 'act-5',
    type: 'NOTE',
    title: 'Internal Audit Review Logged',
    description: 'Legal counsel validated parking covenant clauses and building occupancy permits.',
    entityName: 'Commercial Logistics Hub 4',
    entityType: 'Deal',
    entityLink: '/deals',
    user: { name: 'David Kim', avatar: 'DK' },
    time: 'June 12, 02:00 PM',
    group: 'THIS_WEEK',
  },
  {
    id: 'act-6',
    type: 'STATUS_CHANGE',
    title: 'Closed Won Deal Execution',
    description: 'Contract signed for South Central Cloud Kitchen Complex ($95,000).',
    entityName: 'FreshBite Cloud Kitchens',
    entityType: 'Company',
    entityLink: '/companies',
    user: { name: 'Alex Chen', avatar: 'AC' },
    time: 'June 10',
    group: 'EARLIER',
  },
];

const TYPE_CONFIG: Record<ActivityType, { label: string; icon: any; color: string; bg: string }> = {
  CALL: { label: 'Phone Call', icon: Phone, color: 'text-emerald-700', bg: 'bg-emerald-50 text-emerald-600' },
  MEETING: { label: 'Meeting', icon: Calendar, color: 'text-indigo-700', bg: 'bg-indigo-50 text-indigo-600' },
  EMAIL: { label: 'Email', icon: Mail, color: 'text-blue-700', bg: 'bg-blue-50 text-blue-600' },
  NOTE: { label: 'Note', icon: FileText, color: 'text-amber-700', bg: 'bg-amber-50 text-amber-600' },
  STATUS_CHANGE: { label: 'Pipeline Move', icon: Sparkles, color: 'text-purple-700', bg: 'bg-purple-50 text-purple-600' },
};

export default function ActivitiesPage() {
  const { activeTenant } = useAuthStore();
  const [activities, setActivities] = useState<IActivityItem[]>(INITIAL_ACTIVITIES);
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick Log Drawer/Modal
  const [showLogModal, setShowLogModal] = useState(false);
  const [logType, setLogType] = useState<ActivityType>('CALL');
  const [logTitle, setLogTitle] = useState('');
  const [logDesc, setLogDesc] = useState('');
  const [logEntity, setLogEntity] = useState('');

  const filtered = useMemo(() => {
    return activities.filter((a) => {
      const matchType = selectedType === 'ALL' || a.type === selectedType;
      const matchSearch =
        a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.entityName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchType && matchSearch;
    });
  }, [activities, selectedType, searchQuery]);

  const handleCreateLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTitle) return;

    const newAct: IActivityItem = {
      id: `act-${Date.now()}`,
      type: logType,
      title: logTitle,
      description: logDesc || 'Logged via BusinessOS CRM activities.',
      entityName: logEntity || 'Apex Lead',
      entityType: 'Lead',
      entityLink: '/leads',
      user: { name: 'Sarah Connor', avatar: 'SC' },
      time: 'Just now',
      group: 'TODAY',
    };

    setActivities([newAct, ...activities]);
    setShowLogModal(false);
    setLogTitle('');
    setLogDesc('');
    setLogEntity('');
  };

  const groups = ['TODAY', 'YESTERDAY', 'THIS_WEEK', 'EARLIER'] as const;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Activity Audit Log</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              Live Feed
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Complete multi-user engagement trail across {activeTenant?.name || 'Apex Real Estate Partners'}.
          </p>
        </div>

        <button
          onClick={() => setShowLogModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Log Engagement</span>
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'CALL', 'MEETING', 'EMAIL', 'NOTE', 'STATUS_CHANGE'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setSelectedType(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 ${
                selectedType === tab
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle'
              }`}
            >
              {tab === 'ALL' ? 'All Activities' : TYPE_CONFIG[tab as ActivityType].label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search activities..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Chronological Timeline Groups */}
      <div className="space-y-6">
        {groups.map((grp) => {
          const groupItems = filtered.filter((a) => a.group === grp);
          if (groupItems.length === 0) return null;

          const groupLabels = {
            TODAY: 'Today',
            YESTERDAY: 'Yesterday',
            THIS_WEEK: 'Earlier This Week',
            EARLIER: 'Past Months',
          };

          return (
            <div key={grp} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-ink-secondary uppercase tracking-wider">
                  {groupLabels[grp]}
                </span>
                <span className="h-px flex-1 bg-line" />
              </div>

              <div className="space-y-2.5 relative before:absolute before:inset-0 before:left-5 before:w-0.5 before:bg-line">
                {groupItems.map((item) => {
                  const conf = TYPE_CONFIG[item.type];
                  const Icon = conf.icon;

                  return (
                    <div
                      key={item.id}
                      className="relative flex items-start gap-3.5 p-4 rounded-2xl border border-line bg-surface-card shadow-xs hover:border-primary/40 transition"
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${conf.bg} ring-4 ring-white`}>
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-ink-primary">{item.title}</span>
                            <span className="text-ink-muted">•</span>
                            <Link
                              href={item.entityLink}
                              className="font-medium text-primary hover:underline"
                            >
                              {item.entityName}
                            </Link>
                          </div>
                          <span className="text-ink-muted text-[11px]">{item.time}</span>
                        </div>

                        <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                          {item.description}
                        </p>

                        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-line-soft text-[11px] text-ink-muted">
                          <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[9px]">
                            {item.user.avatar}
                          </span>
                          <span>Logged by {item.user.name}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* QUICK LOG MODAL */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface-card rounded-2xl border border-line shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <h2 className="text-base font-bold text-ink-primary">Log New Activity</h2>
              <button onClick={() => setShowLogModal(false)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLog} className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-secondary font-medium mb-1">Activity Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['CALL', 'MEETING', 'EMAIL', 'NOTE'] as ActivityType[]).map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => setLogType(t)}
                      className={`py-2 rounded-xl border text-center font-semibold transition ${
                        logType === t ? 'border-primary bg-primary-soft text-primary-dark' : 'border-line hover:bg-surface-subtle text-ink-secondary'
                      }`}
                    >
                      {TYPE_CONFIG[t].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-ink-secondary font-medium mb-1">Activity Subject *</label>
                <input
                  type="text"
                  required
                  value={logTitle}
                  onChange={(e) => setLogTitle(e.target.value)}
                  placeholder="e.g. Discovery call regarding lease terms"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-ink-secondary font-medium mb-1">Associated Lead or Organization</label>
                <input
                  type="text"
                  value={logEntity}
                  onChange={(e) => setLogEntity(e.target.value)}
                  placeholder="e.g. Marcus Vance / Vance Refrigeration"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-ink-secondary font-medium mb-1">Notes & Summary</label>
                <textarea
                  rows={3}
                  value={logDesc}
                  onChange={(e) => setLogDesc(e.target.value)}
                  placeholder="Detail outcome, next steps, action items..."
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 border border-line rounded-xl text-ink-secondary hover:bg-surface-subtle font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl shadow-xs font-semibold"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
