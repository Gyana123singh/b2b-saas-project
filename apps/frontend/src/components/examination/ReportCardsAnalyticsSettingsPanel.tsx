'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  FileText,
  Printer,
  QrCode,
  Settings,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { validateGradingRanges } from '@businessos/shared';
import { useExaminationStore } from '../../store/examination-store';

interface Props {
  subView: 'REPORT_CARDS' | 'ANALYTICS' | 'SETTINGS';
  onToast: (msg: string, isErr?: boolean) => void;
}

export function ReportCardsAnalyticsSettingsPanel({ subView, onToast }: Props) {
  const store = useExaminationStore();

  const activeExam = useMemo(
    () => store.examinations.find((e) => e.id === store.activeExamId) || store.examinations[0],
    [store.examinations, store.activeExamId]
  );

  // ---------- REPORT CARD VIEWER ----------
  const [selectedTemplateId, setSelectedTemplateId] = useState(store.reportCardTemplates[0]?.id || 'rc-tpl-college-std');
  const [selectedStudentId, setSelectedStudentId] = useState('cstu-1');

  // ---------- GRADING RANGE DRAFT ----------
  const [selectedSchemeId, setSelectedSchemeId] = useState(store.gradingSchemes[0]?.id || 'gs-college-10pt');
  const selectedScheme = useMemo(
    () => store.gradingSchemes.find((g) => g.id === selectedSchemeId) || store.gradingSchemes[0],
    [store.gradingSchemes, selectedSchemeId]
  );
  const [draftRanges, setDraftRanges] = useState(() => structuredClone(selectedScheme?.ranges || []));

  // Sync draft when switching scheme cleanly
  const switchScheme = (id: string) => {
    setSelectedSchemeId(id);
    const sc = store.gradingSchemes.find((g) => g.id === id);
    if (sc) setDraftRanges(structuredClone(sc.ranges));
  };

  // ==========================================
  // 1. DYNAMIC REPORT CARDS & BULK PRINT PACK
  // ==========================================
  if (subView === 'REPORT_CARDS') {
    const examResults = store.results.filter((r) => r.examId === activeExam?.id);
    const currentResult = examResults.find((r) => r.studentId === selectedStudentId) || examResults[0];
    const tpl =
      store.reportCardTemplates.find((t) => t.id === selectedTemplateId) || store.reportCardTemplates[0];
    const savedCard = store.generatedReportCards.find(
      (c) => c.examId === activeExam?.id && c.studentId === currentResult?.studentId
    );
    const displayRes = savedCard?.resultSnapshot || currentResult;

    // Derive union of all active component keys across displayed subjects (hides unused columns cleanly!)
    const activeCompKeys = useMemo(() => {
      const keys = new Set<string>();
      (displayRes?.subjectResults || []).forEach((sr) => {
        sr.componentConfigs.forEach((c) => keys.add(c.key));
      });
      return Array.from(keys);
    }, [displayRes]);

    return (
      <div className="space-y-5">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            <select
              value={currentResult?.studentId || ''}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl"
            >
              {examResults.map((r) => (
                <option key={r.id} value={r.studentId}>
                  {r.rollNo} — {r.studentName} ({r.overallPercentage.toFixed(1)}%)
                </option>
              ))}
            </select>
            <select
              value={selectedTemplateId}
              onChange={(e) => setSelectedTemplateId(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl"
            >
              {store.reportCardTemplates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">
              {savedCard ? 'Published Immutable Card' : 'Provisional Live Preview'}
            </span>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
          </div>
        </div>

        {!displayRes || !tpl ? (
          <div className="p-6 text-center text-xs text-slate-500 border border-slate-200 rounded-2xl">
            No results available for this examination yet. Run Calculate Results first.
          </div>
        ) : (
          <div className="bg-white border-2 border-slate-300 rounded-2xl p-6 max-w-4xl mx-auto shadow-sm space-y-5">
            {/* Institution Banner */}
            <div className="flex items-start justify-between border-b-2 pb-4" style={{ borderColor: tpl.accentColor }}>
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-base"
                  style={{ backgroundColor: tpl.accentColor }}
                >
                  {tpl.logoText}
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900">{tpl.collegeName}</h2>
                  <p className="text-xs text-slate-500">{tpl.collegeAddress}</p>
                  <p className="text-xs font-bold text-indigo-700 mt-0.5">
                    {displayRes.examName} — Academic Session {displayRes.academicYear}
                  </p>
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 rounded-lg font-mono font-bold text-slate-700">
                  <QrCode className="w-3.5 h-3.5" /> {savedCard?.qrHash || `PREVIEW-${displayRes.rollNo}`}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">Status: {displayRes.approvalStatus}</div>
              </div>
            </div>

            {/* Student Metadata Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div><span className="text-slate-400">Student Name:</span> <strong className="text-slate-900 block">{displayRes.studentName}</strong></div>
              <div><span className="text-slate-400">Roll / Reg No:</span> <strong className="font-mono text-slate-900 block">{displayRes.rollNo}</strong></div>
              <div><span className="text-slate-400">Class & Section:</span> <strong className="text-slate-900 block">{displayRes.className} ({displayRes.sectionId})</strong></div>
              <div><span className="text-slate-400">Stream:</span> <strong className="text-slate-900 block">{displayRes.stream}</strong></div>
              {tpl.customFields.map((cf) => (
                <div key={cf.key}><span className="text-slate-400">{cf.label}:</span> <strong className="text-slate-800 block">{cf.defaultValue}</strong></div>
              ))}
            </div>

            {/* Dynamic Component-Wise Scholastic Table (Hides unused columns!) */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-800 text-white uppercase text-[10px]">
                  <tr>
                    <th className="px-3 py-2.5">Subject Code & Paper</th>
                    {tpl.showComponentBreakdown &&
                      activeCompKeys.map((k) => <th key={k} className="px-3 py-2.5 text-center">{k}</th>)}
                    <th className="px-3 py-2.5 text-center">Obtained / Max</th>
                    <th className="px-3 py-2.5 text-center">%</th>
                    <th className="px-3 py-2.5 text-center">Grade</th>
                    <th className="px-3 py-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {displayRes.subjectResults.map((sr) => (
                    <tr key={sr.subjectId}>
                      <td className="px-3 py-2 font-bold text-slate-900">
                        {sr.subjectName} <span className="font-mono text-[10px] text-slate-400">({sr.subjectCode})</span>
                      </td>
                      {tpl.showComponentBreakdown &&
                        activeCompKeys.map((k) => {
                          const cfg = sr.componentConfigs.find((c) => c.key === k);
                          return (
                            <td key={k} className="px-3 py-2 text-center font-mono text-slate-700">
                              {cfg ? `${sr.componentMarks[k] ?? 0}/${cfg.maxMarks}` : '—'}
                            </td>
                          );
                        })}
                      <td className="px-3 py-2 text-center font-black">{sr.obtainedMarks} / {sr.maxMarks}</td>
                      <td className="px-3 py-2 text-center font-semibold">{sr.percentage.toFixed(1)}%</td>
                      <td className="px-3 py-2 text-center font-black text-indigo-700">{sr.grade}</td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${sr.isPass ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {sr.status === 'ABSENT' ? 'ABSENT' : sr.status === 'EXEMPTED' ? 'EXEMPTED' : sr.isPass ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Consolidated Performance Strip */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 bg-indigo-50/70 border border-indigo-200 rounded-xl p-3.5 text-center">
              <div><div className="text-[10px] font-bold text-indigo-700">Total Marks</div><div className="text-base font-black text-indigo-950">{displayRes.totalObtained}/{displayRes.totalMax}</div></div>
              <div><div className="text-[10px] font-bold text-indigo-700">Overall %</div><div className="text-base font-black text-indigo-950">{displayRes.overallPercentage.toFixed(2)}%</div></div>
              <div><div className="text-[10px] font-bold text-indigo-700">Overall Grade</div><div className="text-base font-black text-indigo-950">{displayRes.overallGrade} (GP {displayRes.overallGradePoint})</div></div>
              <div><div className="text-[10px] font-bold text-indigo-700">Final Verdict</div><div className={`text-base font-black ${displayRes.overallResult === 'PASS' ? 'text-emerald-700' : 'text-rose-700'}`}>{displayRes.overallResult}</div></div>
              <div><div className="text-[10px] font-bold text-indigo-700">Class Rank</div><div className="text-base font-black text-indigo-950">{tpl.showRank && displayRes.rank ? `#${displayRes.rank}` : '—'}</div></div>
            </div>

            {/* Remarks & Frozen Historical Policy Attribution */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-600">Class Teacher / Mentor Remarks</div>
                <p className="text-slate-800 mt-1">{displayRes.teacherRemarks}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-600">Principal Remarks</div>
                <p className="text-slate-800 mt-1">{displayRes.principalRemarks}</p>
              </div>
            </div>

            <div className="text-[10px] text-slate-400 flex flex-wrap justify-between border-t border-slate-200 pt-3">
              <span>Evaluated Under Frozen Policy: {displayRes.appliedPolicySnapshot.name}</span>
              <span>Grading Scale Snapshot: {displayRes.appliedGradingSnapshot.name}</span>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-8 text-center text-xs font-bold text-slate-700">
              {tpl.signatureTitles.map((sig) => (
                <div key={sig} className="border-t border-slate-300 pt-2">{sig}</div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // 2. EXAMINATION ANALYTICS DASHBOARD
  // ==========================================
  if (subView === 'ANALYTICS') {
    const examResults = store.results.filter((r) => r.examId === activeExam?.id);
    const subjectStats = (activeExam?.subjects || []).map((sub) => {
      const sResults = examResults
        .map((r) => r.subjectResults.find((x) => x.subjectId === sub.subjectId))
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      const avg = sResults.length ? sResults.reduce((a, b) => a + b.percentage, 0) / sResults.length : 0;
      const passRate = sResults.length ? (sResults.filter((x) => x.isPass).length / sResults.length) * 100 : 0;
      return { name: sub.subjectName, code: sub.subjectCode, avg, passRate, failedCount: sResults.filter((x) => !x.isPass).length };
    });

    const gradeCounts: Record<string, number> = {};
    examResults.forEach((r) => {
      gradeCounts[r.overallGrade] = (gradeCounts[r.overallGrade] || 0) + 1;
    });

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Subject Average & Pass Rate Chart */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BarChart3 className="w-4 h-4 text-indigo-600" /> Subject-Wise Average & Pass Performance
            </div>
            <div className="space-y-3">
              {subjectStats.map((st) => (
                <div key={st.code} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-800">{st.name} ({st.code})</span>
                    <span className="text-indigo-700">Avg {st.avg.toFixed(1)}% • Pass {st.passRate.toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${Math.min(100, st.avg)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grade Distribution & Toppers */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Award className="w-4 h-4 text-amber-500" /> Top Performers & Grade Distribution
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(gradeCounts).map(([grade, count]) => (
                <div key={grade} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-center min-w-[68px]">
                  <div className="text-xs font-black text-indigo-700">{grade}</div>
                  <div className="text-sm font-bold text-slate-900">{count}</div>
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-2 border-t border-slate-100">
              {[...examResults]
                .sort((a, b) => b.overallPercentage - a.overallPercentage)
                .slice(0, 5)
                .map((r, idx) => (
                  <div key={r.id} className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl">
                    <span className="font-bold text-slate-900">#{idx + 1} {r.studentName} ({r.rollNo})</span>
                    <span className="font-black text-emerald-700">{r.overallPercentage.toFixed(1)}% ({r.overallGrade})</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // 3. GRADING SCHEMES & 8-GROUP ADMIN SETTINGS
  // ==========================================
  const validation = validateGradingRanges(draftRanges);

  return (
    <div className="space-y-6">
      {/* Editable Grading Schemes */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Sliders className="w-4 h-4 text-indigo-600" /> Configurable Grading Schemes (Overlap & Gap Validated)
          </div>
          <select value={selectedSchemeId} onChange={(e) => switchScheme(e.target.value)} className="px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-white">
            {store.gradingSchemes.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>

        {!validation.valid ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs font-bold text-rose-700 space-y-1">
            {validation.errors.map((err, i) => (
              <div key={i} className="flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> {err}</div>
            ))}
          </div>
        ) : (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs font-bold text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Continuous non-overlapping grading percentage boundaries verified.
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold">
              <tr>
                <th className="px-3 py-2">Grade</th>
                <th className="px-3 py-2">Min %</th>
                <th className="px-3 py-2">Max %</th>
                <th className="px-3 py-2">GP</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Pass?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {draftRanges.map((r, idx) => (
                <tr key={r.id}>
                  <td className="px-3 py-1.5">
                    <input
                      value={r.gradeName}
                      onChange={(e) => setDraftRanges((prev) => prev.map((x, i) => (i === idx ? { ...x, gradeName: e.target.value } : x)))}
                      className="w-16 px-2 py-1 border border-slate-200 rounded font-bold"
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="number"
                      step="0.01"
                      value={r.minPercentage}
                      onChange={(e) => setDraftRanges((prev) => prev.map((x, i) => (i === idx ? { ...x, minPercentage: Number(e.target.value) } : x)))}
                      className="w-20 px-2 py-1 border border-slate-200 rounded"
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="number"
                      step="0.01"
                      value={r.maxPercentage}
                      onChange={(e) => setDraftRanges((prev) => prev.map((x, i) => (i === idx ? { ...x, maxPercentage: Number(e.target.value) } : x)))}
                      className="w-20 px-2 py-1 border border-slate-200 rounded"
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="number"
                      value={r.gradePoint}
                      onChange={(e) => setDraftRanges((prev) => prev.map((x, i) => (i === idx ? { ...x, gradePoint: Number(e.target.value) } : x)))}
                      className="w-14 px-2 py-1 border border-slate-200 rounded"
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      value={r.description}
                      onChange={(e) => setDraftRanges((prev) => prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))}
                      className="w-full px-2 py-1 border border-slate-200 rounded"
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="checkbox"
                      checked={r.isPass}
                      onChange={(e) => setDraftRanges((prev) => prev.map((x, i) => (i === idx ? { ...x, isPass: e.target.checked } : x)))}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          onClick={() => {
            if (!selectedScheme) return;
            const res = store.upsertGradingScheme({ ...selectedScheme, ranges: draftRanges });
            if (!res.ok) onToast(res.errors[0] || 'Invalid grading boundaries', true);
            else onToast(`Saved "${selectedScheme.name}" without altering published historical results.`);
          }}
          className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl"
        >
          Save Grading Scheme Changes
        </button>
      </div>

      {/* 8-Group Examination Governance Settings */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Settings className="w-4 h-4 text-indigo-600" /> Examination Governance, Security & Policy Settings
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {[
            { key: 'allowDecimalMarks', label: 'Allow Fractional / Decimal Marks (0.5 step)' },
            { key: 'allowMixedClassSeating', label: 'Permit Mixed-Class Seating Separation Mode' },
            { key: 'allowSubjectTeacherInvigilateOwnSubject', label: 'Allow Subject Teachers to Invigilate Own Subject' },
            { key: 'requireMarksApprovalBeforeResult', label: 'Require Admin Marks Approval Before Result Calculation' },
            { key: 'requirePrincipalApprovalToPublish', label: 'Require Principal / Admin Approval to Publish Results' },
            { key: 'showRankOnReportCard', label: 'Display Class Rank on Published Report Cards' },
          ].map((item) => {
            const k = item.key as keyof typeof store.settings;
            const checked = Boolean(store.settings[k]);
            return (
              <label key={item.key} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
                <span className="font-semibold text-slate-800">{item.label}</span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    store.updateSettings({ [k]: e.target.checked });
                    onToast(`Updated setting: ${item.label}`);
                  }}
                />
              </label>
            );
          })}
        </div>
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          Historical Published Result Isolation Guarantee: Published report cards store an immutable copy of applied grading scales and calculation rules, so modifying future defaults preserves past academic transcripts identically.
        </div>
      </div>
    </div>
  );
}
