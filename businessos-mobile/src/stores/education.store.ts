import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  IAdmissionApp,
  IBatchRecord,
  ICourseRecord,
  IExamScheduleItem,
  IFeeAccountItem,
  IGeneratedReportCard,
  IIssuedBook,
  ILibraryBook,
  INITIAL_ADMISSIONS,
  INITIAL_BATCHES,
  INITIAL_COURSES,
  INITIAL_EXAMS,
  INITIAL_FEE_ACCOUNTS,
  INITIAL_GENERATED_CARDS,
  INITIAL_ISSUED_BOOKS,
  INITIAL_LIBRARY_BOOKS,
  INITIAL_MARKSHEETS,
  INITIAL_REPORT_ASSIGNMENTS,
  INITIAL_REPORT_TEMPLATES,
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
  IReportCardAssignment,
  IReportCardTemplate,
  IStudentMarksheetEntry,
  IStudentRecord,
  ITeacherRecord,
} from '@/mocks/education';

export interface IVisitorPass {
  id: string;
  name: string;
  phone: string;
  purpose: string;
  checkIn: string;
  checkOut?: string;
  status: 'INSIDE' | 'CHECKED_OUT';
}

export interface ICircularMessage {
  id: string;
  title: string;
  body: string;
  audience: string;
  sentAt: string;
  deliveredCount: number;
}

export interface ILmsResource {
  id: string;
  courseCode: string;
  unit: string;
  title: string;
  fileType: string;
  localUri?: string;
}

export interface ITeacherHomework {
  id: string;
  title: string;
  classLabel: string;
  maxMarks: number;
  dueDate: string;
  instructions: string;
  submittedCount: number;
  totalStudents: number;
}

interface EducationState {
  students: IStudentRecord[];
  admissions: IAdmissionApp[];
  teachers: ITeacherRecord[];
  courses: ICourseRecord[];
  batches: IBatchRecord[];
  exams: IExamScheduleItem[];
  feeAccounts: IFeeAccountItem[];
  books: ILibraryBook[];
  issuedBooks: IIssuedBook[];
  visitors: IVisitorPass[];
  circulars: ICircularMessage[];
  lmsResources: ILmsResource[];
  homeworks: ITeacherHomework[];

  // Report Card Builder
  templates: IReportCardTemplate[];
  activeTemplateId: string;
  assignments: IReportCardAssignment[];
  marksheets: IStudentMarksheetEntry[];
  generatedCards: IGeneratedReportCard[];

  // Actions
  admitStudent: (input: Omit<IStudentRecord, 'id' | 'rollNo' | 'admissionNo' | 'attendancePct' | 'gpa' | 'feeStatus' | 'todayStatus' | 'learningStrength' | 'notes' | 'needsAttention'>) => void;
  updateAdmissionStatus: (id: string, status: IAdmissionApp['status']) => void;
  addTeacher: (input: Omit<ITeacherRecord, 'id' | 'rating' | 'activeCourses'>) => void;
  addCourse: (input: Omit<ICourseRecord, 'id' | 'enrolledCount' | 'activeBatches' | 'progressPct'>) => void;
  addBatch: (input: Omit<IBatchRecord, 'id' | 'enrolled' | 'status'>) => void;
  addExam: (input: Omit<IExamScheduleItem, 'id' | 'status'>) => void;
  markStudentAttendance: (studentId: string, status: IStudentRecord['todayStatus']) => void;
  markAllStudentsPresent: () => void;
  recordFeePayment: (accountId: string, amount: number) => void;
  issueLibraryBook: (bookId: string, borrowerName: string, rollNo: string) => void;
  returnLibraryBook: (issueId: string) => void;
  checkInVisitor: (name: string, phone: string, purpose: string) => void;
  checkOutVisitor: (id: string) => void;
  broadcastCircular: (title: string, body: string, audience: string) => void;
  addLmsResource: (res: Omit<ILmsResource, 'id'>) => void;
  publishHomework: (hw: Omit<ITeacherHomework, 'id' | 'submittedCount' | 'totalStudents'>) => void;

  // Report Card Builder actions
  setActiveTemplateId: (id: string) => void;
  updateTemplate: (id: string, updater: (tpl: IReportCardTemplate) => IReportCardTemplate) => void;
  cloneTemplate: (id: string) => string;
  assignTemplateToClass: (assignmentId: string, templateId: string) => void;
  updateSubjectMark: (studentId: string, subjectCode: string, field: 'theory' | 'practical' | 'internal', val: number) => void;
  updateMarksheetRemarks: (studentId: string, teacherRemarks: string) => void;
  generateReportCards: (studentIdOrAll: string, examType: string) => number;
}

export const useEducationStore = create<EducationState>()(
  persist(
    (set, get) => ({
      students: INITIAL_STUDENTS,
      admissions: INITIAL_ADMISSIONS,
      teachers: INITIAL_TEACHERS,
      courses: INITIAL_COURSES,
      batches: INITIAL_BATCHES,
      exams: INITIAL_EXAMS,
      feeAccounts: INITIAL_FEE_ACCOUNTS,
      books: INITIAL_LIBRARY_BOOKS,
      issuedBooks: INITIAL_ISSUED_BOOKS,
      visitors: [
        { id: 'vis-1', name: 'Eleanor Montgomery', phone: '+1 555-234-8901', purpose: 'Principal PTM Appointment', checkIn: '09:15 AM', status: 'INSIDE' },
        { id: 'vis-2', name: 'Gary Henderson', phone: '+1 555-782-9901', purpose: 'Bus Telemetry Maintenance', checkIn: '08:00 AM', checkOut: '08:50 AM', status: 'CHECKED_OUT' },
      ],
      circulars: [
        { id: 'cir-1', title: 'Term 2 Mid-Term Examination Schedule', body: 'Examinations begin Nov 28. Students must carry Hall Tickets and ID cards.', audience: 'All Grades & Guardians', sentAt: 'Today, 08:30 AM', deliveredCount: 1480 },
        { id: 'cir-2', title: 'Parent-Teacher Conference (Dec 2)', body: 'Slot booking is open in the Parent Portal.', audience: 'Grade 10 Parents', sentAt: 'Yesterday', deliveredCount: 312 },
      ],
      lmsResources: [
        { id: 'lms-1', courseCode: 'PHY-101', unit: 'Unit 4: Electromagnetism', title: 'Faraday Induction Lab Manual.pdf', fileType: 'PDF • 2.8 MB' },
        { id: 'lms-2', courseCode: 'MTH-102', unit: 'Unit 3: Integration', title: 'Calculus Problem Set 4.pdf', fileType: 'PDF • 1.4 MB' },
      ],
      homeworks: [
        { id: 'hw-1', title: "Snell's Law Practical Calculations", classLabel: 'Grade 10 - Section A', maxMarks: 20, dueDate: '2026-11-28', instructions: 'Show index of refraction plots and error bars.', submittedCount: 29, totalStudents: 38 },
      ],

      templates: INITIAL_REPORT_TEMPLATES,
      activeTemplateId: INITIAL_REPORT_TEMPLATES[0].id,
      assignments: INITIAL_REPORT_ASSIGNMENTS,
      marksheets: INITIAL_MARKSHEETS,
      generatedCards: INITIAL_GENERATED_CARDS,

      admitStudent: (input) =>
        set((s) => ({
          students: [
            {
              ...input,
              id: `stu-${Date.now()}`,
              rollNo: `10-A-${String(s.students.length + 1).padStart(2, '0')}`,
              admissionNo: `BA-2026-${Math.floor(100 + Math.random() * 899)}`,
              attendancePct: 100,
              gpa: 3.8,
              feeStatus: 'PAID',
              todayStatus: 'P',
              learningStrength: 'New Cohort Intake',
              notes: 'Admitted via mobile admissions desk.',
              needsAttention: false,
            },
            ...s.students,
          ],
        })),

      updateAdmissionStatus: (id, status) =>
        set((s) => ({
          admissions: s.admissions.map((a) => (a.id === id ? { ...a, status } : a)),
        })),

      addTeacher: (input) =>
        set((s) => ({
          teachers: [
            { ...input, id: `t-${Date.now()}`, activeCourses: 1, rating: 5.0 },
            ...s.teachers,
          ],
        })),

      addCourse: (input) =>
        set((s) => ({
          courses: [
            { ...input, id: `crs-${Date.now()}`, enrolledCount: 0, activeBatches: 1, progressPct: 0 },
            ...s.courses,
          ],
        })),

      addBatch: (input) =>
        set((s) => ({
          batches: [{ ...input, id: `bat-${Date.now()}`, enrolled: 0, status: 'ONGOING' }, ...s.batches],
        })),

      addExam: (input) =>
        set((s) => ({
          exams: [{ ...input, id: `ex-${Date.now()}`, status: 'SCHEDULED' }, ...s.exams],
        })),

      markStudentAttendance: (studentId, status) =>
        set((s) => ({
          students: s.students.map((st) => (st.id === studentId ? { ...st, todayStatus: status } : st)),
        })),

      markAllStudentsPresent: () =>
        set((s) => ({
          students: s.students.map((st) => ({ ...st, todayStatus: 'P' })),
        })),

      recordFeePayment: (accountId, amount) =>
        set((s) => ({
          feeAccounts: s.feeAccounts.map((acc) => {
            if (acc.id !== accountId) return acc;
            const nextPaid = Math.min(acc.totalBilled, acc.paidAmount + amount);
            const nextOutstanding = Math.max(0, acc.totalBilled - nextPaid);
            return {
              ...acc,
              paidAmount: nextPaid,
              outstandingBalance: nextOutstanding,
              status: nextOutstanding === 0 ? 'PAID' : 'PARTIAL',
              lastPaymentDate: new Date().toISOString().split('T')[0],
            };
          }),
        })),

      issueLibraryBook: (bookId, borrowerName, rollNo) =>
        set((s) => {
          const book = s.books.find((b) => b.id === bookId);
          if (!book || book.copiesAvailable <= 0) return s;
          return {
            books: s.books.map((b) => (b.id === bookId ? { ...b, copiesAvailable: b.copiesAvailable - 1 } : b)),
            issuedBooks: [
              {
                id: `iss-${Date.now()}`,
                bookId,
                bookTitle: book.title,
                borrowerName,
                rollNo,
                dueDate: '2026-12-10',
                isOverdue: false,
              },
              ...s.issuedBooks,
            ],
          };
        }),

      returnLibraryBook: (issueId) =>
        set((s) => {
          const issued = s.issuedBooks.find((i) => i.id === issueId);
          if (!issued) return s;
          return {
            issuedBooks: s.issuedBooks.filter((i) => i.id !== issueId),
            books: s.books.map((b) =>
              b.id === issued.bookId ? { ...b, copiesAvailable: Math.min(b.totalCopies, b.copiesAvailable + 1) } : b
            ),
          };
        }),

      checkInVisitor: (name, phone, purpose) =>
        set((s) => ({
          visitors: [
            {
              id: `vis-${Date.now()}`,
              name,
              phone,
              purpose,
              checkIn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              status: 'INSIDE',
            },
            ...s.visitors,
          ],
        })),

      checkOutVisitor: (id) =>
        set((s) => ({
          visitors: s.visitors.map((v) =>
            v.id === id
              ? {
                  ...v,
                  status: 'CHECKED_OUT',
                  checkOut: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                }
              : v
          ),
        })),

      broadcastCircular: (title, body, audience) =>
        set((s) => ({
          circulars: [
            { id: `cir-${Date.now()}`, title, body, audience, sentAt: 'Just now', deliveredCount: 1480 },
            ...s.circulars,
          ],
        })),

      addLmsResource: (res) =>
        set((s) => ({
          lmsResources: [{ ...res, id: `lms-${Date.now()}` }, ...s.lmsResources],
        })),

      publishHomework: (hw) =>
        set((s) => ({
          homeworks: [{ ...hw, id: `hw-${Date.now()}`, submittedCount: 0, totalStudents: 38 }, ...s.homeworks],
        })),

      setActiveTemplateId: (activeTemplateId) => set({ activeTemplateId }),

      updateTemplate: (id, updater) =>
        set((s) => ({
          templates: s.templates.map((t) => (t.id === id ? updater(t) : t)),
        })),

      cloneTemplate: (id) => {
        const orig = get().templates.find((t) => t.id === id) ?? get().templates[0];
        const newId = `tpl-custom-${Date.now()}`;
        const cloned: IReportCardTemplate = {
          ...JSON.parse(JSON.stringify(orig)),
          id: newId,
          name: `${orig.name} (Copy)`,
          version: orig.version + 1,
        };
        set((s) => ({
          templates: [cloned, ...s.templates],
          activeTemplateId: newId,
        }));
        return newId;
      },

      assignTemplateToClass: (assignmentId, templateId) =>
        set((s) => ({
          assignments: s.assignments.map((a) => (a.id === assignmentId ? { ...a, templateId } : a)),
        })),

      updateSubjectMark: (studentId, subjectCode, field, val) =>
        set((s) => ({
          marksheets: s.marksheets.map((m) => {
            if (m.studentId !== studentId) return m;
            return {
              ...m,
              subjects: m.subjects.map((sub) =>
                sub.code === subjectCode ? { ...sub, [field]: Math.max(0, val) } : sub
              ),
            };
          }),
        })),

      updateMarksheetRemarks: (studentId, teacherRemarks) =>
        set((s) => ({
          marksheets: s.marksheets.map((m) => (m.studentId === studentId ? { ...m, teacherRemarks } : m)),
        })),

      generateReportCards: (studentIdOrAll, examType) => {
        const { templates, activeTemplateId, marksheets } = get();
        const tpl = templates.find((t) => t.id === activeTemplateId) ?? templates[0];
        const targets =
          studentIdOrAll === 'ALL'
            ? marksheets
            : marksheets.filter((m) => m.studentId === studentIdOrAll);

        const newCards: IGeneratedReportCard[] = targets.map((m) => {
          const total = m.subjects.reduce((acc, sub) => acc + sub.theory + sub.practical + sub.internal, 0);
          const max = m.subjects.reduce((acc, sub) => acc + sub.maxMarks, 0);
          const pct = max > 0 ? Number(((total / max) * 100).toFixed(1)) : 0;
          const gradeObj = tpl.gradingScale.find((g) => pct >= g.minPct && pct <= g.maxPct) ?? tpl.gradingScale[0];
          const hashSuffix = Math.random().toString(16).slice(2, 10).toUpperCase();
          return {
            id: `grc-${Date.now()}-${m.studentId}`,
            studentId: m.studentId,
            studentName: m.studentName,
            rollNo: m.rollNo,
            className: m.className,
            examType,
            templateName: tpl.name,
            percentage: pct,
            grade: gradeObj?.grade ?? 'A',
            qrHash: `BOS-CERT-${hashSuffix}`,
            generatedAt: new Date().toISOString().split('T')[0],
            primaryColor: tpl.theme.primaryColor,
            borderStyle: tpl.theme.borderStyle,
          };
        });

        set((s) => ({
          generatedCards: [...newCards, ...s.generatedCards],
        }));
        return newCards.length;
      },
    }),
    {
      name: 'businessos-education-data',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
