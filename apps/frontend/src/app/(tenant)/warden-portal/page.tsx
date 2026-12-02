'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BedDouble,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  DoorClosed,
  ExternalLink,
  Filter,
  HeartHandshake,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Users,
  Utensils,
  Wrench,
} from 'lucide-react';
import { canManageStaffProvisioning } from '@businessos/shared';
import DynamicDropdownConfigModal from '@/components/warden/DynamicDropdownConfigModal';
import WardenInspectionsMaintenancePanel from '@/components/warden/WardenInspectionsMaintenancePanel';
import WardenMovementRollCallPanel from '@/components/warden/WardenMovementRollCallPanel';
import WardenRosterAssetsAnalyticsPanel from '@/components/warden/WardenRosterAssetsAnalyticsPanel';
import WardenWelfareIncidentsEmergencyPanel from '@/components/warden/WardenWelfareIncidentsEmergencyPanel';
import { useAuthStore } from '@/store/auth-store';
import {
  type AcademicYearOption,
  type DateRangeFilter,
  formatINR,
  INITIAL_WARDEN_DROPDOWNS,
  type ShiftFilter,
  useWebCampusStore,
  type WardenRole,
} from '@/store/campus-store';
import { useFinanceStore } from '@/store/finance-store';

type ModuleTab = 'MOVEMENT_ROLLCALL' | 'INSPECTIONS_MAINTENANCE' | 'WELFARE_INCIDENTS' | 'ROSTER_ASSETS_RBAC';

export default function WardenPortalPage() {
  const {
    students,
    buildings,
    leaveRequests,
    gatePasses,
    movements,
    visitors,
    complaints,
    alerts,
    rollCallLogs,
    inspections,
    incidents,
    welfareCases,
    staffRoster,
    messOps,
    wardenFilters,
    dropdownOptions,
    activeWardenRole,
    activeWardenActor,
    deviceSyncStatus,
    lastSyncedAt,
    wardenAuditLogs,
    setWardenFilters,
    resetWardenFilters,
    setActiveWardenRole,
    syncDevices,
    wardenApproveLeave,
    resolveAlert,
  } = useWebCampusStore();

  const { user, activeMembership, previewRoleId } = useAuthStore();
  const isOwnerOrAdmin = canManageStaffProvisioning(activeMembership?.role, previewRoleId);
  const authActorName = user ? `${user.firstName} ${user.lastName}`.trim() : activeWardenActor;
  const reg = dropdownOptions || INITIAL_WARDEN_DROPDOWNS;

  const dynamicFloors = useMemo(() => {
    const map = new Map<string, { value: string; label: string }>();
    reg.floors.forEach((f) => map.set(f.value, { value: f.value, label: f.label }));
    const maxBldgFloor = buildings.reduce((m, b) => Math.max(m, b.totalFloors || 0), 0);
    for (let fl = 1; fl <= maxBldgFloor; fl++) {
      const k = String(fl);
      if (!map.has(k)) map.set(k, { value: k, label: `Floor ${fl}` });
    }
    return Array.from(map.values()).sort((a, b) => Number(a.value) - Number(b.value));
  }, [reg.floors, buildings]);

  const dynamicRooms = useMemo(() => {
    const set = new Set<string>(reg.rooms.map((r) => r.value));
    students.forEach((s) => {
      if (s.isHosteller && s.roomNumber) set.add(s.roomNumber);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [reg.rooms, students]);

  const [configModalOpen, setConfigModalOpen] = useState(false);

  const { expenseBills, budgets, refunds, syncCrossModuleData } = useFinanceStore();
  const hostelFinanceBills = expenseBills.filter((b) => b.costCenter === 'CC-HOSTEL' || b.costCenter === 'CC-MESS');
  const hostelBudget = budgets.find((b) => b.budgetType === 'HOSTEL');
  const pendingRefundClearances = refunds.filter((r) => r.noDuesItems.some((n) => n.department === 'HOSTEL' && !n.cleared)).length;

  const [activeModule, setActiveModule] = useState<ModuleTab>('MOVEMENT_ROLLCALL');
  const [movementSubHint, setMovementSubHint] = useState<'MOVEMENT' | 'LEAVE_QR' | 'ROLL_CALL'>('MOVEMENT');
  const [moduleKey, setModuleKey] = useState(0);
  const [showAllKpis, setShowAllKpis] = useState(true);
  const modulesRef = useRef<HTMLDivElement | null>(null);

  const jumpToModule = (tab: ModuleTab, subHint?: 'MOVEMENT' | 'LEAVE_QR' | 'ROLL_CALL') => {
    setActiveModule(tab);
    if (subHint) {
      setMovementSubHint(subHint);
      setModuleKey((k) => k + 1);
    }
    modulesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Filtered datasets based on Section 1 global filters
  const filteredBuildings = useMemo(
    () =>
      buildings.filter((b) => {
        if (wardenFilters.buildingId !== 'ALL' && b.id !== wardenFilters.buildingId) return false;
        if (wardenFilters.gender !== 'ALL' && b.type !== wardenFilters.gender) return false;
        if (wardenFilters.wardenName !== 'ALL' && b.wardenName !== wardenFilters.wardenName) return false;
        return true;
      }),
    [buildings, wardenFilters],
  );

  const visibleBuildingIds = useMemo(() => new Set(filteredBuildings.map((b) => b.id)), [filteredBuildings]);
  const visibleBuildingNames = useMemo(() => new Set(filteredBuildings.map((b) => b.name)), [filteredBuildings]);

  const filteredHostellers = useMemo(
    () =>
      students.filter((s) => {
        if (!s.isHosteller) return false;
        if (s.buildingId && !visibleBuildingIds.has(s.buildingId)) return false;
        if (wardenFilters.floor !== 'ALL' && s.roomNumber && Number(s.roomNumber[0]) !== wardenFilters.floor) return false;
        if (wardenFilters.roomNumber.trim() && !(s.roomNumber || '').includes(wardenFilters.roomNumber.trim())) return false;
        return true;
      }),
    [students, visibleBuildingIds, wardenFilters.floor, wardenFilters.roomNumber],
  );

  const insideCount = filteredHostellers.filter((s) => s.movementStatus === 'INSIDE_CAMPUS' || s.movementStatus === 'RETURNED').length;
  const outsideCount = filteredHostellers.filter((s) => s.movementStatus === 'OUTSIDE_CAMPUS' || s.movementStatus === 'ON_LEAVE').length;
  const approvedLeavesCount = leaveRequests.filter(
    (l) => l.status === 'WARDEN_APPROVED' && visibleBuildingNames.has(l.buildingName),
  ).length;
  const overduePasses = gatePasses.filter(
    (g) => g.isOverdue && g.status === 'USED' && !g.returnTime && visibleBuildingNames.has(g.buildingName),
  );
  const pendingWarden = leaveRequests.filter(
    (l) => (l.status === 'PARENT_APPROVED' || l.status === 'FORWARDED_TO_CHIEF' || l.status === 'ESCALATED') && visibleBuildingNames.has(l.buildingName),
  );
  const pendingParent = leaveRequests.filter(
    (l) => l.status === 'SUBMITTED' && visibleBuildingNames.has(l.buildingName),
  );
  const activePasses = gatePasses.filter(
    (g) => g.status === 'ACTIVE' && visibleBuildingNames.has(g.buildingName),
  );

  const latestRollCall = rollCallLogs[0];
  const absentCount = rollCallLogs.reduce((acc, l) => (visibleBuildingIds.has(l.buildingId) ? Math.max(acc, l.absentCount) : acc), 0);
  const irregularAttendanceCount = filteredHostellers.filter((s) => s.attendancePct < 80).length;

  const filteredComplaints = complaints.filter((c) => !c.buildingId || visibleBuildingIds.has(c.buildingId));
  const openComplaintsCount = filteredComplaints.filter((c) => c.status !== 'RESOLVED' && c.status !== 'VERIFIED' && c.status !== 'CANCELLED').length;
  const pendingMaintenanceCount = filteredComplaints.filter(
    (c) => ['NEW', 'OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_PARTS', 'WAITING_FOR_APPROVAL'].includes(c.status),
  ).length;

  const activeAlerts = alerts.filter((a) => a.status === 'ACTIVE');
  const criticalAlertsCount = activeAlerts.length;

  const totalCapacity = filteredBuildings.reduce((acc, b) => acc + b.capacity, 0);
  const totalOccupied = filteredBuildings.reduce((acc, b) => acc + b.occupancy, 0);
  const availableBeds = Math.max(0, totalCapacity - totalOccupied);
  const occupancyPct = totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0;

  const insideVisitors = visitors.filter((v) => v.status === 'INSIDE');
  const todaysVisitorsCount = visitors.length;

  const avgHygienePct = inspections.length > 0 ? Math.round(inspections.reduce((acc, i) => acc + i.scorePct, 0) / inspections.length) : 100;
  const totalMaintSpend = filteredComplaints.reduce((acc, c) => acc + (c.expenseINR || 0), 0);

  const dutyStaff = staffRoster.filter(
    (stf) =>
      (wardenFilters.shift === 'ALL' || stf.shift === wardenFilters.shift) &&
      (wardenFilters.buildingId === 'ALL' || stf.buildingId === wardenFilters.buildingId),
  );

  const kpiCards = [
    { label: 'Total Hostel Residents', value: filteredHostellers.length, trend: 'Across active blocks', tone: 'slate', action: () => jumpToModule('INSPECTIONS_MAINTENANCE') },
    { label: 'Currently Inside Campus', value: insideCount, trend: `${filteredHostellers.length ? Math.round((insideCount / filteredHostellers.length) * 100) : 100}% in campus`, tone: 'emerald', action: () => jumpToModule('MOVEMENT_ROLLCALL', 'MOVEMENT') },
    { label: 'Currently Outside Campus', value: outsideCount, trend: 'Gate scan verified', tone: 'amber', action: () => jumpToModule('MOVEMENT_ROLLCALL', 'MOVEMENT') },
    { label: 'Approved Leaves', value: approvedLeavesCount, trend: 'Active sanction', tone: 'blue', action: () => jumpToModule('MOVEMENT_ROLLCALL', 'LEAVE_QR') },
    { label: 'Overdue Returns', value: overduePasses.length, trend: overduePasses.length > 0 ? 'Action required' : 'All on time', tone: overduePasses.length > 0 ? 'red' : 'emerald', action: () => jumpToModule('MOVEMENT_ROLLCALL', 'MOVEMENT') },
    { label: 'Pending Warden Approvals', value: pendingWarden.length, trend: 'Parent verified first', tone: 'indigo', action: () => jumpToModule('MOVEMENT_ROLLCALL', 'LEAVE_QR') },
    { label: 'Pending Parent Approvals', value: pendingParent.length, trend: 'Awaiting family OTP', tone: 'slate', action: () => jumpToModule('MOVEMENT_ROLLCALL', 'LEAVE_QR') },
    { label: 'Active QR Gate Passes', value: activePasses.length, trend: 'Single-use protected', tone: 'emerald', action: () => jumpToModule('MOVEMENT_ROLLCALL', 'LEAVE_QR') },
    { label: 'Absent Students (Roll Call)', value: absentCount, trend: latestRollCall ? `${latestRollCall.session} log` : 'Latest session', tone: absentCount > 0 ? 'amber' : 'emerald', action: () => jumpToModule('MOVEMENT_ROLLCALL', 'ROLL_CALL') },
    { label: 'Attendance Irregularities', value: irregularAttendanceCount, trend: '< 80% attendance', tone: 'amber', action: () => jumpToModule('MOVEMENT_ROLLCALL', 'ROLL_CALL') },
    { label: 'Open Hostel Complaints', value: openComplaintsCount, trend: 'Live grievance queue', tone: 'red', action: () => jumpToModule('INSPECTIONS_MAINTENANCE') },
    { label: 'Critical Security Alerts', value: criticalAlertsCount, trend: criticalAlertsCount > 0 ? 'Unresolved alerts' : 'All clear', tone: criticalAlertsCount > 0 ? 'red' : 'emerald', action: () => jumpToModule('WELFARE_INCIDENTS') },
    { label: 'Pending Maintenance', value: pendingMaintenanceCount, trend: `${formatINR(totalMaintSpend)} spend`, tone: 'amber', action: () => jumpToModule('INSPECTIONS_MAINTENANCE') },
    { label: 'Available Hostel Beds', value: availableBeds, trend: `Of ${totalCapacity} total`, tone: 'emerald', action: () => jumpToModule('INSPECTIONS_MAINTENANCE') },
    { label: 'Hostel Occupancy %', value: `${occupancyPct}%`, trend: `${totalOccupied} beds occupied`, tone: 'blue', action: () => jumpToModule('INSPECTIONS_MAINTENANCE') },
    { label: "Today's Visitor Count", value: todaysVisitorsCount, trend: `${insideVisitors.length} currently inside`, tone: 'indigo', action: () => jumpToModule('WELFARE_INCIDENTS') },
  ];

  const toneClass = (tone: string) => {
    switch (tone) {
      case 'red':
        return 'bg-red-50/70 border-red-200 text-red-700';
      case 'emerald':
        return 'bg-emerald-50/60 border-emerald-200 text-emerald-700';
      case 'amber':
        return 'bg-amber-50/70 border-amber-200 text-amber-800';
      case 'indigo':
        return 'bg-indigo-50/70 border-indigo-200 text-indigo-700';
      case 'blue':
        return 'bg-blue-50/70 border-blue-200 text-blue-700';
      default:
        return 'bg-surface-card border-line text-ink-primary';
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* SECTION 1: COMMAND HEADER & GLOBAL FILTERS */}
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-ink-primary tracking-tight">
                  Hostel Operations & Student Safety Command Center
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Gate & Roll Call {deviceSyncStatus} • {lastSyncedAt}
                </span>
              </div>
              <p className="text-xs text-ink-secondary mt-1">
                Unified Chief Warden & Campus Safety Command • Active Role:{' '}
                <strong className="text-ink-primary">{activeWardenActor}</strong> ({activeWardenRole})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={syncDevices}
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle hover:bg-surface-card text-xs font-semibold text-ink-primary inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync Scanners
            </button>
            <button
              onClick={() => jumpToModule('MOVEMENT_ROLLCALL', 'LEAVE_QR')}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              Review Pending Approvals ({pendingWarden.length})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Global Dynamic Filters Row (Owner / Admin Configurable) */}
        <div className="pt-4 border-t border-line space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            <select
              aria-label="Academic Year"
              value={wardenFilters.academicYear}
              onChange={(e) => setWardenFilters({ academicYear: e.target.value as AcademicYearOption })}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary"
            >
              {reg.academicYears.map((ay) => (
                <option key={ay.id} value={ay.value}>
                  {ay.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Hostel Building"
              value={wardenFilters.buildingId}
              onChange={(e) => setWardenFilters({ buildingId: e.target.value })}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary"
            >
              <option value="ALL">All Hostels ({buildings.length})</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Floor"
              value={String(wardenFilters.floor)}
              onChange={(e) => setWardenFilters({ floor: e.target.value === 'ALL' ? 'ALL' : Number(e.target.value) })}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary"
            >
              <option value="ALL">All Floors</option>
              {dynamicFloors.map((fl) => (
                <option key={fl.value} value={fl.value}>
                  {fl.label}
                </option>
              ))}
            </select>

            <div className="relative">
              <input
                aria-label="Room filter"
                list="warden-dynamic-rooms"
                value={wardenFilters.roomNumber}
                onChange={(e) => setWardenFilters({ roomNumber: e.target.value })}
                placeholder={`Room # (${dynamicRooms.length})`}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              />
              <datalist id="warden-dynamic-rooms">
                {dynamicRooms.map((rm) => (
                  <option key={rm} value={rm} />
                ))}
              </datalist>
            </div>

            <select
              aria-label="Gender"
              value={wardenFilters.gender}
              onChange={(e) => setWardenFilters({ gender: e.target.value })}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary"
            >
              <option value="ALL">All Categories ({reg.genders.length})</option>
              {reg.genders.map((g) => (
                <option key={g.id} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Shift"
              value={wardenFilters.shift}
              onChange={(e) => setWardenFilters({ shift: e.target.value as ShiftFilter })}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary"
            >
              <option value="ALL">All Shifts</option>
              {reg.shifts.map((sh) => (
                <option key={sh.id} value={sh.value}>
                  {sh.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Role Context Switcher"
              value={activeWardenRole}
              onChange={(e) => setActiveWardenRole(e.target.value as WardenRole)}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 font-bold"
            >
              {reg.roles.map((r) => (
                <option key={r.id} value={r.value}>
                  Role: {r.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={resetWardenFilters}
                className="flex-1 px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle hover:bg-surface-card font-semibold text-ink-secondary inline-flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
              <button
                type="button"
                onClick={() => setConfigModalOpen(true)}
                title={isOwnerOrAdmin ? 'Configure Dropdown Options (Owner / Principal)' : 'Owner / Admin Access Only'}
                className={`px-2.5 py-1.5 text-xs rounded-xl border font-bold inline-flex items-center justify-center gap-1 transition shrink-0 ${
                  isOwnerOrAdmin
                    ? 'border-indigo-200 bg-indigo-600 text-white hover:bg-indigo-700'
                    : 'border-line bg-surface-subtle text-ink-muted'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{isOwnerOrAdmin ? 'Manage' : 'View'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <DynamicDropdownConfigModal
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        isOwnerOrAdmin={isOwnerOrAdmin}
        actorName={authActorName}
      />

      {/* SECTION 2: CRITICAL SAFETY & SECURITY ALERTS BANNER */}
      {activeAlerts.length > 0 && (
        <div className="bg-red-50/90 border border-red-200 rounded-3xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-red-900 font-extrabold text-sm">
              <ShieldAlert className="w-5 h-5 text-red-600" />
              Active Safety & Overdue Security Alerts ({activeAlerts.length})
            </div>
            <Link href="/hostel-complaints" className="text-xs font-bold text-red-700 hover:underline inline-flex items-center gap-1">
              Open SOS & Escalation Desk <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeAlerts.map((a) => (
              <div key={a.id} className="bg-white border border-red-200 rounded-2xl p-3.5 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      a.severity === 'CRITICAL' ? 'bg-red-600 text-white' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {a.severity}
                    </span>
                    <span className="text-xs font-bold text-ink-primary">{a.title}</span>
                  </div>
                  <p className="text-[11px] text-ink-secondary mt-1">{a.description}</p>
                  <span className="text-[10px] text-ink-muted">{a.raisedAt} • {a.raisedBy}</span>
                </div>
                <button
                  onClick={() => resolveAlert(a.id)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold shrink-0"
                >
                  Resolve
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: 16 OPERATIONAL KPI CARDS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-ink-primary uppercase tracking-wider">
            Operational Telemetry & Safety KPIs (16 Live Metrics — Click to Drill Down)
          </h2>
          <button
            onClick={() => setShowAllKpis((v) => !v)}
            className="text-xs font-semibold text-primary hover:underline"
          >
            {showAllKpis ? 'Compact Top 8' : 'Expand All 16 KPIs'}
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-4 gap-3">
          {(showAllKpis ? kpiCards : kpiCards.slice(0, 8)).map((k) => (
            <button
              key={k.label}
              onClick={k.action}
              className={`text-left rounded-2xl p-4 border shadow-card transition-all hover:scale-[1.01] ${toneClass(k.tone)}`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wide opacity-80 truncate">{k.label}</div>
              <div className="text-2xl font-extrabold mt-1">{k.value}</div>
              <div className="text-[11px] font-medium mt-1 opacity-85 truncate">{k.trend}</div>
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 4: LIVE HOSTEL OPERATIONS (OCCUPANCY + VISITORS & DUTY STAFF) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-ink-primary">Live Block Occupancy & Safety Overview</h2>
            <Link href="/hostel" className="text-xs font-semibold text-primary hover:underline">Manage Buildings & Beds →</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredBuildings.map((b) => {
              const pct = Math.round((b.occupancy / b.capacity) * 100);
              return (
                <div
                  key={b.id}
                  onClick={() => setWardenFilters({ buildingId: wardenFilters.buildingId === b.id ? 'ALL' : b.id })}
                  className={`cursor-pointer rounded-2xl p-4 border transition-all ${
                    wardenFilters.buildingId === b.id ? 'border-slate-900 bg-surface-subtle' : 'border-line bg-surface-subtle/50 hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-bold text-ink-primary">{b.name} ({b.code})</div>
                      <div className="text-[11px] text-ink-muted">{b.type} • {b.wardenName}</div>
                    </div>
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {b.occupancy}/{b.capacity}
                    </span>
                  </div>
                  <div className="h-2 bg-line/60 rounded-full overflow-hidden mt-3">
                    <div className="h-full bg-slate-900 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-ink-secondary mt-2">
                    <span>{pct}% occupied</span>
                    <span>{b.capacity - b.occupancy} beds free</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-extrabold text-ink-primary uppercase tracking-wider">Visitors Inside ({insideVisitors.length})</h3>
              <Link href="/gate-security" className="text-[11px] font-semibold text-primary hover:underline">Gate Console</Link>
            </div>
            <div className="space-y-2">
              {insideVisitors.map((v) => (
                <div key={v.id} className="p-2.5 rounded-xl bg-surface-subtle border border-line text-xs">
                  <div className="font-bold text-ink-primary">{v.name} ({v.passNumber})</div>
                  <div className="text-[11px] text-ink-muted">Meeting: {v.personToMeet} • In: {v.entryTime}</div>
                </div>
              ))}
              {insideVisitors.length === 0 && <div className="text-xs text-ink-muted">Zero visitors currently inside campus.</div>}
            </div>
          </div>

          <div className="pt-3 border-t border-line">
            <h3 className="text-xs font-extrabold text-ink-primary uppercase tracking-wider mb-2">On-Duty Shift Roster ({dutyStaff.filter((s) => s.onDutyToday).length})</h3>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {dutyStaff.slice(0, 4).map((stf) => (
                <div key={stf.id} className="flex items-center justify-between text-xs py-1">
                  <span className="font-semibold text-ink-primary truncate">{stf.name}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                    {stf.shift} • {stf.roleCategory.split('_')[0]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 5: PENDING ACTIONS QUEUE */}
      <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-ink-primary">Priority Warden Action Queue</h2>
          <span className="text-xs text-ink-muted">
            {pendingWarden.length} Outing • {overduePasses.length} Overdue • {incidents.filter((i) => i.status !== 'CLOSED' && i.status !== 'RESOLVED').length} Open Incidents • {pendingMaintenanceCount} Maintenance
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {pendingWarden.slice(0, 3).map((lr) => (
            <div key={lr.id} className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-200 flex flex-col justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-indigo-950">{lr.studentName} • {lr.leaveType}</div>
                <div className="text-[11px] text-indigo-800">{lr.buildingName} Rm {lr.roomNumber} • {lr.destination}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => wardenApproveLeave(lr.id)}
                  className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                >
                  Approve & Issue QR
                </button>
                <button
                  onClick={() => jumpToModule('MOVEMENT_ROLLCALL', 'LEAVE_QR')}
                  className="text-[11px] font-semibold text-indigo-700 hover:underline"
                >
                  Inspect
                </button>
              </div>
            </div>
          ))}
          {overduePasses.slice(0, 2).map((gp) => (
            <div key={gp.id} className="p-3.5 rounded-2xl bg-red-50/60 border border-red-200 flex flex-col justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-red-900">Overdue Return: {gp.studentName}</div>
                <div className="text-[11px] text-red-700">{gp.buildingName} Rm {gp.roomNumber} • Exited {gp.exitTime}</div>
              </div>
              <button
                onClick={() => jumpToModule('MOVEMENT_ROLLCALL', 'MOVEMENT')}
                className="self-start px-3 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold"
              >
                Open Movement Triage
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 6: MODULAR OPERATIONS WORKSPACE + EXISTING MODULE DEEP LINKS */}
      <div ref={modulesRef} className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'MOVEMENT_ROLLCALL', label: 'Movement, Leave QR & Roll Call', icon: QrCode },
              { id: 'INSPECTIONS_MAINTENANCE', label: 'Inspections, Maintenance & Beds', icon: Wrench },
              { id: 'WELFARE_INCIDENTS', label: 'Welfare, Incidents & Emergency', icon: HeartHandshake },
              { id: 'ROSTER_ASSETS_RBAC', label: 'Staff, Mess, Assets & RBAC', icon: Users },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeModule === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveModule(t.id as ModuleTab)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-all ${
                    active ? 'bg-slate-900 text-white border-slate-900' : 'bg-surface-subtle text-ink-secondary border-line hover:text-ink-primary'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <Link href="/hostel-attendance" className="px-2.5 py-1 rounded-lg border border-line bg-surface-subtle text-ink-primary hover:bg-surface-card">Roll Call Page</Link>
            <Link href="/leave-approvals" className="px-2.5 py-1 rounded-lg border border-line bg-surface-subtle text-ink-primary hover:bg-surface-card">Leaves Desk</Link>
            <Link href="/mess-management" className="px-2.5 py-1 rounded-lg border border-line bg-surface-subtle text-ink-primary hover:bg-surface-card">Mess Menu</Link>
            <Link href="/hostel-complaints" className="px-2.5 py-1 rounded-lg border border-line bg-surface-subtle text-ink-primary hover:bg-surface-card">Complaints SOS</Link>
          </div>
        </div>

        {activeModule === 'MOVEMENT_ROLLCALL' && (
          <WardenMovementRollCallPanel
            key={moduleKey}
            selectedBuildingId={wardenFilters.buildingId}
            initialSubTab={movementSubHint}
          />
        )}
        {activeModule === 'INSPECTIONS_MAINTENANCE' && (
          <WardenInspectionsMaintenancePanel selectedBuildingId={wardenFilters.buildingId} />
        )}
        {activeModule === 'WELFARE_INCIDENTS' && (
          <WardenWelfareIncidentsEmergencyPanel selectedBuildingId={wardenFilters.buildingId} />
        )}
        {activeModule === 'ROSTER_ASSETS_RBAC' && (
          <WardenRosterAssetsAnalyticsPanel selectedBuildingId={wardenFilters.buildingId} />
        )}
      </div>

      {/* SECTION 7 & SECTION 8: RECENT AUDIT TIMELINE + HOSTEL PERFORMANCE ANALYTICS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Section 7 */}
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-ink-primary inline-flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> Recent Operational Activity & Audit Timeline
            </h2>
            <span className="text-xs text-ink-muted">{wardenAuditLogs.length} entries</span>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {wardenAuditLogs.slice(0, 8).map((ev) => (
              <div key={ev.id} className="p-3 rounded-2xl bg-surface-subtle border border-line text-xs flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-ink-primary">{ev.module} • {ev.action.replace(/_/g, ' ')}</div>
                  <div className="text-ink-secondary">{ev.details}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] font-semibold text-indigo-700">{ev.actor}</div>
                  <div className="text-[10px] text-ink-muted font-mono">{ev.timestamp}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 8 */}
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4">
          <h2 className="text-sm font-extrabold text-ink-primary">Hostel Compliance, Safety & Performance Analytics</h2>
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Overall Hostel Bed Utilization</span>
                <span>{occupancyPct}% ({totalOccupied}/{totalCapacity})</span>
              </div>
              <div className="h-2.5 bg-surface-subtle rounded-full overflow-hidden">
                <div className="h-full bg-slate-900 rounded-full" style={{ width: `${occupancyPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Room & Sanitation Hygiene Index</span>
                <span>{avgHygienePct}%</span>
              </div>
              <div className="h-2.5 bg-surface-subtle rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${avgHygienePct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Mess Kitchen Hygiene & Audit Compliance</span>
                <span>{messOps.hygieneScorePct}%</span>
              </div>
              <div className="h-2.5 bg-surface-subtle rounded-full overflow-hidden">
                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${messOps.hygieneScorePct}%` }} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="p-3 rounded-xl bg-surface-subtle border border-line text-center">
                <div className="text-base font-extrabold text-ink-primary">{formatINR(totalMaintSpend)}</div>
                <div className="text-[10px] text-ink-muted font-semibold">Maint. Spend</div>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line text-center">
                <div className="text-base font-extrabold text-ink-primary">{welfareCases.length}</div>
                <div className="text-[10px] text-ink-muted font-semibold">Welfare Cases</div>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line text-center">
                <div className="text-base font-extrabold text-ink-primary">{incidents.length}</div>
                <div className="text-[10px] text-ink-muted font-semibold">Logged Incidents</div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200 flex items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-teal-900">Bursar Hostel Finance Bridge</div>
                <div className="text-[10px] text-teal-800">
                  {hostelFinanceBills.length} hostel/mess bills queued • Budget: {formatINR(hostelBudget?.approvedExpenditure || 0)} • {pendingRefundClearances} checkout No-Dues
                </div>
              </div>
              <button
                onClick={() => syncCrossModuleData()}
                className="px-2.5 py-1.5 rounded-lg bg-teal-700 text-white font-semibold text-[11px] shrink-0"
              >
                Sync to Bursar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
