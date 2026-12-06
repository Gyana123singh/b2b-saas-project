'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Printer,
  QrCode,
  Receipt,
  Search,
  Split,
  X,
} from 'lucide-react';
import {
  IPaymentTransaction,
  IStudentFeeAccount,
  PaymentMode,
  roundMoney,
} from '@businessos/shared';
import { financeApi } from '@/lib/finance-api';
import { useFinanceStore } from '@/store/finance-store';
import { useFinanceContext } from './FinanceShell';
import { TenantLetterhead } from '@/components/branding/TenantLetterhead';

const DENOMINATION_KEYS = ['500', '200', '100', '50', '20', '10'];

export function ReceiptPrintModal({
  payment,
  onClose,
}: {
  payment: IPaymentTransaction;
  onClose: () => void;
}) {
  const { fmt } = useFinanceContext();

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-card border border-line rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-teal-700" />
            <h3 className="text-sm font-bold text-ink-primary">Official Fee Receipt</h3>
          </div>
          <button onClick={onClose} className="text-ink-muted hover:text-ink-primary">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="border border-line rounded-xl p-4 space-y-4 bg-white text-slate-900">
          <TenantLetterhead
            documentTitle="Official Fee Receipt"
            documentSubtitle={payment.collectedAt.slice(0, 10)}
            referenceNumber={payment.receiptNo}
            scope="receipt"
            compact
          />

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase">Scholar</span>
              <span className="font-bold">{payment.studentName}</span>
              <span className="block text-[11px] text-slate-600 font-mono">Roll: {payment.rollNo}</span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block text-[10px] uppercase">Mode & Reference</span>
              <span className="font-bold">{payment.mode.replace(/_/g, ' ')}</span>
              <span className="block text-[11px] text-slate-600 font-mono">{payment.referenceNo}</span>
            </div>
          </div>

          <table className="w-full text-xs border-t border-b border-slate-200">
            <thead>
              <tr className="text-[10px] uppercase text-slate-500 border-b border-slate-200">
                <th className="py-1.5 text-left">Fee Head / Invoice</th>
                <th className="py-1.5 text-right">Applied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payment.allocations.length > 0 ? (
                payment.allocations.map((a, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5">
                      <span className="font-medium">{a.feeHeadName}</span>
                      <span className="text-[10px] text-slate-500 ml-1 font-mono">({a.invoiceNo})</span>
                    </td>
                    <td className="py-1.5 text-right font-mono tabular-nums font-semibold">
                      {fmt(a.amountApplied)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="py-1.5">Advance / Unallocated Fee Credit</td>
                  <td className="py-1.5 text-right font-mono tabular-nums font-semibold">{fmt(payment.amount)}</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="flex items-center justify-between pt-1">
            <div className="space-y-0.5 text-[10px] text-slate-500">
              <div className="flex items-center gap-1 font-mono font-bold text-slate-700">
                <QrCode className="w-3.5 h-3.5 text-teal-700" />
                <span>Token: {payment.qrVerificationToken}</span>
              </div>
              <div>Collected by: {payment.collectedBy} • Status: {payment.status}</div>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase text-slate-500 block">Total Paid</span>
              <span className="text-lg font-bold font-mono tabular-nums text-teal-800">{fmt(payment.amount)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-line text-xs font-semibold text-ink-secondary">
            Close
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function FeeCollectionModal({
  initialStudentId,
  onClose,
}: {
  initialStudentId?: string;
  onClose: () => void;
}) {
  const { isResidentialCollege, fmt, actorName } = useFinanceContext();
  const { accounts, invoices, settings, collectPayment, collectSchoolDemoPayment, schoolAccounts } = useFinanceStore();

  const activeList: IStudentFeeAccount[] = isResidentialCollege ? accounts : schoolAccounts;
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialStudentId || activeList.find((a) => a.totalOutstanding > 0)?.studentId || activeList[0]?.studentId || ''
  );

  const selectedAccount = useMemo(
    () => activeList.find((a) => a.studentId === selectedStudentId) || activeList[0],
    [activeList, selectedStudentId]
  );

  const studentInvoices = useMemo(
    () =>
      invoices.filter(
        (i) => i.studentId === selectedAccount?.studentId && i.status !== 'CANCELLED' && i.balanceAmount > 0
      ),
    [invoices, selectedAccount?.studentId]
  );

  const [amountStr, setAmountStr] = useState<string>(
    String(selectedAccount?.totalOutstanding || (isResidentialCollege ? 15000 : 450))
  );
  const [mode, setMode] = useState<PaymentMode>('UPI');
  const [refNo, setRefNo] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [chequeNo, setChequeNo] = useState('');
  const [instrumentDate, setInstrumentDate] = useState(new Date().toISOString().slice(0, 10));
  const [splitMode, setSplitMode] = useState<'FIFO' | 'MANUAL'>('FIFO');
  const [manualSplits, setManualSplits] = useState<Record<string, string>>({});
  const [cashDenoms, setCashDenoms] = useState<Record<string, number>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [issuedReceipt, setIssuedReceipt] = useState<IPaymentTransaction | null>(null);
  const [schoolSuccess, setSchoolSuccess] = useState(false);

  const filteredCandidates = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return activeList.slice(0, 15);
    return activeList
      .filter(
        (a) =>
          a.studentName.toLowerCase().includes(q) ||
          a.rollNo.toLowerCase().includes(q) ||
          a.admissionNo.toLowerCase().includes(q) ||
          a.parentPhone.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [activeList, studentQuery]);

  const handleSelectStudent = (sid: string) => {
    setSelectedStudentId(sid);
    const acc = activeList.find((a) => a.studentId === sid);
    if (acc) {
      setAmountStr(String(acc.totalOutstanding > 0 ? acc.totalOutstanding : isResidentialCollege ? 5000 : 200));
    }
    setManualSplits({});
    setErrorMsg(null);
  };

  const handleDenomChange = (denom: string, count: number) => {
    const next = { ...cashDenoms, [denom]: Math.max(0, count) };
    setCashDenoms(next);
    const total = DENOMINATION_KEYS.reduce((s, d) => s + Number(d) * (next[d] || 0), 0);
    if (total > 0) setAmountStr(String(total));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedAccount) return;
    const numericAmt = Number(amountStr);
    if (!Number.isFinite(numericAmt) || numericAmt <= 0) {
      setErrorMsg('Enter a valid positive collection amount.');
      return;
    }

    if (!isResidentialCollege) {
      collectSchoolDemoPayment(selectedAccount.studentId, numericAmt, mode, refNo.trim() || `TXN-${Date.now().toString().slice(-6)}`, actorName);
      setSchoolSuccess(true);
      setTimeout(() => onClose(), 1400);
      return;
    }

    const manualAllocList: { invoiceId: string; feeHeadId: string; amountApplied: number }[] = [];
    if (splitMode === 'MANUAL') {
      for (const inv of studentInvoices) {
        for (const li of inv.lineItems) {
          const val = Number(manualSplits[`${inv.id}::${li.feeHeadId}`] || 0);
          if (val > 0) {
            manualAllocList.push({ invoiceId: inv.id, feeHeadId: li.feeHeadId, amountApplied: val });
          }
        }
      }
      const sumManual = roundMoney(manualAllocList.reduce((s, x) => s + x.amountApplied, 0));
      if (sumManual > numericAmt) {
        setErrorMsg(`Head-wise split sum (${fmt(sumManual)}) exceeds entered payment (${fmt(numericAmt)}).`);
        return;
      }
    }

    const idemKey = `ui-${selectedAccount.studentId}-${numericAmt}-${mode}-${refNo || Date.now()}`;
    const finalRef = refNo.trim() || (mode === 'CASH' ? `CSH-${Date.now().toString().slice(-5)}` : `UTR-${Date.now().toString().slice(-6)}`);

    // Best-effort sync to backend persistent payment & GL receipt endpoint when online
    if (financeApi.isConnected()) {
      try {
        await financeApi.collectPayment({
          idempotencyKey: idemKey,
          studentId: selectedAccount.studentId,
          amount: numericAmt,
          mode,
          referenceNo: finalRef,
          bankName: mode === 'CHEQUE' || mode === 'DD' ? bankName : undefined,
          chequeNo: mode === 'CHEQUE' || mode === 'DD' ? chequeNo || finalRef : undefined,
          instrumentDate: mode === 'CHEQUE' || mode === 'DD' ? instrumentDate : undefined,
        });
      } catch {
        // Offline / student not yet synced to DB: proceed cleanly with local workspace receipt
      }
    }

    const res = collectPayment({
      idempotencyKey: idemKey,
      studentId: selectedAccount.studentId,
      amount: numericAmt,
      mode,
      referenceNo: finalRef,
      bankName: mode === 'CHEQUE' || mode === 'DD' ? bankName : undefined,
      chequeNo: mode === 'CHEQUE' || mode === 'DD' ? chequeNo || finalRef : undefined,
      instrumentDate: mode === 'CHEQUE' || mode === 'DD' ? instrumentDate : undefined,
      cashDenominations: mode === 'CASH' ? cashDenoms : undefined,
      manualAllocations: manualAllocList.length > 0 ? manualAllocList : undefined,
      collectedBy: actorName,
      source: 'COUNTER',
    });

    if (!res.ok) {
      setErrorMsg(res.error || 'Could not record payment.');
      return;
    }
    if (res.payment) setIssuedReceipt(res.payment);
  };

  if (issuedReceipt) {
    return <ReceiptPrintModal payment={issuedReceipt} onClose={onClose} />;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-card border border-line rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-teal-700" />
            <h3 className="text-sm font-bold text-ink-primary">
              Counter Fee Collection Desk ({isResidentialCollege ? 'INR ₹' : 'USD $'})
            </h3>
          </div>
          <button onClick={onClose} className="text-ink-muted hover:text-ink-primary">
            <X className="w-4 h-4" />
          </button>
        </div>

        {schoolSuccess ? (
          <div className="p-6 text-center space-y-2 bg-emerald-50 rounded-2xl border border-emerald-200">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <div className="text-sm font-bold text-ink-primary">School Fee Receipt Recorded</div>
            <div className="text-xs text-ink-secondary">Ledger updated for {selectedAccount?.studentName}.</div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Search & Pick Scholar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-ink-secondary font-semibold block mb-1">Find Scholar (Name / Roll / Phone)</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Type name or roll no..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-line bg-surface-subtle text-ink-primary focus:outline-none focus:border-teal-600"
                  />
                </div>
              </div>
              <div>
                <label className="text-ink-secondary font-semibold block mb-1">Select Student Account</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => handleSelectStudent(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-ink-primary font-semibold focus:outline-none focus:border-teal-600"
                >
                  {filteredCandidates.map((a) => (
                    <option key={a.studentId} value={a.studentId}>
                      {a.rollNo} — {a.studentName} (Due: {fmt(a.totalOutstanding)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Selected Account Summary */}
            {selectedAccount && (
              <div className="p-3.5 rounded-xl bg-surface-subtle border border-line grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-[10px] uppercase text-ink-muted block">Scholar</span>
                  <span className="font-bold text-ink-primary">{selectedAccount.studentName}</span>
                  <span className="block text-[10px] text-ink-secondary">
                    {selectedAccount.stream} • {selectedAccount.isHosteller ? selectedAccount.hostelBlockName || 'Hosteller' : 'Day Scholar'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-ink-muted block">Billed / Paid</span>
                  <span className="font-mono font-bold text-ink-primary tabular-nums">{fmt(selectedAccount.totalBilled)}</span>
                  <span className="block text-[10px] text-emerald-700 font-mono">Paid: {fmt(selectedAccount.totalCollected)}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-ink-muted block">Outstanding</span>
                  <span className={`font-mono font-bold tabular-nums ${selectedAccount.totalOutstanding > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {fmt(selectedAccount.totalOutstanding)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-ink-muted block">Advance Credit</span>
                  <span className="font-mono font-bold text-teal-700 tabular-nums">{fmt(selectedAccount.advanceCredit)}</span>
                </div>
              </div>
            )}

            {/* Amount & Mode */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-ink-secondary font-semibold block mb-1">
                  Collection Amount ({isResidentialCollege ? '₹ INR' : '$ USD'})
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-ink-primary font-mono font-bold text-sm focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="text-ink-secondary font-semibold block mb-1">Payment Mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as PaymentMode)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-ink-primary focus:outline-none focus:border-teal-600"
                >
                  <option value="UPI">UPI Instant (GPay / PhonePe)</option>
                  <option value="DYNAMIC_UPI_QR">Dynamic UPI QR</option>
                  <option value="NET_BANKING">Net Banking</option>
                  <option value="NEFT">NEFT / RTGS / IMPS</option>
                  <option value="CARD">Debit / Credit Card POS</option>
                  <option value="CASH">Cash Over Counter</option>
                  <option value="CHEQUE">Bank Cheque (Pending Clearance)</option>
                  <option value="DD">Demand Draft (Pending Clearance)</option>
                </select>
              </div>
              <div>
                <label className="text-ink-secondary font-semibold block mb-1">UTR / Txn Reference</label>
                <input
                  type="text"
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                  placeholder={mode === 'CASH' ? 'Auto Cash Ref' : 'e.g. UTR-9012448'}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono text-ink-primary focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>

            {/* Dynamic UPI QR Preview */}
            {mode === 'DYNAMIC_UPI_QR' && isResidentialCollege && selectedAccount && (
              <div className="p-3.5 rounded-xl border border-teal-200 bg-teal-50/40 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="font-bold text-teal-900">Dynamic Campus UPI QR Ready</div>
                  <div className="text-[11px] text-teal-700 font-mono">
                    VPA: {settings.upiVpa} • Amount: {fmt(Number(amountStr) || 0)}
                  </div>
                  <div className="text-[10px] text-ink-muted">Ref: {selectedAccount.rollNo} • Auto-reconciles via UTR</div>
                </div>
                <div className="p-2 bg-white border border-teal-200 rounded-xl">
                  <QrCode className="w-12 h-12 text-teal-800" />
                </div>
              </div>
            )}

            {/* Cheque / DD Specific Fields */}
            {(mode === 'CHEQUE' || mode === 'DD') && (
              <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-amber-50/60 border border-amber-200">
                <div>
                  <label className="text-amber-900 font-semibold block mb-1">Cheque / DD No.</label>
                  <input
                    type="text"
                    required
                    value={chequeNo}
                    onChange={(e) => setChequeNo(e.target.value)}
                    placeholder="#004192"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-amber-200 bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-amber-900 font-semibold block mb-1">Drawee Bank</label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-amber-200 bg-white"
                  />
                </div>
                <div>
                  <label className="text-amber-900 font-semibold block mb-1">Instrument Date</label>
                  <input
                    type="date"
                    value={instrumentDate}
                    onChange={(e) => setInstrumentDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-amber-200 bg-white"
                  />
                </div>
              </div>
            )}

            {/* Cash Counter Denomination Helper */}
            {mode === 'CASH' && isResidentialCollege && (
              <div className="p-3 rounded-xl border border-line bg-surface-subtle">
                <div className="text-[11px] font-bold text-ink-primary mb-2">Cash Denomination Count (Optional Helper)</div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {DENOMINATION_KEYS.map((d) => (
                    <div key={d} className="bg-surface-card border border-line rounded-lg p-1.5 text-center">
                      <div className="text-[10px] font-bold text-ink-secondary">₹{d} ×</div>
                      <input
                        type="number"
                        min={0}
                        value={cashDenoms[d] || ''}
                        onChange={(e) => handleDenomChange(d, Number(e.target.value))}
                        placeholder="0"
                        className="w-full text-center font-mono font-bold text-ink-primary bg-transparent focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Split Allocation across Invoices / Fee Heads */}
            {isResidentialCollege && studentInvoices.length > 0 && (
              <div className="border border-line rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink-primary flex items-center gap-1.5">
                    <Split className="w-3.5 h-3.5 text-teal-700" />
                    <span>Invoice & Fee Head Allocation</span>
                  </span>
                  <div className="inline-flex rounded-lg bg-surface-subtle p-0.5 border border-line text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSplitMode('FIFO')}
                      className={`px-2 py-0.5 rounded-md font-semibold ${splitMode === 'FIFO' ? 'bg-teal-700 text-white' : 'text-ink-secondary'}`}
                    >
                      Auto FIFO
                    </button>
                    <button
                      type="button"
                      onClick={() => setSplitMode('MANUAL')}
                      className={`px-2 py-0.5 rounded-md font-semibold ${splitMode === 'MANUAL' ? 'bg-teal-700 text-white' : 'text-ink-secondary'}`}
                    >
                      Manual Split
                    </button>
                  </div>
                </div>

                {splitMode === 'MANUAL' ? (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {studentInvoices.map((inv) =>
                      inv.lineItems
                        .filter((li) => li.balanceAmount > 0)
                        .map((li) => {
                          const key = `${inv.id}::${li.feeHeadId}`;
                          return (
                            <div key={key} className="flex items-center justify-between gap-2 text-[11px] p-1.5 rounded-lg bg-surface-subtle">
                              <span className="truncate">
                                <strong>{li.feeHeadName}</strong> <span className="text-ink-muted">({inv.invoiceNo} • Due {fmt(li.balanceAmount)})</span>
                              </span>
                              <input
                                type="number"
                                min={0}
                                max={li.balanceAmount}
                                placeholder="0"
                                value={manualSplits[key] || ''}
                                onChange={(e) => setManualSplits((prev) => ({ ...prev, [key]: e.target.value }))}
                                className="w-28 px-2 py-1 rounded border border-line bg-white font-mono text-right"
                              />
                            </div>
                          );
                        })
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-ink-muted">
                    Allocates automatically to oldest due invoices (penalties first). Any excess becomes Advance Credit.
                  </p>
                )}
              </div>
            )}

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">{errorMsg}</div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-line">
              <button type="button" onClick={onClose} className="px-4 py-2 text-ink-secondary hover:text-ink-primary font-semibold">
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold shadow-xs transition"
              >
                {mode === 'CHEQUE' || mode === 'DD' ? 'Record Pending Instrument' : 'Issue Receipt & Post Ledger'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
