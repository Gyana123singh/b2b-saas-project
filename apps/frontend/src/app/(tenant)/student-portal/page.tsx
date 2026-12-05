'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Calendar,
  Clock,
  ClipboardList,
  Upload,
  Download,
  Award,
  CheckCircle2,
  AlertCircle,
  FileText,
  PlayCircle,
  Sparkles,
  ChevronRight,
  Send,
  Timer,
  BedDouble,
  QrCode,
} from 'lucide-react';
import { useWebCampusStore } from '@/store/campus-store';
import { useTimetableStore } from '@/store/timetable-store';
import { useExaminationStore } from '@/store/examination-store';
import { useSeatingPlannerStore } from '@/store/seating-planner-store';
import { useFinanceStore } from '@/store/finance-store';
import { useAuthStore } from '@/store/auth-store';
import { usePagarBookStore } from '@/store/pagarbook-store';
import {
  filterResultsForStudentOrParent,
  filterStudentOwnSeating,
  filterVisibleTimetablesForViewer,
  formatMoney,
  formatTimeDisplay,
  IndustryType,
} from '@businessos/shared';

export default function StudentPortalPage() {
  const { activeTenant } = useAuthStore();
  const isResidential = (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;
  const [activeTab, setActiveTab] = useState<'today' | 'attendance' | 'hostel' | 'fees' | 'courses' | 'assignments' | 'exam' | 'portfolio'>('today');
  const { students, leaveRequests, gatePasses, submitLeaveRequest } = useWebCampusStore();
  const {
    studentAttendance,
    studentLeaves,
    getStudentAttendanceSummary,
    submitStudentLeaveApplication,
  } = usePagarBookStore();
  const { timetables, visibilitySettings, generalSettings } = useTimetableStore();
  const { examinations, seatingAllocations, results: allExamResults } = useExaminationStore();
  const { plans: physicalPlans, allocations: physicalAllocations, settings: seatingSettings } = useSeatingPlannerStore();
  const { accounts: finAccounts, invoices: finInvoices, payments: finPayments } = useFinanceStore();
  const [selectedDay, setSelectedDay] = useState('MON');
  const me = students[0];
  const studentId = isResidential ? (me?.id ?? 'cstu-1') : 'stu-101';
  const myAttendanceSummary = getStudentAttendanceSummary(studentId);
  const myAttendanceEntries = studentAttendance.filter((a) => a.studentId === studentId).slice(0, 20);
  const myAcademicLeaves = studentLeaves.filter((l) => l.studentId === studentId);
  const [stuLeaveFrom, setStuLeaveFrom] = useState('2026-12-09');
  const [stuLeaveTo, setStuLeaveTo] = useState('2026-12-09');
  const [stuLeaveType, setStuLeaveType] = useState<'MEDICAL' | 'FAMILY_EVENT' | 'COMPETITION' | 'CASUAL'>('CASUAL');
  const [stuLeaveReason, setStuLeaveReason] = useState('');
  const [stuLeaveOk, setStuLeaveOk] = useState(false);
  const myFeeAccount = finAccounts.find((a) => a.studentId === studentId);
  const myInvoices = finInvoices.filter((i) => i.studentId === studentId && i.status !== 'CANCELLED');
  const myReceipts = finPayments.filter((p) => p.studentId === studentId && p.status === 'SUCCESSFUL');
  const myExamSchedules = examinations.filter((ex) => ex.timetableStatus === 'PUBLISHED');
  const publishedPlan = physicalPlans.find((p) => p.status === 'PUBLISHED');
  const myPhysicalSeating = filterStudentOwnSeating({
    plan: publishedPlan,
    allocations: physicalAllocations.filter((a) => !publishedPlan || a.seatingPlanId === publishedPlan.id),
    viewerRole: 'STUDENT',
    studentId,
    allowStudentsViewFullList: seatingSettings.allowStudentsViewFullSeatingList,
  }).allocations;
  const mySeatingSlips = seatingAllocations.filter((a) => a.studentId === studentId);
  const myPublishedResults = filterResultsForStudentOrParent({
    results: allExamResults,
    viewerRole: 'STUDENT',
    studentId,
  }).results;
  const studentVisible = filterVisibleTimetablesForViewer({
    timetables,
    visibility: visibilitySettings,
    viewer: { role: 'STUDENT', studentClassId: 'cls-xi-sci', studentSectionId: 'A' },
  });
  const dayPeriods = studentVisible.periods.filter((p) => p.day === selectedDay);
  const myLeaves = leaveRequests.filter((l) => l.studentId === (me?.id ?? 'cstu-1'));
  const myPasses = gatePasses.filter((g) => g.studentId === (me?.id ?? 'cstu-1'));
  const [dest, setDest] = useState('Pune, Maharashtra');
  const [fromDate, setFromDate] = useState('2026-11-29');
  const [toDate, setToDate] = useState('2026-12-01');
  const [reason, setReason] = useState('');

  // Online Exam Simulation State
  const [examStarted, setExamStarted] = useState(false);
  const [examSecondsLeft, setExamSecondsLeft] = useState(1800);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [examSubmitted, setExamSubmitted] = useState(false);

  // Homework upload state
  const [hwUploaded, setHwUploaded] = useState(false);

  const handleStartExam = () => {
    setExamStarted(true);
  };

  const handleSubmitExam = () => {
    setExamSubmitted(true);
    setExamStarted(false);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary font-bold text-lg">
            A
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-ink-primary">Student Learning Hub</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-primary border border-indigo-100">
                Aria Montgomery (Grade 10-A)
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Roll No: 10-A-01 • Term 2 • GPA: 3.92 (Honors)
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('attendance')}
            className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition ${
              myAttendanceSummary.isShortAttendance
                ? 'text-rose-700 bg-rose-50 border-rose-200'
                : 'text-emerald-600 bg-emerald-50 border-emerald-100'
            }`}
          >
            Attendance: {myAttendanceSummary.attendancePct}% {myAttendanceSummary.isShortAttendance ? '(Low <75%)' : 'Good Standing'}
          </button>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-2">
        {[
          { id: 'today', label: "Today's Classes & Live", icon: Clock },
          { id: 'attendance', label: 'My Attendance & Leaves', icon: Calendar },
          { id: 'hostel', label: 'Hostel & QR Gate Pass', icon: BedDouble },
          { id: 'fees', label: 'Fees, Receipts & Clearance', icon: FileText },
          { id: 'courses', label: 'My Courses & Syllabus', icon: BookOpen },
          { id: 'assignments', label: 'Homework & Turn In', icon: ClipboardList },
          { id: 'exam', label: 'Online Assessment Simulator', icon: Timer },
          { id: 'portfolio', label: 'Digital Student Portfolio', icon: Award },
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

      {/* TAB 1: TODAY'S CLASSES (DERIVED FROM PUBLISHED CLASS & SECTION TIMETABLE) */}
      {activeTab === 'today' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
                Published Class Timetable — Class XI Science (Section A)
              </h2>
              <p className="text-xs text-ink-muted">Live schedule synced from Academic Management • Scoped strictly to your enrolled section</p>
            </div>
            <div className="flex gap-1">
              {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDay(d)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    selectedDay === d ? 'bg-primary text-white border-primary' : 'bg-surface-card text-ink-secondary border-line'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {dayPeriods.map((p, idx) => {
              const isBreak = p.periodType === 'BREAK' || p.periodType === 'LUNCH' || p.periodType === 'ASSEMBLY';
              return (
                <div
                  key={`${p.timetableId}-${p.rowId}-${idx}`}
                  className={`border rounded-2xl p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isBreak ? 'bg-amber-50/50 border-amber-200' : 'bg-surface-card border-line'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <div className="px-3 py-2 rounded-xl bg-surface-subtle border border-line font-mono text-xs font-bold text-ink-primary text-center">
                      <div>{formatTimeDisplay(p.startTime, generalSettings.timeFormat, generalSettings.customHourFormat)}</div>
                      <div className="text-[10px] text-ink-muted">{formatTimeDisplay(p.endTime, generalSettings.timeFormat, generalSettings.customHourFormat)}</div>
                    </div>
                    <div>
                      <div className="font-bold text-ink-primary text-sm flex items-center gap-2">
                        <span>{p.subjectName}</span>
                        {p.changedSinceLastVersion && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">UPDATED</span>
                        )}
                      </div>
                      <div className="text-xs text-ink-secondary">
                        {isBreak ? 'Institutional Break / Transition' : `Room: ${p.roomName || 'Assigned'} • Instructor: ${p.teacherName || 'Faculty'}`}
                      </div>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold self-start sm:self-center ${
                    isBreak ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'
                  }`}>
                    {p.periodType.replace(/_/g, ' ')}
                  </span>
                </div>
              );
            })}
            {dayPeriods.length === 0 && (
              <div className="p-6 text-center text-xs text-ink-muted bg-surface-card border border-line rounded-2xl">
                No published sessions scheduled for {selectedDay}.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: COURSES & STUDY MATERIALS */}
      {activeTab === 'courses' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { code: 'MATH-101', name: 'AP Calculus BC', units: 'Unit 4 of 6', progress: 72 },
            { code: 'PHYS-201', name: 'Physics & Wave Optics', units: 'Unit 3 of 5', progress: 68 },
            { code: 'CS-301', name: 'Neural Networks & Python', units: 'Unit 5 of 6', progress: 85 },
          ].map((c) => (
            <div key={c.code} className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-surface-subtle border border-line text-ink-primary">
                {c.code}
              </span>
              <h3 className="text-sm font-bold text-ink-primary">{c.name}</h3>
              <div className="text-xs text-ink-secondary">{c.units}</div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono">
                  <span>Progress</span>
                  <span className="font-bold text-primary">{c.progress}%</span>
                </div>
                <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                  <div style={{ width: `${c.progress}%` }} className="bg-primary h-full"></div>
                </div>
              </div>

              <button className="w-full py-2 bg-surface-subtle hover:bg-line border border-line rounded-xl text-xs font-semibold text-primary transition">
                View Lecture Slides & PDF
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: HOMEWORK & ASSIGNMENTS (SCENARIO C) */}
      {activeTab === 'assignments' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
              Pending Homework Submissions
            </h2>
            <span className="text-xs text-primary font-semibold">1 Due This Week</span>
          </div>

          <div className="p-4 rounded-2xl border border-line bg-surface-subtle space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] font-mono text-ink-muted">PHYSICS &bull; ASSIGNMENT #4</span>
                <div className="text-sm font-bold text-ink-primary mt-0.5">Snell&apos;s Law Practical Calculations</div>
                <div className="text-rose-600 font-semibold mt-0.5">Deadline: Nov 26, 11:59 PM (2 Days Left)</div>
              </div>
              <span className="px-2.5 py-1 rounded bg-amber-50 text-amber-700 font-bold font-mono">
                PENDING SUBMISSION
              </span>
            </div>

            {hwUploaded ? (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Work submitted successfully: Aria_Montgomery_SnellsLaw_HW4.pdf</span>
              </div>
            ) : (
              <div className="pt-2 flex items-center space-x-3">
                <button
                  onClick={() => setHwUploaded(true)}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-xs transition flex items-center space-x-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Solution (PDF/DOC)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: EXAM ADMIT SLIP, ROOM SEATING & ONLINE EXAM SIMULATOR */}
      {activeTab === 'exam' && (
        <div className="space-y-4">
          <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider flex items-center gap-2">
                <QrCode className="w-4 h-4 text-primary" />
                My Upcoming Examination Schedule & Hall Seating Slip
              </h2>
              <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                Roll: {me?.rollNo || 'SCI-24-001'}
              </span>
            </div>
            {myPhysicalSeating.length > 0 ? (
              <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-indigo-950 text-sm">
                    {myPhysicalSeating[0].roomNumber} ({myPhysicalSeating[0].roomName}) — Table {myPhysicalSeating[0].tableDisplayNumber} • Seat {myPhysicalSeating[0].seatLabel}
                  </span>
                  <div className="text-indigo-700 mt-0.5">
                    Roll: <strong>{myPhysicalSeating[0].rollNo}</strong> • {myPhysicalSeating[0].examDate} ({myPhysicalSeating[0].session}) • {myPhysicalSeating[0].examName}
                  </div>
                </div>
                <button onClick={() => window.print()} className="px-3.5 py-2 bg-indigo-600 text-white rounded-xl font-bold flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5" /> Download Seating Slip
                </button>
              </div>
            ) : mySeatingSlips.length > 0 ? (
              <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-indigo-950">Assigned Examination Hall: Room {mySeatingSlips[0].roomNumber} ({mySeatingSlips[0].roomName})</span>
                  <div className="text-indigo-700 mt-0.5">Bench {mySeatingSlips[0].benchNumber} • Seat Code: <strong>{mySeatingSlips[0].seatLabel}</strong> ({mySeatingSlips[0].examDate} {mySeatingSlips[0].session})</div>
                </div>
                <span className="px-2.5 py-1 bg-white rounded-lg font-mono font-bold text-indigo-800 border border-indigo-200">ADMIT READY</span>
              </div>
            ) : null}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {(myExamSchedules[0]?.subjects || []).map((paper) => (
                <div key={paper.id} className="p-3 rounded-xl border border-line bg-surface-subtle flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-ink-primary">{paper.subjectName} ({paper.subjectCode})</div>
                    <div className="text-ink-secondary">{paper.examDate} • {paper.startTime}–{paper.endTime}</div>
                  </div>
                  <span className="font-mono font-bold text-primary">Room {paper.roomName || 'TBA'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider flex items-center space-x-2">
              <Timer className="w-4 h-4 text-primary" />
              <span>Midterm Assessment: Physics Optics (Online CBT)</span>
            </h2>
            <span className="text-xs font-mono font-bold text-emerald-600">
              Exam Window Open (30 Mins)
            </span>
          </div>

          {examSubmitted ? (
            <div className="p-6 text-center space-y-2 bg-emerald-50 rounded-2xl border border-emerald-200">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h3 className="text-base font-bold text-ink-primary">Examination Submitted!</h3>
              <p className="text-xs text-ink-secondary">
                Your responses have been cryptographically verified and recorded. Score will be published after teacher moderation.
              </p>
            </div>
          ) : !examStarted ? (
            <div className="space-y-3 text-xs">
              <p className="text-ink-secondary leading-relaxed">
                Instructions: 15 Multiple Choice Questions. Total time 30 minutes. The exam will automatically submit when the timer expires. Do not navigate away from this screen.
              </p>
              <button
                onClick={handleStartExam}
                className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl shadow-xs transition"
              >
                Begin Online Examination
              </button>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3 bg-surface-subtle rounded-xl border border-line font-mono font-bold">
                <span className="text-ink-secondary">Question 4 of 15</span>
                <span className="text-rose-600">Time Remaining: 24:18</span>
              </div>

              <div className="p-4 bg-surface-subtle rounded-2xl border border-line space-y-3">
                <div className="font-bold text-ink-primary text-sm leading-relaxed">
                  When light travels from water (n = 1.33) into air (n = 1.0), the light ray refracts:
                </div>

                <div className="space-y-2">
                  {[
                    'Towards the normal',
                    'Away from the normal',
                    'Along the normal without deviation',
                    'Reflects entirely regardless of angle',
                  ].map((option, idx) => (
                    <label
                      key={idx}
                      onClick={() => setSelectedAnswer(idx)}
                      className={`flex items-center space-x-2.5 p-3 rounded-xl border cursor-pointer transition ${
                        selectedAnswer === idx
                          ? 'bg-primary text-white border-primary font-bold'
                          : 'bg-surface-card border-line text-ink-primary hover:bg-surface-subtle'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px]">
                        {['A', 'B', 'C', 'D'][idx]}
                      </span>
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setSelectedAnswer(null)}
                  className="px-3 py-1.5 border border-line rounded-xl text-ink-secondary"
                >
                  Clear Selection
                </button>
                <button
                  onClick={handleSubmitExam}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-xs transition"
                >
                  Submit Final Answers
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      )}

      {/* TAB 5: PUBLISHED RESULTS, REPORT CARD & PORTFOLIO */}
      {activeTab === 'portfolio' && (
        <div className="space-y-4">
          <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              <span>Published Examination Results & Official Report Cards ({myPublishedResults.length})</span>
            </h3>
            {myPublishedResults.length === 0 ? (
              <div className="text-xs text-ink-muted">No published examination results available yet.</div>
            ) : (
              myPublishedResults.map((res) => (
                <div key={res.id} className="p-4 rounded-2xl border border-line bg-surface-subtle space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-ink-primary text-sm">{res.examName} ({res.academicYear})</div>
                      <div className="text-xs text-ink-secondary">
                        Total: <strong>{res.totalObtained}/{res.totalMax}</strong> ({res.overallPercentage.toFixed(1)}%) • Grade <strong>{res.overallGrade}</strong>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                      {res.overallResult} {res.rank ? `• Rank #${res.rank}` : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                    {res.subjectResults.map((sr) => (
                      <div key={sr.subjectId} className="bg-white px-3 py-1.5 rounded-lg border border-line text-xs flex justify-between">
                        <span className="font-semibold">{sr.subjectCode}</span>
                        <span className="font-bold text-primary">{sr.obtainedMarks}/{sr.maxMarks} ({sr.grade})</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary flex items-center space-x-2">
              <Award className="w-4 h-4 text-primary" />
              <span>Verified Co-Curricular Achievements</span>
            </h3>
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-surface-subtle rounded-xl border border-line">
                <span className="font-bold text-ink-primary">1st Place — Regional STEM Science Olympiad</span>
                <div className="text-[11px] text-ink-muted">Beacon Academy Delegation • Oct 2026</div>
              </div>
              <div className="p-3 bg-surface-subtle rounded-xl border border-line">
                <span className="font-bold text-ink-primary">Certified Junior Python Developer</span>
                <div className="text-[11px] text-ink-muted">Computer Science Department • Aug 2026</div>
              </div>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Reflections & Learning Goals</h3>
            <p className="text-xs text-ink-secondary leading-relaxed bg-surface-subtle p-3 rounded-xl border border-line">
              &ldquo;Goal for Term 2: Master multivariable calculus integration techniques and build an autonomous line-follower robot for the annual STEM expo.&rdquo;
            </p>
          </div>
        </div>
        </div>
      )}

      {activeTab === 'hostel' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!reason.trim()) return;
              submitLeaveRequest({
                studentId: me?.id ?? 'cstu-1',
                studentName: me?.name ?? 'Aarav Sharma',
                rollNo: me?.rollNo ?? 'SCI-24-001',
                roomNumber: me?.roomNumber ?? '101',
                buildingName: me?.buildingName ?? 'Vivekananda Hostel',
                parentName: me?.parentName ?? 'Prakash Sharma',
                parentPhone: me?.parentPhone ?? '+91 8000000001',
                leaveType: 'HOME_VISIT',
                reason: reason.trim(),
                fromDate,
                toDate,
                destination: dest,
              });
              setReason('');
            }}
            className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-3"
          >
            <h3 className="text-base font-bold text-ink-primary flex items-center gap-2">
              <QrCode className="w-4 h-4 text-primary" />
              <span>Request Hostel Outing / QR Gate Pass</span>
            </h3>
            <div className="text-xs text-ink-muted">
              {me?.buildingName ?? 'Vivekananda Hostel'} • Room {me?.roomNumber ?? '101'} • Status: {me?.movementStatus ?? 'INSIDE_CAMPUS'}
            </div>
            <input value={dest} onChange={(e) => setDest(e.target.value)} placeholder="Destination City" required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            </div>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for outing..." rows={3} required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold">
              Submit Outing Request to Parent & Warden
            </button>
          </form>

          <div className="space-y-4">
            <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-3">
              <h3 className="text-sm font-bold text-ink-primary">My Outing Requests & Digital QR Passes</h3>
              {myPasses.map((gp) => (
                <div key={gp.id} className="p-4 rounded-2xl bg-indigo-50 border border-primary/30 flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <div className="font-bold text-ink-primary">QR Pass: {gp.destination}</div>
                    <div className="font-mono text-primary">{gp.qrData}</div>
                    <div className="text-ink-muted">Status: {gp.status}</div>
                  </div>
                  <QrCode className="w-10 h-10 text-primary shrink-0" />
                </div>
              ))}
              {myLeaves.map((lr) => (
                <div key={lr.id} className="p-3 rounded-2xl bg-surface-subtle border border-line flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-ink-primary">{lr.destination} ({lr.fromDate} → {lr.toDate})</div>
                    <div className="text-ink-muted">{lr.reason}</div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-card border border-line">
                    {lr.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: STUDENT FEES, RECEIPTS & ADMIT CLEARANCE */}
      {activeTab === 'fees' && myFeeAccount && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
            <div>
              <h3 className="text-sm font-bold text-ink-primary">My Fee Ledger & Official Receipts — {myFeeAccount.studentName}</h3>
              <p className="text-ink-muted">Roll: {myFeeAccount.rollNo} • Plan: {myFeeAccount.assignedFeePlanName}</p>
            </div>
            <span className={`px-3 py-1 rounded-full font-bold ${myFeeAccount.holdFlags.examAdmitCardHold ? 'bg-rose-100 text-rose-800' : 'bg-emerald-50 text-emerald-700'}`}>
              {myFeeAccount.holdFlags.examAdmitCardHold ? 'Exam Clearance Pending Fee Settlement' : 'Financial Clearance Verified ✓'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
            <div className="p-3 rounded-2xl bg-surface-subtle border border-line">
              <span className="text-[10px] font-sans text-ink-muted block">Total Billed</span>
              <strong className="text-base">{formatMoney(myFeeAccount.totalBilled, myFeeAccount.currency)}</strong>
            </div>
            <div className="p-3 rounded-2xl bg-surface-subtle border border-line">
              <span className="text-[10px] font-sans text-ink-muted block">Collected</span>
              <strong className="text-base text-emerald-700">{formatMoney(myFeeAccount.totalCollected, myFeeAccount.currency)}</strong>
            </div>
            <div className="p-3 rounded-2xl bg-surface-subtle border border-line">
              <span className="text-[10px] font-sans text-ink-muted block">Outstanding</span>
              <strong className="text-base text-rose-600">{formatMoney(myFeeAccount.totalOutstanding, myFeeAccount.currency)}</strong>
            </div>
            <div className="p-3 rounded-2xl bg-surface-subtle border border-line">
              <span className="text-[10px] font-sans text-ink-muted block">Caution Deposit</span>
              <strong className="text-base text-teal-700">{formatMoney(myFeeAccount.securityDepositHeld, myFeeAccount.currency)}</strong>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-ink-primary">Demand Invoices ({myInvoices.length})</div>
            {myInvoices.map((inv) => (
              <div key={inv.id} className="p-3 rounded-xl border border-line bg-surface-subtle/60 flex justify-between items-center">
                <div>
                  <span className="font-mono font-bold text-teal-700 mr-2">{inv.invoiceNo}</span>
                  <strong>{inv.termLabel}</strong>
                  <div className="text-[10px] text-ink-muted">Due {inv.dueDate} • {inv.status}</div>
                </div>
                <span className="font-mono font-bold">Bal: {formatMoney(inv.balanceAmount, inv.currency)}</span>
              </div>
            ))}
          </div>

          {myReceipts.length > 0 && (
            <div className="space-y-2">
              <div className="font-bold text-ink-primary">Official Receipts ({myReceipts.length})</div>
              {myReceipts.map((rc) => (
                <div key={rc.id} className="p-3 rounded-xl border border-line flex justify-between items-center">
                  <div>
                    <span className="font-mono font-bold text-emerald-700 mr-2">{rc.receiptNo}</span>
                    <span>{rc.mode} • {rc.referenceNo}</span>
                    <div className="text-[10px] font-mono text-ink-muted">QR Token: {rc.qrVerificationToken}</div>
                  </div>
                  <button onClick={() => typeof window !== 'undefined' && window.print()} className="px-3 py-1 rounded-lg border border-line font-semibold">
                    Print Receipt
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: MY ATTENDANCE & LEAVES */}
      {activeTab === 'attendance' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="text-[11px] uppercase font-bold text-ink-muted">Overall %</div>
              <div className={`text-2xl font-bold mt-1 ${myAttendanceSummary.isShortAttendance ? 'text-rose-600' : 'text-emerald-600'}`}>
                {myAttendanceSummary.attendancePct}%
              </div>
              <div className="text-[11px] text-ink-muted">{myAttendanceSummary.totalSessions} Sessions</div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="text-[11px] uppercase font-bold text-emerald-700">Present</div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">{myAttendanceSummary.presentCount}</div>
              <div className="text-[11px] text-ink-muted">On Time</div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="text-[11px] uppercase font-bold text-amber-700">Late / HD</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">
                {myAttendanceSummary.lateCount} / {myAttendanceSummary.halfDayCount}
              </div>
              <div className="text-[11px] text-ink-muted">Tardy / Half</div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="text-[11px] uppercase font-bold text-sky-700">Excused</div>
              <div className="text-2xl font-bold text-sky-600 mt-1">{myAttendanceSummary.excusedCount}</div>
              <div className="text-[11px] text-ink-muted">Approved Leave</div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="text-[11px] uppercase font-bold text-rose-700">Absent</div>
              <div className="text-2xl font-bold text-rose-600 mt-1">{myAttendanceSummary.absentCount}</div>
              <div className="text-[11px] text-ink-muted">Missed Classes</div>
            </div>
          </div>

          {myAttendanceSummary.isShortAttendance && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Your attendance is currently below the 75% institutional eligibility threshold. Meet your Class Teacher immediately.</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
              <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wider">Subject-Wise Attendance Breakdown</h3>
              <div className="space-y-3">
                {myAttendanceSummary.subjectBreakdown.map((sb) => (
                  <div key={sb.subject} className="space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span className="text-ink-primary">{sb.subject}</span>
                      <span className="font-mono text-primary">
                        {sb.attendancePct}% ({sb.present + sb.late + sb.excused}/{sb.totalSessions})
                      </span>
                    </div>
                    <div className="w-full h-2 bg-surface-subtle rounded-full overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, sb.attendancePct)}%` }}
                        className={`h-full ${sb.attendancePct < 75 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
              <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wider">Apply for Academic / Medical Leave</h3>
              {stuLeaveOk && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                  Leave request submitted to Class Teacher for review.
                </div>
              )}
              <div className="grid grid-cols-3 gap-2">
                <input type="date" value={stuLeaveFrom} onChange={(e) => setStuLeaveFrom(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
                <input type="date" value={stuLeaveTo} onChange={(e) => setStuLeaveTo(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
                <select value={stuLeaveType} onChange={(e) => setStuLeaveType(e.target.value as any)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold">
                  <option value="CASUAL">Casual</option>
                  <option value="MEDICAL">Medical</option>
                  <option value="COMPETITION">Competition / Sports</option>
                  <option value="FAMILY_EVENT">Family Event</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  value={stuLeaveReason}
                  onChange={(e) => setStuLeaveReason(e.target.value)}
                  placeholder="Reason for absence..."
                  className="flex-1 px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
                <button
                  onClick={() => {
                    if (!stuLeaveReason.trim()) return;
                    submitStudentLeaveApplication({
                      studentId,
                      studentName: isResidential ? (me?.name || 'Aarav Sharma') : 'Aria Montgomery',
                      rollNo: isResidential ? (me?.rollNo || 'SCI-24-001') : '10-A-01',
                      cohort: isResidential ? `${me?.year || 'XI'} ${me?.stream || 'SCIENCE'}` : 'Grade 10 - Section A',
                      submittedByRole: 'STUDENT',
                      submittedByName: isResidential ? (me?.name || 'Aarav Sharma') : 'Aria Montgomery',
                      fromDate: stuLeaveFrom,
                      toDate: stuLeaveTo,
                      leaveType: stuLeaveType,
                      reason: stuLeaveReason.trim(),
                    });
                    setStuLeaveReason('');
                    setStuLeaveOk(true);
                    setTimeout(() => setStuLeaveOk(false), 3000);
                  }}
                  className="px-4 py-2 rounded-xl bg-primary text-white font-bold"
                >
                  Submit
                </button>
              </div>
              {myAcademicLeaves.length > 0 && (
                <div className="pt-2 border-t border-line space-y-1.5">
                  {myAcademicLeaves.map((lv) => (
                    <div key={lv.id} className="flex items-center justify-between p-2 rounded-xl bg-surface-subtle">
                      <span>{lv.fromDate} &bull; {lv.leaveType} &bull; {lv.reason}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        lv.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : lv.status === 'REJECTED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                      }`}>{lv.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
            <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wider">Recent Period-Wise Attendance Register</h3>
            <div className="divide-y divide-line">
              {myAttendanceEntries.map((ent) => (
                <div key={ent.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-ink-primary mr-2">{ent.date}</span>
                    <span className="font-semibold text-ink-primary">{ent.subject}</span>
                    <span className="text-ink-muted ml-2">({ent.period}) &bull; By {ent.markedBy}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                    ent.status === 'P' ? 'bg-emerald-50 text-emerald-700' :
                    ent.status === 'L' ? 'bg-amber-50 text-amber-700' :
                    ent.status === 'E' ? 'bg-sky-50 text-sky-700' :
                    'bg-rose-50 text-rose-700'
                  }`}>
                    {ent.status === 'P' ? 'PRESENT' : ent.status === 'L' ? 'LATE' : ent.status === 'E' ? 'EXCUSED' : ent.status === 'HD' ? 'HALF DAY' : 'ABSENT'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
