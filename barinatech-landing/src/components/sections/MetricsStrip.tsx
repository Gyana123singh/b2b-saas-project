'use client';

import React from 'react';
import { AUDITED_STATS } from '@/data/platform-data';
import { AnimatedCounter, StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';

export function MetricsStrip() {
  return (
    <section className="relative bg-brand-navy py-14 border-y border-[#2255EE]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {AUDITED_STATS.map((stat) => (
            <StaggerItem key={stat.label}>
              <div className="rounded-2xl border border-white/10 bg-[#0B1B3B]/80 p-6 h-full">
                <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="text-sm font-semibold text-sky-300 mt-1.5">{stat.label}</p>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{stat.detail}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
}
