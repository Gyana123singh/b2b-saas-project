'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  Layers,
  Plus,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  type ExaminationCategory,
  type IAssessmentComponentConfig,
  type IExamination,
  type IExaminationTypeConfig,
  type IExamSubjectConfig,
  validateExamScheduleAndInvigilation,
} from '@businessos/shared';
import { useExaminationStore } from '../../store/examination-store';
import { mapCampusStudentToCandidate } from '../../store/examination-seed';
import { useWebCampusStore } from '../../store/campus-store';
import { SEED_CLASSES, SEED_SUBJECTS, SEED_TEACHERS } from '../../store/timetable-seed';

const CATEGORIES: ExaminationCategory[] = [
  'CLASS_TEST',
  'MONTHLY_TEST',
  'UNIT_TEST',
  'HALF_YEARLY',
  'ANNUAL',
  'PRACTICAL',
  'INTERNAL_ASSESSMENT',
  'PRE_BOARD',
  'MODEL_EXAM',
  'CUSTOM',
];

const COMPONENT_KEYS = ['THEORY', 'WRITTEN', 'PRACTICAL', 'INTERNAL', 'ASSIGNMENT', 'PROJECT', 'VIVA', 'ATTENDANCE'];

interface Props {
  subView: 'TYPES' | 'CREATE' | 'TIMETABLE';
  onToast: (msg: string, isErr?: boolean) => void;
}

export function ExamSetupSchedulePanel({ subView, onToast }: Props) {
  const store = useExaminationStore();
  const campusStudents = useWebCampusStore((s) => s.students);

  const activeExam = useMemo(
    () => store.examinations.find((e) => e.id === store.activeExamId) || store.examinations[0],
    [store.examinations, store.activeExamId]
  );

  // ---------- EXAM TYPE EDITOR ----------
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeCode, setNewTypeCode] = useState('');
  const [newTypeCategory, setNewTypeCategory] = useState<ExaminationCategory>('UNIT_TEST');
  const [newTypeMax, setNewTypeMax] = useState(50);
  const [newTypePass, setNewTypePass] = useState(17);

  // ---------- 5-STEP WIZARD STATE ----------
  const [wizStep, setWizStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [wName, setWName] = useState('');
  const [wCode, setWCode] = useState('');
  const [wTypeId, setWTypeId] = useState(store.examTypes[3]?.id || 'et-hy');
  const [wYear, setWYear] = useState('2026-27');
  const [wTerm, setWTerm] = useState('Term 2');
  const [wStartDate, setWStartDate] = useState('2026-12-01');
  const [wEndDate, setWEndDate] = useState('2026-12-12');
  const [wPublishDate, setWPublishDate] = useState('2026-12-20');
  const [wInstructions, setWInstructions] = useState('Carry admit slip and institutional photo ID 15 minutes prior.');

  const [wStreams, setWStreams] = useState<string[]>(['SCIENCE']);
  const [wClassIds, setWClassIds] = useState<string[]>(['cls-xi-sci']);
  const [wSections, setWSections] = useState<string[]>(['A']);
  const [wExcludedStudentIds, setWExcludedStudentIds] = useState<string[]>([]);

  const [wSubjects, setWSubjects] = useState<IExamSubjectConfig[]>(() => {
    const typeCfg = store.examTypes[3] || store.examTypes[0];
    return SEED_SUBJECTS.filter((sub) => sub.streams.includes('SCIENCE') && sub.eligibleClasses.includes('cls-xi-sci')).map(
      (sub, idx) => ({
        id: `exsub-wiz-${sub.id}`,
        subjectId: sub.id,
        subjectName: sub.name,
        subjectCode: sub.code,
        classId: 'cls-xi-sci',
        sectionId: 'A',
        stream: 'SCIENCE',
        isOptional: sub.id === 'sub-bio',
        maxMarks: typeCfg.defaultMaxMarks,
        passingMarks: typeCfg.defaultPassingMarks,
        components: structuredClone(typeCfg.defaultComponents),
        examDate: `2026-12-0${Math.min(9, idx + 1)}`,
        startTime: '09:00',
        endTime: '12:00',
        durationMin: 180,
        teacherId: idx === 0 ? 'tch-1' : idx === 1 ? 'tch-2' : idx === 2 ? 'tch-5' : idx === 4 ? 'tch-6' : 'tch-4',
        teacherName:
          SEED_TEACHERS.find(
            (t) => t.id === (idx === 0 ? 'tch-1' : idx === 1 ? 'tch-2' : idx === 2 ? 'tch-5' : idx === 4 ? 'tch-6' : 'tch-4')
          )?.name || 'Dr. Marcus Sterling',
        roomId: store.rooms[0]?.id || 'exrm-1',
        roomName: store.rooms[0]?.roomNumber || 'H-101',
      })
    );
  });

  const [wPolicyId, setWPolicyId] = useState(store.calculationPolicies[0]?.id || 'pol-comp-std');
  const [wSchemeId, setWSchemeId] = useState(store.gradingSchemes[0]?.id || 'gs-college-10pt');

  // Eligible campus candidates derived from existing campus store (never duplicates records)
  const matchingCandidates = useMemo(() => {
    return campusStudents
      .map(mapCampusStudentToCandidate)
      .filter(
        (c) =>
          wStreams.includes(c.stream) &&
          wClassIds.includes(c.classId) &&
          (wSections.includes('ALL') || wSections.includes(c.sectionId))
      )
      .slice(0, 60);
  }, [campusStudents, wStreams, wClassIds, wSections]);

  const finalEligibleIds = useMemo(
    () => matchingCandidates.filter((c) => !wExcludedStudentIds.includes(c.id)).map((c) => c.id),
    [matchingCandidates, wExcludedStudentIds]
  );

  // ---------- TIMETABLE ADD/EDIT STATE ----------
  const [newPaperSubId, setNewPaperSubId] = useState(SEED_SUBJECTS[0].id);
  const [newPaperDate, setNewPaperDate] = useState('2026-10-22');
  const [newPaperStart, setNewPaperStart] = useState('09:00');
  const [newPaperEnd, setNewPaperEnd] = useState('12:00');
  const [newPaperRoomId, setNewPaperRoomId] = useState(store.rooms[0]?.id || 'exrm-1');

  const timetableConflicts = useMemo(() => {
    if (!activeExam) return [];
    return validateExamScheduleAndInvigilation({
      exam: activeExam,
      invigilators: store.invigilatorAssignments,
      settings: store.settings,
      teacherUnavailableDates: store.teacherUnavailableDates,
    }).conflicts;
  }, [activeExam, store.invigilatorAssignments, store.settings, store.teacherUnavailableDates]);

  const handleAddType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTypeName.trim() || !newTypeCode.trim()) {
      onToast('Exam Type name and short code are required.', true);
      return;
    }
    const cfg: IExaminationTypeConfig = {
      id: `et-${Date.now()}`,
      name: newTypeName.trim(),
      shortCode: newTypeCode.trim().toUpperCase(),
      description: `${newTypeName.trim()} (${newTypeCategory})`,
      category: newTypeCategory,
      applicableClasses: [],
      applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'],
      applicableSubjects: [],
      defaultMaxMarks: Number(newTypeMax) || 100,
      defaultPassingMarks: Number(newTypePass) || 33,
      defaultGradingSchemeId: store.gradingSchemes[0]?.id || 'gs-college-10pt',
      defaultCalculationMethod: 'COMPONENT_WISE',
      defaultComponents: [
        {
          key: 'THEORY',
          label: 'Written / Theory',
          maxMarks: Number(newTypeMax) || 100,
          passingMarks: Number(newTypePass) || 33,
          weightagePct: 100,
        },
      ],
      active: true,
    };
    store.upsertExamType(cfg);
    setNewTypeName('');
    setNewTypeCode('');
    onToast(`Examination Type "${cfg.name}" created.`);
  };

  const syncWizardSubjectsToClass = (streams: string[], classIds: string[], typeId: string) => {
    const typeCfg = store.examTypes.find((t) => t.id === typeId) || store.examTypes[0];
    const primaryClass = classIds[0] || 'cls-xi-sci';
    const filtered = SEED_SUBJECTS.filter(
      (s) => s.streams.some((st) => streams.includes(st)) && s.eligibleClasses.some((cl) => classIds.includes(cl))
    );
    setWSubjects(
      filtered.map((sub, idx) => ({
        id: `exsub-wiz-${sub.id}-${Date.now()}`,
        subjectId: sub.id,
        subjectName: sub.name,
        subjectCode: sub.code,
        classId: primaryClass,
        sectionId: wSections[0] || 'A',
        stream: streams[0] || 'SCIENCE',
        isOptional: sub.id === 'sub-bio',
        maxMarks: typeCfg.defaultMaxMarks,
        passingMarks: typeCfg.defaultPassingMarks,
        components: structuredClone(typeCfg.defaultComponents),
        examDate: wStartDate,
        startTime: `${String(9 + (idx % 2) * 3).padStart(2, '0')}:00`,
        endTime: `${String(12 + (idx % 2) * 3).padStart(2, '0')}:00`,
        durationMin: 180,
        teacherId: SEED_TEACHERS[idx % SEED_TEACHERS.length].id,
        teacherName: SEED_TEACHERS[idx % SEED_TEACHERS.length].name,
        roomId: store.rooms[0]?.id || 'exrm-1',
        roomName: store.rooms[0]?.roomNumber || 'H-101',
      }))
    );
  };

  const handleWizardCreate = () => {
    if (!wName.trim() || !wCode.trim()) {
      onToast('Please provide an Examination Name and Unique Code in Step 1.', true);
      setWizStep(1);
      return;
    }
    const typeCfg = store.examTypes.find((t) => t.id === wTypeId) || store.examTypes[0];
    const exam: IExamination = {
      id: `ex-${Date.now()}`,
      tenantId: 'demo-tenant',
      name: wName.trim(),
      code: wCode.trim().toUpperCase(),
      examTypeId: typeCfg.id,
      examTypeName: typeCfg.name,
      category: typeCfg.category,
      academicYear: wYear,
      termOrSemester: wTerm,
      session: wYear,
      startDate: wStartDate,
      endDate: wEndDate,
      resultPublishDate: wPublishDate,
      applicableStreams: wStreams,
      applicableClassIds: wClassIds,
      applicableSections: wSections,
      eligibleStudentIds: finalEligibleIds,
      subjects: wSubjects,
      gradingSchemeId: wSchemeId,
      calculationPolicyId: wPolicyId,
      status: 'DRAFT',
      timetableStatus: 'DRAFT',
      resultStatus: 'PENDING',
      instructions: wInstructions,
      createdBy: 'College Administrator',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const res = store.createExamination(exam);
    if (!res.ok) {
      onToast(res.error || 'Failed to create examination', true);
      return;
    }
    onToast(`Created "${exam.name}" (${exam.subjects.length} subjects, ${exam.eligibleStudentIds.length} students).`);
    setWizStep(1);
    setWName('');
    setWCode('');
  };

  const handleUpdateSubjectField = (subId: string, patch: Partial<IExamSubjectConfig>) => {
    if (!activeExam) return;
    const nextSubs = activeExam.subjects.map((s) => (s.id === subId ? { ...s, ...patch } : s));
    const { conflicts } = store.updateExamSubjects(activeExam.id, nextSubs);
    const err = conflicts.find((c) => c.severity === 'ERROR');
    if (err) onToast(err.message, true);
  };

  const handleAddTimetablePaper = () => {
    if (!activeExam) return;
    const subRef = SEED_SUBJECTS.find((s) => s.id === newPaperSubId) || SEED_SUBJECTS[0];
    const roomRef = store.rooms.find((r) => r.id === newPaperRoomId) || store.rooms[0];
    const newPaper: IExamSubjectConfig = {
      id: `exsub-${Date.now()}`,
      subjectId: subRef.id,
      subjectName: subRef.name,
      subjectCode: subRef.code,
      classId: activeExam.applicableClassIds[0] || 'cls-xi-sci',
      sectionId: activeExam.applicableSections[0] || 'A',
      stream: activeExam.applicableStreams[0] || 'SCIENCE',
      maxMarks: 100,
      passingMarks: 33,
      components: [
        { key: 'THEORY', label: 'Theory', maxMarks: 70, passingMarks: 23, weightagePct: 70 },
        { key: 'INTERNAL', label: 'Internal', maxMarks: 30, passingMarks: 10, weightagePct: 30 },
      ],
      examDate: newPaperDate,
      startTime: newPaperStart,
      endTime: newPaperEnd,
      durationMin: 180,
      teacherId: 'tch-1',
      teacherName: 'Dr. Marcus Sterling',
      roomId: roomRef?.id,
      roomName: roomRef?.roomNumber,
    };
    const { conflicts } = store.updateExamSubjects(activeExam.id, [...activeExam.subjects, newPaper]);
    const err = conflicts.find((c) => c.severity === 'ERROR');
    if (err) {
      onToast(`Paper added with conflict warning: ${err.message}`, true);
    } else {
      onToast(`${subRef.name} added to examination timetable.`);
    }
  };

  // ==========================================
  // RENDER: EXAMINATION TYPES
  // ==========================================
  if (subView === 'TYPES') {
    return (
      <div className="space-y-6">
        <form onSubmit={handleAddType} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Plus className="w-4 h-4 text-indigo-600" />
            Create Custom Examination Type
          </div>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
            <input
              value={newTypeName}
              onChange={(e) => setNewTypeName(e.target.value)}
              placeholder="Exam Type Name (e.g. Pre-Board III)"
              className="md:col-span-2 px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
            />
            <input
              value={newTypeCode}
              onChange={(e) => setNewTypeCode(e.target.value)}
              placeholder="Short Code (PB3)"
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
            />
            <select
              value={newTypeCategory}
              onChange={(e) => setNewTypeCategory(e.target.value as ExaminationCategory)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c.replace('_', ' ')}</option>
              ))}
            </select>
            <input
              type="number"
              value={newTypeMax}
              onChange={(e) => setNewTypeMax(Number(e.target.value))}
              placeholder="Max Marks"
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
            />
            <button
              type="submit"
              className="px-4 py-2 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition"
            >
              + Add Type
            </button>
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
              <tr>
                <th className="px-4 py-3">Type Name</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Default Components</th>
                <th className="px-4 py-3">Max / Pass</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {store.examTypes.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    <div>{t.name}</div>
                    <div className="text-xs font-normal text-slate-500">{t.description}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-700">{t.shortCode}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-600">{t.category}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {t.defaultComponents.map((c) => (
                        <span key={c.key} className="px-2 py-0.5 text-[11px] bg-indigo-50 text-indigo-700 rounded-md font-semibold">
                          {c.label}: {c.maxMarks}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-bold text-slate-800">{t.defaultMaxMarks} / {t.defaultPassingMarks}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => store.toggleExamTypeActive(t.id)}
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        t.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {t.active ? 'ACTIVE' : 'DISABLED'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: 5-STEP CREATE EXAMINATION WIZARD
  // ==========================================
  if (subView === 'CREATE') {
    const steps = [
      { n: 1, title: 'Basic Info', icon: Settings2 },
      { n: 2, title: 'Students & Scope', icon: Users },
      { n: 3, title: 'Subjects & Marks', icon: Layers },
      { n: 4, title: 'Rules & Grading', icon: Sparkles },
      { n: 5, title: 'Review & Create', icon: FileCheck2 },
    ] as const;

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {steps.map((s) => {
            const Icon = s.icon;
            const active = wizStep === s.n;
            const done = wizStep > s.n;
            return (
              <button
                key={s.n}
                onClick={() => setWizStep(s.n)}
                className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-[10px] font-bold uppercase opacity-75">Step {s.n}</div>
                  <div className="text-xs font-bold">{s.title}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          {wizStep === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-slate-600">Examination Name *</label>
                <input
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  placeholder="e.g. Pre-Board I Examination — Dec 2026"
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Examination Code *</label>
                <input
                  value={wCode}
                  onChange={(e) => setWCode(e.target.value)}
                  placeholder="e.g. PB1-2026-SCI"
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl font-mono uppercase"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Examination Type</label>
                <select
                  value={wTypeId}
                  onChange={(e) => {
                    setWTypeId(e.target.value);
                    syncWizardSubjectsToClass(wStreams, wClassIds, e.target.value);
                  }}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                >
                  {store.examTypes.filter((t) => t.active).map((t) => (
                    <option key={t.id} value={t.id}>{t.name} ({t.shortCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Academic Year</label>
                <input value={wYear} onChange={(e) => setWYear(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Term / Semester</label>
                <input value={wTerm} onChange={(e) => setWTerm(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Start Date</label>
                <input type="date" value={wStartDate} onChange={(e) => setWStartDate(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">End Date</label>
                <input type="date" value={wEndDate} onChange={(e) => setWEndDate(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Target Publish Date</label>
                <input type="date" value={wPublishDate} onChange={(e) => setWPublishDate(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div className="md:col-span-3">
                <label className="text-xs font-bold text-slate-600">Instructions to Students & Invigilators</label>
                <textarea value={wInstructions} onChange={(e) => setWInstructions(e.target.value)} rows={2} className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
            </div>
          )}

          {wizStep === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <div className="text-xs font-bold text-slate-600 mb-2">Select Streams</div>
                  <div className="flex flex-wrap gap-2">
                    {['SCIENCE', 'COMMERCE', 'ARTS'].map((st) => {
                      const on = wStreams.includes(st);
                      return (
                        <button
                          key={st}
                          onClick={() => {
                            const next = on ? wStreams.filter((x) => x !== st) : [...wStreams, st];
                            if (next.length > 0) {
                              setWStreams(next);
                              syncWizardSubjectsToClass(next, wClassIds, wTypeId);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                            on ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-600 mb-2">Select Classes</div>
                  <div className="flex flex-wrap gap-2">
                    {SEED_CLASSES.map((cl) => {
                      const on = wClassIds.includes(cl.id);
                      return (
                        <button
                          key={cl.id}
                          onClick={() => {
                            const next = on ? wClassIds.filter((x) => x !== cl.id) : [...wClassIds, cl.id];
                            if (next.length > 0) {
                              setWClassIds(next);
                              syncWizardSubjectsToClass(wStreams, next, wTypeId);
                            }
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
                            on ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {cl.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-600 mb-2">Sections</div>
                  <div className="flex gap-2">
                    {['A', 'B', 'C', 'ALL'].map((sec) => {
                      const on = wSections.includes(sec);
                      return (
                        <button
                          key={sec}
                          onClick={() => {
                            const next = on ? wSections.filter((x) => x !== sec) : [...wSections, sec];
                            if (next.length > 0) setWSections(next);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                            on ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {sec}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs font-bold text-slate-800">
                    Eligible Students ({finalEligibleIds.length} selected from {matchingCandidates.length} matching campus students)
                  </div>
                  <button
                    onClick={() => setWExcludedStudentIds([])}
                    className="text-xs font-bold text-indigo-600 hover:underline"
                  >
                    Include All
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 max-h-56 overflow-y-auto">
                  {matchingCandidates.map((stu) => {
                    const checked = !wExcludedStudentIds.includes(stu.id);
                    return (
                      <label key={stu.id} className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setWExcludedStudentIds((prev) =>
                              checked ? [...prev, stu.id] : prev.filter((id) => id !== stu.id)
                            )
                          }
                        />
                        <span className="truncate font-semibold text-slate-800">{stu.name}</span>
                        <span className="text-[10px] font-mono text-slate-400 ml-auto">{stu.rollNo}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {wizStep === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-slate-900">
                  Stream & Class-Filtered Subjects ({wSubjects.length})
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => syncWizardSubjectsToClass(wStreams, wClassIds, wTypeId)}
                    className="px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 rounded-xl"
                  >
                    Reset to Type Defaults
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {wSubjects.map((sub, idx) => (
                  <div key={sub.id} className="p-4 border border-slate-200 rounded-xl space-y-3 bg-slate-50/60">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 text-xs font-mono font-bold bg-indigo-100 text-indigo-800 rounded">
                          {sub.subjectCode}
                        </span>
                        <span className="font-bold text-slate-900 text-sm">{sub.subjectName}</span>
                        <label className="text-xs flex items-center gap-1 ml-2 text-slate-600">
                          <input
                            type="checkbox"
                            checked={Boolean(sub.isOptional)}
                            onChange={(e) =>
                              setWSubjects((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, isOptional: e.target.checked } : x))
                              )
                            }
                          />
                          Optional Subject
                        </label>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-slate-600">Total Max: {sub.maxMarks} | Pass: {sub.passingMarks}</span>
                        <button
                          onClick={() => setWSubjects((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                      {sub.components.map((comp, cIdx) => (
                        <div key={`${comp.key}-${cIdx}`} className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <select
                              value={comp.key}
                              onChange={(e) => {
                                const nextComp: IAssessmentComponentConfig = { ...comp, key: e.target.value, label: e.target.value };
                                setWSubjects((prev) =>
                                  prev.map((x, i) =>
                                    i === idx
                                      ? { ...x, components: x.components.map((c, j) => (j === cIdx ? nextComp : c)) }
                                      : x
                                  )
                                );
                              }}
                              className="text-[11px] font-bold text-indigo-700 bg-indigo-50 rounded px-1.5 py-0.5"
                            >
                              {COMPONENT_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
                            </select>
                            <button
                              onClick={() => {
                                setWSubjects((prev) =>
                                  prev.map((x, i) => {
                                    if (i !== idx) return x;
                                    const rem = x.components.filter((_, j) => j !== cIdx);
                                    return {
                                      ...x,
                                      components: rem,
                                      maxMarks: rem.reduce((a, b) => a + b.maxMarks, 0),
                                      passingMarks: rem.reduce((a, b) => a + b.passingMarks, 0),
                                    };
                                  })
                                );
                              }}
                              className="text-[10px] text-rose-500 font-bold"
                            >
                              Remove
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1 text-[11px]">
                            <label>
                              Max
                              <input
                                type="number"
                                value={comp.maxMarks}
                                onChange={(e) => {
                                  const v = Number(e.target.value) || 0;
                                  setWSubjects((prev) =>
                                    prev.map((x, i) => {
                                      if (i !== idx) return x;
                                      const comps = x.components.map((c, j) => (j === cIdx ? { ...c, maxMarks: v } : c));
                                      return {
                                        ...x,
                                        components: comps,
                                        maxMarks: comps.reduce((a, b) => a + b.maxMarks, 0),
                                      };
                                    })
                                  );
                                }}
                                className="w-full px-1.5 py-1 border border-slate-200 rounded font-bold"
                              />
                            </label>
                            <label>
                              Pass
                              <input
                                type="number"
                                value={comp.passingMarks}
                                onChange={(e) => {
                                  const v = Number(e.target.value) || 0;
                                  setWSubjects((prev) =>
                                    prev.map((x, i) => {
                                      if (i !== idx) return x;
                                      const comps = x.components.map((c, j) => (j === cIdx ? { ...c, passingMarks: v } : c));
                                      return {
                                        ...x,
                                        components: comps,
                                        passingMarks: comps.reduce((a, b) => a + b.passingMarks, 0),
                                      };
                                    })
                                  );
                                }}
                                className="w-full px-1.5 py-1 border border-slate-200 rounded font-bold"
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={() =>
                          setWSubjects((prev) =>
                            prev.map((x, i) => {
                              if (i !== idx) return x;
                              const comps = [...x.components, { key: 'PRACTICAL', label: 'Practical', maxMarks: 20, passingMarks: 7, weightagePct: 20 }];
                              return { ...x, components: comps, maxMarks: comps.reduce((a, b) => a + b.maxMarks, 0), passingMarks: comps.reduce((a, b) => a + b.passingMarks, 0) };
                            })
                          )
                        }
                        className="border-2 border-dashed border-slate-300 rounded-lg p-2.5 text-xs font-bold text-slate-500 hover:border-indigo-400 hover:text-indigo-600"
                      >
                        + Add Component
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {wizStep === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-600">Calculation Policy</label>
                <select
                  value={wPolicyId}
                  onChange={(e) => setWPolicyId(e.target.value)}
                  className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  {store.calculationPolicies.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.method})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Grading Scheme</label>
                <select
                  value={wSchemeId}
                  onChange={(e) => setWSchemeId(e.target.value)}
                  className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  {store.gradingSchemes.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {wizStep === 5 && (
            <div className="space-y-4">
              <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center justify-between">
                <div>
                  <div className="text-sm font-black text-indigo-950">{wName || 'Untitled Examination'} ({wCode || 'NO-CODE'})</div>
                  <div className="text-xs text-indigo-700 mt-0.5">
                    {wStartDate} to {wEndDate} • {finalEligibleIds.length} Eligible Students • {wSubjects.length} Configured Papers
                  </div>
                </div>
                <button
                  onClick={handleWizardCreate}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow"
                >
                  Confirm & Create Examination
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <button
              disabled={wizStep === 1}
              onClick={() => setWizStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4 | 5)}
              className="px-4 py-2 text-xs font-bold border border-slate-200 rounded-xl disabled:opacity-40 flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            {wizStep < 5 && (
              <button
                onClick={() => setWizStep((s) => Math.min(5, s + 1) as 1 | 2 | 3 | 4 | 5)}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl flex items-center gap-1"
              >
                Next Step <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: DYNAMIC EXAMINATION TIMETABLE
  // ==========================================
  if (!activeExam) {
    return <div className="p-6 text-sm text-slate-500">Create an examination first to build its timetable.</div>;
  }

  const blockingCount = timetableConflicts.filter((c) => c.severity === 'ERROR').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <div>
          <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-600" />
            {activeExam.name} — Exam Date Sheet & Rooms
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Timetable Status:{' '}
            <span className="font-bold text-indigo-700">{activeExam.timetableStatus}</span> • {activeExam.subjects.length} Scheduled Papers
          </div>
        </div>
        <div className="flex items-center gap-2">
          {blockingCount > 0 ? (
            <span className="px-3 py-1.5 bg-rose-100 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> {blockingCount} Conflict(s) Detected
            </span>
          ) : (
            <span className="px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> 0 Schedule Conflicts
            </span>
          )}
          <button
            onClick={() => {
              const res = store.publishExamTimetable(activeExam.id);
              if (!res.ok) onToast(res.error || 'Cannot publish timetable with unresolved conflicts.', true);
              else onToast(`Exam Timetable published! Students, parents, and faculty can now view their schedules.`);
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" /> Publish Exam Timetable
          </button>
        </div>
      </div>

      {timetableConflicts.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 space-y-1">
          {timetableConflicts.map((c) => (
            <div key={c.id} className="text-xs font-semibold text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {c.message}
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-bold">
            <tr>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Start</th>
              <th className="px-4 py-3">End</th>
              <th className="px-4 py-3">Exam Hall / Room</th>
              <th className="px-4 py-3">Evaluator / Teacher</th>
              <th className="px-4 py-3">Max / Pass</th>
              <th className="px-4 py-3 text-right">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {activeExam.subjects.map((sub) => (
              <tr key={sub.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 font-bold text-slate-900">
                  {sub.subjectName} <span className="text-[11px] font-mono text-slate-400">({sub.subjectCode})</span>
                </td>
                <td className="px-4 py-2.5">
                  <input
                    type="date"
                    value={sub.examDate}
                    onChange={(e) => handleUpdateSubjectField(sub.id, { examDate: e.target.value })}
                    className="px-2 py-1 text-xs border border-slate-200 rounded-lg"
                  />
                </td>
                <td className="px-4 py-2.5">
                  <input
                    type="time"
                    value={sub.startTime}
                    onChange={(e) => handleUpdateSubjectField(sub.id, { startTime: e.target.value })}
                    className="px-2 py-1 text-xs border border-slate-200 rounded-lg"
                  />
                </td>
                <td className="px-4 py-2.5">
                  <input
                    type="time"
                    value={sub.endTime}
                    onChange={(e) => handleUpdateSubjectField(sub.id, { endTime: e.target.value })}
                    className="px-2 py-1 text-xs border border-slate-200 rounded-lg"
                  />
                </td>
                <td className="px-4 py-2.5">
                  <select
                    value={sub.roomId || ''}
                    onChange={(e) => {
                      const rm = store.rooms.find((r) => r.id === e.target.value);
                      handleUpdateSubjectField(sub.id, { roomId: rm?.id, roomName: rm?.roomNumber });
                    }}
                    className="px-2 py-1 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {store.rooms.map((r) => (
                      <option key={r.id} value={r.id}>{r.roomNumber} ({r.totalCapacity} seats)</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-2.5">
                  <select
                    value={sub.teacherId || ''}
                    onChange={(e) => {
                      const tch = SEED_TEACHERS.find((t) => t.id === e.target.value);
                      handleUpdateSubjectField(sub.id, { teacherId: tch?.id, teacherName: tch?.name });
                    }}
                    className="px-2 py-1 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {SEED_TEACHERS.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-2.5 text-xs font-bold text-slate-700">{sub.maxMarks} / {sub.passingMarks}</td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    onClick={() => store.updateExamSubjects(activeExam.id, activeExam.subjects.filter((s) => s.id !== sub.id))}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Quick Add Subject Paper Row */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <Clock className="w-4 h-4 text-indigo-600" />
        <span className="text-xs font-bold text-slate-700">Add Paper:</span>
        <select value={newPaperSubId} onChange={(e) => setNewPaperSubId(e.target.value)} className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg">
          {SEED_SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
        </select>
        <input type="date" value={newPaperDate} onChange={(e) => setNewPaperDate(e.target.value)} className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
        <input type="time" value={newPaperStart} onChange={(e) => setNewPaperStart(e.target.value)} className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
        <input type="time" value={newPaperEnd} onChange={(e) => setNewPaperEnd(e.target.value)} className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
        <select value={newPaperRoomId} onChange={(e) => setNewPaperRoomId(e.target.value)} className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg">
          {store.rooms.map((r) => <option key={r.id} value={r.id}>{r.roomNumber}</option>)}
        </select>
        <button onClick={handleAddTimetablePaper} className="px-3.5 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg">
          + Add to Date Sheet
        </button>
      </div>
    </div>
  );
}
