'use client';

import React, { useMemo, useState } from 'react';
import {
  Camera,
  MapPin,
  Fingerprint,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Download,
  Sliders,
  Plus,
  Trash2,
  Users,
  Search,
  Check,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  getDaysInMonth,
  IndustryType,
  type PagarLateFineMode,
  type PagarLeaveType,
  type PagarShiftType,
  type PagarStaffAttendanceStatus,
} from '@businessos/shared';
import { useStaffDirectoryStore } from '@/store/staff-directory-store';
import { usePagarBookStore } from '@/store/pagarbook-store';
import { useAuthStore } from '@/store/auth-store';

type SubTab = 'daily' | 'muster' | 'shifts' | 'leaves' | 'regularizations';

const STATUS_BADGE: Record<PagarStaffAttendanceStatus, { label: string; short: string; cls: string }> = {
  P: { label: 'Present', short: 'P', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  L: { label: 'Late', short: 'L', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  HD: { label: 'Half Day', short: 'HD', cls: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  PL: { label: 'Paid Leave', short: 'PL', cls: 'bg-sky-100 text-sky-800 border-sky-200' },
  UL: { label: 'Unpaid Leave', short: 'UL', cls: 'bg-orange-100 text-orange-800 border-orange-200' },
  A: { label: 'Absent', short: 'A', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
  WO: { label: 'Weekly Off', short: 'WO', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  H: { label: 'Holiday', short: 'H', cls: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
};

const CYCLE_ORDER: PagarStaffAttendanceStatus[] = ['P', 'L', 'HD', 'PL', 'A', 'UL'];

export function StaffAttendanceStudio() {
  const { activeTenant, user } = useAuthStore();
  const actorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Campus Admin';
  const isResidential = (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;
  const tenantIdFilter = isResidential ? 'tenant-rc' : 'tenant-edu';
  const currency = isResidential ? '₹' : '$';

  const allProfiles = useStaffDirectoryStore((s) => s.profiles);
  const tenantProfiles = useMemo(() => {
    const matched = allProfiles.filter((p) => p.tenantId === tenantIdFilter && p.accountStatus !== 'EXITED');
    return matched.length > 0 ? matched : allProfiles.filter((p) => p.accountStatus !== 'EXITED');
  }, [allProfiles, tenantIdFilter]);

  const {
    shifts,
    staffShiftMap,
    rules,
    holidays,
    staffAttendance,
    staffLeaves,
    staffLeaveBalances,
    markStaffAttendance,
    bulkMarkStaffAttendance,
    recordGeoOrSelfiePunch,
    syncBiometricLogsBatch,
    approveStaffOvertime,
    assignStaffShift,
    saveShiftConfig,
    updateAutomationRules,
    addHoliday,
    removeHoliday,
    submitStaffLeave,
    reviewStaffLeave,
    cancelStaffLeave,
    rosterSwapRequests,
    requestRosterSwap,
    reviewRosterSwap,
    leaveLedger,
    biometricDevices,
    registerBiometricDevice,
    regularizations,
    submitRegularization,
    reviewRegularization,
  } = usePagarBookStore();

  const [leaveHalfDay, setLeaveHalfDay] = useState(false);
  const [leaveHalfSlot, setLeaveHalfSlot] = useState<'FIRST_HALF' | 'SECOND_HALF'>('FIRST_HALF');
  const [swapStaffId, setSwapStaffId] = useState(tenantProfiles[0]?.id || '');
  const [swapShiftId, setSwapShiftId] = useState(shifts[1]?.id || shifts[0]?.id || '');
  const [swapPartnerId, setSwapPartnerId] = useState('');
  const [swapReason, setSwapReason] = useState('Schedule swap with colleague');
  const [newDevCode, setNewDevCode] = useState('ESSL-GATE-02');
  const [newDevLoc, setNewDevLoc] = useState('North Gate Security Desk');
  const [newShiftBreakMins, setNewShiftBreakMins] = useState(30);
  const [newShiftBreakPaid, setNewShiftBreakPaid] = useState(true);

  const [regStaffId, setRegStaffId] = useState(tenantProfiles[0]?.id || '');
  const [regDate, setRegDate] = useState('2026-12-05');
  const [regType, setRegType] = useState<'MISSED_PUNCH' | 'WRONG_STATUS' | 'LATE_WAIVER' | 'SHIFT_CHANGE'>('MISSED_PUNCH');
  const [regInTime, setRegInTime] = useState('08:30');
  const [regOutTime, setRegOutTime] = useState('16:30');
  const [regReason, setRegReason] = useState('');

  const [subTab, setSubTab] = useState<SubTab>('daily');
  const [selectedDate, setSelectedDate] = useState('2026-12-05');
  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [showKiosk, setShowKiosk] = useState<'NONE' | 'SELFIE' | 'GPS'>('NONE');
  const [bannerMsg, setBannerMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Kiosk simulator state
  const [kioskStaffId, setKioskStaffId] = useState<string>(tenantProfiles[0]?.id || '');
  const [kioskAction, setKioskAction] = useState<'IN' | 'OUT'>('IN');
  const [kioskTime, setKioskTime] = useState('08:55');
  const [kioskLat, setKioskLat] = useState(String(rules.campusLat));
  const [kioskLng, setKioskLng] = useState(String(rules.campusLng));
  const [selfieConsent, setSelfieConsent] = useState(true);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<string | null>(null);

  // New Shift form state
  const [newShiftName, setNewShiftName] = useState('');
  const [newShiftType, setNewShiftType] = useState<PagarShiftType>('PRECISE');
  const [newShiftStart, setNewShiftStart] = useState('08:30');
  const [newShiftEnd, setNewShiftEnd] = useState('16:30');
  const [newShiftGrace, setNewShiftGrace] = useState(15);
  const [newShiftTargetMins, setNewShiftTargetMins] = useState(480);

  // Holiday form state
  const [newHolDate, setNewHolDate] = useState('2026-12-31');
  const [newHolName, setNewHolName] = useState('');

  // Staff Leave request form state
  const [leaveStaffId, setLeaveStaffId] = useState(tenantProfiles[0]?.id || '');
  const [leaveType, setLeaveType] = useState<PagarLeaveType>('CL');
  const [leaveFrom, setLeaveFrom] = useState('2026-12-10');
  const [leaveTo, setLeaveTo] = useState('2026-12-10');
  const [leaveReason, setLeaveReason] = useState('');

  const departments = useMemo(() => {
    return Array.from(new Set(tenantProfiles.map((p) => p.department)));
  }, [tenantProfiles]);

  const filteredProfiles = useMemo(() => {
    return tenantProfiles.filter((p) => {
      if (deptFilter !== 'ALL' && p.department !== deptFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.employeeCode.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tenantProfiles, deptFilter, searchQuery]);

  const dayRecordsByStaff = useMemo(() => {
    const map = new Map<string, (typeof staffAttendance)[number]>();
    for (const r of staffAttendance) {
      if (r.date === selectedDate) {
        map.set(r.staffId, r);
      }
    }
    return map;
  }, [staffAttendance, selectedDate]);

  const dailySummary = useMemo(() => {
    let present = 0;
    let late = 0;
    let halfDay = 0;
    let absent = 0;
    let leave = 0;
    let otHours = 0;
    for (const p of tenantProfiles) {
      const rec = dayRecordsByStaff.get(p.id);
      if (!rec) continue;
      if (rec.status === 'P') present += 1;
      else if (rec.status === 'L') {
        present += 1;
        late += 1;
      } else if (rec.status === 'HD') halfDay += 1;
      else if (rec.status === 'A' || rec.status === 'UL') absent += 1;
      else if (rec.status === 'PL') leave += 1;
      if (rec.overtimeMinutes > 0) {
        otHours += Math.round((rec.overtimeMinutes / 60) * 10) / 10;
      }
    }
    return { present, late, halfDay, absent, leave, otHours: Math.round(otHours * 10) / 10 };
  }, [tenantProfiles, dayRecordsByStaff]);

  const handleRunKioskPunch = async (mode: 'SELFIE_KIOSK' | 'GPS_GEOFENCE') => {
    const target = tenantProfiles.find((p) => p.id === kioskStaffId) || tenantProfiles[0];
    if (!target) return;
    if (mode === 'SELFIE_KIOSK') {
      if (!selfieConsent) {
        setBannerMsg({ ok: false, text: 'Employee biometric/photo consent is required before selfie capture.' });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          stream.getTracks().forEach((tr) => tr.stop());
        } catch {
          // Camera unavailable in headless or permission-denied environment; continue with flagged notice
        }
      }
    }
    const res = recordGeoOrSelfiePunch({
      profile: target,
      date: selectedDate,
      action: kioskAction,
      timeHHMM: kioskTime,
      mode,
      lat: mode === 'GPS_GEOFENCE' ? Number(kioskLat) : undefined,
      lng: mode === 'GPS_GEOFENCE' ? Number(kioskLng) : undefined,
      selfieConfidencePct: mode === 'SELFIE_KIOSK' ? 99 : undefined,
    });
    setBannerMsg({ ok: res.ok, text: `${target.fullName}: ${res.message}` });
  };

  const handleCaptureBrowserGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatusMsg('Browser Geolocation API is unavailable in this environment.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setKioskLat(pos.coords.latitude.toFixed(6));
        setKioskLng(pos.coords.longitude.toFixed(6));
        setGpsStatusMsg(`Captured live coordinates (±${Math.round(pos.coords.accuracy)}m accuracy).`);
      },
      (err) => {
        setGpsStatusMsg(`Location permission/read error: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const handleBiometricSync = () => {
    const count = syncBiometricLogsBatch({
      profiles: filteredProfiles,
      date: selectedDate,
      deviceId: isResidential ? 'PAGAR-ID-HOSTEL-GATE-01' : 'PAGAR-LENS-SCHOOL-MAIN',
    });
    setBannerMsg({
      ok: true,
      text: `Synced ${count} biometric/PagarBook iD hardware punches for ${selectedDate} with auto late & OT evaluation.`,
    });
  };

  const handleExportMusterCsv = () => {
    const daysCount = getDaysInMonth(selectedMonth);
    const headers = [
      'EmployeeCode',
      'StaffName',
      'Department',
      ...Array.from({ length: daysCount }, (_, i) => String(i + 1)),
      'Present',
      'Late',
      'HalfDay',
      'PaidLeave',
      'Absent',
      'OTHours',
    ];

    const rows = tenantProfiles.map((p) => {
      let pr = 0;
      let lt = 0;
      let hd = 0;
      let pl = 0;
      let ab = 0;
      let otMins = 0;
      const dayCells: string[] = [];
      for (let d = 1; d <= daysCount; d += 1) {
        const ds = `${selectedMonth}-${String(d).padStart(2, '0')}`;
        const rec = staffAttendance.find((r) => r.staffId === p.id && r.date === ds);
        const code = rec?.status || '-';
        dayCells.push(code);
        if (code === 'P') pr += 1;
        else if (code === 'L') {
          pr += 1;
          lt += 1;
        } else if (code === 'HD') hd += 1;
        else if (code === 'PL') pl += 1;
        else if (code === 'A' || code === 'UL') ab += 1;
        if (rec?.overtimeMinutes) otMins += rec.overtimeMinutes;
      }
      return [
        p.employeeCode,
        `"${p.fullName}"`,
        `"${p.department}"`,
        ...dayCells,
        String(pr),
        String(lt),
        String(hd),
        String(pl),
        String(ab),
        String(Math.round((otMins / 60) * 10) / 10),
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pagarbook-muster-roll-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const monthDays = useMemo(() => {
    const count = getDaysInMonth(selectedMonth);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [selectedMonth]);

  return (
    <div className="space-y-5">
      {/* KPI OVERVIEW BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-ink-muted">Total Active Staff</div>
          <div className="text-2xl font-bold text-ink-primary mt-1">{tenantProfiles.length}</div>
          <div className="text-[11px] text-ink-secondary">{isResidential ? 'College & Hostel' : 'School Staff'}</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-emerald-700">Present Today</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{dailySummary.present}</div>
          <div className="text-[11px] text-ink-muted">Includes {dailySummary.late} Late</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-amber-700">Half Day</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{dailySummary.halfDay}</div>
          <div className="text-[11px] text-ink-muted">0.5 Day Credit</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-sky-700">Paid Leave</div>
          <div className="text-2xl font-bold text-sky-600 mt-1">{dailySummary.leave}</div>
          <div className="text-[11px] text-ink-muted">Approved Leaves</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-rose-700">Absent / LOP</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{dailySummary.absent}</div>
          <div className="text-[11px] text-ink-muted">Auto LOP Sync</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-indigo-700">Overtime Logged</div>
          <div className="text-2xl font-bold text-primary mt-1">{dailySummary.otHours}h</div>
          <div className="text-[11px] text-ink-muted">{rules.overtimeMultiplier}x OT Rate</div>
        </div>
      </div>

      {/* SUB-NAVIGATION */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-card border border-line rounded-2xl p-2 shadow-card">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'daily', label: 'Daily Log, Selfie Lens & GPS', icon: Camera },
            { id: 'muster', label: 'Monthly Muster Roll', icon: Calendar },
            { id: 'shifts', label: 'Shifts, Fines & Holidays', icon: Sliders },
            {
              id: 'leaves',
              label: `Staff Leaves (${staffLeaves.filter((l) => l.status === 'PENDING').length})`,
              icon: Clock,
            },
            {
              id: 'regularizations',
              label: `Regularization (${regularizations.filter((r) => r.status === 'PENDING').length})`,
              icon: ShieldCheck,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id as SubTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  active
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pr-1">
          <button
            onClick={() => setShowKiosk(showKiosk === 'SELFIE' ? 'NONE' : 'SELFIE')}
            className="px-3 py-1.5 rounded-xl bg-indigo-50 text-primary border border-indigo-200 text-xs font-bold flex items-center gap-1.5 hover:bg-indigo-100 transition"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Selfie Lens Kiosk</span>
          </button>
          <button
            onClick={() => setShowKiosk(showKiosk === 'GPS' ? 'NONE' : 'GPS')}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>GPS Geo-Fence Punch</span>
          </button>
          <button
            onClick={handleBiometricSync}
            className="px-3 py-1.5 rounded-xl bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-slate-900 transition"
          >
            <Fingerprint className="w-3.5 h-3.5" />
            <span>Sync Biometric Device</span>
          </button>
        </div>
      </div>

      {bannerMsg && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between ${
            bannerMsg.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {bannerMsg.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{bannerMsg.text}</span>
          </div>
          <button onClick={() => setBannerMsg(null)} className="text-[11px] underline">
            Dismiss
          </button>
        </div>
      )}

      {/* INTERACTIVE SELFIE / GPS GEO-FENCE PUNCH PANEL */}
      {showKiosk !== 'NONE' && (
        <div className="bg-surface-card border-2 border-primary/30 rounded-3xl p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
            <div className="flex items-center gap-2">
              {showKiosk === 'SELFIE' ? (
                <Camera className="w-5 h-5 text-primary" />
              ) : (
                <MapPin className="w-5 h-5 text-emerald-600" />
              )}
              <div>
                <h3 className="text-sm font-bold text-ink-primary">
                  {showKiosk === 'SELFIE'
                    ? 'PagarBook Lens — Selfie / Facial Kiosk Verification (Demo Simulator)'
                    : `PagarBook GPS Geo-Fence Punch (${rules.campusName}, Radius: ${rules.geofenceRadiusMeters}m)`}
                </h3>
                <p className="text-[11px] text-ink-secondary">
                  {showKiosk === 'SELFIE'
                    ? 'Demo simulator only — requires real webcam MediaStream + liveness provider in production.'
                    : 'Automatically applies grace period, late minutes, late fines & overtime calculations.'}
                </p>
              </div>
            </div>
            <button onClick={() => setShowKiosk('NONE')} className="text-xs font-bold text-ink-muted hover:text-ink-primary">
              Close Panel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs items-end">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-ink-secondary mb-1">Select Staff Member</label>
              <select
                value={kioskStaffId}
                onChange={(e) => setKioskStaffId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-ink-primary font-semibold"
              >
                {tenantProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.employeeCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-ink-secondary mb-1">Punch Type</label>
              <select
                value={kioskAction}
                onChange={(e) => {
                  const val = e.target.value as 'IN' | 'OUT';
                  setKioskAction(val);
                  setKioskTime(val === 'IN' ? '08:55' : '18:00');
                }}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-ink-primary font-semibold"
              >
                <option value="IN">Punch In</option>
                <option value="OUT">Punch Out</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-ink-secondary mb-1">Timestamp (HH:MM)</label>
              <input
                type="time"
                value={kioskTime}
                onChange={(e) => setKioskTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono text-ink-primary"
              />
            </div>
            <div>
              <button
                onClick={() => handleRunKioskPunch(showKiosk === 'SELFIE' ? 'SELFIE_KIOSK' : 'GPS_GEOFENCE')}
                className="w-full py-2 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold shadow-xs transition flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Verify & Punch {kioskAction}</span>
              </button>
            </div>
          </div>

          {showKiosk === 'SELFIE' && (
            <label className="flex items-center gap-2 pt-1 text-xs text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={selfieConsent}
                onChange={(e) => setSelfieConsent(e.target.checked)}
              />
              <span>Staff consents to camera frame capture for attendance audit (retention &amp; privacy compliant).</span>
            </label>
          )}

          {showKiosk === 'GPS' && (
            <div className="space-y-2 pt-2 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-ink-muted font-semibold">Lat:</span>
                  <input
                    value={kioskLat}
                    onChange={(e) => setKioskLat(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-line bg-surface-subtle font-mono w-28"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-ink-muted font-semibold">Lng:</span>
                  <input
                    value={kioskLng}
                    onChange={(e) => setKioskLng(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-line bg-surface-subtle font-mono w-28"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCaptureBrowserGps}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-primary border border-indigo-200 font-semibold"
                >
                  Capture Live Device GPS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setKioskLat(String(rules.campusLat));
                    setKioskLng(String(rules.campusLng));
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold"
                >
                  Preset: Inside Campus (0m)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setKioskLat(String(rules.campusLat + 0.05));
                    setKioskLng(String(rules.campusLng + 0.05));
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold"
                >
                  Preset: Outside Perimeter (&gt;5km Block Test)
                </button>
              </div>
              {gpsStatusMsg && <div className="text-[11px] text-ink-muted">{gpsStatusMsg}</div>}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: DAILY STAFF ATTENDANCE ROSTER */}
      {subTab === 'daily' && (
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-ink-secondary">Attendance Date:</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono text-ink-primary font-semibold"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle text-xs font-semibold text-ink-primary"
              >
                <option value="ALL">All Departments ({tenantProfiles.length})</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search staff or ID..."
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-line bg-surface-subtle text-xs w-48"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  bulkMarkStaffAttendance({ profiles: filteredProfiles, date: selectedDate, status: 'P' });
                  setBannerMsg({ ok: true, text: `Marked ${filteredProfiles.length} staff Present for ${selectedDate}.` });
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark All Present</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase text-ink-muted bg-surface-subtle/60">
                  <th className="py-2.5 px-3">Staff & Role</th>
                  <th className="py-2.5 px-3">Shift & Mode</th>
                  <th className="py-2.5 px-3">Punch In / Out</th>
                  <th className="py-2.5 px-3">Late / Fine</th>
                  <th className="py-2.5 px-3">Overtime</th>
                  <th className="py-2.5 px-3 text-right">Mark Status (P / L / HD / PL / A / WO)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredProfiles.map((prof) => {
                  const rec = dayRecordsByStaff.get(prof.id);
                  const shiftId = staffShiftMap[prof.id] || shifts[0]?.id;
                  const shift = shifts.find((s) => s.id === shiftId);
                  const currentStatus = rec?.status;

                  return (
                    <tr key={prof.id} className="hover:bg-surface-subtle/40 transition">
                      <td className="py-3 px-3">
                        <div className="font-bold text-ink-primary">{prof.fullName}</div>
                        <div className="text-[11px] text-ink-muted">
                          {prof.employeeCode} &bull; {prof.department}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-ink-primary">
                          {shift?.shiftType === 'FLEXI' ? 'Flexi' : 'Precise'} ({shift?.startTime}-{shift?.endTime})
                        </div>
                        <div className="text-[10px] font-mono text-ink-muted mt-0.5">
                          {rec ? (
                            <span className="px-1.5 py-0.5 rounded bg-surface-subtle border border-line">
                              {rec.mode.replace('_', ' ')}
                              {rec.selfieVerified ? ` • ${rec.selfieConfidencePct}% Match` : ''}
                              {rec.withinGeofence ? ` • ${rec.distanceMeters}m GPS` : ''}
                            </span>
                          ) : (
                            'Unmarked'
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono">
                        {rec?.punchInTime ? (
                          <span>
                            {rec.punchInTime} &rarr; {rec.punchOutTime || '--:--'}
                          </span>
                        ) : (
                          <span className="text-ink-muted">--:--</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {rec && (rec.lateMinutes > 0 || rec.fineAmount > 0) ? (
                          <div className="text-rose-700 font-semibold">
                            {rec.lateMinutes}m late &bull; {currency}
                            {rec.fineAmount}
                          </div>
                        ) : (
                          <span className="text-ink-muted">No Fine</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {rec && rec.overtimeMinutes > 0 ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-indigo-700">
                              +{Math.round((rec.overtimeMinutes / 60) * 10) / 10}h
                            </span>
                            <button
                              onClick={() => approveStaffOvertime(rec.id, !rec.overtimeApproved)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                rec.overtimeApproved
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              {rec.overtimeApproved ? 'OT Approved' : 'Approve OT'}
                            </button>
                          </div>
                        ) : (
                          <span className="text-ink-muted">0h</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-end gap-1 flex-wrap">
                          {(['P', 'L', 'HD', 'PL', 'A', 'WO'] as const).map((code) => {
                            const active = currentStatus === code;
                            return (
                              <button
                                key={code}
                                onClick={() =>
                                  markStaffAttendance({ profile: prof, date: selectedDate, status: code })
                                }
                                title={STATUS_BADGE[code].label}
                                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] border transition ${
                                  active
                                    ? STATUS_BADGE[code].cls + ' ring-1 ring-offset-1 ring-primary/40'
                                    : 'bg-surface-subtle text-ink-secondary border-line hover:bg-line/50'
                                }`}
                              >
                                {code}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: MONTHLY MUSTER ROLL */}
      {subTab === 'muster' && (
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
            <div className="flex items-center gap-3">
              <div>
                <h3 className="text-sm font-bold text-ink-primary">PagarBook Monthly Attendance Muster Roll</h3>
                <p className="text-[11px] text-ink-secondary">
                  Click any cell to cycle status (P &rarr; L &rarr; HD &rarr; PL &rarr; A &rarr; UL). Automatically syncs with Payroll.
                </p>
              </div>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle text-xs font-mono font-bold"
              />
            </div>

            <button
              onClick={handleExportMusterCsv}
              className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Muster CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-line bg-surface-subtle">
                  <th className="py-2 px-2.5 sticky left-0 bg-surface-subtle z-10 min-w-[160px]">Staff Name</th>
                  {monthDays.map((d) => (
                    <th key={d} className="py-2 px-1 text-center font-mono w-7">
                      {d}
                    </th>
                  ))}
                  <th className="py-2 px-2 text-right font-bold">Payable</th>
                  <th className="py-2 px-2 text-right font-bold">OT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {tenantProfiles.map((prof) => {
                  let payable = 0;
                  let otMins = 0;
                  return (
                    <tr key={prof.id} className="hover:bg-surface-subtle/40">
                      <td className="py-2 px-2.5 sticky left-0 bg-surface-card z-10 border-r border-line">
                        <div className="font-bold text-ink-primary truncate max-w-[150px]">{prof.fullName}</div>
                        <div className="text-[10px] text-ink-muted">{prof.employeeCode}</div>
                      </td>
                      {monthDays.map((d) => {
                        const dateStr = `${selectedMonth}-${String(d).padStart(2, '0')}`;
                        const rec = staffAttendance.find((r) => r.staffId === prof.id && r.date === dateStr);
                        const status = rec?.status;
                        if (status === 'P' || status === 'PL' || status === 'L' || status === 'WO' || status === 'H') {
                          payable += 1;
                        } else if (status === 'HD') {
                          payable += 0.5;
                        }
                        if (rec?.overtimeMinutes && (rec.overtimeApproved || !rules.requireOtApproval)) {
                          otMins += rec.overtimeMinutes;
                        }
                        const badge = status ? STATUS_BADGE[status] : null;
                        return (
                          <td key={d} className="py-1.5 px-0.5 text-center">
                            <button
                              onClick={() => {
                                const idx = status ? CYCLE_ORDER.indexOf(status) : -1;
                                const nextStatus = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
                                markStaffAttendance({ profile: prof, date: dateStr, status: nextStatus });
                              }}
                              title={`${prof.fullName} (${dateStr}): ${badge?.label || 'Unmarked'} — click to cycle`}
                              className={`w-6 h-6 rounded font-mono font-bold text-[10px] border transition ${
                                badge ? badge.cls : 'bg-surface-subtle text-ink-muted border-dashed border-line'
                              }`}
                            >
                              {badge ? badge.short : '·'}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-2 px-2 text-right font-mono font-bold text-emerald-700">{payable}d</td>
                      <td className="py-2 px-2 text-right font-mono text-indigo-700">
                        {Math.round((otMins / 60) * 10) / 10}h
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SHIFTS, FINES, OVER-TIME & HOLIDAYS */}
      {subTab === 'shifts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Shift Definitions & Assignment */}
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <span>Shift Rosters (Precise & Flexi Shifts)</span>
            </h3>
            <div className="space-y-2.5">
              {shifts.map((sh) => (
                <div key={sh.id} className="p-3 rounded-2xl border border-line bg-surface-subtle/60 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-ink-primary flex items-center gap-2">
                      <span>{sh.name}</span>
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-primary text-[10px] font-mono font-bold">
                        {sh.shiftType}
                      </span>
                    </div>
                    <div className="text-[11px] text-ink-secondary mt-0.5">
                      {sh.startTime} - {sh.endTime} &bull; Grace: {sh.graceMinutes}m &bull; Target: {Math.round((sh.targetMinutes / 60) * 10) / 10}h/day
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-line space-y-2.5 text-xs">
              <div className="font-bold text-ink-primary">Create New Shift</div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={newShiftName}
                  onChange={(e) => setNewShiftName(e.target.value)}
                  placeholder="e.g., Evening Hostel Warden"
                  className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle col-span-2"
                />
                <select
                  value={newShiftType}
                  onChange={(e) => setNewShiftType(e.target.value as PagarShiftType)}
                  className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle"
                >
                  <option value="PRECISE">Precise Shift (Fixed Timing)</option>
                  <option value="FLEXI">Flexi Shift (Target Hours)</option>
                </select>
                <input
                  type="number"
                  value={newShiftGrace}
                  onChange={(e) => setNewShiftGrace(Number(e.target.value))}
                  placeholder="Grace mins"
                  className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle"
                />
                <input
                  type="time"
                  value={newShiftStart}
                  onChange={(e) => setNewShiftStart(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                />
                <input
                  type="time"
                  value={newShiftEnd}
                  onChange={(e) => setNewShiftEnd(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                />
              </div>
              <button
                onClick={() => {
                  if (!newShiftName.trim()) return;
                  saveShiftConfig({
                    id: `shift-${Date.now()}`,
                    name: newShiftName.trim(),
                    shiftType: newShiftType,
                    startTime: newShiftStart,
                    endTime: newShiftEnd,
                    targetMinutes: newShiftTargetMins,
                    graceMinutes: newShiftGrace,
                    breakMinutes: newShiftBreakMins,
                    isBreakPaid: newShiftBreakPaid,
                    halfDayThresholdMinutes: 240,
                    absentThresholdMinutes: 120,
                    weeklyOffDays: [0],
                    applicableCategories: ['TEACHING_FACULTY', 'HOSTEL_WARDEN', 'FINANCE_ACCOUNTS'],
                  });
                  setNewShiftName('');
                }}
                className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Shift Template</span>
              </button>
            </div>

            <div className="pt-3 border-t border-line space-y-2 text-xs">
              <div className="font-bold text-ink-primary">Staff Shift Assignment</div>
              <div className="max-h-48 overflow-y-auto divide-y divide-line">
                {tenantProfiles.map((p) => (
                  <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-medium text-ink-primary truncate">{p.fullName}</span>
                    <select
                      value={staffShiftMap[p.id] || shifts[0]?.id}
                      onChange={(e) => assignStaffShift(p.id, e.target.value)}
                      className="px-2 py-1 rounded-lg border border-line bg-surface-subtle text-[11px]"
                    >
                      {shifts.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-line space-y-2 text-xs">
              <div className="font-bold text-ink-primary">Shift Break Policy (New Templates) &amp; Roster Swaps</div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-ink-muted">Break (mins):</span>
                <input
                  type="number"
                  value={newShiftBreakMins}
                  onChange={(e) => setNewShiftBreakMins(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded-lg border border-line bg-surface-subtle font-mono"
                />
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newShiftBreakPaid}
                    onChange={(e) => setNewShiftBreakPaid(e.target.checked)}
                  />
                  <span>Paid Break</span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <select value={swapStaffId} onChange={(e) => setSwapStaffId(e.target.value)} className="px-2 py-1 rounded-lg border border-line bg-surface-subtle">
                  {tenantProfiles.map((p) => (
                    <option key={p.id} value={p.id}>{p.fullName}</option>
                  ))}
                </select>
                <select value={swapShiftId} onChange={(e) => setSwapShiftId(e.target.value)} className="px-2 py-1 rounded-lg border border-line bg-surface-subtle">
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>Target: {s.name}</option>
                  ))}
                </select>
                <select value={swapPartnerId} onChange={(e) => setSwapPartnerId(e.target.value)} className="px-2 py-1 rounded-lg border border-line bg-surface-subtle">
                  <option value="">No Partner (Reassign Check)</option>
                  {tenantProfiles.map((p) => (
                    <option key={p.id} value={p.id}>Swap w/ {p.fullName}</option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    const prof = tenantProfiles.find((p) => p.id === swapStaffId) || tenantProfiles[0];
                    const partner = tenantProfiles.find((p) => p.id === swapPartnerId);
                    if (!prof) return;
                    const res = requestRosterSwap({
                      date: selectedDate,
                      profile: prof,
                      requestedShiftId: swapShiftId,
                      swapWithStaffId: partner?.id,
                      swapWithStaffName: partner?.fullName,
                      reason: swapReason,
                    });
                    setBannerMsg({ ok: res.ok, text: res.ok ? `Requested shift swap for ${prof.fullName}.` : (res.error || 'Conflict detected') });
                  }}
                  className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold"
                >
                  Request Shift Swap
                </button>
              </div>
              {rosterSwapRequests.map((sw) => (
                <div key={sw.id} className="p-2 rounded-xl bg-surface-subtle border border-line flex items-center justify-between gap-2">
                  <span>{sw.staffName} ({sw.date}) &bull; {sw.status}</span>
                  {sw.status === 'PENDING' && (
                    <div className="flex gap-1">
                      <button onClick={() => reviewRosterSwap(sw.id, 'APPROVED', actorName)} className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold">Approve</button>
                      <button onClick={() => reviewRosterSwap(sw.id, 'REJECTED', actorName)} className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">Reject</button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-line space-y-2 text-xs">
              <div className="font-bold text-ink-primary">Biometric Device Registry &amp; Sync Health ({biometricDevices.length})</div>
              <div className="flex gap-2">
                <input value={newDevCode} onChange={(e) => setNewDevCode(e.target.value)} className="w-32 px-2 py-1 rounded-lg border border-line bg-surface-subtle font-mono" />
                <input value={newDevLoc} onChange={(e) => setNewDevLoc(e.target.value)} className="flex-1 px-2 py-1 rounded-lg border border-line bg-surface-subtle" />
                <button
                  onClick={() =>
                    registerBiometricDevice({
                      deviceCode: newDevCode,
                      vendorAdapter: 'ESSL_BIOTIME',
                      locationName: newDevLoc,
                      healthStatus: 'ONLINE',
                    })
                  }
                  className="px-3 py-1 rounded-lg bg-slate-900 text-white font-bold"
                >
                  Register
                </button>
              </div>
              <div className="divide-y divide-line">
                {biometricDevices.map((d) => (
                  <div key={d.id} className="py-1.5 flex items-center justify-between">
                    <span><strong className="font-mono">{d.deviceCode}</strong> ({d.vendorAdapter}) &bull; {d.locationName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                      {d.healthStatus} &bull; {d.totalSynced} synced ({d.duplicatesSkipped} dup)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Automation Rules & Holidays */}
          <div className="space-y-5">
            <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3.5 text-xs">
              <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <span>PagarBook Late Fine, Early Exit, Overtime & Geo-Fence Rules</span>
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary mb-1">Late Fine Mode</label>
                  <select
                    value={rules.lateFineMode}
                    onChange={(e) => updateAutomationRules({ lateFineMode: e.target.value as PagarLateFineMode })}
                    className="w-full px-3 py-1.5 rounded-xl border border-line bg-surface-subtle"
                  >
                    <option value="FIXED_PER_INSTANCE">Fixed Fine Per Late ({currency}{rules.lateFinePerInstance})</option>
                    <option value="PER_MINUTE">Per Minute Fine ({currency}{rules.lateFinePerMinute}/min)</option>
                    <option value="SLAB_N_LATES_HALF_DAY">N Lates = 0.5 Half-Day Salary Cut</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary mb-1">
                    {rules.lateFineMode === 'SLAB_N_LATES_HALF_DAY' ? 'Lates Per Half-Day Slab' : `Fine Amount (${currency})`}
                  </label>
                  <input
                    type="number"
                    value={
                      rules.lateFineMode === 'SLAB_N_LATES_HALF_DAY'
                        ? rules.latesPerHalfDaySlab
                        : rules.lateFineMode === 'PER_MINUTE'
                        ? rules.lateFinePerMinute
                        : rules.lateFinePerInstance
                    }
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (rules.lateFineMode === 'SLAB_N_LATES_HALF_DAY') updateAutomationRules({ latesPerHalfDaySlab: val });
                      else if (rules.lateFineMode === 'PER_MINUTE') updateAutomationRules({ lateFinePerMinute: val });
                      else updateAutomationRules({ lateFinePerInstance: val });
                    }}
                    className="w-full px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary mb-1">Overtime Multiplier (x)</label>
                  <input
                    type="number"
                    step="0.25"
                    value={rules.overtimeMultiplier}
                    onChange={(e) => updateAutomationRules({ overtimeMultiplier: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary mb-1">Campus Geo-Fence Radius (m)</label>
                  <input
                    type="number"
                    value={rules.geofenceRadiusMeters}
                    onChange={(e) => updateAutomationRules({ geofenceRadiusMeters: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rules.enableLateFine}
                    onChange={(e) => updateAutomationRules({ enableLateFine: e.target.checked })}
                  />
                  <span>Enable Late Entry Fines</span>
                </label>
                <label className="flex items-center gap-2 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rules.enableOvertime}
                    onChange={(e) => updateAutomationRules({ enableOvertime: e.target.checked })}
                  />
                  <span>Auto Calculate Overtime</span>
                </label>
                <label className="flex items-center gap-2 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rules.requireOtApproval}
                    onChange={(e) => updateAutomationRules({ requireOtApproval: e.target.checked })}
                  />
                  <span>Require OT Admin Approval</span>
                </label>
              </div>
            </div>

            {/* Holidays */}
            <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
              <h3 className="text-sm font-bold text-ink-primary">Institutional Paid Holiday Calendar</h3>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={newHolDate}
                  onChange={(e) => setNewHolDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                />
                <input
                  value={newHolName}
                  onChange={(e) => setNewHolName(e.target.value)}
                  placeholder="Holiday name..."
                  className="flex-1 px-3 py-1.5 rounded-xl border border-line bg-surface-subtle"
                />
                <button
                  onClick={() => {
                    if (!newHolName.trim()) return;
                    addHoliday({ date: newHolDate, name: newHolName.trim(), scope: 'ALL' });
                    setNewHolName('');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-primary text-white font-bold"
                >
                  Add
                </button>
              </div>
              <div className="divide-y divide-line">
                {holidays.map((h) => (
                  <div key={h.id} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-primary mr-2">{h.date}</span>
                      <span className="font-semibold text-ink-primary">{h.name}</span>
                    </div>
                    <button onClick={() => removeHoliday(h.id)} className="text-rose-600 hover:text-rose-800">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STAFF LEAVES & BALANCES */}
      {subTab === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
            <h3 className="text-sm font-bold text-ink-primary">Apply Staff Leave</h3>
            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-ink-secondary mb-1">Staff Member</label>
                <select
                  value={leaveStaffId}
                  onChange={(e) => setLeaveStaffId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                >
                  {tenantProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName}
                    </option>
                  ))}
                </select>
              </div>
              {(() => {
                const bal = staffLeaveBalances[leaveStaffId] || { CL: 8, SL: 6, PL: 12, COMP_OFF: 2 };
                return (
                  <div className="grid grid-cols-4 gap-1.5 text-center p-2 rounded-xl bg-surface-subtle border border-line">
                    <div><div className="text-[10px] text-ink-muted">CL</div><div className="font-bold">{bal.CL}</div></div>
                    <div><div className="text-[10px] text-ink-muted">SL</div><div className="font-bold">{bal.SL}</div></div>
                    <div><div className="text-[10px] text-ink-muted">PL</div><div className="font-bold">{bal.PL}</div></div>
                    <div><div className="text-[10px] text-ink-muted">Comp</div><div className="font-bold">{bal.COMP_OFF}</div></div>
                  </div>
                );
              })()}
              <div>
                <label className="block text-[11px] font-semibold text-ink-secondary mb-1">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as PagarLeaveType)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                >
                  <option value="CL">Casual Leave (CL - Paid)</option>
                  <option value="SL">Sick Leave (SL - Paid)</option>
                  <option value="PL">Earned / Paid Leave (PL)</option>
                  <option value="COMP_OFF">Comp-Off (Paid)</option>
                  <option value="UL">Unpaid Leave (LOP)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary mb-1">From</label>
                  <input type="date" value={leaveFrom} onChange={(e) => setLeaveFrom(e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary mb-1">To</label>
                  <input type="date" value={leaveTo} onChange={(e) => setLeaveTo(e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 py-1">
                <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={leaveHalfDay}
                    onChange={(e) => setLeaveHalfDay(e.target.checked)}
                  />
                  <span>Half-Day Leave (0.5d)</span>
                </label>
                {leaveHalfDay && (
                  <select
                    value={leaveHalfSlot}
                    onChange={(e) => setLeaveHalfSlot(e.target.value as 'FIRST_HALF' | 'SECOND_HALF')}
                    className="px-2 py-1 rounded-lg border border-line bg-surface-subtle text-[11px]"
                  >
                    <option value="FIRST_HALF">First Half (Morning)</option>
                    <option value="SECOND_HALF">Second Half (Afternoon)</option>
                  </select>
                )}
              </div>
              <textarea
                rows={2}
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                placeholder="Reason for leave..."
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
              />
              <button
                onClick={() => {
                  const prof = tenantProfiles.find((p) => p.id === leaveStaffId) || tenantProfiles[0];
                  if (!prof || !leaveReason.trim()) return;
                  const res = submitStaffLeave({
                    staffId: prof.id,
                    staffName: prof.fullName,
                    department: prof.department,
                    leaveType,
                    fromDate: leaveFrom,
                    toDate: leaveHalfDay ? leaveFrom : leaveTo,
                    isHalfDay: leaveHalfDay,
                    halfDaySlot: leaveHalfDay ? leaveHalfSlot : undefined,
                    reason: leaveReason.trim(),
                  });
                  if (!res.ok) setBannerMsg({ ok: false, text: res.error || 'Leave submit failed' });
                  else {
                    setLeaveReason('');
                    setBannerMsg({ ok: true, text: `Submitted leave application for ${prof.fullName}.` });
                  }
                }}
                className="w-full py-2 rounded-xl bg-primary text-white font-bold"
              >
                Submit Leave Application
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
            <h3 className="text-sm font-bold text-ink-primary">
              Leave Approval Queue (Auto-updates Muster Roll on Approval)
            </h3>
            <div className="divide-y divide-line">
              {staffLeaves.map((lv) => (
                <div key={lv.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-ink-primary flex items-center gap-2">
                      <span>{lv.staffName}</span>
                      <span className="px-2 py-0.5 rounded bg-surface-subtle border border-line font-mono text-[10px]">
                        {lv.leaveType} &bull; {lv.daysCount}d
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          lv.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : lv.status === 'REJECTED'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {lv.status}
                      </span>
                    </div>
                    <div className="text-ink-secondary mt-0.5">
                      {lv.fromDate} &rarr; {lv.toDate} &bull; &ldquo;{lv.reason}&rdquo;
                    </div>
                  </div>
                  {lv.status === 'PENDING' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => reviewStaffLeave(lv.id, 'APPROVED', actorName)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => reviewStaffLeave(lv.id, 'REJECTED', actorName)}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                  {lv.status === 'APPROVED' && (
                    <button
                      onClick={() => cancelStaffLeave(lv.id, actorName)}
                      className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-bold shrink-0"
                    >
                      Cancel &amp; Restore Balance
                    </button>
                  )}
                </div>
              ))}
            </div>
            {leaveLedger.length > 0 && (
              <div className="pt-3 border-t border-line space-y-1.5">
                <div className="font-bold text-ink-primary">Leave Balance Transaction Ledger</div>
                {leaveLedger.slice(0, 6).map((lg) => (
                  <div key={lg.id} className="text-[11px] flex justify-between text-ink-secondary">
                    <span>{lg.staffName} &bull; {lg.leaveType} [{lg.txType}] &bull; {lg.notes}</span>
                    <span className="font-mono font-bold">{lg.deltaDays > 0 ? `+${lg.deltaDays}` : lg.deltaDays}d (Bal: {lg.balanceAfter}d)</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: ATTENDANCE REGULARIZATION & AUDIT TRAIL */}
      {subTab === 'regularizations' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Request Attendance Correction</h3>
            <select
              value={regStaffId}
              onChange={(e) => setRegStaffId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            >
              {tenantProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={regDate} onChange={(e) => setRegDate(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
              <select value={regType} onChange={(e) => setRegType(e.target.value as any)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle">
                <option value="MISSED_PUNCH">Missed Punch</option>
                <option value="WRONG_STATUS">Wrong Status</option>
                <option value="LATE_WAIVER">Late Waiver</option>
                <option value="SHIFT_CHANGE">Shift Correction</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="time" value={regInTime} onChange={(e) => setRegInTime(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="time" value={regOutTime} onChange={(e) => setRegOutTime(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <textarea
              rows={2}
              value={regReason}
              onChange={(e) => setRegReason(e.target.value)}
              placeholder="Reason for missed punch or late waiver..."
              className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
            <button
              onClick={() => {
                const prof = tenantProfiles.find((p) => p.id === regStaffId) || tenantProfiles[0];
                if (!prof || !regReason.trim()) return;
                const res = submitRegularization({
                  staffId: prof.id,
                  staffName: prof.fullName,
                  department: prof.department,
                  date: regDate,
                  requestType: regType,
                  requestedInTime: regInTime,
                  requestedOutTime: regOutTime,
                  requestedStatus: 'P',
                  reason: regReason.trim(),
                });
                if (!res.ok) setBannerMsg({ ok: false, text: res.error || 'Cannot regularize locked month' });
                else {
                  setRegReason('');
                  setBannerMsg({ ok: true, text: `Submitted regularization request for ${prof.fullName} (${regDate}).` });
                }
              }}
              className="w-full py-2 rounded-xl bg-primary text-white font-bold"
            >
              Submit Correction Request
            </button>
          </div>

          <div className="lg:col-span-2 bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Regularization Queue &amp; Audit Snapshots</h3>
            <div className="divide-y divide-line">
              {regularizations.map((reg) => (
                <div key={reg.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-ink-primary flex items-center gap-2">
                      <span>{reg.staffName}</span>
                      <span className="px-2 py-0.5 rounded bg-surface-subtle border border-line font-mono text-[10px]">
                        {reg.date} &bull; {reg.requestType}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        reg.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : reg.status === 'REJECTED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {reg.status}
                      </span>
                    </div>
                    <div className="text-ink-secondary mt-0.5">
                      Requested: {reg.requestedInTime || '--:--'} - {reg.requestedOutTime || '--:--'} &bull; &ldquo;{reg.reason}&rdquo;
                    </div>
                    {reg.auditBeforeSnapshot && (
                      <div className="text-[10px] font-mono text-ink-muted mt-0.5">
                        Before: {reg.auditBeforeSnapshot.status || 'NONE'} (Fine {currency}{reg.auditBeforeSnapshot.fineAmount || 0})
                        {reg.auditAfterSnapshot ? ` -> After: ${reg.auditAfterSnapshot.status} (Fine ${currency}${reg.auditAfterSnapshot.fineAmount || 0})` : ''}
                      </div>
                    )}
                  </div>
                  {reg.status === 'PENDING' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => reviewRegularization(reg.id, 'APPROVED', actorName)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold"
                      >
                        Approve &amp; Update
                      </button>
                      <button
                        onClick={() => reviewRegularization(reg.id, 'REJECTED', actorName)}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
