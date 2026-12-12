'use client';

import React from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Landmark,
  Palette,
  QrCode,
  Users,
} from 'lucide-react';
import { FLAGSHIP_ENGINES } from '@/data/platform-data';
import { SectionHeader } from '@/components/ui/Primitives';
import { SpotlightCard, StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';

const ENGINE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  pagarbook: Users,
  examinations: Award,
  timetable: CalendarClock,
  finance: Landmark,
  warden: QrCode,
  whitelabel: Palette,
};

export function FlagshipModulesBento() {
  return (
    <section
      id="modules"
      className="relative py-24 lg:py-32 bg-brand-navy text-white border-y border-[#2255EE]/25 bg-grid-pattern-dark bg-grid-48"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Deep Operational Engines"
          title="Built Beyond Shallow Dashboards."
          highlight="Production Workflows Included."
          description="Every BusinessOS module replaces standalone point tools—from biometric payroll and WYSIWYG report cards to residential QR gate security and custom white-label domains."
          theme="dark"
        />

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
          {FLAGSHIP_ENGINES.map((engine) => {
            const Icon = ENGINE_ICONS[engine.id] || Users;
            const spanClass =
              engine.span === 'wide' ? 'lg:col-span-7' : 'lg:col-span-5';
            return (
              <StaggerItem key={engine.id} className={spanClass}>
                <SpotlightCard dark className="h-full p-7">
                  <div className="h-full flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-4 mb-5">
                        <div
                          style={{
                            backgroundColor: `${engine.accent}28`,
                            borderColor: `${engine.accent}66`,
                          }}
                          className="h-11 w-11 rounded-xl border flex items-center justify-center text-white"
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="font-mono text-[11px] uppercase tracking-wider text-sky-300">
                          {engine.eyebrow}
                        </span>
                      </div>

                      <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight mb-3">
                        {engine.title}
                      </h3>
                      <p className="text-sm text-slate-300 leading-relaxed mb-6">
                        {engine.summary}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-4 border-t border-white/10">
                      {engine.highlights.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-100"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0088FF] shrink-0" />
                          <span>{item}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
