'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Users,
  CalendarCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  Clock,
  MessageSquare,
  Sparkles,
  PhoneCall,
  Calendar,
  Check,
  X,
  Search,
} from 'lucide-react';
import { usePagarBookStore } from '@/store/pagarbook-store';
import { useAuthStore } from '@/store/auth-store';

interface LeaveRequest {
  id: string;
  studentName: string;
  rollNo: string;
  parentName: string;
  parentPhone: string;
  dates: string;
  reason: string;
  hasMedicalDoc: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

const INITIAL_LEAVE_REQUESTS: LeaveRequest[] = [
  {
    id: 'lr-1',
    studentName: 'Leo Montgomery',
    rollNo: '10-A-14',
    parentName: 'Eleanor Montgomery',
    parentPhone: '+1 (555) 234-8901',
    dates: 'Nov 24 - Nov 25 (2 Days)',
    reason: 'Severe viral fever and flu symptoms. Doctor advised 48 hours bed rest.',
    hasMedicalDoc: true,
    status: 'PENDING',
  },
  {
    id: 'lr-2',
    studentName: 'Chloe Vance',
    rollNo: '10-A-03',
    parentName: 'Robert Vance',
    parentPhone: '+1 (555) 872-3310',
    dates: 'Nov 25 (1 Day)',
    reason: 'Family bereavement and out-of-town memorial service.',
    hasMedicalDoc: false,
    status: 'PENDING',
  },
];

export default function ClassTeacherWorkspacePage() {
  const { user } = useAuthStore();
  const actorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Class Teacher';
  const { studentLeaves, reviewStudentLeaveApplication } = usePagarBookStore();
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(INITIAL_LEAVE_REQUESTS);
  const [remarkText, setRemarkText] = useState('');
  const [selectedStudentForRemark, setSelectedStudentForRemark] = useState('Aria Montgomery');
  const [remarkSaved, setRemarkSaved] = useState(false);

  const handleUpdateLeaveStatus = (id: string, status: 'APPROVED' | 'REJECTED') => {
    setLeaveRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
  };

  const handleSaveRemark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remarkText.trim()) return;
    setRemarkSaved(true);
    setTimeout(() => {
      setRemarkSaved(false);
      setRemarkText('');
    }, 2500);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary font-bold">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-ink-primary">Class Teacher Incharge Cockpit</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-primary border border-indigo-100">
                Grade 10 • Section A
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Dedicated pastoral care: daily attendance oversight, parent leave requests, student behavioural remarks & PTM coordination.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs font-mono font-bold px-3 py-1 bg-surface-subtle border border-line rounded-xl text-ink-primary">
            38 Enrolled Students
          </span>
        </div>
      </div>

      {/* TODAY ATTENDANCE OVERVIEW FOR THE CLASS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Present Today</span>
          <div className="text-2xl font-bold text-emerald-600 mt-1">35 Students</div>
          <span className="text-[11px] text-ink-muted">92.1% Attendance Rate</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Absent Today</span>
          <div className="text-2xl font-bold text-rose-600 mt-1">2 Students</div>
          <span className="text-[11px] text-rose-600 font-medium">1 Unexcused Absence</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Late Arrivals</span>
          <div className="text-2xl font-bold text-amber-600 mt-1">1 Student</div>
          <span className="text-[11px] text-ink-muted">Arrived 8:42 AM</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Leave Requests</span>
          <div className="text-2xl font-bold text-primary mt-1">
            {leaveRequests.filter((r) => r.status === 'PENDING').length} Pending
          </div>
          <span className="text-[11px] text-primary font-medium">Awaiting Your Review</span>
        </div>
      </div>

      {/* PARENT LEAVE & ABSENCE REQUESTS REVIEW (SCENARIO B) */}
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div>
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider flex items-center space-x-2">
              <CalendarCheck className="w-4 h-4 text-primary" />
              <span>Parent Leave & Medical Absence Approvals</span>
            </h2>
            <p className="text-xs text-ink-secondary mt-0.5">
              Review submitted explanations and verify doctor slips according to school attendance bylaws.
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            {leaveRequests.filter((r) => r.status === 'PENDING').length} Requiring Action
          </span>
        </div>

        <div className="space-y-3">
          {studentLeaves.map((sl) => (
            <div
              key={sl.id}
              className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-bold text-ink-primary">{sl.studentName}</span>
                  <span className="text-xs font-mono text-ink-muted">({sl.rollNo})</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-100 text-primary font-bold">
                    Portal Sync &bull; {sl.submittedByRole}
                  </span>
                </div>
                <div className="text-xs text-ink-secondary">
                  Submitted By: <strong className="text-ink-primary">{sl.submittedByName}</strong> &bull; Dates:{' '}
                  <strong className="text-ink-primary">{sl.fromDate} &rarr; {sl.toDate}</strong>
                </div>
                <p className="text-xs text-ink-secondary bg-surface-card p-2.5 rounded-xl border border-line mt-1">
                  &ldquo;{sl.reason}&rdquo;
                </p>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                {sl.status === 'PENDING' ? (
                  <>
                    <button
                      onClick={() =>
                        reviewStudentLeaveApplication(sl.id, 'APPROVED', actorName)
                      }
                      className="flex items-center space-x-1 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve &amp; Mark Excused</span>
                    </button>
                    <button
                      onClick={() =>
                        reviewStudentLeaveApplication(sl.id, 'REJECTED', actorName)
                      }
                      className="flex items-center space-x-1 px-3 py-2 bg-surface-card border border-line text-rose-600 hover:bg-rose-50 text-xs font-semibold rounded-xl transition"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </>
                ) : (
                  <span
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono ${
                      sl.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {sl.status}
                  </span>
                )}
              </div>
            </div>
          ))}
          {leaveRequests.map((req) => (
            <div
              key={req.id}
              className="p-4 rounded-2xl border border-line bg-surface-subtle flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-bold text-ink-primary">{req.studentName}</span>
                  <span className="text-xs font-mono text-ink-muted">({req.rollNo})</span>
                  {req.hasMedicalDoc && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                      Medical Prescription Attached
                    </span>
                  )}
                </div>
                <div className="text-xs text-ink-secondary">
                  Parent: <strong className="text-ink-primary">{req.parentName}</strong> ({req.parentPhone}) • Leave Duration: <strong className="text-ink-primary">{req.dates}</strong>
                </div>
                <p className="text-xs text-ink-secondary bg-surface-card p-2.5 rounded-xl border border-line mt-1">
                  &ldquo;{req.reason}&rdquo;
                </p>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                {req.status === 'PENDING' ? (
                  <>
                    <button
                      onClick={() => handleUpdateLeaveStatus(req.id, 'APPROVED')}
                      className="flex items-center space-x-1 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve & Excuse</span>
                    </button>
                    <button
                      onClick={() => handleUpdateLeaveStatus(req.id, 'REJECTED')}
                      className="flex items-center space-x-1 px-3 py-2 bg-surface-card border border-line text-rose-600 hover:bg-rose-50 text-xs font-semibold rounded-xl transition"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </>
                ) : (
                  <span
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono ${
                      req.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {req.status}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* STUDENT BEHAVIOURAL REMARKS & PASTORAL NOTES */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
          <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
            Record Class Teacher Remark
          </h3>

          {remarkSaved ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
              <div className="text-xs font-bold text-ink-primary">Remark Saved to Student 360 File</div>
            </div>
          ) : (
            <form onSubmit={handleSaveRemark} className="space-y-3 text-xs">
              <div>
                <label className="text-ink-secondary block mb-1">Select Student</label>
                <select
                  value={selectedStudentForRemark}
                  onChange={(e) => setSelectedStudentForRemark(e.target.value)}
                  className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
                >
                  <option>Aria Montgomery (10-A-01)</option>
                  <option>Benjamin Hayes (10-A-02)</option>
                  <option>Chloe Vance (10-A-03)</option>
                  <option>David Kim (10-A-04)</option>
                </select>
              </div>

              <div>
                <label className="text-ink-secondary block mb-1">Remark Category</label>
                <select className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary">
                  <option>Academic Commendation</option>
                  <option>Leadership & Teamwork</option>
                  <option>Attendance Advisory</option>
                  <option>Behavioural Note</option>
                </select>
              </div>

              <div>
                <label className="text-ink-secondary block mb-1">Teacher Notes</label>
                <textarea
                  rows={3}
                  value={remarkText}
                  onChange={(e) => setRemarkText(e.target.value)}
                  placeholder="Record observation visible to school admin and in term report card..."
                  className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl shadow-xs transition"
              >
                Log Confidential Remark
              </button>
            </form>
          )}
        </div>

        <div className="md:col-span-2 bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
          <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
            Students Requiring Pastoral Attention (Attendance & Academic)
          </h3>

          <div className="space-y-2.5 text-xs">
            {[
              { name: 'Chloe Vance', issue: '3 Consecutive Absences this fortnight', action: 'Parent contacted Nov 22. Father confirmed bereavement leave.', severity: 'amber' },
              { name: 'David Kim', issue: 'Repeated late arrivals (4 times this month)', action: 'Meeting scheduled with guardian for Friday PTM slot.', severity: 'rose' },
              { name: 'Benjamin Hayes', issue: 'Science Grade dipped from A to B-', action: 'Referred to after-school peer tutoring group.', severity: 'blue' },
            ].map((alert, idx) => (
              <div key={idx} className="p-3.5 rounded-2xl border border-line bg-surface-subtle flex items-start space-x-3">
                <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${alert.severity === 'rose' ? 'text-rose-500' : alert.severity === 'amber' ? 'text-amber-500' : 'text-blue-500'}`} />
                <div className="flex-1">
                  <div className="font-bold text-ink-primary">{alert.name} — <span className="text-ink-secondary font-normal">{alert.issue}</span></div>
                  <div className="text-[11px] text-ink-muted mt-0.5">{alert.action}</div>
                </div>
                <button className="text-xs font-semibold text-primary hover:underline shrink-0">
                  Contact Parent
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
