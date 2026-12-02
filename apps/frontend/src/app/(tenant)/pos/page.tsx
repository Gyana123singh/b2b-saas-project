'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Barcode,
  Receipt,
  Search,
  CheckCircle2,
  DollarSign,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function POSTerminalPage() {
  const { activeTenant } = useAuthStore();
  const [cart, setCart] = useState([
    { id: 'p1', name: 'Industrial Thermal Sensor Probe', sku: 'SKU-8821', price: 145.0, qty: 2 },
    { id: 'p2', name: 'High-Density Barcode Scanner Laser', sku: 'SKU-9904', price: 280.0, qty: 1 },
  ]);

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const removeItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">POS Checkout Terminal</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
              Station #01 Active
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Barcode scanning, retail transaction settlement, and instant receipts for {activeTenant?.name || 'Nexus Retail'}.
          </p>
        </div>

        <button className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700">
          Hold Current Order
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Product Catalog Grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Scan barcode or search SKU / product name..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface-card border border-line rounded-xl text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { id: 'p1', name: 'Industrial Sensor', price: 145, sku: 'SKU-8821' },
              { id: 'p2', name: 'Barcode Scanner', price: 280, sku: 'SKU-9904' },
              { id: 'p3', name: 'Heavy-Duty Conveyor Belt (m)', price: 65, sku: 'SKU-1120' },
              { id: 'p4', name: 'Warehouse Label Roll (500x)', price: 24, sku: 'SKU-3301' },
              { id: 'p5', name: 'Hydraulic Pallet Jack', price: 420, sku: 'SKU-7744' },
              { id: 'p6', name: 'RFID Asset Tracking Tags (100pk)', price: 95, sku: 'SKU-5529' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  const existing = cart.find((c) => c.id === p.id);
                  if (existing) {
                    updateQty(p.id, 1);
                  } else {
                    setCart([...cart, { id: p.id, name: p.name, sku: p.sku, price: p.price, qty: 1 }]);
                  }
                }}
                className="p-3.5 rounded-xl border border-line bg-surface-card hover:border-blue-500 text-left transition shadow-xs space-y-1"
              >
                <span className="text-[10px] font-mono text-ink-muted block">{p.sku}</span>
                <span className="font-semibold text-ink-primary text-xs block leading-tight">{p.name}</span>
                <span className="font-bold text-blue-600 text-xs block">${p.price.toFixed(2)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Cart & Payment Checkout Drawer */}
        <div className="bg-surface-card border border-line rounded-2xl shadow-card p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="text-sm font-bold text-ink-primary">Order Cart ({cart.length} items)</h2>
              <button onClick={() => setCart([])} className="text-[11px] text-rose-600 font-semibold hover:underline">
                Clear Cart
              </button>
            </div>

            <div className="divide-y divide-line mt-3 space-y-2 max-h-64 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.id} className="pt-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-ink-primary block">{item.name}</span>
                    <span className="text-[11px] text-ink-muted">${item.price.toFixed(2)} each</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center border border-line rounded-lg overflow-hidden">
                      <button onClick={() => updateQty(item.id, -1)} className="px-2 py-0.5 hover:bg-surface-subtle">-</button>
                      <span className="px-2 font-bold">{item.qty}</span>
                      <button onClick={() => updateQty(item.id, 1)} className="px-2 py-0.5 hover:bg-surface-subtle">+</button>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="text-ink-muted hover:text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-line space-y-2 text-xs">
            <div className="flex justify-between text-ink-secondary">
              <span>Subtotal:</span>
              <span className="font-semibold text-ink-primary">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-ink-secondary">
              <span>Tax (8%):</span>
              <span className="font-semibold text-ink-primary">${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-ink-primary pt-2 border-t border-line">
              <span>Total Payment:</span>
              <span className="text-blue-600">${total.toFixed(2)}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button className="py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition">
                Card Payment
              </button>
              <button className="py-2 rounded-xl border border-line hover:bg-surface-subtle font-bold text-xs text-ink-primary transition">
                Cash / Invoice
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
