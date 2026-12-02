'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Clock,
  UserCheck,
  CalendarCheck,
  ClipboardList,
  Award,
  CreditCard,
  Truck,
  Users,
  GraduationCap,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  ChevronRight,
  Check,
} from 'lucide-react';

interface ScenarioStep {
  title: string;
  actor: string;
  action: string;
  result: string;
}

interface Scenario {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  icon: any;
  steps: ScenarioStep[];
}

const DEMO_SCENARIOS: Scenario[] = [
  {
    id: 'sc-a',
    code: 'SCENARIO A',
    title: 'New Student Admission & Enrolment Pipeline',
    subtitle: 'From public enquiry to assessment, principal approval, fee collection & class section allocation.',
    icon: UserCheck,
    steps: [
      { title: 'Enquiry Submission', actor: 'Parent (Eleanor M.)', action: 'Submits online admission enquiry for Grade 10.', result: 'Admission CRM assigns Lead ID #ENQ-9041.' },
      { title: 'Entrance Assessment', actor: 'Admission Manager', action: 'Schedules and conducts STEM evaluation.', result: 'Candidate scores 92/100 (Qualified for Honors).' },
      { title: 'Principal Approval', actor: 'Principal (Prof. Vance)', action: 'Reviews application and marks status APPROVED.', result: 'Official admission offer letter dispatched with fee link.' },
      { title: 'Fee Payment', actor: 'School Accountant', action: 'Records admission and term 1 tuition payment.', result: 'Receipt #REC-2026-9912 generated. Enrollment confirmed.' },
      { title: 'Section Allocation', actor: 'Academic Coordinator', action: 'Allocates Aria Montgomery to Grade 10, Section A.', result: 'Student 360 profile initialized. Roll number assigned: 10-A-01.' },
    ],
  },
  {
    id: 'sc-b',
    code: 'SCENARIO B',
    title: 'Daily School Attendance & Parent Alerting',
    subtitle: 'Period attendance marking, automated absence alert, parent explanation & teacher approval.',
    icon: CalendarCheck,
    steps: [
      { title: 'Period Roll Call', actor: 'Teacher (Dr. Sterling)', action: 'Marks Grade 10-A attendance at 08:35 AM.', result: 'Student Chloe Vance marked Absent (unexcused).' },
      { title: 'Automated SMS Alert', actor: 'System Notification Engine', action: 'Dispatches instant push & SMS alert to parents.', result: 'Parent phone notified: "Chloe was marked absent for Period 1".' },
      { title: 'Parent Explanation', actor: 'Parent (Robert Vance)', action: 'Opens Parent Portal and submits medical note.', result: 'Absence request submitted with doctor prescription attached.' },
      { title: 'Class Teacher Review', actor: 'Class Teacher (Grade 10-A)', action: 'Reviews medical note in pastoral cockpit and clicks Approve.', result: 'Attendance status officially updated from Absent to Medical Excused.' },
    ],
  },
  {
    id: 'sc-c',
    code: 'SCENARIO C',
    title: 'Homework Publishing, Submission & Rubric Grading',
    subtitle: 'Teacher assigns practical problem set, student turns in solution, teacher grades and returns remarks.',
    icon: ClipboardList,
    steps: [
      { title: 'Assignment Dispatch', actor: 'Teacher (Dr. Sterling)', action: 'Publishes Snell’s Law Assignment #4 with deadline.', result: 'All 38 Grade 10-A students receive in-app task notification.' },
      { title: 'Student Submission', actor: 'Student (Aria Montgomery)', action: 'Uploads completed lab calculations PDF.', result: 'Work marked as Turned In (On-Time).' },
      { title: 'Rubric Scoring', actor: 'Teacher (Dr. Sterling)', action: 'Reviews PDF, scores 19/20, and adds written commendation.', result: 'Gradebook ledger updated. Marks committed to student record.' },
      { title: 'Feedback Receipt', actor: 'Student & Parent', action: 'Student views teacher remarks; parent receives progress update.', result: 'Submission archived into student’s digital learning portfolio.' },
    ],
  },
  {
    id: 'sc-d',
    code: 'SCENARIO D',
    title: 'Examination Lifecycle & Report Card Generation',
    subtitle: 'Exam timetable publishing, online CBT test, marks verification & digitally-signed report cards.',
    icon: Award,
    steps: [
      { title: 'Schedule Publishing', actor: 'Examination Controller', action: 'Publishes Term 1 examination timetable & room halls.', result: 'Students and parents view timetable on their portals.' },
      { title: 'Online Assessment', actor: 'Student (Aria Montgomery)', action: 'Completes 30-minute CBT physics examination.', result: 'Cryptographic response token generated & submitted.' },
      { title: 'Marks Moderation', actor: 'Subject Faculty', action: 'Enters theory marks and internal practical scores.', result: 'Gradebook calculates weighted aggregate (94.8%).' },
      { title: 'Report Card Publishing', actor: 'Principal', action: 'Approves batch results and releases digital report cards.', result: 'Verifiable PDF report cards with QR authentication accessible by parents.' },
    ],
  },
  {
    id: 'sc-e',
    code: 'SCENARIO E',
    title: 'School Fee Collection & Instant Reconciliation',
    subtitle: 'Installment invoicing, parent online payment via UPI/Card, receipt issuance & ledger update.',
    icon: CreditCard,
    steps: [
      { title: 'Invoice Generation', actor: 'Accountant', action: 'Generates Term 2 Tuition & Lab fee invoice ($450).', result: 'Invoice #INV-2026-TERM2 visible on Parent Portal.' },
      { title: 'Parent Online Payment', actor: 'Parent (Eleanor Montgomery)', action: 'Opens Parent Portal and authorizes $450 via UPI instant gateway.', result: 'Transaction authorized: #TXN-UPI-8841.' },
      { title: 'Instant Receipt', actor: 'Finance Gateway', action: 'Generates official PDF tax receipt with school seal.', result: 'Parent downloads receipt; student balance updates to $0.00.' },
      { title: 'General Ledger Committal', actor: 'School Bursar', action: 'Reconciles daily collections into cashbook ledger.', result: 'Daily collection total advances to $14,850. Defaulter count decreases.' },
    ],
  },
  {
    id: 'sc-f',
    code: 'SCENARIO F',
    title: 'Teacher Leave & Automated Timetable Substitution',
    subtitle: 'Teacher requests symposium leave, principal approves, schedule conflict detects, substitute assigned.',
    icon: Users,
    steps: [
      { title: 'Leave Application', actor: 'Teacher (Dr. Sterling)', action: 'Submits 2-day conference leave request in staff portal.', result: 'Request dispatched to Principal Approval Desk.' },
      { title: 'Principal Clearance', actor: 'Principal (Prof. Vance)', action: 'Reviews conference syllabus and approves request.', result: 'Timetable engine automatically identifies 4 affected periods.' },
      { title: 'Substitution Allocation', actor: 'Academic Coordinator', action: 'Assigns Mr. Davies to cover Grade 10-A Physics Lab.', result: 'Mr. Davies accepts substitution in his teacher dashboard.' },
      { title: 'Student Schedule Sync', actor: 'Timetable Matrix', action: 'Updates live student portal timetable with substitute note.', result: 'Students see: "Period 3: Physics Lab (Covering: Mr. Davies)".' },
    ],
  },
  {
    id: 'sc-g',
    code: 'SCENARIO G',
    title: 'School Transport Tracking & Safety Notifications',
    subtitle: 'Bus route assignment, driver trip start, live GPS telemetry & parent arrival notifications.',
    icon: Truck,
    steps: [
      { title: 'Route Allocation', actor: 'Transport Manager', action: 'Allocates Aria Montgomery to Bus #14 (Downtown Express).', result: 'Stop designated: Oak & 5th Avenue (Stop #4).' },
      { title: 'Trip Departure', actor: 'Driver (Gary Henderson)', action: 'Completes safety checklist and starts morning trip.', result: 'Bus GPS transponder initiates live telemetry broadcasting.' },
      { title: 'Proximity Alert', actor: 'GPS Tracking Gateway', action: 'Detects bus is 10 minutes away from Stop #4.', result: 'Automated push notification sent to Parent: "Bus #14 arriving soon".' },
      { title: 'Drop-off Confirmation', actor: 'Driver Portal', action: 'Confirms arrival at School Main Gate at 08:15 AM.', result: 'Trip logged as Completed. Student attendance gate pass cleared.' },
    ],
  },
  {
    id: 'sc-h',
    code: 'SCENARIO H',
    title: 'Annual Student Promotion & Historical Record Preservation',
    subtitle: 'Academic session closure, automated promotion criteria, section roll forward & transcript archive.',
    icon: GraduationCap,
    steps: [
      { title: 'Session Closure', actor: 'Academic Coordinator', action: 'Closes Academic Year 2025-2026 after final results approval.', result: 'System prepares student cohort roll forward.' },
      { title: 'Promotion Rule Evaluation', actor: 'SIS Engine', action: 'Evaluates GPA and attendance thresholds across cohorts.', result: '98.2% of Grade 9 students qualify for promotion to Grade 10.' },
      { title: 'Principal Authorization', actor: 'Principal', action: 'Signs off on exception cases and commits promotion batch.', result: 'Aria Montgomery successfully promoted from Grade 9 to Grade 10-A.' },
      { title: 'Transcript Archival', actor: 'SIS Database', action: 'Archives Grade 9 transcripts into immutable historical record.', result: 'Complete student academic journey remains fully accessible.' },
    ],
  },
];

export default function InteractiveScenariosPage() {
  const [activeScenario, setActiveScenario] = useState<Scenario>(DEMO_SCENARIOS[0]);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);

  const Icon = activeScenario.icon;

  const handleSelectScenario = (sc: Scenario) => {
    setActiveScenario(sc);
    setCurrentStepIdx(0);
  };

  const handleNextStep = () => {
    if (currentStepIdx < activeScenario.steps.length - 1) {
      setCurrentStepIdx((prev) => prev + 1);
    }
  };

  const handleReset = () => {
    setCurrentStepIdx(0);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary font-bold">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-ink-primary">
                Interactive Real-World School Scenarios Hub
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-primary border border-indigo-100">
                End-to-End Walkthroughs (Part 36)
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Clickable multi-role simulations demonstrating how BusinessOS powers complete school lifecycle operations.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleReset}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-line bg-surface-subtle text-xs font-semibold text-ink-secondary hover:text-ink-primary transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart Scenario</span>
          </button>
        </div>
      </div>

      {/* SCENARIO SELECTOR CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {DEMO_SCENARIOS.map((sc) => {
          const ScIcon = sc.icon;
          const isSelected = activeScenario.id === sc.id;
          return (
            <button
              key={sc.id}
              onClick={() => handleSelectScenario(sc)}
              className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between ${
                isSelected
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-surface-card border-line hover:border-primary/50 text-ink-primary'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-mono font-bold ${isSelected ? 'text-white/80' : 'text-primary'}`}>
                    {sc.code}
                  </span>
                  <ScIcon className="w-4 h-4 opacity-80" />
                </div>
                <div className="text-xs font-bold mt-1 line-clamp-1">{sc.title}</div>
              </div>
              <div className={`text-[10px] mt-2 ${isSelected ? 'text-white/70' : 'text-ink-muted'}`}>
                {sc.steps.length} Connected Steps
              </div>
            </button>
          );
        })}
      </div>

      {/* ACTIVE SCENARIO SIMULATION STAGE */}
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-line gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary">
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-mono font-bold text-primary">{activeScenario.code}:</span>
                <h2 className="text-base font-bold text-ink-primary">{activeScenario.title}</h2>
              </div>
              <p className="text-xs text-ink-secondary mt-0.5">{activeScenario.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono font-bold text-ink-primary bg-surface-subtle px-3 py-1.5 rounded-xl border border-line">
              Step {currentStepIdx + 1} of {activeScenario.steps.length}
            </span>
            {currentStepIdx < activeScenario.steps.length - 1 ? (
              <button
                onClick={handleNextStep}
                className="flex items-center space-x-1.5 px-4 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-xs transition"
              >
                <span>Trigger Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Scenario Completed!</span>
              </span>
            )}
          </div>
        </div>

        {/* STEP-BY-STEP WORKFLOW TIMELINE */}
        <div className="space-y-4">
          {activeScenario.steps.map((st, idx) => {
            const isCompleted = idx <= currentStepIdx;
            const isCurrent = idx === currentStepIdx;

            return (
              <div
                key={idx}
                className={`p-4 rounded-2xl border transition ${
                  isCurrent
                    ? 'border-primary bg-indigo-50/30 shadow-xs'
                    : isCompleted
                    ? 'border-line bg-surface-subtle'
                    : 'border-line/60 bg-surface-card opacity-50'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-mono font-bold text-xs ${
                        isCompleted
                          ? 'bg-primary text-white'
                          : 'bg-surface-subtle text-ink-muted border border-line'
                      }`}
                    >
                      {isCompleted ? <Check className="w-4 h-4" /> : idx + 1}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-ink-primary">{st.title}</span>
                      <div className="text-[11px] text-primary font-semibold">
                        Actor: {st.actor}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold self-start sm:self-auto ${
                      isCurrent
                        ? 'bg-indigo-50 text-primary border border-indigo-200 animate-pulse'
                        : isCompleted
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-surface-subtle text-ink-muted'
                    }`}
                  >
                    {isCurrent ? 'ACTIVE STAGE' : isCompleted ? 'VERIFIED' : 'PENDING'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-line/60 text-xs">
                  <div>
                    <span className="text-ink-muted block text-[11px]">Action Performed:</span>
                    <p className="text-ink-primary font-medium mt-0.5">{st.action}</p>
                  </div>
                  <div>
                    <span className="text-ink-muted block text-[11px]">System Impact & Ledger Result:</span>
                    <p className="text-emerald-700 font-medium mt-0.5">{st.result}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
