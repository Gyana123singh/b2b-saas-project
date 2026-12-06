'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  Filter,
  Plus,
  Table as TableIcon,
  LayoutGrid,
  GraduationCap,
  Mail,
  Phone,
  Calendar,
  CheckCircle2,
  Clock,
  Award,
  AlertCircle,
  MoreVertical,
  X,
  Download,
  BookOpen,
  DollarSign,
  UserCheck,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { useWebCampusStore } from '@/store/campus-store';

export interface IStudent {
  id: string;
  rollNo: string;
  name: string;
  email: string;
  phone: string;
  batch: string;
  course: string;
  guardianName: string;
  guardianPhone: string;
  attendancePct: number;
  feeStatus: 'PAID' | 'PARTIAL' | 'PENDING' | 'OVERDUE';
  enrollmentDate: string;
  gpa: number;
  avatarBg: string;
}

const INITIAL_STUDENTS: IStudent[] = [
  {
    id: 'stu-101',
    rollNo: '2026-ENG-042',
    name: 'Aria Montgomery',
    email: 'aria.m@beacon.edu',
    phone: '+1 (555) 349-1102',
    batch: 'Batch 2026-A (Morning)',
    course: 'Advanced Computer Science & AI',
    guardianName: 'Arthur Montgomery',
    guardianPhone: '+1 (555) 349-1100',
    attendancePct: 96.5,
    feeStatus: 'PAID',
    enrollmentDate: '2026-01-15',
    gpa: 3.92,
    avatarBg: 'bg-indigo-100 text-indigo-700',
  },
  {
    id: 'stu-102',
    rollNo: '2026-MED-018',
    name: 'Liam Chen',
    email: 'liam.chen@beacon.edu',
    phone: '+1 (555) 782-4419',
    batch: 'Batch 2026-PreMed',
    course: 'Biomedical & Clinical Sciences',
    guardianName: 'Dr. Kevin Chen',
    guardianPhone: '+1 (555) 782-4400',
    attendancePct: 92.0,
    feeStatus: 'PARTIAL',
    enrollmentDate: '2026-01-18',
    gpa: 3.85,
    avatarBg: 'bg-emerald-100 text-emerald-700',
  },
  {
    id: 'stu-103',
    rollNo: '2026-BUS-077',
    name: 'Sophia Rodriguez',
    email: 'sophia.r@beacon.edu',
    phone: '+1 (555) 912-3301',
    batch: 'Batch 2026-B (Afternoon)',
    course: 'Executive Business Administration',
    guardianName: 'Maria Rodriguez',
    guardianPhone: '+1 (555) 912-3300',
    attendancePct: 88.4,
    feeStatus: 'OVERDUE',
    enrollmentDate: '2026-02-01',
    gpa: 3.45,
    avatarBg: 'bg-amber-100 text-amber-700',
  },
  {
    id: 'stu-104',
    rollNo: '2026-ENG-099',
    name: 'Ethan Patel',
    email: 'ethan.p@beacon.edu',
    phone: '+1 (555) 231-8890',
    batch: 'Batch 2026-A (Morning)',
    course: 'Advanced Computer Science & AI',
    guardianName: 'Rajesh Patel',
    guardianPhone: '+1 (555) 231-8800',
    attendancePct: 98.2,
    feeStatus: 'PAID',
    enrollmentDate: '2026-01-10',
    gpa: 4.0,
    avatarBg: 'bg-blue-100 text-blue-700',
  },
  {
    id: 'stu-105',
    rollNo: '2026-LIT-012',
    name: 'Maya Lin',
    email: 'maya.lin@beacon.edu',
    phone: '+1 (555) 674-2231',
    batch: 'Batch 2026-Humanities',
    course: 'Modern Literature & Creative Media',
    guardianName: 'Jessica Lin',
    guardianPhone: '+1 (555) 674-2200',
    attendancePct: 94.1,
    feeStatus: 'PAID',
    enrollmentDate: '2026-01-20',
    gpa: 3.78,
    avatarBg: 'bg-purple-100 text-purple-700',
  },
];

const FEE_BADGES = {
  PAID: { label: 'Paid', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  PARTIAL: { label: 'Partial Due', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
  PENDING: { label: 'Pending Invoice', bg: 'bg-blue-50 text-blue-700 border-blue-200' },
  OVERDUE: { label: 'Fee Overdue', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function StudentsPage() {
  const { activeTenant } = useAuthStore();
  const campusStudents = useWebCampusStore((s) => s.students);
  const addCampusStudent = useWebCampusStore((s) => s.addStudent);
  const [students, setStudents] = useState<IStudent[]>(INITIAL_STUDENTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [feeFilter, setFeeFilter] = useState('ALL');
  const [selectedStudent, setSelectedStudent] = useState<IStudent | null>(null);

  // Add Student Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formStream, setFormStream] = useState('SCIENCE');
  const [formClassName, setFormClassName] = useState('Class XI Science');
  const [formSection, setFormSection] = useState('A');
  const [formBatch, setFormBatch] = useState('Batch 2026-A (Morning)');
  const [formCourse, setFormCourse] = useState('Advanced Computer Science & AI');
  const [formGuardian, setFormGuardian] = useState('');
  const [formPhone, setFormPhone] = useState('');

  const allStudents = useMemo(() => {
    const existingIds = new Set(students.map((s) => s.id));
    const campusMapped: IStudent[] = campusStudents
      .filter((cs) => !existingIds.has(cs.id))
      .map((cs) => ({
        id: cs.id,
        rollNo: cs.rollNo,
        name: cs.name,
        email: cs.email || `${cs.rollNo.toLowerCase()}@campus.edu`,
        phone: cs.parentPhone,
        batch: cs.className ? `${cs.className} - ${cs.section || 'A'}` : cs.batch,
        course: `${cs.stream} (${cs.year})`,
        guardianName: cs.parentName,
        guardianPhone: cs.parentPhone,
        attendancePct: cs.attendancePct,
        feeStatus: cs.feesPaidINR >= cs.totalFeesINR ? 'PAID' : cs.feesPaidINR > 0 ? 'PARTIAL' : 'PENDING',
        enrollmentDate: '2026-01-15',
        gpa: cs.cgpa,
        avatarBg: 'bg-indigo-100 text-indigo-700',
      }));
    return [...students, ...campusMapped];
  }, [students, campusStudents]);

  const filteredStudents = useMemo(() => {
    return allStudents.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.rollNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchBatch = batchFilter === 'ALL' || s.batch === batchFilter;
      const matchFee = feeFilter === 'ALL' || s.feeStatus === feeFilter;
      return matchSearch && matchBatch && matchFee;
    });
  }, [allStudents, searchQuery, batchFilter, feeFilter]);

  const resolveClassIdFromName = (name: string): string => {
    const norm = name.trim().toLowerCase();
    if (norm === 'class xi science') return 'cls-xi-sci';
    if (norm === 'class xii science') return 'cls-xii-sci';
    if (norm === 'class xi commerce') return 'cls-xi-com';
    if (norm === 'class xii commerce') return 'cls-xii-com';
    if (norm === 'class xi arts') return 'cls-xi-art';
    return `cls-${norm.replace(/[^a-z0-9]+/g, '-')}`;
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName) return;

    const cleanStream = (formStream || 'SCIENCE').trim().toUpperCase();
    const cleanClass = (formClassName || 'Class XI Science').trim();
    const cleanSection = (formSection || 'A').trim().toUpperCase();
    const rollNo = `2026-${cleanStream.slice(0, 3)}-${Math.floor(100 + Math.random() * 900)}`;
    const stuId = `stu-${Date.now()}`;

    addCampusStudent({
      id: stuId,
      rollNo,
      admissionNo: `ADM-${Math.floor(1000 + Math.random() * 9000)}`,
      name: formName.trim(),
      email: formEmail || `${formName.toLowerCase().replace(/\s+/g, '')}@campus.edu`,
      stream: cleanStream,
      year: cleanClass.toLowerCase().includes('xii') || cleanClass.toLowerCase().includes('2nd') ? '2nd Year' : '1st Year',
      classId: resolveClassIdFromName(cleanClass),
      className: cleanClass,
      section: cleanSection,
      batch: `${cleanClass} - ${cleanSection}`,
      parentId: 'par-1',
      parentName: formGuardian || 'Parent / Guardian',
      parentPhone: formPhone || '+1 (555) 000-3344',
      isHosteller: false,
    });

    const newStudent: IStudent = {
      id: stuId,
      rollNo,
      name: formName.trim(),
      email: formEmail || `${formName.toLowerCase().replace(/\s+/g, '')}@campus.edu`,
      phone: formPhone || '+1 (555) 000-1122',
      batch: `${cleanClass} - ${cleanSection}`,
      course: `${cleanStream} • ${cleanClass}`,
      guardianName: formGuardian || 'Parent / Guardian',
      guardianPhone: '+1 (555) 000-3344',
      attendancePct: 100,
      feeStatus: 'PAID',
      enrollmentDate: new Date().toISOString().split('T')[0],
      gpa: 3.8,
      avatarBg: 'bg-indigo-100 text-indigo-700',
    };

    setStudents([newStudent, ...students]);
    setShowAddModal(false);
    setFormName('');
    setFormEmail('');
    setFormGuardian('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Students Directory</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              {allStudents.length} Enrolled
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Academic records, batch allocations, attendance rates, and fee billing for {activeTenant?.name || 'Beacon Academy'}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Admit Student</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Total Student Body</span>
          <div className="text-xl font-bold text-ink-primary mt-1">1,480 Active</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">+128 new admissions</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Average Attendance</span>
          <div className="text-xl font-bold text-ink-primary mt-1">94.2%</div>
          <span className="text-[11px] text-primary font-semibold mt-1 block">Institutional compliance threshold: 85%</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Fee Collection Rate</span>
          <div className="text-xl font-bold text-ink-primary mt-1">91.4%</div>
          <span className="text-[11px] text-amber-600 font-semibold mt-1 block">$48,200 pending across terms</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Institutional GPA</span>
          <div className="text-xl font-bold text-ink-primary mt-1">3.74 / 4.0</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">Top 5% in regional accreditation</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by student name, roll number, email..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-primary transition"
            />
          </div>

          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="text-xs bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
          >
            <option value="ALL">All Batches</option>
            <option value="Batch 2026-A (Morning)">Batch 2026-A (Morning)</option>
            <option value="Batch 2026-B (Afternoon)">Batch 2026-B (Afternoon)</option>
            <option value="Batch 2026-PreMed">Batch 2026-PreMed</option>
            <option value="Batch 2026-Humanities">Batch 2026-Humanities</option>
          </select>

          <select
            value={feeFilter}
            onChange={(e) => setFeeFilter(e.target.value)}
            className="text-xs bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
          >
            <option value="ALL">All Fee Statuses</option>
            <option value="PAID">Paid in Full</option>
            <option value="PARTIAL">Partial Balance</option>
            <option value="OVERDUE">Overdue Fee</option>
          </select>
        </div>

        <button className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-line text-ink-secondary text-xs font-semibold hover:bg-surface-subtle transition">
          <Download className="w-3.5 h-3.5" />
          <span>Export Roster</span>
        </button>
      </div>

      {/* Students Data Table */}
      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Student & Roll No</th>
                <th className="py-3 px-4">Batch & Program</th>
                <th className="py-3 px-4">Attendance Rate</th>
                <th className="py-3 px-4">Academic GPA</th>
                <th className="py-3 px-4">Fee Status</th>
                <th className="py-3 px-4">Guardian Contact</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredStudents.map((s) => {
                const feeBadge = FEE_BADGES[s.feeStatus];
                return (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedStudent(s)}
                    className="hover:bg-surface-subtle/70 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${s.avatarBg}`}>
                          {s.name.split(' ').map((n) => n[0]).join('')}
                        </div>
                        <div>
                          <span className="font-semibold text-ink-primary hover:text-primary transition">{s.name}</span>
                          <span className="text-[11px] text-ink-muted block">{s.rollNo}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-medium text-ink-primary block">{s.batch}</span>
                      <span className="text-[11px] text-ink-muted">{s.course}</span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-ink-primary">{s.attendancePct}%</span>
                        <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${s.attendancePct}%` }}
                            className={`h-full rounded-full ${s.attendancePct >= 90 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-bold text-ink-primary">{s.gpa.toFixed(2)}</span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${feeBadge.bg}`}>
                        {feeBadge.label}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="text-ink-primary font-medium block">{s.guardianName}</span>
                      <span className="text-[11px] text-ink-muted">{s.guardianPhone}</span>
                    </td>

                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setSelectedStudent(s)}
                        className="px-2.5 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-[11px] font-semibold"
                      >
                        Profile
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* STUDENT PROFILE SLIDE-OVER DRAWER */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs" onClick={() => setSelectedStudent(null)} />
          <div className="relative w-full max-w-lg bg-surface-card shadow-2xl border-l border-line h-full flex flex-col justify-between z-10 animate-in slide-in-from-right duration-200">
            <div className="p-6 border-b border-line bg-surface-subtle/40">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-primary bg-primary-soft px-2.5 py-0.5 rounded-full">
                  Roll No: {selectedStudent.rollNo}
                </span>
                <button onClick={() => setSelectedStudent(null)} className="p-1 text-ink-muted hover:text-ink-primary">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-base shrink-0 ${selectedStudent.avatarBg}`}>
                  {selectedStudent.name.split(' ').map((n) => n[0]).join('')}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-ink-primary">{selectedStudent.name}</h2>
                  <p className="text-xs text-ink-secondary">{selectedStudent.batch}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              <div className="bg-surface-subtle/60 p-4 rounded-xl border border-line space-y-2">
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Enrolled Course:</span>
                  <span className="font-semibold text-ink-primary">{selectedStudent.course}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Student Email:</span>
                  <span className="font-semibold text-ink-primary">{selectedStudent.email}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Attendance Percentage:</span>
                  <span className="font-bold text-emerald-600">{selectedStudent.attendancePct}%</span>
                </div>
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Cumulative GPA:</span>
                  <span className="font-bold text-ink-primary">{selectedStudent.gpa.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Fee Payment Standing:</span>
                  <span className={`px-2 py-0.2 rounded text-[10px] font-bold ${FEE_BADGES[selectedStudent.feeStatus].bg}`}>
                    {FEE_BADGES[selectedStudent.feeStatus].label}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-ink-muted">Primary Guardian:</span>
                  <span className="font-semibold text-ink-primary">{selectedStudent.guardianName} ({selectedStudent.guardianPhone})</span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary mb-2">Academic Actions</h3>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/results"
                    className="p-3 rounded-xl border border-line hover:border-primary text-center font-semibold text-ink-primary hover:bg-primary-soft transition"
                  >
                    View Report Card →
                  </Link>
                  <Link
                    href="/fees"
                    className="p-3 rounded-xl border border-line hover:border-primary text-center font-semibold text-ink-primary hover:bg-primary-soft transition"
                  >
                    Collect Fees →
                  </Link>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-line bg-surface-subtle/40 flex items-center justify-between text-xs">
              <span className="text-ink-muted">Enrolled: {selectedStudent.enrollmentDate}</span>
              <button onClick={() => setSelectedStudent(null)} className="px-3 py-1.5 rounded-lg border border-line text-ink-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIT STUDENT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface-card rounded-2xl border border-line shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <h2 className="text-base font-bold text-ink-primary">Enroll New Student</h2>
              <button onClick={() => setShowAddModal(false)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-secondary font-medium mb-1">Student Full Name *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Aria Montgomery"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Stream *</label>
                  <input
                    type="text"
                    list="stream-options"
                    value={formStream}
                    onChange={(e) => setFormStream(e.target.value)}
                    placeholder="e.g. SCIENCE"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                  <datalist id="stream-options">
                    <option value="SCIENCE" />
                    <option value="COMMERCE" />
                    <option value="ARTS" />
                    <option value="HUMANITIES" />
                    <option value="COMPUTER_SCIENCE" />
                  </datalist>
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Class / Year *</label>
                  <input
                    type="text"
                    list="class-options"
                    value={formClassName}
                    onChange={(e) => setFormClassName(e.target.value)}
                    placeholder="e.g. Class XI Science"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                  <datalist id="class-options">
                    <option value="Class XI Science" />
                    <option value="Class XII Science" />
                    <option value="Class XI Commerce" />
                    <option value="Class XII Commerce" />
                    <option value="Class XI Arts" />
                  </datalist>
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Section *</label>
                  <input
                    type="text"
                    list="section-options"
                    value={formSection}
                    onChange={(e) => setFormSection(e.target.value)}
                    placeholder="e.g. A"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                  <datalist id="section-options">
                    <option value="A" />
                    <option value="B" />
                    <option value="C" />
                    <option value="D" />
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Assigned Batch</label>
                  <select
                    value={formBatch}
                    onChange={(e) => setFormBatch(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  >
                    <option value="Batch 2026-A (Morning)">Batch 2026-A (Morning)</option>
                    <option value="Batch 2026-B (Afternoon)">Batch 2026-B (Afternoon)</option>
                    <option value="Batch 2026-PreMed">Batch 2026-PreMed</option>
                    <option value="Batch 2026-Humanities">Batch 2026-Humanities</option>
                  </select>
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Course Program</label>
                  <input
                    type="text"
                    value={formCourse}
                    onChange={(e) => setFormCourse(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Guardian Name</label>
                  <input
                    type="text"
                    value={formGuardian}
                    onChange={(e) => setFormGuardian(e.target.value)}
                    placeholder="Parent / Guardian"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+1 (555) 000-1122"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-line rounded-xl text-ink-secondary hover:bg-surface-subtle font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl shadow-xs font-semibold"
                >
                  Admit Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
