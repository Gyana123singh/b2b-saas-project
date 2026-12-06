'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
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
import { useTimetableStore } from '../../store/timetable-store';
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
  canManageTimetable?: boolean;
}

export function ExamSetupSchedulePanel({
  subView,
  onToast,
  canManageTimetable = true,
}: Props) {
  const store = useExaminationStore();
  const campusStudents = useWebCampusStore((s) => s.students);
  const ttSubjects = useTimetableStore((s) => s.subjects);
  const ttTeachers = useTimetableStore((s) => s.teachers);
  const addTimetableSubject = useTimetableStore((s) => s.addSubject);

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
    const defaultMaxMarks = typeCfg?.defaultMaxMarks ?? 100;
    const defaultPassingMarks = typeCfg?.defaultPassingMarks ?? 35;
    const defaultComponents = typeCfg?.defaultComponents ?? [
      { id: 'comp-theory', name: 'Theory', maxMarks: 100, passingMarks: 35, weightagePct: 100 },
    ];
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
        maxMarks: defaultMaxMarks,
        passingMarks: defaultPassingMarks,
        components: structuredClone(defaultComponents),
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
  const candidatePool = useMemo(
    () => campusStudents.map(mapCampusStudentToCandidate),
    [campusStudents]
  );

  const availableStreams = useMemo(
    () => Array.from(new Set(candidatePool.map((c) => c.stream))).sort(),
    [candidatePool]
  );

  const availableClasses = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of candidatePool) {
      if (wStreams.length === 0 || wStreams.includes(c.stream)) {
        if (!map.has(c.classId)) map.set(c.classId, c.className);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [candidatePool, wStreams]);

  const availableSections = useMemo(() => {
    const secs = new Set<string>();
    for (const c of candidatePool) {
      const streamOk = wStreams.length === 0 || wStreams.includes(c.stream);
      const classOk = wClassIds.length === 0 || wClassIds.includes(c.classId);
      if (streamOk && classOk) secs.add(c.sectionId);
    }
    return [...Array.from(secs).sort(), 'ALL'];
  }, [candidatePool, wStreams, wClassIds]);

  const [openScopeDropdown, setOpenScopeDropdown] = useState<'STREAM' | 'CLASS' | 'SECTION' | null>(null);

  const matchingCandidates = useMemo(() => {
    return candidatePool
      .filter(
        (c) =>
          wStreams.includes(c.stream) &&
          wClassIds.includes(c.classId) &&
          (wSections.includes('ALL') || wSections.includes(c.sectionId))
      )
      .slice(0, 60);
  }, [candidatePool, wStreams, wClassIds, wSections]);

  const finalEligibleIds = useMemo(
    () => matchingCandidates.filter((c) => !wExcludedStudentIds.includes(c.id)).map((c) => c.id),
    [matchingCandidates, wExcludedStudentIds]
  );

  // ---------- TIMETABLE ADD/EDIT & CASCADING FILTER STATE ----------
  const [ttYearFilter, setTtYearFilter] = useState<string>('ALL');
  const [ttTypeFilter, setTtTypeFilter] = useState<string>('ALL');
  const [ttStreamFilter, setTtStreamFilter] = useState<string>('ALL');
  const [ttClassFilter, setTtClassFilter] = useState<string>('ALL');

  const ttYearOptions = useMemo(
    () => Array.from(new Set(store.examinations.map((e) => e.academicYear).filter(Boolean))).sort().reverse(),
    [store.examinations]
  );
  const ttExamsAfterYear = useMemo(
    () => store.examinations.filter((e) => (ttYearFilter === 'ALL' ? true : e.academicYear === ttYearFilter)),
    [store.examinations, ttYearFilter]
  );
  const ttTypeOptions = useMemo(
    () => Array.from(new Set(ttExamsAfterYear.map((e) => e.examTypeName).filter(Boolean))).sort(),
    [ttExamsAfterYear]
  );
  const ttExamsAfterType = useMemo(
    () => ttExamsAfterYear.filter((e) => (ttTypeFilter === 'ALL' ? true : e.examTypeName === ttTypeFilter)),
    [ttExamsAfterYear, ttTypeFilter]
  );
  const ttStreamOptions = useMemo(
    () => Array.from(new Set(ttExamsAfterType.flatMap((e) => e.applicableStreams || []))).sort(),
    [ttExamsAfterType]
  );
  const ttExamsAfterStream = useMemo(
    () =>
      ttExamsAfterType.filter((e) =>
        ttStreamFilter === 'ALL' ? true : (e.applicableStreams || []).includes(ttStreamFilter)
      ),
    [ttExamsAfterType, ttStreamFilter]
  );
  const ttClassOptions = useMemo(() => {
    const ids = Array.from(new Set(ttExamsAfterStream.flatMap((e) => e.applicableClassIds || [])));
    return ids.map((id) => ({
      id,
      name: SEED_CLASSES.find((c) => c.id === id)?.name || id,
    }));
  }, [ttExamsAfterStream]);
  const ttMatchingExams = useMemo(
    () =>
      ttExamsAfterStream.filter((e) =>
        ttClassFilter === 'ALL' ? true : (e.applicableClassIds || []).includes(ttClassFilter)
      ),
    [ttExamsAfterStream, ttClassFilter]
  );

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

  const [showAddSubjectForm, setShowAddSubjectForm] = useState(false);
  const [newSubName, setNewSubName] = useState('');
  const [newSubCode, setNewSubCode] = useState('');
  const [newSubOptional, setNewSubOptional] = useState(false);

  const buildWizardSubject = (
    sub: { id: string; name: string; code: string },
    idx: number,
    typeCfg: IExaminationTypeConfig,
    primaryClass: string,
    primaryStream: string
  ): IExamSubjectConfig => {
    const teachersPool = ttTeachers.length > 0 ? ttTeachers : SEED_TEACHERS;
    const teacher = teachersPool[idx % teachersPool.length];
    return {
      id: `exsub-wiz-${sub.id}-${Date.now()}-${idx}`,
      subjectId: sub.id,
      subjectName: sub.name,
      subjectCode: sub.code,
      classId: primaryClass,
      sectionId: wSections[0] || 'A',
      stream: primaryStream,
      isOptional: sub.id === 'sub-bio',
      maxMarks: typeCfg.defaultMaxMarks,
      passingMarks: typeCfg.defaultPassingMarks,
      components: structuredClone(typeCfg.defaultComponents),
      examDate: wStartDate,
      startTime: `${String(9 + (idx % 2) * 3).padStart(2, '0')}:00`,
      endTime: `${String(12 + (idx % 2) * 3).padStart(2, '0')}:00`,
      durationMin: 180,
      teacherId: teacher.id,
      teacherName: teacher.name,
      roomId: store.rooms[0]?.id || 'exrm-1',
      roomName: store.rooms[0]?.roomNumber || 'H-101',
    };
  };

  const syncWizardSubjectsToClass = (streams: string[], classIds: string[], typeId: string) => {
    const typeCfg = store.examTypes.find((t) => t.id === typeId) || store.examTypes[0];
    const primaryClass = classIds[0] || 'cls-xi-sci';
    const primaryStream = streams[0] || 'SCIENCE';
    const subjectCatalog = ttSubjects.length > 0 ? ttSubjects : SEED_SUBJECTS;
    const exactFiltered = subjectCatalog.filter(
      (s) => s.streams.some((st) => streams.includes(st)) && s.eligibleClasses.some((cl) => classIds.includes(cl))
    );
    const filtered =
      exactFiltered.length > 0
        ? exactFiltered
        : subjectCatalog.filter((s) => s.streams.some((st) => streams.includes(st))).length > 0
          ? subjectCatalog.filter((s) => s.streams.some((st) => streams.includes(st)))
          : subjectCatalog.slice(0, 4);
    setWSubjects(
      filtered.map((sub, idx) =>
        buildWizardSubject(sub, idx, typeCfg, primaryClass, primaryStream)
      )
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
                {/* Dynamic Streams Dropdown */}
                <div className="relative">
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    Select Streams ({availableStreams.length} from Student SIS)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenScopeDropdown((prev) => (prev === 'STREAM' ? null : 'STREAM'))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-left text-xs font-bold text-slate-800 flex items-center justify-between hover:border-indigo-400 transition"
                  >
                    <span className="truncate">
                      {wStreams.length > 0 ? wStreams.join(', ') : 'Select stream(s)...'}
                    </span>
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                  {openScopeDropdown === 'STREAM' && (
                    <div className="absolute z-30 mt-1.5 w-full bg-white rounded-xl border border-slate-200 shadow-xl p-1.5 space-y-0.5 max-h-56 overflow-y-auto">
                      {availableStreams.map((st) => {
                        const on = wStreams.includes(st);
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              const next = on ? wStreams.filter((x) => x !== st) : [...wStreams, st];
                              if (next.length > 0) {
                                setWStreams(next);
                                const nextAllowedClassIds = Array.from(
                                  new Set(
                                    candidatePool
                                      .filter((c) => next.includes(c.stream))
                                      .map((c) => c.classId)
                                  )
                                );
                                const nextClassIds = wClassIds.filter((id) =>
                                  nextAllowedClassIds.includes(id)
                                );
                                const resolvedClassIds =
                                  nextClassIds.length > 0
                                    ? nextClassIds
                                    : nextAllowedClassIds.slice(0, 1);
                                setWClassIds(resolvedClassIds);
                                syncWizardSubjectsToClass(next, resolvedClassIds, wTypeId);
                              }
                            }}
                            className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition ${
                              on ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>{st}</span>
                            {on && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Dynamic Classes Dropdown */}
                <div className="relative">
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    Select Classes ({availableClasses.length} from Student SIS)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenScopeDropdown((prev) => (prev === 'CLASS' ? null : 'CLASS'))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-left text-xs font-bold text-slate-800 flex items-center justify-between hover:border-indigo-400 transition"
                  >
                    <span className="truncate">
                      {wClassIds.length > 0
                        ? wClassIds
                            .map((id) => availableClasses.find((c) => c.id === id)?.name || id)
                            .join(', ')
                        : 'Select class(es)...'}
                    </span>
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                  {openScopeDropdown === 'CLASS' && (
                    <div className="absolute z-30 mt-1.5 w-full bg-white rounded-xl border border-slate-200 shadow-xl p-1.5 space-y-0.5 max-h-56 overflow-y-auto">
                      {availableClasses.map((cl) => {
                        const on = wClassIds.includes(cl.id);
                        return (
                          <button
                            key={cl.id}
                            type="button"
                            onClick={() => {
                              const next = on
                                ? wClassIds.filter((x) => x !== cl.id)
                                : [...wClassIds, cl.id];
                              if (next.length > 0) {
                                setWClassIds(next);
                                syncWizardSubjectsToClass(wStreams, next, wTypeId);
                              }
                            }}
                            className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition ${
                              on ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>{cl.name}</span>
                            {on && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Dynamic Sections Dropdown */}
                <div className="relative">
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    Sections ({Math.max(0, availableSections.length - 1)} from Student SIS)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenScopeDropdown((prev) => (prev === 'SECTION' ? null : 'SECTION'))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-left text-xs font-bold text-slate-800 flex items-center justify-between hover:border-indigo-400 transition"
                  >
                    <span className="truncate">
                      {wSections.length > 0 ? wSections.join(', ') : 'Select section(s)...'}
                    </span>
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                  {openScopeDropdown === 'SECTION' && (
                    <div className="absolute z-30 mt-1.5 w-full bg-white rounded-xl border border-slate-200 shadow-xl p-1.5 space-y-0.5 max-h-56 overflow-y-auto">
                      {availableSections.map((sec) => {
                        const on = wSections.includes(sec);
                        return (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => {
                              const next = on
                                ? wSections.filter((x) => x !== sec)
                                : [...wSections, sec];
                              if (next.length > 0) setWSections(next);
                            }}
                            className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition ${
                              on ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>{sec === 'ALL' ? 'ALL Sections' : `Section ${sec}`}</span>
                            {on && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Stream & Class-Filtered Subjects ({wSubjects.length})
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Active Scope: {wStreams.join(', ')} •{' '}
                    {wClassIds
                      .map((id) => availableClasses.find((c) => c.id === id)?.name || id)
                      .join(', ')}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value=""
                    onChange={(e) => {
                      const picked = (ttSubjects.length > 0 ? ttSubjects : SEED_SUBJECTS).find(
                        (s) => s.id === e.target.value
                      );
                      if (!picked) return;
                      if (wSubjects.some((w) => w.subjectId === picked.id)) return;
                      const typeCfg =
                        store.examTypes.find((t) => t.id === wTypeId) || store.examTypes[0];
                      setWSubjects((prev) => [
                        ...prev,
                        buildWizardSubject(
                          picked,
                          prev.length,
                          typeCfg,
                          wClassIds[0] || 'cls-xi-sci',
                          wStreams[0] || 'SCIENCE'
                        ),
                      ]);
                    }}
                    className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-700"
                  >
                    <option value="">+ Add from Subject Catalog...</option>
                    {(ttSubjects.length > 0 ? ttSubjects : SEED_SUBJECTS)
                      .filter((s) => !wSubjects.some((w) => w.subjectId === s.id))
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code}) — {s.streams.join('/')}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowAddSubjectForm((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Custom Subject</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => syncWizardSubjectsToClass(wStreams, wClassIds, wTypeId)}
                    className="px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 rounded-xl"
                  >
                    Reset to Type Defaults
                  </button>
                </div>
              </div>

              {showAddSubjectForm && (
                <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Subject Name *
                    </label>
                    <input
                      type="text"
                      value={newSubName}
                      onChange={(e) => setNewSubName(e.target.value)}
                      placeholder="e.g. Applied Robotics"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Subject Code *
                    </label>
                    <input
                      type="text"
                      value={newSubCode}
                      onChange={(e) => setNewSubCode(e.target.value.toUpperCase())}
                      placeholder="e.g. ROB"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 font-semibold">
                      <input
                        type="checkbox"
                        checked={newSubOptional}
                        onChange={(e) => setNewSubOptional(e.target.checked)}
                      />
                      Optional
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSubName.trim() || !newSubCode.trim()) return;
                        const created = addTimetableSubject({
                          name: newSubName.trim(),
                          code: newSubCode.trim(),
                          department: wStreams[0] || 'General',
                          streams: wStreams as any,
                          eligibleClasses: wClassIds,
                        });
                        const typeCfg =
                          store.examTypes.find((t) => t.id === wTypeId) || store.examTypes[0];
                        setWSubjects((prev) => [
                          ...prev,
                          {
                            ...buildWizardSubject(
                              created,
                              prev.length,
                              typeCfg,
                              wClassIds[0] || 'cls-xi-sci',
                              wStreams[0] || 'SCIENCE'
                            ),
                            isOptional: newSubOptional,
                          },
                        ]);
                        setNewSubName('');
                        setNewSubCode('');
                        setNewSubOptional(false);
                        setShowAddSubjectForm(false);
                      }}
                      className="ml-auto px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                    >
                      Add Subject
                    </button>
                  </div>
                </div>
              )}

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

  const displayedTimetableExam =
    ttMatchingExams.find((e) => e.id === activeExam.id) || ttMatchingExams[0] || activeExam;
  const blockingCount = timetableConflicts.filter((c) => c.severity === 'ERROR').length;

  return (
    <div className="space-y-5">
      {/* Cascading Filter & Examination Selector for Timetable */}
      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
            1. Academic Year
          </label>
          <select
            value={ttYearFilter}
            onChange={(e) => {
              const yr = e.target.value;
              setTtYearFilter(yr);
              setTtTypeFilter('ALL');
              setTtStreamFilter('ALL');
              setTtClassFilter('ALL');
              const first = store.examinations.find((ex) => (yr === 'ALL' ? true : ex.academicYear === yr));
              if (first) store.setActiveExamId(first.id);
            }}
            className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
          >
            <option value="ALL">All Years ({ttYearOptions.length})</option>
            {ttYearOptions.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
            2. Exam Type
          </label>
          <select
            value={ttTypeFilter}
            onChange={(e) => {
              const tp = e.target.value;
              setTtTypeFilter(tp);
              setTtStreamFilter('ALL');
              setTtClassFilter('ALL');
              const first = ttExamsAfterYear.find((ex) => (tp === 'ALL' ? true : ex.examTypeName === tp));
              if (first) store.setActiveExamId(first.id);
            }}
            className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
          >
            <option value="ALL">All Exam Types ({ttTypeOptions.length})</option>
            {ttTypeOptions.map((tp) => (
              <option key={tp} value={tp}>
                {tp}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
            3. Stream
          </label>
          <select
            value={ttStreamFilter}
            onChange={(e) => {
              const st = e.target.value;
              setTtStreamFilter(st);
              setTtClassFilter('ALL');
              const first = ttExamsAfterType.find((ex) =>
                st === 'ALL' ? true : (ex.applicableStreams || []).includes(st)
              );
              if (first) store.setActiveExamId(first.id);
            }}
            className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
          >
            <option value="ALL">All Streams ({ttStreamOptions.length})</option>
            {ttStreamOptions.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
            4. Class
          </label>
          <select
            value={ttClassFilter}
            onChange={(e) => {
              const cl = e.target.value;
              setTtClassFilter(cl);
              const first = ttExamsAfterStream.find((ex) =>
                cl === 'ALL' ? true : (ex.applicableClassIds || []).includes(cl)
              );
              if (first) store.setActiveExamId(first.id);
            }}
            className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
          >
            <option value="ALL">All Classes ({ttClassOptions.length})</option>
            {ttClassOptions.map((cl) => (
              <option key={cl.id} value={cl.id}>
                {cl.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase text-indigo-600 mb-1">
            5. Select Examination ({ttMatchingExams.length})
          </label>
          <select
            value={displayedTimetableExam.id}
            onChange={(e) => store.setActiveExamId(e.target.value)}
            className="w-full px-3 py-2 text-xs font-bold bg-indigo-50 text-indigo-900 border border-indigo-200 rounded-xl"
          >
            {ttMatchingExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.code}) — {ex.subjects.length} Papers
              </option>
            ))}
          </select>
        </div>
      </div>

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
          {canManageTimetable ? (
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
          ) : (
            <span className="px-3 py-1.5 bg-slate-200/80 text-slate-700 rounded-xl text-xs font-bold">
              View-Only Schedule
            </span>
          )}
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
              {canManageTimetable && <th className="px-4 py-3 text-right">Remove</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {activeExam.subjects.map((sub) => (
              <tr key={sub.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 font-bold text-slate-900">
                  {sub.subjectName} <span className="text-[11px] font-mono text-slate-400">({sub.subjectCode})</span>
                </td>
                <td className="px-4 py-2.5">
                  {canManageTimetable ? (
                    <input
                      type="date"
                      value={sub.examDate}
                      onChange={(e) => handleUpdateSubjectField(sub.id, { examDate: e.target.value })}
                      className="px-2 py-1 text-xs border border-slate-200 rounded-lg"
                    />
                  ) : (
                    <span className="text-xs font-semibold text-slate-700">{sub.examDate}</span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  {canManageTimetable ? (
                    <input
                      type="time"
                      value={sub.startTime}
                      onChange={(e) => handleUpdateSubjectField(sub.id, { startTime: e.target.value })}
                      className="px-2 py-1 text-xs border border-slate-200 rounded-lg"
                    />
                  ) : (
                    <span className="text-xs font-mono text-slate-700">{sub.startTime}</span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  {canManageTimetable ? (
                    <input
                      type="time"
                      value={sub.endTime}
                      onChange={(e) => handleUpdateSubjectField(sub.id, { endTime: e.target.value })}
                      className="px-2 py-1 text-xs border border-slate-200 rounded-lg"
                    />
                  ) : (
                    <span className="text-xs font-mono text-slate-700">{sub.endTime}</span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  {canManageTimetable ? (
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
                  ) : (
                    <span className="text-xs font-bold text-indigo-700">{sub.roomName || 'TBA'}</span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  {canManageTimetable ? (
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
                  ) : (
                    <span className="text-xs text-slate-700">{sub.teacherName || 'TBA'}</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-xs font-bold text-slate-700">{sub.maxMarks} / {sub.passingMarks}</td>
                {canManageTimetable && (
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => store.updateExamSubjects(activeExam.id, activeExam.subjects.filter((s) => s.id !== sub.id))}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Quick Add Subject Paper Row */}
      {canManageTimetable && (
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
      )}
    </div>
  );
}
