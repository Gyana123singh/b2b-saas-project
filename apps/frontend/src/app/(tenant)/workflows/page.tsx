'use client';

import React, { useState } from 'react';
import {
  GitBranch,
  Play,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { WorkflowTriggerType, WorkflowActionType } from '@businessos/shared';

interface WorkflowRule {
  id: string;
  name: string;
  trigger: WorkflowTriggerType;
  condition: string;
  action: WorkflowActionType;
  actionTarget: string;
  isActive: boolean;
  executionsCount: number;
}

const WORKFLOWS: WorkflowRule[] = [
  {
    id: 'WF-1',
    name: 'Auto-Assign High Value Real Estate Lead',
    trigger: WorkflowTriggerType.RECORD_CREATED,
    condition: "Lead budget >= $500,000 in Module 'CRM'",
    action: WorkflowActionType.ASSIGN_EMPLOYEE,
    actionTarget: 'Assign to Senior Sales Broker + Send Alert',
    isActive: true,
    executionsCount: 38,
  },
  {
    id: 'WF-2',
    name: 'Invoice Payment Received Thank You & Receipt',
    trigger: WorkflowTriggerType.PAYMENT_RECEIVED,
    condition: 'Payment status === SUCCESS',
    action: WorkflowActionType.SEND_WHATSAPP,
    actionTarget: 'Dispatch Signed PDF Receipt via WhatsApp & Email',
    isActive: true,
    executionsCount: 142,
  },
  {
    id: 'WF-3',
    name: 'Low Medical / Retail Stock Manager Escalation',
    trigger: WorkflowTriggerType.STATUS_CHANGED,
    condition: 'Inventory quantity <= lowStockThreshold',
    action: WorkflowActionType.CREATE_TASK,
    actionTarget: 'Create High-Priority Reorder Task for Branch Manager',
    isActive: true,
    executionsCount: 19,
  },
];

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<WorkflowRule[]>(WORKFLOWS);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
            <GitBranch className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Custom Workflows & State Machines</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Event-driven automation engine: triggers, conditions, transactional outbox dispatch, and execution logs.
            </p>
          </div>
        </div>

        <button className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition">
          <Plus className="w-4 h-4" />
          <span>New Workflow Rule</span>
        </button>
      </div>

      {/* Workflows List */}
      <div className="space-y-4">
        {workflows.map((wf) => (
          <div
            key={wf.id}
            className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="font-bold text-slate-900 text-base">{wf.name}</h3>
              </div>

              {/* Step Flow Visualization */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 font-mono font-semibold border border-blue-200 flex items-center space-x-1">
                  <Zap className="w-3 h-3 text-blue-600" />
                  <span>{wf.trigger}</span>
                </span>
                <ArrowRight className="w-3 h-3 text-slate-400" />
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                  {wf.condition}
                </span>
                <ArrowRight className="w-3 h-3 text-slate-400" />
                <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 font-mono font-semibold border border-purple-200">
                  {wf.action}: {wf.actionTarget}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-4 shrink-0">
              <div className="text-right">
                <span className="text-xs font-bold text-slate-800">{wf.executionsCount} Triggers</span>
                <p className="text-[10px] text-slate-400 font-mono">100% Reliability</p>
              </div>
              <button className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700">
                Configure Rule
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
