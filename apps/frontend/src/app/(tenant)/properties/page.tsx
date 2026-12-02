'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Home,
  Plus,
  MapPin,
  DollarSign,
  Building2,
  Calendar,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function PropertiesPage() {
  const { activeTenant } = useAuthStore();
  const [properties] = useState([
    {
      id: 'prop-1',
      title: 'Logistics Hub 4 Industrial Depot',
      category: 'Commercial Industrial',
      location: 'South Chicago Gateway, IL',
      price: '$1,450,000 / $75,000 yr',
      status: 'AVAILABLE',
      area: '18,500 sq ft',
      units: 4,
    },
    {
      id: 'prop-2',
      title: 'Eco-Park Suites 12A Sustainable Complex',
      category: 'Residential Mixed-Use',
      location: 'Phoenix Tech Corridor, AZ',
      price: '$3,800,000',
      status: 'UNDER_CONTRACT',
      area: '34,000 sq ft',
      units: 24,
    },
    {
      id: 'prop-3',
      title: 'Metropolitan Medical Wing B Suite',
      category: 'Healthcare Facility',
      location: 'Boston Health Center, MA',
      price: '$2,100,000',
      status: 'AVAILABLE',
      area: '12,000 sq ft',
      units: 8,
    },
    {
      id: 'prop-4',
      title: 'Skyline Executive Floors 28-30',
      category: 'Commercial Office',
      location: 'Financial District, SF',
      price: '$4,500,000',
      status: 'RENTED',
      area: '22,000 sq ft',
      units: 3,
    },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Real Estate Property Portfolio</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
              {properties.length} Properties Managed
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Commercial listings, land parcels, and residential assets for {activeTenant?.name || 'Apex Real Estate'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Add Property Asset</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {properties.map((p) => (
          <div
            key={p.id}
            className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition"
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                    {p.category}
                  </span>
                  <h3 className="text-sm font-bold text-ink-primary mt-1.5">{p.title}</h3>
                  <div className="flex items-center gap-1 text-xs text-ink-muted mt-1">
                    <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                    <span>{p.location}</span>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    p.status === 'AVAILABLE'
                      ? 'bg-emerald-50 text-emerald-700'
                      : p.status === 'UNDER_CONTRACT'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {p.status}
                </span>
              </div>

              <div className="mt-4 pt-3 border-t border-line grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-ink-muted text-[11px] block">Price</span>
                  <strong className="text-ink-primary">{p.price}</strong>
                </div>
                <div>
                  <span className="text-ink-muted text-[11px] block">Total Area</span>
                  <strong className="text-ink-primary">{p.area}</strong>
                </div>
                <div>
                  <span className="text-ink-muted text-[11px] block">Units</span>
                  <strong className="text-ink-primary">{p.units} Units</strong>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between text-xs text-ink-secondary">
              <Link href="/site-visits" className="text-emerald-600 font-semibold hover:underline">
                Schedule Site Visit →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
