'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  Ticket,
  User,
  AlertCircle,
} from 'lucide-react';
import { QrCodeImage } from '@/components/gate/QrCodeImage';
import { formatIstDateTime, formatVisitDuration } from '@/lib/ist-time';
import {
  lookupVisitorPassApi,
  publicCheckInVisitorApi,
  publicCheckOutVisitorApi,
} from '@/lib/gate-visitor-api';
import { useWebCampusStore, WebVisitor } from '@/store/campus-store';

const ACTIVE_TOKEN_STORAGE_KEY = 'barina_active_visitor_token_v1';

interface SavedDevicePass {
  visitorId: string;
  passQrToken: string;
  name: string;
  phone: string;
  entryTimeIst: string;
  gateCode: string;
  tenantKey: string;
}

function VisitorCheckInContent() {
  const searchParams = useSearchParams();
  const gateCode = searchParams.get('gate') || 'MAIN-GATE-01';
  const tenantKey = searchParams.get('tenant') || 'nalanda-campus';
  const campusName = searchParams.get('campus') || 'Residential Campus Main Gate';
  const initialMode = searchParams.get('mode') === 'exit' ? 'exit' : 'entry';

  const { registerVisitor, exitVisitorByLookup } = useWebCampusStore();

  const [mode, setMode] = useState<'entry' | 'exit'>(initialMode);
  const [liveIst, setLiveIst] = useState<string>(() => formatIstDateTime());

  // Entry form state
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [personToMeet, setPersonToMeet] = useState('');

  // Active token / exit state
  const [savedPass, setSavedPass] = useState<SavedDevicePass | null>(null);
  const [exitLookup, setExitLookup] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [issuedPass, setIssuedPass] = useState<WebVisitor | null>(null);
  const [exitedPass, setExitedPass] = useState<WebVisitor | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveIst(formatIstDateTime());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ACTIVE_TOKEN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDevicePass;
        if (parsed?.visitorId) {
          setSavedPass(parsed);
          setExitLookup(parsed.visitorId);
        }
      }
    } catch {
      // Ignore storage parsing failure
    }
  }, []);

  const handleEntrySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim() || !address.trim() || !phone.trim() || !reason.trim()) {
      setErrorMsg('Please fill Name, Address, Mobile Number, and Reason to check in.');
      return;
    }

    setSubmitting(true);
    try {
      const apiRes = await publicCheckInVisitorApi({
        tenantKey,
        gateCode,
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        reason: reason.trim(),
        personToMeet: personToMeet.trim() || 'Main Gate Reception',
        idType: 'SELF_QR',
        idNumber: 'QR-SELF-SCAN',
      });

      let finalVisitor: WebVisitor | undefined;

      if (apiRes.ok && apiRes.visitor) {
        finalVisitor = apiRes.visitor;
        // Mirror into local console store so same-device kiosk preview stays synchronized
        registerVisitor({
          name: finalVisitor.name,
          address: finalVisitor.address,
          phone: finalVisitor.phone,
          purpose: finalVisitor.purpose,
          personToMeet: finalVisitor.personToMeet,
          department: finalVisitor.department,
          gateCode: finalVisitor.gateCode,
          passNumber: finalVisitor.passNumber,
          passQrToken: finalVisitor.passQrToken,
          entryTime: finalVisitor.entryTime,
          entryTimestamp: finalVisitor.entryTimestamp,
          idType: 'SELF_QR',
          idNumber: 'QR-SELF-SCAN',
        });
      } else {
        // Standalone fallback when backend is unreachable
        const localRes = registerVisitor({
          name: name.trim(),
          address: address.trim(),
          phone: phone.trim(),
          purpose: reason.trim(),
          personToMeet: personToMeet.trim() || 'Main Gate Reception',
          department: 'Gate QR Entry',
          gateCode,
          idType: 'SELF_QR',
          idNumber: 'QR-SELF-SCAN',
        });
        if (!localRes.ok || !localRes.visitor) {
          setErrorMsg(localRes.reason || apiRes.error || 'Could not complete check-in.');
          setSubmitting(false);
          return;
        }
        finalVisitor = localRes.visitor;
      }

      const tokenPayload: SavedDevicePass = {
        visitorId: finalVisitor.passNumber,
        passQrToken: finalVisitor.passQrToken || `BARINA-${finalVisitor.passNumber}`,
        name: finalVisitor.name,
        phone: finalVisitor.phone,
        entryTimeIst: finalVisitor.entryTime,
        gateCode,
        tenantKey,
      };
      try {
        window.localStorage.setItem(ACTIVE_TOKEN_STORAGE_KEY, JSON.stringify(tokenPayload));
      } catch {
        // Ignore storage write errors
      }

      setSavedPass(tokenPayload);
      setExitLookup(finalVisitor.passNumber);
      setIssuedPass(finalVisitor);
      setExitedPass(null);
      setName('');
      setAddress('');
      setPhone('');
      setReason('');
      setPersonToMeet('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExitSubmit = async (lookupValue?: string) => {
    const query = (lookupValue ?? exitLookup).trim();
    setErrorMsg('');
    if (!query) {
      setErrorMsg('Enter your Visitor ID (VIS-...), Pass Token, or Mobile Number to exit.');
      return;
    }

    setSubmitting(true);
    try {
      const apiRes = await publicCheckOutVisitorApi({
        tenantKey,
        lookup: query,
        verifiedExitBy: 'Visitor Gate QR Return Scan',
      });

      let completedVisitor: WebVisitor | undefined;

      if (apiRes.ok && apiRes.visitor) {
        completedVisitor = apiRes.visitor;
        exitVisitorByLookup(completedVisitor.passNumber, 'Visitor Gate QR Return Scan');
      } else if (!apiRes.networkDown && apiRes.error) {
        // Check local fallback only if not already explicitly closed on server
        const localRes = exitVisitorByLookup(query, 'Visitor Gate QR Return Scan');
        if (localRes.ok && localRes.visitor) {
          completedVisitor = localRes.visitor;
        } else {
          setErrorMsg(apiRes.error);
          setSubmitting(false);
          return;
        }
      } else {
        const localRes = exitVisitorByLookup(query, 'Visitor Gate QR Return Scan');
        if (!localRes.ok || !localRes.visitor) {
          const checked = await lookupVisitorPassApi(query, tenantKey);
          if (checked && checked.status === 'EXITED') {
            setErrorMsg(`Token ${checked.passNumber} already exited (${checked.exitTime || 'completed'}).`);
          } else {
            setErrorMsg(localRes.reason || 'No active entry found for this Visitor ID or Mobile Number.');
          }
          setSubmitting(false);
          return;
        }
        completedVisitor = localRes.visitor;
      }

      try {
        window.localStorage.removeItem(ACTIVE_TOKEN_STORAGE_KEY);
      } catch {
        // Ignore storage cleanup errors
      }
      setSavedPass(null);
      setIssuedPass(null);
      setExitedPass(completedVisitor);
      setExitLookup('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8 space-y-5">
      {/* METRO GATE HEADER CARD */}
      <div className="bg-slate-900 text-white rounded-3xl p-5 shadow-xl border border-slate-800 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600 flex items-center justify-center shrink-0">
              <QrCode className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                Smart Gate Visitor Pass • Metro Flow
              </span>
              <h1 className="text-lg font-extrabold leading-tight">{campusName}</h1>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold whitespace-nowrap">
            {gateCode}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
            <Clock className="w-3.5 h-3.5" />
            IST Clock: <strong className="font-mono">{liveIst}</strong>
          </span>
          <span className="text-[11px] text-slate-400">Single Gate QR • Entry &amp; Return</span>
        </div>
      </div>

      {/* MODE SWITCHER (ENTRY VS RETURN/EXIT) */}
      <div className="grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => {
            setMode('entry');
            setErrorMsg('');
          }}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
            mode === 'entry'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <LogIn className="w-4 h-4" />
          <span>Entry Scan (Check In)</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('exit');
            setErrorMsg('');
          }}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
            mode === 'exit'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <LogOut className="w-4 h-4" />
          <span>Return Scan (Exit Gate)</span>
        </button>
      </div>

      {/* SMART RETURN REMINDER WHEN THIS PHONE ALREADY HAS AN ACTIVE INSIDE TOKEN */}
      {savedPass && mode === 'entry' && !issuedPass && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
              <Ticket className="w-4 h-4 text-amber-600" />
              Active Inside Pass Detected ({savedPass.visitorId})
            </div>
            <p className="text-[11px] text-amber-800 mt-0.5">
              {savedPass.name} checked in at {savedPass.entryTimeIst}. Returning now? Tap to scan out like a Metro Exit Gate.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMode('exit');
              setExitLookup(savedPass.visitorId);
            }}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold whitespace-nowrap shrink-0"
          >
            Exit Gate Now →
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-3.5 text-xs font-semibold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ISSUED METRO TOKEN PASS (AFTER CHECK-IN) */}
      {mode === 'entry' && issuedPass && (
        <div className="bg-white border-2 border-emerald-500 rounded-3xl p-6 shadow-lg space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              ENTRY GRANTED • TOKEN ACTIVE
            </span>
            <span className="text-xs font-mono font-bold text-slate-500">{issuedPass.gateCode}</span>
          </div>

          <div className="text-center space-y-1 bg-slate-50 rounded-2xl p-4 border border-slate-200">
            <div className="text-[11px] uppercase font-bold tracking-wider text-slate-500">
              Your Unique Visitor ID (Keep for Return Scan)
            </div>
            <div className="text-2xl font-extrabold font-mono text-indigo-700 tracking-tight">
              {issuedPass.passNumber}
            </div>
            <div className="flex justify-center pt-2">
              <QrCodeImage
                value={issuedPass.passQrToken || `BARINA-${issuedPass.passNumber}`}
                size={164}
                alt={`Metro Exit QR for ${issuedPass.passNumber}`}
              />
            </div>
            <div className="text-[11px] font-mono text-slate-500 pt-1">
              {issuedPass.passQrToken}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Visitor Name</span>
              <strong className="text-slate-900">{issuedPass.name}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Mobile</span>
              <strong className="text-slate-900">{issuedPass.phone}</strong>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Address</span>
              <strong className="text-slate-900">{issuedPass.address}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Reason</span>
              <strong className="text-slate-900">{issuedPass.purpose}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Auto Entry Time (IST)</span>
              <strong className="text-emerald-700">{issuedPass.entryTime}</strong>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMode('exit');
                setExitLookup(issuedPass.passNumber);
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Scan / Check Out on Return</span>
            </button>
            <button
              type="button"
              onClick={() => setIssuedPass(null)}
              className="py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold"
            >
              New Visitor Entry
            </button>
          </div>
        </div>
      )}

      {/* ENTRY FORM (FIRST SCAN) */}
      {mode === 'entry' && !issuedPass && (
        <form
          onSubmit={handleEntrySubmit}
          className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4"
        >
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Gate Visitor Entry Form</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Fill your details once. A separate Visitor ID &amp; Metro Exit Token will be created with automatic Indian Standard Time (IST).
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter visitor full name"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Street / City"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reason / Purpose of Visit <span className="text-rose-500">*</span>
              </label>
              <input
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Parent Meeting, Fee Office, Delivery, Maintenance"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Whom to Meet <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                value={personToMeet}
                onChange={(e) => setPersonToMeet(e.target.value)}
                placeholder="Student Name / Warden / Reception"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-900">Entry Time (Auto IST)</span>
              <span className="font-mono font-bold text-emerald-700">{liveIst}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{submitting ? 'Generating Visitor ID...' : 'Check In & Generate Visitor ID'}</span>
          </button>
        </form>
      )}

      {/* RETURN / EXIT GATE VIEW (SECOND SCAN — METRO EXIT TOKEN) */}
      {mode === 'exit' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          {exitedPass ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-extrabold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  GATE EXIT COMPLETED • TOKEN CLOSED
                </span>
                <span className="text-xs font-mono font-bold text-slate-500">{exitedPass.passNumber}</span>
              </div>

              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2 text-xs">
                <div className="text-sm font-extrabold text-emerald-950">{exitedPass.name}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-emerald-700 block text-[10px] font-bold uppercase">Entry Time (IST)</span>
                    <strong className="text-emerald-950">{exitedPass.entryTime}</strong>
                  </div>
                  <div>
                    <span className="text-emerald-700 block text-[10px] font-bold uppercase">Return / Exit Time (IST)</span>
                    <strong className="text-emerald-950">{exitedPass.exitTime}</strong>
                  </div>
                </div>
                {exitedPass.durationMinutes !== undefined && (
                  <div className="pt-1 text-emerald-900 font-bold">
                    Total Visit Duration: {formatVisitDuration(exitedPass.durationMinutes)}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setExitedPass(null);
                  setMode('entry');
                }}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Done — Back to Gate Entry
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Return Scan / Exit Gate</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Just like a Metro Exit Gate: enter your Visitor ID (<span className="font-mono">VIS-...</span>) or Mobile Number to stamp IST return time and close your pass.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Visitor ID, Pass QR Token, or Mobile Number
                </label>
                <input
                  value={exitLookup}
                  onChange={(e) => setExitLookup(e.target.value)}
                  placeholder="e.g. VIS-2026-0001-AB12 or 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="font-bold text-amber-900">Exit Time (Auto IST)</span>
                <span className="font-mono font-bold text-amber-700">{liveIst}</span>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleExitSubmit()}
                className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>{submitting ? 'Recording Exit...' : 'Confirm Exit & Close Visitor Pass'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PublicVisitorCheckInPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-xl mx-auto px-4 py-12 text-center text-sm text-slate-500">
          Loading Smart Gate Kiosk...
        </div>
      }
    >
      <VisitorCheckInContent />
    </Suspense>
  );
}
