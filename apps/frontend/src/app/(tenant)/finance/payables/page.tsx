'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Package,
  Plus,
  Printer,
  RefreshCw,
  ShoppingCart,
  Users,
  Wallet,
} from 'lucide-react';
import { computeBudgetStatus, computeInventoryValuation, FixedAssetCategory, GrantFundType, InventoryCategory, PaymentMode, roundMoney } from '@businessos/shared';
import { financeApi } from '@/lib/finance-api';
import { useFinanceStore } from '@/store/finance-store';
import { FinanceShell, useFinanceContext } from '@/components/finance/FinanceShell';

type Tab = 'expenses' | 'procurement' | 'vendors' | 'budgets' | 'pettycash' | 'payroll' | 'grants' | 'assets' | 'inventory';

export default function PayablesProcurementPayrollPage() {
  const { fmt, actorName } = useFinanceContext();
  const {
    expenseBills,
    vendors,
    purchaseRequisitions,
    purchaseOrders,
    grns,
    budgets,
    pettyCashFunds,
    staffAdvances,
    payrollRuns,
    bankAccounts,
    grantsAndDonations,
    fixedAssets,
    inventoryItems,
    syncCrossModuleData,
    createExpenseBill,
    reviewExpenseBill,
    payExpenseBill,
    upsertVendor,
    createPurchaseRequisition,
    advancePurchaseRequisition,
    createGoodsReceipt,
    upsertBudget,
    recordPettyCashTxn,
    requestStaffAdvance,
    approveStaffAdvance,
    generatePayrollRun,
    reviewOrDisbursePayroll,
    recordGrantOrDonation,
    utilizeConditionalGrant,
    registerFixedAsset,
    runMonthlyDepreciation,
    hydrateGrantsAndAssetsFromBackend,
    upsertInventoryItem,
    recordInventoryMovement,
    hydrateInventoryFromBackend,
  } = useFinanceStore();

  const [activeTab, setActiveTab] = useState<Tab>('expenses');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const flash = (ok: boolean, msg: string) => {
    setFeedback({ ok, msg });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Expense Form State
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState<'HOSTEL_MAINTENANCE' | 'MESS_FOOD_SUPPLIES' | 'ELECTRICITY' | 'LABORATORY' | 'OTHER'>('HOSTEL_MAINTENANCE');
  const [expVendorId, setExpVendorId] = useState(vendors[0]?.id || '');
  const [expInvNo, setExpInvNo] = useState('');
  const [expGross, setExpGross] = useState('12000');
  const [expTds, setExpTds] = useState('240');
  const [expBudgetId, setExpBudgetId] = useState(budgets[0]?.id || '');
  const [expDesc, setExpDesc] = useState('');

  // Vendor Form
  const [vCode, setVCode] = useState('');
  const [vName, setVName] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vGstin, setVGstin] = useState('');

  // PR Form
  const [prDept, setPrDept] = useState('Mess & Catering');
  const [prItemDesc, setPrItemDesc] = useState('Basmati Rice & Pulses Stock');
  const [prQty, setPrQty] = useState('40');
  const [prCost, setPrCost] = useState('1600');

  // Petty Cash Form
  const [pcAmount, setPcAmount] = useState('850');
  const [pcPurpose, setPcPurpose] = useState('');
  const [pcRef, setPcRef] = useState('');
  const [pcType, setPcType] = useState<'EXPENSE' | 'REPLENISHMENT'>('EXPENSE');

  // Payroll month
  const [payMonth, setPayMonth] = useState('2026-12');
  const [selectedPayslipEmp, setSelectedPayslipEmp] = useState<string | null>(null);

  // Grants & Donations Form
  const [grType, setGrType] = useState<GrantFundType>('DONATION');
  const [grDonor, setGrDonor] = useState('');
  const [grPurpose, setGrPurpose] = useState('');
  const [grAmount, setGrAmount] = useState('250000');
  const [grConditional, setGrConditional] = useState(false);

  // Fixed Assets Form
  const [faCode, setFaCode] = useState('');
  const [faName, setFaName] = useState('');
  const [faCat, setFaCat] = useState<FixedAssetCategory>('LAB_EQUIPMENT');
  const [faCost, setFaCost] = useState('150000');
  const [faLife, setFaLife] = useState('5');
  const [faMethod, setFaMethod] = useState<'SLM' | 'WDV'>('SLM');
  const [faDeprPeriod, setFaDeprPeriod] = useState('2026-12');

  // Stores & Inventory Form
  const [invCode, setInvCode] = useState('');
  const [invName, setInvName] = useState('');
  const [invCat, setInvCat] = useState<InventoryCategory>('MESS_PROVISIONS');
  const [invUnit, setInvUnit] = useState('Kg');
  const [invQty, setInvQty] = useState('50');
  const [invReorder, setInvReorder] = useState('15');
  const [invCost, setInvCost] = useState('100');

  const inventoryValuation = useMemo(() => computeInventoryValuation(inventoryItems), [inventoryItems]);

  useEffect(() => {
    let cancelled = false;
    if (!financeApi.isConnected()) return;
    (async () => {
      try {
        const [grants, assets, inv] = await Promise.all([
          financeApi.fetchGrants(),
          financeApi.fetchFixedAssets(),
          financeApi.fetchInventory(),
        ]);
        if (!cancelled) {
          hydrateGrantsAndAssetsFromBackend({ grants: grants || undefined, assets: assets || undefined });
          if (inv?.items) hydrateInventoryFromBackend(inv.items);
        }
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateGrantsAndAssetsFromBackend, hydrateInventoryFromBackend]);

  const budgetRows = useMemo(
    () => budgets.map((b) => ({ budget: b, metrics: computeBudgetStatus(b, purchaseOrders, expenseBills) })),
    [budgets, purchaseOrders, expenseBills]
  );

  const activeRun = payrollRuns[0];

  return (
    <FinanceShell
      title="Expenses, Procurement, Vendors AP, Budgets & Payroll"
      subtitle="Warden maintenance bill sync, PR -> PO -> GRN 3-way matching, department budgets, petty cash & faculty/hostel payroll"
      activeSectionLabel="EXPENSES, AP & PAYROLL"
      quickAction={
        <button
          onClick={() => {
            const res = syncCrossModuleData();
            flash(true, `Synced ${res.complaintsSynced} new Warden complaint bills & ${res.admissionsSynced} admission receipts.`);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Sync Warden Maintenance Bills</span>
        </button>
      }
    >
      {feedback && (
        <div className={`p-3 rounded-xl border text-xs font-semibold ${feedback.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
          {feedback.msg}
        </div>
      )}

      {/* TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto bg-surface-card p-1.5 rounded-2xl border border-line shadow-card text-xs">
        {[
          { id: 'expenses' as const, label: `Expense Bills & Warden Sync (${expenseBills.length})` },
          { id: 'procurement' as const, label: `Procurement PR / PO / GRN (${purchaseOrders.length})` },
          { id: 'vendors' as const, label: `Vendors & AP (${vendors.length})` },
          { id: 'budgets' as const, label: `Budgets & Cost Centers (${budgets.length})` },
          { id: 'pettycash' as const, label: `Petty Cash & Advances (${staffAdvances.length})` },
          { id: 'payroll' as const, label: `Payroll & Payslips (${payrollRuns.length})` },
          { id: 'grants' as const, label: `Grants & Donations (${grantsAndDonations.length})` },
          { id: 'assets' as const, label: `Fixed Assets (${fixedAssets.length})` },
          { id: 'inventory' as const, label: `Stores & Inventory (${inventoryItems.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 rounded-xl font-semibold whitespace-nowrap transition ${
              activeTab === t.id ? 'bg-teal-700 text-white' : 'text-ink-secondary hover:bg-surface-subtle'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: EXPENSES & AP SETTLEMENT */}
      {activeTab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 space-y-3">
            {expenseBills.map((b) => (
              <div key={b.id} className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-teal-800">{b.billNumber}</span>
                      <span className="font-bold text-ink-primary">{b.title}</span>
                      {b.sourceModule === 'HOSTEL_COMPLAINT' && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                          WARDEN COMPLAINT LINKED
                        </span>
                      )}
                      {b.threeWayMatched && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          3-WAY PO/GRN MATCHED ✓
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-ink-secondary mt-0.5">
                      Vendor: <strong>{b.vendorName}</strong> • Cost Center: {b.costCenter} • Due: {b.dueDate} • Inv: {b.vendorInvoiceNo}
                    </div>
                    <div className="text-[10px] text-ink-muted">{b.description}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold text-sm tabular-nums">{fmt(b.netPayable)}</div>
                    <div className="text-[10px] text-ink-muted font-mono">Bal: {fmt(b.balanceAmount)}</div>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${b.status === 'PAID' ? 'bg-emerald-50 text-emerald-700' : b.status === 'APPROVED' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-800'}`}>
                      {b.status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-line">
                  {b.status === 'SUBMITTED' && (
                    <button onClick={() => reviewExpenseBill(b.id, 'VERIFY', actorName)} className="px-3 py-1 rounded-lg bg-slate-900 text-white font-semibold">
                      Verify Bill
                    </button>
                  )}
                  {(b.status === 'SUBMITTED' || b.status === 'VERIFIED') && (
                    <button
                      onClick={() => {
                        const r = reviewExpenseBill(b.id, 'APPROVE', actorName);
                        flash(r.ok, r.ok ? `${b.billNumber} approved & AP GL posted.` : r.error || '');
                      }}
                      className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-semibold"
                    >
                      Approve & Post AP
                    </button>
                  )}
                  {(b.status === 'APPROVED' || b.status === 'PARTIAL_PAID') && b.balanceAmount > 0 && (
                    <button
                      onClick={() => {
                        const r = payExpenseBill(b.id, b.balanceAmount, 'NEFT', `NEFT-${Date.now().toString().slice(-6)}`, bankAccounts[0]?.id || 'bnk-hdfc', actorName);
                        flash(r.ok, r.ok ? `Disbursed ${fmt(b.balanceAmount)} to ${b.vendorName} & updated GL.` : r.error || '');
                      }}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                    >
                      Pay Balance ({fmt(b.balanceAmount)})
                    </button>
                  )}
                  {b.status !== 'PAID' && b.status !== 'REJECTED' && (
                    <button onClick={() => reviewExpenseBill(b.id, 'REJECT', actorName, 'Incomplete bill proof')} className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-700 font-semibold">
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const vnd = vendors.find((v) => v.id === expVendorId);
              createExpenseBill({
                title: expTitle.trim() || 'Campus Operational Bill',
                category: expCat,
                department: expCat === 'MESS_FOOD_SUPPLIES' ? 'Mess & Catering' : 'Hostel Operations',
                costCenter: expCat === 'MESS_FOOD_SUPPLIES' ? 'CC-MESS' : 'CC-HOSTEL',
                vendorId: vnd?.id,
                vendorName: vnd?.name || 'Local Supplier',
                vendorInvoiceNo: expInvNo.trim() || `SUP-${Date.now().toString().slice(-4)}`,
                dueDate: '2026-12-10',
                grossAmount: Number(expGross) || 0,
                tdsAmount: Number(expTds) || 0,
                budgetId: expBudgetId,
                description: expDesc.trim() || 'Direct institutional bill',
                submittedBy: actorName,
              });
              setExpTitle('');
              setExpDesc('');
              flash(true, 'Expense bill submitted & linked to budget.');
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Record Expense / Vendor Bill</h4>
            <input type="text" required value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Bill Title" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <select value={expCat} onChange={(e) => setExpCat(e.target.value as typeof expCat)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              <option value="HOSTEL_MAINTENANCE">Hostel Maintenance</option>
              <option value="MESS_FOOD_SUPPLIES">Mess & Food Supplies</option>
              <option value="ELECTRICITY">Electricity & Power</option>
              <option value="LABORATORY">Science Laboratory</option>
              <option value="OTHER">Other Institutional Expense</option>
            </select>
            <select value={expVendorId} onChange={(e) => setExpVendorId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
            <input type="text" value={expInvNo} onChange={(e) => setExpInvNo(e.target.value)} placeholder="Vendor Invoice #" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={1} required value={expGross} onChange={(e) => setExpGross(e.target.value)} placeholder="Gross Amt" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" min={0} value={expTds} onChange={(e) => setExpTds(e.target.value)} placeholder="TDS Ded" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <select value={expBudgetId} onChange={(e) => setExpBudgetId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              {budgets.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <textarea value={expDesc} onChange={(e) => setExpDesc(e.target.value)} rows={2} placeholder="Bill details..." className="w-full p-2.5 rounded-xl border border-line bg-surface-subtle" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Submit Expense Bill
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: PROCUREMENT (PR -> QUOTATION -> PO -> GRN -> 3-WAY MATCH BILL) */}
      {activeTab === 'procurement' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
              <h4 className="text-sm font-bold text-ink-primary">Purchase Requisitions & Vendor Quote Comparison ({purchaseRequisitions.length})</h4>
              {purchaseRequisitions.map((pr) => (
                <div key={pr.id} className="p-3.5 rounded-xl border border-line space-y-2">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-mono font-bold text-teal-800 mr-2">{pr.prNumber}</span>
                      <strong>{pr.department}</strong> • {pr.items.map((i) => `${i.description} (${i.quantity})`).join(', ')}
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-surface-subtle border border-line font-bold text-[10px]">{pr.status}</span>
                  </div>
                  <div className="text-[11px] font-mono text-ink-secondary">
                    Est Total: {fmt(pr.estimatedTotal)} • Quotes: {pr.quotations.map((q) => `${q.vendorName} (${fmt(q.quotedAmount)})`).join(' vs ') || 'None yet'}
                  </div>
                  {pr.status !== 'PO_ISSUED' && pr.status !== 'REJECTED' && (
                    <div className="flex gap-2">
                      <button onClick={() => advancePurchaseRequisition(pr.id, 'APPROVED', actorName)} className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-semibold">
                        Approve PR
                      </button>
                      <button onClick={() => advancePurchaseRequisition(pr.id, 'PO_ISSUED', actorName)} className="px-2.5 py-1 rounded-lg bg-teal-700 text-white font-semibold">
                        Convert to Purchase Order
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
              <h4 className="text-sm font-bold text-ink-primary">Purchase Orders, GRN Receipt & 3-Way Match ({purchaseOrders.length})</h4>
              {purchaseOrders.map((po) => {
                const matchedGrn = grns.find((g) => g.poId === po.id);
                return (
                  <div key={po.id} className="p-3.5 rounded-xl border border-line flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-ink-primary">
                        <span className="font-mono text-teal-800 mr-2">{po.poNumber}</span>
                        {po.vendorName}
                      </div>
                      <div className="text-[10px] text-ink-muted">
                        Total: <strong className="font-mono">{fmt(po.totalAmount)}</strong> • Status: {po.status} {matchedGrn ? `• GRN: ${matchedGrn.grnNumber}` : ''}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {po.status === 'ISSUED' && (
                        <button
                          onClick={() => {
                            const r = createGoodsReceipt(po.id, actorName, 'Verified stock at store.');
                            if (r.ok) flash(true, `Recorded ${r.grnNumber} for ${po.poNumber}.`);
                          }}
                          className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-semibold"
                        >
                          Record GRN
                        </button>
                      )}
                      {po.status === 'RECEIVED' && matchedGrn && (
                        <button
                          onClick={() => {
                            createExpenseBill({
                              title: `3-Way Matched PO Bill (${po.poNumber})`,
                              category: 'MESS_FOOD_SUPPLIES',
                              department: po.department,
                              costCenter: po.costCenter,
                              vendorId: po.vendorId,
                              vendorName: po.vendorName,
                              vendorInvoiceNo: `VINV-${po.poNumber}`,
                              dueDate: '2026-12-15',
                              grossAmount: po.totalAmount,
                              budgetId: po.budgetId,
                              poId: po.id,
                              grnId: matchedGrn.id,
                              description: `Matched ${po.poNumber} & ${matchedGrn.grnNumber}`,
                              submittedBy: actorName,
                            });
                            flash(true, `Created 3-way matched vendor bill for ${po.poNumber}.`);
                          }}
                          className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                        >
                          Create 3-Way Matched Bill
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              createPurchaseRequisition({
                department: prDept,
                costCenter: prDept.includes('Mess') ? 'CC-MESS' : 'CC-HOSTEL',
                requiredByDate: '2026-12-12',
                budgetId: budgets[1]?.id,
                requestedBy: actorName,
                items: [{ description: prItemDesc, unit: 'Unit', quantity: Number(prQty) || 1, estimatedUnitCost: Number(prCost) || 100 }],
                quotations: vendors.slice(0, 2).map((v, i) => ({
                  vendorId: v.id,
                  vendorName: v.name,
                  quotedAmount: roundMoney((Number(prQty) || 1) * (Number(prCost) || 100) * (i === 0 ? 0.96 : 1.03)),
                  deliveryDays: 2 + i,
                })),
              });
              flash(true, 'Purchase Requisition & vendor quotes created.');
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Raise Purchase Requisition</h4>
            <input type="text" required value={prDept} onChange={(e) => setPrDept(e.target.value)} placeholder="Department" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="text" required value={prItemDesc} onChange={(e) => setPrItemDesc(e.target.value)} placeholder="Item Description" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={1} value={prQty} onChange={(e) => setPrQty(e.target.value)} placeholder="Qty" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" min={1} value={prCost} onChange={(e) => setPrCost(e.target.value)} placeholder="Unit Cost" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Submit PR for Finance Check
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: VENDORS DIRECTORY & AP */}
      {activeTab === 'vendors' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-subtle border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                  <th className="py-3 px-4">Code & Vendor</th>
                  <th className="py-3 px-4">Category / GSTIN</th>
                  <th className="py-3 px-4 text-right">Purchases</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">AP Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {vendors.map((v) => (
                  <tr key={v.id}>
                    <td className="py-3 px-4">
                      <div className="font-bold text-ink-primary">{v.name}</div>
                      <div className="text-[10px] font-mono text-ink-muted">{v.vendorCode} • {v.contactPerson} ({v.phone})</div>
                    </td>
                    <td className="py-3 px-4">
                      <div>{v.category.replace(/_/g, ' ')}</div>
                      <div className="text-[10px] font-mono text-ink-muted">{v.gstin || 'Unregistered'} • TDS {v.tdsRatePct || 0}%</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{fmt(v.totalPurchases)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">{fmt(v.totalPaid)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-rose-600">{fmt(v.outstandingPayable)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!vCode.trim() || !vName.trim()) return;
              upsertVendor({
                vendorCode: vCode.trim().toUpperCase(),
                name: vName.trim(),
                category: 'MAINTENANCE_CONTRACTOR',
                contactPerson: 'Accounts Desk',
                phone: vPhone.trim() || '+91 9800000000',
                email: 'vendor@campus.in',
                address: 'Pune',
                gstin: vGstin.trim() || undefined,
                creditPeriodDays: 30,
                active: true,
              });
              setVCode('');
              setVName('');
              flash(true, 'Vendor added to AP directory.');
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Register Institutional Vendor</h4>
            <input type="text" required value={vCode} onChange={(e) => setVCode(e.target.value)} placeholder="Code e.g. VND-TRN-05" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            <input type="text" required value={vName} onChange={(e) => setVName(e.target.value)} placeholder="Vendor Legal Name" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="text" value={vPhone} onChange={(e) => setVPhone(e.target.value)} placeholder="Contact Phone" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="text" value={vGstin} onChange={(e) => setVGstin(e.target.value)} placeholder="GSTIN (Optional)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Add Vendor
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: BUDGETS VS COMMITTED VS ACTUAL */}
      {activeTab === 'budgets' && (
        <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 text-xs">
          <h4 className="text-sm font-bold text-ink-primary">Annual, Hostel, Mess & Lab Budgets (Zero Double-Counting Formula)</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {budgetRows.map(({ budget, metrics }) => (
              <div key={budget.id} className="p-4 rounded-xl border border-line space-y-2.5">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-bold text-sm text-ink-primary">{budget.name}</div>
                    <div className="text-[10px] text-ink-muted">{budget.department} • Cost Center {budget.costCenter} • FY {budget.financialYear}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${metrics.isOverBudget ? 'bg-rose-100 text-rose-800' : metrics.thresholdBreached ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
                    {metrics.utilizationPct}% Utilized
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full rounded-full ${metrics.isOverBudget ? 'bg-rose-600' : 'bg-teal-700'}`} style={{ width: `${Math.min(100, metrics.utilizationPct)}%` }} />
                </div>
                <div className="grid grid-cols-4 gap-2 text-center pt-1 font-mono tabular-nums">
                  <div className="p-2 rounded-lg bg-surface-subtle">
                    <span className="text-[9px] text-ink-muted block font-sans">Approved</span>
                    <strong>{fmt(metrics.approvedBudget)}</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-surface-subtle">
                    <span className="text-[9px] text-ink-muted block font-sans">Actual Bills</span>
                    <strong>{fmt(metrics.actualExpenditure)}</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-surface-subtle">
                    <span className="text-[9px] text-ink-muted block font-sans">Open POs</span>
                    <strong>{fmt(metrics.committedAmount)}</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-surface-subtle">
                    <span className="text-[9px] text-ink-muted block font-sans">Available</span>
                    <strong className={metrics.availableBalance < 0 ? 'text-rose-600' : 'text-teal-700'}>{fmt(metrics.availableBalance)}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: PETTY CASH IMPREST & STAFF ADVANCES */}
      {activeTab === 'pettycash' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {pettyCashFunds.map((f) => (
            <div key={f.id} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-sm font-bold text-ink-primary">{f.name}</h4>
                  <div className="text-[11px] text-ink-muted">Custodian: {f.custodianName} • Max Limit: {fmt(f.maxLimit)}</div>
                </div>
                <div className="text-right font-mono">
                  <span className="text-[10px] text-ink-muted block">Cash Float</span>
                  <strong className="text-base text-teal-700">{fmt(f.currentBalance)}</strong>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <select value={pcType} onChange={(e) => setPcType(e.target.value as typeof pcType)} className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-semibold">
                  <option value="EXPENSE">Petty Expense</option>
                  <option value="REPLENISHMENT">Replenish Fund</option>
                </select>
                <input type="number" min={1} value={pcAmount} onChange={(e) => setPcAmount(e.target.value)} className="w-24 px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-mono" />
                <input type="text" value={pcPurpose} onChange={(e) => setPcPurpose(e.target.value)} placeholder="Purpose..." className="flex-1 px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle" />
                <button
                  onClick={() => {
                    const r = recordPettyCashTxn(f.id, pcType, Number(pcAmount) || 0, pcPurpose || 'Petty cash entry', pcRef || `PC-${Date.now().toString().slice(-4)}`, actorName);
                    flash(r.ok, r.ok ? 'Petty cash register updated.' : r.error || '');
                    setPcPurpose('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold"
                >
                  Post
                </button>
              </div>

              <div className="divide-y divide-line max-h-48 overflow-y-auto">
                {f.transactions.map((tx) => (
                  <div key={tx.id} className="py-2 flex justify-between">
                    <div>
                      <span className="font-semibold">{tx.purpose}</span>
                      <div className="text-[10px] text-ink-muted">{tx.date} • {tx.type} • {tx.actor}</div>
                    </div>
                    <span className={`font-mono font-bold ${tx.type === 'EXPENSE' ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {tx.type === 'EXPENSE' ? '-' : '+'}{fmt(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-ink-primary">Staff & Faculty Advances ({staffAdvances.length})</h4>
              <button
                onClick={() => {
                  requestStaffAdvance({
                    employeeId: 'tch-4',
                    employeeName: 'Julian Henderson',
                    department: 'Humanities',
                    advanceType: 'TRAVEL',
                    requestedAmount: 8000,
                    monthlyInstallmentDeduction: 2000,
                    reason: 'Academic conference travel advance',
                  });
                  flash(true, 'Staff travel advance requested.');
                }}
                className="px-3 py-1.5 rounded-lg bg-teal-700 text-white font-semibold"
              >
                + Request Advance
              </button>
            </div>
            <div className="space-y-2">
              {staffAdvances.map((adv) => (
                <div key={adv.id} className="p-3 rounded-xl border border-line flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{adv.advanceNo} — {adv.employeeName}</div>
                    <div className="text-[10px] text-ink-muted">
                      {adv.advanceType} • Approved: {fmt(adv.approvedAmount || adv.requestedAmount)} • Balance: {fmt(adv.outstandingAmount)} • EMI: {fmt(adv.monthlyInstallmentDeduction)}/mo
                    </div>
                  </div>
                  {adv.status === 'REQUESTED' ? (
                    <button onClick={() => approveStaffAdvance(adv.id, true, actorName)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold">
                      Disburse
                    </button>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-surface-subtle border border-line font-bold text-[10px]">{adv.status}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: PAYROLL PROCESSING & PAYSLIPS */}
      {activeTab === 'payroll' && (
        <div className="space-y-4 text-xs">
          <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-ink-primary">Monthly Payroll Runs</span>
              <input type="month" value={payMonth} onChange={(e) => setPayMonth(e.target.value)} className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
              <button
                onClick={() => {
                  const res = generatePayrollRun(payMonth, actorName);
                  flash(res.ok, res.ok ? `Generated payroll run ${res.runNo} from Faculty Substitutes & Hostel Attendance.` : res.error || '');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-teal-700 text-white font-semibold"
              >
                + Generate Payroll Run
              </button>
              <Link
                href="/payroll"
                className="px-3.5 py-1.5 rounded-xl bg-indigo-50 text-primary border border-indigo-200 font-semibold hover:bg-indigo-100 transition"
              >
                Open PagarBook Payroll Pro &rarr;
              </Link>
            </div>

            {activeRun && (
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-surface-subtle border border-line font-mono font-bold">
                  {activeRun.runNo} • {activeRun.status}
                </span>
                {activeRun.status === 'REVIEW' && (
                  <button
                    onClick={() => {
                      const res = reviewOrDisbursePayroll(activeRun.id, 'APPROVE', 'Dr. Alistair (Principal Office)');
                      flash(res.ok, res.ok ? `Approved ${activeRun.runNo}.` : res.error || '');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-semibold"
                  >
                    Approve Payroll
                  </button>
                )}
                {activeRun.status === 'APPROVED' && (
                  <button
                    onClick={() => {
                      const res = reviewOrDisbursePayroll(activeRun.id, 'DISBURSE', actorName);
                      flash(res.ok, res.ok ? `Disbursed ${activeRun.runNo} & posted Salary GL + Staff Advance Recovery.` : res.error || '');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold"
                  >
                    Disburse Salary & Post GL
                  </button>
                )}
              </div>
            )}
          </div>

          {activeRun && (
            <div className="bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
              <div className="p-4 border-b border-line bg-surface-subtle flex flex-wrap justify-between items-center gap-2">
                <span className="font-bold text-ink-primary">{activeRun.runNo} ({activeRun.monthYear})</span>
                <div className="font-mono space-x-4">
                  <span>Gross: <strong>{fmt(activeRun.totalGross)}</strong></span>
                  <span>Deductions: <strong className="text-rose-600">{fmt(activeRun.totalDeductions)}</strong></span>
                  <span>Net Payable: <strong className="text-teal-700">{fmt(activeRun.totalNetPay)}</strong></span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                      <th className="py-3 px-4">Employee & Type</th>
                      <th className="py-3 px-4 text-right">Days / LOP</th>
                      <th className="py-3 px-4 text-right">Sub Bonus</th>
                      <th className="py-3 px-4 text-right">Gross</th>
                      <th className="py-3 px-4 text-right">EPF / PT / TDS</th>
                      <th className="py-3 px-4 text-right">Adv Rec</th>
                      <th className="py-3 px-4 text-right">Net Pay</th>
                      <th className="py-3 px-4 text-right">Payslip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {activeRun.lines.map((l) => (
                      <tr key={l.employeeId} className="hover:bg-surface-subtle/50">
                        <td className="py-3 px-4">
                          <div className="font-bold text-ink-primary">{l.employeeName}</div>
                          <div className="text-[10px] text-ink-muted">{l.employeeType} • {l.department}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono">{l.presentDays}/{l.workingDays} (LOP {l.lopDays})</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-700">{l.substituteBonus > 0 ? `+${fmt(l.substituteBonus)}` : '—'}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{fmt(l.grossEarnings)}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-600">{fmt(l.epfDeduction + l.esiDeduction + l.ptDeduction + l.tdsDeduction)}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{l.advanceRecovery > 0 ? fmt(l.advanceRecovery) : '—'}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-ink-primary">{fmt(l.netPay)}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setSelectedPayslipEmp(selectedPayslipEmp === l.employeeId ? null : l.employeeId)}
                            className="px-2.5 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle font-semibold"
                          >
                            {l.payslipNo}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {selectedPayslipEmp && (() => {
                const line = activeRun.lines.find((x) => x.employeeId === selectedPayslipEmp);
                if (!line) return null;
                return (
                  <div className="p-4 bg-white border-t border-line flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="font-bold text-sm">Salary Slip Preview — {line.employeeName} ({line.payslipNo})</div>
                      <div className="text-[11px] text-slate-600">
                        Gross: {fmt(line.grossEarnings)} • EPF: {fmt(line.epfDeduction)} • PT: {fmt(line.ptDeduction)} • TDS: {fmt(line.tdsDeduction)} • Advance Recovery: {fmt(line.advanceRecovery)} • Net Credited: <strong>{fmt(line.netPay)}</strong>
                      </div>
                    </div>
                    <button onClick={() => typeof window !== 'undefined' && window.print()} className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-semibold inline-flex items-center gap-1.5">
                      <Printer className="w-3.5 h-3.5" /> Print Payslip PDF
                    </button>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: INSTITUTIONAL GRANTS, DONATIONS & ENDOWMENTS */}
      {activeTab === 'grants' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle flex justify-between items-center">
              <span className="font-bold text-ink-primary">Grants, Donations & Restricted Endowment Register</span>
              <span className="font-mono font-bold text-teal-800">
                Unutilized Conditional Liability (GL 2400): {fmt(grantsAndDonations.filter((g) => g.isConditional).reduce((s, g) => s + g.balanceAmount, 0))}
              </span>
            </div>
            <div className="divide-y divide-line">
              {grantsAndDonations.map((g) => (
                <div key={g.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-ink-primary">
                      <span className="font-mono text-teal-800 mr-2">{g.referenceNo}</span>
                      {g.donorName}
                    </div>
                    <div className="text-[11px] text-ink-secondary">{g.fundType.replace(/_/g, ' ')} • {g.purpose} • GL {g.glAccountCode}</div>
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <div className="text-right">
                      <div className="font-bold text-ink-primary">{fmt(g.receivedAmount)}</div>
                      {g.isConditional && <div className="text-[10px] text-amber-800">Bal: {fmt(g.balanceAmount)}</div>}
                    </div>
                    {g.isConditional && g.balanceAmount > 0 && (
                      <button
                        onClick={async () => {
                          const recognizeAmt = Math.min(g.balanceAmount, 100000);
                          if (financeApi.isConnected()) {
                            try { await financeApi.utilizeGrant(g.id, recognizeAmt, 'Milestone utilization recognized'); } catch {}
                          }
                          const res = utilizeConditionalGrant(g.id, recognizeAmt, 'Milestone utilization recognized', actorName);
                          flash(res.ok, res.ok ? `Recognized ${fmt(recognizeAmt)} grant income (Dr 2400 / Cr 4103).` : res.error || '');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-sans font-semibold text-[11px]"
                      >
                        Recognize Utilization
                      </button>
                    )}
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${g.status === 'UTILIZED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                      {g.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const payload = {
                fundType: grType,
                donorName: grDonor.trim(),
                purpose: grPurpose.trim(),
                isConditional: grConditional,
                receivedAmount: Number(grAmount) || 0,
              };
              if (financeApi.isConnected()) {
                try { await financeApi.recordGrant(payload); } catch {}
              }
              recordGrantOrDonation({ ...payload, actor: actorName });
              setGrDonor('');
              setGrPurpose('');
              flash(true, `Recorded ${grType.replace(/_/g, ' ')} (${grConditional ? 'Liability GL 2400' : 'Recognized Fund/Income'}).`);
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Record Grant / Donation</h4>
            <select value={grType} onChange={(e) => setGrType(e.target.value as GrantFundType)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
              <option value="DONATION">Donation / Sponsorship</option>
              <option value="GOVERNMENT_GRANT">Government Grant</option>
              <option value="RESEARCH_GRANT">Research Grant</option>
              <option value="ENDOWMENT">Restricted Endowment (Corpus)</option>
              <option value="CSR_FUND">CSR Institutional Fund</option>
              <option value="ALUMNI_CONTRIBUTION">Alumni Contribution</option>
            </select>
            <input type="text" required value={grDonor} onChange={(e) => setGrDonor(e.target.value)} placeholder="Donor / Ministry Name" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="text" required value={grPurpose} onChange={(e) => setGrPurpose(e.target.value)} placeholder="Grant / Fund Purpose" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="number" min={1} required value={grAmount} onChange={(e) => setGrAmount(e.target.value)} placeholder="Received Amount (INR)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono font-bold" />
            <label className="flex items-center gap-2 text-[11px] font-semibold text-ink-secondary">
              <input type="checkbox" checked={grConditional} onChange={(e) => setGrConditional(e.target.checked)} />
              Conditional Grant (Hold in Liability GL 2400 until utilized)
            </label>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Post Grant Receipt
            </button>
          </form>
        </div>
      )}

      {/* TAB 8: FIXED ASSETS REGISTER & MONTHLY DEPRECIATION */}
      {activeTab === 'assets' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle flex flex-wrap justify-between items-center gap-2">
              <span className="font-bold text-ink-primary">Institutional Fixed Assets Register (Gross Cost & Net Book Value)</span>
              <div className="flex items-center gap-2">
                <input type="month" value={faDeprPeriod} onChange={(e) => setFaDeprPeriod(e.target.value)} className="px-2.5 py-1 rounded-lg border border-line bg-white font-mono" />
                <button
                  onClick={async () => {
                    if (financeApi.isConnected()) {
                      try { await financeApi.runDepreciation(faDeprPeriod); } catch {}
                    }
                    const res = runMonthlyDepreciation(faDeprPeriod, actorName);
                    flash(true, `Posted ${fmt(res.totalDepreciation)} monthly depreciation across ${res.processedAssets} active asset(s).`);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold"
                >
                  Run Monthly Depreciation
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                    <th className="py-2.5 px-4">Code & Asset</th>
                    <th className="py-2.5 px-4">Method</th>
                    <th className="py-2.5 px-4 text-right">Gross Cost</th>
                    <th className="py-2.5 px-4 text-right">Accum. Depr</th>
                    <th className="py-2.5 px-4 text-right">Net Book Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono tabular-nums">
                  {fixedAssets.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 px-4 font-sans">
                        <div className="font-bold text-ink-primary">{a.assetCode} — {a.name}</div>
                        <div className="text-[10px] text-ink-muted">{a.category} • GL {a.glAssetCode} • Acq: {a.acquisitionDate}</div>
                      </td>
                      <td className="py-2.5 px-4 text-[10px] font-bold">{a.depreciationMethod} ({a.usefulLifeYears}y)</td>
                      <td className="py-2.5 px-4 text-right">{fmt(a.cost)}</td>
                      <td className="py-2.5 px-4 text-right text-rose-700">{fmt(a.accumulatedDepreciation)}</td>
                      <td className="py-2.5 px-4 text-right font-bold text-teal-800">{fmt(a.netBookValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const payload = {
                assetCode: faCode.trim().toUpperCase(),
                name: faName.trim(),
                category: faCat,
                acquisitionDate: new Date().toISOString().slice(0, 10),
                cost: Number(faCost) || 0,
                salvageValue: Math.round((Number(faCost) || 0) * 0.05),
                usefulLifeYears: Number(faLife) || 5,
                depreciationMethod: faMethod,
                annualRatePct: faMethod === 'WDV' ? 15 : Math.round(100 / Math.max(1, Number(faLife) || 5)),
              };
              if (financeApi.isConnected()) {
                try { await financeApi.registerFixedAsset({ ...payload, paymentMode: 'BANK_TRANSFER' }); } catch {}
              }
              registerFixedAsset(payload);
              setFaCode('');
              setFaName('');
              flash(true, `Capitalized fixed asset ${payload.assetCode} (${payload.name}).`);
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Capitalize New Fixed Asset</h4>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required value={faCode} onChange={(e) => setFaCode(e.target.value)} placeholder="Code (FA-LAB-04)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <select value={faCat} onChange={(e) => setFaCat(e.target.value as FixedAssetCategory)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
                <option value="LAB_EQUIPMENT">Lab Equipment (1503)</option>
                <option value="COMPUTERS">Computers & IT (1502)</option>
                <option value="FURNITURE">Furniture (1501)</option>
                <option value="LIBRARY_BOOKS">Library Books (1504)</option>
                <option value="BUILDING">Buildings (1505)</option>
                <option value="LAND">Campus Land (1506)</option>
                <option value="VEHICLE">Vehicles (1507)</option>
              </select>
            </div>
            <input type="text" required value={faName} onChange={(e) => setFaName(e.target.value)} placeholder="Asset Description" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <div className="grid grid-cols-3 gap-2">
              <input type="number" min={1} required value={faCost} onChange={(e) => setFaCost(e.target.value)} placeholder="Cost ₹" className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" min={1} max={100} value={faLife} onChange={(e) => setFaLife(e.target.value)} placeholder="Life (yrs)" className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <select value={faMethod} onChange={(e) => setFaMethod(e.target.value as 'SLM' | 'WDV')} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
                <option value="SLM">SLM</option>
                <option value="WDV">WDV</option>
              </select>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Capitalize Fixed Asset
            </button>
          </form>
        </div>
      )}

      {/* TAB 9: STORES & INVENTORY ACCOUNTING */}
      {activeTab === 'inventory' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle flex flex-wrap justify-between items-center gap-2">
              <span className="font-bold text-ink-primary">Institutional Stores & Inventory Valuation (GL 1200)</span>
              <div className="flex items-center gap-3 font-mono">
                <span className="text-teal-800 font-bold">Stock Value: {fmt(inventoryValuation.totalStockValue)}</span>
                {inventoryValuation.lowStockItemsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                    {inventoryValuation.lowStockItemsCount} Low Stock
                  </span>
                )}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                    <th className="py-2.5 px-4">Item</th>
                    <th className="py-2.5 px-4 text-right">Qty On Hand</th>
                    <th className="py-2.5 px-4 text-right">Unit Cost</th>
                    <th className="py-2.5 px-4 text-right">Total Value</th>
                    <th className="py-2.5 px-4 text-right">Movement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono tabular-nums">
                  {inventoryItems.map((it) => (
                    <tr key={it.id}>
                      <td className="py-2.5 px-4 font-sans">
                        <div className="font-bold text-ink-primary">{it.itemCode} — {it.name}</div>
                        <div className="text-[10px] text-ink-muted">{it.category.replace(/_/g, ' ')} • Reorder &le; {it.reorderLevel} {it.unit}</div>
                      </td>
                      <td className={`py-2.5 px-4 text-right font-bold ${it.quantityOnHand <= it.reorderLevel ? 'text-rose-700' : 'text-ink-primary'}`}>
                        {it.quantityOnHand} {it.unit}
                      </td>
                      <td className="py-2.5 px-4 text-right">{fmt(it.unitCost)}</td>
                      <td className="py-2.5 px-4 text-right font-bold text-teal-800">{fmt(it.totalValue)}</td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex gap-1.5 font-sans">
                          <button
                            onClick={async () => {
                              if (financeApi.isConnected()) {
                                try { await financeApi.recordInventoryMovement(it.id, { movementType: 'PURCHASE_IN', quantity: 10, notes: 'Stores replenishment' }); } catch {}
                              }
                              const res = recordInventoryMovement(it.id, 'PURCHASE_IN', 10, actorName);
                              flash(res.ok, res.ok ? `Added +10 ${it.unit} to ${it.itemCode}.` : res.error || '');
                            }}
                            className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold"
                          >
                            +10 In
                          </button>
                          <button
                            onClick={async () => {
                              if (financeApi.isConnected()) {
                                try { await financeApi.recordInventoryMovement(it.id, { movementType: 'ISSUE_OUT', quantity: 5, notes: 'Department issue' }); } catch {}
                              }
                              const res = recordInventoryMovement(it.id, 'ISSUE_OUT', 5, actorName);
                              flash(res.ok, res.ok ? `Issued -5 ${it.unit} from ${it.itemCode} (GL ${it.glExpenseCode}).` : res.error || '');
                            }}
                            className="px-2 py-1 rounded border border-line bg-surface-subtle text-[10px] font-semibold"
                          >
                            -5 Issue
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const payload = {
                itemCode: invCode.trim().toUpperCase(),
                name: invName.trim(),
                category: invCat,
                unit: invUnit.trim() || 'Units',
                quantityOnHand: Number(invQty) || 0,
                reorderLevel: Number(invReorder) || 10,
                unitCost: Number(invCost) || 0,
              };
              if (financeApi.isConnected()) {
                try { await financeApi.upsertInventoryItem(payload); } catch {}
              }
              upsertInventoryItem(payload);
              setInvCode('');
              setInvName('');
              flash(true, `Added store item ${payload.itemCode} (${payload.name}).`);
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Add Store / Stock Item</h4>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required value={invCode} onChange={(e) => setInvCode(e.target.value)} placeholder="Code (STR-UNI-01)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <select value={invCat} onChange={(e) => setInvCat(e.target.value as InventoryCategory)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
                <option value="MESS_PROVISIONS">Mess Provisions</option>
                <option value="LAB_CONSUMABLES">Lab Consumables</option>
                <option value="STATIONERY_BOOKS">Stationery & Books</option>
                <option value="SPORTS_GEAR">Sports Gear</option>
                <option value="UNIFORMS">Uniforms</option>
                <option value="MAINTENANCE_STORES">Maintenance Stores</option>
              </select>
            </div>
            <input type="text" required value={invName} onChange={(e) => setInvName(e.target.value)} placeholder="Item Description" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={invUnit} onChange={(e) => setInvUnit(e.target.value)} placeholder="Unit (Kg/Box)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <input type="number" min={0} value={invCost} onChange={(e) => setInvCost(e.target.value)} placeholder="Unit Cost ₹" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" min={0} value={invQty} onChange={(e) => setInvQty(e.target.value)} placeholder="Opening Qty" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" min={0} value={invReorder} onChange={(e) => setInvReorder(e.target.value)} placeholder="Reorder Level" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Save Inventory Item
            </button>
          </form>
        </div>
      )}
    </FinanceShell>
  );
}
