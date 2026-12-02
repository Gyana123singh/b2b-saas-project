'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ClipboardList,
  UserCheck,
  Search,
  Plus,
  Clock,
  CheckCircle2,
  Shield,
  FileText,
  X,
} from 'lucide-react';

interface VisitorLog {
  id: string;
  name: string;
  phone: string;
  purpose: string;
  hostPerson: string;
  checkIn: string;
  checkOut?: string;
  status: 'INSIDE' | 'CHECKED_OUT';
}

const INITIAL_VISITORS: VisitorLog[] = [
  { id: 'v-01', name: 'Eleanor Montgomery', phone: '+1 (555) 234-8901', purpose: 'Principal Meeting / Admission Enquiry', hostPerson: 'Prof. Julian Vance', checkIn: '09:15 AM', status: 'INSIDE' },
  { id: 'v-02', name: 'Michael Sterling', phone: '+1 (555) 890-4122', purpose: 'Laboratory Equipment Delivery (Z-Tech)', hostPerson: 'Dr. Marcus Sterling', checkIn: '08:45 AM', checkOut: '09:20 AM', status: 'CHECKED_OUT' },
];

export default function FrontOfficePage() {
  const [visitors, setVisitors] = useState<VisitorLog[]>(INITIAL_VISITORS);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [visName, setVisName] = useState('');
  const [visPhone, setVisPhone] = useState('');
  const [visPurpose, setVisPurpose] = useState('');

  const handleCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visName.trim()) return;
    const newV: VisitorLog = {
      id: `v-${Date.now()}`,
      name: visName,
      phone: visPhone,
      purpose: visPurpose,
      hostPerson: 'School Reception Desk',
      checkIn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'INSIDE',
    };
    setVisitors((prev) => [newV, ...prev]);
    setVisName('');
    setVisPhone('');
    setVisPurpose('');
    setShowCheckInModal(false);
  };

  const handleCheckOut = (id: string) => {
    setVisitors((prev) =>
      prev.map((v) =>
        v.id === id
          ? {
              ...v,
              checkOut: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              status: 'CHECKED_OUT',
            }
          : v
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary font-bold">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-ink-primary">Front Office, Visitors & Gate Passes</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-primary border border-indigo-100">
                Reception OS
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Visitor check-in/out, temporary security badges, student emergency gate passes & courier tracking.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowCheckInModal(true)}
          className="flex items-center space-x-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-xs transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Register New Visitor</span>
        </button>
      </div>

      {/* TODAY VISITORS TABLE */}
      <div className="bg-surface-card border border-line rounded-3xl overflow-hidden shadow-card">
        <div className="p-4 border-b border-line bg-surface-subtle flex items-center justify-between">
          <h2 className="text-xs font-bold text-ink-secondary uppercase tracking-wider">
            Today&apos;s Visitor Log & Security Badges
          </h2>
          <span className="text-xs font-mono font-bold text-primary">
            {visitors.filter((v) => v.status === 'INSIDE').length} Visitors On Campus
          </span>
        </div>

        <table className="w-full text-left border-collapse text-xs text-ink-secondary">
          <thead>
            <tr className="bg-surface-card border-b border-line uppercase font-mono text-ink-muted text-[11px]">
              <th className="py-3 px-6">Visitor & Contact</th>
              <th className="py-3 px-4">Visit Purpose</th>
              <th className="py-3 px-4">Host / Staff</th>
              <th className="py-3 px-4 font-mono">Check-In / Out</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line font-sans">
            {visitors.map((v) => (
              <tr key={v.id} className="hover:bg-surface-subtle transition">
                <td className="py-4 px-6">
                  <div className="font-bold text-ink-primary">{v.name}</div>
                  <div className="text-[11px] font-mono text-ink-muted">{v.phone}</div>
                </td>
                <td className="py-4 px-4">{v.purpose}</td>
                <td className="py-4 px-4 font-medium text-ink-primary">{v.hostPerson}</td>
                <td className="py-4 px-4 font-mono text-xs">
                  <div>In: {v.checkIn}</div>
                  {v.checkOut && <div className="text-ink-muted">Out: {v.checkOut}</div>}
                </td>
                <td className="py-4 px-4">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      v.status === 'INSIDE'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-surface-subtle text-ink-muted'
                    }`}
                  >
                    {v.status === 'INSIDE' ? 'ON CAMPUS' : 'DEPARTED'}
                  </span>
                </td>
                <td className="py-4 px-6 text-right">
                  {v.status === 'INSIDE' ? (
                    <button
                      onClick={() => handleCheckOut(v.id)}
                      className="px-3 py-1 bg-surface-card border border-line hover:border-primary rounded-xl text-primary font-semibold text-xs transition"
                    >
                      Check Out
                    </button>
                  ) : (
                    <span className="text-ink-muted text-[11px]">Badge Returned</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* CHECK-IN MODAL */}
      {showCheckInModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-card border border-line rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-ink-primary">Generate Visitor Security Pass</h3>
            <form onSubmit={handleCheckIn} className="space-y-3 text-xs">
              <div>
                <label className="text-ink-secondary block mb-1">Visitor Full Name</label>
                <input
                  type="text"
                  required
                  value={visName}
                  onChange={(e) => setVisName(e.target.value)}
                  placeholder="e.g., Jonathan Davis"
                  className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-ink-secondary block mb-1">Phone Number</label>
                <input
                  type="text"
                  required
                  value={visPhone}
                  onChange={(e) => setVisPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary font-mono"
                />
              </div>

              <div>
                <label className="text-ink-secondary block mb-1">Purpose of Visit</label>
                <input
                  type="text"
                  required
                  value={visPurpose}
                  onChange={(e) => setVisPurpose(e.target.value)}
                  placeholder="e.g., Parent Teacher Meeting with Grade 10 Coordinator"
                  className="w-full bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCheckInModal(false)}
                  className="px-3.5 py-1.5 text-ink-secondary hover:text-ink-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl"
                >
                  Print Security Badge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
