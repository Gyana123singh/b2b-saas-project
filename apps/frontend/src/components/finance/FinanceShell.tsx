'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  CreditCard,
  FileSpreadsheet,
  Landmark,
  Layers,
  Lock,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { formatMoney, IndustryType } from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { useFinanceStore } from '@/store/finance-store';

export type FinanceRolePerspective =
  | 'OWNER_TRUSTEE'
  | 'PRINCIPAL'
  | 'ACCOUNTANT'
  | 'FEE_CLERK'
  | 'WARDEN'
  | 'DEPT_HEAD';

export const FINANCE_NAV_LINKS = [
  { href: '/finance-portal', label: 'Command Center', icon: BarChart3, badge: 'A' },
  { href: '/finance/accounts', label: 'Student Ledgers & Collect', icon: Users, badge: 'B/C' },
  { href: '/fees', label: 'Fee Plans & Invoices', icon: CreditCard, badge: 'B' },
  { href: '/finance/receivables', label: 'Receivables & Ageing', icon: TrendingUp, badge: 'E' },
  { href: '/finance/residential', label: 'Hostel, Mess & Deposits', icon: Building2, badge: 'RC' },
  { href: '/finance/payables', label: 'Expenses, POs & Payroll', icon: Briefcase, badge: 'F/G/H' },
  { href: '/finance/transactions', label: 'Accounting, Recon & Reports', icon: Landmark, badge: 'D/I/J/K' },
];

export function useFinanceContext() {
  const { activeTenant, activeMembership, previewRoleId } = useAuthStore();
  const isResidentialCollege =
    (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;
  const currency = isResidentialCollege
    ? 'INR'
    : ((activeTenant?.currency as 'INR' | 'USD' | 'EUR' | 'GBP') || 'USD');
  const institutionName =
    activeTenant?.name ||
    (isResidentialCollege ? 'Nalanda Residential College & Campus' : 'Beacon Academy & Institute');
  const actorName = `${activeMembership?.title || 'College Bursar'}`;
  const fmt = (amount: number) => formatMoney(amount, currency);

  return {
    activeTenant,
    activeMembership,
    previewRoleId,
    isResidentialCollege,
    currency,
    institutionName,
    actorName,
    fmt,
  };
}

export function FinanceShell({
  title,
  subtitle,
  activeSectionLabel,
  rolePerspective,
  onRolePerspectiveChange,
  quickAction,
  children,
}: {
  title: string;
  subtitle: string;
  activeSectionLabel?: string;
  rolePerspective?: FinanceRolePerspective;
  onRolePerspectiveChange?: (role: FinanceRolePerspective) => void;
  quickAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { isResidentialCollege, currency, institutionName, fmt } = useFinanceContext();
  const {
    accounts,
    invoices,
    payments,
    vendors,
    expenseBills,
    purchaseOrders,
    journals,
    refunds,
    syncCrossModuleData,
  } = useFinanceStore();

  const [globalQuery, setGlobalQuery] = useState('');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Global unified search across Students, Invoices, Receipts, Vendors, Bills, POs, Journals, Refunds
  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: { id: string; kind: string; title: string; sub: string; href: string }[] = [];

    accounts
      .filter((a) => a.studentName.toLowerCase().includes(q) || a.rollNo.toLowerCase().includes(q) || a.admissionNo.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((a) =>
        hits.push({
          id: a.id,
          kind: 'STUDENT',
          title: `${a.studentName} (${a.rollNo})`,
          sub: `Out: ${fmt(a.totalOutstanding)} • ${a.stream}`,
          href: `/finance/accounts?student=${encodeURIComponent(a.studentId)}`,
        })
      );

    payments
      .filter((p) => p.receiptNo.toLowerCase().includes(q) || p.referenceNo.toLowerCase().includes(q) || p.studentName.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((p) =>
        hits.push({
          id: p.id,
          kind: 'RECEIPT',
          title: `${p.receiptNo} — ${p.studentName}`,
          sub: `${fmt(p.amount)} • ${p.mode} • ${p.status}`,
          href: `/finance/accounts?student=${encodeURIComponent(p.studentId)}`,
        })
      );

    invoices
      .filter((i) => i.invoiceNo.toLowerCase().includes(q) || i.studentName.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((i) =>
        hits.push({
          id: i.id,
          kind: 'INVOICE',
          title: `${i.invoiceNo} — ${i.studentName}`,
          sub: `Bal: ${fmt(i.balanceAmount)} • Due ${i.dueDate}`,
          href: '/fees',
        })
      );

    vendors
      .filter((v) => v.name.toLowerCase().includes(q) || v.vendorCode.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((v) =>
        hits.push({
          id: v.id,
          kind: 'VENDOR',
          title: `${v.name} (${v.vendorCode})`,
          sub: `AP Bal: ${fmt(v.outstandingPayable)}`,
          href: '/finance/payables',
        })
      );

    expenseBills
      .filter((b) => b.billNumber.toLowerCase().includes(q) || b.title.toLowerCase().includes(q) || b.vendorInvoiceNo.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((b) =>
        hits.push({
          id: b.id,
          kind: 'EXPENSE BILL',
          title: `${b.billNumber} — ${b.title}`,
          sub: `${fmt(b.netPayable)} • ${b.status}`,
          href: '/finance/payables',
        })
      );

    purchaseOrders
      .filter((po) => po.poNumber.toLowerCase().includes(q) || po.vendorName.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((po) =>
        hits.push({
          id: po.id,
          kind: 'PO',
          title: `${po.poNumber} — ${po.vendorName}`,
          sub: `${fmt(po.totalAmount)} • ${po.status}`,
          href: '/finance/payables',
        })
      );

    journals
      .filter((j) => j.voucherNo.toLowerCase().includes(q) || j.narration.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((j) =>
        hits.push({
          id: j.id,
          kind: 'VOUCHER',
          title: `${j.voucherNo} (${j.voucherType})`,
          sub: `${j.narration} • ${fmt(j.totalDebit)}`,
          href: '/finance/transactions',
        })
      );

    refunds
      .filter((r) => r.voucherNo.toLowerCase().includes(q) || r.studentName.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((r) =>
        hits.push({
          id: r.id,
          kind: 'REFUND',
          title: `${r.voucherNo} — ${r.studentName}`,
          sub: `Net: ${fmt(r.netRefundAmount)} • ${r.status}`,
          href: '/finance/accounts',
        })
      );

    return hits.slice(0, 10);
  }, [globalQuery, accounts, payments, invoices, vendors, expenseBills, purchaseOrders, journals, refunds, fmt]);

  const handleSync = () => {
    const res = syncCrossModuleData();
    setSyncMessage(
      `Synced: ${res.admissionsSynced} admission receipts, ${res.complaintsSynced} warden bills, ${res.messRebatesFound} mess rebates.`
    );
    setTimeout(() => setSyncMessage(null), 5000);
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* INSTITUTIONAL FINANCE HEADER */}
      <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                isResidentialCollege
                  ? 'bg-teal-50 border-teal-200 text-teal-700'
                  : 'bg-indigo-50 border-indigo-200 text-indigo-700'
              }`}
            >
              <Landmark className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-ink-primary tracking-tight">{title}</h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    isResidentialCollege
                      ? 'bg-teal-50 text-teal-800 border-teal-200'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}
                >
                  {institutionName}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-surface-subtle text-ink-primary border border-line">
                  {currency} {currency === 'INR' ? '₹' : '$'}
                </span>
                {activeSectionLabel && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-surface-subtle text-ink-muted border border-line">
                    {activeSectionLabel}
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-secondary mt-1">{subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onRolePerspectiveChange && rolePerspective && (
              <select
                aria-label="Finance workspace perspective"
                value={rolePerspective}
                onChange={(e) => onRolePerspectiveChange(e.target.value as FinanceRolePerspective)}
                className="px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-semibold text-ink-primary focus:outline-none focus:border-teal-600"
              >
                <option value="ACCOUNTANT">Bursar / Accountant (Full)</option>
                <option value="OWNER_TRUSTEE">Owner / Trustee View</option>
                <option value="PRINCIPAL">Principal Approvals View</option>
                <option value="FEE_CLERK">Counter Clerk (Shift Restricted)</option>
                <option value="WARDEN">Hostel Warden (Ops & Bills)</option>
                <option value="DEPT_HEAD">Department Head (Budget & PR)</option>
              </select>
            )}

            {isResidentialCollege && (
              <button
                onClick={handleSync}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-xs font-semibold transition"
                title="Sync Admissions payments, Warden complaint expenses & Mess leave rebates"
              >
                <RefreshCw className="w-3.5 h-3.5 text-teal-700" />
                <span>Sync ERP Modules</span>
              </button>
            )}

            {quickAction}
          </div>
        </div>

        {syncMessage && (
          <div className="px-3.5 py-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium">
            {syncMessage}
          </div>
        )}

        {/* GLOBAL SEARCH + UNIFIED FINANCE SUB-NAVIGATION */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-3 border-t border-line">
          <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0">
            {FINANCE_NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? isResidentialCollege
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'bg-slate-900 text-white shadow-xs'
                      : 'bg-surface-subtle text-ink-secondary hover:text-ink-primary hover:bg-line-soft/60 border border-line/60'
                  }`}
                >
                  <item.icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Global Cross-Module Finance Search */}
          <div className="relative w-full xl:w-80 shrink-0">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
            <input
              type="text"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Search student, receipt, invoice, vendor, PO, JV..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs text-ink-primary focus:outline-none focus:border-teal-600"
            />
            {searchResults.length > 0 && (
              <div className="absolute right-0 left-0 top-10 z-40 bg-surface-card border border-line rounded-2xl shadow-2xl p-2 max-h-80 overflow-y-auto space-y-1">
                {searchResults.map((hit) => (
                  <Link
                    key={`${hit.kind}-${hit.id}`}
                    href={hit.href}
                    onClick={() => setGlobalQuery('')}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-surface-subtle text-xs transition"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-ink-primary truncate">{hit.title}</div>
                      <div className="text-[10px] text-ink-muted truncate">{hit.sub}</div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-surface-subtle border border-line text-[9px] font-mono font-bold text-ink-secondary shrink-0">
                      {hit.kind}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {children}
    </div>
  );
}
