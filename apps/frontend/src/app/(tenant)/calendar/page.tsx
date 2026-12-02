'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  Video,
  MapPin,
  Users,
  MoreVertical,
  X,
  CheckCircle2,
  Phone,
  Briefcase,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export type EventType = 'MEETING' | 'CALL' | 'VISIT' | 'DEADLINE' | 'SYNC';

export interface ICalendarEvent {
  id: string;
  title: string;
  type: EventType;
  date: string;
  time: string;
  duration: string;
  attendees: string[];
  location: string;
  link?: string;
  notes: string;
}

const INITIAL_EVENTS: ICalendarEvent[] = [
  {
    id: 'ev-1',
    title: 'Site Visit: Logistics Hub 4 Warehouse Walkthrough',
    type: 'VISIT',
    date: '2026-06-18',
    time: '10:00 AM',
    duration: '1 hr',
    attendees: ['Marcus Vance', 'Alex Chen'],
    location: 'Zone 4 Logistics Center',
    notes: 'Verify loading dock height and power capacity specifications.',
  },
  {
    id: 'ev-2',
    title: 'Executive Pitch: Eco-Park Suites 12A Committee',
    type: 'MEETING',
    date: '2026-06-19',
    time: '02:00 PM',
    duration: '45 mins',
    attendees: ['Eleanor Shellstrop', 'Elena Rostova'],
    location: 'Zoom Conference',
    link: 'https://zoom.us/j/98234821',
    notes: 'Present finalized sustainable building architecture and lease models.',
  },
  {
    id: 'ev-3',
    title: 'Medical Wing B Legal Clause Check-in',
    type: 'CALL',
    date: '2026-06-20',
    time: '11:30 AM',
    duration: '30 mins',
    attendees: ['Dr. Sarah Smith', 'Elena Rostova'],
    location: 'Direct Phone',
    notes: 'Confirm final insurance riders and indemnification agreements.',
  },
  {
    id: 'ev-4',
    title: 'Q3 Sales Pipeline & Quota Review',
    type: 'SYNC',
    date: '2026-06-22',
    time: '09:00 AM',
    duration: '1 hr',
    attendees: ['Sarah Connor', 'Alex Chen', 'Elena Rostova', 'David Kim'],
    location: 'Main HQ Boardroom',
    notes: 'Review month-end closing velocity and enterprise deals.',
  },
  {
    id: 'ev-5',
    title: 'Contract Signing Deadline: CareWell Lease',
    type: 'DEADLINE',
    date: '2026-06-25',
    time: '05:00 PM',
    duration: 'EOD',
    attendees: ['Dr. Sarah Smith', 'Legal Team'],
    location: 'DocuSign Vault',
    notes: 'Final deadline for executed agreement to hold deposit escrow.',
  },
];

const TYPE_CONFIG: Record<EventType, { label: string; bg: string; text: string; dot: string }> = {
  MEETING: { label: 'Client Meeting', bg: 'bg-indigo-50 border-indigo-200', text: 'text-indigo-700', dot: 'bg-primary' },
  CALL: { label: 'Follow-up Call', bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  VISIT: { label: 'Site Tour / Visit', bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', dot: 'bg-amber-500' },
  DEADLINE: { label: 'Contract Deadline', bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', dot: 'bg-rose-500' },
  SYNC: { label: 'Internal Sync', bg: 'bg-purple-50 border-purple-200', text: 'text-purple-700', dot: 'bg-purple-500' },
};

export default function CalendarPage() {
  const { activeTenant } = useAuthStore();
  const [view, setView] = useState<'month' | 'agenda'>('month');
  const [events, setEvents] = useState<ICalendarEvent[]>(INITIAL_EVENTS);
  const [activeEvent, setActiveEvent] = useState<ICalendarEvent | null>(null);

  // New Event Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventType, setEventType] = useState<EventType>('MEETING');
  const [eventDate, setEventDate] = useState('2026-06-23');
  const [eventTime, setEventTime] = useState('11:00 AM');
  const [eventLocation, setEventLocation] = useState('Zoom Conference');

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle) return;

    const newEv: ICalendarEvent = {
      id: `ev-${Date.now()}`,
      title: eventTitle,
      type: eventType,
      date: eventDate,
      time: eventTime,
      duration: '45 mins',
      attendees: ['Sarah Connor', 'Client Stakeholder'],
      location: eventLocation,
      notes: 'Scheduled via BusinessOS CRM calendar.',
    };

    setEvents([...events, newEv]);
    setShowAddModal(false);
    setEventTitle('');
  };

  // Calendar days grid (June 2026)
  const daysInJune = Array.from({ length: 30 }, (_, i) => i + 1);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">CRM Calendar</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              June 2026
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Appointments, client demos, site tours, and contract deadlines.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex bg-surface-subtle p-1 rounded-xl border border-line">
            <button
              onClick={() => setView('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                view === 'month' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary'
              }`}
            >
              Month View
            </button>
            <button
              onClick={() => setView('agenda')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                view === 'agenda' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary'
              }`}
            >
              Agenda
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Schedule Event</span>
          </button>
        </div>
      </div>

      {/* MONTH GRID VIEW */}
      {view === 'month' && (
        <div className="bg-surface-card border border-line rounded-2xl shadow-card p-6">
          {/* Days of week header */}
          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-bold text-ink-secondary uppercase tracking-wider pb-2 border-b border-line">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>

          {/* Month grid */}
          <div className="grid grid-cols-7 gap-2">
            {daysInJune.map((day) => {
              const dayStr = `2026-06-${day < 10 ? '0' + day : day}`;
              const dayEvents = events.filter((e) => e.date === dayStr);

              return (
                <div
                  key={day}
                  className="min-h-[105px] p-2 rounded-xl border border-line-soft hover:border-primary/40 bg-surface-card hover:bg-surface-subtle/40 transition flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-semibold ${
                        day === 18 ? 'w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center font-bold' : 'text-ink-primary'
                      }`}
                    >
                      {day}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[10px] font-bold text-ink-muted">{dayEvents.length}</span>
                    )}
                  </div>

                  <div className="space-y-1 mt-1 flex-1">
                    {dayEvents.map((ev) => {
                      const cfg = TYPE_CONFIG[ev.type];
                      return (
                        <div
                          key={ev.id}
                          onClick={() => setActiveEvent(ev)}
                          className={`p-1 rounded-md text-[10px] font-semibold truncate border ${cfg.bg} ${cfg.text} cursor-pointer hover:shadow-xs transition`}
                        >
                          {ev.time} • {ev.title}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AGENDA VIEW */}
      {view === 'agenda' && (
        <div className="bg-surface-card border border-line rounded-2xl shadow-card p-6 space-y-4">
          <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider text-ink-secondary">
            Upcoming Chronological Schedule
          </h2>
          <div className="space-y-3">
            {events.map((ev) => {
              const cfg = TYPE_CONFIG[ev.type];
              return (
                <div
                  key={ev.id}
                  onClick={() => setActiveEvent(ev)}
                  className="p-4 rounded-xl border border-line hover:border-primary/50 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-card hover:bg-surface-subtle/50"
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-xl border ${cfg.bg} ${cfg.text} shrink-0 mt-0.5`}>
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${cfg.text} bg-white border border-line`}>
                          {cfg.label}
                        </span>
                        <span className="text-xs text-ink-muted">{ev.date} at {ev.time}</span>
                      </div>
                      <h3 className="text-sm font-bold text-ink-primary mt-1">{ev.title}</h3>
                      <p className="text-xs text-ink-secondary mt-0.5">{ev.location} • {ev.duration}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-ink-muted">{ev.attendees.join(', ')}</span>
                    <button className="px-3 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink-primary hover:bg-surface-subtle">
                      Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* EVENT DETAILS MODAL */}
      {activeEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface-card rounded-2xl border border-line shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${TYPE_CONFIG[activeEvent.type].bg} ${TYPE_CONFIG[activeEvent.type].text}`}>
                {TYPE_CONFIG[activeEvent.type].label}
              </span>
              <button onClick={() => setActiveEvent(null)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <h2 className="text-base font-bold text-ink-primary">{activeEvent.title}</h2>
                <div className="flex items-center gap-2 text-ink-secondary mt-1">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  <span>{activeEvent.date} from {activeEvent.time} ({activeEvent.duration})</span>
                </div>
              </div>

              <div className="bg-surface-subtle/60 p-3.5 rounded-xl border border-line space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Location / Channel:</span>
                  <span className="font-semibold text-ink-primary">{activeEvent.location}</span>
                </div>
                {activeEvent.link && (
                  <div className="flex items-center justify-between">
                    <span className="text-ink-muted">Video Link:</span>
                    <a href={activeEvent.link} target="_blank" rel="noreferrer" className="text-primary font-semibold hover:underline">
                      Join Video Call →
                    </a>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Confirmed Attendees:</span>
                  <span className="font-semibold text-ink-primary">{activeEvent.attendees.join(', ')}</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-ink-secondary uppercase tracking-wider text-[11px] block mb-1">
                  Meeting Agenda & Notes
                </span>
                <p className="p-3 rounded-xl border border-line bg-surface-card text-ink-primary leading-relaxed">
                  {activeEvent.notes}
                </p>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-between">
                <button
                  onClick={() => {
                    setEvents((prev) => prev.filter((e) => e.id !== activeEvent.id));
                    setActiveEvent(null);
                  }}
                  className="text-rose-600 font-semibold hover:underline"
                >
                  Cancel Event
                </button>
                <button
                  onClick={() => setActiveEvent(null)}
                  className="px-4 py-2 bg-primary text-white rounded-xl font-semibold hover:bg-primary-hover shadow-xs"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SCHEDULE EVENT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface-card rounded-2xl border border-line shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <h2 className="text-base font-bold text-ink-primary">Schedule CRM Event</h2>
              <button onClick={() => setShowAddModal(false)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-secondary font-medium mb-1">Event Title *</label>
                <input
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="e.g. Site Tour with Marcus Vance"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Event Type</label>
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value as EventType)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  >
                    <option value="MEETING">Client Meeting</option>
                    <option value="CALL">Follow-up Call</option>
                    <option value="VISIT">Site Tour / Visit</option>
                    <option value="DEADLINE">Contract Deadline</option>
                    <option value="SYNC">Internal Sync</option>
                  </select>
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Date</label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Time</label>
                  <input
                    type="text"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    placeholder="11:00 AM"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Location / Channel</label>
                  <input
                    type="text"
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    placeholder="Zoom / Conference Room A"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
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
                  Schedule Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
