'use client';

import React, { useState } from 'react';
import { Megaphone, Pin, Vote } from 'lucide-react';
import { IAptNotice, useApartmentStore } from '@/store/apartment-store';

export default function ApartmentCommunityPage() {
  const { notices, polls, units, publishNotice, voteInPoll } = useApartmentStore();
  const [selectedUnitId, setSelectedUnitId] = useState(units[0]?.id || 'u-a402');
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    category: 'RWA Circular' as IAptNotice['category'],
    body: '',
    pinned: false,
  });

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeForm.title.trim()) return;
    publishNotice(noticeForm);
    setNoticeForm({ title: '', category: 'RWA Circular', body: '', pinned: false });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
            <Megaphone className="w-6 h-6 text-sky-600" />
            <span>Society Notices, AGM Polls &amp; Broadcasts</span>
          </h1>
          <p className="text-sm text-ink-secondary mt-0.5">
            Publish official RWA circulars, maintenance alerts, and collect transparent flat-by-flat votes.
          </p>
        </div>

        <select
          value={selectedUnitId}
          onChange={(e) => setSelectedUnitId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-line bg-surface-card text-xs font-semibold"
        >
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              Voting as Flat {u.flatNo}
            </option>
          ))}
        </select>
      </div>

      {/* Live Polls */}
      <div className="space-y-4">
        {polls.map((poll) => {
          const totalVotes = poll.options.reduce((acc, o) => acc + o.votes, 0) || 1;
          const alreadyVoted = poll.votedFlatIds.includes(selectedUnitId);
          return (
            <div key={poll.id} className="bg-surface-card rounded-2xl border border-line p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-ink-primary flex items-center gap-2">
                  <Vote className="w-4 h-4 text-sky-600" />
                  <span>{poll.question}</span>
                </h2>
                <span className="text-xs font-mono text-ink-muted">Closes {poll.closesAt}</span>
              </div>
              <div className="space-y-2.5">
                {poll.options.map((opt) => {
                  const pct = Math.round((opt.votes / totalVotes) * 100);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={alreadyVoted}
                      onClick={() => voteInPoll(poll.id, opt.id, selectedUnitId)}
                      className="w-full text-left p-3 rounded-xl border border-line bg-surface-subtle hover:border-sky-400 transition disabled:opacity-80"
                    >
                      <div className="flex justify-between text-xs font-bold text-ink-primary mb-1.5">
                        <span>{opt.label}</span>
                        <span className="font-mono text-sky-700">{pct}% ({opt.votes} votes)</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-full bg-sky-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Publish Notice + Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handlePublish}
          className="lg:col-span-5 bg-surface-card rounded-2xl border border-line p-6 space-y-3 text-xs"
        >
          <h2 className="text-base font-bold text-ink-primary">Broadcast RWA Notice</h2>
          <input
            type="text"
            required
            placeholder="Circular Title *"
            value={noticeForm.title}
            onChange={(e) => setNoticeForm((f) => ({ ...f, title: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          />
          <select
            value={noticeForm.category}
            onChange={(e) => setNoticeForm((f) => ({ ...f, category: e.target.value as IAptNotice['category'] }))}
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          >
            <option value="RWA Circular">RWA Circular</option>
            <option value="Maintenance Alert">Maintenance Alert</option>
            <option value="Community Event">Community Event</option>
            <option value="Emergency">Emergency Broadcast</option>
          </select>
          <textarea
            rows={4}
            placeholder="Notice details..."
            value={noticeForm.body}
            onChange={(e) => setNoticeForm((f) => ({ ...f, body: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-bold">
            Publish Notice to All Flats
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {notices.map((n) => (
            <div key={n.id} className="bg-surface-card rounded-2xl border border-line p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                  {n.category}
                </span>
                <span className="text-xs text-ink-muted inline-flex items-center gap-1">
                  {n.pinned && <Pin className="w-3 h-3 text-amber-500" />}
                  {n.publishedAt}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-ink-primary">{n.title}</h3>
              <p className="text-xs text-ink-secondary leading-relaxed">{n.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
