'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Home,
  Users,
  CalendarCheck,
  CreditCard,
  Clock,
  Award,
  Truck,
  MessageSquare,
  FileText,
  Download,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Upload,
  Send,
  Sparkles,
  MapPin,
  Calendar,
  X,
  ShieldCheck,
  BedDouble,
} from 'lucide-react';
import { useWebCampusStore } from '@/store/campus-store';
import { useExaminationStore } from '@/store/examination-store';
import { useSeatingPlannerStore } from '@/store/seating-planner-store';
import { useFinanceStore } from '@/store/finance-store';
import { useAuthStore } from '@/store/auth-store';
import { usePagarBookStore } from '@/store/pagarbook-store';
import { filterResultsForStudentOrParent, filterStudentOwnSeating, formatMoney, IndustryType } from '@businessos/shared';

interface ChildProfile {
  id: string;
  name: string;
  grade: string;
  section: string;
  rollNo: string;
  avatar: string;
  attendanceRate: string;
  gpa: string;
  unpaidFees: number;
  busRoute: string;
  busStatus: string;
}

const CHILDREN: ChildProfile[] = [
  {
    id: 'ch-1',
    name: 'Aria Montgomery',
    grade: 'Grade 10',
    section: 'Section A',
    rollNo: '10-A-01',
    avatar: 'A',
    attendanceRate: '96.5%',
    gpa: '3.92 / 4.0',
    unpaidFees: 450,
    busRoute: 'Bus #14 (Downtown Express)',
    busStatus: 'En route • 12 mins to Stop #4 (Oak & 5th)',
  },
  {
    id: 'ch-2',
    name: 'Leo Montgomery',
    grade: 'Grade 6',
    section: 'Section B',
    rollNo: '6-B-14',
    avatar: 'L',
    attendanceRate: '94.0%',
    gpa: '3.80 / 4.0',
    unpaidFees: 0,
    busRoute: 'Bus #09 (West Suburbs)',
    busStatus: 'Arrived at School Campus (08:15 AM)',
  },
];

export default function ParentPortalPage() {
  const { activeTenant } = useAuthStore();
  const isResidential = (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;
  const currency = isResidential ? 'INR' : 'USD';
  const fmtFee = (amt: number) => formatMoney(amt, currency);

  const { accounts: finAccounts, schoolAccounts, invoices: finInvoices, payments: finPayments, collectPayment, collectSchoolDemoPayment } = useFinanceStore();
  const [issuedParentReceipt, setIssuedParentReceipt] = useState<string | null>(null);
  const { leaveRequests, parentApproveLeave, parentRejectLeave, students: campusStudents } = useWebCampusStore();
  const { examinations, seatingAllocations, results: allExamResults } = useExaminationStore();
  const { plans: physicalPlans, allocations: physicalAllocations, settings: seatingSettings } = useSeatingPlannerStore();
  const pendingOutings = leaveRequests.filter((l) => l.status === 'SUBMITTED');
  const firstStudent = campusStudents[0];
  const {
    studentAttendance,
    studentLeaves,
    getStudentAttendanceSummary,
    submitStudentLeaveApplication,
  } = usePagarBookStore();
  const [selectedChild, setSelectedChild] = useState<ChildProfile>(CHILDREN[0]);
  const [activeTab, setActiveTab] = useState<'overview' | 'attendance' | 'exams' | 'fees' | 'bus' | 'leave'>('overview');
  const mappedChildId = isResidential
    ? selectedChild.id === 'ch-1'
      ? 'cstu-1'
      : 'cstu-4'
    : selectedChild.id === 'ch-1'
    ? 'stu-101'
    : 'stu-104';
  const childAttendanceSummary = getStudentAttendanceSummary(mappedChildId);
  const childAttendanceEntries = studentAttendance.filter((a) => a.studentId === mappedChildId).slice(0, 15);
  const childSubmittedLeaves = studentLeaves.filter((l) => l.studentId === mappedChildId);
  const liveFeeAccount = isResidential
    ? finAccounts.find((a) => a.studentId === mappedChildId)
    : schoolAccounts.find((a) => a.studentId === (selectedChild.id === 'ch-1' ? 'stu-101' : 'stu-102'));
  const liveBalance = liveFeeAccount ? liveFeeAccount.totalOutstanding : selectedChild.unpaidFees;
  const childInvoices = finInvoices.filter((i) => i.studentId === mappedChildId && i.status !== 'CANCELLED');
  const childReceipts = finPayments.filter((p) => p.studentId === mappedChildId && p.status === 'SUCCESSFUL');
  const childPublishedResults = filterResultsForStudentOrParent({
    results: allExamResults,
    viewerRole: 'PARENT',
    linkedChildIds: ['cstu-1', 'cstu-4'],
  }).results.filter((r) => r.studentId === mappedChildId);
  const publishedPhysPlan = physicalPlans.find((p) => p.status === 'PUBLISHED');
  const childPhysSeating = filterStudentOwnSeating({
    plan: publishedPhysPlan,
    allocations: physicalAllocations.filter((a) => !publishedPhysPlan || a.seatingPlanId === publishedPhysPlan.id),
    viewerRole: 'PARENT',
    linkedChildIds: ['cstu-1', 'cstu-4'],
    allowStudentsViewFullList: seatingSettings.allowStudentsViewFullSeatingList,
  }).allocations.filter((a) => a.studentId === mappedChildId);
  const childSeating = seatingAllocations.filter((a) => a.studentId === mappedChildId);

  // Fee payment state
  const [showPayModal, setShowPayModal] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [payMethod, setPayMethod] = useState<'CARD' | 'UPI' | 'NET_BANKING'>('UPI');

  // Absence submission state
  const [leaveDate, setLeaveDate] = useState('2026-11-25');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveSubmitted, setLeaveSubmitted] = useState(false);

  const handleExecutePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (liveBalance <= 0) return;
    if (isResidential && liveFeeAccount) {
      const res = collectPayment({
        idempotencyKey: `par-${liveFeeAccount.studentId}-${liveBalance}-${Date.now()}`,
        studentId: liveFeeAccount.studentId,
        amount: liveBalance,
        mode: payMethod,
        referenceNo: `PAR-${payMethod}-${Date.now().toString().slice(-6)}`,
        source: 'PARENT_PORTAL',
        collectedBy: liveFeeAccount.parentName || 'Parent Portal',
      });
      if (res.ok && res.receiptNo) {
        setIssuedParentReceipt(res.receiptNo);
      }
    } else if (liveFeeAccount) {
      collectSchoolDemoPayment(liveFeeAccount.studentId, liveBalance, payMethod, `PAR-${Date.now().toString().slice(-5)}`, 'Parent Portal');
      setIssuedParentReceipt(`REC-${Date.now().toString().slice(-5)}`);
    }
    setPaymentSuccess(true);
    setTimeout(() => {
      setPaymentSuccess(false);
      setShowPayModal(false);
      setSelectedChild((prev) => ({ ...prev, unpaidFees: 0 }));
    }, 2200);
  };

  const handleSendLeave = (e: React.FormEvent) => {
    e.preventDefault();
    submitStudentLeaveApplication({
      studentId: mappedChildId,
      studentName: selectedChild.name,
      rollNo: selectedChild.rollNo,
      cohort: `${selectedChild.grade} - ${selectedChild.section}`,
      submittedByRole: 'PARENT',
      submittedByName: 'Eleanor Montgomery',
      fromDate: leaveDate,
      toDate: leaveDate,
      leaveType: 'MEDICAL',
      reason: leaveReason.trim() || 'Parent submitted absence notification',
    });
    setLeaveSubmitted(true);
    setTimeout(() => {
      setLeaveSubmitted(false);
      setLeaveReason('');
    }, 3000);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* HEADER & MULTI-CHILD SWITCHER */}
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
              Beacon Academy Parent Portal
            </span>
            <h1 className="text-xl font-bold text-ink-primary">
              Welcome, Eleanor Montgomery
            </h1>
          </div>
          <span className="text-xs font-medium text-ink-muted">
            Academic Session 2026-2027
          </span>
        </div>

        {/* CHILD SWITCHER PILLS */}
        <div className="flex items-center space-x-3 overflow-x-auto pb-1">
          <span className="text-xs font-semibold text-ink-secondary">Select Ward:</span>
          {CHILDREN.map((child) => {
            const isSelected = selectedChild.id === child.id;
            return (
              <button
                key={child.id}
                onClick={() => setSelectedChild(child)}
                className={`flex items-center space-x-2.5 px-4 py-2 rounded-2xl border transition ${
                  isSelected
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-surface-subtle border-line text-ink-primary hover:bg-surface-card'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'
                  }`}
                >
                  {child.avatar}
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold leading-tight">{child.name}</div>
                  <div className={`text-[10px] ${isSelected ? 'text-white/80' : 'text-ink-muted'}`}>
                    {child.grade} - {child.section} ({child.rollNo})
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* RESIDENTIAL HOSTEL & OUTING APPROVALS */}
      <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BedDouble className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold text-ink-primary">
              Hostel Safety & Outing Approvals ({firstStudent?.buildingName ?? 'Vivekananda Hostel'} • Room {firstStudent?.roomNumber ?? '101'})
            </h2>
          </div>
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
            firstStudent?.movementStatus === 'INSIDE_CAMPUS' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
          }`}>
            {firstStudent?.movementStatus === 'INSIDE_CAMPUS' ? 'INSIDE CAMPUS' : 'OUTSIDE CAMPUS'}
          </span>
        </div>

        {pendingOutings.length > 0 ? (
          <div className="space-y-2">
            {pendingOutings.map((req) => (
              <div key={req.id} className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-ink-primary">
                    Outing Request: {req.studentName} ({req.leaveType.replace('_', ' ')})
                  </div>
                  <div className="text-ink-secondary">
                    {req.fromDate} → {req.toDate} • Destination: {req.destination} • “{req.reason}”
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => parentApproveLeave(req.id)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
                  >
                    Approve & Forward to Warden
                  </button>
                  <button
                    onClick={() => parentRejectLeave(req.id)}
                    className="px-3 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-ink-muted">
            No pending outing requests. Recent status:{' '}
            {leaveRequests[0] ? `${leaveRequests[0].destination} (${leaveRequests[0].status.replace('_', ' ')})` : 'None'}
          </div>
        )}
      </div>

      {/* QUICK STATUS TILES */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Attendance Rate</span>
          <div className={`text-2xl font-bold mt-1 ${childAttendanceSummary.isShortAttendance ? 'text-rose-600' : 'text-emerald-600'}`}>
            {childAttendanceSummary.attendancePct}%
          </div>
          <span className="text-[11px] text-ink-muted">
            {childAttendanceSummary.presentCount} Present &bull; {childAttendanceSummary.absentCount} Absent
          </span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Academic Standing</span>
          <div className="text-2xl font-bold text-primary mt-1">{selectedChild.gpa}</div>
          <span className="text-[11px] text-emerald-600 font-semibold">Grade: A+ (Honors)</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Fee Balance</span>
          <div className="text-2xl font-bold font-mono text-ink-primary mt-1">
            {fmtFee(liveBalance)}
          </div>
          <span
            className={`text-[11px] font-semibold ${
              liveBalance > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {liveBalance > 0 ? 'Due by ' + (liveFeeAccount?.nextDueDate || 'Nov 30') : 'Paid in Full'}
          </span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Bus Status</span>
          <div className="text-xs font-bold text-ink-primary mt-1 truncate" title={selectedChild.busRoute}>
            {selectedChild.busRoute.split('(')[0]}
          </div>
          <span className="text-[10px] text-emerald-600 font-medium">GPS Signal Active</span>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-2">
        {[
          { id: 'overview', label: 'Academics & Timetable', icon: Award },
          { id: 'attendance', label: 'Ward Attendance & Logs', icon: Calendar },
          { id: 'exams', label: 'Exam Schedule & Report Card', icon: FileText },
          { id: 'fees', label: 'Fee Invoices & Pay Online', icon: CreditCard },
          { id: 'bus', label: 'Live Bus Tracking', icon: Truck },
          { id: 'leave', label: 'Submit Absence Request', icon: CalendarCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ACADEMICS & TIMETABLE */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
                Today&apos;s Class Timetable — {selectedChild.name}
              </h2>
              <span className="text-xs text-primary font-semibold">Today: Tuesday</span>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { period: 'Period 1', time: '08:30 AM', subject: 'Mathematics & Calculus', teacher: 'Mrs. Alvarez', status: 'Completed' },
                { period: 'Period 2', time: '09:15 AM', subject: 'English Literature', teacher: 'Mr. Davies', status: 'Completed' },
                { period: 'Period 3', time: '10:00 AM', subject: 'Physics & Thermodynamics', teacher: 'Dr. Sterling', status: 'In Progress' },
                { period: 'Period 4', time: '11:00 AM', subject: 'Computer Science Lab', teacher: 'Ms. Chen', status: 'Upcoming' },
                { period: 'Period 5', time: '01:15 PM', subject: 'World History', teacher: 'Mr. Brooks', status: 'Upcoming' },
              ].map((p, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-2xl border border-line bg-surface-subtle flex items-center justify-between"
                >
                  <div className="flex items-center space-x-3">
                    <span className="font-mono text-xs text-ink-muted w-14">{p.time}</span>
                    <div>
                      <div className="font-bold text-ink-primary">{p.subject}</div>
                      <div className="text-[11px] text-ink-secondary">{p.teacher}</div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      p.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : p.status === 'In Progress'
                        ? 'bg-indigo-50 text-primary'
                        : 'bg-surface-card text-ink-muted'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
              Term 1 Report Card
            </h3>
            <div className="p-4 bg-surface-subtle rounded-2xl border border-line space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-secondary">Overall Percentage:</span>
                <span className="font-bold text-ink-primary font-mono">94.8%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Class Rank:</span>
                <span className="font-bold text-emerald-600 font-mono">2 / 38</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Conduct:</span>
                <span className="font-bold text-ink-primary">Exemplary</span>
              </div>
              <button
                onClick={() => alert('Downloading Verified Term 1 PDF Report Card...')}
                className="w-full mt-3 py-2 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl transition flex items-center justify-center space-x-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Report Card</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1B: CHILD EXAMINATION SCHEDULE & PUBLISHED REPORT CARDS */}
      {activeTab === 'exams' && (
        <div className="space-y-4">
          <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
              {selectedChild.name} — Published Exam Date Sheet & Hall Seating
            </h2>
            {childPhysSeating.length > 0 ? (
              <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-wrap justify-between items-center gap-2 text-xs text-indigo-950 font-semibold">
                <span>
                  Assigned Physical Hall: {childPhysSeating[0].roomNumber} ({childPhysSeating[0].roomName}) • Table {childPhysSeating[0].tableDisplayNumber} • Seat {childPhysSeating[0].seatLabel} • Roll {childPhysSeating[0].rollNo}
                </span>
                <button onClick={() => window.print()} className="px-3 py-1 bg-indigo-600 text-white rounded-lg font-bold">
                  Download Seat Slip
                </button>
              </div>
            ) : childSeating.length > 0 ? (
              <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 font-semibold">
                Assigned Hall: Room {childSeating[0].roomNumber} ({childSeating[0].roomName}) • Seat {childSeating[0].seatLabel} • Roll {childSeating[0].rollNo}
              </div>
            ) : null}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {(examinations.find((e) => e.timetableStatus === 'PUBLISHED')?.subjects || []).map((paper) => (
                <div key={paper.id} className="p-3 rounded-xl border border-line bg-surface-subtle flex justify-between text-xs">
                  <div>
                    <div className="font-bold text-ink-primary">{paper.subjectName}</div>
                    <div className="text-ink-secondary">{paper.examDate} • {paper.startTime}–{paper.endTime}</div>
                  </div>
                  <span className="font-mono font-bold text-primary">Room {paper.roomName || 'TBA'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
                Published Report Cards ({childPublishedResults.length})
              </h2>
              <button onClick={() => window.print()} className="px-3 py-1.5 bg-primary text-white text-xs font-bold rounded-xl">
                Print Transcript
              </button>
            </div>
            {childPublishedResults.length === 0 ? (
              <div className="text-xs text-ink-muted">No published report cards yet for {selectedChild.name}.</div>
            ) : (
              childPublishedResults.map((r) => (
                <div key={r.id} className="p-4 rounded-2xl border border-line bg-surface-subtle space-y-3 text-xs">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <div className="font-bold text-sm text-ink-primary">{r.examName}</div>
                      <div className="text-ink-secondary">
                        Total {r.totalObtained}/{r.totalMax} ({r.overallPercentage.toFixed(1)}%) • Grade {r.overallGrade}
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                      {r.overallResult} {r.rank ? `• Rank #${r.rank}` : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {r.subjectResults.map((sr) => (
                      <div key={sr.subjectId} className="bg-white px-3 py-2 rounded-lg border border-line flex justify-between">
                        <span className="font-semibold">{sr.subjectName}</span>
                        <span className="font-bold text-primary">{sr.obtainedMarks}/{sr.maxMarks} ({sr.grade})</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FEE INVOICES & ONLINE PAYMENT */}
      {activeTab === 'fees' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-line gap-3">
            <div>
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
                Fee Account & Payment Ledger — {liveFeeAccount?.studentName || selectedChild.name}
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                {isResidential ? 'Live Residential College INR tuition, hostel & mess ledger.' : 'Transparent breakdown of tuition, laboratory, and installment dues.'}
              </p>
            </div>

            {liveBalance > 0 && (
              <button
                onClick={() => setShowPayModal(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition"
              >
                Pay Outstanding Balance ({fmtFee(liveBalance)})
              </button>
            )}
          </div>

          <div className="space-y-3">
            {isResidential && childInvoices.length > 0 ? (
              childInvoices.map((inv) => (
                <div key={inv.id} className="p-4 rounded-2xl border border-line bg-surface-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-mono text-ink-muted">INVOICE #{inv.invoiceNo}</span>
                    <div className="font-bold text-ink-primary text-sm mt-0.5">{inv.termLabel}</div>
                    <div className="text-ink-secondary mt-0.5">Due: {inv.dueDate} • Paid: {fmtFee(inv.paidAmount)} of {fmtFee(inv.totalAmount)}</div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="text-right">
                      <div className="font-mono text-base font-bold text-ink-primary">{fmtFee(inv.balanceAmount)}</div>
                      <span className={`text-[10px] font-mono font-bold ${inv.balanceAmount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {inv.status}
                      </span>
                    </div>
                    {inv.balanceAmount > 0 && (
                      <button
                        onClick={() => setShowPayModal(true)}
                        className="px-3 py-1.5 bg-primary text-white font-semibold rounded-xl text-xs hover:bg-primary-hover transition"
                      >
                        Pay Now
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 rounded-2xl border border-line bg-surface-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-mono text-ink-muted">TERM LEDGER</span>
                  <div className="font-bold text-ink-primary text-sm mt-0.5">Term Tuition & Facility Fee</div>
                  <div className="text-ink-secondary mt-0.5">Paid: {fmtFee(liveFeeAccount?.totalCollected || 0)} of {fmtFee(liveFeeAccount?.totalBilled || 2400)}</div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <div className="font-mono text-base font-bold text-ink-primary">{fmtFee(liveBalance)}</div>
                    <span className={`text-[10px] font-mono font-bold ${liveBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {liveBalance > 0 ? 'UNPAID' : 'PAID IN FULL'}
                    </span>
                  </div>
                  {liveBalance > 0 && (
                    <button onClick={() => setShowPayModal(true)} className="px-3 py-1.5 bg-primary text-white font-semibold rounded-xl text-xs">
                      Pay Now
                    </button>
                  )}
                </div>
              </div>
            )}

            {isResidential && childReceipts.length > 0 && (
              <div className="pt-2 space-y-2">
                <div className="text-xs font-bold text-ink-primary">Official Verified Receipts ({childReceipts.length})</div>
                {childReceipts.map((rc) => (
                  <div key={rc.id} className="p-3 rounded-xl border border-line bg-surface-card flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold text-teal-700 mr-2">{rc.receiptNo}</span>
                      <span>{rc.mode} • {rc.referenceNo}</span>
                      <div className="text-[10px] font-mono text-ink-muted">QR Token: {rc.qrVerificationToken}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-emerald-700">{fmtFee(rc.amount)}</span>
                      <button
                        onClick={() => typeof window !== 'undefined' && window.print()}
                        className="px-2.5 py-1 rounded-lg border border-line text-primary font-semibold"
                      >
                        Print Receipt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LIVE SCHOOL BUS TRACKING (SCENARIO G) */}
      {activeTab === 'bus' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <div>
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider flex items-center space-x-2">
                <Truck className="w-4 h-4 text-emerald-600" />
                <span>Live GPS Bus Tracking & Route Status</span>
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">{selectedChild.busRoute}</p>
            </div>
            <span className="inline-flex items-center space-x-1 text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span>Live Telemetry</span>
            </span>
          </div>

          <div className="p-4 bg-surface-subtle rounded-2xl border border-line space-y-3">
            <div className="text-xs text-ink-primary font-bold">
              Current Location Status:
            </div>
            <div className="p-3 bg-surface-card rounded-xl border border-line text-xs text-ink-primary flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{selectedChild.busStatus}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1">
              <div>
                <span className="text-ink-secondary">Driver:</span>
                <div className="font-bold text-ink-primary">Mr. Gary Henderson</div>
              </div>
              <div>
                <span className="text-ink-secondary">Emergency Phone:</span>
                <div className="font-mono text-primary font-bold">+1 (555) 782-9901</div>
              </div>
              <div>
                <span className="text-ink-secondary">Vehicle Reg:</span>
                <div className="font-mono text-ink-primary font-bold">BUS-NY-4921</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SUBMIT LEAVE REQUEST (SCENARIO B) */}
      {activeTab === 'leave' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4 max-w-xl">
          <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
            Submit Absence Explanation for {selectedChild.name}
          </h2>

          {leaveSubmitted ? (
            <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <h3 className="text-sm font-bold text-ink-primary">Absence Request Dispatched!</h3>
              <p className="text-xs text-ink-secondary">
                Sent to Class Teacher for verification. You will receive an instant push notification upon review.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSendLeave} className="space-y-3 text-xs">
              <div>
                <label className="text-ink-secondary block mb-1">Date of Absence</label>
                <input
                  type="date"
                  required
                  value={leaveDate}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary font-mono focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-ink-secondary block mb-1">Reason for Absence</label>
                <textarea
                  required
                  rows={3}
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="e.g., High fever and throat infection. Doctor advised 24h rest..."
                  className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-ink-secondary block mb-1">Doctor Prescription Slip (Optional)</label>
                <div className="border border-dashed border-line rounded-xl p-4 text-center text-xs text-ink-muted cursor-pointer hover:bg-surface-subtle transition">
                  <Upload className="w-4 h-4 mx-auto mb-1 text-primary" />
                  <span>Click to attach medical prescription (PDF or JPEG)</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl shadow-xs transition"
              >
                Send Request to Class Teacher
              </button>
            </form>
          )}
          {childSubmittedLeaves.length > 0 && (
            <div className="pt-3 border-t border-line space-y-2 text-xs">
              <div className="font-bold text-ink-primary">Submitted Leave Requests Status</div>
              {childSubmittedLeaves.map((lv) => (
                <div key={lv.id} className="p-2.5 rounded-xl bg-surface-subtle border border-line flex items-center justify-between">
                  <span>{lv.fromDate} &bull; {lv.reason}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    lv.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : lv.status === 'REJECTED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                  }`}>{lv.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: WARD ATTENDANCE & SUBJECT BREAKDOWN */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          {childAttendanceSummary.isShortAttendance && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Alert: {selectedChild.name}&apos;s cumulative attendance is {childAttendanceSummary.attendancePct}% (below 75% mandatory threshold).</span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
              <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wider">Subject-Wise Attendance ({selectedChild.name})</h3>
              <div className="space-y-2.5">
                {childAttendanceSummary.subjectBreakdown.map((sb) => (
                  <div key={sb.subject} className="space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span>{sb.subject}</span>
                      <span className="font-mono text-primary">{sb.attendancePct}% ({sb.present + sb.late + sb.excused}/{sb.totalSessions})</span>
                    </div>
                    <div className="w-full h-2 bg-surface-subtle rounded-full overflow-hidden">
                      <div style={{ width: `${Math.min(100, sb.attendancePct)}%` }} className={`h-full ${sb.attendancePct < 75 ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
              <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wider">Recent Period-by-Period Log</h3>
              <div className="divide-y divide-line max-h-72 overflow-y-auto">
                {childAttendanceEntries.map((ent) => (
                  <div key={ent.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold mr-2">{ent.date}</span>
                      <span className="font-semibold">{ent.subject}</span>
                      <span className="text-ink-muted ml-1">({ent.period})</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      ent.status === 'P' ? 'bg-emerald-50 text-emerald-700' :
                      ent.status === 'L' ? 'bg-amber-50 text-amber-700' :
                      ent.status === 'E' ? 'bg-sky-50 text-sky-700' :
                      'bg-rose-50 text-rose-700'
                    }`}>{ent.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ONLINE FEE PAYMENT MODAL */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-card border border-line rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="text-sm font-bold text-ink-primary flex items-center space-x-2">
                <CreditCard className="w-4 h-4 text-primary" />
                <span>Instant Fee Gateway</span>
              </h3>
              <button
                onClick={() => setShowPayModal(false)}
                className="text-ink-muted hover:text-ink-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {paymentSuccess ? (
              <div className="p-6 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="text-base font-bold text-ink-primary">Payment Successful!</h4>
                <p className="text-xs text-ink-secondary">
                  Official Receipt {issuedParentReceipt || 'generated'} posted to unified ledger. Balance cleared.
                </p>
              </div>
            ) : (
              <form onSubmit={handleExecutePayment} className="space-y-4 text-xs">
                <div className="p-3 bg-surface-subtle rounded-2xl border border-line">
                  <div className="text-ink-secondary">Payable Amount:</div>
                  <div className="text-xl font-bold font-mono text-ink-primary mt-0.5">{fmtFee(liveBalance)}</div>
                  <div className="text-[11px] text-ink-muted">{liveFeeAccount?.studentName || selectedChild.name}</div>
                </div>

                <div>
                  <label className="text-ink-secondary block mb-1.5">Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['UPI', 'CARD', 'NET_BANKING'] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPayMethod(method)}
                        className={`py-2 px-2 rounded-xl text-center font-bold border transition ${
                          payMethod === method
                            ? 'bg-primary text-white border-primary'
                            : 'bg-surface-subtle border-line text-ink-secondary'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-xs transition"
                >
                  Confirm & Authorize {fmtFee(liveBalance)}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
