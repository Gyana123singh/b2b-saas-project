'use client';

import React, { useMemo, useState } from 'react';
import { Check, FileCheck, QrCode, X } from 'lucide-react';
import { useWebCampusStore, WebGatePass } from '@/store/campus-store';

export default function LeaveApprovalsPage() {
  const { leaveRequests, gatePasses, wardenApproveLeave, wardenRejectLeave } = useWebCampusStore();
  const [filter, setFilter] = useState<'READY' | 'APPROVED' | 'ALL'>('READY');
  const [previewPass, setPreviewPass] = useState<WebGatePass | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'READY') return leaveRequests.filter((l) => l.status === 'PARENT_APPROVED');
    if (filter === 'APPROVED') return leaveRequests.filter((l) => l.status === 'WARDEN_APPROVED');
    return leaveRequests;
  }, [leaveRequests, filter]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary">
            <FileCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink-primary">Outing Approvals & QR Gate Passes</h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Student Request → Parent Approval → Warden Approval → Live QR Gate Pass
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(['READY', 'APPROVED', 'ALL'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                filter === tab ? 'bg-primary text-white border-primary' : 'bg-surface-subtle text-ink-secondary border-line'
              }`}
            >
              {tab === 'READY' ? 'Ready for Warden' : tab === 'APPROVED' ? 'Approved' : 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((req) => (
          <div key={req.id} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-ink-primary">{req.studentName}</h3>
                <p className="text-xs text-ink-muted">{req.rollNo} • {req.buildingName} Room {req.roomNumber}</p>
              </div>
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                req.status === 'WARDEN_APPROVED' ? 'bg-emerald-50 text-emerald-700' :
                req.status === 'PARENT_APPROVED' ? 'bg-blue-50 text-blue-700' :
                req.status === 'SUBMITTED' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
              }`}>
                {req.status.replace('_', ' ')}
              </span>
            </div>
            <div className="text-xs text-ink-secondary space-y-1">
              <div><strong>Type:</strong> {req.leaveType.replace('_', ' ')} ({req.fromDate} → {req.toDate})</div>
              <div><strong>Destination:</strong> {req.destination}</div>
              <div><strong>Reason:</strong> {req.reason}</div>
              <div><strong>Parent:</strong> {req.parentName} ({req.parentPhone})</div>
              {req.parentRemarks && <div className="text-primary"><strong>Parent Note:</strong> “{req.parentRemarks}”</div>}
            </div>
            {req.status === 'PARENT_APPROVED' && (
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => wardenApproveLeave(req.id)}
                  className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-emerald-700 transition"
                >
                  <Check className="w-4 h-4" />
                  <span>Approve & Generate QR Pass</span>
                </button>
                <button
                  onClick={() => wardenRejectLeave(req.id)}
                  className="px-4 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold hover:bg-red-100 transition"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
        <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
          <QrCode className="w-4 h-4 text-primary" />
          <span>Issued QR Gate Passes ({gatePasses.length})</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {gatePasses.map((gp) => (
            <div key={gp.id} className="p-4 rounded-2xl bg-surface-subtle border border-line space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-ink-primary">{gp.studentName}</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  gp.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                }`}>
                  {gp.status}
                </span>
              </div>
              <div className="text-xs font-mono text-primary">{gp.qrData}</div>
              <div className="text-xs text-ink-muted">{gp.destination} • Valid {gp.validFrom} → {gp.validUntil}</div>
              <button
                onClick={() => setPreviewPass(gp)}
                className="w-full py-1.5 rounded-lg border border-line bg-surface-card text-xs font-semibold text-ink-primary hover:border-primary transition"
              >
                Preview Digital QR Pass
              </button>
            </div>
          ))}
        </div>
      </div>

      {previewPass && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface-card border border-line rounded-3xl p-6 w-full max-w-sm space-y-4 text-center shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink-primary">Digital QR Gate Pass</h3>
              <button onClick={() => setPreviewPass(null)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 rounded-2xl bg-indigo-50 border-2 border-primary inline-flex flex-col items-center gap-2 mx-auto">
              <QrCode className="w-24 h-24 text-primary" />
              <span className="text-xs font-mono font-bold text-ink-primary">{previewPass.qrData}</span>
            </div>
            <div className="text-xs text-ink-secondary space-y-1">
              <div className="text-sm font-bold text-ink-primary">{previewPass.studentName} ({previewPass.rollNo})</div>
              <div>{previewPass.buildingName} • Room {previewPass.roomNumber}</div>
              <div>Destination: {previewPass.destination}</div>
              <div>Approved By: {previewPass.approvedByWarden}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
