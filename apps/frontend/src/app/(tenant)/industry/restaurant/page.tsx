'use client';

import React, { useState } from 'react';
import {
  UtensilsCrossed,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Hotel,
  Users,
  Plus,
} from 'lucide-react';

interface TableOrder {
  tableNumber: number;
  capacity: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'BILL_REQUESTED' | 'RESERVED';
  orderItems?: string[];
  billAmount?: number;
}

const TABLES: TableOrder[] = [
  { tableNumber: 1, capacity: 2, status: 'AVAILABLE' },
  { tableNumber: 2, capacity: 4, status: 'OCCUPIED', orderItems: ['Woodfired Pizza (x2)', 'Craft IPA (x4)'], billAmount: 64.5 },
  { tableNumber: 3, capacity: 6, status: 'BILL_REQUESTED', orderItems: ['T-Bone Steak', 'Truffle Fries', 'Wine Bottle'], billAmount: 148.0 },
  { tableNumber: 4, capacity: 4, status: 'RESERVED' },
  { tableNumber: 5, capacity: 2, status: 'OCCUPIED', orderItems: ['Spaghetti Carbonara', 'Sparkling Water'], billAmount: 38.0 },
  { tableNumber: 6, capacity: 8, status: 'AVAILABLE' },
];

export default function RestaurantWorkspace() {
  const [tables, setTables] = useState<TableOrder[]>(TABLES);
  const [activeTab, setActiveTab] = useState<'FLOOR' | 'KDS' | 'ROOMS'>('FLOOR');

  return (
    <div className="space-y-6">
      {/* Restaurant Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-md shadow-violet-500/20">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Restaurant & Hospitality Suite</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Live floor plan table visualizer, Kitchen Display System (KDS), and hotel room reservations.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('FLOOR')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              activeTab === 'FLOOR' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Floor Plan & Tables
          </button>
          <button
            onClick={() => setActiveTab('KDS')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              activeTab === 'KDS' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Kitchen Display (KDS)
          </button>
          <button
            onClick={() => setActiveTab('ROOMS')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              activeTab === 'ROOMS' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Hotel Room Grid
          </button>
        </div>
      </div>

      {activeTab === 'FLOOR' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {tables.map((tbl) => (
            <div
              key={tbl.tableNumber}
              className={`p-6 rounded-3xl border transition shadow-xs flex flex-col justify-between ${
                tbl.status === 'AVAILABLE'
                  ? 'bg-white border-slate-200/80'
                  : tbl.status === 'OCCUPIED'
                  ? 'bg-blue-50/50 border-blue-200'
                  : tbl.status === 'BILL_REQUESTED'
                  ? 'bg-amber-50/50 border-amber-200'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-extrabold text-lg text-slate-900">Table #{tbl.tableNumber}</h4>
                  <span className="text-xs text-slate-500 font-medium">{tbl.capacity} Seats</span>
                </div>

                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                    tbl.status === 'AVAILABLE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : tbl.status === 'OCCUPIED'
                      ? 'bg-blue-100 text-blue-800'
                      : tbl.status === 'BILL_REQUESTED'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {tbl.status.replace('_', ' ')}
                </span>

                {tbl.orderItems && (
                  <div className="mt-4 pt-3 border-t border-slate-200/60 text-xs text-slate-600 space-y-1">
                    {tbl.orderItems.map((item, idx) => (
                      <p key={idx} className="truncate">• {item}</p>
                    ))}
                  </div>
                )}
              </div>

              {tbl.billAmount && (
                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Bill Total:</span>
                  <span className="font-extrabold text-slate-900 text-sm">${tbl.billAmount.toFixed(2)}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'KDS' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 text-sm">Kitchen Display System (KDS) Active Tickets</h3>
            <span className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
              Average Prep Time: 12 mins
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900 text-white shadow-md">
              <div className="flex justify-between text-xs font-bold text-amber-400 mb-2">
                <span>Ticket #104 • Table #2</span>
                <span className="flex items-center space-x-1"><Clock className="w-3.5 h-3.5" /><span>06:42 elapsed</span></span>
              </div>
              <ul className="space-y-1.5 text-sm font-mono text-slate-200">
                <li>2x Woodfired Pizza Margherita</li>
                <li>4x Craft IPA (Draught)</li>
              </ul>
              <button className="mt-4 w-full py-2 bg-emerald-600 hover:bg-emerald-700 font-bold text-xs rounded-xl transition">
                Mark Order Ready for Service
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ROOMS' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <h3 className="font-bold text-slate-900 text-sm mb-4">Hotel Room Occupancy & Reservations</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            {['Suite 201 (Occupied)', 'Suite 202 (Available)', 'Deluxe 301 (Checkout Today)', 'Deluxe 302 (Reserved)'].map((rm, i) => (
              <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 font-semibold text-xs text-slate-800">
                <Hotel className="w-6 h-6 mx-auto mb-2 text-violet-600" />
                {rm}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
