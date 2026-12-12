'use client';

import React from 'react';
import { Database, Lock, Radio, Server, Smartphone } from 'lucide-react';
import { ARCHITECTURE_PILLARS } from '@/data/platform-data';
import { GlassCard, SectionHeader } from '@/components/ui/Primitives';
import { Reveal, StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';

const PILLAR_ICONS = [Lock, Server, Radio, Smartphone];

export function ArchitectureSection() {
  return (
    <section
      id="architecture"
      className="relative py-24 lg:py-32 border-y border-[#2255EE]/25 bg-brand-navy text-white overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Enterprise Architecture"
          title="Engineered for"
          highlight="Scale, Speed & Strict Isolation."
          description="Built by BarinaTech on a Modular Monolith + Event-Driven Outbox foundation so every tenant enjoys bank-grade data boundaries across web and mobile."
          theme="dark"
        />

        {/* Data Flow Banner */}
        <Reveal className="mb-12">
          <div className="surface-glass rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-gradient-brand flex items-center justify-center text-white shadow-md">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Unified Production Stack</p>
                <p className="text-xs text-slate-300">
                  Zero cross-tenant leakage • Automatic Mongoose isolation • Live Socket.IO rooms
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-xs">
              {[
                'Next.js 15 + Expo 58',
                '→',
                'Express + Zod',
                '→',
                'JWT Tenant Guard',
                '→',
                'MongoDB + Redis + RabbitMQ',
              ].map((step, i) =>
                step === '→' ? (
                  <span key={`arrow-${i}`} className="text-[#0088FF] font-bold">
                    →
                  </span>
                ) : (
                  <span
                    key={step}
                    className="px-3 py-1.5 rounded-lg bg-[#040C1E] border border-white/10 text-slate-100"
                  >
                    {step}
                  </span>
                ),
              )}
            </div>
          </div>
        </Reveal>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ARCHITECTURE_PILLARS.map((pillar, idx) => {
            const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
            return (
              <StaggerItem key={pillar.title}>
                <GlassCard variant="dark" className="h-full p-7">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="h-11 w-11 rounded-xl bg-[#0088FF]/15 border border-[#0088FF]/35 flex items-center justify-center text-sky-300">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
                      {pillar.tag}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{pillar.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed mb-5">
                    {pillar.description}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {pillar.stack.map((tech) => (
                      <span
                        key={tech}
                        className="font-mono text-[11px] px-2.5 py-1 rounded-md bg-[#040C1E] border border-white/10 text-sky-200"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </GlassCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
