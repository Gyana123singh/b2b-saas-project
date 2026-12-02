'use client';

import React, { useMemo, useState } from 'react';
import { Activity, LogIn, LogOut, QrCode, ShieldAlert, ShieldCheck, UserCheck, UserPlus, X } from 'lucide-react';
import { useWebCampusStore, WebGatePass } from '@/store/campus-store';
import { TenantLetterhead } from '@/components/branding/TenantLetterhead';

export default function GateSecurityPage() {
  const {
    gatePasses,
    visitors,
    movements,
    alerts,
    confirmGateExit,
    confirmGateReturn,
    registerVisitor,
    exitVisitor,
    resolveAlert,
  } = useWebCampusStore();

  const [qrCodeInput, setQrCodeInput] = useState('');
  const [verifiedPass, setVerifiedPass] = useState<WebGatePass | null>(null);
  const [scanError, setScanError] = useState('');
  const [visitorModal, setVisitorModal] = useState(false);

  const [vName, setVName] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vIdType, setVIdType] = useState<'AADHAAR' | 'PAN' | 'DRIVING_LICENSE'>('AADHAAR');
  const [vIdNum, setVIdNum] = useState('');
  const [vPerson, setVPerson] = useState('');
  const [vPurpose, setVPurpose] = useState('');

  const readyToExit = useMemo(() => gatePasses.filter((g) => g.status === 'ACTIVE'), [gatePasses]);
  const outsideStudents = useMemo(() => gatePasses.filter((g) => g.status === 'USED' && !g.returnTime), [gatePasses]);
  const visitorsInside = useMemo(() => visitors.filter((v) => v.status === 'INSIDE'), [visitors]);
  const activeAlerts = useMemo(() => alerts.filter((a) => a.status === 'ACTIVE'), [alerts]);

  const handleLookupPass = (code: string) => {
    setScanError('');
    const found = gatePasses.find((g) => g.qrData.toLowerCase() === code.trim().toLowerCase());
    if (!found) {
      setVerifiedPass(null);
      setScanError(`No valid gate pass found for "${code}".`);
      return;
    }
    setVerifiedPass(found);
  };

  const handleRegisterVisitor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim() || !vPhone.trim() || !vIdNum.trim()) return;
    registerVisitor({
      name: vName.trim(),
      phone: vPhone.trim(),
      idType: vIdType,
      idNumber: vIdNum.trim(),
      personToMeet: vPerson.trim() || 'Warden Office',
      department: 'Campus Administration',
      purpose: vPurpose.trim() || 'Official Visit',
    });
    setVisitorModal(false);
    setVName('');
    setVPhone('');
    setVIdNum('');
    setVPerson('');
    setVPurpose('');
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* HIGH-CONTRAST GATE HEADER */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-slate-800">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center">
            <QrCode className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold">Main Gate Security Console</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                SHIFT A • LIVE
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Raju Singh (Gate Watchman) • QR Gate Pass Verification, Exit/Return & Visitor Registry
            </p>
          </div>
        </div>
        <button
          onClick={() => setVisitorModal(true)}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-2 transition"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register Visitor (Aadhaar/ID)</span>
        </button>
      </div>

      {/* KPI ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card">
          <div className="text-xs font-semibold text-ink-muted">Ready to Exit (Active QR)</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{readyToExit.length}</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card">
          <div className="text-xs font-semibold text-ink-muted">Students Outside Campus</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{outsideStudents.length}</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card">
          <div className="text-xs font-semibold text-ink-muted">Visitors Inside</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{visitorsInside.length}</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card">
          <div className="text-xs font-semibold text-ink-muted">Active Security Alerts</div>
          <div className="text-2xl font-bold text-red-600 mt-1">{activeAlerts.length}</div>
        </div>
      </div>

      {/* QR SCANNER & PASS VERIFICATION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <QrCode className="w-4 h-4 text-primary" />
            <span>QR Gate Pass Scanner & Lookup</span>
          </h2>
          <div className="flex gap-2">
            <input
              value={qrCodeInput}
              onChange={(e) => setQrCodeInput(e.target.value)}
              placeholder="Scan or paste QR code (e.g. BOS-GP-ADITYA-COM24005)"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-line bg-surface-subtle text-xs font-mono text-ink-primary"
            />
            <button
              onClick={() => handleLookupPass(qrCodeInput)}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
            >
              Verify
            </button>
          </div>
          {scanError && <div className="text-xs font-semibold text-red-600">{scanError}</div>}

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase text-ink-muted">Quick Simulate Scan (Active & Outside Passes)</div>
            {gatePasses.map((gp) => (
              <button
                key={gp.id}
                onClick={() => {
                  setQrCodeInput(gp.qrData);
                  setVerifiedPass(gp);
                  setScanError('');
                }}
                className="w-full text-left p-3 rounded-xl bg-surface-subtle border border-line hover:border-primary transition flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold text-ink-primary">{gp.studentName} ({gp.rollNo})</div>
                  <div className="text-[11px] font-mono text-primary">{gp.qrData}</div>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  gp.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : gp.returnTime ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700'
                }`}>
                  {gp.status === 'ACTIVE' ? 'TAP TO EXIT' : gp.returnTime ? 'COMPLETED' : 'TAP TO RETURN'}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Gate Pass Verification Result</span>
          </h2>
          {verifiedPass ? (
            <div className="p-4 rounded-2xl bg-surface-subtle border-2 border-primary/40 space-y-3">
              <TenantLetterhead
                documentTitle="Digital Gate Pass"
                referenceNumber={verifiedPass.qrData}
                scope="gate_pass"
                compact
              />
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-lg font-bold text-ink-primary">{verifiedPass.studentName}</div>
                  <div className="text-xs text-ink-muted">{verifiedPass.rollNo} • {verifiedPass.buildingName} Room {verifiedPass.roomNumber}</div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-primary">{verifiedPass.status}</span>
              </div>
              <div className="text-xs text-ink-secondary space-y-1">
                <div><strong>Destination:</strong> {verifiedPass.destination}</div>
                <div><strong>Validity:</strong> {verifiedPass.validFrom} → {verifiedPass.validUntil}</div>
                <div><strong>Parent:</strong> {verifiedPass.parentName} ({verifiedPass.parentPhone})</div>
                <div><strong>Warden Approved:</strong> {verifiedPass.approvedByWarden}</div>
              </div>
              <div className="flex gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">PARENT APPROVED</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">WARDEN APPROVED</span>
              </div>
              {verifiedPass.status === 'ACTIVE' && (
                <button
                  onClick={() => {
                    confirmGateExit(verifiedPass.id);
                    setVerifiedPass({ ...verifiedPass, status: 'USED', exitTime: 'Just now' });
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>CONFIRM STUDENT EXIT</span>
                </button>
              )}
              {verifiedPass.status === 'USED' && !verifiedPass.returnTime && (
                <button
                  onClick={() => {
                    confirmGateReturn(verifiedPass.id);
                    setVerifiedPass({ ...verifiedPass, returnTime: 'Just now' });
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  <span>CONFIRM STUDENT RETURN</span>
                </button>
              )}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-surface-subtle border border-dashed border-line text-center text-xs text-ink-muted">
              Select a demo pass on the left or enter a QR code to verify student identity, parent approval & warden sign-off.
            </div>
          )}
        </div>
      </div>

      {/* VISITORS & MOVEMENT LOG */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-3">
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-primary" />
            <span>Gate Visitor Registry ({visitors.length})</span>
          </h2>
          {visitors.map((v) => (
            <div key={v.id} className="p-3.5 rounded-2xl bg-surface-subtle border border-line flex items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-ink-primary">{v.name} ({v.passNumber})</div>
                <div className="text-ink-muted">{v.idType}: {v.idNumber} • Meeting {v.personToMeet}</div>
                <div className="text-ink-secondary">In: {v.entryTime}{v.exitTime ? ` • Out: ${v.exitTime}` : ''}</div>
              </div>
              {v.status === 'INSIDE' ? (
                <button
                  onClick={() => exitVisitor(v.id)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold shrink-0"
                >
                  Mark Exit
                </button>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">EXITED</span>
              )}
            </div>
          ))}
        </div>

        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-3">
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            <span>Live Gate Movement & Alerts</span>
          </h2>
          {activeAlerts.map((a) => (
            <div key={a.id} className="p-3 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                <div>
                  <div className="font-bold text-red-900">{a.title}</div>
                  <div className="text-red-700">{a.description}</div>
                </div>
              </div>
              <button onClick={() => resolveAlert(a.id)} className="text-[11px] font-bold text-red-700 underline shrink-0">
                Clear
              </button>
            </div>
          ))}
          {movements.map((m) => (
            <div key={m.id} className="p-3 rounded-2xl bg-surface-subtle border border-line flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-ink-primary">{m.studentName} ({m.rollNo})</div>
                <div className="text-ink-muted">{m.timestamp} • Verified by {m.verifiedBy}</div>
              </div>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                m.movementType === 'EXIT' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
              }`}>
                {m.movementType}
              </span>
            </div>
          ))}
        </div>
      </div>

      {visitorModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form onSubmit={handleRegisterVisitor} className="bg-surface-card border border-line rounded-3xl p-6 w-full max-w-md space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink-primary">Check In Campus Visitor</h3>
              <button type="button" onClick={() => setVisitorModal(false)} className="text-ink-muted"><X className="w-5 h-5" /></button>
            </div>
            <input value={vName} onChange={(e) => setVName(e.target.value)} placeholder="Visitor Full Name" required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <input value={vPhone} onChange={(e) => setVPhone(e.target.value)} placeholder="Mobile Number (+91 ...)" required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <div className="flex gap-2">
              {(['AADHAAR', 'PAN', 'DRIVING_LICENSE'] as const).map((t) => (
                <button type="button" key={t} onClick={() => setVIdType(t)} className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border ${vIdType === t ? 'bg-primary text-white border-primary' : 'bg-surface-subtle text-ink-secondary border-line'}`}>
                  {t.replace('_', ' ')}
                </button>
              ))}
            </div>
            <input value={vIdNum} onChange={(e) => setVIdNum(e.target.value)} placeholder="ID Number" required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <input value={vPerson} onChange={(e) => setVPerson(e.target.value)} placeholder="Person to Meet" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <input value={vPurpose} onChange={(e) => setVPurpose(e.target.value)} placeholder="Purpose of Visit" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold">Issue Visitor Pass</button>
          </form>
        </div>
      )}
    </div>
  );
}
