'use client';

import React, { useState } from 'react';
import { Activity, Plus, Scale, Trophy } from 'lucide-react';
import { useGymStore } from '@/store/gym-store';

export default function GymWorkoutsPage() {
  const {
    members,
    workouts,
    logBodyMetric,
    logPersonalRecord,
    addWorkoutTemplate,
  } = useGymStore();

  const [selectedMemberId, setSelectedMemberId] = useState(members[0]?.id || '');
  const activeMember = members.find((m) => m.id === selectedMemberId) || members[0];

  const [metricForm, setMetricForm] = useState({
    weightKg: 64,
    heightCm: 170,
    bodyFatPct: 19.5,
    muscleMassKg: 29.2,
    waistCm: 76,
  });

  const [prForm, setPrForm] = useState({
    exercise: 'Deadlift',
    weightKg: 110,
    reps: 3,
  });

  const [wodForm, setWodForm] = useState({
    title: '',
    category: 'Strength' as 'Strength' | 'Hypertrophy' | 'HIIT' | 'CrossFit WOD' | 'Mobility',
    difficulty: 'Intermediate' as 'Beginner' | 'Intermediate' | 'RX Elite',
    durationMin: 45,
    movementsText: 'Back Squat 5x5\nRomanian Deadlift 3x8\nWalking Lunges 3x20',
  });

  const handleLogMetric = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember) return;
    logBodyMetric(activeMember.id, metricForm);
  };

  const handleLogPr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember || !prForm.exercise.trim()) return;
    logPersonalRecord(activeMember.id, prForm);
  };

  const handleAddWod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wodForm.title.trim()) return;
    addWorkoutTemplate({
      title: wodForm.title,
      category: wodForm.category,
      difficulty: wodForm.difficulty,
      durationMin: wodForm.durationMin,
      movements: wodForm.movementsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setWodForm((w) => ({ ...w, title: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-rose-600" />
            <span>Workouts, PR Whiteboard &amp; Body Metrics</span>
          </h1>
          <p className="text-sm text-ink-secondary mt-0.5">
            Wodify-inspired performance programming, strength PRs, and body composition tracking with auto BMI.
          </p>
        </div>

        <select
          value={selectedMemberId}
          onChange={(e) => setSelectedMemberId(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-line bg-surface-card text-xs font-semibold"
        >
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.fullName} ({m.memberCode})
            </option>
          ))}
        </select>
      </div>

      {/* Body Metrics & PR Logging */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleLogMetric}
          className="lg:col-span-6 bg-surface-card rounded-2xl border border-line p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <Scale className="w-4 h-4 text-rose-600" />
            <span>Log Body Composition ({activeMember?.fullName})</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-ink-muted mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={metricForm.weightKg}
                onChange={(e) => setMetricForm((f) => ({ ...f, weightKg: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
              />
            </div>
            <div>
              <label className="block text-ink-muted mb-1">Height (cm)</label>
              <input
                type="number"
                value={metricForm.heightCm}
                onChange={(e) => setMetricForm((f) => ({ ...f, heightCm: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
              />
            </div>
            <div>
              <label className="block text-ink-muted mb-1">Body Fat (%)</label>
              <input
                type="number"
                step="0.1"
                value={metricForm.bodyFatPct}
                onChange={(e) => setMetricForm((f) => ({ ...f, bodyFatPct: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
              />
            </div>
            <div>
              <label className="block text-ink-muted mb-1">Muscle Mass (kg)</label>
              <input
                type="number"
                step="0.1"
                value={metricForm.muscleMassKg}
                onChange={(e) => setMetricForm((f) => ({ ...f, muscleMassKg: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
              />
            </div>
            <div>
              <label className="block text-ink-muted mb-1">Waist (cm)</label>
              <input
                type="number"
                value={metricForm.waistCm}
                onChange={(e) => setMetricForm((f) => ({ ...f, waistCm: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
          >
            Save Body Check-In
          </button>

          {activeMember && activeMember.bodyMetrics.length > 0 && (
            <div className="pt-3 border-t border-line space-y-2">
              <p className="text-[11px] font-bold uppercase text-ink-muted">Recent Measurements</p>
              {activeMember.bodyMetrics.slice(-3).reverse().map((bm) => (
                <div
                  key={bm.id}
                  className="text-xs px-3 py-2 rounded-xl bg-surface-subtle border border-line flex flex-wrap justify-between gap-2"
                >
                  <span className="font-mono text-ink-muted">{bm.recordedAt}</span>
                  <span className="font-bold text-ink-primary">
                    {bm.weightKg}kg • BMI {bm.bmi} • {bm.bodyFatPct}% BF • {bm.muscleMassKg}kg Muscle
                  </span>
                </div>
              ))}
            </div>
          )}
        </form>

        {/* PR Logging */}
        <form
          onSubmit={handleLogPr}
          className="lg:col-span-6 bg-surface-card rounded-2xl border border-line p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <Activity className="w-4 h-4 text-rose-600" />
            <span>Personal Record (PR) Leaderboard</span>
          </h2>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <input
              type="text"
              value={prForm.exercise}
              onChange={(e) => setPrForm((f) => ({ ...f, exercise: e.target.value }))}
              placeholder="Lift / Benchmark"
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
            <input
              type="number"
              value={prForm.weightKg}
              onChange={(e) => setPrForm((f) => ({ ...f, weightKg: Number(e.target.value) }))}
              placeholder="Weight (kg)"
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
            <input
              type="number"
              min={1}
              value={prForm.reps}
              onChange={(e) => setPrForm((f) => ({ ...f, reps: Number(e.target.value) }))}
              placeholder="Reps"
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            Record New PR
          </button>

          <div className="pt-3 border-t border-line space-y-2">
            {activeMember && activeMember.personalRecords.length > 0 ? (
              activeMember.personalRecords.map((pr) => (
                <div
                  key={pr.id}
                  className="text-xs px-3.5 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between"
                >
                  <span className="font-bold text-ink-primary">{pr.exercise}</span>
                  <span className="font-mono font-bold text-amber-800">
                    {pr.weightKg > 0 ? `${pr.weightKg} kg × ${pr.reps}` : `${pr.reps} benchmark`} • {pr.recordedAt}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-ink-muted">No PRs logged yet for this member.</p>
            )}
          </div>
        </form>
      </div>

      {/* Workout & WOD Library */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddWod}
          className="lg:col-span-5 bg-surface-card rounded-2xl border border-line p-6 space-y-3"
        >
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <Plus className="w-4 h-4 text-rose-600" />
            <span>Publish Daily WOD / Program</span>
          </h2>
          <input
            type="text"
            required
            placeholder="Workout Title"
            value={wodForm.title}
            onChange={(e) => setWodForm((f) => ({ ...f, title: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={wodForm.category}
              onChange={(e) =>
                setWodForm((f) => ({
                  ...f,
                  category: e.target.value as 'Strength' | 'Hypertrophy' | 'HIIT' | 'CrossFit WOD' | 'Mobility',
                }))
              }
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
            >
              <option value="Strength">Strength</option>
              <option value="Hypertrophy">Hypertrophy</option>
              <option value="HIIT">HIIT</option>
              <option value="CrossFit WOD">CrossFit WOD</option>
              <option value="Mobility">Mobility</option>
            </select>
            <select
              value={wodForm.difficulty}
              onChange={(e) =>
                setWodForm((f) => ({
                  ...f,
                  difficulty: e.target.value as 'Beginner' | 'Intermediate' | 'RX Elite',
                }))
              }
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="RX Elite">RX Elite</option>
            </select>
          </div>
          <textarea
            rows={4}
            value={wodForm.movementsText}
            onChange={(e) => setWodForm((f) => ({ ...f, movementsText: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold">
            Publish to Member App
          </button>
        </form>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {workouts.map((w) => (
            <div key={w.id} className="bg-surface-card rounded-2xl border border-line p-5 space-y-3">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                  {w.category}
                </span>
                <span className="text-ink-muted">{w.difficulty} • {w.durationMin}m</span>
              </div>
              <h3 className="text-base font-extrabold text-ink-primary">{w.title}</h3>
              <ul className="space-y-1 text-xs text-ink-secondary">
                {w.movements.map((mv) => (
                  <li key={mv}>• {mv}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
