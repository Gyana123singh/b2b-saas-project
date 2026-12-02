'use client';

import React, { useMemo, useState } from 'react';
import {
  Bell,
  Download,
  Lock,
  Package,
  Printer,
  ShieldCheck,
  Users,
  Utensils,
} from 'lucide-react';
import {
  formatINR,
  hasWardenPermission,
  type HostelAsset,
  INITIAL_WARDEN_DROPDOWNS,
  useWebCampusStore,
  type WardenPermission,
} from '@/store/campus-store';

interface Props {
  selectedBuildingId: string;
}

const KEY_PERMISSIONS: WardenPermission[] = [
  'APPROVE_OUTING',
  'REVOKE_QR',
  'MANUAL_MOVEMENT_CORRECTION',
  'TRANSFER_ROOMS',
  'MANAGE_INCIDENTS',
  'ESCALATE_INCIDENTS',
  'VIEW_WELFARE_NOTES',
  'MANAGE_MAINTENANCE_BUDGET',
  'MANAGE_ROSTER',
  'TRIGGER_EMERGENCY_DRILL',
  'MANAGE_RBAC',
];

export default function WardenRosterAssetsAnalyticsPanel({ selectedBuildingId }: Props) {
  const {
    buildings,
    students,
    complaints,
    staffRoster,
    messOps,
    assets,
    announcements,
    wardenAuditLogs,
    activeWardenRole,
    activeWardenActor,
    wardenRolePermissions,
    dropdownOptions,
    updateDutyShift,
    saveHandoverNote,
    updateMessMetrics,
    addMessFeedback,
    registerAsset,
    updateAssetCondition,
    postAnnouncement,
    toggleWardenRolePermission,
  } = useWebCampusStore();

  const [subTab, setSubTab] = useState<'ROSTER_MESS' | 'ASSETS_ANNOUNCE' | 'REPORTS_RBAC'>('ROSTER_MESS');
  const [banner, setBanner] = useState<string | null>(null);
  const [handoverDrafts, setHandoverDrafts] = useState<Record<string, string>>({});

  // Asset creation
  const [assetName, setAssetName] = useState('');
  const [assetCat, setAssetCat] = useState<HostelAsset['category']>('FAN_AC');
  const [assetRoom, setAssetRoom] = useState('101');

  // Announcement creation
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annTarget, setAnnTarget] = useState('ALL');

  // Mess feedback form
  const [mfMeal, setMfMeal] = useState('Lunch');
  const [mfComment, setMfComment] = useState('');

  const filteredStaff = staffRoster.filter((s) => selectedBuildingId === 'ALL' || s.buildingId === selectedBuildingId);
  const filteredAssets = assets.filter((a) => selectedBuildingId === 'ALL' || a.buildingId === selectedBuildingId);
  const roleCatalog = dropdownOptions?.roles || INITIAL_WARDEN_DROPDOWNS.roles;
  const shiftCatalog = dropdownOptions?.shifts || INITIAL_WARDEN_DROPDOWNS.shifts;

  const canManageRbac = hasWardenPermission(activeWardenRole, 'MANAGE_RBAC', wardenRolePermissions);

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total Hostellers', String(students.filter((s) => s.isHosteller).length)],
      ['Total Maintenance Expense INR', String(complaints.reduce((a, c) => a + (c.expenseINR || 0), 0))],
      ['Mess Hygiene Score %', String(messOps.hygieneScorePct)],
      ['Audit Events Recorded', String(wardenAuditLogs.length)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `warden-operations-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setBanner('Operational report CSV exported cleanly.');
  };

  const totalMaintenanceSpend = useMemo(
    () => complaints.reduce((acc, c) => acc + (c.expenseINR || 0), 0),
    [complaints],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-surface-subtle p-1 rounded-xl border border-line gap-1">
          {[
            { id: 'ROSTER_MESS', label: 'Staff Roster & Mess Ops' },
            { id: 'ASSETS_ANNOUNCE', label: 'Assets & Announcements' },
            { id: 'REPORTS_RBAC', label: 'Reports, RBAC & Audit Logs' },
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
        <div className="px-4 py-2.5 rounded-xl border bg-emerald-50 border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <span>{banner}</span>
          <button onClick={() => setBanner(null)} className="underline">Dismiss</button>
        </div>
      )}

      {/* STAFF ROSTER & MESS OPS */}
      {subTab === 'ROSTER_MESS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" /> Hostel Staff Duty Roster & Shift Handover ({filteredStaff.length})
            </h4>
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
              {filteredStaff.map((stf) => (
                <div key={stf.id} className="p-3 rounded-xl bg-surface-subtle border border-line space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-ink-primary">
                        {stf.name}
                        {stf.isEscalationContact && (
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">Escalation Contact</span>
                        )}
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        {stf.roleCategory.replace(/_/g, ' ')} • {stf.buildingName} • Off: {stf.weeklyOff}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={stf.shift}
                        onChange={(e) => updateDutyShift(stf.id, e.target.value, stf.attendanceStatus)}
                        className="px-2 py-1 text-[11px] rounded-lg border border-line bg-surface-card font-semibold"
                      >
                        {shiftCatalog.map((sh) => (
                          <option key={sh.id} value={sh.value}>
                            {sh.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={stf.attendanceStatus}
                        onChange={(e) => updateDutyShift(stf.id, stf.shift, e.target.value as typeof stf.attendanceStatus)}
                        className="px-2 py-1 text-[11px] rounded-lg border border-line bg-surface-card font-semibold"
                      >
                        <option value="PRESENT">Present</option>
                        <option value="LATE">Late</option>
                        <option value="WEEKLY_OFF">Weekly Off</option>
                        <option value="ABSENT">Absent</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={handoverDrafts[stf.id] ?? stf.handoverNote ?? ''}
                      onChange={(e) => setHandoverDrafts((p) => ({ ...p, [stf.id]: e.target.value }))}
                      placeholder="Shift handover note..."
                      className="flex-1 px-2.5 py-1 text-[11px] rounded-lg border border-line bg-surface-card"
                    />
                    <button
                      onClick={() => {
                        saveHandoverNote(stf.id, handoverDrafts[stf.id] ?? stf.handoverNote ?? '');
                        setBanner(`Handover note updated for ${stf.name}.`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
              <Utensils className="w-4 h-4 text-emerald-600" /> Mess Hygiene, Dietary Alerts & Wastage Control
            </h4>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                <div className="text-lg font-extrabold text-emerald-800">{messOps.hygieneScorePct}%</div>
                <div className="text-[11px] text-emerald-700 font-semibold">Kitchen Hygiene</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-center">
                <div className="text-lg font-extrabold text-amber-800">{messOps.wastageKgToday} kg</div>
                <div className="text-[11px] text-amber-700 font-semibold">Today&apos;s Wastage</div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-center">
                <div className="text-lg font-extrabold text-blue-800">{messOps.cancelledMealsCount}</div>
                <div className="text-[11px] text-blue-700 font-semibold">Leave-Cancelled Plates</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-ink-muted uppercase">Medical & Allergy Alerts ({messOps.dietaryAlerts.length})</div>
              {messOps.dietaryAlerts.map((da) => (
                <div key={da.id} className="p-2.5 rounded-xl bg-red-50/40 border border-red-200 flex items-center justify-between text-xs">
                  <span><strong>{da.studentName}</strong> (Rm {da.roomNumber}): {da.allergyOrDiet}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 text-red-700">{da.severity}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <select value={mfMeal} onChange={(e) => setMfMeal(e.target.value)} className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle">
                <option>Breakfast</option>
                <option>Lunch</option>
                <option>Dinner</option>
              </select>
              <input value={mfComment} onChange={(e) => setMfComment(e.target.value)} placeholder="Log mess tasting / inspection feedback" className="flex-1 px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle" />
              <button
                onClick={() => {
                  if (!mfComment.trim()) return;
                  addMessFeedback({ studentName: activeWardenActor, meal: mfMeal, rating: 5, comment: mfComment.trim() });
                  updateMessMetrics({ hygieneScorePct: Math.min(100, messOps.hygieneScorePct + 1) });
                  setMfComment('');
                  setBanner('Mess feedback & tasting audit logged.');
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Log Tasting
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ASSETS & TARGETED ANNOUNCEMENTS */}
      {subTab === 'ASSETS_ANNOUNCE' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
              <Package className="w-4 h-4 text-primary" /> Hostel Asset & Safety Equipment Register ({filteredAssets.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input value={assetName} onChange={(e) => setAssetName(e.target.value)} placeholder="Asset name (e.g. Fan #20)" className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle" />
              <select value={assetCat} onChange={(e) => setAssetCat(e.target.value as HostelAsset['category'])} className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle">
                <option value="BED">Bed</option>
                <option value="FAN_AC">Fan / AC</option>
                <option value="CCTV_CAMERA">CCTV Camera</option>
                <option value="WATER_PURIFIER">Water Purifier</option>
                <option value="FIRE_EXTINGUISHER">Fire Extinguisher</option>
              </select>
              <button
                onClick={() => {
                  if (!assetName.trim()) return;
                  registerAsset({
                    code: `AST-${Date.now().toString().slice(-4)}`,
                    name: assetName.trim(),
                    category: assetCat,
                    buildingId: buildings[0].id,
                    buildingName: buildings[0].name,
                    roomNumber: assetRoom,
                    condition: 'GOOD',
                    lastInspected: '2026-11-28',
                  });
                  setAssetName('');
                  setBanner('Hostel asset registered cleanly.');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                + Register Asset
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {filteredAssets.map((a) => (
                <div key={a.id} className="p-2.5 rounded-xl bg-surface-subtle border border-line flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-ink-primary">{a.name}</div>
                    <div className="text-[11px] text-ink-muted">{a.code} • {a.buildingName} {a.roomNumber}</div>
                  </div>
                  <select
                    value={a.condition}
                    onChange={(e) => updateAssetCondition(a.id, e.target.value as HostelAsset['condition'])}
                    className="px-2 py-1 rounded-lg border border-line bg-surface-card text-[11px] font-bold"
                  >
                    <option value="GOOD">GOOD</option>
                    <option value="NEEDS_REPAIR">NEEDS REPAIR</option>
                    <option value="DAMAGED">DAMAGED</option>
                    <option value="REPLACED">REPLACED</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-amber-600" /> Targeted Hostel Announcements ({announcements.length})
            </h4>
            <div className="space-y-2">
              <div className="flex gap-2">
                <input value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Notice headline" className="flex-1 px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle" />
                <select value={annTarget} onChange={(e) => setAnnTarget(e.target.value)} className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle">
                  <option value="ALL">All Hostels</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <textarea value={annMsg} onChange={(e) => setAnnMsg(e.target.value)} placeholder="Broadcast to Resident App + Parent WhatsApp..." rows={2} className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle" />
              <button
                onClick={() => {
                  if (!annTitle.trim() || !annMsg.trim()) return;
                  postAnnouncement({
                    title: annTitle.trim(),
                    message: annMsg.trim(),
                    targetBuildingId: annTarget,
                    channels: ['IN_APP', 'WHATSAPP'],
                    sentBy: activeWardenActor,
                    totalRecipients: annTarget === 'ALL' ? 400 : 120,
                  });
                  setAnnTitle('');
                  setAnnMsg('');
                  setBanner('Targeted announcement sent across In-App + WhatsApp channels.');
                }}
                className="px-4 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold"
              >
                Broadcast Notice
              </button>
            </div>
            <div className="space-y-2">
              {announcements.map((an) => (
                <div key={an.id} className="p-3 rounded-xl bg-surface-subtle border border-line text-xs space-y-1">
                  <div className="font-bold text-ink-primary">{an.title}</div>
                  <div className="text-ink-secondary">{an.message}</div>
                  <div className="text-[11px] text-ink-muted">
                    Sent {an.sentAt} by {an.sentBy} • Read receipts: {an.readCount}/{an.totalRecipients}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* REPORTS, GRANULAR RBAC & AUDIT LOGS */}
      {subTab === 'REPORTS_RBAC' && (
        <div className="space-y-5">
          <div className="bg-surface-card border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-ink-primary">Operational Export & Spend Summary</h4>
              <p className="text-xs text-ink-muted">Total Logged Maintenance Cost: {formatINR(totalMaintenanceSpend)} • Audited Actions: {wardenAuditLogs.length}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleExportCsv} className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Export CSV Report
              </button>
              <button onClick={() => window.print()} className="px-3.5 py-1.5 rounded-xl border border-line bg-surface-subtle text-ink-primary text-xs font-semibold inline-flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" /> Print Summary
              </button>
            </div>
          </div>

          {/* 6-Role Granular RBAC Matrix */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3 overflow-x-auto">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" /> Granular Warden Role Permission Matrix ({activeWardenRole})
              </h4>
              {!canManageRbac && (
                <span className="text-[11px] text-amber-700 font-semibold inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Read-only unless CHIEF_WARDEN / COLLEGE_ADMIN
                </span>
              )}
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th className="py-2 pr-3">Permission</th>
                  {roleCatalog.map((r) => (
                    <th key={r.id} className="py-2 px-2 text-center font-semibold">
                      {r.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {KEY_PERMISSIONS.map((perm) => (
                  <tr key={perm} className="border-b border-line/60">
                    <td className="py-2 pr-3 font-medium text-ink-primary">{perm.replace(/_/g, ' ')}</td>
                    {roleCatalog.map((roleObj) => {
                      const role = roleObj.value;
                      const allowed = (wardenRolePermissions[role] || []).includes(perm);
                      return (
                        <td key={role} className="py-2 px-2 text-center">
                          <button
                            disabled={!canManageRbac}
                            onClick={() => toggleWardenRolePermission(role, perm)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              allowed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-surface-subtle text-ink-muted border border-line'
                            }`}
                          >
                            {allowed ? 'ALLOW' : 'DENY'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Immutable Audit Trail */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-2.5">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider">Append-Only Warden Operations Audit Trail ({wardenAuditLogs.length})</h4>
            <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
              {wardenAuditLogs.slice(0, 20).map((log) => (
                <div key={log.id} className="p-2.5 rounded-xl bg-surface-subtle border border-line flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] text-ink-muted mr-2">{log.timestamp}</span>
                    <span className="font-bold text-ink-primary">{log.module} / {log.action}</span>
                    <span className="text-ink-secondary ml-2">{log.details}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-indigo-700">{log.actor} ({log.actorRole})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
