'use client';

import React, { useState } from 'react';
import {
  Stethoscope,
  Calendar,
  User,
  Pill,
  Clock,
  Plus,
  CheckCircle2,
  AlertCircle,
  FileText,
  Search,
} from 'lucide-react';

interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  condition: string;
  doctor: string;
  time: string;
  status: 'CHECKED_IN' | 'IN_CONSULTATION' | 'COMPLETED' | 'SCHEDULED';
}

const PATIENTS: Patient[] = [
  { id: 'PAT-001', name: 'James Wilson', age: 48, gender: 'Male', condition: 'Hypertension Follow-up', doctor: 'Dr. Aris Thorne', time: '09:30 AM', status: 'IN_CONSULTATION' },
  { id: 'PAT-002', name: 'Maria Garcia', age: 34, gender: 'Female', condition: 'Routine Prenatal Scan', doctor: 'Dr. Emily Chen', time: '10:15 AM', status: 'CHECKED_IN' },
  { id: 'PAT-003', name: 'William Patel', age: 62, gender: 'Male', condition: 'Type 2 Diabetes Screening', doctor: 'Dr. Aris Thorne', time: '11:00 AM', status: 'SCHEDULED' },
  { id: 'PAT-004', name: 'Sophia Lee', age: 29, gender: 'Female', condition: 'Allergy & Bronchitis', doctor: 'Dr. Emily Chen', time: '11:45 AM', status: 'SCHEDULED' },
];

export default function HealthcareWorkspace() {
  const [patients, setPatients] = useState<Patient[]>(PATIENTS);
  const [showRxModal, setShowRxModal] = useState(false);
  const [rxMedicine, setRxMedicine] = useState('Amoxicillin 500mg');
  const [rxDosage, setRxDosage] = useState('1 Tablet TID (3x daily)');
  const [rxSaved, setRxSaved] = useState(false);

  return (
    <div className="space-y-6">
      {/* Clinic Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-500/20">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Healthcare & Clinic Suite</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Doctor appointments, Patient Electronic Health Records (EHR), and Digital Prescription Writer.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowRxModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition"
          >
            <Pill className="w-4 h-4" />
            <span>Write Digital Prescription</span>
          </button>
        </div>
      </div>

      {/* Patient Triage & Doctor Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 text-sm">Today&apos;s Clinical Appointments & Triage</h3>
            <span className="text-xs font-mono text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
              4 Patients Scheduled
            </span>
          </div>

          <div className="space-y-3">
            {patients.map((pat) => (
              <div
                key={pat.id}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between hover:border-slate-300 transition"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 font-bold flex items-center justify-center text-xs">
                    {pat.name[0]}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">{pat.name}</h4>
                    <p className="text-xs text-slate-500">
                      {pat.age} yrs • {pat.gender} • Condition: <strong className="text-slate-700">{pat.condition}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-800">{pat.time}</span>
                    <p className="text-[10px] text-slate-400">{pat.doctor}</p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                      pat.status === 'IN_CONSULTATION'
                        ? 'bg-blue-100 text-blue-800'
                        : pat.status === 'CHECKED_IN'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {pat.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Prescription Writer Modal / Preview Box */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6">
          <h3 className="font-bold text-slate-900 text-sm mb-3 flex items-center space-x-2">
            <Pill className="w-4 h-4 text-rose-600" />
            <span>Digital Prescription Writer</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Select Patient</label>
              <select className="w-full p-2 border border-slate-200 rounded-lg bg-white">
                <option>James Wilson (PAT-001)</option>
                <option>Maria Garcia (PAT-002)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Drug Name & Strength</label>
              <input
                type="text"
                value={rxMedicine}
                onChange={(e) => setRxMedicine(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Dosage Instructions</label>
              <input
                type="text"
                value={rxDosage}
                onChange={(e) => setRxDosage(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg"
              />
            </div>

            <button
              onClick={() => setRxSaved(true)}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition mt-2 shadow-xs"
            >
              Issue Digital Rx
            </button>

            {rxSaved && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-center font-semibold text-[11px]">
                Rx Signed & Stored in Patient Medical Vault!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
