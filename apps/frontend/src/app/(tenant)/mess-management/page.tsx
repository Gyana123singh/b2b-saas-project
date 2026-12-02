'use client';

import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { useWebCampusStore } from '@/store/campus-store';

export default function MessManagementPage() {
  const { messMenus } = useWebCampusStore();
  const [selectedDay, setSelectedDay] = useState(messMenus[0]?.day ?? 'Monday');
  const activeMenu = messMenus.find((m) => m.day === selectedDay) ?? messMenus[0];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink-primary">Residential Mess & Dining Menu</h1>
            <p className="text-xs text-ink-secondary mt-0.5">Daily Indian Meal Plans, Timings & Expected Headcounts</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {messMenus.map((m) => (
            <button
              key={m.day}
              onClick={() => setSelectedDay(m.day)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                selectedDay === m.day ? 'bg-primary text-white border-primary' : 'bg-surface-subtle text-ink-secondary border-line'
              }`}
            >
              {m.day}
            </button>
          ))}
        </div>
      </div>

      {activeMenu && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeMenu.meals.map((meal) => (
            <div key={meal.type} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-ink-primary">{meal.type}</h3>
                  <p className="text-xs text-ink-muted">{meal.timing}</p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                  ~{meal.expectedCount} plates
                </span>
              </div>
              {meal.specialNote && (
                <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700">
                  {meal.specialNote}
                </span>
              )}
              <div className="flex flex-wrap gap-1.5">
                {meal.items.map((item) => (
                  <span key={item} className="px-2.5 py-1 rounded-lg bg-surface-subtle border border-line text-xs text-ink-primary">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
