'use client';

import React, { useState } from 'react';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  Users,
  Paperclip,
} from 'lucide-react';

interface Task {
  id: string;
  title: string;
  project: string;
  stage: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  assignee: string;
  dueDate: string;
}

const INITIAL_TASKS: Task[] = [
  { id: 'TSK-1', title: 'Prepare Deed of Sale & Escrow Agreement', project: 'Skyview Penthouse', stage: 'TODO', priority: 'HIGH', assignee: 'Sarah Connor', dueDate: 'Tomorrow' },
  { id: 'TSK-2', title: 'Calibrate Barcode Scanner Firmware', project: 'POS Hardware Rollout', stage: 'IN_PROGRESS', priority: 'MEDIUM', assignee: 'Marcus Chen', dueDate: 'Nov 26' },
  { id: 'TSK-3', title: 'Audit Patient Electronic Prescriptions', project: 'HIPAA Compliance', stage: 'REVIEW', priority: 'HIGH', assignee: 'Dr. Aris Thorne', dueDate: 'Nov 28' },
  { id: 'TSK-4', title: 'Publish Term 1 Examination Timetable', project: 'Academy Operations', stage: 'DONE', priority: 'LOW', assignee: 'Sarah Jenkins', dueDate: 'Completed' },
];

export default function ProjectsPage() {
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);

  const STAGES = [
    { key: 'TODO', label: 'To Do', color: 'bg-slate-400' },
    { key: 'IN_PROGRESS', label: 'In Progress', color: 'bg-blue-500' },
    { key: 'REVIEW', label: 'Review & QA', color: 'bg-amber-500' },
    { key: 'DONE', label: 'Completed', color: 'bg-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
            <FolderKanban className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Task & Project Board</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Cross-department project tracking, sprints, priority assignments, and subtasks.
            </p>
          </div>
        </div>

        <button className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition">
          <Plus className="w-4 h-4" />
          <span>New Project Task</span>
        </button>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {STAGES.map((stg) => {
          const stageTasks = tasks.filter((t) => t.stage === stg.key);
          return (
            <div key={stg.key} className="bg-slate-100/70 p-3 rounded-2xl flex flex-col">
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center space-x-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${stg.color}`} />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {stg.label}
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-500 px-2 py-0.5 bg-white rounded-full border border-slate-200">
                  {stageTasks.length}
                </span>
              </div>

              <div className="space-y-3 flex-1">
                {stageTasks.map((task) => (
                  <div
                    key={task.id}
                    className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-md transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-mono font-bold text-blue-600 uppercase">
                        {task.project}
                      </span>
                      <span
                        className={`text-[9px] font-extrabold px-2 py-0.5 rounded uppercase ${
                          task.priority === 'HIGH'
                            ? 'bg-rose-50 text-rose-700'
                            : task.priority === 'MEDIUM'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>

                    <h4 className="font-bold text-xs text-slate-900 mb-3">{task.title}</h4>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>{task.assignee}</span>
                      <span className="font-mono text-[11px]">{task.dueDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
