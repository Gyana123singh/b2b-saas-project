'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  FileCheck,
  Globe,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Settings2,
  UserPlus,
  X,
} from 'lucide-react';
import { formatINR } from '@/store/campus-store';
import {
  CollegeStream,
  EnquiryPriority,
  IAdmissionEnquiry,
  SessionStatus,
  useCollegeAdmissionsStore,
} from '@/store/college-admissions-store';

export function SessionsPortalConfigView() {
  const {
    sessions,
    subjects,
    createSession,
    setSessionStatus,
    togglePortalOpen,
    updateSessionFees,
    addDocumentRequirement,
    addCustomSubject,
  } = useCollegeAdmissionsStore();

  const [sesName, setSesName] = useState('');
  const [acadYear, setAcadYear] = useState('2026-27');
  const [classLevel, setClassLevel] = useState<'+2 Year 1 (Class 11)' | '+2 Year 2 (Class 12)'>('+2 Year 1 (Class 11)');
  const [startDate, setStartDate] = useState('2026-04-01');
  const [endDate, setEndDate] = useState('2026-08-31');

  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [docLabel, setDocLabel] = useState('');
  const [configSessionId, setConfigSessionId] = useState(sessions[0]?.id ?? 'ses-2026');
  const selectedSession = sessions.find((s) => s.id === configSessionId) ?? sessions[0];

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sesName.trim()) return;
    createSession({
      name: sesName.trim(),
      academicYear: acadYear.trim(),
      classLevel,
      startDate,
      endDate,
      status: 'ACTIVE',
      streams: ['SCIENCE', 'COMMERCE', 'ARTS'],
      applicationFeeINR: 500,
      registrationFeeINR: 2000,
      admissionFeeINR: 25000,
      securityDepositINR: 5000,
      hostelAdmissionFeeINR: 42000,
      isPortalPublicOpen: true,
    });
    setSesName('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleCreateSession} className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
          <h3 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-teal-700" />
            <span>Create Admission Session</span>
          </h3>
          <input value={sesName} onChange={(e) => setSesName(e.target.value)} placeholder="Session Name (e.g. +2 Phase II Intake)" required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
          <div className="grid grid-cols-2 gap-2">
            <input value={acadYear} onChange={(e) => setAcadYear(e.target.value)} placeholder="Academic Year" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <select value={classLevel} onChange={(e) => setClassLevel(e.target.value as typeof classLevel)} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle">
              <option value="+2 Year 1 (Class 11)">+2 Year 1</option>
              <option value="+2 Year 2 (Class 12)">+2 Year 2</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-bold">
            + Create Active Session
          </button>
        </form>

        <div className="lg:col-span-2 space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-ink-primary">{s.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    s.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : s.status === 'INACTIVE' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {s.status}
                  </span>
                </div>
                <div className="text-ink-muted">
                  AY {s.academicYear} • {s.classLevel} • {s.startDate} → {s.endDate} • App Fee {formatINR(s.applicationFeeINR)}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Globe className="w-3.5 h-3.5 text-teal-700" />
                  <span className="font-semibold text-ink-secondary">
                    Public Portal: {s.isPortalPublicOpen ? 'OPEN' : 'CLOSED'}
                  </span>
                  <button
                    onClick={() => togglePortalOpen(s.id)}
                    className="text-teal-700 font-bold underline"
                  >
                    Toggle Portal
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {(['ACTIVE', 'INACTIVE', 'ARCHIVED'] as SessionStatus[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => setSessionStatus(s.id, st)}
                    className={`px-2.5 py-1.5 rounded-lg font-bold border ${
                      s.status === st ? 'bg-slate-900 text-white border-slate-900' : 'bg-surface-subtle text-ink-secondary border-line'
                    }`}
                  >
                    {st}
                  </button>
                ))}
                <button
                  onClick={() => setConfigSessionId(s.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 font-bold"
                >
                  Configure
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Document Requirements, Fee Structure & Custom Subjects Config */}
      {selectedSession && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
              <FileCheck className="w-4 h-4 text-teal-700" />
              <span>Required Documents for {selectedSession.name}</span>
            </h3>
            <div className="flex gap-2">
              <input value={docLabel} onChange={(e) => setDocLabel(e.target.value)} placeholder="Add college-defined document (e.g. Gap Certificate)" className="flex-1 px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <button
                type="button"
                onClick={() => {
                  if (!docLabel.trim()) return;
                  addDocumentRequirement(selectedSession.id, {
                    key: docLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_'),
                    label: docLabel.trim(),
                    mandatory: true,
                    allowedTypes: ['PDF', 'JPG', 'PNG'],
                    maxSizeMb: 5,
                    applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'],
                  });
                  setDocLabel('');
                }}
                className="px-3.5 py-2 rounded-xl bg-teal-700 text-white font-bold"
              >
                + Add Doc
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto space-y-1.5">
              {selectedSession.documentRequirements.map((d) => (
                <div key={d.id} className="p-2.5 rounded-xl bg-surface-subtle border border-line flex items-center justify-between">
                  <span className="font-semibold text-ink-primary">{d.label}</span>
                  <span className="text-[10px] font-bold text-ink-muted">
                    {d.mandatory ? 'Mandatory' : 'Optional'} • {d.allowedTypes.join('/')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
              <Settings2 className="w-4 h-4 text-teal-700" />
              <span>Configurable +2 Subjects & Session Fees</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                <div className="text-[10px] text-ink-muted">App Fee</div>
                <div className="font-bold">{formatINR(selectedSession.applicationFeeINR)}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                <div className="text-[10px] text-ink-muted">Admission Fee</div>
                <div className="font-bold">{formatINR(selectedSession.admissionFeeINR)}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                <div className="text-[10px] text-ink-muted">Hostel Adm Fee</div>
                <div className="font-bold">{formatINR(selectedSession.hostelAdmissionFeeINR)}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateSessionFees(selectedSession.id, { applicationFeeINR: selectedSession.applicationFeeINR + 100 })}
              className="text-xs font-bold text-teal-700 underline"
            >
              Adjust App Fee +₹100 (Live Store Config)
            </button>

            <div className="pt-2 border-t border-line space-y-2">
              <div className="font-bold text-ink-secondary">Add Administrator-Defined +2 Subject ({subjects.length} Total)</div>
              <div className="flex gap-2">
                <input value={subCode} onChange={(e) => setSubCode(e.target.value)} placeholder="Code (IT-101)" className="w-28 px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle" />
                <input value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Subject Name (e.g. Information Tech)" className="flex-1 px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle" />
                <button
                  type="button"
                  onClick={() => {
                    if (!subName.trim() || !subCode.trim()) return;
                    addCustomSubject(subName.trim(), subCode.trim(), ['SCIENCE', 'COMMERCE', 'ARTS']);
                    setSubName('');
                    setSubCode('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold"
                >
                  Add Subject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function EnquiriesFollowUpsView({
  onConverted,
}: {
  onConverted?: (appId: string) => void;
}) {
  const {
    enquiries,
    sessions,
    addEnquiry,
    assignEnquiryCounsellor,
    addEnquiryFollowUp,
    convertEnquiryToDraftApp,
  } = useCollegeAdmissionsStore();

  const [query, setQuery] = useState('');
  const [selectedEnq, setSelectedEnq] = useState<IAdmissionEnquiry | null>(null);
  const [followUpNote, setFollowUpNote] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  // Full Enquiry Fields
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2010-05-10');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  const [interestedStream, setInterestedStream] = useState<CollegeStream>('SCIENCE');
  const [interestedCourse, setInterestedCourse] = useState('+2 Science Residential');
  const [previousSchool, setPreviousSchool] = useState('');
  const [district, setDistrict] = useState('Pune');
  const [source, setSource] = useState<IAdmissionEnquiry['source']>('WALK_IN');
  const [counsellor, setCounsellor] = useState('Ms. Rekha Menon');
  const [priority, setPriority] = useState<EnquiryPriority>('HIGH');
  const [notes, setNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('2026-12-02');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return enquiries;
    return enquiries.filter(
      (e) =>
        e.studentName.toLowerCase().includes(q) ||
        e.enquiryNo.toLowerCase().includes(q) ||
        e.district.toLowerCase().includes(q),
    );
  }, [enquiries, query]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentPhone.trim()) return;
    addEnquiry({
      studentName: studentName.trim(),
      studentPhone: studentPhone.trim(),
      parentPhone: parentPhone.trim() || studentPhone.trim(),
      email: email.trim(),
      dateOfBirth,
      gender,
      interestedStream,
      interestedCourse,
      previousSchool,
      district,
      sessionId: sessions[0]?.id ?? 'ses-2026',
      source,
      assignedCounsellor: counsellor,
      priority,
      status: 'NEW',
      notes,
      followUpDate,
    });
    setShowNewModal(false);
    setStudentName('');
    setStudentPhone('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search enquiries by ID, student name or district..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
          />
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="px-4 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" />
          <span>New Student Enquiry</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {filtered.map((enq) => (
            <div key={enq.id} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-teal-700">{enq.enquiryNo}</span>
                    <span className="text-sm font-bold text-ink-primary">{enq.studentName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      enq.priority === 'HIGH' ? 'bg-red-50 text-red-700' : enq.priority === 'MEDIUM' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {enq.priority}
                    </span>
                  </div>
                  <div className="text-ink-muted mt-0.5">
                    {enq.interestedCourse} ({enq.interestedStream}) • {enq.previousSchool} • {enq.district}
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                  enq.status === 'CONVERTED' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                }`}>
                  {enq.status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-ink-secondary">
                <div><Phone className="w-3 h-3 inline mr-1" />{enq.studentPhone}</div>
                <div>Parent: {enq.parentPhone}</div>
                <div>Source: {enq.source}</div>
                <div>Follow-up: {enq.followUpDate}</div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
                <div className="flex items-center gap-2">
                  <span className="text-ink-muted">Counsellor:</span>
                  <select
                    value={enq.assignedCounsellor}
                    onChange={(e) => assignEnquiryCounsellor(enq.id, e.target.value)}
                    className="px-2 py-1 rounded-lg border border-line bg-surface-subtle font-semibold"
                  >
                    <option>Ms. Rekha Menon</option>
                    <option>Mr. Vikram Rao</option>
                    <option>Mrs. Swati Deshpande</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedEnq(enq)}
                    className="px-3 py-1.5 rounded-lg border border-line bg-surface-subtle font-bold"
                  >
                    Follow-Ups ({enq.followUps.length})
                  </button>
                  {enq.status !== 'CONVERTED' && (
                    <button
                      onClick={() => {
                        const appId = convertEnquiryToDraftApp(enq.id);
                        if (appId) onConverted?.(appId);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1"
                    >
                      <span>Convert to App</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Counsellor Follow-Ups Drawer */}
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4 text-xs h-fit">
          <h3 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-teal-700" />
            <span>Counsellor Follow-Up Desk</span>
          </h3>
          {selectedEnq ? (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <div className="font-bold text-ink-primary">{selectedEnq.studentName} ({selectedEnq.enquiryNo})</div>
                <div className="text-ink-muted mt-0.5">{selectedEnq.notes}</div>
              </div>
              <textarea
                value={followUpNote}
                onChange={(e) => setFollowUpNote(e.target.value)}
                rows={3}
                placeholder="Log call/WhatsApp summary..."
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
              />
              <button
                onClick={() => {
                  if (!followUpNote.trim()) return;
                  addEnquiryFollowUp(selectedEnq.id, selectedEnq.assignedCounsellor, followUpNote.trim());
                  setFollowUpNote('');
                }}
                className="w-full py-2 rounded-xl bg-teal-700 text-white font-bold"
              >
                Save Follow-Up Note
              </button>
              <div className="space-y-2 pt-2">
                {selectedEnq.followUps.map((f) => (
                  <div key={f.id} className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                    <div className="font-bold">{f.by} • {f.date}</div>
                    <div className="text-ink-secondary">{f.note}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-ink-muted py-6 text-center">
              Select any enquiry and click Follow-Ups to record counsellor calls and schedule next contact.
            </div>
          )}
        </div>
      </div>

      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-surface-card border border-line rounded-3xl p-6 w-full max-w-2xl space-y-3 text-xs shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink-primary">Log New Admission Enquiry</h3>
              <button type="button" onClick={() => setShowNewModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={studentName} onChange={(e) => setStudentName(e.target.value)} placeholder="Student Name *" required className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <input value={studentPhone} onChange={(e) => setStudentPhone(e.target.value)} placeholder="Student Phone *" required className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <input value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} placeholder="Parent Phone" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <select value={gender} onChange={(e) => setGender(e.target.value as typeof gender)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option>
              </select>
              <select value={interestedStream} onChange={(e) => setInterestedStream(e.target.value as CollegeStream)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="SCIENCE">+2 Science</option><option value="COMMERCE">+2 Commerce</option><option value="ARTS">+2 Arts</option>
              </select>
              <input value={interestedCourse} onChange={(e) => setInterestedCourse(e.target.value)} placeholder="Interested Course" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <input value={previousSchool} onChange={(e) => setPreviousSchool(e.target.value)} placeholder="Previous School" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <select value={source} onChange={(e) => setSource(e.target.value as typeof source)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="WALK_IN">Walk-In</option><option value="WEBSITE">Website</option><option value="REFERRAL">Referral</option><option value="SCHOOL_FAIR">School Fair</option><option value="PHONE">Phone</option>
              </select>
              <select value={priority} onChange={(e) => setPriority(e.target.value as EnquiryPriority)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="HIGH">Priority: High</option><option value="MEDIUM">Priority: Medium</option><option value="LOW">Priority: Low</option>
              </select>
              <input value={counsellor} onChange={(e) => setCounsellor(e.target.value)} placeholder="Assigned Counsellor" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Enquiry notes..." className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-bold inline-flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" /> Save Enquiry
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
