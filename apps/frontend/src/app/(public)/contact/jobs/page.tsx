'use client';

import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { JobsMarketplaceShell, useJobsLanguage } from '@/components/jobs/JobsMarketplaceShell';

export default function ContactBarinaJobsPage() {
  const { lang, setLang } = useJobsLanguage();
  return (
    <JobsMarketplaceShell lang={lang} onLangChange={setLang}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 space-y-5">
          <h1 className="text-2xl font-extrabold text-slate-900">Contact Barina Jobs &amp; Trust Support</h1>
          <p className="text-sm text-slate-600">
            Reach out for employer verification support, marketplace moderation assistance, or regional hiring partnerships across Berhampur, Ganjam &amp; Odisha.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <Mail className="w-4 h-4 text-indigo-600" />
              <div className="font-bold text-slate-900">Email</div>
              <div className="text-slate-600">contact.barinatech@gmail.com</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <Phone className="w-4 h-4 text-indigo-600" />
              <div className="font-bold text-slate-900">Helpline / WhatsApp</div>
              <div className="text-slate-600">+91 63703 62109</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <MapPin className="w-4 h-4 text-indigo-600" />
              <div className="font-bold text-slate-900">Office</div>
              <div className="text-slate-600">Niladri Vihar, Sector-5, Lane-3, Bhubaneswar / Berhampur Desk, Odisha</div>
            </div>
          </div>
        </div>
      </div>
    </JobsMarketplaceShell>
  );
}
