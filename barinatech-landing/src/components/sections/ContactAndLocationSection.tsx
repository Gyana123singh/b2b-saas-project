'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Loader2,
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

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.barinatech.online/api/v1';

interface CapturedReceipt {
  id: string;
  leadCode: string;
  fullName: string;
  createdAtIst: string;
}

export function ContactAndLocationSection() {
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [receipt, setReceipt] = useState<CapturedReceipt | null>(null);
  const [formState, setFormState] = useState({
    fullName: '',
    organization: '',
    phone: '',
    email: '',
    serviceType: SERVICE_OPTIONS[0],
    industry: INDUSTRY_VERTICALS[0].name,
    message: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!formState.fullName.trim() || !formState.phone.trim()) {
      setSubmitError('Please enter your Full Name and Phone / WhatsApp number.');
      return;
    }

    setSubmitting(true);
    try {
      const urlParams =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const payload = {
        fullName: formState.fullName.trim(),
        organizationName: formState.organization.trim() || undefined,
        phone: formState.phone.trim(),
        email: formState.email.trim() || undefined,
        buildTarget: formState.serviceType,
        industryVertical: formState.industry,
        projectScope: formState.message.trim() || undefined,
        sourceDomain:
          typeof window !== 'undefined' && window.location.hostname
            ? window.location.hostname
            : COMPANY_INFO.domain,
        sourcePageUrl: typeof window !== 'undefined' ? window.location.href : COMPANY_INFO.websiteUrl,
        referrerUrl: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
        utmSource: urlParams?.get('utm_source') || undefined,
        utmMedium: urlParams?.get('utm_medium') || undefined,
        utmCampaign: urlParams?.get('utm_campaign') || undefined,
        integrationMode: 'BARINA_LANDING',
      };

      const widget = typeof window !== 'undefined' ? (window as any).BarinaLeads : null;
      let result: CapturedReceipt;

      if (widget && typeof widget.capture === 'function') {
        result = await widget.capture(payload);
      } else {
        const res = await fetch(`${API_BASE_URL}/leads/public/capture`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json?.success) {
          throw new Error(json?.error?.message || 'Unable to submit request right now.');
        }
        result = json.data as CapturedReceipt;
      }

      setReceipt(result);
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to connect to BarinaTech CRM. Please call or WhatsApp us.');
    } finally {
      setSubmitting(false);
    }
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

          {/* Interactive Real-Time CRM Walkthrough Request Form */}
          <Reveal delay={0.1} className="lg:col-span-7">
            <GlassCard variant="light" className="h-full p-8">
              {receipt ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-10 space-y-4">
                  <div className="h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-xs font-mono font-bold text-indigo-700">
                    Live Reference: {receipt.leadCode}
                  </div>
                  <h3 className="text-2xl font-bold text-brand-navy">
                    Inquiry Delivered in Real Time
                  </h3>
                  <p className="text-sm text-slate-600 max-w-md leading-relaxed">
                    Thank you, <span className="text-brand-navy font-semibold">{receipt.fullName}</span>.
                    Your inquiry for{' '}
                    <span className="text-[#2255EE] font-semibold">{formState.serviceType}</span>{' '}
                    has been synced to our BarinaTech team ({receipt.createdAtIst}). For urgent queries, reach us at{' '}
                    <a href={COMPANY_INFO.phoneHref} className="underline font-mono text-brand-navy font-semibold">
                      {COMPANY_INFO.phoneDisplay}
                    </a>
                    .
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <a
                      href={`${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(
                        `Hi BarinaTech, I just submitted inquiry ${receipt.leadCode} for ${formState.serviceType} (${formState.organization || formState.fullName}).`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Fast-Track on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setReceipt(null);
                        setFormState({
                          fullName: '',
                          organization: '',
                          phone: '',
                          email: '',
                          serviceType: SERVICE_OPTIONS[0],
                          industry: INDUSTRY_VERTICALS[0].name,
                          message: '',
                        });
                      }}
                      className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-brand-navy hover:bg-slate-50"
                    >
                      Submit Another Request
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-brand-navy">
                      Book a Tailored Product Demo or Project Quote
                    </h3>
                    <p className="text-sm text-slate-600 mt-1">
                      Choose Website Apps, Mobile Apps, or BusinessOS Unified SaaS—our team receives your request live.
                    </p>
                  </div>

                  {submitError && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{submitError}</span>
                    </div>
                  )}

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
                        Email Address <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="email"
                        value={formState.email}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, email: e.target.value }))
                        }
                        placeholder="you@company.com"
                        className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-brand-navy placeholder:text-slate-400 focus:outline-none focus:border-[#2255EE] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-brand py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 hover:brightness-110 disabled:opacity-60 transition"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting Real-Time Inquiry...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Request Live Demo &amp; Proposal</span>
                      </>
                    )}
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
