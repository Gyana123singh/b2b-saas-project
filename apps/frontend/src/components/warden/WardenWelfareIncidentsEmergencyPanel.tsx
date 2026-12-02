'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  EyeOff,
  FileWarning,
  Flame,
  HeartHandshake,
  Lock,
  ShieldAlert,
  UserX,
} from 'lucide-react';
import {
  hasWardenPermission,
  type HostelIncident,
  type IncidentStatus,
  type IncidentType,
  useWebCampusStore,
  type WelfareReferralType,
} from '@/store/campus-store';

interface Props {
  selectedBuildingId: string;
}

const INCIDENT_TYPES: IncidentType[] = [
  'DAMAGE_TO_PROPERTY',
  'CURFEW_VIOLATION',
  'UNAUTHORIZED_GUEST',
  'RAGGING',
  'BULLYING',
  'FIGHTING',
  'PROHIBITED_ITEM',
  'NOISE_DISRUPTION',
  'THEFT',
  'SECURITY_BREACH',
  'MEDICAL_EMERGENCY',
  'SAFETY_INCIDENT',
];

const INCIDENT_STAGES: IncidentStatus[] = [
  'REPORTED',
  'UNDER_REVIEW',
  'ASSIGNED',
  'INVESTIGATION',
  'ACTION_REQUIRED',
  'RESOLVED',
  'CLOSED',
];

export default function WardenWelfareIncidentsEmergencyPanel({ selectedBuildingId }: Props) {
  const {
    buildings,
    students,
    welfareCases,
    incidents,
    blacklistedVisitors,
    drills,
    activeWardenRole,
    activeWardenActor,
    wardenRolePermissions,
    addWelfareCase,
    updateWelfareCase,
    reportIncident,
    advanceIncident,
    escalateIncident,
    addBlacklistedVisitor,
    removeBlacklistedVisitor,
    startEvacuationDrill,
    toggleDrillChecklistItem,
    completeEvacuationDrill,
    raiseAlert,
  } = useWebCampusStore();

  const [subTab, setSubTab] = useState<'WELFARE' | 'INCIDENTS' | 'EMERGENCY_VISITORS'>('INCIDENTS');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const canViewWelfareNotes = hasWardenPermission(activeWardenRole, 'VIEW_WELFARE_NOTES', wardenRolePermissions);

  // Welfare creation
  const [wfStudentId, setWfStudentId] = useState(students[0]?.id || 'cstu-1');
  const [wfType, setWfType] = useState<WelfareReferralType>('ACADEMIC_STRESS');
  const [wfRisk, setWfRisk] = useState<'LOW' | 'MODERATE' | 'HIGH'>('MODERATE');
  const [wfNotes, setWfNotes] = useState('');

  // Incident form
  const [incType, setIncType] = useState<IncidentType>('CURFEW_VIOLATION');
  const [incTitle, setIncTitle] = useState('');
  const [incRoom, setIncRoom] = useState('104');
  const [incBuildingId, setIncBuildingId] = useState(selectedBuildingId !== 'ALL' ? selectedBuildingId : buildings[0]?.id || 'hb-1');
  const [incAction, setIncAction] = useState('Floor warden contacted; student briefed.');

  // Blacklist visitor form
  const [blName, setBlName] = useState('');
  const [blPhone, setBlPhone] = useState('');
  const [blId, setBlId] = useState('');
  const [blReason, setBlReason] = useState('');

  // Drill form
  const [drillBuildingId, setDrillBuildingId] = useState(selectedBuildingId !== 'ALL' ? selectedBuildingId : buildings[0]?.id || 'hb-1');
  const [drillAssembly, setDrillAssembly] = useState('Main Athletics Quadrangle — North Lawn');

  const filteredIncidents = incidents.filter((i) => selectedBuildingId === 'ALL' || i.buildingId === selectedBuildingId);
  const filteredWelfare = welfareCases.filter((w) => selectedBuildingId === 'ALL' || w.buildingId === selectedBuildingId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-surface-subtle p-1 rounded-xl border border-line gap-1">
          {[
            { id: 'INCIDENTS', label: `Incidents & Discipline (${filteredIncidents.length})` },
            { id: 'WELFARE', label: `Welfare & Counselling (${filteredWelfare.length})` },
            { id: 'EMERGENCY_VISITORS', label: 'SOS, Drills & Visitor Watchlist' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                subTab === t.id ? 'bg-surface-card text-ink-primary shadow-sm border border-line' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
          banner.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="underline ml-3">Dismiss</button>
        </div>
      )}

      {/* INCIDENTS & DISCIPLINE */}
      {subTab === 'INCIDENTS' && (
        <div className="space-y-4">
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
              <FileWarning className="w-4 h-4 text-red-600" /> Log Hostel Incident / Disciplinary Event
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              <select
                value={incType}
                onChange={(e) => setIncType(e.target.value as IncidentType)}
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              >
                {INCIDENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                ))}
              </select>
              <input
                value={incTitle}
                onChange={(e) => setIncTitle(e.target.value)}
                placeholder="Incident summary title"
                className="md:col-span-2 px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              />
              <select
                value={incBuildingId}
                onChange={(e) => setIncBuildingId(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <button
                onClick={() => {
                  if (!incTitle.trim()) return;
                  const b = buildings.find((x) => x.id === incBuildingId);
                  reportIncident({
                    type: incType,
                    title: incTitle.trim(),
                    buildingId: incBuildingId,
                    buildingName: b?.name || 'Hostel Block',
                    roomNumber: incRoom,
                    reportedBy: activeWardenActor,
                    involvedStudents: ['Pending Verification'],
                    witnesses: ['Floor Monitor'],
                    severity: incType === 'RAGGING' || incType === 'MEDICAL_EMERGENCY' || incType === 'FIGHTING' ? 'CRITICAL' : 'HIGH',
                    assignedInvestigator: 'Chief Warden Desk',
                    immediateAction: incAction,
                  });
                  setIncTitle('');
                  setBanner({ type: 'ok', text: `Incident reported with full audit logging.` });
                }}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Report Incident
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {filteredIncidents.map((inc: HostelIncident) => (
              <div key={inc.id} className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-ink-primary">{inc.title}</span>
                      {inc.escalatedToChiefWarden && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">CHIEF WARDEN ESCALATED</span>
                      )}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {inc.type.replace(/_/g, ' ')} • {inc.buildingName} Rm {inc.roomNumber} • Involved: {inc.involvedStudents.join(', ')} • Witnesses: {inc.witnesses.join(', ')}
                    </div>
                    <div className="text-xs text-ink-secondary mt-1">Immediate Action: {inc.immediateAction}</div>
                  </div>
                  <select
                    value={inc.status}
                    onChange={(e) => {
                      advanceIncident(inc.id, e.target.value as IncidentStatus, `Moved to ${e.target.value}`, activeWardenActor);
                      setBanner({ type: 'ok', text: `Incident ${inc.id} advanced to ${e.target.value}.` });
                    }}
                    className="px-2.5 py-1 text-xs rounded-lg border border-line bg-surface-subtle font-bold text-ink-primary"
                  >
                    {INCIDENT_STAGES.map((st) => (
                      <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line/60">
                  <div className="text-[11px] text-ink-muted">
                    Latest Audit: {inc.auditTrail[inc.auditTrail.length - 1]?.action} ({inc.auditTrail[inc.auditTrail.length - 1]?.timestamp})
                  </div>
                  {!inc.escalatedToChiefWarden && (
                    <button
                      onClick={() => {
                        escalateIncident(inc.id, 'Escalated for Chief Warden committee inquiry', activeWardenActor);
                        setBanner({ type: 'ok', text: `Incident ${inc.id} escalated to Chief Warden.` });
                      }}
                      className="px-3 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold"
                    >
                      Escalate to Chief Warden
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONFIDENTIAL STUDENT WELFARE & COUNSELLING */}
      {subTab === 'WELFARE' && (
        <div className="space-y-4">
          <div className={`rounded-2xl p-4 border flex items-start gap-3 ${
            canViewWelfareNotes ? 'bg-indigo-50/70 border-indigo-200 text-indigo-950' : 'bg-slate-900 text-white border-slate-800'
          }`}>
            {canViewWelfareNotes ? <HeartHandshake className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" /> : <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />}
            <div className="text-xs">
              <strong>Confidential Welfare RBAC Protection ({activeWardenRole}):</strong>{' '}
              {canViewWelfareNotes
                ? 'Authorized Chief Warden / College Admin view unlocked. Confidential counselling case notes and action plans are visible and audited.'
                : 'Confidential counselling notes are STRICTLY MASKED for your active role. Only non-sensitive case counts and referral status are visible. Switch role to CHIEF_WARDEN to authorize access.'}
            </div>
          </div>

          {canViewWelfareNotes && (
            <div className="bg-surface-card border border-line rounded-2xl p-4 grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <select
                value={wfStudentId}
                onChange={(e) => setWfStudentId(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              >
                {students.slice(0, 30).map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.rollNo})</option>
                ))}
              </select>
              <select
                value={wfType}
                onChange={(e) => setWfType(e.target.value as WelfareReferralType)}
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              >
                <option value="ACADEMIC_STRESS">Academic Stress</option>
                <option value="HOMESICKNESS">Homesickness</option>
                <option value="MEDICAL_ATTENTION">Medical Attention</option>
                <option value="COUNSELLOR_REFERRAL">Counsellor Referral</option>
                <option value="ROOMMATE_CONFLICT">Roommate Conflict</option>
                <option value="FAMILY_SUPPORT">Family Support</option>
              </select>
              <input
                value={wfNotes}
                onChange={(e) => setWfNotes(e.target.value)}
                placeholder="Confidential counselling note"
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              />
              <button
                onClick={() => {
                  const st = students.find((x) => x.id === wfStudentId);
                  if (!st || !wfNotes.trim()) return;
                  const res = addWelfareCase({
                    studentId: st.id,
                    studentName: st.name,
                    rollNo: st.rollNo,
                    buildingId: st.buildingId || 'hb-1',
                    buildingName: st.buildingName || 'Vivekananda Hostel',
                    roomNumber: st.roomNumber || '101',
                    referralType: wfType,
                    riskLevel: wfRisk,
                    status: 'OPEN',
                    assignedCounsellor: 'Dr. Anjali Rao (Campus Counsellor)',
                    parentNotified: false,
                    confidentialNotes: wfNotes.trim(),
                    actionPlan: 'Scheduled initial private counselling session.',
                  });
                  setWfNotes('');
                  setBanner(res.ok ? { type: 'ok', text: 'Confidential welfare referral recorded.' } : { type: 'err', text: `Denied: ${res.reason}` });
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                + Refer to Counsellor
              </button>
            </div>
          )}

          <div className="space-y-3">
            {filteredWelfare.map((w) => (
              <div key={w.id} className="bg-surface-card border border-line rounded-2xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-ink-primary">
                      {canViewWelfareNotes ? `${w.studentName} (${w.rollNo})` : `Protected Resident Case #${w.id.toUpperCase()}`}
                    </div>
                    <div className="text-xs text-ink-muted">
                      {w.buildingName} • Referral: {w.referralType.replace(/_/g, ' ')} • Counsellor: {w.assignedCounsellor}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    {w.status} • Risk: {w.riskLevel}
                  </span>
                </div>

                {canViewWelfareNotes ? (
                  <div className="bg-surface-subtle rounded-xl p-3 border border-line text-xs space-y-1.5">
                    <div className="text-ink-primary"><strong>Confidential Note:</strong> {w.confidentialNotes}</div>
                    <div className="text-ink-secondary"><strong>Action Plan:</strong> {w.actionPlan}</div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => updateWelfareCase(w.id, { status: 'FOLLOW_UP' })}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold"
                      >
                        Mark Follow-Up
                      </button>
                      <button
                        onClick={() => updateWelfareCase(w.id, { parentNotified: !w.parentNotified })}
                        className="px-2.5 py-1 rounded-lg border border-line bg-white font-semibold"
                      >
                        Parent Informed: {w.parentNotified ? 'Yes' : 'No'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-surface-subtle rounded-xl p-3 border border-line text-xs text-ink-muted inline-flex items-center gap-2">
                    <EyeOff className="w-4 h-4 text-amber-600" />
                    [CONFIDENTIAL — Restricted to Chief Warden & Campus Counsellor]
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EMERGENCY DRILLS & VISITOR WATCHLIST */}
      {subTab === 'EMERGENCY_VISITORS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Emergency Drills & Evacuation */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-red-600" /> Emergency Drills & Evacuation Checklist
              </h4>
              <button
                onClick={() => {
                  raiseAlert('Hostel Emergency Roll Call Activated', 'Wardens initiated emergency physical sweep across campus blocks.', 'CRITICAL');
                  setBanner({ type: 'ok', text: 'Campus Emergency SOS broadcasted to all wardens & security.' });
                }}
                className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <BellRing className="w-3.5 h-3.5" /> Raise SOS
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={drillBuildingId}
                onChange={(e) => setDrillBuildingId(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <input
                value={drillAssembly}
                onChange={(e) => setDrillAssembly(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle"
              />
              <button
                onClick={() => {
                  startEvacuationDrill({ type: 'FIRE_DRILL', buildingId: drillBuildingId, assemblyPoint: drillAssembly });
                  setBanner({ type: 'ok', text: 'Emergency evacuation drill launched.' });
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                + Launch Fire Drill
              </button>
            </div>

            <div className="space-y-3">
              {drills.map((d) => (
                <div key={d.id} className="bg-surface-subtle border border-line rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-ink-primary">{d.type.replace(/_/g, ' ')} — {d.buildingName}</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      d.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {d.status} ({d.accountedCount}/{d.totalExpected})
                    </span>
                  </div>
                  <div className="text-[11px] text-ink-muted">Assembly Point: {d.assemblyPoint}</div>
                  <div className="space-y-1">
                    {d.checklist.map((item) => (
                      <label key={item.id} className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => toggleDrillChecklistItem(d.id, item.id)}
                          className="rounded border-line"
                        />
                        <span className={item.checked ? 'line-through text-ink-muted' : ''}>{item.label}</span>
                      </label>
                    ))}
                  </div>
                  {d.status === 'IN_PROGRESS' && (
                    <button
                      onClick={() => completeEvacuationDrill(d.id, d.totalExpected, 5)}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify 100% Evacuation Complete
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Blacklisted Visitors Watchlist */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-4">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
              <UserX className="w-4 h-4 text-red-600" /> Visitor Blacklist & Gate Entry Guard
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input value={blName} onChange={(e) => setBlName(e.target.value)} placeholder="Visitor full name" className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle" />
              <input value={blPhone} onChange={(e) => setBlPhone(e.target.value)} placeholder="Phone (+91 ...)" className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle" />
              <input value={blId} onChange={(e) => setBlId(e.target.value)} placeholder="ID / Aadhaar" className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle" />
              <input value={blReason} onChange={(e) => setBlReason(e.target.value)} placeholder="Blacklist reason" className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle" />
            </div>
            <button
              onClick={() => {
                if (!blName.trim() || !blPhone.trim()) return;
                addBlacklistedVisitor({
                  name: blName.trim(),
                  phone: blPhone.trim(),
                  idNumber: blId.trim() || 'UNVERIFIED',
                  reason: blReason.trim() || 'Warden restriction policy',
                  addedBy: activeWardenActor,
                });
                setBlName('');
                setBlPhone('');
                setBlId('');
                setBlReason('');
                setBanner({ type: 'ok', text: 'Visitor added to campus security blacklist.' });
              }}
              className="px-4 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold"
            >
              + Add to Blacklist
            </button>

            <div className="space-y-2">
              {blacklistedVisitors.map((bv) => (
                <div key={bv.id} className="p-3 rounded-xl bg-red-50/50 border border-red-200 flex items-start justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-red-900">{bv.name} • {bv.phone}</div>
                    <div className="text-[11px] text-red-700">ID: {bv.idNumber} — {bv.reason}</div>
                  </div>
                  <button
                    onClick={() => removeBlacklistedVisitor(bv.id)}
                    className="text-[11px] font-semibold text-red-700 underline shrink-0"
                  >
                    Lift Ban
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
