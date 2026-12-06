'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { BedDouble, Bus, ShieldAlert, UtensilsCrossed } from 'lucide-react';
import {
  computeMessAnalytics,
  computeTransportRouteProfitability,
  HostelChargeType,
} from '@businessos/shared';
import { financeApi } from '@/lib/finance-api';
import { useFinanceStore } from '@/store/finance-store';
import { FinanceShell, useFinanceContext } from '@/components/finance/FinanceShell';

type Tab = 'hostel' | 'mess' | 'transport' | 'deposits';

export default function ResidentialCollegeAccountingPage() {
  const { fmt, actorName } = useFinanceContext();
  const {
    accounts,
    hostelCharges,
    messDiningLogs,
    transportRoutes,
    depositLedgers,
    recordHostelCharge,
    recordMessLog,
    upsertTransportRoute,
    recordCautionDeposit,
    settleCautionDeposit,
    hydrateResidentialFromBackend,
  } = useFinanceStore();

  const [activeTab, setActiveTab] = useState<Tab>('hostel');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const flash = (ok: boolean, text: string) => {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 4000);
  };

  useEffect(() => {
    let cancelled = false;
    if (!financeApi.isConnected()) return;
    (async () => {
      try {
        const [h, m, t, d] = await Promise.all([
          financeApi.fetchHostelCharges(),
          financeApi.fetchMessLogs(),
          financeApi.fetchTransportRoutes(),
          financeApi.fetchDepositLedgers(),
        ]);
        if (cancelled) return;
        hydrateResidentialFromBackend({
          hostelCharges: h || undefined,
          messDiningLogs: m?.logs || undefined,
          transportRoutes: t?.routes || undefined,
          depositLedgers: d || undefined,
        });
      } catch {
        // Keep workspace data offline
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateResidentialFromBackend]);

  // Hostel Form
  const [hstStudentId, setHstStudentId] = useState(accounts[0]?.studentId || '');
  const [hstBlock, setHstBlock] = useState('Ramanujan Boys Hostel');
  const [hstRoom, setHstRoom] = useState('B-204');
  const [hstType, setHstType] = useState<HostelChargeType>('ELECTRICITY');
  const [hstMonth, setHstMonth] = useState('2026-12');
  const [hstAmount, setHstAmount] = useState('1200');
  const [hstDesc, setHstDesc] = useState('');

  // Mess Form
  const [mesMonth, setMesMonth] = useState('2026-12');
  const [mesHostellers, setMesHostellers] = useState('345');
  const [mesMeals, setMesMeals] = useState('39500');
  const [mesBilledRev, setMesBilledRev] = useState('1210000');
  const [mesGuestRev, setMesGuestRev] = useState('16500');
  const [mesCost, setMesCost] = useState('955000');
  const [mesWasteKg, setMesWasteKg] = useState('120');
  const [mesWasteCost, setMesWasteCost] = useState('14400');

  // Transport Form
  const [trnCode, setTrnCode] = useState('RT-02');
  const [trnName, setTrnName] = useState('Airport – Campus Shuttle');
  const [trnVeh, setTrnVeh] = useState('OD-02-CD-8821');
  const [trnDriver, setTrnDriver] = useState('Suresh Behera');
  const [trnStudents, setTrnStudents] = useState('40');
  const [trnRev, setTrnRev] = useState('100000');
  const [trnSalary, setTrnSalary] = useState('22000');
  const [trnFuel, setTrnFuel] = useState('31000');
  const [trnMaint, setTrnMaint] = useState('5000');
  const [trnIns, setTrnIns] = useState('4000');
  const [trnDep, setTrnDep] = useState('10000');

  // Deposit Form
  const [depStudentId, setDepStudentId] = useState(accounts[0]?.studentId || '');
  const [depType, setDepType] = useState<'HOSTEL_CAUTION' | 'SECURITY' | 'MESS_CAUTION'>('HOSTEL_CAUTION');
  const [depAmt, setDepAmt] = useState('10000');
  const [depRef, setDepRef] = useState('');

  const messAnalytics = useMemo(() => computeMessAnalytics(messDiningLogs), [messDiningLogs]);
  const transportAnalytics = useMemo(() => computeTransportRouteProfitability(transportRoutes), [transportRoutes]);

  return (
    <FinanceShell
      title="Residential College Accounting — Hostel, Mess, Transport & Deposits"
      subtitle="Room-wise hostel billing & transfers, per-meal mess costing & wastage, route profitability & refundable liability ledgers (GL 2011)"
      activeSectionLabel="RESIDENTIAL ACCOUNTING"
    >
      {msg && (
        <div className={`p-3 rounded-xl border text-xs font-semibold ${msg.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
          {msg.text}
        </div>
      )}

      {/* TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto bg-surface-card p-1.5 rounded-2xl border border-line shadow-card text-xs">
        {[
          { id: 'hostel' as const, label: `Hostel Billing (${hostelCharges.length})`, icon: BedDouble },
          { id: 'mess' as const, label: `Mess & Dining (${messDiningLogs.length})`, icon: UtensilsCrossed },
          { id: 'transport' as const, label: `Transport Fleet (${transportRoutes.length})`, icon: Bus },
          { id: 'deposits' as const, label: `Caution Deposit Liability (${depositLedgers.length})`, icon: ShieldAlert },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold whitespace-nowrap transition ${
                activeTab === t.id ? 'bg-teal-700 text-white' : 'text-ink-secondary hover:bg-surface-subtle'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: HOSTEL BILLING & ROOM TRANSFER ADJUSTMENTS */}
      {activeTab === 'hostel' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle font-bold text-ink-primary">
              Hostel Room-Wise Charges, Utilities & Transfer Adjustments
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                    <th className="py-2.5 px-4">Voucher</th>
                    <th className="py-2.5 px-4">Scholar & Room</th>
                    <th className="py-2.5 px-4">Charge Type</th>
                    <th className="py-2.5 px-4">Month</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {hostelCharges.length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-ink-muted">No supplemental hostel charges posted yet.</td></tr>
                  ) : hostelCharges.map((h) => (
                    <tr key={h.id} className="hover:bg-surface-subtle/40">
                      <td className="py-2.5 px-4 font-mono font-bold text-teal-800">{h.voucherNo}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-ink-primary">{h.studentName} ({h.rollNo})</div>
                        <div className="text-[10px] text-ink-muted">{h.hostelBlockName} • Room {h.roomNumber}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-surface-subtle border border-line text-[10px] font-bold">{h.chargeType}</span>
                        <div className="text-[10px] text-ink-muted mt-0.5">{h.description}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono">{h.billingMonth}</td>
                      <td className={`py-2.5 px-4 text-right font-mono font-bold ${h.amount < 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {fmt(h.amount)}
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
              const sid = hstStudentId || accounts[0]?.studentId;
              if (!sid) return;
              const payload = {
                studentId: sid,
                hostelBlockName: hstBlock,
                roomNumber: hstRoom,
                chargeType: hstType,
                billingMonth: hstMonth,
                amount: Number(hstAmount) || 0,
                description: hstDesc.trim() || `${hstType} for ${hstMonth}`,
              };
              if (financeApi.isConnected()) {
                try { await financeApi.recordHostelCharge(payload); } catch {}
              }
              const res = recordHostelCharge({ ...payload, actor: actorName });
              flash(res.ok, res.ok ? `Posted hostel ${hstType} voucher.` : res.error || '');
              if (res.ok) setHstDesc('');
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Post Hostel Charge / Transfer Credit</h4>
            <select value={hstStudentId || accounts[0]?.studentId || ''} onChange={(e) => setHstStudentId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              {accounts.slice(0, 40).map((a) => (
                <option key={a.studentId} value={a.studentId}>{a.studentName} ({a.rollNo})</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={hstBlock} onChange={(e) => setHstBlock(e.target.value)} placeholder="Block Name" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <input type="text" value={hstRoom} onChange={(e) => setHstRoom(e.target.value)} placeholder="Room #" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={hstType} onChange={(e) => setHstType(e.target.value as HostelChargeType)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
                <option value="HOSTEL_RENT">Hostel Rent</option>
                <option value="ELECTRICITY">Electricity</option>
                <option value="WATER">Water</option>
                <option value="LAUNDRY">Laundry</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="PENALTY">Hostel Penalty</option>
                <option value="ROOM_TRANSFER_ADJUSTMENT">Room Transfer Adj (+/-)</option>
              </select>
              <input type="month" value={hstMonth} onChange={(e) => setHstMonth(e.target.value)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <input type="number" step="0.01" required value={hstAmount} onChange={(e) => setHstAmount(e.target.value)} placeholder="Amount (negative for room transfer credit)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono font-bold" />
            <input type="text" required value={hstDesc} onChange={(e) => setHstDesc(e.target.value)} placeholder="Description / meter reading / transfer ref..." className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Post Hostel Ledger Entry
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: MESS & DINING COSTING & WASTAGE */}
      {activeTab === 'mess' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 font-mono">
            <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
              <span className="text-[10px] font-sans uppercase font-bold text-ink-muted block">Total Mess Revenue</span>
              <strong className="text-base text-emerald-700">{fmt(messAnalytics.totalRevenue)}</strong>
            </div>
            <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
              <span className="text-[10px] font-sans uppercase font-bold text-ink-muted block">Food Expenditure</span>
              <strong className="text-base text-rose-700">{fmt(messAnalytics.totalFoodExpenditure)}</strong>
            </div>
            <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
              <span className="text-[10px] font-sans uppercase font-bold text-ink-muted block">Cost Per Meal</span>
              <strong className="text-base text-teal-800">{fmt(messAnalytics.avgCostPerMeal)}</strong>
            </div>
            <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
              <span className="text-[10px] font-sans uppercase font-bold text-ink-muted block">Cost Per Student</span>
              <strong className="text-base text-ink-primary">{fmt(messAnalytics.avgCostPerStudent)}</strong>
            </div>
            <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
              <span className="text-[10px] font-sans uppercase font-bold text-ink-muted block">Food Wastage Loss</span>
              <strong className="text-base text-amber-700">{fmt(messAnalytics.totalWastageCost)}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
              <div className="p-4 border-b border-line bg-surface-subtle font-bold text-ink-primary">Monthly Mess Operations & Meal Efficiency</div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                    <th className="py-2.5 px-4">Month / Block</th>
                    <th className="py-2.5 px-4 text-right">Meals</th>
                    <th className="py-2.5 px-4 text-right">Revenue</th>
                    <th className="py-2.5 px-4 text-right">Food Cost</th>
                    <th className="py-2.5 px-4 text-right">Wastage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono tabular-nums">
                  {messDiningLogs.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 px-4 font-sans">
                        <div className="font-bold">{m.monthKey} — {m.hostelBlockName}</div>
                        <div className="text-[10px] text-ink-muted">{m.activeHostellers} hostellers • {m.guestMealsCount} guest meals</div>
                      </td>
                      <td className="py-2.5 px-4 text-right">{m.mealsServed.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-right text-emerald-700">{fmt(m.messPlanBilledRevenue + m.guestMealRevenue)}</td>
                      <td className="py-2.5 px-4 text-right text-rose-700">{fmt(m.foodPurchaseCost)}</td>
                      <td className="py-2.5 px-4 text-right text-amber-700">{m.wastageKg}kg ({fmt(m.wastageCost)})</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const payload = {
                  monthKey: mesMonth,
                  hostelBlockName: 'All Hostels',
                  activeHostellers: Number(mesHostellers) || 0,
                  mealsServed: Number(mesMeals) || 0,
                  guestMealsCount: 100,
                  guestMealRevenue: Number(mesGuestRev) || 0,
                  messPlanBilledRevenue: Number(mesBilledRev) || 0,
                  foodPurchaseCost: Number(mesCost) || 0,
                  wastageKg: Number(mesWasteKg) || 0,
                  wastageCost: Number(mesWasteCost) || 0,
                };
                if (financeApi.isConnected()) {
                  try { await financeApi.recordMessLog(payload); } catch {}
                }
                recordMessLog({ ...payload, actor: actorName });
                flash(true, `Recorded Mess & Dining log for ${mesMonth}.`);
              }}
              className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-2.5 h-fit"
            >
              <h4 className="text-sm font-bold text-ink-primary">Log Monthly Mess Cost & Wastage</h4>
              <input type="month" value={mesMonth} onChange={(e) => setMesMonth(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={mesHostellers} onChange={(e) => setMesHostellers(e.target.value)} placeholder="Active Hostellers" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                <input type="number" value={mesMeals} onChange={(e) => setMesMeals(e.target.value)} placeholder="Total Meals" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={mesBilledRev} onChange={(e) => setMesBilledRev(e.target.value)} placeholder="Mess Revenue" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                <input type="number" value={mesGuestRev} onChange={(e) => setMesGuestRev(e.target.value)} placeholder="Guest Meal Rev" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              </div>
              <input type="number" value={mesCost} onChange={(e) => setMesCost(e.target.value)} placeholder="Food Purchase Cost (INR)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono font-bold" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={mesWasteKg} onChange={(e) => setMesWasteKg(e.target.value)} placeholder="Wastage Kg" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                <input type="number" value={mesWasteCost} onChange={(e) => setMesWasteCost(e.target.value)} placeholder="Wastage Cost ₹" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
                Save Mess Cost Log
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: TRANSPORT ROUTE PROFITABILITY */}
      {activeTab === 'transport' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle flex justify-between items-center">
              <span className="font-bold text-ink-primary">Route-Wise Transport P&L (Incl. Fuel, Driver Salary & Depreciation)</span>
              <span className={`font-mono font-bold ${transportAnalytics.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                Net Fleet P&L: {fmt(transportAnalytics.netProfit)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                    <th className="py-2.5 px-4">Route & Vehicle</th>
                    <th className="py-2.5 px-4 text-right">Students</th>
                    <th className="py-2.5 px-4 text-right">Revenue</th>
                    <th className="py-2.5 px-4 text-right">OpEx + Depr</th>
                    <th className="py-2.5 px-4 text-right">Net P&L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono tabular-nums">
                  {transportAnalytics.routes.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 px-4 font-sans">
                        <div className="font-bold">{r.routeCode} — {r.routeName}</div>
                        <div className="text-[10px] text-ink-muted">{r.vehicleNumber} • Driver: {r.driverName}</div>
                      </td>
                      <td className="py-2.5 px-4 text-right">{r.assignedStudents}</td>
                      <td className="py-2.5 px-4 text-right text-emerald-700">{fmt(r.monthlyFeeCollected)}</td>
                      <td className="py-2.5 px-4 text-right text-rose-700">{fmt(r.totalOperatingCost)}</td>
                      <td className={`py-2.5 px-4 text-right font-bold ${r.netProfit >= 0 ? 'text-teal-700' : 'text-rose-700'}`}>
                        {fmt(r.netProfit)} ({r.profitMarginPct}%)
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
                routeCode: trnCode.trim().toUpperCase(),
                routeName: trnName.trim(),
                vehicleNumber: trnVeh.trim(),
                driverName: trnDriver.trim(),
                assignedStudents: Number(trnStudents) || 0,
                monthlyFeeCollected: Number(trnRev) || 0,
                driverSalaryAllocated: Number(trnSalary) || 0,
                fuelExpense: Number(trnFuel) || 0,
                repairsAndMaintenance: Number(trnMaint) || 0,
                insuranceAndPermitCost: Number(trnIns) || 0,
                vehicleDepreciation: Number(trnDep) || 0,
                active: true,
              };
              if (financeApi.isConnected()) {
                try { await financeApi.upsertTransportRoute(payload); } catch {}
              }
              upsertTransportRoute(payload);
              flash(true, `Saved transport route ledger ${payload.routeCode}.`);
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-2.5 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Add / Update Route & Fleet Cost</h4>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required value={trnCode} onChange={(e) => setTrnCode(e.target.value)} placeholder="Route Code" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="text" required value={trnVeh} onChange={(e) => setTrnVeh(e.target.value)} placeholder="Vehicle Reg #" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <input type="text" required value={trnName} onChange={(e) => setTrnName(e.target.value)} placeholder="Route Name" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required value={trnDriver} onChange={(e) => setTrnDriver(e.target.value)} placeholder="Driver Name" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <input type="number" value={trnStudents} onChange={(e) => setTrnStudents(e.target.value)} placeholder="Students" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={trnRev} onChange={(e) => setTrnRev(e.target.value)} placeholder="Monthly Revenue ₹" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" value={trnSalary} onChange={(e) => setTrnSalary(e.target.value)} placeholder="Driver Salary ₹" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" value={trnFuel} onChange={(e) => setTrnFuel(e.target.value)} placeholder="Fuel Expense ₹" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" value={trnMaint} onChange={(e) => setTrnMaint(e.target.value)} placeholder="Repairs & Maint ₹" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" value={trnIns} onChange={(e) => setTrnIns(e.target.value)} placeholder="Insurance & Permit ₹" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" value={trnDep} onChange={(e) => setTrnDep(e.target.value)} placeholder="Depreciation ₹" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Save Route P&L
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: REFUNDABLE CAUTION DEPOSIT LIABILITY LEDGERS (GL 2010/2011) */}
      {activeTab === 'deposits' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle flex justify-between items-center">
              <span className="font-bold text-ink-primary">Refundable Caution Deposit Liability Register (GL 2010 / 2011)</span>
              <span className="font-mono font-bold text-amber-800">
                Total Held Liability: {fmt(depositLedgers.reduce((s, d) => s + d.balanceHeld, 0))}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                    <th className="py-2.5 px-4">Deposit #</th>
                    <th className="py-2.5 px-4">Scholar</th>
                    <th className="py-2.5 px-4">GL Liability</th>
                    <th className="py-2.5 px-4 text-right">Received</th>
                    <th className="py-2.5 px-4 text-right">Bal Held</th>
                    <th className="py-2.5 px-4 text-right">Exit Settlement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono tabular-nums">
                  {depositLedgers.length === 0 ? (
                    <tr><td colSpan={6} className="py-8 text-center text-ink-muted font-sans">No caution deposits recorded yet.</td></tr>
                  ) : depositLedgers.map((d) => (
                    <tr key={d.id}>
                      <td className="py-2.5 px-4 font-bold text-teal-800">{d.depositNo}</td>
                      <td className="py-2.5 px-4 font-sans">
                        <div className="font-semibold">{d.studentName}</div>
                        <div className="text-[10px] font-mono text-ink-muted">{d.rollNo} • {d.depositType}</div>
                      </td>
                      <td className="py-2.5 px-4">GL {d.glAccountCode}</td>
                      <td className="py-2.5 px-4 text-right">{fmt(d.receiptAmount)}</td>
                      <td className="py-2.5 px-4 text-right font-bold text-amber-800">{fmt(d.balanceHeld)}</td>
                      <td className="py-2.5 px-4 text-right">
                        {d.status === 'SETTLED' ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">SETTLED</span>
                        ) : (
                          <button
                            onClick={async () => {
                              const payload = {
                                damageRecoveryAmount: 0,
                                forfeitedAmount: 0,
                                refundAmount: d.balanceHeld,
                                settlementNotes: 'Full checkout No-Dues refund',
                              };
                              if (financeApi.isConnected()) {
                                try { await financeApi.settleCautionDeposit(d.id, payload); } catch {}
                              }
                              const res = settleCautionDeposit(d.id, { ...payload, actor: actorName });
                              flash(res.ok, res.ok ? `Settled & refunded ${d.depositNo}.` : res.error || '');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-sans font-semibold text-[10px]"
                          >
                            Settle Full Refund
                          </button>
                        )}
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
              const sid = depStudentId || accounts[0]?.studentId;
              if (!sid) return;
              const payload = {
                studentId: sid,
                depositType: depType,
                amount: Number(depAmt) || 0,
                mode: 'UPI',
                referenceNo: depRef.trim() || `DEP-${Date.now().toString().slice(-6)}`,
              };
              if (financeApi.isConnected()) {
                try { await financeApi.recordCautionDeposit(payload); } catch {}
              }
              const res = recordCautionDeposit({ studentId: sid, depositType: depType, amount: Number(depAmt) || 0, actor: actorName });
              flash(res.ok, res.ok ? `Recorded refundable ${depType} deposit into Liability Ledger.` : res.error || '');
              if (res.ok) setDepRef('');
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Receive Refundable Caution Deposit</h4>
            <p className="text-[11px] text-ink-muted">Classified strictly as Liability (GL 2010 / 2011), never as earned income.</p>
            <select value={depStudentId || accounts[0]?.studentId || ''} onChange={(e) => setDepStudentId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              {accounts.slice(0, 40).map((a) => (
                <option key={a.studentId} value={a.studentId}>{a.studentName} ({a.rollNo})</option>
              ))}
            </select>
            <select value={depType} onChange={(e) => setDepType(e.target.value as typeof depType)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
              <option value="HOSTEL_CAUTION">Hostel Caution Deposit (GL 2011)</option>
              <option value="MESS_CAUTION">Mess Caution Deposit (GL 2011)</option>
              <option value="SECURITY">General Security Deposit (GL 2010)</option>
            </select>
            <input type="number" min={1} required value={depAmt} onChange={(e) => setDepAmt(e.target.value)} placeholder="Deposit Amount ₹" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono font-bold" />
            <input type="text" value={depRef} onChange={(e) => setDepRef(e.target.value)} placeholder="UPI / Bank Reference #" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Record Liability Deposit
            </button>
          </form>
        </div>
      )}
    </FinanceShell>
  );
}
