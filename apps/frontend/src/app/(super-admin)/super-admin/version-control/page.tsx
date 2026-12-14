'use client';

import React, { useState } from 'react';
import {
  GitBranch,
  GitCommit,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  History,
  FileCode,
  Tag,
  Download,
  GraduationCap,
  Building2,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  ChevronRight,
  Dumbbell,
  Home,
} from 'lucide-react';
import { IndustryType } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';

interface SchemaVersion {
  id: string;
  version: string;
  industry: IndustryType;
  releasedAt: string;
  author: string;
  commitHash: string;
  changelog: string[];
  isCurrent: boolean;
  breakingChanges: boolean;
}

const INITIAL_VERSIONS: SchemaVersion[] = [
  {
    id: 'v-edu-310',
    version: '3.1.0-prod',
    industry: IndustryType.EDUCATION,
    releasedAt: '2026-11-20',
    author: 'SuperAdmin (system)',
    commitHash: 'e89a41c',
    changelog: [
      'Added Parent WhatsApp Communication Circular dispatch route',
      'Added Student GPA automatic weighted transcript calculation',
      'Updated Batch capacity validation rules',
    ],
    isCurrent: true,
    breakingChanges: false,
  },
  {
    id: 'v-edu-300',
    version: '3.0.0-prod',
    industry: IndustryType.EDUCATION,
    releasedAt: '2026-10-15',
    author: 'Principal Architect',
    commitHash: 'c74f12b',
    changelog: [
      'Major refactor: isolated Course cohorts and Timetable schedule matrix',
      'Introduced Examination hall seat numbering algorithm',
    ],
    isCurrent: false,
    breakingChanges: true,
  },
  {
    id: 'v-re-240',
    version: '2.4.0-prod',
    industry: IndustryType.REAL_ESTATE,
    releasedAt: '2026-11-14',
    author: 'SuperAdmin (system)',
    commitHash: 'b5219ad',
    changelog: [
      'Added Broker commission escrow ledger breakdown',
      'Added Site Visit calendar synchronization with Google Meet / Maps',
    ],
    isCurrent: true,
    breakingChanges: false,
  },
  {
    id: 'v-ret-210',
    version: '2.1.0-prod',
    industry: IndustryType.RETAIL_WHOLESALE,
    releasedAt: '2026-11-18',
    author: 'SuperAdmin (system)',
    commitHash: 'a1290ee',
    changelog: [
      'Integrated Bluetooth ESC/POS thermal barcode printer protocols',
      'Added Low-Stock Automated Purchase Order draft generation',
    ],
    isCurrent: true,
    breakingChanges: false,
  },
];

export default function VersionControlPage() {
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryType>(IndustryType.EDUCATION);
  const [rollbackSuccess, setRollbackSuccess] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<SchemaVersion>(INITIAL_VERSIONS[0]);

  const versions = INITIAL_VERSIONS.filter((v) => v.industry === selectedIndustry);
  const indMeta = INDUSTRY_REGISTRY[selectedIndustry] || INDUSTRY_REGISTRY[IndustryType.EDUCATION];
  const IndIcon = indMeta.icon;

  const handleRollback = (ver: SchemaVersion) => {
    setRollbackSuccess(true);
    setTimeout(() => setRollbackSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
              <GitBranch className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Industry Schema Version Control & Migrations</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-md border border-indigo-500/30">
                  Git-backed Architecture
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Audit schema release tags, inspect cross-version diffs, and safely roll back template schemas across all tenants.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {rollbackSuccess && (
            <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Rollback migration deployed!</span>
            </div>
          )}
        </div>
      </div>

      {/* INDUSTRY SELECTOR BAR */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 p-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl scrollbar-none">
        <span className="text-xs uppercase font-mono tracking-wider text-slate-500 pl-2 pr-1">Target Industry:</span>
        {(
          [
            { id: IndustryType.EDUCATION, label: 'Education', icon: GraduationCap },
            { id: IndustryType.REAL_ESTATE, label: 'Real Estate', icon: Building2 },
            { id: IndustryType.RETAIL_WHOLESALE, label: 'Retail & Wholesale', icon: ShoppingBag },
            { id: IndustryType.HEALTHCARE, label: 'Healthcare', icon: Stethoscope },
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

      {/* VERSION TIMELINE & SCHEMA DIFF */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* TIMELINE (1 COLUMN) */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <History className="w-4 h-4 text-indigo-400" />
              <span>Release Commit Tree</span>
            </h2>
          </div>

          <div className="space-y-3">
            {versions.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                Initial baseline v1.0.0 committed for {indMeta.name}.
              </div>
            ) : (
              versions.map((ver) => (
                <div
                  key={ver.id}
                  onClick={() => setSelectedVersion(ver)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition space-y-2 ${
                    selectedVersion.id === ver.id
                      ? 'bg-indigo-600/10 border-indigo-500 text-white'
                      : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Tag className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="font-mono text-xs font-bold text-white">{ver.version}</span>
                    </div>
                    {ver.isCurrent && (
                      <span className="text-[9px] font-mono uppercase px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full font-bold">
                        ACTIVE PRODUCTION
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 text-[11px] text-slate-500 font-mono">
                    <span>commit {ver.commitHash}</span>
                    <span>•</span>
                    <span>{ver.releasedAt}</span>
                  </div>

                  <div className="text-xs text-slate-300 line-clamp-1">{ver.changelog[0]}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* SCHEMA DIFF VIEWER (2 COLUMNS) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <span>Release Specification: {selectedVersion.version}</span>
                  <span className="text-[10px] font-mono text-slate-500">
                    (Author: {selectedVersion.author})
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Full schema migration changelog and audit diff for {indMeta.name}.
                </p>
              </div>

              {!selectedVersion.isCurrent && (
                <button
                  onClick={() => handleRollback(selectedVersion)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-medium transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rollback to this Release</span>
                </button>
              )}
            </div>

            <div className="mt-4 space-y-3">
              <h4 className="text-xs font-mono uppercase text-slate-400">Migration Changelog Items</h4>
              <div className="space-y-2">
                {selectedVersion.changelog.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 text-xs text-slate-200 flex items-start space-x-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3">
                <h4 className="text-xs font-mono uppercase text-slate-400 mb-2">Simulated JSON Schema Diff</h4>
                <pre className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-emerald-400 overflow-x-auto max-h-56">
{`+ "features": [
+   "WHATSAPP_CIRCULAR_BROADCAST",
+   "GPA_TRANSCRIPT_CALCULATOR_V2"
+ ],
+ "permissions": {
+   "PARENT_PORTAL": ["VIEW_GRADES", "DOWNLOAD_CIRCULAR"]
+ },
  "isolationTier": "COLLECTION_PARTITIONED",
  "status": "ACTIVE"`}
                </pre>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500 font-mono">
            <span>Deterministic Schema Hashes: SHA-256</span>
            <span>Target Tenants: All {indMeta.name}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
