'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Clock,
  Download,
  ExternalLink,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Printer,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useWebCampusStore, WebGatePass, WebVisitor } from '@/store/campus-store';
import { useAuthStore } from '@/store/auth-store';
import { TenantLetterhead } from '@/components/branding/TenantLetterhead';
import { QrCodeImage } from '@/components/gate/QrCodeImage';
import { formatIstDateTime, formatVisitDuration } from '@/lib/ist-time';
import {
  fetchConsoleGateState,
  generatePermanentGateQrApi,
  publicCheckInVisitorApi,
  publicCheckOutVisitorApi,
} from '@/lib/gate-visitor-api';

export default function GateSecurityPage() {
  const { activeTenant, user } = useAuthStore();
  const {
    gatePasses,
    visitors,
    movements,
    alerts,
    permanentGateQr,
    initPermanentGateQr,
    setPermanentGateQr,
    mergeBackendVisitors,
    confirmGateExit,
    confirmGateReturn,
    registerVisitor,
    exitVisitor,
    exitVisitorByLookup,
    resolveAlert,
  } = useWebCampusStore();

  const tenantKey = useMemo(
    () =>
      (activeTenant?.slug || activeTenant?.id || 'nalanda-campus')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-'),
    [activeTenant]
  );
  const campusName = activeTenant?.name || 'Nalanda Residential College';

  const [origin, setOrigin] = useState('https://app.barinatech.online');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [generatingQr, setGeneratingQr] = useState(false);
  const [syncingVisitors, setSyncingVisitors] = useState(false);

  const [qrCodeInput, setQrCodeInput] = useState('');
  const [verifiedPass, setVerifiedPass] = useState<WebGatePass | null>(null);
  const [verifiedVisitor, setVerifiedVisitor] = useState<WebVisitor | null>(null);
  const [scanError, setScanError] = useState('');
  const [visitorModal, setVisitorModal] = useState(false);
  const [submittingModal, setSubmittingModal] = useState(false);

  const [vName, setVName] = useState('');
  const [vAddress, setVAddress] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vIdType, setVIdType] = useState<'AADHAAR' | 'PAN' | 'DRIVING_LICENSE' | 'SELF_QR'>('AADHAAR');
  const [vIdNum, setVIdNum] = useState('');
  const [vPerson, setVPerson] = useState('');
  const [vPurpose, setVPurpose] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  const syncRemoteGateState = useCallback(async () => {
    setSyncingVisitors(true);
    try {
      const state = await fetchConsoleGateState(tenantKey);
      if (state) {
        if (state.gateConfig) {
          setPermanentGateQr(state.gateConfig);
        }
        if (state.visitors.length > 0) {
          mergeBackendVisitors(state.visitors);
        }
      }
    } finally {
      setSyncingVisitors(false);
    }
  }, [tenantKey, setPermanentGateQr, mergeBackendVisitors]);

  useEffect(() => {
    syncRemoteGateState();
    const interval = setInterval(syncRemoteGateState, 10000);
    return () => clearInterval(interval);
  }, [syncRemoteGateState]);

  const handleGenerateGateQrOnce = async () => {
    if (permanentGateQr) return;
    setGeneratingQr(true);
    try {
      const actor = user ? `${user.firstName} ${user.lastName}`.trim() : 'System Owner';
      const remote = await generatePermanentGateQrApi({
        tenantKey,
        campusName,
        gateName: 'Main Gate #1',
        createdBy: actor || 'System Owner',
      });
      if (remote?.config) {
        setPermanentGateQr(remote.config);
      } else {
        initPermanentGateQr({
          tenantKey,
          campusName,
          gateName: 'Main Gate #1',
          createdBy: actor || 'System Owner',
        });
      }
    } finally {
      setGeneratingQr(false);
    }
  };

  const gateCheckInUrl = useMemo(() => {
    if (!permanentGateQr) return '';
    const params = new URLSearchParams({
      gate: permanentGateQr.gateCode,
      tenant: tenantKey,
      campus: campusName,
    });
    return `${origin}/visitor-checkin?${params.toString()}`;
  }, [permanentGateQr, origin, tenantKey, campusName]);

  const handleDownloadGateQr = () => {
    if (!qrDataUrl || !permanentGateQr) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${permanentGateQr.gateCode}-visitor-gate-qr.png`;
    link.click();
  };

  const handlePrintGatePoster = () => {
    if (!qrDataUrl || !permanentGateQr) return;
    const win = window.open('', '_blank', 'width=720,height=900');
    if (!win) return;
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${campusName} - Main Gate Visitor QR</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; text-align: center; padding: 36px; color: #0f172a; }
            .card { max-width: 520px; margin: 0 auto; border: 3px solid #0f172a; border-radius: 24px; padding: 32px; }
            .badge { display: inline-block; background: #e0e7ff; color: #3730a3; padding: 6px 14px; border-radius: 999px; font-weight: 700; font-size: 12px; letter-spacing: 0.05em; }
            h1 { margin: 12px 0 4px; font-size: 24px; }
            p { margin: 4px 0 18px; color: #475569; font-size: 14px; }
            img { width: 280px; height: 280px; border: 1px solid #cbd5e1; border-radius: 16px; padding: 8px; }
            .steps { text-align: left; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px 20px; margin-top: 20px; font-size: 13px; line-height: 1.6; }
            .code { font-family: monospace; font-size: 13px; color: #334155; margin-top: 12px; }
          </style>
        </head>
        <body>
          <div class="card">
            <span class="badge">VISITOR SELF CHECK-IN & EXIT GATE</span>
            <h1>${campusName}</h1>
            <p>${permanentGateQr.gateName} • Scan Once on Entry, Scan Again on Return</p>
            <img src="${qrDataUrl}" alt="Gate QR Code" />
            <div class="code">Gate Code: <strong>${permanentGateQr.gateCode}</strong></div>
            <div class="steps">
              <strong>How It Works (Metro Token System):</strong><br/>
              1. <strong>Arrival (Entry):</strong> Scan this QR code, enter Name, Address, Mobile &amp; Reason. Entry time (IST) is stamped automatically and your unique Visitor ID is created.<br/>
              2. <strong>Departure (Return):</strong> Scan this same Gate QR (or show your Visitor ID) when exiting to stamp IST Return Time &amp; close your pass.
            </div>
          </div>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const readyToExit = useMemo(() => gatePasses.filter((g) => g.status === 'ACTIVE'), [gatePasses]);
  const outsideStudents = useMemo(() => gatePasses.filter((g) => g.status === 'USED' && !g.returnTime), [gatePasses]);
  const visitorsInside = useMemo(() => visitors.filter((v) => v.status === 'INSIDE'), [visitors]);
  const activeAlerts = useMemo(() => alerts.filter((a) => a.status === 'ACTIVE'), [alerts]);

  const handleLookupPass = (code: string) => {
    setScanError('');
    const clean = code.trim();
    if (!clean) {
      setScanError('Enter or scan a QR code, Visitor ID (VIS-...), or Mobile Number.');
      return;
    }

    const foundStudentPass = gatePasses.find((g) => g.qrData.toLowerCase() === clean.toLowerCase());
    if (foundStudentPass) {
      setVerifiedVisitor(null);
      setVerifiedPass(foundStudentPass);
      return;
    }

    const digits = clean.replace(/\D/g, '');
    const tailDigits = digits.length >= 8 ? digits.slice(-10) : '';
    const matchesVisitor = (v: WebVisitor) => {
      if (v.passNumber.toLowerCase() === clean.toLowerCase()) return true;
      if (v.passQrToken && v.passQrToken.toLowerCase() === clean.toLowerCase()) return true;
      if (v.phone.trim() === clean) return true;
      if (tailDigits && v.phone.replace(/\D/g, '').endsWith(tailDigits)) return true;
      return false;
    };

    const activeVisitor = visitors.find((v) => matchesVisitor(v) && v.status === 'INSIDE');
    const anyVisitor = activeVisitor || visitors.find(matchesVisitor);

    if (anyVisitor) {
      setVerifiedPass(null);
      setVerifiedVisitor(anyVisitor);
      return;
    }

    setVerifiedPass(null);
    setVerifiedVisitor(null);
    setScanError(`No student gate pass or visitor token found for "${clean}".`);
  };

  const handleConfirmVisitorReturn = async (visitor: WebVisitor) => {
    setScanError('');
    const watchman = user ? `${user.firstName} ${user.lastName}`.trim() : 'Gate Watchman';
    const apiRes = await publicCheckOutVisitorApi({
      tenantKey,
      lookup: visitor.passNumber,
      verifiedExitBy: watchman || 'Gate Watchman',
    });

    if (apiRes.ok && apiRes.visitor) {
      exitVisitor(visitor.passNumber, watchman);
      setVerifiedVisitor(apiRes.visitor);
      return;
    }

    const localRes = exitVisitorByLookup(visitor.passNumber, watchman);
    if (localRes.ok && localRes.visitor) {
      setVerifiedVisitor(localRes.visitor);
    } else {
      setScanError(apiRes.error || localRes.reason || 'Could not complete visitor exit.');
    }
  };

  const handleRegisterVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim() || !vAddress.trim() || !vPhone.trim() || !vPurpose.trim()) return;
    setSubmittingModal(true);
    try {
      const gateCode = permanentGateQr?.gateCode || 'MAIN-GATE-01';
      const remote = await publicCheckInVisitorApi({
        tenantKey,
        gateCode,
        name: vName.trim(),
        address: vAddress.trim(),
        phone: vPhone.trim(),
        reason: vPurpose.trim(),
        personToMeet: vPerson.trim() || 'Warden Office',
        idType: vIdType,
        idNumber: vIdNum.trim() || 'GATE-DESK-VERIFIED',
      });

      if (remote.ok && remote.visitor) {
        mergeBackendVisitors([remote.visitor]);
      } else {
        registerVisitor({
          name: vName.trim(),
          address: vAddress.trim(),
          phone: vPhone.trim(),
          idType: vIdType,
          idNumber: vIdNum.trim() || 'GATE-DESK-VERIFIED',
          personToMeet: vPerson.trim() || 'Warden Office',
          department: 'Campus Administration',
          purpose: vPurpose.trim(),
          gateCode,
        });
      }

      setVisitorModal(false);
      setVName('');
      setVAddress('');
      setVPhone('');
      setVIdNum('');
      setVPerson('');
      setVPurpose('');
    } finally {
      setSubmittingModal(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* HIGH-CONTRAST GATE HEADER */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-slate-800">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shrink-0">
            <QrCode className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">Main Gate Security Console</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                SHIFT A • LIVE IST
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Raju Singh (Gate Watchman) • Permanent Gate QR, Metro Visitor Exit &amp; Student Pass Verification
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={syncRemoteGateState}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 border border-slate-700 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingVisitors ? 'animate-spin' : ''}`} />
            <span>Sync Gate Log</span>
          </button>
          <button
            type="button"
            onClick={() => setVisitorModal(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-2 transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Desk Check-In Visitor</span>
          </button>
        </div>
      </div>

      {/* PERMANENT GATE QR STATION (GENERATED ONCE BY OWNER — METRO STATION ENTRY/EXIT FLOW) */}
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-extrabold">
                <Ticket className="w-3.5 h-3.5" />
                METRO-STYLE GATE QR SYSTEM
              </span>
              {permanentGateQr && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                  <Lock className="w-3 h-3" />
                  PERMANENT QR LOCKED (GENERATED ONCE)
                </span>
              )}
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-ink-primary">
                Permanent Campus Gate Visitor QR Code
              </h2>
              <p className="text-xs text-ink-secondary mt-1 max-w-2xl">
                Generated once by the System Owner for display at the gate. Visitors scan this single QR code on arrival to submit Name, Address, Mobile &amp; Reason — Entry Time is auto-stamped in <strong>IST (Asia/Kolkata)</strong> and a unique Visitor ID is issued. On return, scanning closes their active token with IST Exit Time.
              </p>
            </div>

            {!permanentGateQr ? (
              <div className="pt-1">
                <button
                  type="button"
                  disabled={generatingQr}
                  onClick={handleGenerateGateQrOnce}
                  className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition"
                >
                  <QrCode className="w-4 h-4" />
                  <span>{generatingQr ? 'Generating Permanent Gate QR...' : 'Generate Permanent Gate QR (One-Time Setup)'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-2xl bg-surface-subtle border border-line">
                    <div className="text-[10px] font-bold uppercase text-ink-muted">Permanent Gate Code</div>
                    <div className="font-mono font-extrabold text-ink-primary mt-0.5">{permanentGateQr.gateCode}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-surface-subtle border border-line">
                    <div className="text-[10px] font-bold uppercase text-ink-muted">Generated By (Once)</div>
                    <div className="font-bold text-ink-primary mt-0.5 truncate">{permanentGateQr.createdBy}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-surface-subtle border border-line">
                    <div className="text-[10px] font-bold uppercase text-ink-muted">Created At (IST)</div>
                    <div className="font-semibold text-ink-primary mt-0.5">{permanentGateQr.createdAtIst}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={gateCheckInUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Visitor Scan Form (Entry / Exit)</span>
                  </a>
                  <button
                    type="button"
                    onClick={handlePrintGatePoster}
                    className="px-3.5 py-2 rounded-xl border border-line bg-surface-subtle hover:bg-surface-card text-xs font-bold text-ink-primary inline-flex items-center gap-1.5 transition"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Gate QR Poster</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadGateQr}
                    className="px-3.5 py-2 rounded-xl border border-line bg-surface-subtle hover:bg-surface-card text-xs font-bold text-ink-primary inline-flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download QR PNG</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {permanentGateQr && (
            <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-surface-subtle border border-line shrink-0">
              <QrCodeImage
                value={gateCheckInUrl}
                size={168}
                alt={`Permanent Gate QR ${permanentGateQr.gateCode}`}
                onDataUrlReady={setQrDataUrl}
              />
              <span className="mt-2 text-[11px] font-mono font-bold text-ink-primary">
                {permanentGateQr.gateCode}
              </span>
              <span className="text-[10px] text-ink-muted">Scan on Entry &amp; Return</span>
            </div>
          )}
        </div>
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
          <div className="text-xs font-semibold text-ink-muted">Visitors Inside (Active Tokens)</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{visitorsInside.length}</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card">
          <div className="text-xs font-semibold text-ink-muted">Active Security Alerts</div>
          <div className="text-2xl font-bold text-red-600 mt-1">{activeAlerts.length}</div>
        </div>
      </div>

      {/* QR SCANNER & PASS VERIFICATION (STUDENTS + VISITOR METRO TOKENS) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <QrCode className="w-4 h-4 text-primary" />
            <span>QR Gate Pass &amp; Visitor Token Scanner</span>
          </h2>
          <div className="flex gap-2">
            <input
              value={qrCodeInput}
              onChange={(e) => setQrCodeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleLookupPass(qrCodeInput);
              }}
              placeholder="Scan Student QR, Visitor ID (VIS-...), or Mobile"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-line bg-surface-subtle text-xs font-mono text-ink-primary"
            />
            <button
              type="button"
              onClick={() => handleLookupPass(qrCodeInput)}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
            >
              Verify
            </button>
          </div>
          {scanError && <div className="text-xs font-semibold text-red-600">{scanError}</div>}

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase text-ink-muted">
              Quick Simulate Scan (Student Passes &amp; Active Visitors)
            </div>
            {visitorsInside.slice(0, 3).map((v) => (
              <button
                type="button"
                key={v.id}
                onClick={() => {
                  setQrCodeInput(v.passNumber);
                  setVerifiedPass(null);
                  setVerifiedVisitor(v);
                  setScanError('');
                }}
                className="w-full text-left p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 hover:border-indigo-400 transition flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold text-ink-primary">
                    Visitor: {v.name} ({v.passNumber})
                  </div>
                  <div className="text-[11px] font-mono text-indigo-700">
                    In: {v.entryTime} • {v.phone}
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 whitespace-nowrap">
                  SCAN VISITOR EXIT
                </span>
              </button>
            ))}

            {gatePasses.map((gp) => (
              <button
                type="button"
                key={gp.id}
                onClick={() => {
                  setQrCodeInput(gp.qrData);
                  setVerifiedVisitor(null);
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
            <span>Gate Pass &amp; Metro Token Verification Result</span>
          </h2>

          {verifiedVisitor ? (
            <div className="p-4 rounded-2xl bg-surface-subtle border-2 border-indigo-400 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                    Visitor Metro Gate Pass
                  </div>
                  <div className="text-lg font-extrabold text-ink-primary">{verifiedVisitor.name}</div>
                  <div className="text-xs font-mono font-bold text-indigo-700">
                    ID: {verifiedVisitor.passNumber}
                  </div>
                </div>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                    verifiedVisitor.status === 'INSIDE'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {verifiedVisitor.status}
                </span>
              </div>

              <div className="text-xs text-ink-secondary space-y-1">
                <div><strong>Mobile:</strong> {verifiedVisitor.phone}</div>
                {verifiedVisitor.address && (
                  <div className="flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-ink-muted" />
                    <span><strong>Address:</strong> {verifiedVisitor.address}</span>
                  </div>
                )}
                <div><strong>Reason:</strong> {verifiedVisitor.purpose}</div>
                <div><strong>Meeting:</strong> {verifiedVisitor.personToMeet}</div>
                <div><strong>Entry Time (IST):</strong> {verifiedVisitor.entryTime}</div>
                {verifiedVisitor.exitTime && (
                  <div>
                    <strong>Return / Exit Time (IST):</strong> {verifiedVisitor.exitTime}
                    {verifiedVisitor.durationMinutes !== undefined && (
                      <span className="ml-1 font-bold text-emerald-700">
                        ({formatVisitDuration(verifiedVisitor.durationMinutes)})
                      </span>
                    )}
                  </div>
                )}
              </div>

              {verifiedVisitor.status === 'INSIDE' ? (
                <button
                  type="button"
                  onClick={() => handleConfirmVisitorReturn(verifiedVisitor)}
                  className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>CONFIRM VISITOR RETURN / EXIT (STAMP IST)</span>
                </button>
              ) : (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center">
                  Metro Token Completed &amp; Closed — Cannot Be Reused
                </div>
              )}
            </div>
          ) : verifiedPass ? (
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
                  type="button"
                  onClick={() => {
                    confirmGateExit(verifiedPass.id);
                    setVerifiedPass({ ...verifiedPass, status: 'USED', exitTime: formatIstDateTime() });
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>CONFIRM STUDENT EXIT</span>
                </button>
              )}
              {verifiedPass.status === 'USED' && !verifiedPass.returnTime && (
                <button
                  type="button"
                  onClick={() => {
                    confirmGateReturn(verifiedPass.id);
                    setVerifiedPass({ ...verifiedPass, returnTime: formatIstDateTime() });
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
              Select a pass on the left or scan/enter a Student QR or Visitor ID (<span className="font-mono">VIS-...</span>) to verify identity and stamp IST exit time.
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
            <div key={v.id} className="p-3.5 rounded-2xl bg-surface-subtle border border-line flex items-start justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-ink-primary">{v.name}</span>
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold">
                    {v.passNumber}
                  </span>
                </div>
                <div className="text-ink-muted">
                  Mobile: {v.phone} • Reason: {v.purpose}
                </div>
                {v.address && (
                  <div className="text-ink-muted">Address: {v.address}</div>
                )}
                <div className="text-ink-secondary flex flex-wrap items-center gap-1 pt-0.5">
                  <Clock className="w-3 h-3 text-emerald-600" />
                  <span>In: {v.entryTime}</span>
                  {v.exitTime && <span>• Out: {v.exitTime}</span>}
                  {v.durationMinutes !== undefined && (
                    <span className="font-semibold text-indigo-700">
                      ({formatVisitDuration(v.durationMinutes)})
                    </span>
                  )}
                </div>
              </div>
              {v.status === 'INSIDE' ? (
                <button
                  type="button"
                  onClick={() => handleConfirmVisitorReturn(v)}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold shrink-0 whitespace-nowrap"
                >
                  Return Exit
                </button>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                  EXITED
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-3">
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            <span>Live Gate Movement &amp; Alerts</span>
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
              <button type="button" onClick={() => resolveAlert(a.id)} className="text-[11px] font-bold text-red-700 underline shrink-0">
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
              <h3 className="text-base font-bold text-ink-primary">Gate Desk Visitor Check-In (IST Auto)</h3>
              <button type="button" onClick={() => setVisitorModal(false)} className="text-ink-muted"><X className="w-5 h-5" /></button>
            </div>
            <input value={vName} onChange={(e) => setVName(e.target.value)} placeholder="Visitor Full Name *" required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <input value={vAddress} onChange={(e) => setVAddress(e.target.value)} placeholder="Visitor Address *" required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <input value={vPhone} onChange={(e) => setVPhone(e.target.value)} placeholder="Mobile Number (+91 ...) *" required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <input value={vPurpose} onChange={(e) => setVPurpose(e.target.value)} placeholder="Reason / Purpose of Visit *" required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <div className="flex gap-2">
              {(['AADHAAR', 'PAN', 'DRIVING_LICENSE'] as const).map((t) => (
                <button type="button" key={t} onClick={() => setVIdType(t)} className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border ${vIdType === t ? 'bg-primary text-white border-primary' : 'bg-surface-subtle text-ink-secondary border-line'}`}>
                  {t.replace('_', ' ')}
                </button>
              ))}
            </div>
            <input value={vIdNum} onChange={(e) => setVIdNum(e.target.value)} placeholder="ID Number (Optional)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <input value={vPerson} onChange={(e) => setVPerson(e.target.value)} placeholder="Person to Meet (Optional)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs" />
            <div className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              Entry Time: Auto-stamped in IST ({formatIstDateTime()})
            </div>
            <button type="submit" disabled={submittingModal} className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold disabled:opacity-60">
              {submittingModal ? 'Issuing Visitor ID...' : 'Issue Visitor Pass & Unique ID'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
