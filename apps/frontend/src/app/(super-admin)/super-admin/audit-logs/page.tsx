'use client';

import React, { useState } from 'react';
import {
  FileText,
  Search,
  Filter,
  Shield,
  Clock,
  User,
  Building2,
  Calendar,
  Download,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react';

interface AuditLogEntry {
  id: string;
  action: string;
  actor: string;
  targetTenant?: string;
  targetIndustry?: string;
  ipAddress: string;
  timestamp: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  details: string;
}

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'AUD-8921',
    action: 'SCHEMA_UPDATE',
    actor: 'superadmin@businessos.internal',
    targetIndustry: 'EDUCATION',
    ipAddress: '192.168.1.104',
    timestamp: '2026-11-23 23:42:10',
    severity: 'INFO',
    details: 'Navigation builder schema updated: Added Parent WhatsApp Circular route',
  },
  {
    id: 'AUD-8920',
    action: 'TENANT_SUSPENSION',
    actor: 'compliance@businessos.internal',
    targetTenant: 'Prime Realty Holdings',
    targetIndustry: 'REAL_ESTATE',
    ipAddress: '10.0.4.12',
    timestamp: '2026-11-23 20:15:02',
    severity: 'WARNING',
    details: 'Tenant suspended due to delinquent billing cycle retry failure',
  },
  {
    id: 'AUD-8919',
    action: 'FEATURE_FLAG_ENABLE',
    actor: 'superadmin@businessos.internal',
    targetTenant: 'Horizon Academy',
    targetIndustry: 'EDUCATION',
    ipAddress: '192.168.1.104',
    timestamp: '2026-11-23 18:22:45',
    severity: 'INFO',
    details: 'Activated custom feature flag: BIOMETRIC_FACE_ID_GATEWAY',
  },
  {
    id: 'AUD-8918',
    action: 'PERMISSION_OVERRIDE',
    actor: 'security@businessos.internal',
    targetIndustry: 'HEALTHCARE',
    ipAddress: '10.0.1.5',
    timestamp: '2026-11-23 14:10:30',
    severity: 'CRITICAL',
    details: 'Restricted EHR Medical Record export privileges for EMPLOYEE role',
  },
  {
    id: 'AUD-8917',
    action: 'TENANT_PROVISIONED',
    actor: 'system-provisioner',
    targetTenant: 'NovaScale Digital Studio',
    targetIndustry: 'DIGITAL_AGENCY',
    ipAddress: '127.0.0.1',
    timestamp: '2026-11-23 11:05:18',
    severity: 'INFO',
    details: 'Isolated MongoDB database db_tenant_agn01 initialized with schema v1.0',
  },
];

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');

  const filtered = logs.filter((l) => {
    const matchesSearch =
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.actor.toLowerCase().includes(search.toLowerCase()) ||
      l.details.toLowerCase().includes(search.toLowerCase());
    const matchesSev = severityFilter === 'ALL' || l.severity === severityFilter;
    return matchesSearch && matchesSev;
  });

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
              <FileText className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Platform Security Audit Trails & Access Ledger</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-md border border-indigo-500/30">
                  Immutable Record
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Cryptographically-signed audit records of administrative changes, industry schema alterations, and tenant access.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => window.print()}
          className="flex items-center space-x-1.5 px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 rounded-xl transition"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Audit Log</span>
        </button>
      </div>

      {/* FILTER BAR */}
      <div className="flex items-center justify-between flex-wrap gap-3 p-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl">
        <div className="flex items-center space-x-2 flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action, actor, details..."
            className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1 text-xs text-slate-300 focus:outline-none"
          >
            <option value="ALL">All Severities</option>
            <option value="INFO">Info</option>
            <option value="WARNING">Warning</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>
      </div>

      {/* AUDIT LOG TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <table className="w-full text-left border-collapse text-xs text-slate-300">
          <thead>
            <tr className="bg-slate-950/80 border-b border-slate-800 uppercase font-mono text-slate-400 text-[11px]">
              <th className="py-3 px-6">Timestamp & ID</th>
              <th className="py-3 px-4">Action Event</th>
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Scope Target</th>
              <th className="py-3 px-6">Audit Details</th>
              <th className="py-3 px-4 text-right">Severity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            {filtered.map((log) => (
              <tr key={log.id} className="hover:bg-slate-800/40 transition">
                <td className="py-3.5 px-6">
                  <div className="text-white font-semibold">{log.timestamp}</div>
                  <div className="text-[10px] text-slate-500">{log.id}</div>
                </td>

                <td className="py-3.5 px-4 font-bold text-indigo-400">
                  {log.action}
                </td>

                <td className="py-3.5 px-4">
                  <div className="text-slate-200">{log.actor}</div>
                  <div className="text-[10px] text-slate-500">{log.ipAddress}</div>
                </td>

                <td className="py-3.5 px-4">
                  {log.targetTenant && <div className="text-slate-200">{log.targetTenant}</div>}
                  {log.targetIndustry && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-950 border border-slate-800 text-slate-400">
                      {log.targetIndustry}
                    </span>
                  )}
                </td>

                <td className="py-3.5 px-6 font-sans text-slate-300 text-xs">
                  {log.details}
                </td>

                <td className="py-3.5 px-4 text-right">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      log.severity === 'CRITICAL'
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : log.severity === 'WARNING'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {log.severity}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
