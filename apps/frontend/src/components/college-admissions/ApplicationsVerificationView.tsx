'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileCheck,
  Search,
  ShieldAlert,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  ApplicationStatus,
  CollegeStream,
  DocStatus,
  IAdmissionApplication,
  useCollegeAdmissionsStore,
} from '@/store/college-admissions-store';

export function ApplicationsListingAndDetails() {
  const { applications, sessions } = useCollegeAdmissionsStore();
  const [query, setQuery] = useState('');
  const [sessionFilter, setSessionFilter] = useState('ALL');
  const [streamFilter, setStreamFilter] = useState<'ALL' | CollegeStream>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ApplicationStatus>('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [selectedApp, setSelectedApp] = useState<IAdmissionApplication | null>(null);
  const [showRestrictedMedical, setShowRestrictedMedical] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications.filter((a) => {
      if (sessionFilter !== 'ALL' && a.sessionId !== sessionFilter) return false;
      if (streamFilter !== 'ALL' && a.firstChoiceStream !== streamFilter) return false;
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (sourceFilter !== 'ALL' && a.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.applicationNo.toLowerCase().includes(q) ||
        a.district.toLowerCase().includes(q) ||
        (a.admissionNo ?? '').toLowerCase().includes(q)
      );
    });
  }, [applications, query, sessionFilter, streamFilter, statusFilter, sourceFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search applicant name, APP no, ADM no, district..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface-subtle" />
          </div>
          <select value={sessionFilter} onChange={(e) => setSessionFilter(e.target.value)} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle">
            <option value="ALL">All Sessions</option>
            {sessions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select value={streamFilter} onChange={(e) => setStreamFilter(e.target.value as typeof streamFilter)} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle">
            <option value="ALL">All +2 Streams</option>
            <option value="SCIENCE">Science</option><option value="COMMERCE">Commerce</option><option value="ARTS">Arts</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle">
            <option value="ALL">All Statuses</option>
            {['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ELIGIBLE', 'OFFER_SENT', 'OFFER_ACCEPTED', 'CONFIRMED', 'REJECTED'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-ink-muted">
          <span>Source Filter:</span>
          {['ALL', 'PORTAL', 'ENQUIRY_CONVERSION', 'OFFLINE_DESK'].map((src) => (
            <button
              key={src}
              onClick={() => setSourceFilter(src)}
              className={`px-2 py-0.5 rounded font-bold ${sourceFilter === src ? 'bg-teal-700 text-white' : 'bg-surface-subtle text-ink-secondary'}`}
            >
              {src}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-surface-card border border-line rounded-3xl overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase font-bold text-[11px]">
                <th className="py-3 px-4">Application No</th>
                <th className="py-3 px-4">Student & Contact</th>
                <th className="py-3 px-4">Stream & Quota</th>
                <th className="py-3 px-4">Form Ver</th>
                <th className="py-3 px-4">Hostel</th>
                <th className="py-3 px-4">Status / IDs</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((app) => (
                <tr key={app.id} className="hover:bg-surface-subtle/60">
                  <td className="py-3 px-4 font-mono font-bold text-teal-700">{app.applicationNo}</td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-ink-primary">{app.fullName}</div>
                    <div className="text-[11px] text-ink-muted">{app.primaryPhone} • {app.category} • {app.gender}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold">+2 {app.firstChoiceStream}</div>
                    <div className="text-[11px] text-ink-muted">{app.academicRecords[0]?.percentage ?? 0}% • {app.quota}</div>
                  </td>
                  <td className="py-3 px-4 font-mono">v{app.formVersionNumber}</td>
                  <td className="py-3 px-4">{app.hostelRequired ? 'Residential' : 'Day-Scholar'}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      app.status === 'CONFIRMED' ? 'bg-emerald-50 text-emerald-700' :
                      app.status === 'OFFER_ACCEPTED' ? 'bg-teal-50 text-teal-700' :
                      app.status === 'REJECTED' || app.status === 'INELIGIBLE' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {app.status}
                    </span>
                    {app.admissionNo && <div className="text-[10px] font-mono text-emerald-700 mt-0.5">{app.admissionNo}</div>}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => {
                        setShowRestrictedMedical(false);
                        setSelectedApp(app);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-line bg-white font-bold text-teal-700 inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface-card border border-line rounded-3xl p-6 w-full max-w-3xl space-y-4 text-xs shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-line pb-3">
              <div>
                <h3 className="text-lg font-bold text-ink-primary">{selectedApp.fullName} — {selectedApp.applicationNo}</h3>
                <p className="text-ink-muted">
                  Preserved Submission Snapshot: <strong>Form v{selectedApp.formVersionNumber}</strong> ({selectedApp.formSnapshot.length} custom schema fields)
                </p>
              </div>
              <button onClick={() => setSelectedApp(null)}><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-surface-subtle border border-line space-y-1">
                <div className="font-bold text-ink-primary">Identity & Contact</div>
                <div>DOB: {selectedApp.dateOfBirth} • Blood: {selectedApp.bloodGroup} • Category: {selectedApp.category}</div>
                <div>Phone: {selectedApp.primaryPhone} • Email: {selectedApp.email}</div>
                <div>Address: {selectedApp.currentAddress}, {selectedApp.district}, {selectedApp.state} - {selectedApp.pinCode}</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-surface-subtle border border-line space-y-1">
                <div className="font-bold text-ink-primary">Guardian & Academics</div>
                <div>Primary Guardian ({selectedApp.primaryGuardianType}): {selectedApp.father.name || selectedApp.mother.name || selectedApp.guardian.name}</div>
                <div>Board: {selectedApp.academicRecords[0]?.board} ({selectedApp.academicRecords[0]?.percentage}%)</div>
                <div>Subjects: {selectedApp.selectedSubjects.join(', ')}</div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-900 inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> Sensitive Medical & Hostel Safety Data
                </span>
                <button onClick={() => setShowRestrictedMedical(!showRestrictedMedical)} className="font-bold text-amber-800 underline">
                  {showRestrictedMedical ? 'Mask Sensitive Info' : 'Authorize Warden / Admin View'}
                </button>
              </div>
              {showRestrictedMedical && (
                <div className="text-ink-primary">
                  Hostel: {selectedApp.hostelRequired ? `${selectedApp.preferredHostel} (${selectedApp.roomTypePref}, ${selectedApp.foodPref})` : 'Day Scholar'} • Allergies: {selectedApp.knownAllergies} • Conditions: {selectedApp.medicalConditions} • Special Needs: {selectedApp.specialAssistance}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function DocumentVerificationView() {
  const { applications, verifyDocument, uploadApplicationDocument } = useCollegeAdmissionsStore();
  const [selectedAppId, setSelectedAppId] = useState(applications[0]?.id ?? '');
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});

  const app = applications.find((a) => a.id === selectedAppId) ?? applications[0];

  const handleAction = (docKey: string, status: DocStatus) => {
    if (!app) return;
    const remark = remarksMap[docKey]?.trim() || (status === 'VERIFIED' ? 'Original verified' : 'Blurry scan — please re-upload clear copy');
    verifyDocument(app.id, docKey, status, 'Ms. Anjali Das (Doc Verification Officer)', remark);
  };

  return (
    <div className="space-y-5">
      <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-teal-700" />
            <span>Document Verification Officer Console</span>
          </h2>
          <p className="text-ink-muted">Review uploads, log rejection/re-upload alerts, and track verification audit history.</p>
        </div>
        <select
          value={app?.id}
          onChange={(e) => setSelectedAppId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold"
        >
          {applications.map((a) => (
            <option key={a.id} value={a.id}>{a.applicationNo} — {a.fullName}</option>
          ))}
        </select>
      </div>

      {app && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {app.documents.map((doc) => (
            <div key={doc.id} className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-ink-primary">{doc.label}{doc.mandatory ? ' *' : ''}</div>
                  <div className="text-[11px] text-ink-muted">
                    {doc.fileName ? `${doc.fileName} (${doc.fileSizeMb ?? 1.2} MB)` : 'No file uploaded yet'}
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  doc.status === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700' :
                  doc.status === 'REJECTED' || doc.status === 'REUPLOAD_REQUIRED' ? 'bg-red-50 text-red-700' :
                  doc.status === 'UPLOADED' ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'
                }`}>
                  {doc.status}
                </span>
              </div>

              <input
                value={remarksMap[doc.docKey] ?? ''}
                onChange={(e) => setRemarksMap((p) => ({ ...p, [doc.docKey]: e.target.value }))}
                placeholder="Verification remarks / rejection reason..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle"
              />

              <div className="flex flex-wrap gap-1.5">
                {!doc.fileName && (
                  <button
                    onClick={() => uploadApplicationDocument(app.id, doc.docKey, `${doc.docKey}.pdf`, 'PDF', 1.1)}
                    className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-bold inline-flex items-center gap-1"
                  >
                    <Upload className="w-3 h-3" /> Sim Upload
                  </button>
                )}
                <button
                  onClick={() => handleAction(doc.docKey, 'VERIFIED')}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3 h-3" /> Verify
                </button>
                <button
                  onClick={() => handleAction(doc.docKey, 'REUPLOAD_REQUIRED')}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-white font-bold"
                >
                  Request Re-upload
                </button>
                <button
                  onClick={() => handleAction(doc.docKey, 'REJECTED')}
                  className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white font-bold inline-flex items-center gap-1"
                >
                  <XCircle className="w-3 h-3" /> Reject
                </button>
              </div>

              {doc.history.length > 0 && (
                <div className="pt-1 border-t border-line text-[10px] text-ink-muted">
                  Latest: {doc.history[0].status} by {doc.history[0].by} — {doc.history[0].note}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
