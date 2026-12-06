'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, FileText, Printer, Search } from 'lucide-react';
import { useExaminationStore } from '@/store/examination-store';
import { useAuthStore } from '@/store/auth-store';
import { resolveExamRolePolicy } from '@/lib/exam-role-access';

export default function ResultsPage() {
  const { examinations, results, generatedReportCards } = useExaminationStore();
  const { activeMembership, previewRoleId } = useAuthStore();
  const examPolicy = useMemo(
    () =>
      resolveExamRolePolicy({
        baseRole: activeMembership?.role,
        previewRoleId,
        roleTitle: activeMembership?.title,
      }),
    [activeMembership?.role, activeMembership?.title, previewRoleId]
  );

  const visibleExaminations = useMemo(
    () =>
      examPolicy.canViewUnpublishedResults
        ? examinations
        : examinations.filter((e) => e.resultStatus === 'PUBLISHED'),
    [examinations, examPolicy.canViewUnpublishedResults]
  );

  const [selectedExamId, setSelectedExamId] = useState(
    visibleExaminations.find((e) => e.resultStatus === 'PUBLISHED')?.id ||
      visibleExaminations[0]?.id ||
      ''
  );
  const [search, setSearch] = useState('');

  const filteredResults = useMemo(() => {
    return results
      .filter((r) =>
        examPolicy.canViewUnpublishedResults
          ? true
          : r.approvalStatus === 'PUBLISHED' || r.approvalStatus === 'LOCKED'
      )
      .filter((r) => (selectedExamId ? r.examId === selectedExamId : true))
      .filter(
        (r) =>
          r.studentName.toLowerCase().includes(search.toLowerCase()) ||
          r.rollNo.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => (a.rank || 999) - (b.rank || 999));
  }, [results, selectedExamId, search, examPolicy.canViewUnpublishedResults]);

  const publishedCount = filteredResults.filter((r) => r.approvalStatus === 'PUBLISHED' || r.approvalStatus === 'LOCKED').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-indigo-600">
              Official Academic Registry
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              {examPolicy.roleLabel}
              {!examPolicy.canViewUnpublishedResults ? ' • Published Only' : ''}
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">Examination Results & Transcripts</h1>
          <p className="text-xs text-slate-500 mt-1">
            Live synchronized class results & frozen report card snapshots from Examination Management.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {examPolicy.canAccessExamCommand && (
            <Link
              href="/examinations"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl"
            >
              Open Examination Command
            </Link>
          )}
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-white border border-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print Registry
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Student Results</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{filteredResults.length}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-emerald-700 uppercase">Published & Locked</div>
          <div className="text-2xl font-black text-emerald-900 mt-1">{publishedCount}</div>
        </div>
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-indigo-700 uppercase">Report Cards Ready</div>
          <div className="text-2xl font-black text-indigo-900 mt-1">
            {generatedReportCards.filter((c) => c.examId === selectedExamId).length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Pass Ratio</div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {filteredResults.length
              ? `${Math.round((filteredResults.filter((r) => r.overallResult === 'PASS').length / filteredResults.length) * 100)}%`
              : '0%'}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <select
          value={selectedExamId}
          onChange={(e) => setSelectedExamId(e.target.value)}
          className="px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
        >
          {visibleExaminations.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.name} ({ex.resultStatus})
            </option>
          ))}
        </select>

        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by student name or roll number..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
            <tr>
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Roll No</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Class & Stream</th>
              <th className="px-4 py-3">Total Obtained</th>
              <th className="px-4 py-3">Overall % & Grade</th>
              <th className="px-4 py-3">Verdict & Approval</th>
              <th className="px-4 py-3 text-right">Snapshot Policy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredResults.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-black text-indigo-700">{r.rank ? `#${r.rank}` : '—'}</td>
                <td className="px-4 py-3 font-mono text-xs font-bold">{r.rollNo}</td>
                <td className="px-4 py-3 font-bold text-slate-900">{r.studentName}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{r.className} ({r.sectionId}) • {r.stream}</td>
                <td className="px-4 py-3 font-bold">{r.totalObtained} / {r.totalMax}</td>
                <td className="px-4 py-3 font-black text-indigo-700">
                  {r.overallPercentage.toFixed(1)}% <span className="ml-1 px-2 py-0.5 bg-indigo-50 rounded text-xs">{r.overallGrade}</span>
                </td>
                <td className="px-4 py-3 text-xs">
                  <span className={`px-2.5 py-0.5 rounded-full font-bold mr-2 ${r.overallResult === 'PASS' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {r.overallResult}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">{r.approvalStatus}</span>
                </td>
                <td className="px-4 py-3 text-right text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    {r.approvalStatus === 'PUBLISHED' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <FileText className="w-3.5 h-3.5" />}
                    {r.appliedGradingSnapshot.name}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
