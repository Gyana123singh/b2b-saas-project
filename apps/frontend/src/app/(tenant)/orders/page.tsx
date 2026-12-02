'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Receipt,
  Search,
  DollarSign,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function SalesOrdersPage() {
  const { activeTenant } = useAuthStore();
  const [orders] = useState([
    { id: 'ORD-9821', customer: 'Global Distribution Flagship', items: 12, total: 4280.0, status: 'FULFILLED', date: 'Today, 11:20 AM' },
    { id: 'ORD-9822', customer: 'Vance Refrigeration Corp', items: 4, total: 890.0, status: 'PROCESSING', date: 'Today, 09:15 AM' },
    { id: 'ORD-9823', customer: 'FreshBite Cloud Kitchens', items: 8, total: 1640.0, status: 'DISPATCHED', date: 'Yesterday' },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Sales Orders & Invoicing</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
              Live Fulfillment
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Customer order processing, dispatches, and sales ledgers for {activeTenant?.name || 'Nexus Retail'}.
          </p>
        </div>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4">Customer Account</th>
              <th className="py-3 px-4">Items Count</th>
              <th className="py-3 px-4">Order Total</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((ord) => (
              <tr key={ord.id} className="hover:bg-surface-subtle/70 transition-colors">
                <td className="py-3.5 px-4 font-mono font-medium text-ink-secondary">{ord.id}</td>
                <td className="py-3.5 px-4 font-semibold text-ink-primary">{ord.customer}</td>
                <td className="py-3.5 px-4">{ord.items} units</td>
                <td className="py-3.5 px-4 font-bold text-blue-600">${ord.total.toFixed(2)}</td>
                <td className="py-3.5 px-4">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                    {ord.status}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-ink-muted">{ord.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
