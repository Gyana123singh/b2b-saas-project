'use client';

import React, { useState } from 'react';
import {
  GraduationCap,
  Users,
  Calendar,
  BookOpen,
  DollarSign,
  Plus,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface Batch {
  id: string;
  name: string;
  course: string;
  instructor: string;
  studentsCount: number;
  timing: string;
  status: 'IN_PROGRESS' | 'UPCOMING' | 'COMPLETED';
}

const BATCHES: Batch[] = [
  { id: 'BAT-101', name: 'Advanced Mathematics Sprint', course: 'Pure Mathematics Level 3', instructor: 'Prof. Julian Vance', studentsCount: 28, timing: 'Mon, Wed, Fri • 04:00 PM', status: 'IN_PROGRESS' },
  { id: 'BAT-102', name: 'Full Stack Web Engineering', course: 'Computer Science Diploma', instructor: 'Sarah Jenkins', studentsCount: 35, timing: 'Tue, Thu • 06:00 PM', status: 'IN_PROGRESS' },
  { id: 'BAT-103', name: 'Medical Entrance Crash Course', course: 'Biology & Chemistry Prep', instructor: 'Dr. Aris Thorne', studentsCount: 42, timing: 'Daily • 08:00 AM', status: 'UPCOMING' },
];

export default function EducationWorkspace() {
  return (
    <div className="space-y-6">
      {/* Education Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Education & Academy Suite</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Batch timetables, student enrollment, fee collection ledgers, and examination results.
            </p>
          </div>
        </div>

        <button className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-sm transition">
          <Plus className="w-4 h-4" />
          <span>New Batch / Course</span>
        </button>
      </div>

      {/* Batches Table & Fee Collection */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <h3 className="font-bold text-slate-900 text-sm mb-4">Active Batches & Courses</h3>
          <div className="space-y-3">
            {BATCHES.map((b) => (
              <div key={b.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{b.name}</h4>
                  <p className="text-xs text-slate-500">{b.course} • Instructor: {b.instructor}</p>
                  <span className="text-[11px] font-mono text-slate-400">{b.timing}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-extrabold text-slate-900">{b.studentsCount} Students</span>
                  <div className="mt-1">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {b.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Fee Collection Summary */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center space-x-2">
            <DollarSign className="w-4 h-4 text-amber-500" />
            <span>Tuition & Fee Collection</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-100">
              <span className="text-slate-500 font-medium">Total Fees Collected (This Term)</span>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">$142,500</p>
            </div>

            <div className="divide-y divide-slate-100">
              <div className="py-2.5 flex justify-between">
                <span>Total Enrolled:</span>
                <span className="font-bold text-slate-800">105 Students</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span>Fee Receipts Generated:</span>
                <span className="font-bold text-emerald-600">98 Paid (93%)</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span>Pending Installments:</span>
                <span className="font-bold text-rose-600">7 Overdue</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
