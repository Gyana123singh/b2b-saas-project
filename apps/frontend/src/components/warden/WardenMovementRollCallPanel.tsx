'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  hasWardenPermission,
  type HostelSession,
  type MovementStatus,
  type RollCallStudentStatus,
  useWebCampusStore,
} from '@/store/campus-store';

interface Props {
  selectedBuildingId: string;
  initialSubTab?: 'MOVEMENT' | 'LEAVE_QR' | 'ROLL_CALL';
}

const LEAVE_TYPES = [
  'ONE_DAY',
  'MULTI_DAY',
  'EMERGENCY',
  'MEDICAL',
  'HOME_VISIT',
  'SPECIAL_PERMISSION',
  'WEEKEND',
  'HOLIDAY',
  'LATE_RETURN_EXTENSION',
  'PARENT_PICKUP',
  'AUTHORIZED_GUARDIAN_PICKUP',
];

const ROLL_CALL_STATUSES: { value: RollCallStudentStatus; label: string }[] = [
  { value: 'PRESENT', label: 'Present' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'APPROVED_LEAVE', label: 'Approved Leave' },
  { value: 'MEDICAL_LEAVE', label: 'Medical Leave' },
  { value: 'OUTSIDE_CAMPUS', label: 'Outside Campus' },
  { value: 'NOT_VERIFIED', label: 'Not Verified' },
  { value: 'LATE_ARRIVAL', label: 'Late Arrival' },
];

export default function WardenMovementRollCallPanel({ selectedBuildingId, initialSubTab = 'MOVEMENT' }: Props) {
  const {
    students,
    buildings,
    leaveRequests,
    gatePasses,
    movements,
    rollCallLogs,
    activeWardenRole,
    activeWardenActor,
    wardenRolePermissions,
    deviceSyncStatus,
    lastSyncedAt,
    syncDevices,
    wardenApproveLeave,
    wardenRejectLeave,
    requestLeaveInfo,
    forwardToChiefWarden,
    escalateLeave,
    extendGatePassReturn,
    revokeGatePass,
    confirmGateExit,
    confirmGateReturn,
    manualCorrectMovement,
    submitLeaveRequest,
    saveRollCall,
    verifyRollCallLog,
  } = useWebCampusStore();

  const [subTab, setSubTab] = useState<'MOVEMENT' | 'LEAVE_QR' | 'ROLL_CALL'>(initialSubTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [movementFilter, setMovementFilter] = useState<'ALL' | 'INSIDE' | 'OUTSIDE' | 'OVERDUE'>('ALL');
  const [feedbackBanner, setFeedbackBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Manual correction modal/inline state
  const [correctingStudentId, setCorrectingStudentId] = useState<string | null>(null);
  const [correctionStatus, setCorrectionStatus] = useState<MovementStatus>('INSIDE_CAMPUS');
  const [correctionReason, setCorrectionReason] = useState('');

  // QR security state
  const [revokeTargetId, setRevokeTargetId] = useState<string | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [extendTargetId, setExtendTargetId] = useState<string | null>(null);
  const [extendDate, setExtendDate] = useState('2026-12-02');
  const [extendReason, setExtendReason] = useState('Train delay confirmed by parent');
  const [expandedAuditPassId, setExpandedAuditPassId] = useState<string | null>(null);

  // Quick Warden Leave / Pickup form
  const [showNewOuting, setShowNewOuting] = useState(false);
  const [newOutingStudentId, setNewOutingStudentId] = useState(students[0]?.id || 'cstu-1');
  const [newOutingType, setNewOutingType] = useState('ONE_DAY');
  const [newOutingDest, setNewOutingDest] = useState('Pune City Center');
  const [newOutingReason, setNewOutingReason] = useState('Family appointment');
  const [pickupName, setPickupName] = useState('');

  // Roll Call state
  const [rcBuildingId, setRcBuildingId] = useState(selectedBuildingId !== 'ALL' ? selectedBuildingId : buildings[0]?.id || 'hb-1');
  const [rcSession, setRcSession] = useState<HostelSession>('NIGHT');
  const [entryOverrides, setEntryOverrides] = useState<Record<string, RollCallStudentStatus>>({});

  const hostellers = useMemo(
    () =>
      students.filter(
        (s) => s.isHosteller && (selectedBuildingId === 'ALL' || s.buildingId === selectedBuildingId),
      ),
    [students, selectedBuildingId],
  );

  const overduePassStudentIds = useMemo(
    () => new Set(gatePasses.filter((g) => g.isOverdue && g.status === 'USED' && !g.returnTime).map((g) => g.studentId)),
    [gatePasses],
  );

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return hostellers
      .filter((s) => {
        if (movementFilter === 'INSIDE' && s.movementStatus !== 'INSIDE_CAMPUS' && s.movementStatus !== 'RETURNED') return false;
        if (movementFilter === 'OUTSIDE' && s.movementStatus !== 'OUTSIDE_CAMPUS' && s.movementStatus !== 'ON_LEAVE') return false;
        if (movementFilter === 'OVERDUE' && !overduePassStudentIds.has(s.id)) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.rollNo.toLowerCase().includes(q) ||
          (s.roomNumber || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 24);
  }, [hostellers, movementFilter, overduePassStudentIds, searchTerm]);

  const canManualCorrect = hasWardenPermission(activeWardenRole, 'MANUAL_MOVEMENT_CORRECTION', wardenRolePermissions);
  const canApproveOuting = hasWardenPermission(activeWardenRole, 'APPROVE_OUTING', wardenRolePermissions);
  const canRevokeQr = hasWardenPermission(activeWardenRole, 'REVOKE_QR', wardenRolePermissions);

  const repeatedAbsentMap = useMemo(() => {
    const counts: Record<string, { name: string; rollNo: string; count: number }> = {};
    rollCallLogs.forEach((log) => {
      (log.entries || []).forEach((e) => {
        if (e.status === 'ABSENT') {
          counts[e.studentId] = {
            name: e.studentName,
            rollNo: e.rollNo,
            count: (counts[e.studentId]?.count || 0) + 1,
          };
        }
      });
    });
    return Object.entries(counts)
      .filter(([, v]) => v.count >= 2)
      .map(([id, v]) => ({ id, ...v }));
  }, [rollCallLogs]);

  const rcBlockStudents = useMemo(
    () => students.filter((s) => s.isHosteller && s.buildingId === rcBuildingId).slice(0, 12),
    [students, rcBuildingId],
  );

  const getRcStatus = (stuId: string, currentMovement: MovementStatus): RollCallStudentStatus => {
    if (entryOverrides[stuId]) return entryOverrides[stuId];
    if (currentMovement === 'OUTSIDE_CAMPUS' || currentMovement === 'ON_LEAVE') return 'OUTSIDE_CAMPUS';
    return 'PRESENT';
  };

  const handleSaveRollCall = () => {
    const b = buildings.find((x) => x.id === rcBuildingId);
    if (!b) return;
    const entries = rcBlockStudents.map((s) => ({
      studentId: s.id,
      studentName: s.name,
      rollNo: s.rollNo,
      roomNumber: s.roomNumber || '-',
      status: getRcStatus(s.id, s.movementStatus),
    }));
    const present = entries.filter((e) => e.status === 'PRESENT').length;
    const absent = entries.filter((e) => e.status === 'ABSENT').length;
    const onLeave = entries.filter((e) => e.status === 'APPROVED_LEAVE').length;
    const late = entries.filter((e) => e.status === 'LATE_ARRIVAL').length;
    const med = entries.filter((e) => e.status === 'MEDICAL_LEAVE').length;
    const outside = entries.filter((e) => e.status === 'OUTSIDE_CAMPUS').length;
    const notVer = entries.filter((e) => e.status === 'NOT_VERIFIED').length;

    saveRollCall({
      date: new Date().toISOString().slice(0, 10),
      session: rcSession,
      buildingId: b.id,
      buildingName: b.name,
      totalStudents: entries.length,
      presentCount: present,
      absentCount: absent,
      onLeaveCount: onLeave,
      lateArrivalCount: late,
      medicalLeaveCount: med,
      outsideCampusCount: outside,
      notVerifiedCount: notVer,
      markedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      entries,
    });
    setFeedbackBanner({ type: 'ok', text: `${rcSession} roll call saved for ${b.name} (${present}/${entries.length} present).` });
  };

  const handleManualCorrectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctingStudentId) return;
    const res = manualCorrectMovement(correctingStudentId, correctionStatus, correctionReason, activeWardenActor, activeWardenRole);
    if (!res.ok) {
      setFeedbackBanner({ type: 'err', text: `Manual correction denied: ${res.reason}` });
    } else {
      setFeedbackBanner({ type: 'ok', text: `Movement corrected to ${correctionStatus} with logged authorization.` });
      setCorrectingStudentId(null);
      setCorrectionReason('');
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-surface-subtle p-1 rounded-xl border border-line gap-1">
          {[
            { id: 'MOVEMENT', label: 'Movement & Overdue Returns' },
            { id: 'LEAVE_QR', label: 'Outing Approvals & QR Guard' },
            { id: 'ROLL_CALL', label: 'Hostel Roll Call & Absences' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as 'MOVEMENT' | 'LEAVE_QR' | 'ROLL_CALL')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                subTab === t.id ? 'bg-surface-card text-ink-primary shadow-sm border border-line' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold border ${
            deviceSyncStatus === 'ONLINE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Gate Scanners {deviceSyncStatus} • Synced {lastSyncedAt}
          </span>
          <button
            onClick={() => {
              syncDevices();
              setFeedbackBanner({ type: 'ok', text: 'Gate scanners & biometric turnstiles synchronized.' });
            }}
            className="px-2.5 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-secondary inline-flex items-center gap-1 font-medium"
          >
            <RefreshCw className="w-3 h-3" />
            Sync
          </button>
        </div>
      </div>

      {feedbackBanner && (
        <div className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
          feedbackBanner.type === 'ok'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          <span>{feedbackBanner.text}</span>
          <button onClick={() => setFeedbackBanner(null)} className="underline ml-3">Dismiss</button>
        </div>
      )}

      {/* SUBTAB 1: MOVEMENT MONITORING */}
      {subTab === 'MOVEMENT' && (
        <div className="space-y-4">
          <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-3.5 text-xs text-blue-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <strong>Gate Truth Separation Enforced:</strong> Generating an approved QR pass never marks a student as physically outside campus. Campus status shifts to <code className="font-mono">OUTSIDE_CAMPUS</code> only after physical Main Gate exit scan or an authorized Warden manual correction.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search resident name, roll number, or room..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary outline-none focus:border-primary"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(['ALL', 'INSIDE', 'OUTSIDE', 'OVERDUE'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setMovementFilter(f)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    movementFilter === f
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-surface-card text-ink-secondary border-line hover:bg-surface-subtle'
                  }`}
                >
                  {f === 'OVERDUE' ? `Overdue (${overduePassStudentIds.size})` : f}
                </button>
              ))}
            </div>
          </div>

          {correctingStudentId && (
            <form onSubmit={handleManualCorrectionSubmit} className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                  Authorized Manual Movement Correction ({activeWardenRole})
                </h4>
                <button type="button" onClick={() => setCorrectingStudentId(null)} className="text-xs text-amber-800 underline">Cancel</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <select
                  value={correctionStatus}
                  onChange={(e) => setCorrectionStatus(e.target.value as MovementStatus)}
                  className="px-3 py-2 text-xs rounded-xl border border-amber-300 bg-white text-ink-primary"
                >
                  <option value="INSIDE_CAMPUS">Mark INSIDE CAMPUS</option>
                  <option value="OUTSIDE_CAMPUS">Mark OUTSIDE CAMPUS</option>
                  <option value="ON_LEAVE">Mark ON LEAVE</option>
                  <option value="RETURNED">Mark RETURNED</option>
                </select>
                <input
                  required
                  value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)}
                  placeholder="Mandatory audit reason (e.g. Gate RFID missed return scan)"
                  className="md:col-span-2 px-3 py-2 text-xs rounded-xl border border-amber-300 bg-white text-ink-primary"
                />
              </div>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-semibold">
                Save Audited Correction
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredStudents.map((s) => {
              const isOverdue = overduePassStudentIds.has(s.id);
              return (
                <div key={s.id} className={`rounded-2xl p-4 border shadow-card flex flex-col justify-between gap-2.5 ${
                  isOverdue ? 'bg-red-50/40 border-red-200' : 'bg-surface-card border-line'
                }`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-ink-primary">{s.name}</div>
                      <div className="text-[11px] text-ink-muted">{s.rollNo} • {s.buildingName} Rm {s.roomNumber}</div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isOverdue
                        ? 'bg-red-100 text-red-700'
                        : s.movementStatus === 'OUTSIDE_CAMPUS'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      {isOverdue ? 'OVERDUE RETURN' : s.movementStatus.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-line/60">
                    <span className="text-[11px] text-ink-muted">Parent: {s.parentPhone}</span>
                    <button
                      disabled={!canManualCorrect}
                      onClick={() => setCorrectingStudentId(s.id)}
                      className="text-[11px] font-semibold text-primary hover:underline disabled:opacity-40"
                    >
                      Manual Correct
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Movement Verification History */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider">Recent Gate Movement & Audit History ({movements.length})</h4>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {movements.slice(0, 10).map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 text-xs py-2 border-b border-line/60 last:border-b-0">
                  <div>
                    <span className="font-semibold text-ink-primary">{m.studentName}</span>
                    <span className="text-ink-muted ml-2">({m.rollNo})</span>
                    {m.reason && <span className="ml-2 text-amber-700 font-medium">— {m.reason}</span>}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-ink-secondary">
                    <span className={`px-2 py-0.5 rounded-full font-semibold ${
                      m.movementType === 'EXIT' ? 'bg-amber-50 text-amber-700' : m.movementType === 'MANUAL_CORRECTION' ? 'bg-purple-50 text-purple-700' : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      {m.movementType}
                    </span>
                    <span>{m.timestamp}</span>
                    <span className="text-ink-muted">by {m.verifiedBy}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: OUTING APPROVALS & QR SECURITY */}
      {subTab === 'LEAVE_QR' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink-primary">Outing & Leave Requests ({leaveRequests.length})</h3>
            <button
              onClick={() => setShowNewOuting((v) => !v)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              {showNewOuting ? 'Close Form' : '+ Issue Special / Pickup Outing'}
            </button>
          </div>

          {showNewOuting && (
            <div className="bg-surface-subtle border border-line rounded-2xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
              <select
                value={newOutingStudentId}
                onChange={(e) => setNewOutingStudentId(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-card text-ink-primary"
              >
                {hostellers.slice(0, 30).map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.rollNo})</option>
                ))}
              </select>
              <select
                value={newOutingType}
                onChange={(e) => setNewOutingType(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-card text-ink-primary"
              >
                {LEAVE_TYPES.map((lt) => (
                  <option key={lt} value={lt}>{lt.replace(/_/g, ' ')}</option>
                ))}
              </select>
              <input
                value={newOutingDest}
                onChange={(e) => setNewOutingDest(e.target.value)}
                placeholder="Destination"
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-card text-ink-primary"
              />
              <input
                value={newOutingReason}
                onChange={(e) => setNewOutingReason(e.target.value)}
                placeholder="Reason / Justification"
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-card text-ink-primary"
              />
              <input
                value={pickupName}
                onChange={(e) => setPickupName(e.target.value)}
                placeholder="Authorized Parent/Guardian Pickup (optional)"
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-card text-ink-primary"
              />
              <button
                onClick={() => {
                  const st = students.find((x) => x.id === newOutingStudentId);
                  if (!st) return;
                  submitLeaveRequest({
                    studentId: st.id,
                    studentName: st.name,
                    rollNo: st.rollNo,
                    roomNumber: st.roomNumber || '101',
                    buildingName: st.buildingName || 'Vivekananda Hostel',
                    parentName: st.parentName,
                    parentPhone: st.parentPhone,
                    leaveType: newOutingType,
                    reason: newOutingReason,
                    fromDate: '2026-11-28',
                    toDate: '2026-11-29',
                    destination: newOutingDest,
                    pickupPersonName: pickupName || undefined,
                  });
                  setShowNewOuting(false);
                  setPickupName('');
                  setFeedbackBanner({ type: 'ok', text: `Outing application logged for ${st.name}.` });
                }}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
              >
                Log Outing Request
              </button>
            </div>
          )}

          <div className="space-y-3">
            {leaveRequests.map((l) => (
              <div key={l.id} className="bg-surface-card border border-line rounded-2xl p-4 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-ink-primary">{l.studentName} • {l.leaveType.replace(/_/g, ' ')}</div>
                    <div className="text-xs text-ink-muted">
                      {l.rollNo} • {l.buildingName} Rm {l.roomNumber} • {l.fromDate} → {l.toDate} • Dest: {l.destination}
                    </div>
                    {l.pickupPersonName && (
                      <div className="text-xs text-indigo-700 font-semibold mt-0.5">Authorized Pickup: {l.pickupPersonName}</div>
                    )}
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    l.status === 'WARDEN_APPROVED'
                      ? 'bg-emerald-50 text-emerald-700'
                      : l.status === 'WARDEN_REJECTED' || l.status === 'PARENT_REJECTED'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-amber-50 text-amber-800'
                  }`}>
                    {l.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="text-xs text-ink-secondary">
                  Reason: {l.reason} {l.infoRequestNote && <span className="text-indigo-700 ml-2">(Info Requested: {l.infoRequestNote})</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {canApproveOuting && l.status !== 'WARDEN_APPROVED' && l.status !== 'WARDEN_REJECTED' && (
                    <>
                      <button
                        onClick={() => {
                          wardenApproveLeave(l.id, `Approved by ${activeWardenActor}`);
                          setFeedbackBanner({ type: 'ok', text: `Approved & generated single-use QR Gate Pass for ${l.studentName}.` });
                        }}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Issue QR
                      </button>
                      <button
                        onClick={() => wardenRejectLeave(l.id, `Rejected by ${activeWardenActor}`)}
                        className="px-3 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                      <button
                        onClick={() => requestLeaveInfo(l.id, 'Verify return travel ticket & parent consent call', activeWardenActor)}
                        className="px-3 py-1 rounded-lg bg-surface-subtle border border-line text-ink-primary text-xs font-semibold"
                      >
                        Request Info
                      </button>
                      <button
                        onClick={() => forwardToChiefWarden(l.id, 'Forwarded for Chief Warden sign-off', activeWardenActor)}
                        className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold"
                      >
                        Forward Chief
                      </button>
                      <button
                        onClick={() => escalateLeave(l.id, 'Urgent guardian verification required', activeWardenActor)}
                        className="px-3 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold"
                      >
                        Escalate
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* QR Gate Passes & Anti-Replay Verification Desk */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Active & Verified QR Gate Passes ({gatePasses.length})</h3>
            {gatePasses.map((gp) => (
              <div key={gp.id} className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-primary" />
                      <span className="text-sm font-bold text-ink-primary">{gp.studentName}</span>
                      <span className="text-xs font-mono bg-surface-subtle px-2 py-0.5 rounded border border-line">{gp.qrData}</span>
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {gp.rollNo} • {gp.buildingName} Rm {gp.roomNumber} • Valid: {gp.validFrom} → {gp.validUntil} • Scans: {gp.scanCount || 0} • {gp.singleUse !== false ? 'Single-Use Protected' : 'Multi-Use'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {gp.isOverdue && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-red-700">OVERDUE RETURN</span>
                    )}
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      gp.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700'
                        : gp.status === 'REVOKED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {gp.status}
                    </span>
                  </div>
                </div>

                {revokeTargetId === gp.id && (
                  <div className="flex flex-wrap items-center gap-2 bg-red-50 p-3 rounded-xl border border-red-200">
                    <input
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      placeholder="Mandatory revocation reason..."
                      className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-red-300 bg-white"
                    />
                    <button
                      onClick={() => {
                        const r = revokeGatePass(gp.id, revokeReason || 'Warden revoked gate exit privilege', activeWardenActor);
                        setFeedbackBanner(r.ok ? { type: 'ok', text: `QR Pass ${gp.qrData} revoked.` } : { type: 'err', text: `Cannot revoke: ${r.reason}` });
                        setRevokeTargetId(null);
                        setRevokeReason('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold"
                    >
                      Confirm Revoke
                    </button>
                    <button onClick={() => setRevokeTargetId(null)} className="text-xs text-red-700 underline">Cancel</button>
                  </div>
                )}

                {extendTargetId === gp.id && (
                  <div className="flex flex-wrap items-center gap-2 bg-amber-50 p-3 rounded-xl border border-amber-200">
                    <input type="date" value={extendDate} onChange={(e) => setExtendDate(e.target.value)} className="px-2 py-1 text-xs rounded border border-amber-300 bg-white" />
                    <input value={extendReason} onChange={(e) => setExtendReason(e.target.value)} className="flex-1 px-2 py-1 text-xs rounded border border-amber-300 bg-white" />
                    <button
                      onClick={() => {
                        extendGatePassReturn(gp.id, extendDate, extendReason, activeWardenActor);
                        setExtendTargetId(null);
                        setFeedbackBanner({ type: 'ok', text: `Extended return deadline to ${extendDate}.` });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-semibold"
                    >
                      Apply Extension
                    </button>
                    <button onClick={() => setExtendTargetId(null)} className="text-xs text-amber-800 underline">Cancel</button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      const res = confirmGateExit(gp.id, 'Gate Watchman Desk');
                      setFeedbackBanner(
                        res.ok
                          ? { type: 'ok', text: `Exit verified for ${gp.studentName}. Status is now OUTSIDE_CAMPUS.` }
                          : { type: 'err', text: `Gate Scan Blocked: ${res.reason} (Security Alert logged).` },
                      );
                    }}
                    className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                  >
                    {gp.status === 'USED' ? 'Test Duplicate QR Scan' : 'Verify Gate Exit Scan'}
                  </button>
                  {gp.status === 'USED' && !gp.returnTime && (
                    <button
                      onClick={() => {
                        const res = confirmGateReturn(gp.id, 'Gate Watchman Desk');
                        if (res.ok) setFeedbackBanner({ type: 'ok', text: `${gp.studentName} marked RETURNED inside campus.` });
                      }}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Confirm Gate Return
                    </button>
                  )}
                  <button
                    onClick={() => setExtendTargetId(gp.id)}
                    className="px-3 py-1 rounded-lg border border-line bg-surface-subtle text-xs font-semibold text-ink-primary inline-flex items-center gap-1"
                  >
                    <Clock className="w-3 h-3" /> Extend Return
                  </button>
                  {canRevokeQr && gp.status !== 'REVOKED' && (
                    <button
                      onClick={() => setRevokeTargetId(gp.id)}
                      className="px-3 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Lock className="w-3 h-3" /> Revoke QR
                    </button>
                  )}
                  <button
                    onClick={() => setExpandedAuditPassId(expandedAuditPassId === gp.id ? null : gp.id)}
                    className="text-xs font-semibold text-primary hover:underline ml-auto"
                  >
                    {expandedAuditPassId === gp.id ? 'Hide Audit' : `Verification History (${gp.verificationAudit?.length || 0})`}
                  </button>
                </div>

                {expandedAuditPassId === gp.id && (
                  <div className="bg-surface-subtle rounded-xl p-3 space-y-1.5 border border-line text-[11px]">
                    {(gp.verificationAudit || []).map((a, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-ink-muted">{a.timestamp}</span>
                        <span className="font-bold text-ink-primary">{a.action}</span>
                        <span className="text-ink-secondary flex-1">{a.note}</span>
                        <span className="text-ink-muted">{a.verifiedBy}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: HOSTEL ROLL CALL */}
      {subTab === 'ROLL_CALL' && (
        <div className="space-y-4">
          {repeatedAbsentMap.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <strong>Repeated Absence Watch ({repeatedAbsentMap.length} flagged):</strong>{' '}
                  {repeatedAbsentMap.map((x) => `${x.name} (${x.rollNo}: ${x.count}x)`).join(', ')} — Follow up physically; do not assume unsafe until verified.
                </div>
              </div>
            </div>
          )}

          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={rcBuildingId}
                  onChange={(e) => setRcBuildingId(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary"
                >
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
                {(['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT', 'EMERGENCY'] as HostelSession[]).map((sess) => (
                  <button
                    key={sess}
                    onClick={() => setRcSession(sess)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                      rcSession === sess ? 'bg-slate-900 text-white border-slate-900' : 'bg-surface-subtle text-ink-secondary border-line'
                    }`}
                  >
                    {sess}
                  </button>
                ))}
              </div>
              <button
                onClick={handleSaveRollCall}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ClipboardCheck className="w-4 h-4" /> Save {rcSession} Roll Call
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {rcBlockStudents.map((stu) => {
                const status = getRcStatus(stu.id, stu.movementStatus);
                return (
                  <div key={stu.id} className="flex items-center justify-between gap-2 p-3 rounded-xl border border-line bg-surface-subtle">
                    <div>
                      <div className="text-xs font-bold text-ink-primary">{stu.name}</div>
                      <div className="text-[11px] text-ink-muted">{stu.rollNo} • Rm {stu.roomNumber}</div>
                    </div>
                    <select
                      value={status}
                      onChange={(e) => setEntryOverrides((prev) => ({ ...prev, [stu.id]: e.target.value as RollCallStudentStatus }))}
                      className="px-2.5 py-1 text-xs rounded-lg border border-line bg-surface-card text-ink-primary font-semibold"
                    >
                      {ROLL_CALL_STATUSES.map((stOpt) => (
                        <option key={stOpt.value} value={stOpt.value}>{stOpt.label}</option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-2.5">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider">Submitted Roll Call Registers ({rollCallLogs.length})</h4>
            {rollCallLogs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-line bg-surface-subtle text-xs">
                <div>
                  <span className="font-bold text-ink-primary">{log.buildingName} — {log.session} Roll Call</span>
                  <div className="text-[11px] text-ink-muted">
                    {log.date} at {log.markedAt} • Present: {log.presentCount} • Absent: {log.absentCount} • Leave: {log.onLeaveCount}
                    {typeof log.lateArrivalCount === 'number' ? ` • Late: ${log.lateArrivalCount}` : ''}
                  </div>
                </div>
                {log.wardenVerifiedBy ? (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold inline-flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5" /> Verified by {log.wardenVerifiedBy}
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      verifyRollCallLog(log.id, activeWardenActor);
                      setFeedbackBanner({ type: 'ok', text: `Roll call log ${log.id} physically verified.` });
                    }}
                    className="px-3 py-1 rounded-lg bg-primary text-white font-semibold"
                  >
                    Verify Register
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
