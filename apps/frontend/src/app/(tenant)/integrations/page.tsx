'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Puzzle,
  CheckCircle2,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Sliders,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export interface IIntegration {
  id: string;
  name: string;
  category: 'Communication' | 'Payments' | 'Automation' | 'Storage' | 'Productivity';
  description: string;
  iconBg: string;
  iconText: string;
  connected: boolean;
  lastSynced: string;
}

const INITIAL_INTEGRATIONS: IIntegration[] = [
  {
    id: 'int-slack',
    name: 'Slack',
    category: 'Communication',
    description: 'Post live deal notifications, qualified lead alerts, and high-priority activity pings into workspace channels.',
    iconBg: 'bg-[#4A154B] text-white',
    iconText: '#',
    connected: true,
    lastSynced: '2 mins ago',
  },
  {
    id: 'int-stripe',
    name: 'Stripe Billing & ACH',
    category: 'Payments',
    description: 'Collect commercial lease deposits, automate recurring monthly subscriptions, and sync invoices directly.',
    iconBg: 'bg-[#635BFF] text-white',
    iconText: 'S',
    connected: true,
    lastSynced: 'Today, 09:30 AM',
  },
  {
    id: 'int-google',
    name: 'Google Workspace & Meet',
    category: 'Productivity',
    description: 'Two-way synchronization for Google Calendar appointments, Gmail threads, and Google Drive attachments.',
    iconBg: 'bg-[#EA4335] text-white',
    iconText: 'G',
    connected: true,
    lastSynced: 'Live Sync',
  },
  {
    id: 'int-docusign',
    name: 'DocuSign E-Signature',
    category: 'Storage',
    description: 'Automate binding contracts, commercial lease agreements, and NDA signature workflows.',
    iconBg: 'bg-[#2F54EB] text-white',
    iconText: 'D',
    connected: true,
    lastSynced: 'Yesterday',
  },
  {
    id: 'int-zapier',
    name: 'Zapier Webhooks',
    category: 'Automation',
    description: 'Trigger over 5,000+ third-party automations whenever new leads or deals advance stage.',
    iconBg: 'bg-[#FF4A00] text-white',
    iconText: 'Z',
    connected: false,
    lastSynced: 'Never',
  },
  {
    id: 'int-twilio',
    name: 'Twilio SMS & Voice',
    category: 'Communication',
    description: 'Click-to-call direct from CRM records and dispatch automated SMS appointment confirmations.',
    iconBg: 'bg-[#F22F46] text-white',
    iconText: 'T',
    connected: false,
    lastSynced: 'Never',
  },
];

export default function IntegrationsPage() {
  const { activeTenant } = useAuthStore();
  const [integrations, setIntegrations] = useState<IIntegration[]>(INITIAL_INTEGRATIONS);
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const toggleConnect = (id: string) => {
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              connected: !item.connected,
              lastSynced: !item.connected ? 'Just now' : 'Disconnected',
            }
          : item
      )
    );
  };

  const filtered = integrations.filter(
    (i) => categoryFilter === 'ALL' || i.category === categoryFilter
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Connected Integrations</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              {integrations.filter((i) => i.connected).length} Active
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Connect third-party productivity, communication, and payment tools to {activeTenant?.name || 'Apex Real Estate Partners'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Request Custom API Webhook</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['ALL', 'Communication', 'Payments', 'Productivity', 'Automation', 'Storage'].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 ${
              categoryFilter === cat
                ? 'bg-primary text-white shadow-xs'
                : 'bg-surface-card border border-line text-ink-secondary hover:text-ink-primary'
            }`}
          >
            {cat === 'ALL' ? 'All Integrations' : cat}
          </button>
        ))}
      </div>

      {/* Integrations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between space-y-4 hover:border-slate-300 transition"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-lg shrink-0 shadow-xs ${item.iconBg}`}
                  >
                    {item.iconText}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink-primary">{item.name}</h3>
                    <span className="text-[11px] font-medium text-ink-muted">{item.category}</span>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    item.connected
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {item.connected ? 'Connected' : 'Not Configured'}
                </span>
              </div>

              <p className="mt-3 text-xs text-ink-secondary leading-relaxed">{item.description}</p>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
              <span className="text-[11px] text-ink-muted">Sync: {item.lastSynced}</span>
              <button
                onClick={() => toggleConnect(item.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  item.connected
                    ? 'border border-line text-rose-600 hover:bg-rose-50'
                    : 'bg-primary text-white hover:bg-primary-hover shadow-xs'
                }`}
              >
                {item.connected ? 'Disconnect' : 'Connect'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
