'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  HeartPulse,
  ShieldCheck,
  AlertTriangle,
  Plus,
  Search,
  CheckCircle2,
  Lock,
  PhoneCall,
  User,
  Calendar,
} from 'lucide-react';

interface MedicalRecord {
  id: string;
  studentName: string;
  rollNo: string;
  grade: string;
  emergencyContact: string;
  bloodGroup: string;
  allergies: string[];
  authorizedMedication: string;
  lastInfirmaryVisit: string;
  infirmaryNotes: string;
}

const MEDICAL_RECORDS: MedicalRecord[] = [
  {
    id: 'med-1',
    studentName: 'Aria Montgomery',
    rollNo: '10-A-01',
    grade: 'Grade 10-A',
    emergencyContact: 'Eleanor Montgomery (+1 555-234-8901)',
    bloodGroup: 'O+ Positive',
    allergies: ['Peanuts (Severe - EpiPen in Infirmary)', 'Penicillin'],
    authorizedMedication: 'Inhaler (Albuterol) stored in Medical Room Cabinet A',
    lastInfirmaryVisit: '2026-10-14 (Mild sports sprain - cold compress applied)',
    infirmaryNotes: 'Student cleared for athletics with inhaler supervision.',
  },
  {
    id: 'med-2',
    studentName: 'Leo Montgomery',
    rollNo: '6-B-14',
    grade: 'Grade 6-B',
    emergencyContact: 'Eleanor Montgomery (+1 555-234-8901)',
    bloodGroup: 'O+ Positive',
    allergies: ['Latex'],
    authorizedMedication: 'None reported',
    lastInfirmaryVisit: '2026-11-23 (Flu symptoms - sent home early)',
    infirmaryNotes: 'Parent picked up at 11:30 AM.',
  },
  {
    id: 'med-3',
    studentName: 'Chloe Vance',
    rollNo: '10-A-03',
    grade: 'Grade 10-A',
    emergencyContact: 'Robert Vance (+1 555-872-3310)',
    bloodGroup: 'A- Negative',
    allergies: ['Shellfish', 'Pollen'],
    authorizedMedication: 'Antihistamine (Cetirizine) PRN',
    lastInfirmaryVisit: '2026-09-18 (Seasonal allergies)',
    infirmaryNotes: 'One dose administered with parent authorization.',
  },
];

export default function StudentHealthPage() {
  const [records, setRecords] = useState<MedicalRecord[]>(MEDICAL_RECORDS);
  const [search, setSearch] = useState('');

  const filtered = records.filter(
    (r) =>
      r.studentName.toLowerCase().includes(search.toLowerCase()) ||
      r.rollNo.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 font-bold">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-ink-primary">Student Health, Medical & Wellbeing</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100 flex items-center space-x-1">
                <Lock className="w-3 h-3" />
                <span>RESTRICTED ACCESS (HIPAA/FERPA)</span>
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Confidential medical room visits, allergy registers, authorized emergency medications & counselor pastoral support.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-ink-muted">
            Nurse on Duty: Sister Clara Higgins (RN)
          </span>
        </div>
      </div>

      {/* CONFIDENTIAL SEARCH & DIRECTORY */}
      <div className="bg-surface-card border border-line rounded-3xl overflow-hidden shadow-card">
        <div className="p-4 border-b border-line bg-surface-subtle flex items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student medical file..."
              className="w-full pl-9 pr-4 py-2 bg-surface-card border border-line rounded-xl text-xs text-ink-primary focus:outline-none focus:border-primary"
            />
          </div>
          <span className="text-xs text-ink-secondary font-mono">
            {filtered.length} Medical Records
          </span>
        </div>

        <div className="divide-y divide-line">
          {filtered.map((m) => (
            <div key={m.id} className="p-5 hover:bg-surface-subtle transition space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-bold text-ink-primary">{m.studentName}</span>
                    <span className="text-xs font-mono text-ink-muted">({m.rollNo} • {m.grade})</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-surface-subtle border border-line text-ink-primary">
                      Blood: {m.bloodGroup}
                    </span>
                  </div>
                  <div className="text-xs text-ink-secondary mt-0.5">
                    Emergency Guardian: <strong className="text-ink-primary">{m.emergencyContact}</strong>
                  </div>
                </div>

                <button
                  onClick={() => alert(`Opening confidential EHR file for ${m.studentName}...`)}
                  className="px-3.5 py-1.5 bg-surface-card border border-line hover:border-primary rounded-xl text-xs font-semibold text-primary transition"
                >
                  Inspect Health File
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-surface-card rounded-xl border border-line space-y-1">
                  <span className="font-bold text-rose-600 flex items-center space-x-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Known Allergies & Clinical Alerts:</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {m.allergies.map((all, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-[11px] font-medium border border-rose-100">
                        {all}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] text-ink-muted pt-1">
                    Authorized Medication: {m.authorizedMedication}
                  </div>
                </div>

                <div className="p-3 bg-surface-card rounded-xl border border-line space-y-1">
                  <span className="font-bold text-ink-primary">Last Infirmary Encounter:</span>
                  <div className="text-ink-secondary">{m.lastInfirmaryVisit}</div>
                  <div className="text-[11px] text-ink-muted font-medium">Notes: {m.infirmaryNotes}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
