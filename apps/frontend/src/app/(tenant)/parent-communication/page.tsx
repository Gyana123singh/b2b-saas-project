'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Send,
  Users,
  Bell,
  Mail,
  Plus,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function ParentCommunicationPage() {
  const { activeTenant } = useAuthStore();
  const [messages, setMessages] = useState([
    {
      id: 'msg-1',
      title: 'Summer Term Examination Schedule Circular',
      type: 'ANNOUNCEMENT',
      audience: 'All Guardians (Batches 2026 A & B)',
      date: 'June 15, 2026',
      sentBy: 'Principal Dr. Vance',
      status: 'DELIVERED',
      deliveredCount: 420,
    },
    {
      id: 'msg-2',
      title: 'Pre-Medical Science Lab Safety Protocols Notification',
      type: 'CIRCULAR',
      audience: 'Pre-Med Guardians',
      date: 'June 10, 2026',
      sentBy: 'Dr. Harrison Wells',
      status: 'DELIVERED',
      deliveredCount: 45,
    },
    {
      id: 'msg-3',
      title: 'Parent-Teacher Academic Progress Conference Invite',
      type: 'INVITATION',
      audience: 'Class of 2026',
      date: 'June 05, 2026',
      sentBy: 'Dean of Students',
      status: 'DELIVERED',
      deliveredCount: 380,
    },
  ]);

  const [announcementText, setAnnouncementText] = useState('');
  const [announcementTitle, setAnnouncementTitle] = useState('');

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle) return;

    setMessages([
      {
        id: `msg-${Date.now()}`,
        title: announcementTitle,
        type: 'CIRCULAR',
        audience: 'Campus-wide Broadcast',
        date: 'Just now',
        sentBy: 'Academic Administration',
        status: 'DELIVERED',
        deliveredCount: 1480,
      },
      ...messages,
    ]);

    setAnnouncementTitle('');
    setAnnouncementText('');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Parent & Guardian Communication</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              Broadcast System
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Dispatch SMS, email circulars, and institutional notifications for {activeTenant?.name || 'Beacon Academy'}.
          </p>
        </div>
      </div>

      {/* Broadcast Form */}
      <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-4">
        <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider text-ink-secondary">
          Dispatch Instant Announcement
        </h2>

        <form onSubmit={handleBroadcast} className="space-y-3 text-xs">
          <div>
            <label className="block text-ink-secondary font-medium mb-1">Circular Subject *</label>
            <input
              type="text"
              required
              value={announcementTitle}
              onChange={(e) => setAnnouncementTitle(e.target.value)}
              placeholder="e.g. End of Term Parent Teacher Conference"
              className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-ink-secondary font-medium mb-1">Broadcast Content</label>
            <textarea
              rows={3}
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              placeholder="Draft announcement details for parents..."
              className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl font-semibold shadow-xs transition flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Broadcast to Guardians</span>
            </button>
          </div>
        </form>
      </div>

      {/* Sent Circulars History */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
          Recent Institutional Circulars
        </h2>

        <div className="space-y-2.5">
          {messages.map((m) => (
            <div
              key={m.id}
              className="p-4 rounded-xl border border-line bg-surface-card shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary-soft text-primary-dark">
                    {m.type}
                  </span>
                  <span className="text-xs text-ink-muted">{m.date}</span>
                </div>
                <h3 className="text-sm font-bold text-ink-primary mt-1">{m.title}</h3>
                <p className="text-xs text-ink-secondary mt-0.5">Audience: {m.audience} • Sent by {m.sentBy}</p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold text-emerald-700">{m.deliveredCount} Delivered</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
