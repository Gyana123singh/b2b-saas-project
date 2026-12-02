'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  CheckSquare,
  Square,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Filter,
  User,
  AlertCircle,
  X,
  Sparkles,
  ChevronRight,
  MoreVertical,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export type TaskPriority = 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface ITaskItem {
  id: string;
  title: string;
  done: boolean;
  priority: TaskPriority;
  dueDate: string;
  relatedEntity: string;
  relatedLink: string;
  assignee: { name: string; avatar: string };
  category: 'LEAD' | 'DEAL' | 'COMPLIANCE' | 'INTERNAL';
}

const INITIAL_TASKS: ITaskItem[] = [
  {
    id: 't-1',
    title: 'Follow up with Marcus Vance on commercial lease proposal revisions',
    done: false,
    priority: 'URGENT',
    dueDate: 'Today, 11:30 AM',
    relatedEntity: 'Marcus Vance',
    relatedLink: '/contacts',
    assignee: { name: 'Alex Chen', avatar: 'AC' },
    category: 'LEAD',
  },
  {
    id: 't-2',
    title: 'Prepare Q3 commercial property valuation deck for Apex Heights',
    done: false,
    priority: 'HIGH',
    dueDate: 'Today, 02:00 PM',
    relatedEntity: 'Apex Real Estate',
    relatedLink: '/companies',
    assignee: { name: 'Elena Rostova', avatar: 'ER' },
    category: 'DEAL',
  },
  {
    id: 't-3',
    title: 'Send revised e-signature contract to CareWell Polyclinic counsel',
    done: true,
    priority: 'MEDIUM',
    dueDate: 'Today, 04:15 PM',
    relatedEntity: 'CareWell Polyclinic',
    relatedLink: '/deals',
    assignee: { name: 'Sarah Connor', avatar: 'SC' },
    category: 'DEAL',
  },
  {
    id: 't-4',
    title: 'Review incoming enterprise inbound leads from LinkedIn campaign',
    done: false,
    priority: 'LOW',
    dueDate: 'Tomorrow',
    relatedEntity: 'Marketing Lead Gen',
    relatedLink: '/leads',
    assignee: { name: 'David Kim', avatar: 'DK' },
    category: 'LEAD',
  },
  {
    id: 't-5',
    title: 'Inspect fire safety compliance certification for Logistics Hub 4',
    done: false,
    priority: 'HIGH',
    dueDate: 'June 22',
    relatedEntity: 'Vance Refrigeration',
    relatedLink: '/companies',
    assignee: { name: 'Alex Chen', avatar: 'AC' },
    category: 'COMPLIANCE',
  },
];

export default function TasksPage() {
  const { activeTenant } = useAuthStore();
  const [tasks, setTasks] = useState<ITaskItem[]>(INITIAL_TASKS);
  const [tabFilter, setTabFilter] = useState<'ALL' | 'TODAY' | 'COMPLETED'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Task Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('HIGH');
  const [taskDue, setTaskDue] = useState('Today, 05:00 PM');
  const [taskEntity, setTaskEntity] = useState('');

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchSearch =
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.relatedEntity.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;

      let matchTab = true;
      if (tabFilter === 'TODAY') matchTab = t.dueDate.includes('Today');
      if (tabFilter === 'COMPLETED') matchTab = t.done;

      return matchSearch && matchPriority && matchTab;
    });
  }, [tasks, searchQuery, priorityFilter, tabFilter]);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle) return;

    const newTask: ITaskItem = {
      id: `t-${Date.now()}`,
      title: taskTitle,
      done: false,
      priority: taskPriority,
      dueDate: taskDue || 'Today',
      relatedEntity: taskEntity || 'Apex Lead',
      relatedLink: '/leads',
      assignee: { name: 'Sarah Connor', avatar: 'SC' },
      category: 'LEAD',
    };

    setTasks([newTask, ...tasks]);
    setShowAddModal(false);
    setTaskTitle('');
    setTaskEntity('');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Action Tasks</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              {tasks.filter((t) => !t.done).length} Open
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Linear-style task execution for {activeTenant?.name || 'Apex Real Estate Partners'}.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Task</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex bg-surface-subtle p-1 rounded-xl border border-line">
          <button
            onClick={() => setTabFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              tabFilter === 'ALL' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary'
            }`}
          >
            All Tasks
          </button>
          <button
            onClick={() => setTabFilter('TODAY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              tabFilter === 'TODAY' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary'
            }`}
          >
            Due Today
          </button>
          <button
            onClick={() => setTabFilter('COMPLETED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              tabFilter === 'COMPLETED' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary'
            }`}
          >
            Completed
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs bg-surface-subtle border border-line rounded-xl px-3 py-1.5 text-ink-primary focus:outline-none focus:border-primary"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks..."
            className="px-3 py-1.5 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Task List */}
      <div className="bg-surface-card border border-line rounded-2xl shadow-card divide-y divide-line overflow-hidden">
        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center text-xs text-ink-muted">No tasks matching the selected filter.</div>
        ) : (
          filteredTasks.map((t) => (
            <div
              key={t.id}
              onClick={() => toggleTask(t.id)}
              className={`p-4 flex items-center justify-between gap-3 hover:bg-surface-subtle/50 transition cursor-pointer ${
                t.done ? 'bg-surface-subtle/30 opacity-60' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleTask(t.id);
                  }}
                  className="text-primary shrink-0"
                >
                  {t.done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-50" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-300 hover:text-primary transition" />
                  )}
                </button>

                <div className="min-w-0">
                  <h3
                    className={`text-xs font-semibold leading-relaxed truncate ${
                      t.done ? 'line-through text-ink-muted' : 'text-ink-primary'
                    }`}
                  >
                    {t.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-ink-secondary">
                    <span className="flex items-center gap-1 text-ink-muted">
                      <Clock className="w-3 h-3" />
                      {t.dueDate}
                    </span>
                    <span>•</span>
                    <Link
                      href={t.relatedLink}
                      onClick={(e) => e.stopPropagation()}
                      className="text-primary hover:underline"
                    >
                      {t.relatedEntity}
                    </Link>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    t.priority === 'URGENT'
                      ? 'bg-rose-50 text-rose-700'
                      : t.priority === 'HIGH'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.priority}
                </span>

                <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[9px]">
                    {t.assignee.avatar}
                  </span>
                  <span className="hidden sm:inline text-[11px] font-medium">{t.assignee.name}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* CREATE TASK MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface-card rounded-2xl border border-line shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <h2 className="text-base font-bold text-ink-primary">Add New Action Item</h2>
              <button onClick={() => setShowAddModal(false)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-secondary font-medium mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Follow up on commercial lease contract"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  >
                    <option value="URGENT">Urgent</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Due Date & Time</label>
                  <input
                    type="text"
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                    placeholder="Today, 05:00 PM"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-ink-secondary font-medium mb-1">Associated Lead / Entity</label>
                <input
                  type="text"
                  value={taskEntity}
                  onChange={(e) => setTaskEntity(e.target.value)}
                  placeholder="e.g. Marcus Vance"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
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
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
