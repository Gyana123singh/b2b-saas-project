'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  UsersRound,
  Plus,
  Mail,
  Shield,
  Award,
  DollarSign,
  TrendingUp,
  MoreVertical,
  X,
  Briefcase,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export interface ITeamMember {
  id: string;
  name: string;
  role: string;
  team: 'Enterprise AE' | 'Commercial Real Estate' | 'Inbound SDR' | 'Customer Success';
  email: string;
  avatar: string;
  closedDealsValue: number;
  quotaTarget: number;
  quotaPct: number;
  activeAccounts: number;
}

const INITIAL_MEMBERS: ITeamMember[] = [
  {
    id: 'm-1',
    name: 'Alex Chen',
    role: 'Senior Account Executive',
    team: 'Enterprise AE',
    email: 'alex@apexrealestate.com',
    avatar: 'AC',
    closedDealsValue: 142500,
    quotaTarget: 120000,
    quotaPct: 118,
    activeAccounts: 14,
  },
  {
    id: 'm-2',
    name: 'Elena Rostova',
    role: 'Commercial Lead Specialist',
    team: 'Commercial Real Estate',
    email: 'elena@apexrealestate.com',
    avatar: 'ER',
    closedDealsValue: 118000,
    quotaTarget: 110000,
    quotaPct: 107,
    activeAccounts: 11,
  },
  {
    id: 'm-3',
    name: 'David Kim',
    role: 'Enterprise Development Rep',
    team: 'Inbound SDR',
    email: 'david@apexrealestate.com',
    avatar: 'DK',
    closedDealsValue: 82300,
    quotaTarget: 100000,
    quotaPct: 82,
    activeAccounts: 8,
  },
  {
    id: 'm-4',
    name: 'Sarah Connor',
    role: 'VP of Commercial Revenue',
    team: 'Enterprise AE',
    email: 'sarah@apexrealestate.com',
    avatar: 'SC',
    closedDealsValue: 342800,
    quotaTarget: 300000,
    quotaPct: 114,
    activeAccounts: 26,
  },
];

export default function TeamsPage() {
  const { activeTenant } = useAuthStore();
  const [members, setMembers] = useState<ITeamMember[]>(INITIAL_MEMBERS);
  const [teamFilter, setTeamFilter] = useState('ALL');

  const filteredMembers = teamFilter === 'ALL' ? members : members.filter((m) => m.team === teamFilter);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Teams & Revenue Quotas</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              {members.length} Active Representatives
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Departmental squads, quota pacing, and sales performance tracking across {activeTenant?.name || 'Apex Real Estate Partners'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Invite Member</span>
        </button>
      </div>

      {/* 4 Team Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Team Revenue Target</span>
          <div className="text-xl font-bold text-ink-primary mt-1">$630,000</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">108% overall attainment</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Total Closed ARR</span>
          <div className="text-xl font-bold text-ink-primary mt-1">$685,600</div>
          <span className="text-[11px] text-primary font-semibold mt-1 block">YTD closed business</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Top Performer</span>
          <div className="text-xl font-bold text-ink-primary mt-1">Alex Chen</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">118% quota achievement</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Active Accounts Covered</span>
          <div className="text-xl font-bold text-ink-primary mt-1">59 Enterprise</div>
          <span className="text-[11px] text-ink-muted mt-1 block">zero unassigned accounts</span>
        </div>
      </div>

      {/* Team Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['ALL', 'Enterprise AE', 'Commercial Real Estate', 'Inbound SDR'].map((t) => (
          <button
            key={t}
            onClick={() => setTeamFilter(t)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 ${
              teamFilter === t
                ? 'bg-primary text-white shadow-xs'
                : 'bg-surface-card border border-line text-ink-secondary hover:text-ink-primary'
            }`}
          >
            {t === 'ALL' ? 'All Squads' : t}
          </button>
        ))}
      </div>

      {/* Member Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredMembers.map((m) => (
          <div
            key={m.id}
            className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary-dark flex items-center justify-center font-bold text-sm">
                    {m.avatar}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink-primary">{m.name}</h3>
                    <p className="text-xs text-ink-secondary">{m.role}</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-surface-subtle border border-line text-ink-secondary">
                  {m.team}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between text-ink-secondary">
                  <span>Quota Achievement</span>
                  <span className="font-bold text-ink-primary">
                    ${m.closedDealsValue.toLocaleString()} / ${m.quotaTarget.toLocaleString()} (
                    <strong className={m.quotaPct >= 100 ? 'text-emerald-600' : 'text-amber-600'}>
                      {m.quotaPct}%
                    </strong>
                    )
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.min(m.quotaPct, 100)}%` }}
                    className={`h-full rounded-full ${m.quotaPct >= 100 ? 'bg-emerald-500' : 'bg-primary'}`}
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between text-xs text-ink-secondary">
              <span>{m.activeAccounts} managed accounts</span>
              <a
                href={`mailto:${m.email}`}
                className="text-primary font-semibold hover:underline flex items-center gap-1"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{m.email}</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
