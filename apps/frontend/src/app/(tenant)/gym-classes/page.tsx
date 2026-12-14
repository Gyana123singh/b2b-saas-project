'use client';

import React, { useState } from 'react';
import { CalendarCheck, Clock, MapPin, UserPlus, X } from 'lucide-react';
import { useGymStore } from '@/store/gym-store';

export default function GymClassesPage() {
  const { classes, members, bookOrWaitlistClass, cancelClassBooking } = useGymStore();
  const [selectedMemberId, setSelectedMemberId] = useState(members[0]?.id || '');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleBook = (classId: string, title: string) => {
    if (!selectedMemberId) return;
    const res = bookOrWaitlistClass(classId, selectedMemberId);
    const member = members.find((m) => m.id === selectedMemberId);
    if (res.status === 'ENROLLED') {
      setFeedback(`${member?.fullName} booked into ${title}.`);
    } else if (res.status === 'WAITLISTED') {
      setFeedback(`${title} is full — ${member?.fullName} added to waitlist.`);
    } else {
      setFeedback(`${member?.fullName} is already on the roster or waitlist for ${title}.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
            <CalendarCheck className="w-6 h-6 text-rose-600" />
            <span>Group Classes &amp; Smart Waitlist</span>
          </h1>
          <p className="text-sm text-ink-secondary mt-0.5">
            Real-time studio capacity tracking with automated waitlist promotion when spots open.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-ink-secondary">Booking As:</label>
          <select
            value={selectedMemberId}
            onChange={(e) => setSelectedMemberId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-line bg-surface-card text-xs font-semibold"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName} ({m.memberCode})
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {classes.map((cls) => {
          const isFull = cls.enrolledMemberIds.length >= cls.capacity;
          const pct = Math.min(100, Math.round((cls.enrolledMemberIds.length / cls.capacity) * 100));
          return (
            <div
              key={cls.id}
              className="bg-surface-card rounded-2xl border border-line p-6 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                    {cls.category}
                  </span>
                  <span className="text-xs font-bold text-ink-secondary">
                    {cls.enrolledMemberIds.length} / {cls.capacity} spots ({cls.waitlistMemberIds.length} waitlisted)
                  </span>
                </div>

                <h2 className="text-lg font-extrabold text-ink-primary">{cls.title}</h2>
                <div className="flex flex-wrap gap-4 text-xs text-ink-secondary">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-rose-500" />
                    {cls.dayTime} ({cls.durationMin}m)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    {cls.studioRoom} • {cls.coachName}
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isFull ? 'bg-amber-500' : 'bg-rose-600'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-bold uppercase text-ink-muted">Enrolled Roster</p>
                  <div className="flex flex-wrap gap-1.5">
                    {cls.enrolledMemberIds.map((id) => {
                      const mem = members.find((m) => m.id === id);
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800"
                        >
                          <span>{mem?.fullName || id}</span>
                          <button
                            type="button"
                            onClick={() => cancelClassBooking(cls.id, id)}
                            title="Cancel spot (auto-promotes waitlist)"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleBook(cls.id, cls.title)}
                className={`w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition ${
                  isFull
                    ? 'bg-amber-500 hover:bg-amber-600 text-white'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>{isFull ? 'Join Waitlist' : 'Book Spot'}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
