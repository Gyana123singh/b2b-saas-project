'use client';

import React, { useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Save } from 'lucide-react';
import { HostelSession, useWebCampusStore } from '@/store/campus-store';

type AttState = 'PRESENT' | 'ABSENT' | 'ON_LEAVE';

export default function HostelAttendancePage() {
  const { buildings, students, rollCallLogs, saveRollCall } = useWebCampusStore();
  const [session, setSession] = useState<HostelSession>('NIGHT');
  const [buildingId, setBuildingId] = useState(buildings[0]?.id ?? 'hb-1');
  const [marks, setMarks] = useState<Record<string, AttState>>({});
  const [savedBanner, setSavedBanner] = useState(false);

  const building = useMemo(() => buildings.find((b) => b.id === buildingId) ?? buildings[0], [buildings, buildingId]);
  const residents = useMemo(
    () => students.filter((s) => s.isHosteller && s.buildingId === buildingId).slice(0, 24),
    [students, buildingId],
  );

  const getMark = (id: string, movementStatus: string): AttState => {
    if (marks[id]) return marks[id];
    return movementStatus === 'OUTSIDE_CAMPUS' || movementStatus === 'ON_LEAVE' ? 'ON_LEAVE' : 'PRESENT';
  };

  const handleMarkAllPresent = () => {
    const next: Record<string, AttState> = {};
    residents.forEach((r) => {
      next[r.id] = r.movementStatus === 'OUTSIDE_CAMPUS' ? 'ON_LEAVE' : 'PRESENT';
    });
    setMarks(next);
  };

  const handleSubmit = () => {
    const presentCount = residents.filter((r) => getMark(r.id, r.movementStatus) === 'PRESENT').length;
    const absentCount = residents.filter((r) => getMark(r.id, r.movementStatus) === 'ABSENT').length;
    const onLeaveCount = residents.filter((r) => getMark(r.id, r.movementStatus) === 'ON_LEAVE').length;
    saveRollCall({
      date: new Date().toISOString().split('T')[0],
      session,
      buildingId,
      buildingName: building?.name ?? 'Hostel',
      totalStudents: residents.length,
      presentCount,
      absentCount,
      onLeaveCount,
      markedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink-primary">Hostel Roll Call Attendance</h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Morning, Evening & Night Curfew • Students on approved gate pass auto-marked ON LEAVE
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleMarkAllPresent} className="px-3.5 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-bold text-ink-primary">
            Mark All Present
          </button>
          <button onClick={handleSubmit} className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold inline-flex items-center gap-1.5">
            <Save className="w-4 h-4" />
            <span>Submit Roll Call</span>
          </button>
        </div>
      </div>

      {savedBanner && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{session} roll call saved for {building?.name}.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {(['MORNING', 'EVENING', 'NIGHT'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSession(s)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border ${
              session === s ? 'bg-primary text-white border-primary' : 'bg-surface-card text-ink-secondary border-line'
            }`}
          >
            {s === 'NIGHT' ? 'Night Curfew' : s}
          </button>
        ))}
        <span className="mx-2 text-line">|</span>
        {buildings.map((b) => (
          <button
            key={b.id}
            onClick={() => setBuildingId(b.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
              buildingId === b.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-surface-card text-ink-secondary border-line'
            }`}
          >
            {b.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {residents.map((r) => {
          const cur = getMark(r.id, r.movementStatus);
          return (
            <div key={r.id} className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-ink-primary">{r.name}</div>
                  <div className="text-xs text-ink-muted">Room {r.roomNumber} • {r.rollNo}</div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    cur === 'PRESENT' ? 'bg-emerald-50 text-emerald-700' : cur === 'ABSENT' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {cur.replace('_', ' ')}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['PRESENT', 'ABSENT', 'ON_LEAVE'] as const).map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setMarks((p) => ({ ...p, [r.id]: opt }))}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                      cur === opt ? 'bg-primary text-white border-primary' : 'bg-surface-subtle text-ink-secondary border-line'
                    }`}
                  >
                    {opt.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-3">
        <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">Recent Roll Call Logs ({rollCallLogs.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {rollCallLogs.map((log) => (
            <div key={log.id} className="p-3.5 rounded-2xl bg-surface-subtle border border-line flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-ink-primary">{log.buildingName} — {log.session}</div>
                <div className="text-ink-muted">{log.date} at {log.markedAt}</div>
              </div>
              <div className="text-right font-mono">
                <span className="text-emerald-700 font-bold">{log.presentCount} P</span> •{' '}
                <span className="text-red-600">{log.absentCount} A</span> •{' '}
                <span className="text-amber-600">{log.onLeaveCount} L</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
