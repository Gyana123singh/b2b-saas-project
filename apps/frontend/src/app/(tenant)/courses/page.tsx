'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Plus,
  Clock,
  Award,
  Layers,
  GraduationCap,
  Users,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function CoursesPage() {
  const { activeTenant } = useAuthStore();
  const [courses] = useState([
    {
      id: 'crs-1',
      code: 'CS-401',
      title: 'Advanced Computer Science & AI',
      department: 'Technology & Engineering',
      duration: '4 Semesters',
      enrolledStudents: 420,
      activeBatches: 6,
      credits: 24,
      instructor: 'Prof. Margaret Sterling',
    },
    {
      id: 'crs-2',
      code: 'MED-201',
      title: 'Biomedical & Clinical Sciences',
      department: 'Pre-Medical Faculty',
      duration: '6 Semesters',
      enrolledStudents: 310,
      activeBatches: 4,
      credits: 32,
      instructor: 'Dr. Harrison Wells',
    },
    {
      id: 'crs-3',
      code: 'BUS-305',
      title: 'Executive Business Administration',
      department: 'Management & Finance',
      duration: '3 Semesters',
      enrolledStudents: 380,
      activeBatches: 5,
      credits: 20,
      instructor: 'Elena Rostova, MBA',
    },
    {
      id: 'crs-4',
      code: 'HUM-110',
      title: 'Modern Literature & Creative Media',
      department: 'Humanities & Arts',
      duration: '2 Semesters',
      enrolledStudents: 220,
      activeBatches: 3,
      credits: 16,
      instructor: 'Julian Henderson',
    },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Courses & Curriculum</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              {courses.length} Active Programs
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Institutional syllabus, course credits, and batch structures for {activeTenant?.name || 'Beacon Academy'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>New Course</span>
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {courses.map((c) => (
          <div
            key={c.id}
            className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between space-y-4 hover:border-primary/50 transition"
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-primary bg-primary-soft px-2 py-0.5 rounded-md">
                    {c.code}
                  </span>
                  <h3 className="text-sm font-bold text-ink-primary mt-1.5">{c.title}</h3>
                  <span className="text-xs text-ink-secondary font-medium">{c.department}</span>
                </div>
                <span className="text-xs font-bold text-ink-primary bg-surface-subtle px-2.5 py-1 rounded-lg border border-line">
                  {c.credits} Credits
                </span>
              </div>

              <div className="mt-4 pt-3 border-t border-line grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-ink-muted text-[11px] block">Duration</span>
                  <strong className="text-ink-primary">{c.duration}</strong>
                </div>
                <div>
                  <span className="text-ink-muted text-[11px] block">Students</span>
                  <strong className="text-ink-primary">{c.enrolledStudents}</strong>
                </div>
                <div>
                  <span className="text-ink-muted text-[11px] block">Batches</span>
                  <strong className="text-ink-primary">{c.activeBatches} Active</strong>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between text-xs text-ink-secondary">
              <span>Lead: <strong className="text-ink-primary">{c.instructor}</strong></span>
              <Link href="/batches" className="text-primary font-semibold hover:underline">
                View Batches →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
