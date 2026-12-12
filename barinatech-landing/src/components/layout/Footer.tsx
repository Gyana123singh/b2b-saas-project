'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUp, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { COMPANY_INFO } from '@/data/platform-data';
import { useSmoothScroll } from './SmoothScrollProvider';

export function Footer() {
  const { scrollTo } = useSmoothScroll();

  return (
    <footer className="relative border-t border-[#2255EE]/25 bg-brand-navy text-white pt-20 pb-12 overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-brand" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-white/10">
          {/* Brand Column with White Logo Lockup */}
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-block rounded-2xl bg-white px-4 py-2.5 shadow-lg">
              <div className="relative h-14 w-48">
                <Image
                  src={COMPANY_INFO.logoPath}
                  alt="BarinaTech Logo"
                  fill
                  sizes="192px"
                  className="object-contain object-left"
                />
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              Software, SaaS &amp; Digital Solutions from Bhubaneswar, Odisha. Engineering custom
              websites &amp; web applications, native-grade iOS/Android mobile apps, and{' '}
              <strong className="text-white">BusinessOS</strong> — one unified multi-industry SaaS
              platform.
            </p>

            <div className="space-y-2.5 text-sm text-slate-200">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#0088FF] shrink-0 mt-0.5" />
                <span>{COMPANY_INFO.address.full}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <a href={COMPANY_INFO.phoneHref} className="hover:text-sky-300 transition-colors font-mono">
                  {COMPANY_INFO.phoneDisplay}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#0088FF] shrink-0" />
                <a href={`mailto:${COMPANY_INFO.email}`} className="hover:text-sky-300 transition-colors">
                  {COMPANY_INFO.email}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-[#7C3AED] shrink-0" />
                <a
                  href={COMPANY_INFO.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-sky-300 transition-colors font-mono"
                >
                  {COMPANY_INFO.domain}
                </a>
              </div>
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300">Company</h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link href="/services" className="hover:text-white transition-colors">Services</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About BarinaTech</Link></li>
              <li><Link href="/blog" className="hover:text-white transition-colors">Engineering Blog</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300">Platform &amp; Services</h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><Link href="/services" className="hover:text-white transition-colors">Website &amp; Web Applications</Link></li>
              <li><Link href="/services" className="hover:text-white transition-colors">iOS &amp; Android Mobile Apps</Link></li>
              <li><Link href="/industries" className="hover:text-white transition-colors">BusinessOS (7 Verticals)</Link></li>
              <li><Link href="/modules" className="hover:text-white transition-colors">Flagship SaaS Modules</Link></li>
              <li><Link href="/architecture" className="hover:text-white transition-colors">Cloud &amp; Tenant Architecture</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300">Direct Desk</h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><Link href="/contact" className="hover:text-white transition-colors">Book Strategy Call</Link></li>
              <li><Link href="/#pricing" className="hover:text-white transition-colors">SaaS Pricing</Link></li>
              <li><a href={COMPANY_INFO.phoneHref} className="hover:text-white transition-colors">Call +91 63703 62109</a></li>
              <li><a href={COMPANY_INFO.whatsappHref} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">WhatsApp Support</a></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {COMPANY_INFO.name} ({COMPANY_INFO.domain}) —{' '}
            {COMPANY_INFO.brandSubtitle}. Bhubaneswar, Odisha.
          </p>
          <button
            type="button"
            onClick={() => scrollTo(0)}
            className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors px-3.5 py-1.5 rounded-lg border border-white/15 hover:border-sky-400/50"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
