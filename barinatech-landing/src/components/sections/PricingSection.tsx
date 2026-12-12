'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, Sparkles, ArrowRight } from 'lucide-react';
import { PRICING_TIERS } from '@/data/platform-data';
import { GlassCard, SectionHeader } from '@/components/ui/Primitives';
import { Reveal, StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';
import { useSmoothScroll } from '@/components/layout/SmoothScrollProvider';

export function PricingSection() {
  const [annual, setAnnual] = useState(true);
  const { scrollTo } = useSmoothScroll();

  return (
    <section id="pricing" className="relative py-24 lg:py-32 bg-[#F8FAFF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Transparent SaaS Licensing"
          title="Start Lean. Scale to"
          highlight="Full White-Label Enterprise."
          description="Every BusinessOS tier maps directly to Super Admin entitlements—plus custom project pricing for bespoke Website & Mobile Application development."
          tone="brand"
          theme="light"
        />

        {/* Billing Toggle */}
        <Reveal className="flex justify-center mb-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
                !annual ? 'bg-gradient-brand text-white shadow' : 'text-slate-600 hover:text-brand-navy'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
                annual ? 'bg-gradient-brand text-white shadow' : 'text-slate-600 hover:text-brand-navy'
              }`}
            >
              <span>Annual Billing</span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                  annual ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                2 Months Free
              </span>
            </button>
          </div>
        </Reveal>

        <StaggerGrid className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-stretch">
          {PRICING_TIERS.map((tier) => {
            const price = annual ? Math.round(tier.priceAnnual / 12) : tier.priceMonthly;
            const isPopular = Boolean(tier.popular);
            return (
              <StaggerItem key={tier.id}>
                <GlassCard
                  variant={isPopular ? 'dark' : 'light'}
                  className={`h-full flex flex-col justify-between p-8 ${
                    isPopular
                      ? 'border-[#2255EE]/60 shadow-[0_28px_70px_-20px_rgba(34,85,238,0.45)]'
                      : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span
                        className={`font-mono text-xs font-bold tracking-widest ${
                          isPopular ? 'text-sky-300' : 'text-[#2255EE]'
                        }`}
                      >
                        {tier.code}
                      </span>
                      {isPopular && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-gradient-brand text-white">
                          <Sparkles className="w-3 h-3" />
                          Most Popular
                        </span>
                      )}
                    </div>

                    <h3 className={`text-2xl font-bold ${isPopular ? 'text-white' : 'text-brand-navy'}`}>
                      {tier.name}
                    </h3>
                    <p
                      className={`text-sm mt-2 leading-relaxed min-h-[44px] ${
                        isPopular ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {tier.tagline}
                    </p>

                    <div
                      className={`my-6 pb-6 border-b ${
                        isPopular ? 'border-white/10' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-baseline gap-1.5">
                        <span
                          className={`text-4xl font-extrabold ${
                            isPopular ? 'text-white' : 'text-brand-navy'
                          }`}
                        >
                          ${price}
                        </span>
                        <span className={isPopular ? 'text-sm text-slate-300' : 'text-sm text-slate-500'}>
                          / month
                        </span>
                      </div>
                      <p
                        className={`text-xs font-mono mt-1 ${
                          isPopular ? 'text-sky-200/80' : 'text-slate-500'
                        }`}
                      >
                        {annual
                          ? `Billed $${tier.priceAnnual} annually • Custom INR plans available`
                          : 'Billed monthly • Custom INR institutional quotes available'}
                      </p>
                    </div>

                    <div className="space-y-2 mb-6">
                      <p
                        className={`text-xs font-bold uppercase tracking-wider ${
                          isPopular ? 'text-sky-300' : 'text-slate-500'
                        }`}
                      >
                        Quotas Included
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {tier.quotas.map((q) => (
                          <div
                            key={q}
                            className={`text-xs font-medium rounded-lg px-2.5 py-2 border ${
                              isPopular
                                ? 'text-slate-100 bg-white/5 border-white/10'
                                : 'text-brand-navy bg-slate-50 border-slate-200'
                            }`}
                          >
                            {q}
                          </div>
                        ))}
                      </div>
                    </div>

                    <ul className="space-y-2.5 mb-8">
                      {tier.features.map((feat) => (
                        <li
                          key={feat}
                          className={`flex items-start gap-2.5 text-sm ${
                            isPopular ? 'text-slate-200' : 'text-slate-700'
                          }`}
                        >
                          <Check className="w-4 h-4 text-[#0088FF] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/contact"
                    onClick={(e) => {
                      const el = document.querySelector('#contact');
                      if (el) {
                        e.preventDefault();
                        scrollTo('#contact');
                      }
                    }}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition ${
                      isPopular
                        ? 'bg-gradient-brand text-white shadow-lg shadow-blue-500/30 hover:brightness-110'
                        : 'border border-slate-300 bg-white text-brand-navy hover:border-[#2255EE] hover:text-[#2255EE]'
                    }`}
                  >
                    <span>Get Started with {tier.code}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </GlassCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
