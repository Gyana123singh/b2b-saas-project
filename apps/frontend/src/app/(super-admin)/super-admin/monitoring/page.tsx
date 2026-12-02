'use client';

import React, { useState, useEffect } from 'react';
import {
  Activity,
  Server,
  Database,
  Radio,
  Cpu,
  HardDrive,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Zap,
  Globe,
  Terminal,
  Pause,
  Play,
} from 'lucide-react';

interface EventLog {
  id: string;
  timestamp: string;
  source: 'MONGODB' | 'REDIS' | 'RABBITMQ' | 'SOCKET_IO' | 'AUTH';
  level: 'INFO' | 'WARN' | 'SUCCESS';
  message: string;
}

const INITIAL_LOGS: EventLog[] = [
  { id: 'l1', timestamp: '12:04:12', source: 'SOCKET_IO', level: 'INFO', message: 'WebSocket handshake accepted [conn_id=ws_98a72] from tenant_edu01' },
  { id: 'l2', timestamp: '12:04:15', source: 'RABBITMQ', level: 'SUCCESS', message: 'Queue [events.invoice.paid] dispatched 4 messages to consumers' },
  { id: 'l3', timestamp: '12:04:18', source: 'REDIS', level: 'INFO', message: 'Cache hit ratio sustained at 98.42% (142,500 active keys)' },
  { id: 'l4', timestamp: '12:04:22', source: 'MONGODB', level: 'SUCCESS', message: 'Replica set rs0 heartbeat acknowledged across 3 primary/secondary nodes' },
  { id: 'l5', timestamp: '12:04:29', source: 'AUTH', level: 'INFO', message: 'Token refresh issued for tenant admin [admin@apexrealty.com]' },
];

export default function SystemMonitoringPage() {
  const [logs, setLogs] = useState<EventLog[]>(INITIAL_LOGS);
  const [isLive, setIsLive] = useState(true);

  // Simulate real-time logs feed
  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => {
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0];
      const newLog: EventLog = {
        id: `l-${Date.now()}`,
        timestamp: timeStr,
        source: ['MONGODB', 'REDIS', 'RABBITMQ', 'SOCKET_IO'][Math.floor(Math.random() * 4)] as any,
        level: 'INFO',
        message: `Heartbeat verified latency: ${Math.floor(Math.random() * 8 + 8)}ms across cluster cluster-us-east`,
      };
      setLogs((prev) => [newLog, ...prev.slice(0, 24)]);
    }, 4000);
    return () => clearInterval(interval);
  }, [isLive]);

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <Activity className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Infrastructure Telemetry & Cluster Health</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-md border border-emerald-500/30">
                  ALL SYSTEMS OPERATIONAL
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Real-time observability into MongoDB clusters, Redis cache nodes, RabbitMQ broker queues, and Socket.IO connections.
              </p>
            </div>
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
        </div>
      </div>

      {/* CORE 4 INFRASTRUCTURE TELEMETRY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* MONGODB CLUSTER */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Database className="w-5 h-5 text-emerald-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">MongoDB Cluster</span>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
          </div>

          <div className="space-y-1 font-mono text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Nodes:</span>
              <span className="text-white">3 (rs0 Primary + 2 Sec)</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Replication Lag:</span>
              <span className="text-emerald-400">1.2 ms</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>IOPS Throughput:</span>
              <span className="text-white">1,420 IOPS</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Isolated DBs:</span>
              <span className="text-indigo-400 font-bold">342 Databases</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800/80">
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full w-[42%]"></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
              <span>RAM: 42%</span>
              <span>Cluster Healthy</span>
            </div>
          </div>
        </div>

        {/* REDIS CACHE */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Zap className="w-5 h-5 text-rose-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">Redis Cache Grid</span>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
          </div>

          <div className="space-y-1 font-mono text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Hit Ratio:</span>
              <span className="text-emerald-400 font-bold">98.42%</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Active Keys:</span>
              <span className="text-white">142,500</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Memory Used:</span>
              <span className="text-white">1.82 GB / 8.0 GB</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Evictions:</span>
              <span className="text-emerald-400">0 / sec</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800/80">
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
              <div className="bg-rose-500 h-full w-[23%]"></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
              <span>Memory: 23%</span>
              <span>Latency: 0.8ms</span>
            </div>
          </div>
        </div>

        {/* RABBITMQ MESSAGE BROKER */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Radio className="w-5 h-5 text-amber-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">RabbitMQ Broker</span>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
          </div>

          <div className="space-y-1 font-mono text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Active Queues:</span>
              <span className="text-white">8 System Queues</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Consumer Lag:</span>
              <span className="text-emerald-400 font-bold">0 messages</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Message Rate:</span>
              <span className="text-white">840 msg / sec</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Total Handled (24h):</span>
              <span className="text-white">2.42 Million</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800/80">
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
              <div className="bg-amber-500 h-full w-[15%]"></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
              <span>Queue Depth: Nominal</span>
              <span>All Consumers Ack</span>
            </div>
          </div>
        </div>

        {/* SOCKET.IO GATEWAY */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Cpu className="w-5 h-5 text-blue-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">Socket.IO Real-Time</span>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
          </div>

          <div className="space-y-1 font-mono text-xs">
            <div className="flex justify-between text-slate-400">
              <span>WebSockets:</span>
              <span className="text-emerald-400 font-bold">4,120 Conn</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Avg Latency:</span>
              <span className="text-white">18 ms</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Heartbeat Ping:</span>
              <span className="text-white">Every 25s</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Broadcast Rooms:</span>
              <span className="text-white">342 Isolation Rooms</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800/80">
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
              <div className="bg-blue-500 h-full w-[35%]"></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
              <span>Gateway: 35%</span>
              <span>Zero Dropped Packets</span>
            </div>
          </div>
        </div>
      </div>

      {/* CLUSTER REGIONS & REAL-TIME EVENT STREAM */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* REGIONAL NODES STATUS */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <Globe className="w-4 h-4 text-indigo-400" />
              <span>Multi-Region Edge Clusters</span>
            </h2>
            <span className="text-[10px] font-mono text-slate-500">Global DNS Anycast</span>
          </div>

          <div className="space-y-3">
            {[
              { region: 'us-east-1 (N. Virginia)', status: 'Operational', latency: '12ms', load: '38%', tenants: 184 },
              { region: 'eu-central-1 (Frankfurt)', status: 'Operational', latency: '24ms', load: '45%', tenants: 96 },
              { region: 'ap-south-1 (Mumbai)', status: 'Operational', latency: '31ms', load: '32%', tenants: 62 },
            ].map((node) => (
              <div key={node.region} className="p-3 bg-slate-950 rounded-2xl border border-slate-800/80 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white font-mono">{node.region}</span>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                    {node.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>Latency: {node.latency}</span>
                  <span>Cluster Load: {node.load}</span>
                  <span>{node.tenants} tenants</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* LIVE LOG TERMINAL FEED */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <div className="flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Platform Telemetry & Audit Stream
              </h2>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span>LIVE AUDIT</span>
            </span>
          </div>

          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/90 font-mono text-xs space-y-2 h-72 overflow-y-auto">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start space-x-2 leading-relaxed">
                <span className="text-slate-500 shrink-0">{log.timestamp}</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] shrink-0 ${
                    log.source === 'MONGODB'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : log.source === 'REDIS'
                      ? 'bg-rose-500/20 text-rose-400'
                      : log.source === 'RABBITMQ'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-blue-500/20 text-blue-400'
                  }`}
                >
                  {log.source}
                </span>
                <span className="text-slate-300 break-all">{log.message}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 text-[11px] text-slate-500 flex items-center justify-between font-mono">
            <span>Buffer: 25 lines</span>
            <span>SSL/TLS: TLSv1.3 Encrypted</span>
          </div>
        </div>
      </div>
    </div>
  );
}
