'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Barcode,
  BedDouble,
  Bell,
  BookOpen,
  Building2,
  CalendarCheck,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  ClipboardList,
  Clock,
  Compass,
  CreditCard,
  Eye,
  FileCheck,
  FileText,
  Filter,
  GraduationCap,
  HeartPulse,
  Home,
  IndianRupee,
  Lock,
  MapPin,
  MessageSquare,
  PieChart,
  Shield,
  Sparkles,
  Timer,
  TrendingUp,
  UserCheck,
  Users,
  UserX,
  Utensils,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { formatINR, type StreamType, useWebCampusStore } from '@/store/campus-store';
import { useExaminationStore } from '@/store/examination-store';
import { useSeatingPlannerStore } from '@/store/seating-planner-store';
import { useCollegeAdmissionsStore } from '@/store/college-admissions-store';
import { useTimetableStore } from '@/store/timetable-store';
import { useFinanceStore } from '@/store/finance-store';

type DashboardTab = 'overview' | 'hostel' | 'admissions' | 'academics' | 'financial' | 'safety';
type StreamFilter = 'ALL' | StreamType;
type ScholarFilter = 'ALL' | 'HOSTELLER' | 'DAY_SCHOLAR';

/* ═══════════════════════════════════════════════════════════════════════════
   REUSABLE VISUAL PRIMITIVES (Static Tailwind Classes Only)
   ═══════════════════════════════════════════════════════════════════════════ */

interface KPICardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  trend?: { value: string; positive: boolean };
  href?: string;
  alertRing?: boolean;
}

function KPICard({ label, value, subtitle, icon: Icon, iconBg, iconColor, trend, href, alertRing }: KPICardProps) {
  const card = (
    <div
      className={`bg-surface-card p-4 rounded-2xl border shadow-card flex items-start gap-3.5 transition-all duration-150 hover:shadow-md ${
        alertRing ? 'border-rose-300 ring-1 ring-rose-300/60' : 'border-line'
      } ${href ? 'cursor-pointer hover:border-teal-500/60 group' : ''}`}
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
        <Icon className={`w-5 h-5 ${iconColor}`} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary truncate">{label}</span>
          {href && <ChevronRight className="w-3.5 h-3.5 text-ink-muted opacity-0 group-hover:opacity-100 transition shrink-0" />}
        </div>
        <div className="text-xl font-bold text-ink-primary mt-0.5 leading-tight">{value}</div>
        {(subtitle || trend) && (
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {trend && (
              <span className={`text-[10px] font-bold inline-flex items-center gap-0.5 ${trend.positive ? 'text-emerald-600' : 'text-rose-600'}`}>
                {trend.positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {trend.value}
              </span>
            )}
            {subtitle && <span className="text-[11px] text-ink-muted truncate">{subtitle}</span>}
          </div>
        )}
      </div>
    </div>
  );
  return href ? <Link href={href}>{card}</Link> : card;
}

function SectionHeader({
  title,
  subtitle,
  icon: Icon,
  action,
  badge,
}: {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  action?: { label: string; href: string };
  badge?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 text-teal-600" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-ink-primary truncate">{title}</h2>
            {badge && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200/60">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="text-[11px] text-ink-secondary truncate">{subtitle}</p>}
        </div>
      </div>
      {action && (
        <Link href={action.href} className="text-[11px] font-semibold text-teal-600 hover:underline flex items-center gap-0.5 shrink-0">
          {action.label} <ChevronRight className="w-3 h-3" />
        </Link>
      )}
    </div>
  );
}

function MiniDonutChart({
  segments,
  size = 114,
  centerLabel = 'Total',
}: {
  segments: { value: number; color: string; label: string }[];
  size?: number;
  centerLabel?: string;
}) {
  const total = segments.reduce((a, b) => a + b.value, 0);
  const r = (size - 14) / 2;
  const cx = size / 2;
  const cy = size / 2;

  if (total === 0) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-full border-4 border-slate-100 flex flex-col items-center justify-center text-[10px] text-ink-muted"
      >
        <span>0</span>
        <span>{centerLabel}</span>
      </div>
    );
  }

  const nonZero = segments.filter((s) => s.value > 0);
  let cumAngle = -90;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      {nonZero.length === 1 ? (
        <circle cx={cx} cy={cy} r={r} fill={nonZero[0].color} />
      ) : (
        nonZero.map((seg, i) => {
          const angle = (seg.value / total) * 360;
          const startRad = (cumAngle * Math.PI) / 180;
          const endRad = ((cumAngle + angle) * Math.PI) / 180;
          cumAngle += angle;
          const largeArc = angle > 180 ? 1 : 0;
          const x1 = cx + r * Math.cos(startRad);
          const y1 = cy + r * Math.sin(startRad);
          const x2 = cx + r * Math.cos(endRad);
          const y2 = cy + r * Math.sin(endRad);
          return (
            <path
              key={i}
              d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`}
              fill={seg.color}
              stroke="white"
              strokeWidth="2"
            />
          );
        })
      )}
      <circle cx={cx} cy={cy} r={r * 0.56} fill="white" />
      <text x={cx} y={cy - 2} textAnchor="middle" fontSize="14" fontWeight="700" fill="#0F172A">
        {total}
      </text>
      <text x={cx} y={cy + 11} textAnchor="middle" fontSize="8.5" fill="#64748B">
        {centerLabel}
      </text>
    </svg>
  );
}

function MiniBarChart({
  bars,
  height = 96,
}: {
  bars: { label: string; value: number; color: string; max?: number; hint?: string }[];
  height?: number;
}) {
  const maxVal = Math.max(...bars.map((b) => b.max ?? b.value), 1);
  const barW = Math.max(18, Math.min(36, 210 / Math.max(bars.length, 1)));
  const gap = 10;
  const svgW = bars.length * (barW + gap) + 12;

  return (
    <svg width="100%" height={height + 28} viewBox={`0 0 ${svgW} ${height + 28}`} preserveAspectRatio="xMidYMid meet">
      {bars.map((bar, i) => {
        const capH = bar.max ? Math.max(6, (bar.max / maxVal) * (height - 14)) : 0;
        const barH = Math.max(bar.value > 0 ? 6 : 2, (bar.value / maxVal) * (height - 14));
        const x = i * (barW + gap) + 8;
        const y = height - barH;
        const capY = height - capH;
        return (
          <g key={bar.label}>
            {bar.max !== undefined && (
              <rect x={x} y={capY} width={barW} height={capH} rx={5} fill="#F1F5F9" />
            )}
            <rect x={x} y={y} width={barW} height={barH} rx={5} fill={bar.color} opacity={0.9} />
            <text x={x + barW / 2} y={height + 13} textAnchor="middle" fontSize="8" fontWeight="600" fill="#64748B">
              {bar.label}
            </text>
            <text x={x + barW / 2} y={Math.max(9, y - 4)} textAnchor="middle" fontSize="8" fontWeight="700" fill="#1E293B">
              {bar.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function MiniSparkline({
  data,
  labels,
  color = '#0F766E',
  height = 56,
}: {
  data: number[];
  labels?: string[];
  color?: string;
  height?: number;
}) {
  if (data.length < 2) return null;
  const width = 460;
  const max = Math.max(...data, 100);
  const min = Math.min(...data, 70);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = 6 + (i / (data.length - 1)) * (width - 12);
    const y = height - ((v - min) / range) * (height - 10) - 5;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const areaPath = `M 6,${height} L ${pts.join(' L ')} L ${width - 6},${height} Z`;
  const lastPt = pts[pts.length - 1].split(',');
  const gradId = `rc-spk-${color.replace('#', '')}`;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-16 overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} />
        <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={Number(lastPt[0])} cy={Number(lastPt[1])} r="4" fill={color} stroke="white" strokeWidth="1.5" />
      </svg>
      {labels && labels.length > 0 && (
        <div className="flex justify-between text-[10px] text-ink-muted mt-1 px-1">
          {labels.map((lbl, idx) => (
            <span key={idx}>{lbl}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function ProgressRing({ pct, size = 72, strokeW = 6, color = '#0F766E' }: { pct: number; size?: number; strokeW?: number; color?: string }) {
  const safePct = Math.max(0, Math.min(pct, 100));
  const r = (size - strokeW) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (safePct / 100) * circ;
  return (
    <svg width={size} height={size} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="#E2E8F0" strokeWidth={strokeW} fill="none" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={color}
        strokeWidth={strokeW}
        fill="none"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x={size / 2} y={size / 2 + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A">
        {Math.round(safePct)}%
      </text>
    </svg>
  );
}

const STREAM_STYLE_MAP: Record<StreamType, { dot: string; bar: string; badge: string }> = {
  SCIENCE: { dot: 'bg-teal-500', bar: 'bg-teal-500', badge: 'bg-teal-50 text-teal-700 border-teal-200' },
  COMMERCE: { dot: 'bg-indigo-500', bar: 'bg-indigo-500', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  ARTS: { dot: 'bg-amber-500', bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
};

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN RESIDENTIAL COLLEGE ERP SMART ANALYTICS DASHBOARD
   ═══════════════════════════════════════════════════════════════════════════ */

export function ResidentialCollegeDashboard() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [streamFilter, setStreamFilter] = useState<StreamFilter>('ALL');
  const [scholarFilter, setScholarFilter] = useState<ScholarFilter>('ALL');
  const [watchlistMode, setWatchlistMode] = useState<'AT_RISK' | 'TOP_MERIT'>('AT_RISK');

  // Campus / Hostel / Gate / Safety Store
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
    messOps,
    messMenus,
    inspections,
    incidents,
    welfareCases,
    staffRoster,
    announcements,
    drills,
    deviceSyncStatus,
    lastSyncedAt,
    syncDevices,
  } = useWebCampusStore();

  // Admissions Store
  const { sessions, seatMatrix, enquiries, applications, payments, scholarships } = useCollegeAdmissionsStore();

  // Examination & Seating Stores
  const { examinations, results, generatedReportCards, marksEntries } = useExaminationStore();
  const { rooms: physExamRooms, plans: seatingPlans, allocations: seatAllocations } = useSeatingPlannerStore();

  // Timetable Store
  const { timetables, teachers, substitutes, deliveryLogs } = useTimetableStore();

  // Unified Finance Store (INR Master Ledger)
  const {
    accounts: financeAccounts,
    expenseBills: financeExpenseBills,
    budgets: financeBudgets,
    refunds: financeRefunds,
    concessions: financeConcessions,
  } = useFinanceStore();

  // ── Filtered Scholar Subset ──
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (streamFilter !== 'ALL' && s.stream !== streamFilter) return false;
      if (scholarFilter === 'HOSTELLER' && !s.isHosteller) return false;
      if (scholarFilter === 'DAY_SCHOLAR' && s.isHosteller) return false;
      return true;
    });
  }, [students, streamFilter, scholarFilter]);

  // ── Computed Comprehensive Analytics ──
  const analytics = useMemo(() => {
    const scope = filteredStudents;
    const totalStudents = scope.length;
    const hostellers = scope.filter((s) => s.isHosteller).length;
    const dayScholars = scope.filter((s) => !s.isHosteller).length;
    const insideCampus = scope.filter((s) => s.movementStatus === 'INSIDE_CAMPUS').length;
    const outsideCampus = scope.filter((s) => s.movementStatus === 'OUTSIDE_CAMPUS').length;
    const onLeave = scope.filter((s) => s.movementStatus === 'ON_LEAVE').length;

    const totalOccupancy = buildings.reduce((a, b) => a + b.occupancy, 0);
    const totalCapacity = buildings.reduce((a, b) => a + b.capacity, 0);
    const occupancyPct = totalCapacity > 0 ? (totalOccupancy / totalCapacity) * 100 : 0;
    const availableBeds = totalCapacity - totalOccupancy;

    const boysHostels = buildings.filter((b) => b.type === 'BOYS');
    const girlsHostels = buildings.filter((b) => b.type === 'GIRLS');
    const boysOccupancy = boysHostels.reduce((a, b) => a + b.occupancy, 0);
    const boysCapacity = boysHostels.reduce((a, b) => a + b.capacity, 0);
    const girlsOccupancy = girlsHostels.reduce((a, b) => a + b.occupancy, 0);
    const girlsCapacity = girlsHostels.reduce((a, b) => a + b.capacity, 0);

    const pendingWardenApprovals = leaveRequests.filter((l) => l.status === 'PARENT_APPROVED' || l.status === 'FORWARDED_TO_CHIEF').length;
    const pendingParentApprovals = leaveRequests.filter((l) => l.status === 'SUBMITTED').length;
    const activePasses = gatePasses.filter((p) => p.status === 'ACTIVE').length;
    const overdueReturns = gatePasses.filter((p) => p.isOverdue).length;
    const visitorsInside = visitors.filter((v) => v.status === 'INSIDE').length;
    const totalVisitorsToday = visitors.length;

    const closedStatuses = ['RESOLVED', 'COMPLETED', 'VERIFIED', 'CANCELLED'];
    const openComplaints = complaints.filter((c) => !closedStatuses.includes(c.status)).length;
    const criticalComplaints = complaints.filter((c) => c.priority === 'CRITICAL' && !closedStatuses.includes(c.status)).length;
    const maintenancePending = complaints.filter((c) => ['OPEN', 'NEW', 'ASSIGNED', 'WAITING_FOR_PARTS'].includes(c.status)).length;
    const totalMaintenanceExpenseINR = complaints.reduce((a, c) => a + (c.expenseINR || 0), 0);

    const activeAlerts = alerts.filter((a) => a.status === 'ACTIVE').length;
    const criticalAlerts = alerts.filter((a) => a.severity === 'CRITICAL' && a.status === 'ACTIVE').length;

    const sciStudents = scope.filter((s) => s.stream === 'SCIENCE').length;
    const comStudents = scope.filter((s) => s.stream === 'COMMERCE').length;
    const artStudents = scope.filter((s) => s.stream === 'ARTS').length;

    const scopeIds = new Set(scope.map((s) => s.id));
    const scopedFinAccounts = financeAccounts.filter((a) => scopeIds.has(a.studentId));
    const useLiveLedger = scopedFinAccounts.length > 0;
    const totalFeesDue = useLiveLedger
      ? scopedFinAccounts.reduce((a, acc) => a + acc.totalBilled, 0)
      : scope.reduce((a, s) => a + s.totalFeesINR, 0);
    const totalFeesPaid = useLiveLedger
      ? scopedFinAccounts.reduce((a, acc) => a + acc.totalCollected, 0)
      : scope.reduce((a, s) => a + s.feesPaidINR, 0);
    const feeCollectionPct = totalFeesDue > 0 ? (totalFeesPaid / totalFeesDue) * 100 : 0;
    const outstandingFees = useLiveLedger
      ? scopedFinAccounts.reduce((a, acc) => a + acc.totalOutstanding, 0)
      : totalFeesDue - totalFeesPaid;
    const feesDefaulters = useLiveLedger
      ? scopedFinAccounts.filter((acc) => acc.totalCollected < acc.totalBilled * 0.5 && acc.totalOutstanding > 0).length
      : scope.filter((s) => s.feesPaidINR < s.totalFeesINR * 0.5).length;
    const fullyPaidScholars = useLiveLedger
      ? scopedFinAccounts.filter((acc) => acc.totalOutstanding <= 0).length
      : scope.filter((s) => s.feesPaidINR >= s.totalFeesINR).length;
    const installmentScholars = useLiveLedger
      ? scopedFinAccounts.filter((acc) => acc.totalCollected > 0 && acc.totalOutstanding > 0).length
      : scope.filter((s) => s.feesPaidINR > 0 && s.feesPaidINR < s.totalFeesINR).length;
    const totalConcessionsINR = useLiveLedger
      ? scopedFinAccounts.reduce((a, acc) => a + acc.totalConcessions, 0)
      : financeConcessions.filter((c) => c.status === 'APPROVED').reduce((a, c) => a + c.approvedAmount, 0);
    const pendingRefundCount = financeRefunds.filter(
      (r) => r.status === 'REQUESTED' || r.status === 'VERIFIED' || r.status === 'APPROVED',
    ).length;
    const hostelCostBillsINR = financeExpenseBills
      .filter((b) => (b.costCenter === 'CC-HOSTEL' || b.costCenter === 'CC-MESS') && b.status !== 'REJECTED')
      .reduce((a, b) => a + b.netPayable, 0);
    const totalBudgetApprovedINR = financeBudgets.reduce((a, b) => a + b.approvedExpenditure, 0);
    const totalBudgetUtilizedINR = financeExpenseBills
      .filter((b) => b.budgetId && b.status !== 'REJECTED')
      .reduce((a, b) => a + b.netPayable, 0);

    const avgAttendance = totalStudents > 0 ? scope.reduce((a, s) => a + s.attendancePct, 0) / totalStudents : 0;
    const lowAttendance = scope.filter((s) => s.attendancePct < 75).length;
    const avgCGPA = totalStudents > 0 ? scope.reduce((a, s) => a + s.cgpa, 0) / totalStudents : 0;
    const honorsScholars = scope.filter((s) => s.cgpa >= 9.0).length;

    const latestRollCall = rollCallLogs.length > 0 ? rollCallLogs[0] : null;
    const unverifiedRollCalls = rollCallLogs.filter((r) => !r.wardenVerifiedBy).length;

    // Admissions
    const activeSessions = sessions.filter((s) => s.status === 'ACTIVE');
    const totalAdmissionsSeats = seatMatrix.reduce((a, m) => a + m.totalSeats, 0);
    const filledAdmissionsSeats = seatMatrix.reduce((a, m) => a + m.filledSeats, 0);
    const seatFillPct = totalAdmissionsSeats > 0 ? (filledAdmissionsSeats / totalAdmissionsSeats) * 100 : 0;
    const pendingDocReviews = applications.filter((a) =>
      a.documents.some((d) => d.status === 'UPLOADED' || d.status === 'UNDER_REVIEW' || d.status === 'REUPLOAD_REQUIRED'),
    ).length;
    const confirmedAdmissions = applications.filter((a) => a.status === 'CONFIRMED').length;
    const admissionFeeCollectedINR = payments
      .filter((p) => p.status === 'SUCCESSFUL')
      .reduce((a, p) => a + p.paidINR - p.refundedINR, 0);

    // Exams & Seating
    const upcomingExams = examinations.filter((e) => e.status === 'SCHEDULED' || e.status === 'DRAFT' || e.status === 'ONGOING');
    const publishedExams = examinations.filter((e) => e.resultStatus === 'PUBLISHED');
    const totalExamSeatsReady = physExamRooms
      .filter((r) => r.status === 'ACTIVE' && r.availableForExams)
      .reduce((sum, r) => sum + r.tables.reduce((tSum, tbl) => tSum + tbl.seatCount, 0), 0);
    const publishedTimetables = timetables.filter((t) => t.status === 'PUBLISHED').length;
    const openIncidents = incidents.filter((inc) => inc.status !== 'CLOSED' && inc.status !== 'RESOLVED').length;
    const openWelfare = welfareCases.filter((w) => w.status !== 'CLOSED').length;

    const atRiskStudents = [...scope]
      .filter((s) => s.attendancePct < 78 || s.feesPaidINR < s.totalFeesINR * 0.5)
      .sort((a, b) => a.attendancePct - b.attendancePct)
      .slice(0, 6);

    const topMeritStudents = [...scope]
      .sort((a, b) => b.cgpa - a.cgpa || b.attendancePct - a.attendancePct)
      .slice(0, 6);

    return {
      totalStudents,
      hostellers,
      dayScholars,
      insideCampus,
      outsideCampus,
      onLeave,
      totalOccupancy,
      totalCapacity,
      occupancyPct,
      availableBeds,
      boysOccupancy,
      boysCapacity,
      girlsOccupancy,
      girlsCapacity,
      pendingWardenApprovals,
      pendingParentApprovals,
      activePasses,
      overdueReturns,
      visitorsInside,
      totalVisitorsToday,
      openComplaints,
      criticalComplaints,
      maintenancePending,
      totalMaintenanceExpenseINR,
      activeAlerts,
      criticalAlerts,
      sciStudents,
      comStudents,
      artStudents,
      totalFeesDue,
      totalFeesPaid,
      feeCollectionPct,
      outstandingFees,
      feesDefaulters,
      avgAttendance,
      lowAttendance,
      avgCGPA,
      honorsScholars,
      latestRollCall,
      unverifiedRollCalls,
      activeSessions,
      totalAdmissionsSeats,
      filledAdmissionsSeats,
      seatFillPct,
      pendingDocReviews,
      confirmedAdmissions,
      admissionFeeCollectedINR,
      upcomingExams,
      publishedExams,
      totalExamSeatsReady,
      publishedTimetables,
      openIncidents,
      openWelfare,
      atRiskStudents,
      topMeritStudents,
      messHygieneScore: messOps?.hygieneScorePct ?? 92,
      fullyPaidScholars,
      installmentScholars,
      totalConcessionsINR,
      pendingRefundCount,
      hostelCostBillsINR,
      totalBudgetApprovedINR,
      totalBudgetUtilizedINR,
    };
  }, [
    filteredStudents,
    buildings,
    leaveRequests,
    gatePasses,
    visitors,
    complaints,
    alerts,
    rollCallLogs,
    sessions,
    seatMatrix,
    applications,
    payments,
    examinations,
    physExamRooms,
    timetables,
    incidents,
    welfareCases,
    messOps,
    financeAccounts,
    financeExpenseBills,
    financeBudgets,
    financeRefunds,
    financeConcessions,
  ]);

  // ── Smart Campus Intelligence Signals ──
  const smartInsights = useMemo(() => {
    const signals: {
      id: string;
      severity: 'CRITICAL' | 'WARNING' | 'INFO' | 'POSITIVE';
      title: string;
      detail: string;
      href: string;
      cta: string;
    }[] = [];

    if (analytics.overdueReturns > 0) {
      signals.push({
        id: 'sig-overdue',
        severity: 'CRITICAL',
        title: `${analytics.overdueReturns} Overdue Gate Pass Return(s)`,
        detail: 'Scholar exited on QR pass and has exceeded valid return window.',
        href: '/gate-security',
        cta: 'Inspect Gate Log',
      });
    }
    if (analytics.criticalComplaints > 0) {
      signals.push({
        id: 'sig-crit-comp',
        severity: 'CRITICAL',
        title: `${analytics.criticalComplaints} Critical Hostel Maintenance Issue`,
        detail: 'Urgent corridor/utility fault requires immediate warden escalation.',
        href: '/hostel-complaints',
        cta: 'Dispatch Technician',
      });
    }
    if (analytics.pendingWardenApprovals > 0) {
      signals.push({
        id: 'sig-warden-queue',
        severity: 'WARNING',
        title: `${analytics.pendingWardenApprovals} Parent-Approved Outing Ready`,
        detail: 'Awaiting warden sign-off to auto-generate single-use QR gate pass.',
        href: '/leave-approvals',
        cta: 'Approve & Issue QR',
      });
    }
    if (analytics.unverifiedRollCalls > 0) {
      signals.push({
        id: 'sig-rollcall',
        severity: 'WARNING',
        title: `${analytics.unverifiedRollCalls} Curfew Roll Call Unverified`,
        detail: 'Recent hostel attendance sheet needs warden digital verification.',
        href: '/hostel-attendance',
        cta: 'Verify Roll Call',
      });
    }
    if (analytics.feesDefaulters > 0) {
      signals.push({
        id: 'sig-fees',
        severity: 'INFO',
        title: `${analytics.feesDefaulters} Scholars Under 50% Fee Paid`,
        detail: `${formatINR(analytics.outstandingFees)} outstanding across filtered cohort.`,
        href: '/fees',
        cta: 'Open Fee Ledger',
      });
    }
    if (analytics.totalExamSeatsReady > 0) {
      signals.push({
        id: 'sig-seating',
        severity: 'POSITIVE',
        title: `${analytics.totalExamSeatsReady} Physical Exam Seats Ready`,
        detail: `${seatingPlans.length} seating plan(s) & ${analytics.publishedTimetables} timetables published.`,
        href: '/examinations',
        cta: 'Examination Cell',
      });
    }

    return signals.slice(0, 4);
  }, [analytics, seatingPlans.length]);

  const tabs: { key: DashboardTab; label: string; icon: LucideIcon; count?: number }[] = [
    { key: 'overview', label: 'Campus Overview', icon: Compass },
    { key: 'hostel', label: 'Hostel & Mess', icon: BedDouble, count: analytics.availableBeds },
    { key: 'admissions', label: 'Admissions CRM', icon: UserCheck, count: enquiries.length + applications.length },
    { key: 'academics', label: 'Academics & Exams', icon: GraduationCap, count: examinations.length },
    { key: 'financial', label: 'Fees & Bursar', icon: IndianRupee },
    { key: 'safety', label: 'Safety & Security', icon: Shield, count: analytics.activeAlerts + analytics.openComplaints },
  ];

  const todayMeals = messMenus.length > 0 ? messMenus[0].meals : [];

  return (
    <div className="space-y-5">
      {/* ════════════════════════════════════════════════════════════════════════
          SMART CONTROLS BAR: Cohort Filters + Live Sync + Tab Switcher
         ════════════════════════════════════════════════════════════════════════ */}
      <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                activeTab === t.key
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    activeTab === t.key ? 'bg-white/20 text-white' : 'bg-surface-subtle text-ink-muted'
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1 bg-surface-subtle border border-line rounded-xl px-2.5 py-1.5 text-[11px]">
            <Filter className="w-3 h-3 text-teal-600" />
            <select
              aria-label="Filter by stream"
              value={streamFilter}
              onChange={(e) => setStreamFilter(e.target.value as StreamFilter)}
              className="bg-transparent font-semibold text-ink-primary focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Streams</option>
              <option value="SCIENCE">Science</option>
              <option value="COMMERCE">Commerce</option>
              <option value="ARTS">Arts</option>
            </select>
          </div>

          <div className="inline-flex items-center gap-1 bg-surface-subtle border border-line rounded-xl px-2.5 py-1.5 text-[11px]">
            <BedDouble className="w-3 h-3 text-teal-600" />
            <select
              aria-label="Filter by scholar mode"
              value={scholarFilter}
              onChange={(e) => setScholarFilter(e.target.value as ScholarFilter)}
              className="bg-transparent font-semibold text-ink-primary focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Scholars</option>
              <option value="HOSTELLER">Hostellers Only</option>
              <option value="DAY_SCHOLAR">Day Scholars Only</option>
            </select>
          </div>

          <button
            onClick={syncDevices}
            title="Sync biometric, gate QR & hostel attendance nodes"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-line bg-surface-card hover:bg-surface-subtle text-[11px] font-semibold text-ink-secondary transition"
          >
            <span className={`w-2 h-2 rounded-full ${deviceSyncStatus === 'ONLINE' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span>Gate/Biometric {deviceSyncStatus}</span>
            <span className="text-[10px] text-ink-muted hidden sm:inline">• {lastSyncedAt.slice(11)}</span>
          </button>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════════
          SMART CAMPUS PULSE & ANOMALY RADAR (Always visible on Overview)
         ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'overview' && smartInsights.length > 0 && (
        <div className="bg-gradient-to-r from-teal-950 via-teal-900 to-slate-900 rounded-2xl p-4 text-white shadow-card">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-teal-400/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-teal-300" />
              </div>
              <div>
                <h2 className="text-xs font-bold tracking-wide uppercase text-teal-200">
                  Smart Campus Intelligence & Action Radar
                </h2>
                <p className="text-[11px] text-slate-300">
                  Live operational signals across Hostels, Gate QR, Admissions, Attendance & Examination Cell
                </p>
              </div>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-teal-200">
              {filteredStudents.length} Scholars in Scope
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {smartInsights.map((sig) => (
              <Link
                key={sig.id}
                href={sig.href}
                className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 p-3 transition flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        sig.severity === 'CRITICAL'
                          ? 'bg-rose-500/30 text-rose-200'
                          : sig.severity === 'WARNING'
                          ? 'bg-amber-500/30 text-amber-200'
                          : sig.severity === 'POSITIVE'
                          ? 'bg-emerald-500/30 text-emerald-200'
                          : 'bg-sky-500/30 text-sky-200'
                      }`}
                    >
                      {sig.severity}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-white/60" />
                  </div>
                  <div className="text-xs font-bold text-white mt-1.5">{sig.title}</div>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{sig.detail}</p>
                </div>
                <span className="text-[10px] font-bold text-teal-300">{sig.cta} →</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          TAB 1: CAMPUS OVERVIEW
         ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Row 1: 8 High-Density Executive KPI Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <KPICard
              label="College Scholars"
              value={`${analytics.totalStudents} Students`}
              subtitle={`${analytics.hostellers} Hostellers • ${analytics.dayScholars} Day`}
              icon={Users}
              iconBg="bg-teal-50"
              iconColor="text-teal-700"
              trend={{ value: `${analytics.honorsScholars} CGPA 9+`, positive: true }}
              href="/students"
            />
            <KPICard
              label="Campus Presence"
              value={`${analytics.insideCampus} Inside`}
              subtitle={`${analytics.outsideCampus} outside • ${analytics.onLeave} leave`}
              icon={MapPin}
              iconBg="bg-emerald-50"
              iconColor="text-emerald-600"
              href="/gate-security"
            />
            <KPICard
              label="Hostel Occupancy"
              value={`${analytics.totalOccupancy} / ${analytics.totalCapacity}`}
              subtitle={`${Math.round(analytics.occupancyPct)}% • ${analytics.availableBeds} vacant`}
              icon={Building2}
              iconBg="bg-blue-50"
              iconColor="text-blue-600"
              href="/hostel"
            />
            <KPICard
              label="Class Attendance"
              value={`${analytics.avgAttendance.toFixed(1)}%`}
              subtitle={`${analytics.lowAttendance} scholars below 75%`}
              icon={CalendarCheck}
              iconBg="bg-violet-50"
              iconColor="text-violet-600"
              trend={{ value: analytics.avgAttendance >= 85 ? 'Healthy' : 'Monitor', positive: analytics.avgAttendance >= 85 }}
              href="/attendance"
            />
            <KPICard
              label="Outing & QR Queue"
              value={`${analytics.pendingWardenApprovals} Warden Pending`}
              subtitle={`${analytics.pendingParentApprovals} parent • ${analytics.activePasses} QR active`}
              icon={Barcode}
              iconBg="bg-amber-50"
              iconColor="text-amber-600"
              alertRing={analytics.overdueReturns > 0}
              href="/leave-approvals"
            />
            <KPICard
              label="Admissions Pipeline"
              value={`${enquiries.length} Enquiries`}
              subtitle={`${applications.length} apps • ${analytics.seatFillPct.toFixed(0)}% seats filled`}
              icon={UserCheck}
              iconBg="bg-cyan-50"
              iconColor="text-cyan-700"
              href="/college-admissions"
            />
            <KPICard
              label="INR Fee Realization"
              value={formatINR(analytics.totalFeesPaid)}
              subtitle={`${analytics.feeCollectionPct.toFixed(1)}% • ${analytics.feesDefaulters} <50%`}
              icon={IndianRupee}
              iconBg="bg-emerald-50"
              iconColor="text-emerald-700"
              href="/fees"
            />
            <KPICard
              label="Safety & Complaints"
              value={`${analytics.openComplaints} Open`}
              subtitle={`${analytics.activeAlerts} alerts • ${analytics.visitorsInside} visitors in`}
              icon={AlertTriangle}
              iconBg="bg-rose-50"
              iconColor="text-rose-600"
              alertRing={analytics.criticalComplaints > 0 || analytics.criticalAlerts > 0}
              href="/hostel-complaints"
            />
          </div>

          {/* Row 2: Visual Analytics Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Stream Distribution */}
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Stream & Scholar Mix" subtitle="Filtered academic cohort split" icon={PieChart} action={{ label: 'SIS', href: '/students' }} />
              <div className="flex items-center justify-center gap-6 mt-4">
                <MiniDonutChart
                  segments={[
                    { value: analytics.sciStudents, color: '#0F766E', label: 'Science' },
                    { value: analytics.comStudents, color: '#4F46E5', label: 'Commerce' },
                    { value: analytics.artStudents, color: '#D97706', label: 'Arts' },
                  ]}
                  size={112}
                  centerLabel="Scholars"
                />
                <div className="space-y-2.5 text-xs flex-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink-secondary">
                      <span className="w-2.5 h-2.5 rounded-sm bg-teal-700" /> Science
                    </span>
                    <strong className="text-ink-primary">{analytics.sciStudents}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink-secondary">
                      <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600" /> Commerce
                    </span>
                    <strong className="text-ink-primary">{analytics.comStudents}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink-secondary">
                      <span className="w-2.5 h-2.5 rounded-sm bg-amber-600" /> Arts
                    </span>
                    <strong className="text-ink-primary">{analytics.artStudents}</strong>
                  </div>
                  <div className="pt-1.5 border-t border-line flex items-center justify-between text-[11px] text-ink-muted">
                    <span>Avg CGPA</span>
                    <strong className="text-teal-700">{analytics.avgCGPA.toFixed(2)}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Hostel Block Occupancy */}
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Hostel Block Capacity" subtitle="Occupied vs capacity across 4 blocks" icon={Building2} action={{ label: 'Beds', href: '/hostel' }} />
              <div className="mt-3">
                <MiniBarChart
                  bars={buildings.map((b) => ({
                    label: b.code,
                    value: b.occupancy,
                    max: b.capacity,
                    color: b.type === 'GIRLS' ? '#DB2777' : '#0284C7',
                  }))}
                  height={94}
                />
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-line text-[11px] text-ink-muted">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-600" /> Boys ({analytics.boysOccupancy}/{analytics.boysCapacity})
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-pink-600" /> Girls ({analytics.girlsOccupancy}/{analytics.girlsCapacity})
                  </span>
                </div>
              </div>
            </div>

            {/* INR Fee Realization + Admissions Seats */}
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between">
              <SectionHeader title="Revenue & Seat Fill" subtitle="Session fees & intake capacity" icon={IndianRupee} action={{ label: 'Bursar', href: '/finance-portal' }} />
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="p-3 rounded-xl bg-surface-subtle/60 border border-line flex flex-col items-center text-center">
                  <ProgressRing
                    pct={analytics.feeCollectionPct}
                    size={72}
                    strokeW={6}
                    color={analytics.feeCollectionPct >= 70 ? '#0F766E' : '#D97706'}
                  />
                  <span className="text-[11px] font-bold text-ink-primary mt-2">Tuition & Hostel</span>
                  <span className="text-[10px] text-ink-muted">{formatINR(analytics.outstandingFees)} due</span>
                </div>
                <div className="p-3 rounded-xl bg-surface-subtle/60 border border-line flex flex-col items-center text-center">
                  <ProgressRing pct={analytics.seatFillPct} size={72} strokeW={6} color="#4F46E5" />
                  <span className="text-[11px] font-bold text-ink-primary mt-2">Admission Intake</span>
                  <span className="text-[10px] text-ink-muted">
                    {analytics.filledAdmissionsSeats}/{analytics.totalAdmissionsSeats} seats
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: Live Feeds, Quick Action Hub & Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Live Activity Feed */}
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Live Campus Activity" subtitle="Gate scans, outings & visitor desk" icon={Activity} action={{ label: 'Gate Log', href: '/gate-security' }} />
              <div className="space-y-2.5 mt-3 max-h-72 overflow-y-auto pr-1">
                {movements.slice(0, 3).map((m) => (
                  <div key={m.id} className="p-2.5 rounded-xl border border-line bg-surface-subtle/50 text-xs flex items-start gap-2.5">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                        m.movementType === 'EXIT' ? 'bg-rose-100' : 'bg-emerald-100'
                      }`}
                    >
                      {m.movementType === 'EXIT' ? (
                        <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="font-semibold text-ink-primary">{m.studentName}</span>
                      <span className="text-ink-secondary"> — {m.movementType === 'EXIT' ? 'Exited Gate' : 'Returned'}</span>
                      <div className="text-[10px] text-ink-muted mt-0.5 truncate">
                        {m.timestamp} • {m.verifiedBy}
                      </div>
                    </div>
                  </div>
                ))}
                {leaveRequests.slice(0, 3).map((lr) => (
                  <div key={lr.id} className="p-2.5 rounded-xl border border-line bg-surface-subtle/50 text-xs flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-amber-100">
                      <FileText className="w-3.5 h-3.5 text-amber-700" />
                    </div>
                    <div className="min-w-0">
                      <span className="font-semibold text-ink-primary">{lr.studentName}</span>
                      <span className="text-ink-secondary"> — {lr.leaveType.replace(/_/g, ' ')}</span>
                      <div className="text-[10px] text-ink-muted mt-0.5 truncate">
                        {lr.status.replace(/_/g, ' ')} • {lr.destination}
                      </div>
                    </div>
                  </div>
                ))}
                {visitors.slice(0, 2).map((v) => (
                  <div key={v.id} className="p-2.5 rounded-xl border border-line bg-surface-subtle/50 text-xs flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-sky-100">
                      <UserCheck className="w-3.5 h-3.5 text-sky-700" />
                    </div>
                    <div className="min-w-0">
                      <span className="font-semibold text-ink-primary">{v.name}</span>
                      <span className="text-ink-secondary"> ({v.status})</span>
                      <div className="text-[10px] text-ink-muted mt-0.5 truncate">
                        {v.purpose} • {v.entryTime}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Operations Quick Action Center */}
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Campus Quick Operations" subtitle="Jump straight into core ERP desks" icon={Zap} />
              <div className="grid grid-cols-2 gap-2.5 mt-3">
                {[
                  { label: 'Warden Center', href: '/warden-portal', icon: Shield, cls: 'bg-teal-700 hover:bg-teal-800' },
                  { label: 'Outing Queue', href: '/leave-approvals', icon: Barcode, cls: 'bg-amber-600 hover:bg-amber-700' },
                  { label: 'Gate Watchman', href: '/gate-security', icon: Lock, cls: 'bg-indigo-600 hover:bg-indigo-700' },
                  { label: 'Hostel Roll Call', href: '/hostel-attendance', icon: ClipboardList, cls: 'bg-violet-600 hover:bg-violet-700' },
                  { label: 'Admissions Suite', href: '/college-admissions', icon: UserCheck, cls: 'bg-cyan-700 hover:bg-cyan-800' },
                  { label: 'Dynamic Timetable', href: '/timetable', icon: CalendarCheck, cls: 'bg-blue-600 hover:bg-blue-700' },
                  { label: 'Exams & Seating', href: '/examinations', icon: Award, cls: 'bg-emerald-600 hover:bg-emerald-700' },
                  { label: 'Complaints & SOS', href: '/hostel-complaints', icon: AlertCircle, cls: 'bg-rose-600 hover:bg-rose-700' },
                ].map((a) => (
                  <Link
                    key={a.href}
                    href={a.href}
                    className={`${a.cls} text-white rounded-xl p-3 text-xs font-semibold flex items-center gap-2 transition shadow-xs`}
                  >
                    <a.icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{a.label}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Security Alerts & Hostel Escalations */}
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader
                title="Security & Safety Watch"
                subtitle={`${analytics.activeAlerts} active alert(s)`}
                icon={AlertTriangle}
                action={{ label: 'Console', href: '/gate-security' }}
              />
              <div className="space-y-2.5 mt-3 max-h-72 overflow-y-auto pr-1">
                {alerts
                  .filter((a) => a.status === 'ACTIVE')
                  .map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-xl border text-xs ${
                        alert.severity === 'CRITICAL'
                          ? 'border-rose-300 bg-rose-50'
                          : alert.severity === 'HIGH'
                          ? 'border-amber-300 bg-amber-50'
                          : 'border-sky-200 bg-sky-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-ink-primary">{alert.title}</span>
                        <span
                          className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                            alert.severity === 'CRITICAL'
                              ? 'bg-rose-200 text-rose-800'
                              : alert.severity === 'HIGH'
                              ? 'bg-amber-200 text-amber-800'
                              : 'bg-sky-200 text-sky-800'
                          }`}
                        >
                          {alert.severity}
                        </span>
                      </div>
                      <p className="text-ink-secondary mt-1 leading-relaxed">{alert.description}</p>
                      <div className="text-[10px] text-ink-muted mt-1">
                        {alert.raisedBy} • {alert.raisedAt}
                      </div>
                    </div>
                  ))}
                {analytics.activeAlerts === 0 && (
                  <div className="flex flex-col items-center justify-center py-10 text-ink-muted">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
                    <span className="text-xs font-semibold">All Gates & Hostels Secure</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Row 4: Scholar Watchlist & Role Workspaces */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Interactive Scholar Watchlist */}
            <div className="lg:col-span-2 bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <SectionHeader
                  title="Scholar Intelligence Watchlist"
                  subtitle="Switch between Attendance/Fee Risk & Top Merit Scholars"
                  icon={GraduationCap}
                />
                <div className="inline-flex rounded-xl bg-surface-subtle p-1 border border-line text-[11px] font-semibold">
                  <button
                    onClick={() => setWatchlistMode('AT_RISK')}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      watchlistMode === 'AT_RISK' ? 'bg-rose-600 text-white' : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    Attention Needed ({analytics.atRiskStudents.length})
                  </button>
                  <button
                    onClick={() => setWatchlistMode('TOP_MERIT')}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      watchlistMode === 'TOP_MERIT' ? 'bg-teal-700 text-white' : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    Top Merit ({analytics.topMeritStudents.length})
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-line text-[10px] uppercase text-ink-muted">
                      <th className="py-2 pr-3">Scholar</th>
                      <th className="py-2 pr-3">Stream & Batch</th>
                      <th className="py-2 pr-3">Residence</th>
                      <th className="py-2 pr-3 text-right">Attendance</th>
                      <th className="py-2 pr-3 text-right">CGPA</th>
                      <th className="py-2 text-right">Fee Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(watchlistMode === 'AT_RISK' ? analytics.atRiskStudents : analytics.topMeritStudents).map((stu) => {
                      const feePct = stu.totalFeesINR > 0 ? Math.round((stu.feesPaidINR / stu.totalFeesINR) * 100) : 100;
                      return (
                        <tr key={stu.id} className="hover:bg-surface-subtle/40">
                          <td className="py-2.5 pr-3">
                            <div className="font-bold text-ink-primary">{stu.name}</div>
                            <div className="text-[10px] text-ink-muted">{stu.rollNo}</div>
                          </td>
                          <td className="py-2.5 pr-3">
                            <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${STREAM_STYLE_MAP[stu.stream].badge}`}>
                              {stu.stream}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 text-[11px] text-ink-secondary">
                            {stu.isHosteller ? `${stu.buildingName?.split(' ')[0]} • Rm ${stu.roomNumber}` : 'Day Scholar'}
                          </td>
                          <td className={`py-2.5 pr-3 text-right font-bold ${stu.attendancePct < 75 ? 'text-rose-600' : 'text-emerald-700'}`}>
                            {stu.attendancePct}%
                          </td>
                          <td className="py-2.5 pr-3 text-right font-semibold text-ink-primary">{stu.cgpa.toFixed(2)}</td>
                          <td className={`py-2.5 text-right font-semibold ${feePct < 50 ? 'text-amber-600' : 'text-ink-secondary'}`}>
                            {feePct}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* College Role Portals */}
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between">
              <SectionHeader title="Residential Role Portals" subtitle="Dedicated portals per stakeholder" icon={Home} />
              <div className="space-y-2.5 mt-3">
                {[
                  { title: 'Hosteller Student Portal', desc: 'Outing passes, mess menu, timetable, results & slips', href: '/student-portal', icon: BookOpen, tone: 'text-teal-700 bg-teal-50' },
                  { title: 'Parent Outing & Safety Portal', desc: 'Approve leaves, monitor attendance & report cards', href: '/parent-portal', icon: Home, tone: 'text-indigo-700 bg-indigo-50' },
                  { title: 'Faculty Teaching Portal', desc: 'Class timetable, reminders, exam marks & invigilation', href: '/teacher-portal', icon: GraduationCap, tone: 'text-blue-700 bg-blue-50' },
                  { title: 'College Bursar & INR Fees', desc: 'Fee ledgers, scholarships, receipts & defaulters', href: '/finance-portal', icon: CreditCard, tone: 'text-emerald-700 bg-emerald-50' },
                ].map((p) => (
                  <Link
                    key={p.href}
                    href={p.href}
                    className="p-3 rounded-xl border border-line hover:border-teal-400/70 bg-surface-subtle/30 flex items-center gap-3 transition group"
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${p.tone}`}>
                      <p.icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-ink-primary group-hover:text-teal-700 truncate">{p.title}</div>
                      <div className="text-[10px] text-ink-muted truncate">{p.desc}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          TAB 2: HOSTEL, MESS & ROLL CALL
         ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'hostel' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <KPICard label="Hostellers" value={analytics.hostellers} subtitle={`${analytics.dayScholars} day scholars`} icon={BedDouble} iconBg="bg-teal-50" iconColor="text-teal-700" href="/hostel" />
            <KPICard label="Bed Utilization" value={`${Math.round(analytics.occupancyPct)}%`} subtitle={`${analytics.availableBeds} beds available`} icon={Building2} iconBg="bg-blue-50" iconColor="text-blue-600" />
            <KPICard label="Boys Hostels" value={`${analytics.boysOccupancy}/${analytics.boysCapacity}`} subtitle={`${buildings.filter((b) => b.type === 'BOYS').length} residential blocks`} icon={Users} iconBg="bg-sky-50" iconColor="text-sky-600" />
            <KPICard label="Girls Hostel" value={`${analytics.girlsOccupancy}/${analytics.girlsCapacity}`} subtitle={`${buildings.filter((b) => b.type === 'GIRLS').length} residential block`} icon={Users} iconBg="bg-pink-50" iconColor="text-pink-600" />
          </div>

          <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
            <SectionHeader title="Building-wise Occupancy & Amenities" subtitle="Live residential block utilization & wardens" icon={Building2} action={{ label: 'Allocate Beds', href: '/hostel' }} />
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {buildings.map((b) => {
                const pct = b.capacity > 0 ? (b.occupancy / b.capacity) * 100 : 0;
                return (
                  <div key={b.id} className="p-4 rounded-xl border border-line flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${b.type === 'GIRLS' ? 'bg-pink-500' : 'bg-sky-500'}`} />
                        <span className="text-sm font-bold text-ink-primary truncate">{b.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-subtle text-ink-muted font-bold">{b.code}</span>
                      </div>
                      <div className="text-[11px] text-ink-muted mt-1">
                        {b.wardenName} • {b.totalFloors} floors • {b.totalRooms} rooms
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {b.facilities.map((f) => (
                          <span key={f} className="text-[10px] px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 font-medium">
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <ProgressRing pct={pct} size={56} strokeW={5} color={pct > 90 ? '#DC2626' : pct > 75 ? '#D97706' : '#0F766E'} />
                      <div className="text-xs text-right">
                        <div className="font-bold text-ink-primary">
                          {b.occupancy}/{b.capacity}
                        </div>
                        <div className="text-[10px] text-ink-muted">{b.capacity - b.occupancy} free</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Mess & Dining Intelligence" subtitle="Hygiene, allergies, wastage & today's meals" icon={Utensils} action={{ label: 'Mess Menu', href: '/mess-management' }} />
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-emerald-50 text-center">
                  <div className="text-lg font-bold text-emerald-700">{analytics.messHygieneScore}%</div>
                  <div className="text-[10px] font-semibold text-emerald-600">Hygiene Score</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 text-center">
                  <div className="text-lg font-bold text-amber-700">{messOps?.wastageKgToday ?? 6.4} kg</div>
                  <div className="text-[10px] font-semibold text-amber-600">Food Wastage</div>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 text-center">
                  <div className="text-lg font-bold text-rose-700">{messOps?.dietaryAlerts?.length ?? 0}</div>
                  <div className="text-[10px] font-semibold text-rose-600">Allergy Alerts</div>
                </div>
              </div>
              {todayMeals.length > 0 && (
                <div className="mt-3 space-y-2">
                  {todayMeals.slice(0, 3).map((meal) => (
                    <div key={meal.type} className="p-2.5 rounded-xl border border-line bg-surface-subtle/40 text-xs flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-bold text-ink-primary">{meal.type}</span>
                        <span className="text-ink-muted ml-2 text-[11px]">{meal.items.slice(0, 4).join(', ')}</span>
                      </div>
                      <span className="text-[10px] font-semibold text-teal-700 shrink-0">{meal.timing}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader
                title="Curfew Roll Call & Inspections"
                subtitle={analytics.latestRollCall ? `${analytics.latestRollCall.session} • ${analytics.latestRollCall.buildingName}` : 'Hostel attendance'}
                icon={ClipboardList}
                action={{ label: 'Roll Call', href: '/hostel-attendance' }}
              />
              {analytics.latestRollCall && (
                <div className="mt-3 space-y-3">
                  <div className="grid grid-cols-4 gap-2">
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-center">
                      <div className="text-base font-bold text-emerald-700">{analytics.latestRollCall.presentCount}</div>
                      <div className="text-[10px] text-emerald-600 font-semibold">Present</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-50 text-center">
                      <div className="text-base font-bold text-rose-700">{analytics.latestRollCall.absentCount}</div>
                      <div className="text-[10px] text-rose-600 font-semibold">Absent</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-50 text-center">
                      <div className="text-base font-bold text-amber-700">{analytics.latestRollCall.onLeaveCount}</div>
                      <div className="text-[10px] text-amber-600 font-semibold">Leave</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-sky-50 text-center">
                      <div className="text-base font-bold text-sky-700">{analytics.latestRollCall.lateArrivalCount ?? 0}</div>
                      <div className="text-[10px] text-sky-600 font-semibold">Late</div>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-ink-secondary pt-1">Recent Room Inspections ({inspections.length})</div>
                  <div className="space-y-1.5">
                    {inspections.slice(0, 3).map((ins) => (
                      <div key={ins.id} className="p-2.5 rounded-xl border border-line text-xs flex items-center justify-between">
                        <span className="font-semibold text-ink-primary truncate">{ins.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 shrink-0">
                          {ins.scorePct}% • {ins.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          TAB 3: ADMISSIONS CRM & SEAT MATRIX
         ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'admissions' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <KPICard label="Active Sessions" value={analytics.activeSessions.length} subtitle={analytics.activeSessions[0]?.academicYear || '2026-27'} icon={CalendarCheck} iconBg="bg-teal-50" iconColor="text-teal-700" href="/college-admissions" />
            <KPICard label="Enquiries Pipeline" value={enquiries.length} subtitle={`${enquiries.filter((e) => e.priority === 'HIGH').length} high priority`} icon={UserCheck} iconBg="bg-cyan-50" iconColor="text-cyan-700" href="/college-admissions" />
            <KPICard label="Applications" value={applications.length} subtitle={`${analytics.pendingDocReviews} pending doc review`} icon={FileCheck} iconBg="bg-indigo-50" iconColor="text-indigo-600" href="/college-admissions?tab=verification" />
            <KPICard label="Admission Revenue" value={formatINR(analytics.admissionFeeCollectedINR)} subtitle={`${scholarships.filter((s) => s.active).length} scholarship schemes`} icon={IndianRupee} iconBg="bg-emerald-50" iconColor="text-emerald-700" href="/college-admissions?tab=payments" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Stream Seat Allocation Matrix" subtitle="Academic & hostel intake capacity" icon={Building2} action={{ label: 'Admissions CRM', href: '/college-admissions' }} />
              <div className="mt-4 space-y-3">
                {seatMatrix.map((m) => {
                  const pct = m.totalSeats > 0 ? Math.round((m.filledSeats / m.totalSeats) * 100) : 0;
                  const hostPct = m.hostelSeatsTotal > 0 ? Math.round((m.hostelSeatsFilled / m.hostelSeatsTotal) * 100) : 0;
                  return (
                    <div key={m.id} className="p-3.5 rounded-xl border border-line">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-ink-primary">{m.stream} Stream</span>
                        <span className="font-bold text-teal-700">
                          {m.filledSeats} / {m.totalSeats} seats ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${STREAM_STYLE_MAP[m.stream].bar}`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-ink-muted mt-1.5">
                        <span>Hostel Allocation: {m.hostelSeatsFilled}/{m.hostelSeatsTotal} ({hostPct}%)</span>
                        <span>Min Eligibility: {m.minPercentageEligibility}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Recent Applications & Enquiries" subtitle="Latest applicant stages & document checks" icon={ClipboardList} action={{ label: '8-Step Form', href: '/college-admissions?tab=apply' }} />
              <div className="mt-4 space-y-2.5">
                {applications.map((app) => (
                  <div key={app.id} className="p-3 rounded-xl border border-line flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-ink-primary truncate">
                        {app.fullName} <span className="text-[10px] font-normal text-ink-muted">({app.applicationNo})</span>
                      </div>
                      <div className="text-[10px] text-ink-muted mt-0.5">
                        {app.firstChoiceStream} • {app.hostelRequired ? `Hostel (${app.preferredHostel})` : 'Day Scholar'}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 shrink-0">
                      {app.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
                {enquiries.slice(0, 3).map((enq) => (
                  <div key={enq.id} className="p-3 rounded-xl border border-line bg-surface-subtle/40 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-ink-primary truncate">{enq.studentName}</div>
                      <div className="text-[10px] text-ink-muted">
                        Enquiry {enq.enquiryNo} • {enq.interestedStream} • Counsellor: {enq.assignedCounsellor}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 shrink-0">
                      {enq.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          TAB 4: ACADEMICS, TIMETABLE & EXAMINATIONS
         ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'academics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <KPICard label="Average CGPA" value={analytics.avgCGPA.toFixed(2)} subtitle={`${analytics.honorsScholars} scholars >= 9.0`} icon={Award} iconBg="bg-violet-50" iconColor="text-violet-600" trend={{ value: analytics.avgCGPA >= 7.5 ? 'Strong Cohort' : 'Review', positive: analytics.avgCGPA >= 7.5 }} />
            <KPICard label="Class Attendance" value={`${analytics.avgAttendance.toFixed(1)}%`} subtitle={`${analytics.lowAttendance} below 75%`} icon={CheckSquare} iconBg="bg-teal-50" iconColor="text-teal-700" href="/attendance" />
            <KPICard label="Timetable & Faculty" value={`${analytics.publishedTimetables}/${timetables.length}`} subtitle={`${teachers.length} faculty • ${substitutes.length} subs`} icon={Clock} iconBg="bg-blue-50" iconColor="text-blue-600" href="/timetable" />
            <KPICard label="Exams & Seating" value={`${examinations.length} Exams`} subtitle={`${analytics.totalExamSeatsReady} seats • ${generatedReportCards.length} report cards`} icon={FileText} iconBg="bg-emerald-50" iconColor="text-emerald-700" href="/examinations" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Stream Academic Health" subtitle="Attendance, CGPA & at-risk breakdown" icon={BarChart3} action={{ label: 'Timetable', href: '/timetable' }} />
              <div className="mt-4 space-y-3">
                {(['SCIENCE', 'COMMERCE', 'ARTS'] as const).map((stream) => {
                  const streamStudents = filteredStudents.filter((s) => s.stream === stream);
                  const streamAvgAtt = streamStudents.length > 0 ? streamStudents.reduce((a, s) => a + s.attendancePct, 0) / streamStudents.length : 0;
                  const streamAvgCGPA = streamStudents.length > 0 ? streamStudents.reduce((a, s) => a + s.cgpa, 0) / streamStudents.length : 0;
                  return (
                    <div key={stream} className="p-3.5 rounded-xl border border-line">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`w-3 h-3 rounded-sm ${STREAM_STYLE_MAP[stream].dot}`} />
                          <span className="text-sm font-bold text-ink-primary">{stream}</span>
                          <span className="text-[11px] text-ink-muted">({streamStudents.length} scholars)</span>
                        </div>
                        <span className="text-xs font-bold text-ink-primary">CGPA {streamAvgCGPA.toFixed(2)}</span>
                      </div>
                      <div className="mt-2 w-full bg-slate-100 rounded-full h-2">
                        <div className={`${STREAM_STYLE_MAP[stream].bar} h-2 rounded-full transition-all`} style={{ width: `${streamAvgAtt}%` }} />
                      </div>
                      <div className="flex justify-between mt-1.5 text-[10px] text-ink-muted">
                        <span>Attendance: {streamAvgAtt.toFixed(1)}%</span>
                        <span>{streamStudents.filter((s) => s.attendancePct < 75).length} below 75%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Examinations & Physical Seating Plans" subtitle={`${marksEntries.length} marks entries • ${results.length} results`} icon={Award} action={{ label: 'Exam Cell', href: '/examinations' }} />
              <div className="mt-4 space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {examinations.slice(0, 5).map((exam) => (
                  <div key={exam.id} className="p-3 rounded-xl border border-line text-xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-ink-primary truncate">{exam.name}</div>
                      <div className="text-[10px] text-ink-muted mt-0.5">
                        {exam.academicYear} • {exam.code} • {exam.subjects.length} subjects
                      </div>
                    </div>
                    <span
                      className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                        exam.status === 'PUBLISHED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : exam.status === 'SCHEDULED'
                          ? 'bg-blue-100 text-blue-700'
                          : exam.status === 'ONGOING' || exam.status === 'EVALUATION'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {exam.status}
                    </span>
                  </div>
                ))}
                {seatingPlans.map((sp) => (
                  <div key={sp.id} className="p-3 rounded-xl border border-teal-200 bg-teal-50/40 text-xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-teal-900 truncate">{sp.title}</div>
                      <div className="text-[10px] text-teal-700">
                        {sp.selectedRoomIds.length} Rooms • {seatAllocations.filter((a) => a.seatingPlanId === sp.id).length} Physical Seats Assigned
                      </div>
                    </div>
                    <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-teal-600 text-white shrink-0">
                      {sp.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
            <SectionHeader
              title="14-Day Campus Attendance & Reminder Trajectory"
              subtitle={`${deliveryLogs.length} automated class reminder deliveries logged`}
              icon={TrendingUp}
              badge={`${analytics.avgAttendance.toFixed(1)}% Current`}
            />
            <div className="mt-4">
              <MiniSparkline
                data={[88, 90, 89, 92, 93, 91, 90, 89, 91, 93, 94, 93, 92, Number(analytics.avgAttendance.toFixed(1))]}
                labels={['D-13', 'D-10', 'D-7', 'D-4', 'Yesterday', 'Today']}
                color="#0F766E"
              />
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          TAB 5: FEES & BURSAR FINANCE (Live INR Master Ledger)
         ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'financial' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <KPICard label="Total Billed (INR)" value={formatINR(analytics.totalFeesDue)} subtitle="Master Fee Ledger + Hostel" icon={IndianRupee} iconBg="bg-teal-50" iconColor="text-teal-700" href="/fees" />
            <KPICard label="Collected (INR)" value={formatINR(analytics.totalFeesPaid)} subtitle={`${analytics.feeCollectionPct.toFixed(1)}% realized`} icon={CheckCircle2} iconBg="bg-emerald-50" iconColor="text-emerald-600" trend={{ value: `${analytics.feeCollectionPct.toFixed(0)}%`, positive: analytics.feeCollectionPct >= 60 }} href="/finance-portal" />
            <KPICard label="Outstanding Dues" value={formatINR(analytics.outstandingFees)} subtitle={`+ ${formatINR(analytics.admissionFeeCollectedINR)} admission inflows`} icon={AlertCircle} iconBg="bg-amber-50" iconColor="text-amber-600" href="/finance/receivables" />
            <KPICard label="Fee Defaulters" value={analytics.feesDefaulters} subtitle={`${analytics.pendingRefundCount} refund clearances open`} icon={UserX} iconBg="bg-rose-50" iconColor="text-rose-600" alertRing={analytics.feesDefaulters > 50} href="/finance/accounts" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Stream-wise INR Collection" subtitle="Synced from StudentFeeAccount subledger" icon={PieChart} action={{ label: 'Fee Ledgers', href: '/fees' }} />
              <div className="mt-4 space-y-3">
                {(['SCIENCE', 'COMMERCE', 'ARTS'] as const).map((stream) => {
                  const ss = filteredStudents.filter((s) => s.stream === stream);
                  const ssIds = new Set(ss.map((s) => s.id));
                  const finSs = financeAccounts.filter((a) => ssIds.has(a.studentId));
                  const due = finSs.length > 0 ? finSs.reduce((a, acc) => a + acc.totalBilled, 0) : ss.reduce((a, s) => a + s.totalFeesINR, 0);
                  const paid = finSs.length > 0 ? finSs.reduce((a, acc) => a + acc.totalCollected, 0) : ss.reduce((a, s) => a + s.feesPaidINR, 0);
                  const pct = due > 0 ? (paid / due) * 100 : 0;
                  const defaulters = finSs.length > 0
                    ? finSs.filter((acc) => acc.totalCollected < acc.totalBilled * 0.5 && acc.totalOutstanding > 0).length
                    : ss.filter((s) => s.feesPaidINR < s.totalFeesINR * 0.5).length;
                  return (
                    <div key={stream} className="p-3.5 rounded-xl border border-line">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-ink-primary">
                          {stream} ({ss.length} scholars)
                        </span>
                        <span className="font-bold text-teal-700">{pct.toFixed(1)}%</span>
                      </div>
                      <div className="mt-1.5 w-full bg-slate-100 rounded-full h-2">
                        <div className={`${STREAM_STYLE_MAP[stream].bar} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between mt-1.5 text-[10px] text-ink-muted">
                        <span>Collected: {formatINR(paid)}</span>
                        <span>Pending: {formatINR(Math.max(0, due - paid))} • {defaulters} &lt;50%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between">
              <SectionHeader title="Bursar Hub & Cost Controls" subtitle="Collection realization, concessions & institutional budget" icon={TrendingUp} action={{ label: 'Bursar Hub', href: '/finance-portal' }} />
              <div className="flex items-center justify-center my-4">
                <ProgressRing
                  pct={analytics.feeCollectionPct}
                  size={124}
                  strokeW={11}
                  color={analytics.feeCollectionPct >= 70 ? '#0F766E' : analytics.feeCollectionPct >= 45 ? '#D97706' : '#DC2626'}
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-emerald-50 text-center">
                  <div className="text-sm font-bold text-emerald-700">{analytics.fullyPaidScholars}</div>
                  <div className="text-[10px] text-emerald-600 font-semibold">100% Paid</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 text-center">
                  <div className="text-sm font-bold text-amber-700">{analytics.installmentScholars}</div>
                  <div className="text-[10px] text-amber-600 font-semibold">Installment</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-100 text-center">
                  <div className="text-sm font-bold text-slate-700">{formatINR(analytics.hostelCostBillsINR + analytics.totalMaintenanceExpenseINR)}</div>
                  <div className="text-[10px] text-slate-600 font-semibold">Hostel & Mess AP</div>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-line grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-semibold">
                <Link href="/finance/accounts" className="px-2.5 py-2 rounded-lg bg-surface-subtle hover:bg-teal-50 text-ink-primary hover:text-teal-800 text-center transition">
                  Student Accounts
                </Link>
                <Link href="/finance/receivables" className="px-2.5 py-2 rounded-lg bg-surface-subtle hover:bg-teal-50 text-ink-primary hover:text-teal-800 text-center transition">
                  Ageing & Dunning
                </Link>
                <Link href="/finance/payables" className="px-2.5 py-2 rounded-lg bg-surface-subtle hover:bg-teal-50 text-ink-primary hover:text-teal-800 text-center transition">
                  Payables & Payroll
                </Link>
                <Link href="/finance/transactions" className="px-2.5 py-2 rounded-lg bg-surface-subtle hover:bg-teal-50 text-ink-primary hover:text-teal-800 text-center transition">
                  GL & Tally XML
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          TAB 6: SAFETY, SECURITY & MAINTENANCE
         ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'safety' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <KPICard label="Active Alerts" value={analytics.activeAlerts} subtitle={`${analytics.criticalAlerts} critical`} icon={AlertTriangle} iconBg="bg-rose-50" iconColor="text-rose-600" alertRing={analytics.criticalAlerts > 0} href="/gate-security" />
            <KPICard label="Overdue Gate Passes" value={analytics.overdueReturns} subtitle={`${analytics.activePasses} passes active`} icon={Timer} iconBg="bg-amber-50" iconColor="text-amber-600" alertRing={analytics.overdueReturns > 0} href="/leave-approvals" />
            <KPICard label="Open Incidents & Welfare" value={analytics.openIncidents + analytics.openWelfare} subtitle={`${drills.length} emergency drills`} icon={HeartPulse} iconBg="bg-violet-50" iconColor="text-violet-600" href="/warden-portal" />
            <KPICard label="Maintenance Queue" value={analytics.maintenancePending} subtitle={`${analytics.visitorsInside} visitors on campus`} icon={Wrench} iconBg="bg-blue-50" iconColor="text-blue-600" href="/hostel-complaints" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Complaint & Maintenance Breakdown" subtitle="Open tickets by priority" icon={AlertCircle} action={{ label: 'Complaints Desk', href: '/hostel-complaints' }} />
              <div className="mt-3">
                <MiniBarChart
                  bars={[
                    { label: 'CRITICAL', value: complaints.filter((c) => c.priority === 'CRITICAL').length, color: '#DC2626' },
                    { label: 'HIGH', value: complaints.filter((c) => c.priority === 'HIGH').length, color: '#D97706' },
                    { label: 'MEDIUM', value: complaints.filter((c) => c.priority === 'MEDIUM').length, color: '#2563EB' },
                    { label: 'LOW', value: complaints.filter((c) => c.priority === 'LOW').length, color: '#64748B' },
                  ]}
                  height={90}
                />
              </div>
              <div className="mt-3 space-y-1.5">
                {complaints.slice(0, 3).map((c) => (
                  <div key={c.id} className="p-2.5 rounded-xl bg-surface-subtle/60 border border-line text-xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-ink-primary block truncate">{c.title}</span>
                      <span className="text-[10px] text-ink-muted">
                        {c.buildingName} Rm {c.roomNumber} • {c.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 shrink-0">{c.priority}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Gate Movement Ledger" subtitle="Verified exit & return scans" icon={MapPin} action={{ label: 'Gate Console', href: '/gate-security' }} />
              <div className="mt-3 space-y-2 max-h-64 overflow-y-auto pr-1">
                {movements.map((m) => (
                  <div key={m.id} className="p-3 rounded-xl border border-line flex items-center gap-3 text-xs">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        m.movementType === 'EXIT' ? 'bg-rose-100' : m.movementType === 'RETURN' ? 'bg-emerald-100' : 'bg-amber-100'
                      }`}
                    >
                      {m.movementType === 'EXIT' ? (
                        <ArrowUpRight className="w-4 h-4 text-rose-600" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4 text-emerald-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-ink-primary truncate">
                        {m.studentName} <span className="font-normal text-ink-muted">({m.rollNo})</span>
                      </div>
                      <div className="text-[10px] text-ink-muted truncate">
                        {m.movementType} • {m.timestamp} • {m.verifiedBy}
                      </div>
                    </div>
                    <span
                      className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                        m.movementType === 'EXIT' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {m.movementType}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Hostel Duty Roster" subtitle={`${staffRoster.length} staff members`} icon={Users} action={{ label: 'Warden Ops', href: '/warden-portal' }} />
              <div className="mt-3 space-y-2 max-h-52 overflow-y-auto pr-1">
                {staffRoster.slice(0, 6).map((staff) => (
                  <div key={staff.id} className="flex items-center justify-between p-2.5 rounded-xl border border-line text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-ink-primary">{staff.name}</span>
                      <span className="text-ink-muted ml-1">
                        • {staff.roleCategory.replace(/_/g, ' ')} ({staff.shift})
                      </span>
                    </div>
                    <span
                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                        staff.attendanceStatus === 'PRESENT'
                          ? 'bg-emerald-100 text-emerald-700'
                          : staff.attendanceStatus === 'LATE'
                          ? 'bg-amber-100 text-amber-700'
                          : staff.attendanceStatus === 'ABSENT'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {staff.attendanceStatus.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <SectionHeader title="Campus Announcements & Broadcasts" subtitle="Warden notices & circulars" icon={Bell} />
              <div className="mt-3 space-y-2 max-h-52 overflow-y-auto pr-1">
                {announcements.slice(0, 5).map((ann) => (
                  <div key={ann.id} className="p-2.5 rounded-xl border border-line bg-surface-subtle/40 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-ink-primary truncate">{ann.title}</span>
                      <span className="text-[10px] font-semibold text-teal-700 shrink-0">
                        {ann.readCount}/{ann.totalRecipients} read
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-ink-muted">
                      <span>{ann.sentBy}</span>
                      <span>• {ann.sentAt}</span>
                      <span>• {ann.channels.join(', ')}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
