'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  UserCheck,
  Search,
  Filter,
  Plus,
  Table as TableIcon,
  LayoutGrid,
  Phone,
  Mail,
  Building2,
  MapPin,
  Calendar,
  DollarSign,
  MoreVertical,
  X,
  Send,
  Sparkles,
  ExternalLink,
  Clock,
  Briefcase,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export type LifecycleStage = 'LEAD' | 'CUSTOMER' | 'CHAMPION' | 'PARTNER' | 'INACTIVE';

export interface IContact {
  id: string;
  name: string;
  title: string;
  company: string;
  email: string;
  phone: string;
  location: string;
  stage: LifecycleStage;
  totalDealsValue: number;
  dealCount: number;
  lastContacted: string;
  owner: { name: string; avatar: string };
  avatarBg: string;
  notes: Array<{ id: string; author: string; text: string; date: string }>;
}

const INITIAL_CONTACTS: IContact[] = [
  {
    id: 'c-1',
    name: 'Marcus Vance',
    title: 'Chief Financial Officer',
    company: 'Vance Refrigeration Corp',
    email: 'marcus@vancerefrig.com',
    phone: '+1 (555) 019-2834',
    location: 'Chicago, IL',
    stage: 'CUSTOMER',
    totalDealsValue: 75000,
    dealCount: 1,
    lastContacted: 'Today, 10:15 AM',
    owner: { name: 'Alex Chen', avatar: 'AC' },
    avatarBg: 'bg-indigo-100 text-indigo-700',
    notes: [
      { id: 'n1', author: 'Alex Chen', text: 'Marcus signed the lease renewal agreement. Highly satisfied with facility maintenance.', date: 'Today' },
    ],
  },
  {
    id: 'c-2',
    name: 'Eleanor Shellstrop',
    title: 'Managing Director & Founder',
    company: 'Good Place Sustainable Living',
    email: 'eleanor@goodplace.io',
    phone: '+1 (555) 014-9921',
    location: 'Phoenix, AZ',
    stage: 'CHAMPION',
    totalDealsValue: 180000,
    dealCount: 2,
    lastContacted: 'Yesterday',
    owner: { name: 'Elena Rostova', avatar: 'ER' },
    avatarBg: 'bg-emerald-100 text-emerald-700',
    notes: [
      { id: 'n2', author: 'Elena Rostova', text: 'Advocating for BusinessOS adoption across their entire regional portfolio.', date: 'Yesterday' },
    ],
  },
  {
    id: 'c-3',
    name: 'Dr. Sarah Smith',
    title: 'Medical Director',
    company: 'CareWell Polyclinic Network',
    email: 'ssmith@carewellclinics.com',
    phone: '+1 (555) 017-8822',
    location: 'Boston, MA',
    stage: 'LEAD',
    totalDealsValue: 240000,
    dealCount: 1,
    lastContacted: '2 days ago',
    owner: { name: 'Elena Rostova', avatar: 'ER' },
    avatarBg: 'bg-blue-100 text-blue-700',
    notes: [
      { id: 'n3', author: 'Elena Rostova', text: 'Requested updated floorplans for the clinical surgical suite.', date: '2 days ago' },
    ],
  },
  {
    id: 'c-4',
    name: 'Julian Henderson',
    title: 'General Partner',
    company: 'Apex Horizon Ventures',
    email: 'jhenderson@horizonvc.co',
    phone: '+1 (555) 011-3390',
    location: 'San Francisco, CA',
    stage: 'PARTNER',
    totalDealsValue: 120000,
    dealCount: 1,
    lastContacted: '3 days ago',
    owner: { name: 'David Kim', avatar: 'DK' },
    avatarBg: 'bg-amber-100 text-amber-700',
    notes: [],
  },
  {
    id: 'c-5',
    name: 'Tanya Morales',
    title: 'Head of Operations',
    company: 'FreshBite Cloud Kitchens',
    email: 'tmorales@freshbite.com',
    phone: '+1 (555) 016-7788',
    location: 'Austin, TX',
    stage: 'CUSTOMER',
    totalDealsValue: 95000,
    dealCount: 1,
    lastContacted: '5 days ago',
    owner: { name: 'Alex Chen', avatar: 'AC' },
    avatarBg: 'bg-purple-100 text-purple-700',
    notes: [],
  },
  {
    id: 'c-6',
    name: 'Harrison Sterling',
    title: 'VP of Procurement',
    company: 'Global Retail Hubs Inc',
    email: 'hsterling@globalretail.com',
    phone: '+1 (555) 012-9900',
    location: 'New York, NY',
    stage: 'LEAD',
    totalDealsValue: 310000,
    dealCount: 1,
    lastContacted: '1 week ago',
    owner: { name: 'David Kim', avatar: 'DK' },
    avatarBg: 'bg-rose-100 text-rose-700',
    notes: [],
  },
];

const STAGE_CONFIG: Record<LifecycleStage, { label: string; bg: string; text: string }> = {
  LEAD: { label: 'Prospect Lead', bg: 'bg-blue-50', text: 'text-blue-700' },
  CUSTOMER: { label: 'Active Customer', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  CHAMPION: { label: 'Product Champion', bg: 'bg-purple-50', text: 'text-purple-700' },
  PARTNER: { label: 'Strategic Partner', bg: 'bg-amber-50', text: 'text-amber-700' },
  INACTIVE: { label: 'Inactive / Past', bg: 'bg-slate-100', text: 'text-slate-600' },
};

export default function ContactsPage() {
  const { activeTenant } = useAuthStore();
  const [contacts, setContacts] = useState<IContact[]>(INITIAL_CONTACTS);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [activeContact, setActiveContact] = useState<IContact | null>(null);
  const [newNote, setNewNote] = useState('');

  // Add Contact Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [formName, setFormName] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formStage, setFormStage] = useState<LifecycleStage>('LEAD');

  const filteredContacts = useMemo(() => {
    return contacts.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStage = stageFilter === 'ALL' || c.stage === stageFilter;
      return matchesSearch && matchesStage;
    });
  }, [contacts, searchQuery, stageFilter]);

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formCompany) return;

    const newC: IContact = {
      id: `c-${Date.now()}`,
      name: formName,
      title: formTitle || 'Executive',
      company: formCompany,
      email: formEmail || `${formName.toLowerCase().replace(/\s+/g, '')}@${formCompany.toLowerCase().replace(/\s+/g, '')}.com`,
      phone: formPhone || '+1 (555) 000-0000',
      location: formLocation || 'United States',
      stage: formStage,
      totalDealsValue: 0,
      dealCount: 0,
      lastContacted: 'Just added',
      owner: { name: 'Alex Chen', avatar: 'AC' },
      avatarBg: 'bg-indigo-100 text-indigo-700',
      notes: [{ id: `n-${Date.now()}`, author: 'System', text: 'Contact registered manually.', date: 'Just now' }],
    };

    setContacts([newC, ...contacts]);
    setShowAddModal(false);
    setFormName('');
    setFormTitle('');
    setFormCompany('');
    setFormEmail('');
    setFormPhone('');
    setFormLocation('');
  };

  const handleAddNote = () => {
    if (!newNote.trim() || !activeContact) return;
    const noteObj = {
      id: `n-${Date.now()}`,
      author: 'You',
      text: newNote.trim(),
      date: 'Just now',
    };
    const updated = { ...activeContact, notes: [noteObj, ...activeContact.notes] };
    setActiveContact(updated);
    setContacts((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setNewNote('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Contacts Directory</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              {filteredContacts.length} Total
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Enterprise stakeholder directory across {activeTenant?.name || 'Apex Real Estate Partners'}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex bg-surface-subtle p-1 rounded-xl border border-line">
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'table' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'grid' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Contact</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, company, job title, email..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-primary focus:bg-surface-card transition"
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="text-xs bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
          >
            <option value="ALL">All Lifecycle Stages</option>
            <option value="LEAD">Prospect Lead</option>
            <option value="CUSTOMER">Active Customer</option>
            <option value="CHAMPION">Product Champion</option>
            <option value="PARTNER">Strategic Partner</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      {/* VIEW 1: Structured Table */}
      {viewMode === 'table' && (
        <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Company & Title</th>
                  <th className="py-3 px-4">Direct Communication</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Lifecycle Stage</th>
                  <th className="py-3 px-4">Associated Deals</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredContacts.map((c) => {
                  const stageInfo = STAGE_CONFIG[c.stage];
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setActiveContact(c)}
                      className="hover:bg-surface-subtle/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${c.avatarBg}`}>
                            {c.name.split(' ').map((n) => n[0]).join('')}
                          </div>
                          <div>
                            <span className="font-semibold text-ink-primary hover:text-primary transition">{c.name}</span>
                            <div className="text-[11px] text-ink-muted">Owner: {c.owner.name}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-medium text-ink-primary">{c.company}</div>
                        <div className="text-[11px] text-ink-secondary">{c.title}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-ink-primary font-medium">{c.email}</div>
                        <div className="text-[11px] text-ink-secondary mt-0.5">{c.phone}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1 text-ink-secondary">
                          <MapPin className="w-3 h-3 text-ink-muted" />
                          <span>{c.location}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold ${stageInfo.bg} ${stageInfo.text}`}>
                          {stageInfo.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-ink-primary">${c.totalDealsValue.toLocaleString()}</div>
                        <div className="text-[11px] text-ink-muted">{c.dealCount} deal{c.dealCount === 1 ? '' : 's'}</div>
                      </td>

                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={`mailto:${c.email}`}
                            title="Send Email"
                            className="p-1.5 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-secondary hover:text-primary transition"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={`tel:${c.phone}`}
                            title="Call Contact"
                            className="p-1.5 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-secondary hover:text-emerald-600 transition"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                          <button
                            onClick={() => setActiveContact(c)}
                            className="px-2.5 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-[11px] font-semibold"
                          >
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: Grid Cards */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredContacts.map((c) => {
            const stageInfo = STAGE_CONFIG[c.stage];
            return (
              <div
                key={c.id}
                onClick={() => setActiveContact(c)}
                className="bg-surface-card p-5 rounded-2xl border border-line shadow-card hover:border-primary/50 transition cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${c.avatarBg}`}>
                        {c.name.split(' ').map((n) => n[0]).join('')}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-ink-primary hover:text-primary transition">{c.name}</h3>
                        <p className="text-xs text-ink-secondary font-medium">{c.title}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${stageInfo.bg} ${stageInfo.text}`}>
                      {stageInfo.label}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-ink-secondary">
                      <Building2 className="w-3.5 h-3.5 text-ink-muted" />
                      <span className="font-semibold text-ink-primary">{c.company}</span>
                    </div>
                    <div className="flex items-center gap-2 text-ink-secondary">
                      <Mail className="w-3.5 h-3.5 text-ink-muted" />
                      <span>{c.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-ink-secondary">
                      <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                      <span>{c.location}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[11px] text-ink-muted block">Pipeline Value</span>
                    <strong className="text-ink-primary font-bold">${c.totalDealsValue.toLocaleString()}</strong>
                  </div>
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <a
                      href={`mailto:${c.email}`}
                      className="p-1.5 rounded-lg border border-line bg-surface-subtle hover:bg-primary-soft hover:text-primary text-ink-secondary transition"
                    >
                      <Mail className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={`tel:${c.phone}`}
                      className="p-1.5 rounded-lg border border-line bg-surface-subtle hover:bg-emerald-50 hover:text-emerald-600 text-ink-secondary transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SLIDE-OVER CONTACT DRAWER */}
      {activeContact && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs" onClick={() => setActiveContact(null)} />
          <div className="relative w-full max-w-lg bg-surface-card shadow-2xl border-l border-line h-full flex flex-col justify-between z-10 animate-in slide-in-from-right duration-200">
            <div className="p-6 border-b border-line bg-surface-subtle/40">
              <div className="flex items-center justify-between mb-3">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STAGE_CONFIG[activeContact.stage].bg} ${STAGE_CONFIG[activeContact.stage].text}`}>
                  {STAGE_CONFIG[activeContact.stage].label}
                </span>
                <button onClick={() => setActiveContact(null)} className="p-1 text-ink-muted hover:text-ink-primary">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-base shrink-0 ${activeContact.avatarBg}`}>
                  {activeContact.name.split(' ').map((n) => n[0]).join('')}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-ink-primary">{activeContact.name}</h2>
                  <p className="text-xs text-ink-secondary">{activeContact.title} at {activeContact.company}</p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <a
                  href={`mailto:${activeContact.email}`}
                  className="flex-1 py-1.5 rounded-xl border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <Mail className="w-3.5 h-3.5 text-primary" />
                  <span>Send Email</span>
                </a>
                <a
                  href={`tel:${activeContact.phone}`}
                  className="flex-1 py-1.5 rounded-xl border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Call Direct</span>
                </a>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="bg-surface-subtle/60 p-4 rounded-xl border border-line space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Email</span>
                  <span className="font-semibold text-ink-primary">{activeContact.email}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Phone</span>
                  <span className="font-semibold text-ink-primary">{activeContact.phone}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Location</span>
                  <span className="font-semibold text-ink-primary">{activeContact.location}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-ink-muted">Account Owner</span>
                  <span className="font-semibold text-ink-primary">{activeContact.owner.name}</span>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">Interaction History & Notes</h3>
                <div className="space-y-2">
                  <textarea
                    rows={2}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Log contact note or call summary..."
                    className="w-full p-2.5 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={handleAddNote}
                      disabled={!newNote.trim()}
                      className="px-3 py-1 bg-primary text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                    >
                      Add Note
                    </button>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  {activeContact.notes.map((n) => (
                    <div key={n.id} className="p-3 rounded-xl border border-line bg-surface-card text-xs">
                      <div className="flex justify-between text-[11px] text-ink-secondary mb-1">
                        <span className="font-bold text-ink-primary">{n.author}</span>
                        <span>{n.date}</span>
                      </div>
                      <p className="text-ink-primary">{n.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-line bg-surface-subtle/40 flex items-center justify-between text-xs">
              <span className="text-ink-muted">Contact ID: {activeContact.id}</span>
              <button
                onClick={() => {
                  setContacts((prev) => prev.filter((c) => c.id !== activeContact.id));
                  setActiveContact(null);
                }}
                className="text-rose-600 font-semibold hover:underline"
              >
                Delete Contact
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD CONTACT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface-card rounded-2xl border border-line shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <h2 className="text-base font-bold text-ink-primary">Add New Contact</h2>
              <button onClick={() => setShowAddModal(false)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateContact} className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-secondary font-medium mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Dr. Sarah Smith"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Company / Entity *</label>
                  <input
                    type="text"
                    required
                    value={formCompany}
                    onChange={(e) => setFormCompany(e.target.value)}
                    placeholder="CareWell Polyclinic"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Job Title</label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Medical Director"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Email</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="sarah@carewell.com"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Phone</label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+1 (555) 017-8822"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Location</label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Boston, MA"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Lifecycle Stage</label>
                  <select
                    value={formStage}
                    onChange={(e) => setFormStage(e.target.value as LifecycleStage)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  >
                    <option value="LEAD">Prospect Lead</option>
                    <option value="CUSTOMER">Active Customer</option>
                    <option value="CHAMPION">Product Champion</option>
                    <option value="PARTNER">Strategic Partner</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-line rounded-xl text-ink-secondary hover:bg-surface-subtle font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl shadow-xs font-semibold"
                >
                  Create Contact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
