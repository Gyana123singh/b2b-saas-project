'use client';

import React from 'react';
import {
  CustomBrandFieldScope,
  formatOrganizationAddress,
  ITenant,
} from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { resolveTenantBranding, getContrastTextColor } from '@/lib/white-label';
import { CustomVisibleFieldsBar } from './CustomVisibleFieldsBar';
import { Building2, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';

export function TenantLetterhead({
  tenant,
  documentTitle,
  documentSubtitle,
  referenceNumber,
  scope = 'receipt',
  compact = false,
}: {
  tenant?: ITenant | null;
  documentTitle: string;
  documentSubtitle?: string;
  referenceNumber?: string;
  scope?: CustomBrandFieldScope;
  compact?: boolean;
}) {
  const storeTenant = useAuthStore((s) => s.activeTenant);
  const activeTenant = tenant !== undefined ? tenant : storeTenant;
  const branding = resolveTenantBranding(activeTenant);
  const org = activeTenant?.organizationProfile;

  const legalName = org?.legalName || branding.legalName || activeTenant?.name || branding.appName;
  const fullAddress =
    formatOrganizationAddress(org?.address) || branding.addressSummary || '';
  const contactEmail = org?.officialEmail || branding.supportEmail;
  const contactPhone = org?.supportPhone || branding.supportPhone;
  const regCode = org?.registrationCode || activeTenant?.taxIdentifier;
  const affCode = org?.affiliationCode;
  const contrastText = getContrastTextColor(branding.primaryColor);

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white overflow-hidden ${
        compact ? 'p-3.5' : 'p-5'
      }`}
    >
      <div
        style={{ borderBottomColor: branding.primaryColor }}
        className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3.5 border-b-2"
      >
        <div className="flex items-start gap-3">
          <div
            style={{ backgroundColor: branding.primaryColor, color: contrastText }}
            className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-base overflow-hidden shrink-0 shadow-xs"
          >
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt={legalName} className="w-full h-full object-cover" />
            ) : (
              legalName.slice(0, 1).toUpperCase()
            )}
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                {legalName}
              </h3>
              {branding.domainVerified && branding.customDomain && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-2.5 h-2.5" />
                  {branding.customDomain}
                </span>
              )}
            </div>
            {fullAddress && (
              <p className="text-[11px] text-slate-600 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{fullAddress}</span>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
              {contactEmail && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" />
                  {contactEmail}
                </span>
              )}
              {contactPhone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {contactPhone}
                </span>
              )}
              {regCode && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-600">
                  <Building2 className="w-3 h-3 text-slate-400" />
                  Reg: {regCode}
                </span>
              )}
              {affCode && <span className="font-mono text-[10px] text-slate-600">Aff: {affCode}</span>}
            </div>
          </div>
        </div>

        <div className="sm:text-right shrink-0">
          <div
            style={{ color: branding.primaryColor }}
            className="text-xs font-extrabold uppercase tracking-wider"
          >
            {documentTitle}
          </div>
          {documentSubtitle && (
            <div className="text-[11px] text-slate-500 mt-0.5">{documentSubtitle}</div>
          )}
          {referenceNumber && (
            <div className="inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px] font-bold text-slate-800">
              {referenceNumber}
            </div>
          )}
        </div>
      </div>

      <CustomVisibleFieldsBar scope={scope} tenant={activeTenant} compact className="mt-3" />

      {!compact && org?.signatoryName && (
        <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
          <span>Issued by: {branding.appName}</span>
          <span>
            Authorized Signatory: <strong className="text-slate-700">{org.signatoryName}</strong>
            {org.signatoryTitle ? ` (${org.signatoryTitle})` : ''}
          </span>
        </div>
      )}
    </div>
  );
}
