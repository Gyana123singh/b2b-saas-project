'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Users,
  MapPin,
  Calendar,
  Plus,
  CheckCircle2,
  ExternalLink,
  Sliders,
  DollarSign,
  GraduationCap,
} from 'lucide-react';

interface CampusBranch {
  id: string;
  name: string;
  code: string;
  address: string;
  principal: string;
  studentsCount: number;
  facultyCount: number;
  activeCurricula: string[];
  isHQ: boolean;
}

const DEMO_CAMPUSES: CampusBranch[] = [
  {
    id: 'camp-01',
    name: 'Main Downtown Campus',
    code: 'HQ-DTN',
    address: '450 Beacon Boulevard, Metro City',
    principal: 'Prof. Julian Vance',
    studentsCount: 1480,
    facultyCount: 68,
    activeCurricula: ['IB DP', 'Cambridge IGCSE', 'CBSE'],
    isHQ: true,
  },
  {
    id: 'camp-02',
    name: 'North Hills Science Campus',
    code: 'BR-NTH',
    address: '12 Science Park Way, North Hills',
    principal: 'Dr. Evelyn Reed',
    studentsCount: 840,
    facultyCount: 42,
    activeCurricula: ['American AP', 'STEM Innovation Track'],
    isHQ: false,
  },
  {
    id: 'camp-03',
    name: 'West End Primary Academy',
    code: 'BR-WST',
    address: '88 Meadowlands Drive, West Suburbs',
    principal: 'Mrs. Dorothy Wright',
    studentsCount: 520,
    facultyCount: 26,
    activeCurricula: ['IB PYP', 'Early Years Foundation'],
    isHQ: false,
  },
];

export default function MultiCampusPage() {
  const [campuses, setCampuses] = useState<CampusBranch[]>(DEMO_CAMPUSES);
  const [activeCampusId, setActiveCampusId] = useState('camp-01');

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary font-bold">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-ink-primary">Multi-Campus Institution Directory</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-primary border border-indigo-100">
                3 Campuses
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Consolidated governance for school groups: branch-specific student bodies, faculty rosters & cross-campus analytics.
            </p>
          </div>
        </div>

        <button className="flex items-center space-x-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Provision New Campus Branch</span>
        </button>
      </div>

      {/* CAMPUSES LIST */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {campuses.map((camp) => {
          const isActive = activeCampusId === camp.id;
          return (
            <div
              key={camp.id}
              className={`bg-surface-card border rounded-3xl p-6 shadow-card space-y-4 flex flex-col justify-between transition ${
                isActive ? 'border-primary ring-2 ring-primary/10' : 'border-line'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-line">
                  <span className="text-xs font-mono font-bold text-primary">{camp.code}</span>
                  {camp.isHQ ? (
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold bg-indigo-50 text-primary">
                      HEADQUARTERS
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-medium bg-surface-subtle text-ink-muted">
                      BRANCH CAMPUS
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-ink-primary">{camp.name}</h3>
                <div className="flex items-start space-x-1.5 text-xs text-ink-secondary">
                  <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                  <span>{camp.address}</span>
                </div>

                <div className="p-3 bg-surface-subtle rounded-2xl border border-line space-y-1 text-xs">
                  <div>Principal: <strong className="text-ink-primary">{camp.principal}</strong></div>
                  <div className="font-mono text-ink-muted text-[11px]">
                    {camp.studentsCount.toLocaleString()} Students &bull; {camp.facultyCount} Faculty
                  </div>
                </div>

                <div className="pt-1">
                  <span className="text-[10px] font-mono text-ink-muted uppercase block mb-1">Active Curricula</span>
                  <div className="flex flex-wrap gap-1">
                    {camp.activeCurricula.map((curr) => (
                      <span key={curr} className="text-[9px] font-mono px-2 py-0.5 rounded bg-surface-card border border-line text-ink-primary">
                        {curr}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-line">
                <button
                  onClick={() => setActiveCampusId(camp.id)}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? 'bg-primary text-white shadow-xs'
                      : 'bg-surface-subtle border border-line text-ink-primary hover:bg-surface-card'
                  }`}
                >
                  {isActive ? 'Current Active Workspace' : 'Switch to this Campus'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
