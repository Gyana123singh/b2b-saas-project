'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileText,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CollegeStream,
  IFormFieldDef,
  IPrevAcademicRecord,
  useCollegeAdmissionsStore,
} from '@/store/college-admissions-store';

const STEPS = [
  '1. Basic Info',
  '2. Contact',
  '3. Parent & Guardian',
  '4. Previous Academics',
  '5. Course & Stream',
  '6. Residential & Medical',
  '7. Documents',
  '8. Declaration & Submit',
];

export default function StudentApplicationWizard({
  onSubmitted,
}: {
  onSubmitted?: (appNo: string) => void;
}) {
  const { sessions, formVersions, subjects, submitNewApplication } = useCollegeAdmissionsStore();
  const activeSession = useMemo(
    () => sessions.find((s) => s.status === 'ACTIVE') ?? sessions[0],
    [sessions],
  );
  const activeFormVersion = useMemo(
    () =>
      formVersions.find((fv) => fv.id === activeSession?.formVersionId) ??
      formVersions.find((fv) => fv.published) ??
      formVersions[0],
    [formVersions, activeSession],
  );

  const [step, setStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [successResult, setSuccessResult] = useState<{ appNo: string; isDraft: boolean } | null>(null);

  // Step 1
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2010-05-15');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [nationality, setNationality] = useState('Indian');
  const [religion, setReligion] = useState('');
  const [category, setCategory] = useState<'GEN' | 'OBC' | 'SC' | 'ST' | 'EWS'>('GEN');
  const [motherTongue, setMotherTongue] = useState('Hindi');
  const [aadhaarMasked, setAadhaarMasked] = useState('');
  const [photoFileName, setPhotoFileName] = useState('');
  const [signatureFileName, setSignatureFileName] = useState('');
  const [identificationMarks, setIdentificationMarks] = useState('');

  // Step 2
  const [primaryPhone, setPrimaryPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [email, setEmail] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [district, setDistrict] = useState('Pune');
  const [block, setBlock] = useState('Haveli');
  const [villageOrTown, setVillageOrTown] = useState('Pune');
  const [pinCode, setPinCode] = useState('411001');
  const [addressProofFileName, setAddressProofFileName] = useState('');

  // Step 3
  const [fatherName, setFatherName] = useState('');
  const [fatherPhone, setFatherPhone] = useState('');
  const [fatherEmail, setFatherEmail] = useState('');
  const [fatherOccupation, setFatherOccupation] = useState('');
  const [fatherIncome, setFatherIncome] = useState('');
  const [fatherEducation, setFatherEducation] = useState('');
  const [fatherAddress, setFatherAddress] = useState('');

  const [motherName, setMotherName] = useState('');
  const [motherPhone, setMotherPhone] = useState('');
  const [motherEmail, setMotherEmail] = useState('');
  const [motherOccupation, setMotherOccupation] = useState('');
  const [motherIncome, setMotherIncome] = useState('');
  const [motherEducation, setMotherEducation] = useState('');
  const [motherAddress, setMotherAddress] = useState('');

  const [guardianName, setGuardianName] = useState('');
  const [guardianRel, setGuardianRel] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [guardianAddress, setGuardianAddress] = useState('');
  const [primaryGuardianType, setPrimaryGuardianType] = useState<'FATHER' | 'MOTHER' | 'GUARDIAN'>('FATHER');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [authorizedPickups, setAuthorizedPickups] = useState('');
  const [communicationPref, setCommunicationPref] = useState<'WHATSAPP' | 'SMS' | 'EMAIL' | 'IN_APP'>('WHATSAPP');

  // Step 4: Multiple previous academic records
  const [academicRecords, setAcademicRecords] = useState<IPrevAcademicRecord[]>([
    {
      id: 'rec-1',
      schoolName: '',
      schoolAddress: '',
      board: 'CBSE',
      medium: 'English',
      lastCompletedClass: 'Class 10',
      passingYear: '2026',
      rollNumber: '',
      registrationNumber: '',
      totalMarks: 500,
      marksObtained: 425,
      percentage: 85.0,
      grade: 'A2',
      resultStatus: 'PASS',
    },
  ]);

  // Step 5: Course & Stream (+2 configurable subjects)
  const [firstChoiceStream, setFirstChoiceStream] = useState<CollegeStream>('SCIENCE');
  const [secondChoiceStream, setSecondChoiceStream] = useState<CollegeStream>('COMMERCE');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['English', 'Physics', 'Chemistry', 'Mathematics']);
  const [optionalSubjects, setOptionalSubjects] = useState<string[]>(['Computer Science']);
  const [coursePreference, setCoursePreference] = useState('+2 Science Residential');
  const [quota, setQuota] = useState<'MERIT' | 'MANAGEMENT' | 'SPORTS' | 'RESERVED'>('MERIT');
  const [studyMedium, setStudyMedium] = useState<'English' | 'Hindi' | 'Bilingual'>('English');
  const [hostelRequired, setHostelRequired] = useState(true);
  const [className, setClassName] = useState('1st Year');
  const [manualTotalFeeINR, setManualTotalFeeINR] = useState<number>(185000);
  const [feeManuallyEdited, setFeeManuallyEdited] = useState(false);

  // Step 6: Residential & Medical
  const [preferredHostel, setPreferredHostel] = useState('Vivekananda Hostel');
  const [roomTypePref, setRoomTypePref] = useState<'SINGLE' | 'DOUBLE' | 'TRIPLE'>('DOUBLE');
  const [foodPref, setFoodPref] = useState<'VEG' | 'NON_VEG' | 'JAIN'>('VEG');
  const [knownAllergies, setKnownAllergies] = useState('None');
  const [medicalConditions, setMedicalConditions] = useState('None');
  const [specialAssistance, setSpecialAssistance] = useState('None');

  // Step 7: Documents preview state
  const [localDocs, setLocalDocs] = useState<Record<string, { name: string; type: string; sizeMb: number }>>({});

  // Step 8: Declaration & Custom Answers
  const [customAnswers, setCustomAnswers] = useState<Record<string, string | boolean | string[]>>({});
  const [studentDeclaration, setStudentDeclaration] = useState(false);
  const [parentDeclaration, setParentDeclaration] = useState(false);
  const [accuracyConfirmed, setAccuracyConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const streamSubjects = useMemo(
    () => subjects.filter((s) => s.streams.includes(firstChoiceStream)),
    [subjects, firstChoiceStream],
  );

  const visibleCustomFieldsForStep = (stepNumber: number): IFormFieldDef[] => {
    const fields = activeFormVersion?.fields ?? [];
    return fields.filter((f) => {
      if (f.step !== stepNumber) return false;
      if (f.applicableStreams && f.applicableStreams.length > 0 && !f.applicableStreams.includes(firstChoiceStream)) {
        return false;
      }
      if (f.visibleCategories && f.visibleCategories.length > 0 && !f.visibleCategories.includes(category)) {
        return false;
      }
      if (f.applicantTypeOnly === 'HOSTELLER' && !hostelRequired) return false;
      if (f.applicantTypeOnly === 'DAY_SCHOLAR' && hostelRequired) return false;
      if (f.conditionFieldKey && String(customAnswers[f.conditionFieldKey] ?? '') !== (f.conditionEquals ?? '')) {
        return false;
      }
      return true;
    });
  };

  const renderCustomFields = (stepNum: number) => {
    const list = visibleCustomFieldsForStep(stepNum);
    if (list.length === 0) return null;
    return (
      <div className="pt-3 border-t border-line space-y-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
          College Configured Custom Fields (Form v{activeFormVersion?.versionNumber ?? 1})
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {list.map((f) => {
            const val = customAnswers[f.key];
            if (f.type === 'SECTION_HEADING') {
              return (
                <div key={f.id} className="md:col-span-2 text-xs font-bold text-ink-primary border-b border-line pb-1">
                  {f.label}
                </div>
              );
            }
            if (f.type === 'INFO_TEXT') {
              return (
                <div key={f.id} className="md:col-span-2 text-xs text-ink-secondary bg-surface-subtle p-2.5 rounded-xl">
                  {f.label}
                </div>
              );
            }
            if (f.type === 'CHECKBOX') {
              return (
                <label key={f.id} className="flex items-center gap-2 text-xs text-ink-primary">
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => setCustomAnswers((p) => ({ ...p, [f.key]: e.target.checked }))}
                  />
                  <span>{f.label}{f.required ? ' *' : ''}</span>
                </label>
              );
            }
            if (f.type === 'RADIO' || f.type === 'DROPDOWN') {
              return (
                <div key={f.id} className="space-y-1">
                  <label className="text-xs font-semibold text-ink-secondary">{f.label}{f.required ? ' *' : ''}</label>
                  <select
                    value={String(val ?? '')}
                    onChange={(e) => setCustomAnswers((p) => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                  >
                    <option value="">Select...</option>
                    {(f.options ?? ['Yes', 'No']).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              );
            }
            return (
              <div key={f.id} className="space-y-1">
                <label className="text-xs font-semibold text-ink-secondary">{f.label}{f.required ? ' *' : ''}</label>
                <input
                  type={f.type === 'NUMBER' ? 'number' : f.type === 'DATE' ? 'date' : 'text'}
                  value={String(val ?? '')}
                  placeholder={f.placeholder}
                  onChange={(e) => setCustomAnswers((p) => ({ ...p, [f.key]: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const handleFileSim = (docKey: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toUpperCase() || '';
    if (!['PDF', 'JPG', 'JPEG', 'PNG'].includes(ext)) {
      setErrorMsg(`Invalid file format (${ext}). Only PDF, JPG, JPEG, PNG supported.`);
      return;
    }
    const sizeMb = Number((file.size / (1024 * 1024)).toFixed(2));
    if (sizeMb > 5) {
      setErrorMsg(`File "${file.name}" (${sizeMb} MB) exceeds 5 MB limit.`);
      return;
    }
    setErrorMsg('');
    setLocalDocs((p) => ({ ...p, [docKey]: { name: file.name, type: ext, sizeMb } }));
  };

  const handleFinalSubmit = (asDraft: boolean) => {
    setErrorMsg('');
    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ').trim();
    if (!firstName.trim() || !lastName.trim()) {
      setErrorMsg('Student First Name and Last Name are required.');
      setStep(0);
      return;
    }
    if (!primaryPhone.trim() || !email.trim()) {
      setErrorMsg('Primary mobile and email are required.');
      setStep(1);
      return;
    }
    if (!asDraft && (!studentDeclaration || !parentDeclaration || !accuracyConfirmed || !termsAccepted)) {
      setErrorMsg('Please confirm all Student/Parent declarations and privacy consent before final submission.');
      return;
    }

    const res = submitNewApplication(
      {
        sessionId: activeSession?.id ?? 'ses-2026',
        academicYear: activeSession?.academicYear ?? '2026-27',
        source: 'PORTAL',
        status: asDraft ? 'DRAFT' : 'SUBMITTED',
        formVersionId: activeFormVersion?.id ?? 'fv-1',
        customAnswers,
        submittedAt: asDraft ? undefined : new Date().toISOString().slice(0, 16).replace('T', ' '),
        fullName,
        firstName: firstName.trim(),
        middleName: middleName.trim(),
        lastName: lastName.trim(),
        dateOfBirth,
        gender,
        bloodGroup,
        nationality,
        religion,
        category,
        motherTongue,
        aadhaarMasked: aadhaarMasked ? `XXXX-XXXX-${aadhaarMasked.slice(-4)}` : '',
        photoFileName,
        signatureFileName,
        identificationMarks,
        primaryPhone: primaryPhone.trim(),
        alternatePhone,
        email: email.trim(),
        currentAddress,
        permanentAddress,
        state: stateName,
        district,
        block,
        villageOrTown,
        pinCode,
        addressProofFileName,
        father: { name: fatherName, phone: fatherPhone, email: fatherEmail, occupation: fatherOccupation, annualIncome: fatherIncome, education: fatherEducation, address: fatherAddress },
        mother: { name: motherName, phone: motherPhone, email: motherEmail, occupation: motherOccupation, annualIncome: motherIncome, education: motherEducation, address: motherAddress },
        guardian: { name: guardianName, relationship: guardianRel, phone: guardianPhone, email: guardianEmail, address: guardianAddress },
        primaryGuardianType,
        emergencyContact: emergencyContact || fatherPhone || motherPhone || guardianPhone || primaryPhone,
        authorizedPickups,
        communicationPref,
        academicRecords,
        className,
        manualTotalFeeINR: Math.max(0, Math.round(Number(manualTotalFeeINR) || 0)),
        firstChoiceStream,
        secondChoiceStream,
        selectedSubjects,
        optionalSubjects,
        coursePreference,
        quota,
        studyMedium,
        hostelRequired,
        preferredHostel,
        roomTypePref,
        foodPref,
        knownAllergies,
        medicalConditions,
        specialAssistance,
        studentDeclaration,
        parentDeclaration,
        accuracyConfirmed,
        termsAccepted,
        consentTimestamp: asDraft ? undefined : new Date().toISOString().slice(0, 16).replace('T', ' '),
      },
      asDraft,
    );

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSuccessResult({ appNo: res.applicationNo, isDraft: asDraft });
    onSubmitted?.(res.applicationNo);
  };

  if (successResult) {
    return (
      <div className="bg-surface-card border border-emerald-200 rounded-3xl p-8 text-center space-y-4 shadow-card">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-ink-primary">
          {successResult.isDraft ? 'Application Saved as Draft' : 'Application Successfully Submitted'}
        </h2>
        <div className="inline-block px-4 py-2 rounded-xl bg-teal-50 border border-teal-200 text-sm font-mono font-bold text-teal-800">
          Application No: {successResult.appNo}
        </div>
        <p className="text-xs text-ink-secondary max-w-md mx-auto">
          Form v{activeFormVersion?.versionNumber ?? 1} snapshot preserved. Note: Final Admission Number & Student ID are generated only after official verification, payment, and admission confirmation.
        </p>
        <button
          onClick={() => {
            setSuccessResult(null);
            setStep(0);
          }}
          className="px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-bold"
        >
          Start Another Application
        </button>
      </div>
    );
  }

  return (
    <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-4">
        <div>
          <h2 className="text-lg font-bold text-ink-primary">
            +2 Student Admission Application ({activeSession?.academicYear ?? '2026-27'})
          </h2>
          <p className="text-xs text-ink-muted">
            Session: {activeSession?.name} • Active Form v{activeFormVersion?.versionNumber ?? 1}
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
          Step {step + 1} of {STEPS.length}
        </span>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-4 lg:grid-cols-8 gap-1.5">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`px-2 py-2 rounded-xl text-[11px] font-bold border text-center transition ${
              step === idx
                ? 'bg-teal-700 text-white border-teal-700'
                : idx < step
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-surface-subtle text-ink-muted border-line'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {/* STEP 1 */}
      {step === 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-ink-primary">Step 1: Basic Student Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First Name *" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={middleName} onChange={(e) => setMiddleName(e.target.value)} placeholder="Middle Name" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last Name *" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <div className="space-y-1">
              <label className="text-[11px] text-ink-muted">Date of Birth</label>
              <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-ink-muted">Gender</label>
              <select value={gender} onChange={(e) => setGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER')} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-ink-muted">Blood Group</label>
              <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((b) => <option key={b}>{b}</option>)}
              </select>
            </div>
            <input value={nationality} onChange={(e) => setNationality(e.target.value)} placeholder="Nationality" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={religion} onChange={(e) => setReligion(e.target.value)} placeholder="Religion (Optional)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <select value={category} onChange={(e) => setCategory(e.target.value as 'GEN' | 'OBC' | 'SC' | 'ST' | 'EWS')} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              <option value="GEN">Category: General</option>
              <option value="OBC">OBC</option>
              <option value="SC">SC</option>
              <option value="ST">ST</option>
              <option value="EWS">EWS</option>
            </select>
            <input value={motherTongue} onChange={(e) => setMotherTongue(e.target.value)} placeholder="Mother Tongue" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={aadhaarMasked} onChange={(e) => setAadhaarMasked(e.target.value)} placeholder="Aadhaar Last 4 / Full (Lawfully Collected)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={identificationMarks} onChange={(e) => setIdentificationMarks(e.target.value)} placeholder="Identification Marks (Optional)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={photoFileName} onChange={(e) => setPhotoFileName(e.target.value)} placeholder="Student Photo File (e.g. photo.jpg)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={signatureFileName} onChange={(e) => setSignatureFileName(e.target.value)} placeholder="Signature File (e.g. sig.png)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
          </div>
          {renderCustomFields(1)}
        </div>
      )}

      {/* STEP 2 */}
      {step === 1 && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-ink-primary">Step 2: Contact Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <input value={primaryPhone} onChange={(e) => setPrimaryPhone(e.target.value)} placeholder="Primary Mobile (+91...) *" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={alternatePhone} onChange={(e) => setAlternatePhone(e.target.value)} placeholder="Alternate Mobile" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address *" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <div className="md:col-span-3">
              <input value={currentAddress} onChange={(e) => setCurrentAddress(e.target.value)} placeholder="Current Address" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <div className="md:col-span-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-secondary">Permanent Address</span>
              <button
                type="button"
                onClick={() => setPermanentAddress(currentAddress)}
                className="text-xs font-bold text-teal-700 inline-flex items-center gap-1 hover:underline"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Permanent Address from Current</span>
              </button>
            </div>
            <div className="md:col-span-3">
              <input value={permanentAddress} onChange={(e) => setPermanentAddress(e.target.value)} placeholder="Permanent Address" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <input value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={block} onChange={(e) => setBlock(e.target.value)} placeholder="Block / Taluka" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={villageOrTown} onChange={(e) => setVillageOrTown(e.target.value)} placeholder="Village / Town" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={pinCode} onChange={(e) => setPinCode(e.target.value)} placeholder="PIN Code" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={addressProofFileName} onChange={(e) => setAddressProofFileName(e.target.value)} placeholder="Address Proof Ref (e.g. utility.pdf)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
          </div>
          {renderCustomFields(2)}
        </div>
      )}

      {/* STEP 3 */}
      {step === 2 && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-ink-primary">Step 3: Parent & Guardian Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-surface-subtle border border-line space-y-2">
              <div className="font-bold text-ink-primary">Father Details (Optional if Single/Guardian)</div>
              <input value={fatherName} onChange={(e) => setFatherName(e.target.value)} placeholder="Father Full Name" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={fatherPhone} onChange={(e) => setFatherPhone(e.target.value)} placeholder="Mobile" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={fatherEmail} onChange={(e) => setFatherEmail(e.target.value)} placeholder="Email" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={fatherOccupation} onChange={(e) => setFatherOccupation(e.target.value)} placeholder="Occupation" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={fatherIncome} onChange={(e) => setFatherIncome(e.target.value)} placeholder="Annual Income (INR)" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={fatherEducation} onChange={(e) => setFatherEducation(e.target.value)} placeholder="Education" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={fatherAddress} onChange={(e) => setFatherAddress(e.target.value)} placeholder="Address" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
            </div>
            <div className="p-3.5 rounded-2xl bg-surface-subtle border border-line space-y-2">
              <div className="font-bold text-ink-primary">Mother Details</div>
              <input value={motherName} onChange={(e) => setMotherName(e.target.value)} placeholder="Mother Full Name" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={motherPhone} onChange={(e) => setMotherPhone(e.target.value)} placeholder="Mobile" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={motherEmail} onChange={(e) => setMotherEmail(e.target.value)} placeholder="Email" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={motherOccupation} onChange={(e) => setMotherOccupation(e.target.value)} placeholder="Occupation" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={motherIncome} onChange={(e) => setMotherIncome(e.target.value)} placeholder="Annual Income (INR)" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={motherEducation} onChange={(e) => setMotherEducation(e.target.value)} placeholder="Education" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={motherAddress} onChange={(e) => setMotherAddress(e.target.value)} placeholder="Address" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
            </div>
            <div className="p-3.5 rounded-2xl bg-surface-subtle border border-line space-y-2">
              <div className="font-bold text-ink-primary">Local / Legal Guardian</div>
              <input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} placeholder="Guardian Name" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={guardianRel} onChange={(e) => setGuardianRel(e.target.value)} placeholder="Relationship (Uncle / Aunt / Sibling)" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} placeholder="Mobile" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={guardianEmail} onChange={(e) => setGuardianEmail(e.target.value)} placeholder="Email" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              <input value={guardianAddress} onChange={(e) => setGuardianAddress(e.target.value)} placeholder="Address" className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <select value={primaryGuardianType} onChange={(e) => setPrimaryGuardianType(e.target.value as 'FATHER' | 'MOTHER' | 'GUARDIAN')} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              <option value="FATHER">Primary Guardian: Father</option>
              <option value="MOTHER">Primary Guardian: Mother</option>
              <option value="GUARDIAN">Primary Guardian: Local/Legal Guardian</option>
            </select>
            <input value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} placeholder="24x7 Emergency Contact Phone" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={authorizedPickups} onChange={(e) => setAuthorizedPickups(e.target.value)} placeholder="Authorized Gate Pickup Contacts" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <select value={communicationPref} onChange={(e) => setCommunicationPref(e.target.value as 'WHATSAPP' | 'SMS' | 'EMAIL' | 'IN_APP')} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              <option value="WHATSAPP">Pref: WhatsApp</option>
              <option value="SMS">Pref: SMS</option>
              <option value="EMAIL">Pref: Email</option>
              <option value="IN_APP">Pref: In-App Only</option>
            </select>
          </div>
          {renderCustomFields(3)}
        </div>
      )}

      {/* STEP 4 */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink-primary">Step 4: Previous Academic Information</h3>
            <button
              type="button"
              onClick={() =>
                setAcademicRecords((p) => [
                  ...p,
                  { id: `rec-${Date.now()}`, schoolName: '', schoolAddress: '', board: 'State Board', medium: 'English', lastCompletedClass: 'Class 9', passingYear: '2025', rollNumber: '', registrationNumber: '', totalMarks: 500, marksObtained: 400, percentage: 80, grade: 'A', resultStatus: 'PASS' },
                ])
              }
              className="px-3 py-1.5 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Academic Record</span>
            </button>
          </div>
          {academicRecords.map((rec, idx) => (
            <div key={rec.id} className="p-4 rounded-2xl bg-surface-subtle border border-line space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-ink-primary">Record #{idx + 1}</span>
                {academicRecords.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setAcademicRecords((p) => p.filter((x) => x.id !== rec.id))}
                    className="text-red-600 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                <input value={rec.schoolName} onChange={(e) => setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, schoolName: e.target.value } : x))} placeholder="Previous School Name" className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
                <input value={rec.schoolAddress} onChange={(e) => setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, schoolAddress: e.target.value } : x))} placeholder="School Address" className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
                <input value={rec.board} onChange={(e) => setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, board: e.target.value } : x))} placeholder="Board (CBSE/CHSE/ICSE)" className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
                <input value={rec.medium} onChange={(e) => setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, medium: e.target.value } : x))} placeholder="Medium" className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
                <input value={rec.lastCompletedClass} onChange={(e) => setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, lastCompletedClass: e.target.value } : x))} placeholder="Last Class (Class 10)" className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
                <input value={rec.passingYear} onChange={(e) => setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, passingYear: e.target.value } : x))} placeholder="Passing Year" className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
                <input value={rec.rollNumber} onChange={(e) => setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, rollNumber: e.target.value } : x))} placeholder="Board Roll No" className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
                <input value={rec.registrationNumber} onChange={(e) => setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, registrationNumber: e.target.value } : x))} placeholder="Registration No" className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
                <input
                  type="number"
                  value={rec.totalMarks}
                  onChange={(e) => {
                    const tot = Math.max(1, Number(e.target.value) || 1);
                    setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, totalMarks: tot, percentage: Number(((x.marksObtained / tot) * 100).toFixed(1)) } : x));
                  }}
                  placeholder="Total Marks"
                  className="px-2.5 py-1.5 rounded-lg border border-line bg-white"
                />
                <input
                  type="number"
                  value={rec.marksObtained}
                  onChange={(e) => {
                    const obt = Math.max(0, Number(e.target.value) || 0);
                    setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, marksObtained: obt, percentage: Number(((obt / Math.max(1, x.totalMarks)) * 100).toFixed(1)) } : x));
                  }}
                  placeholder="Marks Obtained"
                  className="px-2.5 py-1.5 rounded-lg border border-line bg-white"
                />
                <div className="px-2.5 py-1.5 rounded-lg border border-line bg-emerald-50 font-bold text-emerald-800">
                  {rec.percentage}% ({rec.resultStatus})
                </div>
                <input value={rec.grade} onChange={(e) => setAcademicRecords((p) => p.map((x) => x.id === rec.id ? { ...x, grade: e.target.value } : x))} placeholder="Grade" className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
              </div>
            </div>
          ))}
          {renderCustomFields(4)}
        </div>
      )}

      {/* STEP 5 */}
      {step === 4 && (
        <div className="space-y-4 text-xs">
          <h3 className="text-sm font-bold text-ink-primary">Step 5: +2 Course & Stream Selection (Configurable)</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-ink-muted">1st Choice Stream</label>
              <select
                value={firstChoiceStream}
                onChange={(e) => {
                  const st = e.target.value as CollegeStream;
                  setFirstChoiceStream(st);
                  setSelectedSubjects(subjects.filter((s) => s.streams.includes(st) && s.isCompulsory).map((s) => s.name));
                  if (!feeManuallyEdited) {
                    setManualTotalFeeINR(st === 'SCIENCE' ? 185000 : st === 'COMMERCE' ? 145000 : 125000);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold"
              >
                <option value="SCIENCE">+2 Science</option>
                <option value="COMMERCE">+2 Commerce</option>
                <option value="ARTS">+2 Arts</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-ink-muted">2nd Choice Stream</label>
              <select value={secondChoiceStream} onChange={(e) => setSecondChoiceStream(e.target.value as CollegeStream)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="COMMERCE">+2 Commerce</option>
                <option value="ARTS">+2 Arts</option>
                <option value="SCIENCE">+2 Science</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-ink-muted">Admission Quota</label>
              <select value={quota} onChange={(e) => setQuota(e.target.value as typeof quota)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="MERIT">Merit Quota</option>
                <option value="MANAGEMENT">Management Quota</option>
                <option value="SPORTS">Sports Quota</option>
                <option value="RESERVED">Reserved Category Quota</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-ink-muted">Preferred Study Medium</label>
              <select value={studyMedium} onChange={(e) => setStudyMedium(e.target.value as typeof studyMedium)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Bilingual">Bilingual</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-ink-secondary">Configurable Subjects for {firstChoiceStream} Stream</div>
            <div className="flex flex-wrap gap-2">
              {streamSubjects.map((sub) => {
                const active = selectedSubjects.includes(sub.name);
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() =>
                      setSelectedSubjects((p) => (p.includes(sub.name) ? p.filter((x) => x !== sub.name) : [...p, sub.name]))
                    }
                    className={`px-3 py-1.5 rounded-xl font-semibold border ${
                      active ? 'bg-teal-700 text-white border-teal-700' : 'bg-surface-subtle text-ink-primary border-line'
                    }`}
                  >
                    {sub.name} ({sub.code})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input value={coursePreference} onChange={(e) => setCoursePreference(e.target.value)} placeholder="Course Preference (e.g. +2 Science Integrated JEE/NEET)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input
              value={optionalSubjects.join(', ')}
              onChange={(e) => setOptionalSubjects(e.target.value.split(',').map((x) => x.trim()).filter(Boolean))}
              placeholder="Optional Subjects (comma-separated)"
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-ink-primary">
                Student Manual Total Fee Structure (Class &amp; Stream Wise)
              </div>
              <span className="text-[11px] font-semibold text-teal-700">
                Reflects directly in Fee Management, Due/Overdue &amp; Receipts
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-ink-muted font-semibold">Class / Year</label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-white font-bold"
                >
                  <option value="1st Year">1st Year (+2 XI)</option>
                  <option value="2nd Year">2nd Year (+2 XII)</option>
                  <option value="Class XI">Class XI</option>
                  <option value="Class XII">Class XII</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-ink-muted font-semibold">Manual Total Fees (INR) *</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={manualTotalFeeINR}
                  onChange={(e) => {
                    setFeeManuallyEdited(true);
                    setManualTotalFeeINR(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-teal-300 bg-white font-black text-teal-800"
                />
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-line flex flex-col justify-center">
                <span className="text-[10px] uppercase font-bold text-ink-muted">Assigned Fee Scope</span>
                <span className="font-bold text-ink-primary">
                  {className} • {firstChoiceStream} — ₹{Number(manualTotalFeeINR || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 p-3 rounded-xl bg-teal-50 border border-teal-200 font-bold text-teal-900">
            <input type="checkbox" checked={hostelRequired} onChange={(e) => setHostelRequired(e.target.checked)} />
            <span>Residential Student — Hostel Accommodation Required (Uncheck for Day-Scholar)</span>
          </label>
          {renderCustomFields(5)}
        </div>
      )}

      {/* STEP 6 */}
      {step === 5 && (
        <div className="space-y-4 text-xs">
          <h3 className="text-sm font-bold text-ink-primary">Step 6: Residential & Medical Safety Information</h3>
          {hostelRequired ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select value={preferredHostel} onChange={(e) => setPreferredHostel(e.target.value)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option>Vivekananda Hostel</option>
                <option>Tagore Hostel</option>
                <option>Kalam Hostel</option>
                <option>Sarojini Hostel</option>
              </select>
              <select value={roomTypePref} onChange={(e) => setRoomTypePref(e.target.value as typeof roomTypePref)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="SINGLE">Room Preference: Single Bed</option>
                <option value="DOUBLE">Room Preference: 2-Bed Sharing</option>
                <option value="TRIPLE">Room Preference: 3-Bed Sharing</option>
              </select>
              <select value={foodPref} onChange={(e) => setFoodPref(e.target.value as typeof foodPref)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="VEG">Mess Food: Vegetarian</option>
                <option value="NON_VEG">Mess Food: Non-Vegetarian</option>
                <option value="JAIN">Mess Food: Jain / Pure Veg</option>
              </select>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-surface-subtle border border-line text-ink-secondary">
              Applicant opted for <strong>Day-Scholar</strong> mode.
            </div>
          )}

          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-amber-900">
              <ShieldAlert className="w-4 h-4" />
              <span>Student Safety & Medical Info (Restricted to Authorized Warden / Medical Staff)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <input value={knownAllergies} onChange={(e) => setKnownAllergies(e.target.value)} placeholder="Known Allergies" className="px-3 py-2 rounded-xl border border-line bg-white" />
              <input value={medicalConditions} onChange={(e) => setMedicalConditions(e.target.value)} placeholder="Disclosed Medical Conditions" className="px-3 py-2 rounded-xl border border-line bg-white" />
              <input value={specialAssistance} onChange={(e) => setSpecialAssistance(e.target.value)} placeholder="Special Assistance Requirements" className="px-3 py-2 rounded-xl border border-line bg-white" />
            </div>
          </div>
          {renderCustomFields(6)}
        </div>
      )}

      {/* STEP 7 */}
      {step === 6 && (
        <div className="space-y-4 text-xs">
          <h3 className="text-sm font-bold text-ink-primary">
            Step 7: Document Upload (PDF, JPG, JPEG, PNG • Max 5 MB)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(activeSession?.documentRequirements ?? []).map((doc) => {
              const up = localDocs[doc.key];
              return (
                <div key={doc.id} className="p-3.5 rounded-2xl bg-surface-subtle border border-line flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-ink-primary flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-teal-700" />
                      <span>{doc.label}{doc.mandatory ? ' *' : ''}</span>
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      Allowed: {doc.allowedTypes.join('/')} • Max {doc.maxSizeMb} MB
                    </div>
                    {up && (
                      <div className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                        Uploaded: {up.name} ({up.sizeMb} MB)
                      </div>
                    )}
                  </div>
                  <label className="px-3 py-1.5 rounded-xl bg-white border border-line font-bold text-teal-700 cursor-pointer inline-flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{up ? 'Replace' : 'Upload'}</span>
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => handleFileSim(doc.key, e)} />
                  </label>
                </div>
              );
            })}
          </div>
          {renderCustomFields(7)}
        </div>
      )}

      {/* STEP 8 */}
      {step === 7 && (
        <div className="space-y-4 text-xs">
          <h3 className="text-sm font-bold text-ink-primary">Step 8: Final Preview, Declaration & Submission</h3>
          <div className="p-4 rounded-2xl bg-surface-subtle border border-line grid grid-cols-1 md:grid-cols-2 gap-2">
            <div><strong>Applicant:</strong> {[firstName, middleName, lastName].filter(Boolean).join(' ') || 'Pending'}</div>
            <div><strong>Contact:</strong> {primaryPhone || 'N/A'} • {email || 'N/A'}</div>
            <div><strong>Stream &amp; Class:</strong> {className} • +2 {firstChoiceStream} (2nd: {secondChoiceStream}) • {quota}</div>
            <div><strong>Manual Total Fees:</strong> ₹{Number(manualTotalFeeINR || 0).toLocaleString('en-IN')}</div>
            <div><strong>Hostel Preference:</strong> {hostelRequired ? `${preferredHostel} (${roomTypePref}, ${foodPref})` : 'Day Scholar'}</div>
          </div>
          <div className="space-y-2 p-4 rounded-2xl bg-white border border-line">
            <label className="flex items-center gap-2"><input type="checkbox" checked={studentDeclaration} onChange={(e) => setStudentDeclaration(e.target.checked)} /> <span>Student Declaration: I affirm all academic & personal facts are true.</span></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={parentDeclaration} onChange={(e) => setParentDeclaration(e.target.checked)} /> <span>Parent / Guardian Declaration: Consent to hostel & college conduct rules.</span></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={accuracyConfirmed} onChange={(e) => setAccuracyConfirmed(e.target.checked)} /> <span>Information Accuracy Confirmation verified.</span></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} /> <span>Terms & Privacy Digital Consent acknowledged.</span></label>
          </div>
        </div>
      )}

      {/* Footer Nav */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
        <div className="flex gap-2">
          {step > 0 && (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="px-4 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-bold">
              ← Previous
            </button>
          )}
          <button type="button" onClick={() => handleFinalSubmit(true)} className="px-4 py-2 rounded-xl border border-line bg-white text-xs font-bold text-ink-secondary">
            Save as Draft
          </button>
        </div>
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={() => setStep((s) => s + 1)} className="px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-bold">
            Next Step →
          </button>
        ) : (
          <button type="button" onClick={() => handleFinalSubmit(false)} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
            Submit Final Application
          </button>
        )}
      </div>
    </div>
  );
}
