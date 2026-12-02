'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  ClipboardList,
  PlayCircle,
  FileText,
  Download,
  Plus,
  CheckCircle2,
  Users,
  Video,
  Clock,
  Award,
  Sparkles,
  ChevronRight,
  Upload,
} from 'lucide-react';

interface CourseModule {
  id: string;
  title: string;
  instructor: string;
  grade: string;
  enrolledStudents: number;
  totalLessons: number;
  completedLessons: number;
  resourcesCount: number;
}

const DEMO_COURSES: CourseModule[] = [
  { id: 'c1', title: 'AP Physics & Wave Mechanics', instructor: 'Dr. Marcus Sterling', grade: 'Grade 10', enrolledStudents: 38, totalLessons: 24, completedLessons: 16, resourcesCount: 18 },
  { id: 'c2', title: 'Calculus BC: Derivatives & Series', instructor: 'Mrs. Elena Alvarez', grade: 'Grade 10', enrolledStudents: 42, totalLessons: 28, completedLessons: 20, resourcesCount: 22 },
  { id: 'c3', title: 'Neural Networks & Machine Learning', instructor: 'Ms. Chen Wei', grade: 'Grade 9-10 Elective', enrolledStudents: 29, totalLessons: 18, completedLessons: 12, resourcesCount: 14 },
  { id: 'c4', title: 'World History & Modern Civilizations', instructor: 'Mr. David Brooks', grade: 'Grade 8-9', enrolledStudents: 45, totalLessons: 20, completedLessons: 15, resourcesCount: 12 },
];

export default function LMSPage() {
  const [activeCourse, setActiveCourse] = useState<CourseModule>(DEMO_COURSES[0]);
  const [showAddResourceModal, setShowAddResourceModal] = useState(false);
  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceSuccess, setResourceSuccess] = useState(false);

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    setResourceSuccess(true);
    setTimeout(() => {
      setResourceSuccess(false);
      setShowAddResourceModal(false);
      setResourceTitle('');
    }, 2000);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary font-bold">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-ink-primary">Learning Management System (LMS)</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-primary border border-indigo-100">
                E-Learning & Resources
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Course syllabus modules, lecture recordings, slide decks, assignment rubrics & student learning portfolios.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowAddResourceModal(true)}
          className="flex items-center space-x-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-xs transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Upload Course Resource</span>
        </button>
      </div>

      {/* COURSE METRICS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Active Courses</span>
          <div className="text-2xl font-bold text-ink-primary mt-1">28 Courses</div>
          <span className="text-[11px] text-emerald-600 font-medium">Across all grades</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Digital Resources</span>
          <div className="text-2xl font-bold text-primary mt-1">480 Files</div>
          <span className="text-[11px] text-ink-muted">PDFs, Videos, Presentations</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Average Completion</span>
          <div className="text-2xl font-bold text-emerald-600 mt-1">74.2%</div>
          <span className="text-[11px] text-ink-muted">Ahead of Term 2 target</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Online Submissions</span>
          <div className="text-2xl font-bold text-ink-primary mt-1">1,840</div>
          <span className="text-[11px] text-emerald-600 font-medium">98.5% on-time submission</span>
        </div>
      </div>

      {/* COURSES CATALOG & MODULE VIEWER */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Course Selection List */}
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
          <h2 className="text-xs font-bold text-ink-secondary uppercase tracking-wider">
            Enrolled Academic Courses
          </h2>
          <div className="space-y-2">
            {DEMO_COURSES.map((course) => (
              <div
                key={course.id}
                onClick={() => setActiveCourse(course)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition space-y-1.5 ${
                  activeCourse.id === course.id
                    ? 'border-primary bg-indigo-50/40'
                    : 'border-line bg-surface-subtle hover:bg-surface-card'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-primary">{course.title}</span>
                  <span className="text-[10px] font-mono text-primary font-bold px-1.5 py-0.2 rounded bg-surface-card border border-line">
                    {course.grade}
                  </span>
                </div>
                <div className="text-[11px] text-ink-secondary">{course.instructor}</div>
                <div className="flex justify-between text-[10px] text-ink-muted font-mono pt-1">
                  <span>{course.completedLessons}/{course.totalLessons} Lessons</span>
                  <span>{course.enrolledStudents} Students</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active Course Content & Modules */}
        <div className="lg:col-span-2 bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <div>
              <h3 className="text-base font-bold text-ink-primary">{activeCourse.title}</h3>
              <p className="text-xs text-ink-secondary">
                Instructor: {activeCourse.instructor} • {activeCourse.enrolledStudents} Enrolled
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold font-mono">
              Unit 3 in Progress
            </span>
          </div>

          <div className="space-y-3">
            {[
              { unit: 'Unit 1: Foundations of Geometric Optics', status: 'Completed', files: ['Lecture_01_Rayleigh.pdf', 'Lab_Manual_Optics.pdf'] },
              { unit: 'Unit 2: Wave Theory of Light & Diffraction', status: 'Completed', files: ['Diffraction_Grating_Notes.pdf', 'Video_Huygens_Model.mp4'] },
              { unit: 'Unit 3: Snell’s Law & Refraction Practical', status: 'Active (Current)', files: ['Snells_Law_Lab_Sheet.pdf', 'Lecture_Slides_Week12.pptx'] },
              { unit: 'Unit 4: Total Internal Reflection & Laser Fibers', status: 'Upcoming', files: ['Preview_Fiber_Optics.pdf'] },
            ].map((u, idx) => (
              <div key={idx} className="p-4 rounded-2xl border border-line bg-surface-subtle space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-ink-primary">{u.unit}</span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                      u.status.includes('Completed')
                        ? 'bg-emerald-50 text-emerald-700'
                        : u.status.includes('Active')
                        ? 'bg-indigo-50 text-primary'
                        : 'bg-surface-card text-ink-muted'
                    }`}
                  >
                    {u.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {u.files.map((f, fIdx) => (
                    <div
                      key={fIdx}
                      className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-surface-card border border-line text-[11px] text-ink-primary font-mono"
                    >
                      <FileText className="w-3 h-3 text-primary" />
                      <span>{f}</span>
                      <Download className="w-3 h-3 text-ink-muted cursor-pointer hover:text-primary ml-1" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* UPLOAD RESOURCE MODAL */}
      {showAddResourceModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-card border border-line rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-ink-primary flex items-center space-x-2">
              <Upload className="w-4 h-4 text-primary" />
              <span>Attach Resource to {activeCourse.title}</span>
            </h3>

            {resourceSuccess ? (
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-center text-xs text-emerald-700 font-bold">
                Resource Uploaded & Published to LMS!
              </div>
            ) : (
              <form onSubmit={handleAddResource} className="space-y-3 text-xs">
                <div>
                  <label className="text-ink-secondary block mb-1">Resource Title</label>
                  <input
                    type="text"
                    required
                    value={resourceTitle}
                    onChange={(e) => setResourceTitle(e.target.value)}
                    placeholder="e.g., Snell’s Law Problem Worksheet"
                    className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-ink-secondary block mb-1">Select Unit</label>
                  <select className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary">
                    <option>Unit 3: Snell’s Law & Refraction Practical</option>
                    <option>Unit 4: Total Internal Reflection</option>
                  </select>
                </div>

                <div className="border border-dashed border-line rounded-xl p-4 text-center text-xs text-ink-muted hover:bg-surface-subtle cursor-pointer">
                  <Upload className="w-4 h-4 mx-auto mb-1 text-primary" />
                  <span>Click to attach PDF, PPTX, or MP4 video</span>
                </div>

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddResourceModal(false)}
                    className="px-3.5 py-1.5 text-ink-secondary hover:text-ink-primary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl"
                  >
                    Upload & Publish
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
