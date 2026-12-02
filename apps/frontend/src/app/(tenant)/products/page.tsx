'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Plus,
  Barcode,
  Search,
  AlertTriangle,
  Download,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function ProductsCatalogPage() {
  const { activeTenant } = useAuthStore();
  const [products] = useState([
    { id: '1', sku: 'SKU-8821', name: 'Industrial Thermal Sensor Probe', category: 'Sensors & Automation', stock: 142, price: 145.0, status: 'IN_STOCK' },
    { id: '2', sku: 'SKU-9904', name: 'High-Density Barcode Scanner Laser', category: 'POS Hardware', stock: 24, price: 280.0, status: 'IN_STOCK' },
    { id: '3', sku: 'SKU-1120', name: 'Heavy-Duty Conveyor Belt (m)', category: 'Warehousing', stock: 4, price: 65.0, status: 'LOW_STOCK' },
    { id: '4', sku: 'SKU-3301', name: 'Warehouse Label Roll (500x)', category: 'Packaging', stock: 520, price: 24.0, status: 'IN_STOCK' },
    { id: '5', sku: 'SKU-7744', name: 'Hydraulic Pallet Jack', category: 'Logistics Equipment', stock: 2, price: 420.0, status: 'LOW_STOCK' },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Product Catalog & SKUs</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
              2,420 Active Products
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            SKU barcodes, pricing matrices, and inventory threshold monitoring for {activeTenant?.name || 'Nexus Retail'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Product</span>
        </button>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">SKU / Barcode</th>
              <th className="py-3 px-4">Product Name</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Unit Price</th>
              <th className="py-3 px-4">Current Stock</th>
              <th className="py-3 px-4">Inventory Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-surface-subtle/70 transition-colors">
                <td className="py-3.5 px-4 font-mono font-medium text-ink-secondary">{p.sku}</td>
                <td className="py-3.5 px-4 font-semibold text-ink-primary">{p.name}</td>
                <td className="py-3.5 px-4 text-ink-secondary">{p.category}</td>
                <td className="py-3.5 px-4 font-bold text-ink-primary">${p.price.toFixed(2)}</td>
                <td className="py-3.5 px-4 font-semibold text-ink-primary">{p.stock} units</td>
                <td className="py-3.5 px-4">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      p.status === 'IN_STOCK' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {p.status.replace('_', ' ')}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
