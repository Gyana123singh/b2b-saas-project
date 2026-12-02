'use client';

import React, { useState } from 'react';
import {
  Building2,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  XCircle,
  DollarSign,
  Search,
  Filter,
  Eye,
  Sliders,
  Percent,
} from 'lucide-react';

interface Vendor {
  id: string;
  businessName: string;
  vendorCode: string;
  industry: string;
  kycStatus: 'VERIFIED' | 'PENDING_REVIEW' | 'REJECTED';
  commissionRate: number; // e.g. 10%
  totalGMV: number;
  pendingPayout: number;
  rating: number;
  status: 'ACTIVE' | 'SUSPENDED';
}

const INITIAL_VENDORS: Vendor[] = [
  {
    id: 'VND-001',
    businessName: 'Apex Commercial Supplies Ltd',
    vendorCode: 'VND-APX',
    industry: 'Real Estate & Construction',
    kycStatus: 'VERIFIED',
    commissionRate: 8.5,
    totalGMV: 485000,
    pendingPayout: 32400,
    rating: 4.9,
    status: 'ACTIVE',
  },
  {
    id: 'VND-002',
    businessName: 'Sunrise Wholesale Distro Corp',
    vendorCode: 'VND-SNR',
    industry: 'Retail & Wholesale FMCG',
    kycStatus: 'VERIFIED',
    commissionRate: 12.0,
    totalGMV: 720000,
    pendingPayout: 58900,
    rating: 4.8,
    status: 'ACTIVE',
  },
  {
    id: 'VND-003',
    businessName: 'MedTech Pharma Wholesale',
    vendorCode: 'VND-MTP',
    industry: 'Healthcare & Clinical Supplies',
    kycStatus: 'PENDING_REVIEW',
    commissionRate: 10.0,
    totalGMV: 140000,
    pendingPayout: 12000,
    rating: 4.6,
    status: 'ACTIVE',
  },
  {
    id: 'VND-004',
    businessName: 'Omni Kitchen & Hospitality Equip',
    vendorCode: 'VND-OKH',
    industry: 'Hospitality & Commercial Dining',
    kycStatus: 'VERIFIED',
    commissionRate: 15.0,
    totalGMV: 290000,
    pendingPayout: 21500,
    rating: 4.7,
    status: 'SUSPENDED',
  },
];

export default function SuperAdminVendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>(INITIAL_VENDORS);
  const [search, setSearch] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);

  const filtered = vendors.filter(
    (v) =>
      v.businessName.toLowerCase().includes(search.toLowerCase()) ||
      v.vendorCode.toLowerCase().includes(search.toLowerCase())
  );

  const toggleStatus = (id: string) => {
    setVendors((prev) =>
      prev.map((v) =>
        v.id === id
          ? { ...v, status: v.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' }
          : v
      )
    );
  };

  const approveKyc = (id: string) => {
    setVendors((prev) =>
      prev.map((v) => (v.id === id ? { ...v, kycStatus: 'VERIFIED' } : v))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
            <Building2 className="w-6 h-6 text-blue-400" />
            <span>Multi-Vendor B2B Governance</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Vendor onboarding, enterprise KYC verifications, platform take-rate commissions, and escrow settlements.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vendor or code..."
              className="pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl">
          <span className="text-[11px] font-bold uppercase text-slate-400">Total B2B Vendors</span>
          <p className="text-3xl font-extrabold text-white mt-1">{vendors.length}</p>
          <span className="text-xs text-emerald-400 font-mono">100% Data Isolated</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl">
          <span className="text-[11px] font-bold uppercase text-slate-400">Cumulative GMV</span>
          <p className="text-3xl font-extrabold text-white mt-1">$1.63M</p>
          <span className="text-xs text-blue-400 font-mono">Gross Volume Across Vendors</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl">
          <span className="text-[11px] font-bold uppercase text-slate-400">Platform Commission Take</span>
          <p className="text-3xl font-extrabold text-emerald-400 mt-1">$178,250</p>
          <span className="text-xs text-slate-400 font-mono">Avg 10.9% Take Rate</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl">
          <span className="text-[11px] font-bold uppercase text-slate-400">Pending Escrow Payouts</span>
          <p className="text-3xl font-extrabold text-amber-400 mt-1">$124,800</p>
          <span className="text-xs text-amber-400 font-mono">Ready for Batch Disbursement</span>
        </div>
      </div>

      {/* Vendors Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-white text-xs">Registered B2B Vendors Directory</h3>
          <span className="text-xs text-slate-500 font-mono">Multi-Tenant Vault</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm text-slate-300">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-xs uppercase font-semibold text-slate-400">
                <th className="py-3 px-6">Vendor Name & Code</th>
                <th className="py-3 px-6">Industry</th>
                <th className="py-3 px-6">KYC Status</th>
                <th className="py-3 px-6">Commission %</th>
                <th className="py-3 px-6">Total GMV</th>
                <th className="py-3 px-6">Pending Payout</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((v) => (
                <tr key={v.id} className="hover:bg-slate-800/30 transition">
                  <td className="py-4 px-6">
                    <div className="font-bold text-white text-xs">{v.businessName}</div>
                    <div className="text-[10px] text-blue-400 font-mono">{v.vendorCode}</div>
                  </td>
                  <td className="py-4 px-6 text-xs text-slate-400">{v.industry}</td>
                  <td className="py-4 px-6">
                    {v.kycStatus === 'VERIFIED' ? (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Verified KYC</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => approveKyc(v.id)}
                        className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition"
                      >
                        <AlertCircle className="w-3 h-3" />
                        <span>Review & Approve</span>
                      </button>
                    )}
                  </td>
                  <td className="py-4 px-6 font-mono text-xs font-bold text-white">
                    {v.commissionRate}%
                  </td>
                  <td className="py-4 px-6 font-extrabold text-white">
                    ${v.totalGMV.toLocaleString()}
                  </td>
                  <td className="py-4 px-6 font-mono text-xs font-bold text-amber-400">
                    ${v.pendingPayout.toLocaleString()}
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        v.status === 'ACTIVE'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {v.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => toggleStatus(v.id)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl transition ${
                        v.status === 'ACTIVE'
                          ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      }`}
                    >
                      {v.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
