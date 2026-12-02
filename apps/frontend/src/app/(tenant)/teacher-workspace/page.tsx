'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  CalendarCheck,
  BookOpen,
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Upload,
  Send,
  Plus,
  MessageSquare,
  Award,
  ChevronRight,
  User,
  Check,
  X,
  Sparkles,
  ShieldCheck,
  Lock,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { UserRole } from '@businessos/shared';

interface ClassPeriod {
  id: string;
  period: string;
  time: string;
  grade: string;
  section: string;
  subject: string;
  room: string;
  attendanceMarked: boolean;
  topic: string;
}

const TODAY_CLASSES: ClassPeriod[] = [
  { id: 'p1', period: 'Period 1', time: '08:30 - 09:15 AM', grade: 'Grade 8', section: 'Section A', subject: 'Physics & Thermodynamics', room: 'Room 204', attendanceMarked: true, topic: 'Laws of Motion & Friction' },
  { id: 'p2', period: 'Period 3', time: '10:00 - 10:45 AM', grade: 'Grade 10', section: 'Section B', subject: 'Advanced Physics Lab', room: 'Physics Lab II', attendanceMarked: false, topic: 'Refraction & Snell’s Law Experiment' },
  { id: 'p3', period: 'Period 5', time: '01:15 - 02:00 PM', grade: 'Grade 9', section: 'Section A', subject: 'Robotics & STEM Mechanics', room: 'Maker Lab', attendanceMarked: false, topic: 'Gear Ratios & Torque Calculation' },
];

interface StudentAttendance {
  id: string;
  rollNo: string;
  name: string;
  status: 'P' | 'A' | 'L' | 'E';
}

const CLASS_STUDENTS: StudentAttendance[] = [
  { id: 's1', rollNo: '10-A-01', name: 'Aria Montgomery', status: 'P' },
  { id: 's2', rollNo: '10-A-02', name: 'Benjamin Hayes', status: 'P' },
  { id: 's3', rollNo: '10-A-03', name: 'Chloe Vance', status: 'A' },
  { id: 's4', rollNo: '10-A-04', name: 'David Kim', status: 'L' },
  { id: 's5', rollNo: '10-A-05', name: 'Elena Rostova', status: 'P' },
  { id: 's6', rollNo: '10-A-06', name: 'Farhan Zaidi', status: 'P' },
  { id: 's7', rollNo: '10-A-07', name: 'Grace Hopper', status: 'P' },
  { id: 's8', rollNo: '10-A-08', name: 'Harry Patel', status: 'E' },
];

interface HomeworkSubmission {
  id: string;
  studentName: string;
  submittedAt: string;
  status: 'Submitted' | 'Graded' | 'Pending';
  score?: string;
  notes?: string;
}

const DEMO_SUBMISSIONS: HomeworkSubmission[] = [
  { id: 'sub-1', studentName: 'Aria Montgomery', submittedAt: 'Yesterday, 8:45 PM', status: 'Graded', score: '19/20', notes: 'Excellent explanation of Snell’s Law' },
  { id: 'sub-2', studentName: 'Benjamin Hayes', submittedAt: 'Today, 7:30 AM', status: 'Pending' },
  { id: 'sub-3', studentName: 'David Kim', submittedAt: 'Today, 8:10 AM', status: 'Pending' },
];

export default function TeacherWorkspacePage() {
  const { setUserRole } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'schedule' | 'attendance' | 'lessons' | 'homework'>('schedule');
  const [selectedClass, setSelectedClass] = useState<ClassPeriod>(TODAY_CLASSES[1]);
  const [studentsAttendance, setStudentsAttendance] = useState<StudentAttendance[]>(CLASS_STUDENTS);
  const [attendanceSaved, setAttendanceSaved] = useState(false);

  // Homework creation state
  const [hwTitle, setHwTitle] = useState('');
  const [hwDeadline, setHwDeadline] = useState('2026-11-26');
  const [hwSaved, setHwSaved] = useState(false);

  const handleToggleAttendance = (studentId: string, status: 'P' | 'A' | 'L' | 'E') => {
    setStudentsAttendance((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, status } : s))
    );
  };

  const handleSaveAttendance = () => {
    setAttendanceSaved(true);
    setTimeout(() => setAttendanceSaved(false), 2500);
  };

  const handleCreateHomework = (e: React.FormEvent) => {
    e.preventDefault();
    setHwSaved(true);
    setTimeout(() => {
      setHwSaved(false);
      setHwTitle('');
    }, 2500);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary font-bold">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-ink-primary">Teacher Classroom Workspace</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-primary border border-indigo-100">
                Dr. Marcus Sterling (Physics & STEM)
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Task-oriented classroom cockpit: today&apos;s periods, real-time attendance, lesson plans & assignments.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-ink-primary">Term 2 • 2026-2027</div>
            <div className="text-[11px] text-ink-muted">Beacon Academy (Main Campus)</div>
          </div>
        </div>
      </div>

      {/* ROLE ISOLATION NOTIFICATION & SHORTCUT BAR */}
      <div className="bg-gradient-to-r from-indigo-50/90 via-purple-50/50 to-white border border-indigo-200/80 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-xs">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-ink-primary">Role Feature Isolation Active: Subject Teacher Scope</span>
              <span className="text-[9px] font-mono font-bold bg-primary text-white px-2 py-0.5 rounded-full uppercase">
                10 Permitted Modules
              </span>
            </div>
            <p className="text-[11px] text-ink-secondary mt-0.5">
              Your navigation is filtered strictly to teaching and classroom workflows. Administrative modules (Fees, Approvals, Multi-Campus) are protected.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/teacher-portal"
            className="px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Launch Complete Teacher Portal (26 Modules) →</span>
          </Link>
          <button
            onClick={() => setUserRole(UserRole.TENANT_OWNER, 'Institution Owner / Trustee', 'EDU_OWNER')}
            className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-surface-subtle border border-line text-xs font-bold text-primary shadow-xs transition flex items-center gap-1.5 shrink-0"
            title="Switch preview role to full universal School Owner"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Switch to Admin</span>
          </button>
        </div>
      </div>

      {/* QUICK ACCESSIBLE MODULES DIRECTORY */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <span className="text-[11px] font-bold text-ink-muted uppercase shrink-0">Permitted Modules:</span>
        {[
          { label: 'Batches & Sections', href: '/batches' },
          { label: 'Students SIS', href: '/students' },
          { label: 'Timetable', href: '/timetable' },
          { label: 'LMS Courses', href: '/lms' },
          { label: 'Attendance Records', href: '/attendance' },
          { label: 'Exams & Question Bank', href: '/examinations' },
          { label: 'Report Cards & Results', href: '/results' },
          { label: 'Digital Library', href: '/library' },
          { label: 'Parent Circulars', href: '/parent-communication' },
        ].map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="px-3 py-1 rounded-lg bg-surface-card border border-line hover:border-primary hover:text-primary transition shrink-0 font-medium text-ink-secondary"
          >
            {m.label}
          </Link>
        ))}
      </div>

      {/* QUICK STATUS METRIC TILES */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Today&apos;s Classes</span>
          <div className="text-2xl font-bold text-ink-primary mt-1">3 Periods</div>
          <span className="text-[11px] text-emerald-600 font-medium">1 Period Completed</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Assigned Students</span>
          <div className="text-2xl font-bold text-ink-primary mt-1">114 Total</div>
          <span className="text-[11px] text-primary font-medium">3 Grade Cohorts</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Submissions to Grade</span>
          <div className="text-2xl font-bold text-ink-primary mt-1">12 Pending</div>
          <span className="text-[11px] text-amber-600 font-medium">Due by Friday</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Syllabus Progress</span>
          <div className="text-2xl font-bold text-emerald-600 mt-1">68.4%</div>
          <span className="text-[11px] text-ink-muted">On Schedule (Unit 4/6)</span>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex items-center space-x-2 border-b border-line pb-2">
        {[
          { id: 'schedule', label: "Today's Schedule & Classes", icon: Clock },
          { id: 'attendance', label: 'Take Fast Attendance', icon: CalendarCheck },
          { id: 'lessons', label: 'Lesson Planner & Syllabus', icon: BookOpen },
          { id: 'homework', label: 'Homework & Assignments', icon: ClipboardList },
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

      {/* TAB 1: SCHEDULE */}
      {activeTab === 'schedule' && (
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
            Today&apos;s Class Schedule & Room Allocations
          </h2>

          <div className="space-y-3">
            {TODAY_CLASSES.map((cls) => (
              <div
                key={cls.id}
                className="bg-surface-card border border-line rounded-2xl p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-primary/40 transition"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-xl bg-surface-subtle border border-line flex flex-col items-center justify-center text-ink-primary font-mono font-bold text-xs">
                    <span>{cls.period.split(' ')[1]}</span>
                    <span className="text-[9px] text-ink-muted uppercase">Period</span>
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-bold text-ink-primary">{cls.subject}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-50 text-primary border border-indigo-100">
                        {cls.grade} • {cls.section}
                      </span>
                    </div>
                    <div className="flex items-center space-x-3 text-xs text-ink-secondary mt-1">
                      <span className="flex items-center space-x-1 font-mono">
                        <Clock className="w-3 h-3 text-ink-muted" />
                        <span>{cls.time}</span>
                      </span>
                      <span>•</span>
                      <span>Room: {cls.room}</span>
                      <span>•</span>
                      <span className="text-ink-primary font-medium">Topic: {cls.topic}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {cls.attendanceMarked ? (
                    <span className="inline-flex items-center space-x-1 text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Attendance Submitted</span>
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        setSelectedClass(cls);
                        setActiveTab('attendance');
                      }}
                      className="px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-xs transition"
                    >
                      Take Attendance Now
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: FAST ATTENDANCE MARKER */}
      {activeTab === 'attendance' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-line gap-3">
            <div>
              <h2 className="text-base font-bold text-ink-primary flex items-center space-x-2">
                <span>Class Attendance Marker: {selectedClass.grade} - {selectedClass.section}</span>
                <span className="text-xs font-mono font-normal text-ink-muted">({selectedClass.subject})</span>
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Toggle status: <strong className="text-emerald-600">P = Present</strong>, <strong className="text-rose-600">A = Absent</strong>, <strong className="text-amber-600">L = Late</strong>, <strong className="text-blue-600">E = Excused</strong>
              </p>
            </div>

            <div className="flex items-center space-x-2">
              {attendanceSaved && (
                <div className="flex items-center space-x-1 text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Attendance Recorded!</span>
                </div>
              )}
              <button
                onClick={() =>
                  setStudentsAttendance((prev) => prev.map((s) => ({ ...s, status: 'P' })))
                }
                className="px-3 py-1.5 bg-surface-subtle border border-line text-xs font-semibold text-ink-primary rounded-xl hover:bg-line transition"
              >
                Mark All Present
              </button>
              <button
                onClick={handleSaveAttendance}
                className="px-4 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-xs transition"
              >
                Submit Attendance
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {studentsAttendance.map((std) => (
              <div
                key={std.id}
                className={`p-3.5 rounded-2xl border transition flex items-center justify-between ${
                  std.status === 'P'
                    ? 'border-emerald-200 bg-emerald-50/30'
                    : std.status === 'A'
                    ? 'border-rose-200 bg-rose-50/40'
                    : std.status === 'L'
                    ? 'border-amber-200 bg-amber-50/30'
                    : 'border-blue-200 bg-blue-50/30'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-ink-primary">{std.name}</div>
                  <div className="text-[10px] font-mono text-ink-muted">Roll: {std.rollNo}</div>
                </div>

                <div className="flex items-center space-x-1">
                  {(['P', 'A', 'L', 'E'] as const).map((code) => (
                    <button
                      key={code}
                      onClick={() => handleToggleAttendance(std.id, code)}
                      className={`w-6 h-6 rounded-lg text-xs font-mono font-bold transition ${
                        std.status === code
                          ? code === 'P'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : code === 'A'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : code === 'L'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-blue-600 text-white shadow-xs'
                          : 'bg-surface-card border border-line text-ink-muted hover:text-ink-primary'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: LESSON PLANNER */}
      {activeTab === 'lessons' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
              Current Unit: Optics, Wave Physics & Refraction
            </h2>

            <div className="space-y-3">
              {[
                { title: 'Lesson 12: Wave Nature of Light & Huygens Principle', status: 'Completed', date: 'Nov 18', notes: 'Demonstrated interference pattern with dual-slit laser.' },
                { title: 'Lesson 13: Snell’s Law & Index of Refraction', status: 'Today (Active)', date: 'Nov 24', notes: 'Practical glass block measurement with protractor.' },
                { title: 'Lesson 14: Total Internal Reflection & Fiber Optics', status: 'Upcoming', date: 'Nov 26', notes: 'Connecting to telecom engineering applications.' },
              ].map((lsn, idx) => (
                <div key={idx} className="p-4 rounded-2xl border border-line bg-surface-subtle space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink-primary">{lsn.title}</span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                        lsn.status.includes('Completed')
                          ? 'bg-emerald-50 text-emerald-700'
                          : lsn.status.includes('Active')
                          ? 'bg-indigo-50 text-primary'
                          : 'bg-surface-card text-ink-muted border border-line'
                      }`}
                    >
                      {lsn.status}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary">{lsn.notes}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-ink-primary">Syllabus Completion</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-ink-secondary">Unit 1: Kinematics</span>
                <span className="font-bold text-emerald-600">100%</span>
              </div>
              <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-600 h-full w-full"></div>
              </div>

              <div className="flex justify-between text-xs pt-2">
                <span className="text-ink-secondary">Unit 2: Thermodynamics</span>
                <span className="font-bold text-emerald-600">100%</span>
              </div>
              <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-600 h-full w-full"></div>
              </div>

              <div className="flex justify-between text-xs pt-2">
                <span className="text-ink-secondary">Unit 3: Wave Optics</span>
                <span className="font-bold text-primary">68%</span>
              </div>
              <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                <div className="bg-primary h-full w-[68%]"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HOMEWORK & SUBMISSIONS */}
      {activeTab === 'homework' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
              Publish New Assignment
            </h2>

            {hwSaved ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-1">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                <div className="text-xs font-bold text-ink-primary">Assignment Dispatched!</div>
                <div className="text-[11px] text-ink-secondary">Notifications pushed to all 38 students.</div>
              </div>
            ) : (
              <form onSubmit={handleCreateHomework} className="space-y-3 text-xs">
                <div>
                  <label className="text-ink-secondary block mb-1">Target Class</label>
                  <select className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary">
                    <option>Grade 10 - Section A (Physics)</option>
                    <option>Grade 8 - Section A (Science)</option>
                    <option>Grade 9 - Robotics Cohort</option>
                  </select>
                </div>

                <div>
                  <label className="text-ink-secondary block mb-1">Assignment Title</label>
                  <input
                    type="text"
                    required
                    value={hwTitle}
                    onChange={(e) => setHwTitle(e.target.value)}
                    placeholder="e.g., Snell’s Law Problem Set 4"
                    className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-ink-secondary block mb-1">Submission Deadline</label>
                  <input
                    type="date"
                    required
                    value={hwDeadline}
                    onChange={(e) => setHwDeadline(e.target.value)}
                    className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl shadow-xs transition"
                >
                  Publish Homework
                </button>
              </form>
            )}
          </div>

          <div className="md:col-span-2 bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
              Student Submissions (Snell’s Law Problem Set 3)
            </h2>

            <div className="space-y-2">
              {DEMO_SUBMISSIONS.map((sub) => (
                <div
                  key={sub.id}
                  className="p-3.5 rounded-2xl border border-line bg-surface-subtle flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-ink-primary">{sub.studentName}</div>
                    <div className="text-[11px] text-ink-muted">Turned in: {sub.submittedAt}</div>
                  </div>

                  <div className="flex items-center space-x-3">
                    {sub.score ? (
                      <span className="font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                        Score: {sub.score}
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                        Awaiting Review
                      </span>
                    )}
                    <button className="px-3 py-1 bg-surface-card border border-line hover:border-primary rounded-lg text-primary font-semibold transition">
                      Grade Work
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
