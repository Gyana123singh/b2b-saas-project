'use client';

import React, { useState } from 'react';
import {
  Layers,
  Package,
  AlertTriangle,
  ArrowRightLeft,
  Plus,
  Search,
  CheckCircle2,
  Barcode,
} from 'lucide-react';

interface StockItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  warehouse: string;
  quantity: number;
  lowStockThreshold: number;
  unitPrice: number;
}

const STOCK: StockItem[] = [
  { id: 'STK-1', sku: 'ELEC-409', name: 'Industrial Thermal Sensor Barcode Unit', category: 'Hardware', warehouse: 'HQ Warehouse', quantity: 84, lowStockThreshold: 20, unitPrice: 145.0 },
  { id: 'STK-2', sku: 'MED-771', name: 'Sterilized Clinical Gloves (Box 100)', category: 'Medical Supplies', warehouse: 'South Distribution', quantity: 12, lowStockThreshold: 25, unitPrice: 18.5 },
  { id: 'STK-3', sku: 'RAW-902', name: 'Roasted Arabica Coffee Beans (Bulk 10kg)', category: 'Consumables', warehouse: 'Central Roastery', quantity: 6, lowStockThreshold: 15, unitPrice: 190.0 },
  { id: 'STK-4', sku: 'PKG-114', name: 'Eco-Friendly Shipping Mailers (500ct)', category: 'Packaging', warehouse: 'HQ Warehouse', quantity: 230, lowStockThreshold: 50, unitPrice: 42.0 },
];

export default function InventoryPage() {
  const [stock, setStock] = useState<StockItem[]>(STOCK);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Inventory & Warehouse Management</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Multi-warehouse stock tracking, low-stock notifications, and barcode cataloging.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition">
            <ArrowRightLeft className="w-4 h-4" />
            <span>Stock Transfer</span>
          </button>
          <button className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition">
            <Plus className="w-4 h-4" />
            <span>New Item Entry</span>
          </button>
        </div>
      </div>

      {/* Low Stock Alerts Banner */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-900">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>2 Items Below Low-Stock Threshold:</strong> Sterilized Clinical Gloves (12 left) & Roasted Arabica Beans (6 left).
          </span>
        </div>
        <button className="font-bold underline text-amber-800 hover:text-amber-950">
          Auto-Create Purchase Orders
        </button>
      </div>

      {/* Stock Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500">
              <th className="py-3 px-6">Product & SKU</th>
              <th className="py-3 px-6">Category</th>
              <th className="py-3 px-6">Warehouse</th>
              <th className="py-3 px-6">Quantity</th>
              <th className="py-3 px-6">Unit Value</th>
              <th className="py-3 px-6">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {stock.map((item) => {
              const isLow = item.quantity <= item.lowStockThreshold;
              return (
                <tr key={item.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-4 px-6">
                    <div className="font-bold text-slate-900">{item.name}</div>
                    <div className="text-xs font-mono text-blue-600">{item.sku}</div>
                  </td>
                  <td className="py-4 px-6 text-xs text-slate-600">{item.category}</td>
                  <td className="py-4 px-6 text-xs font-medium text-slate-700">{item.warehouse}</td>
                  <td className="py-4 px-6 font-extrabold text-slate-900">
                    {item.quantity} units
                  </td>
                  <td className="py-4 px-6 font-mono text-xs font-bold text-slate-800">
                    ${item.unitPrice.toFixed(2)}
                  </td>
                  <td className="py-4 px-6">
                    {isLow ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 flex items-center w-fit space-x-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Low Stock</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        In Stock
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
