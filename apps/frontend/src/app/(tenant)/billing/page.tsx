'use client';

import React, { useState } from 'react';
import {
  Receipt,
  DollarSign,
  Download,
  Send,
  Plus,
  CheckCircle2,
  Clock,
  FileText,
} from 'lucide-react';

interface Invoice {
  id: string;
  invoiceNumber: string;
  clientName: string;
  amount: number;
  tax: number;
  status: 'PAID' | 'PENDING' | 'OVERDUE';
  dueDate: string;
}

const INVOICES: Invoice[] = [
  { id: 'INV-1', invoiceNumber: 'INV-2026-089', clientName: 'Apex Properties Buyer Group', amount: 48500.0, tax: 3880.0, status: 'PAID', dueDate: 'Nov 15, 2026' },
  { id: 'INV-2', invoiceNumber: 'INV-2026-090', clientName: 'CareWell Clinic Supply Co.', amount: 12400.0, tax: 992.0, status: 'PENDING', dueDate: 'Nov 30, 2026' },
  { id: 'INV-3', invoiceNumber: 'INV-2026-091', clientName: 'Summit Academy Trust', amount: 8900.0, tax: 712.0, status: 'OVERDUE', dueDate: 'Nov 10, 2026' },
];

export default function BillingPage() {
  const [invoices, setInvoices] = useState<Invoice[]>(INVOICES);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(invoices[0]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Billing & Invoicing Engine</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated invoice generation, configurable tax rules, recurring subscriptions, and PDF export.
            </p>
          </div>
        </div>

        <button className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition">
          <Plus className="w-4 h-4" />
          <span>Create New Invoice</span>
        </button>
      </div>

      {/* Invoices List & Live PDF Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-800">Invoices Registry</h3>
            <span className="text-xs text-slate-400 font-mono">Outbox PDF Worker Active</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500">
                  <th className="py-3 px-6">Invoice #</th>
                  <th className="py-3 px-6">Client</th>
                  <th className="py-3 px-6">Total Due</th>
                  <th className="py-3 px-6">Due Date</th>
                  <th className="py-3 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => setSelectedInvoice(inv)}
                    className="hover:bg-slate-50/60 transition cursor-pointer"
                  >
                    <td className="py-4 px-6 font-mono font-bold text-blue-600 text-xs">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-4 px-6 font-semibold text-slate-900">{inv.clientName}</td>
                    <td className="py-4 px-6 font-extrabold text-slate-900">
                      ${(inv.amount + inv.tax).toLocaleString()}
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-500">{inv.dueDate}</td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : inv.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Invoice Preview Drawer */}
        {selectedInvoice && (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start border-b border-slate-100 pb-4 mb-4">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">INVOICE PREVIEW</h4>
                  <p className="text-xs font-mono text-blue-600">{selectedInvoice.invoiceNumber}</p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                  {selectedInvoice.status}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400">Billed To:</span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedInvoice.clientName}</p>
                </div>

                <div className="divide-y divide-slate-100 pt-2">
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-500">Subtotal Amount:</span>
                    <span className="font-bold text-slate-800">${selectedInvoice.amount.toLocaleString()}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-500">Configured Tax (8%):</span>
                    <span className="font-bold text-slate-800">${selectedInvoice.tax.toLocaleString()}</span>
                  </div>
                  <div className="py-2 flex justify-between text-sm font-extrabold text-slate-900">
                    <span>Grand Total:</span>
                    <span className="text-emerald-600">
                      ${(selectedInvoice.amount + selectedInvoice.tax).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center space-x-2">
              <button
                onClick={() => alert(`Downloading PDF for ${selectedInvoice.invoiceNumber}...`)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-blue-600 text-white font-bold text-xs flex items-center justify-center space-x-1.5 transition shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </button>
              <button
                onClick={() => alert(`Dispatching invoice to client via email & WhatsApp...`)}
                className="py-2.5 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
