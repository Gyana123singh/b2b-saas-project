'use client';

import React, { useState } from 'react';
import {
  BadgeCheck,
  CreditCard,
  IdCard,
  Printer,
  RefreshCcw,
  ShieldCheck,
} from 'lucide-react';
import { formatINR } from '@/store/campus-store';
import { useFinanceStore } from '@/store/finance-store';
import {
  IApplicationPayment,
  useCollegeAdmissionsStore,
} from '@/store/college-admissions-store';

export function PaymentsScholarshipsConfirmationView() {
  const {
    applications,
    payments,
    scholarships,
    recordPayment,
    retryFailedPayment,
    refundPayment,
    confirmFinalAdmission,
    confirmedStudentAccounts,
  } = useCollegeAdmissionsStore();

  const [selectedAppId, setSelectedAppId] = useState(applications[0]?.id ?? '');
  const [feeHead, setFeeHead] = useState<IApplicationPayment['feeHead']>('ADMISSION_FEE');
  const [amountINR, setAmountINR] = useState('30000');
  const [scholarshipId, setScholarshipId] = useState('');
  const [mode, setMode] = useState<IApplicationPayment['mode']>('UPI');
  const [simulateFail, setSimulateFail] = useState(false);
  const [paymentFeedback, setPaymentFeedback] = useState('');
  const [confirmFeedback, setConfirmFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const selectedApp = applications.find((a) => a.id === selectedAppId) ?? applications[0];
  const selectedSchol = scholarships.find((s) => s.id === scholarshipId);
  const rawAmt = Number(amountINR) || 0;
  const discountINR = selectedSchol
    ? selectedSchol.discountType === 'FLAT_INR'
      ? selectedSchol.value
      : Math.round((rawAmt * selectedSchol.value) / 100)
    : 0;

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    const res = recordPayment({
      idempotencyKey: `idem-${selectedApp.id}-${feeHead}-${Math.floor(Date.now() / 10000)}`,
      applicationId: selectedApp.id,
      feeHead,
      amountINR: rawAmt,
      discountINR,
      scholarshipName: selectedSchol?.name,
      mode,
      simulateFail,
    });
    if (res.ok) {
      setPaymentFeedback(
        res.duplicate
          ? `Idempotent guard: Already processed (${res.receiptNo}). No duplicate charge!`
          : `Payment successful! Issued Receipt ${res.receiptNo}.`,
      );
    } else {
      setPaymentFeedback(res.error ?? 'Payment failed');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* TOP: RECORD PAYMENT + SCHOLARSHIP + RECEIPTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handlePay} className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
          <h3 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-teal-700" />
            <span>Admission Fee Payment (INR)</span>
          </h3>
          <select value={selectedApp?.id} onChange={(e) => setSelectedAppId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold">
            {applications.map((a) => <option key={a.id} value={a.id}>{a.applicationNo} — {a.fullName}</option>)}
          </select>
          <select value={feeHead} onChange={(e) => setFeeHead(e.target.value as typeof feeHead)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
            <option value="APPLICATION_FEE">Application Fee (₹500)</option>
            <option value="REGISTRATION_FEE">Registration Fee (₹2,000)</option>
            <option value="ADMISSION_FEE">Admission Fee (₹25,000)</option>
            <option value="SECURITY_DEPOSIT">Security Deposit (₹5,000)</option>
            <option value="HOSTEL_FEE">Hostel Admission Fee (₹42,000)</option>
          </select>
          <input type="number" value={amountINR} onChange={(e) => setAmountINR(e.target.value)} placeholder="Gross Amount (INR)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
          <select value={scholarshipId} onChange={(e) => setScholarshipId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
            <option value="">No Scholarship / Discount</option>
            {scholarships.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.discountType === 'FLAT_INR' ? formatINR(s.value) : `${s.value}%`})</option>
            ))}
          </select>
          <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
            <option value="UPI">Online UPI (PhonePe / GPay)</option>
            <option value="NET_BANKING">Net Banking</option>
            <option value="CARD">Debit / Credit Card</option>
            <option value="CASH">Authorized Offline Cash</option>
            <option value="DD">Demand Draft (DD)</option>
          </select>
          <div className="p-2.5 rounded-xl bg-surface-subtle border border-line flex justify-between font-bold">
            <span>Net Payable:</span>
            <span className="text-teal-700">{formatINR(Math.max(0, rawAmt - discountINR))}</span>
          </div>
          <label className="flex items-center gap-2 text-ink-muted">
            <input type="checkbox" checked={simulateFail} onChange={(e) => setSimulateFail(e.target.checked)} />
            <span>Simulate gateway failure (for retry testing)</span>
          </label>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-bold">
            Record Idempotent Payment
          </button>
          {paymentFeedback && <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 font-semibold">{paymentFeedback}</div>}
        </form>

        {/* PAYMENTS LEDGER */}
        <div className="lg:col-span-2 bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
          <h3 className="text-sm font-bold text-ink-primary">Payment History, Receipts, Retry & Refunds</h3>
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {payments.map((p) => (
              <div key={p.id} className="p-3.5 rounded-2xl bg-surface-subtle border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-ink-primary">
                    {p.studentName} ({p.applicationNo}) • {p.feeHead.replace('_', ' ')}
                  </div>
                  <div className="text-ink-muted">
                    Net: <strong>{formatINR(p.netPayableINR)}</strong> • Paid: <strong>{formatINR(p.paidINR)}</strong> • {p.mode} • {p.receiptNo ?? 'No Receipt'}
                    {p.refundedINR > 0 ? ` • Refunded: ${formatINR(p.refundedINR)}` : ''}
                  </div>
                  {p.failureReason && <div className="text-red-600">{p.failureReason}</div>}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    p.status === 'SUCCESSFUL' ? 'bg-emerald-50 text-emerald-700' :
                    p.status === 'FAILED' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {p.status}
                  </span>
                  {p.status === 'FAILED' && (
                    <button onClick={() => retryFailedPayment(p.id)} className="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-bold inline-flex items-center gap-1">
                      <RefreshCcw className="w-3 h-3" /> Retry
                    </button>
                  )}
                  {p.status === 'SUCCESSFUL' && (
                    <>
                      <button onClick={() => typeof window !== 'undefined' && window.print()} className="px-2 py-1 rounded-lg border border-line bg-white font-semibold inline-flex items-center gap-1">
                        <Printer className="w-3 h-3" /> Receipt
                      </button>
                      <button onClick={() => refundPayment(p.id, 1000)} className="px-2 py-1 rounded-lg border border-red-200 text-red-600 font-semibold">
                        Refund ₹1k
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 16: ATOMIC FINAL ADMISSION CONFIRMATION */}
      <div className="bg-surface-card border-2 border-teal-500/30 rounded-3xl p-6 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-ink-primary flex items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-teal-700" />
              <span>Final Admission Confirmation & Student/Parent Account Provisioning</span>
            </h3>
            <p className="text-ink-muted">
              Verifies approval, mandatory docs, payment, offer & seat availability — generates Admission No, Student ID, ID Card, Roll No & Hostel Allocation exactly once.
            </p>
          </div>
          {selectedApp && (
            <button
              onClick={() => {
                const res = confirmFinalAdmission(selectedApp.id, 'Principal / Registrar');
                if (res.ok) {
                  useFinanceStore.getState().syncCrossModuleData();
                  setConfirmFeedback({
                    ok: true,
                    msg: `Confirmed! Admission No: ${res.admissionNo} • Student ID: ${res.studentId}. Payments synced to Unified Finance Ledger.`,
                  });
                } else {
                  setConfirmFeedback({ ok: false, msg: res.error ?? 'Pre-flight check failed' });
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shrink-0 inline-flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Confirm Admission for {selectedApp.applicationNo}</span>
            </button>
          )}
        </div>

        {confirmFeedback && (
          <div className={`p-3.5 rounded-2xl border font-bold ${confirmFeedback.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
            {confirmFeedback.msg}
          </div>
        )}

        {confirmedStudentAccounts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {confirmedStudentAccounts.map((acc) => (
              <div key={acc.studentId} className="p-4 rounded-2xl bg-gradient-to-br from-teal-900 to-slate-900 text-white space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm flex items-center gap-1.5"><IdCard className="w-4 h-4 text-teal-300" /> {acc.name}</span>
                  <span className="text-[10px] font-mono bg-teal-500/20 px-2 py-0.5 rounded">{acc.admissionNo}</span>
                </div>
                <div className="text-teal-200 text-[11px]">
                  Student ID: {acc.studentId} • Roll No: {acc.rollNo} • +2 {acc.stream} ({acc.section})
                </div>
                <div className="text-slate-200 text-[11px]">
                  Hostel: {acc.hostelRoom ?? 'Day Scholar'} • Student Login: {acc.studentLogin} • Parent Login: {acc.parentLogin}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
