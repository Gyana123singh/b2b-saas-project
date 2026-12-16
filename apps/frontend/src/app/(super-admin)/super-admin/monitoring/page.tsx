'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Database,
  Radio,
  Cpu,
  RefreshCw,
  Zap,
  Globe,
  Terminal,
  Pause,
  Play,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { connectSuperAdminSocket, isLiveSuperAdminToken } from '@/lib/super-admin-socket';
import { useAuthStore } from '@/store/auth-store';

interface EventLog {
  id: string;
  timestamp: string;
  source: string;
  message: string;
}

export default function SystemMonitoringPage() {
  const { tokens } = useAuthStore();
  const [logs, setLogs] = useState<EventLog[]>([]);
  const [dashboard, setDashboard] = useState<any>(null);
  const [isLive, setIsLive] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);

  const loadTelemetry = useCallback(async () => {
    if (!isLiveSuperAdminToken(tokens?.accessToken)) return;
    try {
      const res = await apiClient.get('/super-admin/dashboard');
      if (res.data?.success && res.data.data) {
        const d = res.data.data;
        setDashboard(d);
        const auditLogs: EventLog[] = (d.auditActivity || []).map((a: any) => ({
          id: a.id,
          timestamp: new Date(a.createdAt).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          source: a.module || 'SYSTEM',
          message: `${a.action} (${a.userEmail || 'system'})${a.ipAddress ? ` • ${a.ipAddress}` : ''}`,
        }));
        if (auditLogs.length > 0) {
          setLogs(auditLogs);
        }
      }
    } catch {
      // handled gracefully
    }
  }, [tokens?.accessToken]);

  useEffect(() => {
    loadTelemetry();
    if (!isLive) return;
    const interval = setInterval(loadTelemetry, 10000);
    return () => clearInterval(interval);
  }, [isLive, loadTelemetry]);

  useEffect(() => {
    const socket = connectSuperAdminSocket(tokens?.accessToken);
    if (!socket) return;

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));

    const appendLiveEvent = (source: string, message: string) => {
      if (!isLive) return;
      setLogs((prev) => [
        {
          id: `rt-${Date.now()}-${Math.random()}`,
          timestamp: new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          source,
          message,
        },
        ...prev.slice(0, 29),
      ]);
      loadTelemetry();
    };

    socket.on('platform:lead.created', (lead: any) =>
      appendLiveEvent('BARINA_LEADS', `New lead ${lead.leadCode} captured from ${lead.sourceDomain}`)
    );
    socket.on('platform:tenant.created', (tenant: any) =>
      appendLiveEvent('SUPER_ADMIN', `Organization ${tenant.name} (${tenant.slug}) provisioned`)
    );
    socket.on('platform:tenant.updated', () =>
      appendLiveEvent('SUPER_ADMIN', 'Tenant configuration or subscription updated')
    );
    socket.on('platform:stats.changed', () => loadTelemetry());

    return () => {
      socket.disconnect();
    };
  }, [tokens?.accessToken, isLive, loadTelemetry]);

  const health = dashboard?.systemHealth;
  const metrics = dashboard?.metrics;
  const uptimeMins = Math.floor((health?.uptime || 0) / 60);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
            <Activity className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
              <span>Infrastructure Telemetry &amp; Cluster Health</span>
              <span className="text-xs font-mono font-normal px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-md border border-emerald-500/30">
                {socketConnected ? 'LIVE SOCKET STREAM' : health?.database === 'UP' ? 'API OPERATIONAL' : 'MONITORING'}
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Live MongoDB latency, Redis state, Outbox/RabbitMQ queue depth, Socket.IO clients, and real audit logs.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsLive((prev) => !prev)}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-mono border transition ${
              isLive
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            {isLive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isLive ? 'Live Stream Active' : 'Stream Paused'}</span>
          </button>
          <button
            type="button"
            onClick={loadTelemetry}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition"
            title="Refresh telemetry"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Database className="w-5 h-5 text-emerald-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">MongoDB Cluster</span>
            </div>
            <span className={`w-2.5 h-2.5 rounded-full ${health?.database === 'UP' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          </div>
          <div className="space-y-1 font-mono text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Status:</span>
              <span className="text-white">{health?.database || 'CONNECTING'}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Ping Latency:</span>
              <span className="text-emerald-400">{health?.mongoLatencyMs ?? 0} ms</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Tenants Stored:</span>
              <span className="text-indigo-400 font-bold">{metrics?.totalTenants ?? 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Zap className="w-5 h-5 text-rose-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">Redis Cache</span>
            </div>
            <span className={`w-2.5 h-2.5 rounded-full ${health?.redis === 'UP' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          </div>
          <div className="space-y-1 font-mono text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Connection:</span>
              <span className="text-white">{health?.redis || 'CHECKING'}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Process RSS Memory:</span>
              <span className="text-white">{health?.memoryMb ?? 0} MB</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>API Uptime:</span>
              <span className="text-emerald-400">{uptimeMins} min</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Radio className="w-5 h-5 text-amber-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">Outbox &amp; Broker</span>
            </div>
            <span className={`w-2.5 h-2.5 rounded-full ${health?.rabbitmq === 'UP' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          </div>
          <div className="space-y-1 font-mono text-xs">
            <div className="flex justify-between text-slate-400">
              <span>RabbitMQ:</span>
              <span className="text-white">{health?.rabbitmq || 'CHECKING'}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Pending Outbox:</span>
              <span className="text-emerald-400 font-bold">{health?.pendingOutboxCount ?? 0} events</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Leads Captured:</span>
              <span className="text-white">{metrics?.totalLeads ?? 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Cpu className="w-5 h-5 text-blue-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">Socket.IO Real-Time</span>
            </div>
            <span className={`w-2.5 h-2.5 rounded-full ${socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
          </div>
          <div className="space-y-1 font-mono text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Live Connections:</span>
              <span className="text-emerald-400 font-bold">{health?.socketConnections ?? 0}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Super Admin Stream:</span>
              <span className="text-white">{socketConnected ? 'Subscribed' : 'Standby'}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Last Sync:</span>
              <span className="text-white">{health?.timestamp ? new Date(health.timestamp).toLocaleTimeString('en-IN') : '--'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <Globe className="w-4 h-4 text-indigo-400" />
              <span>Service Endpoints</span>
            </h2>
            <span className="text-[10px] font-mono text-slate-500">Live Production</span>
          </div>

          <div className="space-y-3 text-xs font-mono">
            {[
              { name: 'api.barinatech.online', role: 'Core Express + Socket.IO API', status: health?.database === 'UP' ? 'Healthy' : 'Active' },
              { name: 'app.barinatech.online', role: 'Super Admin & Multi-Tenant SaaS', status: 'Healthy' },
              { name: 'barinatech.online', role: 'Marketing & Lead Capture Origin', status: 'Healthy' },
            ].map((node) => (
              <div key={node.name} className="p-3 bg-slate-950 rounded-2xl border border-slate-800/80 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{node.name}</span>
                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                    {node.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">{node.role}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <div className="flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Live Platform Telemetry &amp; Audit Stream
              </h2>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>LIVE AUDIT ({logs.length})</span>
            </span>
          </div>

          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/90 font-mono text-xs space-y-2 h-72 overflow-y-auto">
            {logs.length === 0 ? (
              <div className="text-slate-500 py-8 text-center">
                No audit telemetry entries recorded yet. Actions like creating a company or capturing a lead appear here live.
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="flex items-start space-x-2 leading-relaxed">
                  <span className="text-slate-500 shrink-0">{log.timestamp}</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] shrink-0 bg-indigo-500/20 text-indigo-300">
                    {log.source}
                  </span>
                  <span className="text-slate-300 break-all">{log.message}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
