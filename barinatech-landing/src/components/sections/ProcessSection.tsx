'use client';

import React from 'react';
import { PROCESS_STEPS } from '@/data/platform-data';
import { SectionHeader } from '@/components/ui/Primitives';
import { SpotlightCard, StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';

export function ProcessSection() {
  return (
    <section className="relative py-24 lg:py-28 bg-[#F8FAFF] border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="How BarinaTech Delivers"
          title="From Discovery to"
          highlight="Production Launch."
          description="A transparent 4-stage engineering cadence whether you are deploying BusinessOS or commissioning custom Web and Mobile applications."
          tone="brand"
          theme="light"
        />

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PROCESS_STEPS.map((item) => (
            <StaggerItem key={item.step}>
              <SpotlightCard className="p-6 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="font-mono text-xs font-extrabold px-3 py-1 rounded-full bg-gradient-brand text-white">
                      STEP {item.step}
                    </span>
                    <span className="font-mono text-xs text-slate-500">{item.duration}</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-brand-navy mb-2.5">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
}
