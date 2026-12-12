'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
} from 'lucide-react';
import { COMPANY_INFO, INDUSTRY_VERTICALS } from '@/data/platform-data';
import { GlassCard, SectionHeader } from '@/components/ui/Primitives';
import { Reveal } from '@/components/ui/MotionPrimitives';

const SERVICE_OPTIONS = [
  'One Unified SaaS Platform (BusinessOS)',
  'Custom Website & Web Application',
  'Native Mobile Application (iOS & Android)',
  'Complete Web + Mobile + SaaS Bundle',
];

export function ContactAndLocationSection() {
  const [submitted, setSubmitted] = useState(false);
  const [formState, setFormState] = useState({
    fullName: '',
    organization: '',
    phone: '',
    serviceType: SERVICE_OPTIONS[0],
    industry: INDUSTRY_VERTICALS[0].name,
    message: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.fullName.trim() || !formState.phone.trim()) return;
    setSubmitted(true);
  };

  return (
    <section
      id="contact"
      className="relative py-24 lg:py-32 border-t border-slate-200 bg-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Connect with BarinaTech"
          title="Launch Your Web App, Mobile App or"
          highlight="Unified SaaS Platform."
          description="Schedule a tailored product walkthrough or project discovery call directly with our engineering & onboarding team in Chandrashekharpur, Bhubaneswar, Odisha."
          tone="brand"
          theme="light"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* BarinaTech Office Card in Midnight Navy */}
          <Reveal className="lg:col-span-5">
            <GlassCard variant="dark" className="h-full p-8 flex flex-col justify-between space-y-8">
              <div className="space-y-6">
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-sky-300">
                    Headquarters • Bhubaneswar, Odisha
                  </p>
                  <h3 className="text-2xl font-bold text-white mt-1">{COMPANY_INFO.name}</h3>
                  <p className="text-sm text-slate-300 mt-2">
                    {COMPANY_INFO.brandSubtitle} — Website Applications, Mobile Apps &amp; BusinessOS SaaS.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-[#040C1E]/60 p-4">
                    <MapPin className="w-5 h-5 text-[#0088FF] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                        Office Address
                      </p>
                      <p className="text-sm text-slate-100 mt-1 leading-relaxed">
                        {COMPANY_INFO.address.line1},
                        <br />
                        {COMPANY_INFO.address.line2}, {COMPANY_INFO.address.city},{' '}
                        {COMPANY_INFO.address.state}
                      </p>
                    </div>
                  </div>

                  <a
                    href={COMPANY_INFO.phoneHref}
                    className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-[#040C1E]/60 p-4 hover:border-[#0088FF]/50 transition"
                  >
                    <Phone className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                        Direct Phone
                      </p>
                      <p className="text-base font-mono font-bold text-white mt-0.5">
                        {COMPANY_INFO.phoneDisplay}
                      </p>
                    </div>
                  </a>

                  <a
                    href={COMPANY_INFO.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-[#040C1E]/60 p-4 hover:border-[#6D28D9]/60 transition"
                  >
                    <Globe className="w-5 h-5 text-[#0088FF] shrink-0" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                        Official Domain &amp; Email
                      </p>
                      <p className="text-sm font-mono text-white mt-0.5">
                        {COMPANY_INFO.domain} • {COMPANY_INFO.email}
                      </p>
                    </div>
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-4 border-t border-white/10">
                <a
                  href={COMPANY_INFO.whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WhatsApp Team</span>
                </a>
                <a
                  href={`mailto:${COMPANY_INFO.email}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:border-[#0088FF]/60 transition"
                >
                  <Mail className="w-4 h-4" />
                  <span>Email {COMPANY_INFO.email}</span>
                </a>
              </div>
            </GlassCard>
          </Reveal>

          {/* Interactive Walkthrough Request Form */}
          <Reveal delay={0.1} className="lg:col-span-7">
            <GlassCard variant="light" className="h-full p-8">
              {submitted ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <div className="h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl font-bold text-brand-navy">Walkthrough Request Ready</h3>
                  <p className="text-sm text-slate-600 max-w-md leading-relaxed">
                    Thank you, <span className="text-brand-navy font-semibold">{formState.fullName}</span>.
                    For immediate discussion on{' '}
                    <span className="text-[#2255EE] font-semibold">{formState.serviceType}</span>,
                    call our Bhubaneswar office directly at{' '}
                    <a href={COMPANY_INFO.phoneHref} className="underline font-mono text-brand-navy font-semibold">
                      {COMPANY_INFO.phoneDisplay}
                    </a>
                    .
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <a
                      href={`mailto:${COMPANY_INFO.email}?subject=${encodeURIComponent(
                        `BarinaTech Demo Request — ${formState.organization || formState.fullName}`,
                      )}&body=${encodeURIComponent(
                        `Name: ${formState.fullName}\nOrganization: ${formState.organization}\nPhone: ${formState.phone}\nService: ${formState.serviceType}\nIndustry: ${formState.industry}\nRequirements: ${formState.message}`,
                      )}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Send via Email Client</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-brand-navy hover:bg-slate-50"
                    >
                      Submit Another Request
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <h3 className="text-xl font-bold text-brand-navy">
                      Book a Tailored Product Demo or Project Quote
                    </h3>
                    <p className="text-sm text-slate-600 mt-1">
                      Choose Website Apps, Mobile Apps, or BusinessOS Unified SaaS—our team will
                      prepare a live walkthrough.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-brand-navy mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formState.fullName}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, fullName: e.target.value }))
                        }
                        placeholder="e.g., Rajesh Mohanty"
                        className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-brand-navy placeholder:text-slate-400 focus:outline-none focus:border-[#2255EE] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-brand-navy mb-1.5">
                        Organization / Company Name
                      </label>
                      <input
                        type="text"
                        value={formState.organization}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, organization: e.target.value }))
                        }
                        placeholder="e.g., Kalinga Residential Academy"
                        className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-brand-navy placeholder:text-slate-400 focus:outline-none focus:border-[#2255EE] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-brand-navy mb-1.5">
                        Phone / WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={formState.phone}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, phone: e.target.value }))
                        }
                        placeholder="+91 98XXXXXXXX"
                        className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-brand-navy placeholder:text-slate-400 focus:outline-none focus:border-[#2255EE] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-brand-navy mb-1.5">
                        What Would You Like to Build?
                      </label>
                      <select
                        value={formState.serviceType}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, serviceType: e.target.value }))
                        }
                        className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-brand-navy focus:outline-none focus:border-[#2255EE] focus:bg-white"
                      >
                        {SERVICE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-brand-navy mb-1.5">
                      Industry Vertical
                    </label>
                    <select
                      value={formState.industry}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, industry: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-brand-navy focus:outline-none focus:border-[#2255EE] focus:bg-white"
                    >
                      {INDUSTRY_VERTICALS.map((v) => (
                        <option key={v.id} value={v.name}>
                          {v.name}
                        </option>
                      ))}
                      <option value="Custom Enterprise White-Label">
                        Custom Enterprise / Multi-Industry White-Label
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-brand-navy mb-1.5">
                      Project Scope &amp; Modules Needed
                    </label>
                    <textarea
                      rows={3}
                      value={formState.message}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, message: e.target.value }))
                      }
                      placeholder="e.g., Custom website + iOS/Android mobile app, hostel QR gate pass, PagarBook payroll, or white-label SaaS..."
                      className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-brand-navy placeholder:text-slate-400 focus:outline-none focus:border-[#2255EE] focus:bg-white resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-brand py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 hover:brightness-110 transition"
                  >
                    <Send className="w-4 h-4" />
                    <span>Request Live Demo &amp; Proposal</span>
                  </button>
                </form>
              )}
            </GlassCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
