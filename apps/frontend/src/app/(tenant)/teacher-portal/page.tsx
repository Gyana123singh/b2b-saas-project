'use client';

import React, { useState, useMemo } from 'react';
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
  ChevronLeft,
  User,
  Users,
  Check,
  X,
  Sparkles,
  ShieldCheck,
  Lock,
  Unlock,
  ArrowRight,
  ArrowLeft,
  Layers,
  Search,
  Filter,
  Download,
  Share2,
  Printer,
  Bot,
  BarChart3,
  HelpCircle,
  Bell,
  Settings,
  Calendar,
  MapPin,
  Sliders,
  Building2,
  Eye,
  RefreshCw,
  SlidersHorizontal,
  Grid,
  List,
  Smile,
  FileSpreadsheet,
  Coffee,
  BookmarkCheck,
  LayoutDashboard,
  HeartPulse,
  Briefcase,
  AlertTriangle,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { usePagarBookStore } from '@/store/pagarbook-store';
import { UserRole } from '@businessos/shared';
import TeacherMyTimetablePanel from '@/components/timetable/TeacherMyTimetablePanel';
import { useExaminationStore } from '@/store/examination-store';
import { MarksResultSheetPanel } from '@/components/examination/MarksResultSheetPanel';

// =========================================================================
// TYPES & DATA STRUCTURES
// =========================================================================
type InstitutionArchetype = 'SCHOOL' | 'COLLEGE' | 'UNIVERSITY' | 'COACHING' | 'TRAINING';

type PortalModule =
  | 'dashboard'
  | 'classes'
  | 'students'
  | 'attendance'
  | 'timetable'
  | 'lesson-planner'
  | 'curriculum'
  | 'assignments'
  | 'materials'
  | 'examinations'
  | 'gradebook'
  | 'report-cards'
  | 'activities'
  | 'communication'
  | 'ptm'
  | 'observations'
  | 'duties'
  | 'tasks-leave'
  | 'cpd'
  | 'ai-assistant'
  | 'reports'
  | 'profile';

interface StudentRosterItem {
  id: string;
  rollNo: string;
  name: string;
  avatar: string;
  attendancePct: number;
  gradeAvg: string;
  status: 'P' | 'A' | 'L' | 'E';
  parentName: string;
  parentPhone: string;
  notes: string;
  learningStrength: string;
  needsAttention: boolean;
  seatRow: number;
  seatCol: number;
}

const DEMO_STUDENTS: StudentRosterItem[] = [
  { id: 's1', rollNo: '10-A-01', name: 'Aria Montgomery', avatar: 'AM', attendancePct: 98, gradeAvg: 'A (94%)', status: 'P', parentName: 'Dr. Ella Montgomery', parentPhone: '+1 (555) 019-2811', notes: 'Exceptional experimental rigor in mechanics', learningStrength: 'Visual STEM modeling', needsAttention: false, seatRow: 1, seatCol: 1 },
  { id: 's2', rollNo: '10-A-02', name: 'Benjamin Hayes', avatar: 'BH', attendancePct: 92, gradeAvg: 'B+ (84%)', status: 'P', parentName: 'Marcus Hayes', parentPhone: '+1 (555) 019-2812', notes: 'Strong problem solver, requires faster lab calculation', learningStrength: 'Mathematical proofs', needsAttention: false, seatRow: 1, seatCol: 2 },
  { id: 's3', rollNo: '10-A-03', name: 'Chloe Vance', avatar: 'CV', attendancePct: 95, gradeAvg: 'A- (88%)', status: 'P', parentName: 'Dr. Alistair Vance', parentPhone: '+1 (555) 019-2813', notes: 'Consistent contributor, class debate lead', learningStrength: 'Verbal reasoning', needsAttention: false, seatRow: 1, seatCol: 3 },
  { id: 's4', rollNo: '10-A-04', name: 'David Kim', avatar: 'DK', attendancePct: 76, gradeAvg: 'C+ (71%)', status: 'A', parentName: 'Jin-Woo Kim', parentPhone: '+1 (555) 019-2814', notes: 'Frequent absences on Mondays. Needs catch-up support', learningStrength: 'Hands-on hardware', needsAttention: true, seatRow: 2, seatCol: 1 },
  { id: 's5', rollNo: '10-A-05', name: 'Elena Rostova', avatar: 'ER', attendancePct: 88, gradeAvg: 'B (79%)', status: 'L', parentName: 'Irina Rostova', parentPhone: '+1 (555) 019-2815', notes: 'Late arrival due to bus route delay', learningStrength: 'Creative design', needsAttention: false, seatRow: 2, seatCol: 2 },
  { id: 's6', rollNo: '10-A-06', name: 'Farhan Zaidi', avatar: 'FZ', attendancePct: 96, gradeAvg: 'A (92%)', status: 'P', parentName: 'Tariq Zaidi', parentPhone: '+1 (555) 019-2816', notes: 'Robotics team captain, high aptitude in torque', learningStrength: 'Peer collaboration', needsAttention: false, seatRow: 2, seatCol: 3 },
  { id: 's7', rollNo: '10-A-07', name: 'Grace Hopper', avatar: 'GH', attendancePct: 100, gradeAvg: 'A+ (99%)', status: 'P', parentName: 'Admiral W. Hopper', parentPhone: '+1 (555) 019-2817', notes: 'Top rank candidate in Olympiad Physics', learningStrength: 'Algorithmic logic', needsAttention: false, seatRow: 3, seatCol: 1 },
  { id: 's8', rollNo: '10-A-08', name: 'Harry Patel', avatar: 'HP', attendancePct: 84, gradeAvg: 'B- (74%)', status: 'E', parentName: 'Rajesh Patel', parentPhone: '+1 (555) 019-2818', notes: 'Excused medical: asthma clinic follow-up', learningStrength: 'Laboratory setup', needsAttention: true, seatRow: 3, seatCol: 2 },
];

export default function CompleteTeacherPortalPage() {
  const { setUserRole, user } = useAuthStore();
  const actorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Teacher Portal';
  const markStudentAttendanceBatch = usePagarBookStore((s) => s.markStudentAttendanceBatch);

  // State management
  const [archetype, setArchetype] = useState<InstitutionArchetype>('SCHOOL');
  const [activeModule, setActiveModule] = useState<PortalModule>('dashboard');
  const [selectedClassId, setSelectedClassId] = useState('cls-10-a');
  const [students, setStudents] = useState<StudentRosterItem[]>(DEMO_STUDENTS);
  const [selectedStudent, setSelectedStudent] = useState<StudentRosterItem | null>(null);
  const [seatingPlanMode, setSeatingPlanMode] = useState<'STANDARD' | 'PODS' | 'EXAM'>('STANDARD');
  const [attendanceViewMode, setAttendanceViewMode] = useState<'LIST' | 'SEATING' | 'PHOTO'>('LIST');
  const [attendanceSavedToast, setAttendanceSavedToast] = useState(false);
  const [offlineDraftActive, setOfflineDraftActive] = useState(false);

  // Homework creation
  const [hwTitle, setHwTitle] = useState('');
  const [hwMaxMarks, setHwMaxMarks] = useState('20');
  const [hwDueDate, setHwDueDate] = useState('2026-11-28');
  const [hwInstructions, setHwInstructions] = useState('');
  const [hwPublishedToast, setHwPublishedToast] = useState(false);

  // AI Assistant state
  const [aiPromptType, setAiPromptType] = useState<'lesson' | 'quiz' | 'feedback' | 'rubric'>('lesson');
  const [aiTopicInput, setAiTopicInput] = useState('Electromagnetic Induction & Faraday’s Law');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiGeneratedResult, setAiGeneratedResult] = useState<any>(null);

  // Toggle student attendance
  const handleToggleAttendance = (studentId: string, status: 'P' | 'A' | 'L' | 'E') => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, status } : s))
    );
  };

  const handleMarkAllPresent = () => {
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'P' })));
  };

  const handleSaveAttendance = () => {
    markStudentAttendanceBatch({
      entries: students.map((s) => ({
        studentId: s.id,
        rollNo: s.rollNo,
        studentName: s.name,
        cohort: 'Grade 10 - Section A',
        status: s.status,
      })),
      date: '2026-12-05',
      period: 'Period 1',
      subject: 'Physics',
      markedBy: actorName,
      mode: 'PERIOD_WISE',
    });
    setAttendanceSavedToast(true);
    setTimeout(() => setAttendanceSavedToast(false), 2500);
  };

  const handlePublishHomework = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwTitle) return;
    setHwPublishedToast(true);
    setTimeout(() => {
      setHwPublishedToast(false);
      setHwTitle('');
      setHwInstructions('');
    }, 2500);
  };

  const handleRunAiAssistant = () => {
    setAiGenerating(true);
    setTimeout(() => {
      setAiGenerating(false);
      if (aiPromptType === 'lesson') {
        setAiGeneratedResult({
          title: `Lesson Plan: ${aiTopicInput}`,
          grade: 'Grade 10 Physics (Advanced STEM Track)',
          duration: '45 Minutes',
          objectives: [
            '1. State Faraday’s Law of Electromagnetic Induction and Lenz’s Law.',
            '2. Demonstrate induced electromotive force using coil galvanometer apparatus.',
            '3. Calculate induced EMF given magnetic flux change ΔΦ over time Δt.',
          ],
          phases: [
            { time: '00-08 min', title: 'Hook & Phenomenon', description: 'Drop neodymium magnet through copper pipe to show magnetic eddy braking.' },
            { time: '08-25 min', title: 'Conceptual Proof', description: 'Derive ε = -N (dΦ/dt). Explain negative sign as conservation of energy.' },
            { time: '25-40 min', title: 'Collaborative Lab Investigation', description: 'Pairs test 100-turn vs 300-turn solenoids and chart peak micro-amperes.' },
            { time: '40-45 min', title: 'Formative Exit Check', description: '3 digital quick check questions on phone/tablet.' },
          ],
          materials: ['Neodymium magnet', 'Copper tube', 'Galvanometer', '100/300 turn coils', 'Bar magnets'],
          homework: 'Complete textbook Chapter 7 problems 1-5 on magnetic flux derivation.',
        });
      } else if (aiPromptType === 'quiz') {
        setAiGeneratedResult({
          title: `Assessment Bank: ${aiTopicInput}`,
          questions: [
            { q: '1. What fundamental physical principle does Lenz’s Law embody?', a: 'Conservation of Energy.' },
            { q: '2. If a magnetic field through a stationary loop doubles in 0.2s, how does the induced current change?', a: 'The induced current doubles proportionally.' },
            { q: '3. (MCQ) An induced current in a coil flows in such a direction that its magnetic field:', opts: ['A. Aids the flux increase', 'B. Opposes the flux increase', 'C. Stays at 90 degrees', 'D. Reverses gravity'], correct: 'B' },
          ],
        });
      } else {
        setAiGeneratedResult({
          title: 'Rubric Criteria Generated',
          criteria: [
            { name: 'Conceptual Scientific Accuracy', points: '10 Marks', desc: 'Thorough explanation of physical laws without mathematical errors.' },
            { name: 'Experimental Documentation', points: '5 Marks', desc: 'Accurate logging of data points and units (Tesla, Volts, Amperes).' },
            { name: 'Analytical Synthesis & Graphing', points: '5 Marks', desc: 'Proper scale, slope calculation, and discussion of experimental error.' },
          ],
        });
      }
    }, 1200);
  };

  // Archetype label helper
  const archetypeConfig = useMemo(() => {
    switch (archetype) {
      case 'COLLEGE':
        return {
          title: 'Department of Applied Physics & Engineering',
          classLabel: 'Semester Course',
          cohortLabel: 'Sem 4 - Section B',
          hpcLabel: 'Internal Assessment (IA)',
        };
      case 'UNIVERSITY':
        return {
          title: 'Faculty of Natural Sciences & Research',
          classLabel: 'Degree Module',
          cohortLabel: 'B.Sc Hons (Year II)',
          hpcLabel: 'Outcome-Based Education (OBE / CO-PO)',
        };
      case 'COACHING':
        return {
          title: 'Advanced STEM & Competitive Coaching Track',
          classLabel: 'Target Batch',
          cohortLabel: 'Target Batch Alpha (Rank 1-50)',
          hpcLabel: 'Mock Test Series & Percentiles',
        };
      case 'TRAINING':
        return {
          title: 'Technical Certification & Vocational Institute',
          classLabel: 'Training Program',
          cohortLabel: 'Lab Cohort 2026',
          hpcLabel: 'Skill Assessment & Practical Exam',
        };
      default:
        return {
          title: 'Senior Secondary School (Grade 8 - 12)',
          classLabel: 'Grade & Section',
          cohortLabel: 'Grade 10 - Section A',
          hpcLabel: 'Holistic Progress Card (HPC)',
        };
    }
  }, [archetype]);

  return (
    <div className="space-y-6 pb-20">
      {/* =========================================================================
          TOP COMMAND HEADER & ARCHETYPE SWITCHER
         ========================================================================= */}
      <div className="bg-white border border-line rounded-3xl p-6 shadow-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary font-bold shadow-xs shrink-0">
              <GraduationCap className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-ink-primary">
                  Teacher & Faculty Enterprise Portal
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-50 text-primary border border-indigo-100">
                  Dr. Marcus Sterling (Physics Lead)
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Role Isolated: Faculty Scope
                </span>
              </div>
              <p className="text-xs sm:text-sm text-ink-secondary mt-1">
                Unified classroom cockpit: teaching schedules, real-time attendance, lesson planning, grading rubrics, exam marks & AI assistance.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setUserRole(UserRole.TENANT_OWNER, 'Institution Owner / Trustee', 'EDU_OWNER')}
              className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line-soft border border-line text-xs font-bold text-primary transition flex items-center gap-1.5 shadow-xs"
              title="Switch role to full universal School Administrator"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Switch to School Admin</span>
            </button>
            <div className="text-right hidden xl:block pl-2 border-l border-line text-xs">
              <div className="font-bold text-ink-primary">Beacon Academy (Main Downtown)</div>
              <div className="text-[11px] text-ink-muted">Academic Session 2026-2027 • Term 2</div>
            </div>
          </div>
        </div>

        {/* Dynamic Institution Type Switcher Strip */}
        <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">
              Institution Mode:
            </span>
            <div className="flex flex-wrap gap-1 bg-surface-subtle p-1 rounded-xl border border-line">
              {[
                { id: 'SCHOOL', label: '🏫 School (K-12)', tip: 'Classes, Sections, HPC & Parent Comms' },
                { id: 'COLLEGE', label: '🎓 College', tip: 'Semesters, Courses & Internal Assessments' },
                { id: 'UNIVERSITY', label: '🏛️ University', tip: 'OBE, Course Outcomes (CO-PO) & Research' },
                { id: 'COACHING', label: '🎯 Coaching', tip: 'Batches, Mock Tests & Rank Percentiles' },
                { id: 'TRAINING', label: '🛠️ Training', tip: 'Skill Modules & Practical Certifications' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setArchetype(m.id as InstitutionArchetype)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    archetype === m.id
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-ink-secondary hover:text-ink-primary hover:bg-white'
                  }`}
                  title={m.tip}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-ink-muted">
            <span className="font-semibold text-primary">{archetypeConfig.title}</span>
            <span>•</span>
            <span>Active Cohort: <strong>{archetypeConfig.cohortLabel}</strong></span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          MODULE NAVIGATION TABS (CATEGORIZED BAR)
         ========================================================================= */}
      <div className="bg-surface-card border border-line rounded-2xl p-2 shadow-xs overflow-x-auto">
        <div className="flex items-center space-x-1.5 min-w-max">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'classes', label: 'My Classes & Seating', icon: Users },
            { id: 'students', label: 'Students 360°', icon: User },
            { id: 'attendance', label: 'Fast Attendance', icon: CalendarCheck },
            { id: 'timetable', label: 'My Timetable', icon: Clock },
            { id: 'lesson-planner', label: 'Lesson Planner', icon: BookOpen },
            { id: 'curriculum', label: 'Syllabus Tracker', icon: Layers },
            { id: 'assignments', label: 'Assignments & Grading', icon: ClipboardList },
            { id: 'materials', label: 'Digital Library', icon: Upload },
            { id: 'examinations', label: 'Exams & Question Bank', icon: Award },
            { id: 'gradebook', label: 'Digital Gradebook', icon: FileSpreadsheet },
            { id: 'report-cards', label: archetypeConfig.hpcLabel, icon: FileText },
            { id: 'activities', label: 'Class Activities', icon: Coffee },
            { id: 'communication', label: 'Communication Hub', icon: MessageSquare },
            { id: 'ptm', label: 'Parent Meetings (PTM)', icon: Calendar },
            { id: 'observations', label: 'Student Observations', icon: HeartPulse },
            { id: 'duties', label: 'Duties & Substitution', icon: ShieldCheck },
            { id: 'tasks-leave', label: 'Tasks & Leave', icon: Briefcase },
            { id: 'cpd', label: 'Faculty CPD', icon: BookmarkCheck },
            { id: 'ai-assistant', label: 'AI Teaching Assistant', icon: Sparkles, badge: 'AI' },
            { id: 'reports', label: 'My Reports', icon: BarChart3 },
            { id: 'profile', label: 'Faculty Profile', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeModule === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveModule(tab.id as PortalModule)}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-primary-soft text-primary'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          MODULE 1: DASHBOARD OVERVIEW
         ========================================================================= */}
      {activeModule === 'dashboard' && (
        <div className="space-y-6">
          {/* Key Metric Tiles */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
              <span className="text-xs font-semibold text-ink-secondary uppercase">Today&apos;s Schedule</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">3 Periods</div>
              <div className="text-[11px] text-emerald-600 font-medium flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Period 1 Completed</span>
              </div>
            </div>

            <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
              <span className="text-xs font-semibold text-ink-secondary uppercase">Assigned Learners</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">114 Total</div>
              <span className="text-[11px] text-primary font-medium block mt-1">3 Grade Cohorts</span>
            </div>

            <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
              <span className="text-xs font-semibold text-ink-secondary uppercase">Pending Evaluations</span>
              <div className="text-2xl font-bold text-amber-600 mt-1">14 Submissions</div>
              <span className="text-[11px] text-ink-muted block mt-1">Physics Lab 2 Rubric Due Friday</span>
            </div>

            <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
              <span className="text-xs font-semibold text-ink-secondary uppercase">Syllabus Coverage</span>
              <div className="text-2xl font-bold text-emerald-600 mt-1">68.4%</div>
              <span className="text-[11px] text-ink-muted block mt-1">On Schedule (Unit 4/6 Completed)</span>
            </div>
          </div>

          {/* Today's Teaching Schedule & Room Allocations */}
          <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
                  Today&apos;s Teaching Schedule & Classroom Timings
                </h2>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Click any period to launch attendance or open the lesson plan
                </p>
              </div>
              <button
                onClick={() => setActiveModule('timetable')}
                className="text-xs text-primary font-bold hover:underline"
              >
                View Full Weekly Grid →
              </button>
            </div>

            <div className="space-y-3">
              {[
                { period: 'Period 1', time: '08:30 - 09:15 AM', class: 'Grade 10 - Section A', subject: 'Advanced Physics & Mechanics', room: 'Room 302', topic: 'Newtonian Friction & Slanted Incline Proofs', marked: true, status: 'DONE' },
                { period: 'Period 3', time: '10:00 - 10:45 AM', class: 'Grade 8 - Section B', subject: 'General Science & Energy', room: 'Room 105', topic: 'Thermal Convection & Heat Exchangers', marked: false, status: 'NEXT' },
                { period: 'Period 6', time: '01:30 - 02:15 PM', class: 'Grade 9 - Section A', subject: 'Robotics & STEM Mechanics', room: 'Maker Lab II', topic: 'Planetary Gear Ratios & Motor Torque', marked: false, status: 'LATER' },
              ].map((p, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-line bg-surface-subtle/50 hover:bg-white hover:border-primary/40 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center space-x-3.5">
                    <div className="w-12 h-12 rounded-xl bg-white border border-line flex flex-col items-center justify-center font-bold text-xs text-ink-primary shrink-0">
                      <span>{p.period.split(' ')[1]}</span>
                      <span className="text-[9px] text-ink-muted uppercase">Period</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-ink-primary text-sm">{p.subject}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-50 text-primary border border-indigo-100">
                          {p.class}
                        </span>
                        <span className="text-xs text-ink-muted font-medium">• {p.room}</span>
                      </div>
                      <div className="text-xs text-ink-secondary mt-1 flex items-center gap-3">
                        <span className="font-mono font-semibold text-ink-primary">{p.time}</span>
                        <span>•</span>
                        <span>Topic: <strong>{p.topic}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {p.marked ? (
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Attendance Submitted</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          setActiveModule('attendance');
                        }}
                        className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                      >
                        <CalendarCheck className="w-3.5 h-3.5" />
                        <span>Take Attendance</span>
                      </button>
                    )}
                    <button
                      onClick={() => setActiveModule('lesson-planner')}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-surface-subtle border border-line text-xs font-semibold text-ink-secondary"
                    >
                      Lesson Plan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Student Alerts & Upcoming Academic Events */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Student Absence & Performance Alerts */}
            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span>Student Alerts & Pastoral Attention</span>
                </h3>
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                  3 Needs Action
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  { name: 'David Kim (10-A-04)', type: 'ABSENCE', msg: '3 consecutive Monday absences. Parent letter requested.', badge: 'Attendance' },
                  { name: 'Harry Patel (10-A-08)', type: 'MEDICAL', msg: 'Authorized medical inhaler on file in Health Room.', badge: 'Health Alert' },
                  { name: 'Elena Rostova (10-A-05)', type: 'HOMEWORK', msg: 'Missed 2 consecutive Physics homework submissions.', badge: 'Academic' },
                ].map((alert, i) => (
                  <div key={i} className="p-3 rounded-xl border border-line bg-surface-subtle text-xs flex items-center justify-between">
                    <div>
                      <div className="font-bold text-ink-primary flex items-center gap-1.5">
                        <span>{alert.name}</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold uppercase">
                          {alert.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-secondary mt-0.5">{alert.msg}</div>
                    </div>
                    <button
                      onClick={() => setActiveModule('communication')}
                      className="text-xs text-primary font-bold hover:underline shrink-0 ml-2"
                    >
                      Contact Parent →
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Action Cockpit */}
            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
              <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <span>One-Click Academic Actions</span>
              </h3>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <button
                  onClick={() => setActiveModule('assignments')}
                  className="p-3 rounded-xl border border-line hover:border-primary bg-surface-subtle/60 hover:bg-white text-left transition"
                >
                  <Plus className="w-4 h-4 text-primary mb-1" />
                  <div className="font-bold text-ink-primary">New Assignment</div>
                  <div className="text-[10px] text-ink-muted">Attach rubric & due date</div>
                </button>

                <button
                  onClick={() => setActiveModule('ai-assistant')}
                  className="p-3 rounded-xl border border-primary/40 bg-indigo-50/50 hover:bg-indigo-50 text-left transition"
                >
                  <Bot className="w-4 h-4 text-primary mb-1" />
                  <div className="font-bold text-primary">AI Lesson Drafter</div>
                  <div className="text-[10px] text-ink-secondary">Generate in 10 seconds</div>
                </button>

                <button
                  onClick={() => setActiveModule('examinations')}
                  className="p-3 rounded-xl border border-line hover:border-primary bg-surface-subtle/60 hover:bg-white text-left transition"
                >
                  <Award className="w-4 h-4 text-primary mb-1" />
                  <div className="font-bold text-ink-primary">Enter Exam Marks</div>
                  <div className="text-[10px] text-ink-muted">Mid-term score ledger</div>
                </button>

                <button
                  onClick={() => setActiveModule('ptm')}
                  className="p-3 rounded-xl border border-line hover:border-primary bg-surface-subtle/60 hover:bg-white text-left transition"
                >
                  <Calendar className="w-4 h-4 text-primary mb-1" />
                  <div className="font-bold text-ink-primary">Schedule PTM</div>
                  <div className="text-[10px] text-ink-muted">Parent conference slots</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 2: MY CLASSES & VISUAL CLASSROOM SEATING CHART
         ========================================================================= */}
      {activeModule === 'classes' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">My Assigned Classes & Classroom Management</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Classroom rosters, academic averages, student counts & visual drag-and-drop seating arrangement
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-ink-muted font-medium">Layout:</span>
              <button
                onClick={() => setSeatingPlanMode('STANDARD')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  seatingPlanMode === 'STANDARD' ? 'bg-primary text-white' : 'bg-surface-subtle text-ink-secondary'
                }`}
              >
                Standard Rows
              </button>
              <button
                onClick={() => setSeatingPlanMode('PODS')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  seatingPlanMode === 'PODS' ? 'bg-primary text-white' : 'bg-surface-subtle text-ink-secondary'
                }`}
              >
                Lab Pods (4s)
              </button>
              <button
                onClick={() => setSeatingPlanMode('EXAM')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  seatingPlanMode === 'EXAM' ? 'bg-primary text-white' : 'bg-surface-subtle text-ink-secondary'
                }`}
              >
                Exam Grid
              </button>
            </div>
          </div>

          {/* Assigned Class Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { id: 'cls-10-a', name: 'Grade 10 - Section A', subject: 'Advanced Physics & Mechanics', students: 38, avg: '86.4% (A-)', isClassTeacher: true, room: 'Room 302' },
              { id: 'cls-8-b', name: 'Grade 8 - Section B', subject: 'General Science & Energy', students: 34, avg: '81.2% (B+)', isClassTeacher: false, room: 'Room 105' },
              { id: 'cls-9-a', name: 'Grade 9 - Section A', subject: 'Robotics & STEM Mechanics', students: 32, avg: '92.0% (A)', isClassTeacher: false, room: 'Maker Lab II' },
            ].map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedClassId(c.id)}
                className={`p-5 rounded-2xl border text-left transition flex flex-col justify-between ${
                  selectedClassId === c.id
                    ? 'bg-white border-primary shadow-md ring-2 ring-primary/20'
                    : 'bg-surface-card border-line hover:border-primary/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-ink-primary text-sm">{c.name}</span>
                    {c.isClassTeacher && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-indigo-50 text-primary border border-indigo-100">
                        Class Teacher
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-primary font-semibold mt-1">{c.subject}</div>
                  <div className="text-[11px] text-ink-muted mt-0.5">{c.room} • {c.students} Registered Learners</div>
                </div>

                <div className="pt-3 mt-3 border-t border-line flex items-center justify-between text-xs">
                  <span className="text-ink-secondary">Cohort Average:</span>
                  <span className="font-bold text-emerald-600">{c.avg}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Interactive Classroom Seating Chart (Visual Layout with Photo & Quick Status) */}
          <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
              <div>
                <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span>Interactive Seating Chart: Grade 10 - Section A (Room 302)</span>
                </h3>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Click any desk to inspect student profile, mark attendance, or record pastoral observation
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-ink-muted font-medium">Front of Class / Teacher Podium ↑</span>
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle hover:bg-white text-xs font-semibold text-ink-secondary flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Chart</span>
                </button>
              </div>
            </div>

            {/* Visual Desks Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 p-4 rounded-2xl bg-surface-subtle/60 border border-line">
              {students.map((student) => (
                <div
                  key={student.id}
                  onClick={() => setSelectedStudent(student)}
                  className={`p-3 rounded-2xl border transition cursor-pointer flex flex-col justify-between ${
                    selectedStudent?.id === student.id
                      ? 'bg-white border-primary shadow-md ring-2 ring-primary/20'
                      : student.status === 'A'
                      ? 'bg-red-50/70 border-red-200'
                      : student.status === 'L'
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-white border-line hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-800 flex items-center justify-center font-bold text-xs shrink-0">
                        {student.avatar}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-ink-primary truncate">{student.name}</div>
                        <div className="text-[10px] text-ink-muted font-mono">{student.rollNo}</div>
                      </div>
                    </div>

                    <span
                      className={`w-6 h-6 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 ${
                        student.status === 'P'
                          ? 'bg-emerald-100 text-emerald-800'
                          : student.status === 'A'
                          ? 'bg-red-100 text-red-800'
                          : student.status === 'L'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                      title={`Status: ${student.status}`}
                    >
                      {student.status}
                    </span>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-line/60 flex items-center justify-between text-[10px]">
                    <span className="text-ink-secondary">Avg: <strong>{student.gradeAvg}</strong></span>
                    <span className="text-emerald-700 font-medium">{student.attendancePct}% Att</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 3: MY STUDENTS (TEACHER 360° VIEW)
         ========================================================================= */}
      {activeModule === 'students' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">My Students Directory (Teacher 360° Profile)</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Restricted to students enrolled in your assigned classes. Privacy safeguarding enforced.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search by student name or roll..."
                className="px-3.5 py-1.5 rounded-xl border border-line text-xs bg-white text-ink-primary focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Students Table */}
          <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-subtle border-b border-line text-[10px] font-bold text-ink-muted uppercase">
                  <tr>
                    <th className="p-3.5">Roll No</th>
                    <th className="p-3.5">Student Name</th>
                    <th className="p-3.5">Attendance</th>
                    <th className="p-3.5">Grade Average</th>
                    <th className="p-3.5">Learning Strength</th>
                    <th className="p-3.5">Parent / Guardian</th>
                    <th className="p-3.5 text-right">360° Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {students.map((s) => (
                    <tr key={s.id} className="hover:bg-surface-subtle/50 transition">
                      <td className="p-3.5 font-mono font-bold text-ink-primary">{s.rollNo}</td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-800 flex items-center justify-center font-bold text-xs shrink-0">
                            {s.avatar}
                          </div>
                          <div>
                            <span className="font-bold text-ink-primary block">{s.name}</span>
                            <span className="text-[10px] text-ink-muted">Grade 10-A • Physics</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-ink-primary">{s.attendancePct}%</span>
                          <span
                            className={`w-2 h-2 rounded-full ${
                              s.attendancePct >= 90 ? 'bg-emerald-500' : 'bg-red-500'
                            }`}
                          />
                        </div>
                      </td>
                      <td className="p-3.5 font-bold text-primary">{s.gradeAvg}</td>
                      <td className="p-3.5 text-ink-secondary">{s.learningStrength}</td>
                      <td className="p-3.5">
                        <div className="text-ink-primary font-medium">{s.parentName}</div>
                        <div className="text-[10px] text-ink-muted font-mono">{s.parentPhone}</div>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => setSelectedStudent(s)}
                          className="px-3 py-1.5 rounded-xl bg-primary-soft hover:bg-primary text-primary hover:text-white font-bold transition text-xs"
                        >
                          View 360° Profile
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 4: FAST ATTENDANCE MANAGEMENT (DAILY & PERIOD-WISE)
         ========================================================================= */}
      {activeModule === 'attendance' && (
        <div className="space-y-6">
          {/* Attendance Header & Controls */}
          <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-ink-primary">Daily & Period Attendance Marker</h2>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Fast single-tap marking (Present, Absent, Late, Excused). Audit timestamp attached on submission.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleMarkAllPresent}
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Mark All Present</span>
                </button>

                <button
                  onClick={handleSaveAttendance}
                  className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit Attendance</span>
                </button>
              </div>
            </div>

            {/* Selector Strip: Class, Period, Date */}
            <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-ink-muted font-semibold">Cohort:</span>
                  <select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-line bg-white font-bold text-ink-primary"
                  >
                    <option value="cls-10-a">Grade 10 - Section A (Room 302)</option>
                    <option value="cls-8-b">Grade 8 - Section B (Room 105)</option>
                    <option value="cls-9-a">Grade 9 - Section A (Maker Lab)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-ink-muted font-semibold">Period:</span>
                  <select className="px-2.5 py-1.5 rounded-lg border border-line bg-white font-bold text-ink-primary">
                    <option>Period 1 (08:30 - 09:15 AM)</option>
                    <option>Period 3 (10:00 - 10:45 AM)</option>
                    <option>Period 6 (01:30 - 02:15 PM)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-ink-muted font-semibold">Date:</span>
                  <input
                    type="date"
                    defaultValue="2026-11-24"
                    className="px-2.5 py-1.5 rounded-lg border border-line bg-white font-mono text-ink-primary"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAttendanceViewMode('LIST')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    attendanceViewMode === 'LIST' ? 'bg-primary text-white' : 'bg-surface-subtle text-ink-secondary'
                  }`}
                >
                  Roster List
                </button>
                <button
                  onClick={() => setAttendanceViewMode('SEATING')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    attendanceViewMode === 'SEATING' ? 'bg-primary text-white' : 'bg-surface-subtle text-ink-secondary'
                  }`}
                >
                  Seating Chart Mode
                </button>
              </div>
            </div>
          </div>

          {attendanceSavedToast && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between animate-in fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Attendance saved to institutional database with cryptographic teacher signature!</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-700">Timestamp: 2026-11-24 08:45 AM</span>
            </div>
          )}

          {/* Attendance Student Marking Roster */}
          <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
            <div className="divide-y divide-line">
              {students.map((student) => (
                <div
                  key={student.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-subtle/50 transition"
                >
                  <div className="flex items-center space-x-3.5">
                    <span className="font-mono text-xs font-bold text-ink-muted w-14 shrink-0">
                      {student.rollNo}
                    </span>
                    <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-800 flex items-center justify-center font-bold text-xs shrink-0">
                      {student.avatar}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-ink-primary">{student.name}</div>
                      <div className="text-[11px] text-ink-muted">
                        Attendance: <strong className="text-ink-primary">{student.attendancePct}%</strong> • Strength: {student.learningStrength}
                      </div>
                    </div>
                  </div>

                  {/* 4-State Toggle: P / A / L / E */}
                  <div className="flex items-center gap-1.5">
                    {(['P', 'A', 'L', 'E'] as const).map((code) => {
                      const isSelected = student.status === code;
                      const label = code === 'P' ? 'Present' : code === 'A' ? 'Absent' : code === 'L' ? 'Late' : 'Excused';

                      return (
                        <button
                          key={code}
                          onClick={() => handleToggleAttendance(student.id, code)}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1 ${
                            isSelected
                              ? code === 'P'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : code === 'A'
                                ? 'bg-red-600 text-white shadow-xs'
                                : code === 'L'
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'bg-blue-600 text-white shadow-xs'
                              : 'bg-surface-subtle hover:bg-line-soft text-ink-secondary border border-line'
                          }`}
                        >
                          <span>{code}</span>
                          <span className="hidden sm:inline text-[10px] font-medium opacity-90">({label})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 5: TIMETABLE & CLASS SCHEDULE
         ========================================================================= */}
      {activeModule === 'timetable' && <TeacherMyTimetablePanel />}

      {/* =========================================================================
          MODULE 6: LESSON PLANNER & CURRICULUM MANAGEMENT
         ========================================================================= */}
      {activeModule === 'lesson-planner' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Lesson Planner & Instructional Design</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Structured pedagogical planning: objectives, inquiry methods, formative exit checks & curriculum alignment
              </p>
            </div>

            <button
              onClick={() => setActiveModule('ai-assistant')}
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Draft Lesson with AI</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-primary bg-primary-soft px-2.5 py-1 rounded-full uppercase">
                    Active Plan: Unit 4 • Chapter 7
                  </span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    Approved by Academic Coordinator
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-ink-primary">
                    Electromagnetic Induction & Faraday-Lenz Phenomenon
                  </h3>
                  <p className="text-xs text-ink-secondary mt-1">
                    Grade 10 Physics • Duration: 45 Minutes • Room 302 & Physics Lab
                  </p>
                </div>

                <div className="space-y-3 pt-2 text-xs">
                  <div>
                    <h4 className="font-bold text-ink-primary uppercase tracking-wider text-[10px]">
                      Learning Objectives
                    </h4>
                    <ul className="list-disc list-inside text-ink-secondary mt-1 space-y-1">
                      <li>Derive Faraday&apos;s formula for electromotive force: ε = -N (dΦ/dt).</li>
                      <li>Observe Lenz&apos;s law opposing magnetic braking through a copper cylinder.</li>
                      <li>Distinguish between AC alternators and DC generator slip-rings.</li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-bold text-ink-primary uppercase tracking-wider text-[10px]">
                      Teaching Phases
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                      <div className="p-2.5 rounded-xl border border-line bg-surface-subtle">
                        <span className="font-bold text-ink-primary block">1. Hook Demo (7 min)</span>
                        <span className="text-ink-secondary text-[11px]">Eddy current tube demonstration</span>
                      </div>
                      <div className="p-2.5 rounded-xl border border-line bg-surface-subtle">
                        <span className="font-bold text-ink-primary">2. Mathematical Derivation (18 min)</span>
                        <span className="text-ink-secondary text-[11px] block">Board explanation of flux rates</span>
                      </div>
                      <div className="p-2.5 rounded-xl border border-line bg-surface-subtle">
                        <span className="font-bold text-ink-primary block">3. Lab Pair Hands-on (15 min)</span>
                        <span className="text-ink-secondary text-[11px]">Solenoid deflection measurement</span>
                      </div>
                      <div className="p-2.5 rounded-xl border border-line bg-surface-subtle">
                        <span className="font-bold text-ink-primary block">4. Exit Check (5 min)</span>
                        <span className="text-ink-secondary text-[11px]">3-question formative poll</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Curriculum Progress Sidebar */}
            <div className="space-y-4">
              <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
                <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider">
                  Syllabus Completion
                </h3>
                <div className="text-3xl font-bold text-emerald-600">68.4%</div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: '68.4%' }} />
                </div>
                <div className="text-xs text-ink-secondary space-y-1 pt-1">
                  <div className="flex justify-between">
                    <span>Units Completed:</span>
                    <strong className="text-ink-primary">4 of 6</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Target Date:</span>
                    <strong className="text-ink-primary">Feb 15, 2027</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 7: CURRICULUM & SYLLABUS TRACKING
         ========================================================================= */}
      {activeModule === 'curriculum' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Curriculum & Syllabus Matrix</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Subject-wise chapter tracking, planned vs actual coverage, revision periods & curriculum deadlines
              </p>
            </div>
            <span className="text-xs font-bold text-primary bg-primary-soft px-3 py-1.5 rounded-xl">
              CBSE / IB / Cambridge Aligned
            </span>
          </div>

          <div className="space-y-3">
            {[
              { unit: 'Unit 1', title: 'Kinematics & Newtonian Mechanics', status: 'Completed', pct: 100, periods: 14 },
              { unit: 'Unit 2', title: 'Work, Energy, Power & Collisions', status: 'Completed', pct: 100, periods: 12 },
              { unit: 'Unit 3', title: 'Thermodynamics & Kinetic Theory', status: 'Completed', pct: 100, periods: 16 },
              { unit: 'Unit 4', title: 'Electromagnetism & Induction', status: 'In Progress', pct: 60, periods: 18 },
              { unit: 'Unit 5', title: 'Optics, Lasers & Wave Theory', status: 'Upcoming', pct: 0, periods: 14 },
              { unit: 'Unit 6', title: 'Modern Physics & Nuclear Energy', status: 'Upcoming', pct: 0, periods: 10 },
            ].map((u, i) => (
              <div key={i} className="p-4 rounded-2xl border border-line bg-surface-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-card">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-primary">{u.unit}</span>
                    <span className="font-bold text-ink-primary text-sm">{u.title}</span>
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">{u.periods} Planned Teaching Periods</div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-32 hidden sm:block">
                    <div className="text-[10px] text-right font-bold text-ink-muted mb-1">{u.pct}%</div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${u.pct}%` }} />
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    u.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : u.status === 'In Progress' ? 'bg-indigo-50 text-primary' : 'bg-surface-subtle text-ink-muted'
                  }`}>
                    {u.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 8: ASSIGNMENTS & HOMEWORK MANAGEMENT
         ========================================================================= */}
      {activeModule === 'assignments' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Assignments, Homework & Rubrics</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Create assignments, configure scoring rubrics, track submissions & enter annotated marks
              </p>
            </div>

            <button
              onClick={() => setActiveModule('ai-assistant')}
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate Questions with AI</span>
            </button>
          </div>

          {/* Create Assignment Form Card */}
          <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card space-y-4">
            <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" />
              <span>Publish New Class Assignment</span>
            </h3>

            <form onSubmit={handlePublishHomework} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-bold text-ink-primary block mb-1">Assignment Title</label>
                  <input
                    type="text"
                    required
                    value={hwTitle}
                    onChange={(e) => setHwTitle(e.target.value)}
                    placeholder="e.g. Lab Experiment 4: Solenoid Inductance & EMF Plot"
                    className="w-full px-3 py-2 rounded-xl border border-line bg-white text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="font-bold text-ink-primary block mb-1">Max Score</label>
                  <input
                    type="number"
                    value={hwMaxMarks}
                    onChange={(e) => setHwMaxMarks(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-line bg-white text-ink-primary"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-ink-primary block mb-1">Instructions & Grading Rubric</label>
                <textarea
                  rows={3}
                  value={hwInstructions}
                  onChange={(e) => setHwInstructions(e.target.value)}
                  placeholder="Detail instructions: students must upload a single PDF including experimental circuit sketch, raw measurements table, and least-squares slope calculation..."
                  className="w-full px-3 py-2 rounded-xl border border-line bg-white text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2 text-ink-secondary">
                  <Clock className="w-4 h-4 text-ink-muted" />
                  <span>Due Date:</span>
                  <input
                    type="date"
                    value={hwDueDate}
                    onChange={(e) => setHwDueDate(e.target.value)}
                    className="px-2 py-1 rounded-lg border border-line bg-white font-mono"
                  />
                </div>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold transition shadow-xs"
                >
                  Publish to Class
                </button>
              </div>
            </form>

            {hwPublishedToast && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold animate-in fade-in flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Assignment published to student portal and notifications dispatched to parent devices!</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 9: STUDY MATERIALS & DIGITAL RESOURCE LIBRARY
         ========================================================================= */}
      {activeModule === 'materials' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Digital Study Materials & Resource Library</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Upload lecture slides, PDF summaries, simulation links, and practice problem sets
              </p>
            </div>

            <button className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-1.5 shadow-xs">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload New File</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { title: 'Chapter 7: Magnetic Flux & Solenoid Handout', type: 'PDF Document (4.2 MB)', downloads: 34, date: 'Uploaded Yesterday' },
              { title: 'Physics Lab II: Oscilloscope & Probe Manual', type: 'Laboratory Guide (2.8 MB)', downloads: 29, date: 'Uploaded 3 days ago' },
              { title: 'STEM Formula Sheet & Calculus Derivations', type: 'Cheat Sheet (1.1 MB)', downloads: 38, date: 'Uploaded last week' },
              { title: 'PhET Interactive Simulation: Faraday Coil', type: 'Web Applet Link', downloads: 41, date: 'External Resource' },
            ].map((mat, i) => (
              <div key={i} className="p-5 rounded-2xl border border-line bg-surface-card shadow-card flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold text-primary bg-primary-soft px-2 py-0.5 rounded-full">
                    {mat.type.split(' ')[0]}
                  </span>
                  <h4 className="font-bold text-ink-primary text-sm mt-2">{mat.title}</h4>
                  <p className="text-xs text-ink-secondary mt-1">{mat.type}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-xs">
                  <span className="text-ink-muted">{mat.downloads} Downloads</span>
                  <button className="text-primary font-bold hover:underline flex items-center gap-1">
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 10: EXAMINATIONS, INVIGILATION DUTIES & SUBJECT-RESTRICTED MARKS ENTRY
         ========================================================================= */}
      {activeModule === 'examinations' && <TeacherExamDutiesAndMarksPanel />}

      {/* =========================================================================
          MODULE 11: DIGITAL GRADEBOOK & ANALYTICS
         ========================================================================= */}
      {activeModule === 'gradebook' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Digital Gradebook & Weighted Scoring</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Classroom weighted score matrix: homework (20%), quizzes (20%), mid-term (30%), finals (30%)
              </p>
            </div>
            <button className="px-3 py-1.5 rounded-xl border border-line bg-white hover:bg-surface-subtle text-xs font-bold text-primary flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface-subtle border-b border-line text-[10px] font-bold text-ink-muted uppercase">
                <tr>
                  <th className="p-3.5">Roll No</th>
                  <th className="p-3.5">Student Name</th>
                  <th className="p-3.5">Homework (20%)</th>
                  <th className="p-3.5">Quizzes (20%)</th>
                  <th className="p-3.5">Mid-Term (30%)</th>
                  <th className="p-3.5">Practical (30%)</th>
                  <th className="p-3.5">Overall Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {students.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-surface-subtle/50 transition">
                    <td className="p-3.5 font-mono font-bold text-ink-primary">{s.rollNo}</td>
                    <td className="p-3.5 font-bold text-ink-primary">{s.name}</td>
                    <td className="p-3.5 font-mono">19/20</td>
                    <td className="p-3.5 font-mono">18/20</td>
                    <td className="p-3.5 font-mono">27/30</td>
                    <td className="p-3.5 font-mono">29/30</td>
                    <td className="p-3.5 font-bold text-emerald-600">{s.gradeAvg}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 12: REPORT CARDS & HOLISTIC PROGRESS CARD (HPC)
         ========================================================================= */}
      {activeModule === 'report-cards' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">{archetypeConfig.hpcLabel} & Remarks</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Enter qualitative teacher observations, co-curricular remarks, and competency evaluations
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/report-card-builder"
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Open Visual Report Card Builder →</span>
              </Link>
              <span className="text-xs font-bold text-primary bg-primary-soft px-3 py-1.5 rounded-xl">
                Term 2 Reporting Active
              </span>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card space-y-4">
            <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider">
              Student Remark Entry Desk
            </h3>

            <div className="space-y-3">
              {students.slice(0, 3).map((s) => (
                <div key={s.id} className="p-4 rounded-xl border border-line bg-surface-subtle space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-ink-primary text-sm">{s.name} ({s.rollNo})</span>
                    <span className="font-mono text-primary font-bold">Grade: {s.gradeAvg}</span>
                  </div>
                  <textarea
                    rows={2}
                    defaultValue={s.notes}
                    placeholder="Enter official teacher remark for student report card..."
                    className="w-full p-2.5 rounded-lg border border-line bg-white text-ink-primary focus:outline-none focus:border-primary text-xs"
                  />
                  <div className="flex justify-end">
                    <button className="px-3 py-1 bg-primary text-white font-bold rounded-lg text-[11px]">
                      Save Remark
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 13: CLASSROOM ACTIVITIES & STUDENT ENGAGEMENT
         ========================================================================= */}
      {activeModule === 'activities' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Classroom Activities & Student Engagement</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Live classroom polls, discussions, peer presentations, and interactive lab competitions
              </p>
            </div>
            <button className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              <span>Launch Live Poll</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl border border-line bg-surface-card shadow-card space-y-3">
              <span className="text-xs font-bold text-primary bg-primary-soft px-2 py-0.5 rounded-full">
                Live Classroom Poll
              </span>
              <h3 className="font-bold text-ink-primary text-sm">
                &ldquo;If magnetic flux triples in half the time, what is the EMF ratio?&rdquo;
              </h3>
              <div className="space-y-2 text-xs">
                <div className="p-2 rounded-lg bg-surface-subtle flex justify-between">
                  <span>A) 3x original</span>
                  <span className="font-bold text-ink-muted">14% (5 votes)</span>
                </div>
                <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex justify-between font-bold">
                  <span>B) 6x original (Correct)</span>
                  <span>78% (28 votes)</span>
                </div>
                <div className="p-2 rounded-lg bg-surface-subtle flex justify-between">
                  <span>C) 1.5x original</span>
                  <span className="font-bold text-ink-muted">8% (3 votes)</span>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-line bg-surface-card shadow-card space-y-3">
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                Collaborative Group Project
              </span>
              <h3 className="font-bold text-ink-primary text-sm">
                &ldquo;Solenoid Micro-Generator Prototype Contest&rdquo;
              </h3>
              <p className="text-xs text-ink-secondary">
                Teams of 4 construct a hand-crank electromagnetic generator. Evaluated on voltage output and material recycling.
              </p>
              <div className="text-[11px] text-ink-muted font-medium">8 Teams Enrolled • Showcase Friday Period 6</div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 14: COMMUNICATION CENTRE
         ========================================================================= */}
      {activeModule === 'communication' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Communication Centre</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Parent messages, student inquiry channels, and whole-class announcements with safeguarding controls
              </p>
            </div>
            <button className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5" />
              <span>Broadcast Announcement</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-2">
              <div className="text-xs font-bold text-ink-muted uppercase">Recent Conversations</div>
              {[
                { name: 'Dr. Ella Montgomery (Parent)', last: 'Inquiring regarding Aria’s Olympiad prep materials', time: '10:45 AM', unread: true },
                { name: 'Marcus Hayes (Parent)', last: 'Thank you for the physics lab feedback note', time: 'Yesterday', unread: false },
                { name: 'Jin-Woo Kim (Parent)', last: 'David was unwell yesterday morning, doctor slip attached', time: 'Nov 22', unread: false },
              ].map((c, i) => (
                <div key={i} className="p-2.5 rounded-xl hover:bg-surface-subtle cursor-pointer border border-transparent hover:border-line transition text-xs">
                  <div className="flex justify-between font-bold text-ink-primary">
                    <span>{c.name}</span>
                    <span className="text-[10px] text-ink-muted font-normal">{c.time}</span>
                  </div>
                  <div className="text-[11px] text-ink-secondary truncate mt-0.5">{c.last}</div>
                </div>
              ))}
            </div>

            <div className="md:col-span-2 bg-surface-card border border-line rounded-2xl p-6 shadow-card space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-line">
                  <div>
                    <h3 className="font-bold text-ink-primary text-sm">Dr. Ella Montgomery (Parent of Aria Montgomery)</h3>
                    <p className="text-[11px] text-ink-muted">Aria Montgomery • Grade 10-A • Physics Track</p>
                  </div>
                  <span className="text-xs text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
                    Online
                  </span>
                </div>

                <div className="space-y-3 py-4 text-xs">
                  <div className="p-3 rounded-2xl bg-surface-subtle text-ink-primary max-w-md">
                    Good morning Dr. Sterling, Aria mentioned there is an upcoming National Physics Olympiad qualifying test. Could you advise which past papers she should review?
                  </div>
                  <div className="p-3 rounded-2xl bg-primary text-white max-w-md ml-auto">
                    Good morning Dr. Montgomery! Aria is doing brilliantly. I have uploaded the 2024 and 2025 regional Olympiad papers to her digital library portal under Chapter 7.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-line">
                <input
                  type="text"
                  placeholder="Type verified message to parent..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-line bg-white text-xs text-ink-primary focus:outline-none focus:border-primary"
                />
                <button className="px-4 py-2 bg-primary text-white font-bold rounded-xl text-xs flex items-center gap-1">
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 15: PARENT-TEACHER MEETINGS (PTM)
         ========================================================================= */}
      {activeModule === 'ptm' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Parent-Teacher Conferences (PTM)</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Meeting slot scheduler, agenda notes, action items, and follow-up tracking
              </p>
            </div>
            <button className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-1.5 shadow-xs">
              <Calendar className="w-3.5 h-3.5" />
              <span>Book PTM Slot</span>
            </button>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card space-y-4">
            <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider">
              Upcoming Parent Conference Schedule (Dec 2, 2026)
            </h3>

            <div className="space-y-3">
              {[
                { time: '02:00 - 02:15 PM', parent: 'Dr. Ella Montgomery', student: 'Aria Montgomery', purpose: 'Olympiad training progression', room: 'Physics Lab II / Zoom' },
                { time: '02:20 - 02:35 PM', parent: 'Jin-Woo Kim', student: 'David Kim', purpose: 'Review Monday attendance & lab catch-up', room: 'Conference Room 102' },
                { time: '02:40 - 02:55 PM', parent: 'Rajesh Patel', student: 'Harry Patel', purpose: 'Medical protocol & physical lab accommodations', room: 'Room 302' },
              ].map((m, i) => (
                <div key={i} className="p-4 rounded-xl border border-line bg-surface-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-bold text-ink-primary text-sm">{m.parent} ({m.student})</span>
                    <div className="text-ink-secondary mt-0.5">{m.purpose} • {m.room}</div>
                  </div>
                  <span className="font-mono font-bold text-primary">{m.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 16: STUDENT OBSERVATIONS & SUPPORT
         ========================================================================= */}
      {activeModule === 'observations' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Student Observations, Behavior & Intervention Plans</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Pastoral notes, positive achievements, learning difficulties & counselor escalation
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { student: 'David Kim (10-A-04)', category: 'Intervention Plan', note: 'Demonstrated difficulty with algebraic calculus in Faraday equations. Assigned 1-on-1 peer mentor (Grace Hopper).', status: 'In Progress' },
              { student: 'Grace Hopper (10-A-07)', category: 'Positive Commendation', note: 'Assisted 3 peers during solenoid circuit debugging with remarkable patience.', status: 'Commendation Awarded' },
            ].map((obs, i) => (
              <div key={i} className="p-5 rounded-2xl border border-line bg-surface-card shadow-card space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink-primary text-sm">{obs.student}</span>
                  <span className="text-[10px] font-bold text-primary bg-primary-soft px-2 py-0.5 rounded-full">
                    {obs.category}
                  </span>
                </div>
                <p className="text-ink-secondary leading-relaxed">{obs.note}</p>
                <div className="pt-2 text-[11px] text-ink-muted flex justify-between">
                  <span>Logged by Dr. Marcus Sterling</span>
                  <strong className="text-emerald-600">{obs.status}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 17: DUTIES & SUBSTITUTION
         ========================================================================= */}
      {activeModule === 'duties' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Substitute Teaching & Examination Invigilation Duties</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Temporary class cover assignments, examination hall invigilation, and incident reporting
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {[
              { role: 'Examination Invigilator', title: 'Grade 12 Chemistry Mid-Term Exam', date: 'Thursday, Nov 27 • 09:00 AM - 12:00 PM', location: 'Main Examination Hall A (Desks 1-60)', instructions: 'Arrive 15 minutes prior for sealed packet verification.' },
              { role: 'Substitute Teacher Cover', title: 'Cover for Ms. Davis (Mathematics Grade 9-B)', date: 'Tuesday, Period 6 • 01:30 PM', location: 'Room 204', instructions: 'Assigned geometry worksheet from Ms. Davis lesson plan.' },
            ].map((d, i) => (
              <div key={i} className="p-5 rounded-2xl border border-line bg-surface-card shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-xs font-bold text-primary bg-primary-soft px-2 py-0.5 rounded-full">
                    {d.role}
                  </span>
                  <h3 className="font-bold text-ink-primary text-sm mt-1">{d.title}</h3>
                  <div className="text-ink-secondary mt-0.5">{d.date} • {d.location}</div>
                  <div className="text-[11px] text-ink-muted mt-1 italic">&ldquo;{d.instructions}&rdquo;</div>
                </div>
                <button className="px-3.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-bold text-ink-primary shrink-0">
                  Acknowledge Duty
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 18: MY TASKS & LEAVE
         ========================================================================= */}
      {activeModule === 'tasks-leave' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Faculty Workload, Tasks & Leave Applications</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Apply for academic leave, check leave balances, and track departmental deliverables
              </p>
            </div>
            <button className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-1.5 shadow-xs">
              <Plus className="w-3.5 h-3.5" />
              <span>Apply for Leave</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl border border-line bg-surface-card shadow-card text-center">
              <span className="text-xs text-ink-muted uppercase font-bold">Casual Leave</span>
              <div className="text-2xl font-bold text-primary mt-1">6 Days Left</div>
              <span className="text-[10px] text-ink-secondary">6 used of 12</span>
            </div>
            <div className="p-4 rounded-2xl border border-line bg-surface-card shadow-card text-center">
              <span className="text-xs text-ink-muted uppercase font-bold">Medical / Sick Leave</span>
              <div className="text-2xl font-bold text-emerald-600 mt-1">10 Days Left</div>
              <span className="text-[10px] text-ink-secondary">0 used of 10</span>
            </div>
            <div className="p-4 rounded-2xl border border-line bg-surface-card shadow-card text-center">
              <span className="text-xs text-ink-muted uppercase font-bold">Academic / Duty Leave</span>
              <div className="text-2xl font-bold text-indigo-600 mt-1">4 Days Left</div>
              <span className="text-[10px] text-ink-secondary">Olympiad & Conference</span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 19: FACULTY CONTINUING PROFESSIONAL DEVELOPMENT (CPD)
         ========================================================================= */}
      {activeModule === 'cpd' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Faculty Professional Development (CPD)</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Training workshops, certifications, pedagogical hours & NEP/Accreditation goal logs
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
              32 / 50 Annual CPD Hours Completed
            </span>
          </div>

          <div className="space-y-3">
            {[
              { title: 'Interactive Inquiry in Physics Classrooms', provider: 'National Science Teachers Association', hours: '12 Hours', date: 'Completed Oct 2026', cert: 'Verified' },
              { title: 'AI Ethics in Formative Assessment & Grading', provider: 'EdTech Global Alliance', hours: '8 Hours', date: 'Completed Sep 2026', cert: 'Verified' },
              { title: 'Holistic Progress Card (HPC) & Competency rubrics', provider: 'CBSE / Academic Board', hours: '12 Hours', date: 'Completed Aug 2026', cert: 'Verified' },
            ].map((c, i) => (
              <div key={i} className="p-4 rounded-xl border border-line bg-surface-card shadow-card flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-ink-primary text-sm">{c.title}</span>
                  <div className="text-ink-secondary mt-0.5">{c.provider} • {c.hours} • {c.date}</div>
                </div>
                <span className="font-mono text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                  {c.cert}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 20: AI TEACHING ASSISTANT
         ========================================================================= */}
      {activeModule === 'ai-assistant' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <span>AI Teaching Assistant (Safe & Approved Teacher Co-Pilot)</span>
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Generate lesson plans, question banks, MCQs, personalized feedback drafts, and rubric criteria with teacher approval
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-primary bg-primary-soft px-3 py-1.5 rounded-xl">
              Teacher Verified Engine
            </span>
          </div>

          {/* AI Generator Console */}
          <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                { id: 'lesson', label: '📖 Lesson Plan Drafter' },
                { id: 'quiz', label: '🎯 MCQ / Question Bank' },
                { id: 'feedback', label: '💬 Personalized Feedback' },
                { id: 'rubric', label: '📊 Scoring Rubric' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setAiPromptType(t.id as any)}
                  className={`px-3.5 py-1.5 rounded-xl font-bold transition ${
                    aiPromptType === t.id ? 'bg-primary text-white' : 'bg-surface-subtle text-ink-secondary'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={aiTopicInput}
                onChange={(e) => setAiTopicInput(e.target.value)}
                placeholder="Enter topic or curriculum concept..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-line text-xs bg-white text-ink-primary focus:outline-none focus:border-primary"
              />
              <button
                onClick={handleRunAiAssistant}
                disabled={aiGenerating}
                className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
              >
                {aiGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Draft</span>
                  </>
                )}
              </button>
            </div>

            {/* AI Generated Result Display */}
            {aiGeneratedResult && (
              <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3 text-xs animate-in fade-in">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-primary text-sm flex items-center gap-1.5">
                    <Bot className="w-4 h-4" />
                    <span>{aiGeneratedResult.title}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setActiveModule('lesson-planner')}
                      className="px-3 py-1 bg-primary text-white font-bold rounded-lg text-xs"
                    >
                      Insert into Lesson Planner
                    </button>
                  </div>
                </div>

                {aiGeneratedResult.objectives && (
                  <div>
                    <span className="font-bold text-ink-primary uppercase tracking-wider text-[10px]">
                      Learning Objectives:
                    </span>
                    <ul className="list-disc list-inside text-ink-secondary mt-1 space-y-0.5">
                      {aiGeneratedResult.objectives.map((o: string, idx: number) => (
                        <li key={idx}>{o}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiGeneratedResult.phases && (
                  <div>
                    <span className="font-bold text-ink-primary uppercase tracking-wider text-[10px]">
                      Pedagogical Timeline:
                    </span>
                    <div className="space-y-1.5 mt-1">
                      {aiGeneratedResult.phases.map((p: any, idx: number) => (
                        <div key={idx} className="p-2 rounded-lg bg-white border border-indigo-100 flex items-start gap-2">
                          <span className="font-mono font-bold text-primary shrink-0">{p.time}</span>
                          <div>
                            <strong className="text-ink-primary">{p.title}:</strong>{' '}
                            <span className="text-ink-secondary">{p.description}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 21: MY REPORTS & ANALYTICS
         ========================================================================= */}
      {activeModule === 'reports' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">Faculty Academic Reports & Exports</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Export period attendance summaries, class grade distributions, and syllabus progress audits
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { title: 'Monthly Attendance Ledger (Grade 10-A)', format: 'PDF / Excel', desc: 'Detailed student daily markers, late arrivals & leave slips' },
              { title: 'Mid-Term Grade Distribution & Bell Curve', format: 'Excel / CSV', desc: 'Score frequencies, standard deviation & cohort median' },
              { title: 'Term 2 Syllabus Completion Audit', format: 'PDF Document', desc: 'Planned vs actual timeline validated by Academic Coordinator' },
            ].map((r, i) => (
              <div key={i} className="p-5 rounded-2xl border border-line bg-surface-card shadow-card flex flex-col justify-between text-xs">
                <div>
                  <span className="font-mono font-bold text-primary bg-primary-soft px-2 py-0.5 rounded">
                    {r.format}
                  </span>
                  <h4 className="font-bold text-ink-primary text-sm mt-2">{r.title}</h4>
                  <p className="text-ink-secondary mt-1">{r.desc}</p>
                </div>
                <button className="mt-4 pt-3 border-t border-line text-primary font-bold hover:underline flex items-center gap-1 justify-end">
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Report</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODULE 22: FACULTY PROFILE & SETTINGS
         ========================================================================= */}
      {activeModule === 'profile' && (
        <div className="space-y-6">
          <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-primary flex items-center justify-center font-bold text-xl">
                MS
              </div>
              <div>
                <h3 className="text-lg font-bold text-ink-primary">Dr. Marcus Sterling</h3>
                <p className="text-xs text-ink-secondary">Employee ID: FAC-PHY-2024 • Ph.D. in Applied Physics (MIT)</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] font-bold text-primary bg-primary-soft px-2 py-0.5 rounded-full">
                    Senior Faculty & STEM Lead
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    Active Faculty Status
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-ink-muted uppercase font-bold text-[10px]">Department:</span>
                <div className="font-bold text-ink-primary mt-0.5">Physics, Energy & Robotics Division</div>
              </div>
              <div>
                <span className="text-ink-muted uppercase font-bold text-[10px]">Academic Sessions:</span>
                <div className="font-bold text-ink-primary mt-0.5">2026-2027 (Term 1 & Term 2)</div>
              </div>
              <div>
                <span className="text-ink-muted uppercase font-bold text-[10px]">Assigned Sections:</span>
                <div className="font-bold text-ink-primary mt-0.5">Grade 10-A (Class Teacher), Grade 8-B, Grade 9-A</div>
              </div>
              <div>
                <span className="text-ink-muted uppercase font-bold text-[10px]">Emergency Contact:</span>
                <div className="font-bold text-ink-primary mt-0.5">+1 (555) 019-3382 (Sarah Sterling - Spouse)</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          STUDENT 360° MODAL DRAWER
         ========================================================================= */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-line shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-800 flex items-center justify-center font-bold text-sm">
                  {selectedStudent.avatar}
                </div>
                <div>
                  <h3 className="font-bold text-ink-primary text-base">{selectedStudent.name}</h3>
                  <p className="text-xs text-ink-muted font-mono">{selectedStudent.rollNo} • Grade 10-A</p>
                </div>
              </div>
              <button onClick={() => setSelectedStudent(null)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-surface-subtle">
                <div>
                  <span className="text-ink-muted uppercase text-[10px] font-bold">Attendance Rate</span>
                  <div className="text-base font-bold text-emerald-600">{selectedStudent.attendancePct}%</div>
                </div>
                <div>
                  <span className="text-ink-muted uppercase text-[10px] font-bold">Grade Average</span>
                  <div className="text-base font-bold text-primary">{selectedStudent.gradeAvg}</div>
                </div>
              </div>

              <div>
                <span className="font-bold text-ink-primary block mb-0.5">Teacher Observations & Notes</span>
                <p className="text-ink-secondary bg-surface-subtle p-2.5 rounded-lg leading-relaxed">
                  {selectedStudent.notes}
                </p>
              </div>

              <div>
                <span className="font-bold text-ink-primary block mb-0.5">Parent / Guardian Contact</span>
                <div className="p-2.5 rounded-lg border border-line flex justify-between">
                  <span>{selectedStudent.parentName}</span>
                  <span className="font-mono font-bold text-primary">{selectedStudent.parentPhone}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  setSelectedStudent(null);
                  setActiveModule('communication');
                }}
                className="px-4 py-2 rounded-xl bg-primary text-white font-bold text-xs"
              >
                Send Message to Parent
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MOBILE DEDICATED BOTTOM BAR (TOUCH-FRIENDLY QUICK NAVIGATION)
         ========================================================================= */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-line px-3 py-2 z-40 flex items-center justify-around shadow-lg text-[10px]">
        {[
          { id: 'dashboard', label: 'Schedule', icon: Clock },
          { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
          { id: 'classes', label: 'Classes', icon: Users },
          { id: 'assignments', label: 'Grading', icon: ClipboardList },
          { id: 'ai-assistant', label: 'AI Co-Pilot', icon: Sparkles },
        ].map((btn) => {
          const Icon = btn.icon;
          const isActive = activeModule === btn.id;
          return (
            <button
              key={btn.id}
              onClick={() => setActiveModule(btn.id as PortalModule)}
              className={`flex flex-col items-center gap-1 font-bold ${
                isActive ? 'text-primary' : 'text-ink-muted'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{btn.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TeacherExamDutiesAndMarksPanel() {
  const { examinations, invigilatorAssignments } = useExaminationStore();
  const [teacherId, setTeacherId] = useState('tch-1');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const myDuties = invigilatorAssignments.filter(
    (d) => d.mainInvigilatorId === teacherId || d.assistantInvigilatorId === teacherId
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-ink-primary">Assigned Invigilation Duties & Subject Marks Entry</h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Faculty can enter marks exclusively for assigned subjects (permission-verified) and review room invigilation rosters.
          </p>
        </div>
        <select
          value={teacherId}
          onChange={(e) => setTeacherId(e.target.value)}
          className="px-3 py-1.5 text-xs font-bold bg-white border border-line rounded-xl"
        >
          <option value="tch-1">Dr. Marcus Sterling (Physics)</option>
          <option value="tch-2">Dr. Harrison Wells (Chemistry)</option>
          <option value="tch-4">Julian Henderson (English / Humanities)</option>
          <option value="tch-5">Prof. Hannah Alvarez (Mathematics)</option>
          <option value="tch-6">Ms. Mei Chen (Computer Science)</option>
        </select>
      </div>

      {toastMsg && (
        <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs font-bold text-indigo-800">
          {toastMsg}
        </div>
      )}

      <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
        <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider">
          My Hall Invigilation Duties ({myDuties.length})
        </h3>
        {myDuties.length === 0 ? (
          <div className="text-xs text-ink-muted">No room invigilation duties scheduled for this teacher profile.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myDuties.map((d) => (
              <div key={d.id} className="p-3.5 rounded-xl border border-line bg-surface-subtle text-xs flex justify-between items-center">
                <div>
                  <div className="font-bold text-ink-primary">{d.subjectName} — Room {d.roomNumber}</div>
                  <div className="text-ink-secondary">{d.examDate} • Reporting {d.reportingTime} ({d.dutyStartTime}–{d.dutyEndTime})</div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[10px]">{d.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
        <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider">
          Subject-Restricted Marks Entry Sheet (Active Exam: {examinations[0]?.name})
        </h3>
        <MarksResultSheetPanel
          subView="MARKS"
          lockedActorTeacherId={teacherId}
          onToast={(m) => {
            setToastMsg(m);
            setTimeout(() => setToastMsg(null), 4000);
          }}
        />
      </div>
    </div>
  );
}
