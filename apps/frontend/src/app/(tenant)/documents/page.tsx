'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Search,
  Filter,
  Plus,
  Download,
  Share2,
  CheckCircle2,
  Clock,
  Lock,
  Building2,
  FileCheck,
  MoreVertical,
  X,
  UploadCloud,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export interface IDocumentItem {
  id: string;
  name: string;
  category: 'Contract' | 'Proposal' | 'Compliance' | 'Invoice' | 'Blueprint';
  relatedEntity: string;
  size: string;
  uploadedAt: string;
  status: 'EXECUTED' | 'AWAITING_SIGNATURE' | 'DRAFT';
  signees: string[];
}

const INITIAL_DOCS: IDocumentItem[] = [
  {
    id: 'doc-1',
    name: 'Industrial_Warehouse_Lease_Agreement_VanceCorp.pdf',
    category: 'Contract',
    relatedEntity: 'Vance Refrigeration Corp',
    size: '4.8 MB',
    uploadedAt: 'June 15, 2026',
    status: 'EXECUTED',
    signees: ['Marcus Vance', 'Alex Chen'],
  },
  {
    id: 'doc-2',
    name: 'EcoPark_Suites_Architectural_Proposal_Deck_v3.pdf',
    category: 'Proposal',
    relatedEntity: 'Good Place Sustainable Living',
    size: '12.4 MB',
    uploadedAt: 'June 14, 2026',
    status: 'AWAITING_SIGNATURE',
    signees: ['Eleanor Shellstrop'],
  },
  {
    id: 'doc-3',
    name: 'CareWell_Medical_Gas_Pipeline_Compliance_Certificate.pdf',
    category: 'Compliance',
    relatedEntity: 'CareWell Polyclinic Network',
    size: '2.1 MB',
    uploadedAt: 'June 12, 2026',
    status: 'EXECUTED',
    signees: ['Dr. Sarah Smith', 'Chief Inspector'],
  },
  {
    id: 'doc-4',
    name: 'Commercial_Kitchen_Lease_Final_FreshBite.pdf',
    category: 'Contract',
    relatedEntity: 'FreshBite Cloud Kitchens',
    size: '3.6 MB',
    uploadedAt: 'June 01, 2026',
    status: 'EXECUTED',
    signees: ['Tanya Morales', 'Alex Chen'],
  },
  {
    id: 'doc-5',
    name: 'Skyline_Tower_Floors_28_30_Floorplan_Blueprint.dwg',
    category: 'Blueprint',
    relatedEntity: 'Apex Horizon Ventures',
    size: '48.2 MB',
    uploadedAt: 'May 28, 2026',
    status: 'DRAFT',
    signees: [],
  },
];

export default function DocumentsPage() {
  const { activeTenant } = useAuthStore();
  const [docs, setDocs] = useState<IDocumentItem[]>(INITIAL_DOCS);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const filteredDocs = docs.filter((d) => {
    const matchSearch =
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.relatedEntity.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat = categoryFilter === 'ALL' || d.category === categoryFilter;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Document Vault & E-Sign</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              Encrypted Storage
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Enterprise lease agreements, site blueprints, proposals, and executed contracts.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition">
          <UploadCloud className="w-3.5 h-3.5" />
          <span>Upload Document</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {['ALL', 'Contract', 'Proposal', 'Compliance', 'Blueprint'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                categoryFilter === cat
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-surface-subtle text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {cat === 'ALL' ? 'All Files' : cat}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search document name, company..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Documents Table */}
      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Document Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Associated Entity</th>
                <th className="py-3 px-4">File Size</th>
                <th className="py-3 px-4">Execution Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-surface-subtle/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-primary flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-semibold text-ink-primary hover:text-primary cursor-pointer transition block">
                          {doc.name}
                        </span>
                        <span className="text-[11px] text-ink-muted">Uploaded on {doc.uploadedAt}</span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 font-medium text-ink-secondary">{doc.category}</td>

                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1.5 text-ink-primary font-medium">
                      <Building2 className="w-3.5 h-3.5 text-ink-muted" />
                      <span>{doc.relatedEntity}</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-ink-muted">{doc.size}</td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        doc.status === 'EXECUTED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : doc.status === 'AWAITING_SIGNATURE'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {doc.status === 'EXECUTED' && <CheckCircle2 className="w-3 h-3" />}
                      {doc.status === 'AWAITING_SIGNATURE' && <Clock className="w-3 h-3" />}
                      {doc.status.replace('_', ' ')}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        title="Download File"
                        className="p-1.5 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-secondary hover:text-primary transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        title="Share Secure Link"
                        className="p-1.5 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-secondary hover:text-primary transition"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
