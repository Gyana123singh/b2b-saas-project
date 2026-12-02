'use client';

import React, { useState } from 'react';
import {
  Building2,
  Calendar,
  DollarSign,
  MapPin,
  Plus,
  Search,
  Filter,
  CheckCircle,
  FileText,
  UserCheck,
  Eye,
} from 'lucide-react';

interface Property {
  id: string;
  title: string;
  type: 'Residential' | 'Commercial' | 'Land' | 'Villa';
  location: string;
  price: number;
  plotArea: string;
  status: 'AVAILABLE' | 'UNDER_OFFER' | 'SOLD' | 'RENTED';
  brokerCommission: string;
  inquiriesCount: number;
}

const INITIAL_PROPERTIES: Property[] = [
  {
    id: 'PROP-101',
    title: 'The Skyview Penthouse',
    type: 'Residential',
    location: 'Ocean Drive, Sector 4',
    price: 850000,
    plotArea: '3,800 sq ft',
    status: 'AVAILABLE',
    brokerCommission: '3.0% ($25,500)',
    inquiriesCount: 14,
  },
  {
    id: 'PROP-102',
    title: 'Commercial Plaza Retail Space',
    type: 'Commercial',
    location: 'Downtown Financial Hub',
    price: 1250000,
    plotArea: '5,500 sq ft',
    status: 'UNDER_OFFER',
    brokerCommission: '2.5% ($31,250)',
    inquiriesCount: 28,
  },
  {
    id: 'PROP-103',
    title: 'Palm Grove Gated Luxury Villa',
    type: 'Villa',
    location: 'Hillside Sanctuary',
    price: 620000,
    plotArea: '4,200 sq ft',
    status: 'AVAILABLE',
    brokerCommission: '3.0% ($18,600)',
    inquiriesCount: 9,
  },
  {
    id: 'PROP-104',
    title: 'Industrial Logistics Land Parcel',
    type: 'Land',
    location: 'Outer Highway Junction',
    price: 490000,
    plotArea: '2.5 Acres',
    status: 'SOLD',
    brokerCommission: '2.0% ($9,800)',
    inquiriesCount: 19,
  },
];

export default function RealEstateWorkspace() {
  const [properties, setProperties] = useState<Property[]>(INITIAL_PROPERTIES);
  const [activeTab, setActiveTab] = useState<'PROPERTIES' | 'VISITS' | 'COMMISSIONS'>('PROPERTIES');
  const [showAddModal, setShowAddModal] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Real Estate Operations Suite</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Property inventory, site visit dispatching, broker commissions, and client contracts.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('PROPERTIES')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              activeTab === 'PROPERTIES' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Properties
          </button>
          <button
            onClick={() => setActiveTab('VISITS')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              activeTab === 'VISITS' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Site Visits (4 Scheduled)
          </button>
          <button
            onClick={() => setActiveTab('COMMISSIONS')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              activeTab === 'COMMISSIONS' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Broker Ledgers
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-sm transition ml-2"
          >
            <Plus className="w-4 h-4" />
            <span>List Property</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">Total Portfolio Value</span>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">$3,210,000</p>
          <span className="text-xs text-emerald-600 font-semibold">+12% new listings</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">Active Listings</span>
          <p className="text-2xl font-extrabold text-blue-600 mt-1">42 Properties</p>
          <span className="text-xs text-slate-500">Across 4 zones</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">Site Visits This Month</span>
          <p className="text-2xl font-extrabold text-purple-600 mt-1">118 Visits</p>
          <span className="text-xs text-purple-600 font-semibold">34% conversion to offer</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">Commission Earned</span>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">$85,150</p>
          <span className="text-xs text-slate-500">Avg 2.8% fee</span>
        </div>
      </div>

      {/* Active Tab Content */}
      {activeTab === 'PROPERTIES' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-800">Listed Properties Registry</h3>
            <span className="text-xs text-slate-400 font-mono">Real Estate Schema Active</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500">
                  <th className="py-3 px-6">Property</th>
                  <th className="py-3 px-6">Type & Area</th>
                  <th className="py-3 px-6">Price</th>
                  <th className="py-3 px-6">Broker Commission</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {properties.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-900">{p.title}</div>
                      <div className="flex items-center text-xs text-slate-500 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400" />
                        <span>{p.location}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                        {p.type}
                      </span>
                      <div className="text-xs text-slate-500 mt-1 font-mono">{p.plotArea}</div>
                    </td>
                    <td className="py-4 px-6 font-extrabold text-slate-900">
                      ${p.price.toLocaleString()}
                    </td>
                    <td className="py-4 px-6 text-xs text-blue-600 font-semibold">
                      {p.brokerCommission}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          p.status === 'AVAILABLE'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : p.status === 'UNDER_OFFER'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button className="text-xs font-semibold text-blue-600 hover:text-blue-800 p-1.5 rounded hover:bg-blue-50">
                        Schedule Visit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'VISITS' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <h3 className="font-bold text-slate-900 mb-4">Upcoming Site Visits & Inspections</h3>
          <div className="space-y-3">
            {[
              { client: 'Arthur Dent', property: 'The Skyview Penthouse', date: 'Tomorrow at 10:00 AM', agent: 'Sarah Connor', status: 'CONFIRMED' },
              { client: 'Elena Vance', property: 'Palm Grove Luxury Villa', date: 'Nov 26 at 2:30 PM', agent: 'Michael Scott', status: 'CONFIRMED' },
              { client: 'Global Logistics Ltd', property: 'Industrial Land Parcel', date: 'Nov 27 at 11:00 AM', agent: 'David Ross', status: 'PENDING_APPROVAL' },
            ].map((v, i) => (
              <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{v.property}</h4>
                  <p className="text-xs text-slate-500">Client: {v.client} • Assigned Agent: {v.agent}</p>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-xs font-mono text-slate-600 bg-white px-2.5 py-1 rounded-md border border-slate-200">
                    {v.date}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    {v.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'COMMISSIONS' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <h3 className="font-bold text-slate-900 mb-4">Broker Commissions & Split Rules</h3>
          <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 text-xs text-blue-900 mb-4">
            Platform Rule: Commissions are automatically calculated upon sales pipeline stage &quot;CLOSED_WON&quot; and held in outbox escrow until buyer deed signoff.
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-3 flex justify-between">
              <span>Standard Residential Listing (In-House Agent)</span>
              <span className="font-bold text-slate-900">3.0% (70% Agent / 30% Brokerage)</span>
            </div>
            <div className="py-3 flex justify-between">
              <span>Commercial Lease / Outright Purchase</span>
              <span className="font-bold text-slate-900">2.5% (60% Agent / 40% Brokerage)</span>
            </div>
            <div className="py-3 flex justify-between">
              <span>Co-Brokered External Deals</span>
              <span className="font-bold text-slate-900">50/50 Split on 3.0% Gross</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
