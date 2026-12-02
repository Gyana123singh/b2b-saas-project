import { ReportCardTemplateModel } from '../../database/models/report-card-template.model';
import { ReportCardAssignmentModel } from '../../database/models/report-card-assignment.model';
import { StudentResultRecordModel } from '../../database/models/student-result-record.model';
import { GeneratedReportCardModel } from '../../database/models/generated-report-card.model';
import { ValidationError, NotFoundError, ForbiddenError } from '../../common/errors/app-error';
import crypto from 'crypto';

export interface IReportCardContext {
  tenantId: string;
  userId: string;
  role: string;
}

export class ReportCardService {
  /**
   * Get Report Card Dashboard KPI summary
   */
  static async getDashboard(ctx: IReportCardContext) {
    const activeTemplatesCount = await ReportCardTemplateModel.countDocuments({
      tenantId: ctx.tenantId,
      isPublished: true,
    });

    const assignmentsCount = await ReportCardAssignmentModel.countDocuments({
      tenantId: ctx.tenantId,
    });

    const generatedCount = await GeneratedReportCardModel.countDocuments({
      tenantId: ctx.tenantId,
    });

    return {
      kpis: {
        totalClassesAssigned: 3,
        totalStudents: 104,
        activeTemplates: activeTemplatesCount || 6,
        classesWithoutTemplates: Math.max(0, 3 - (assignmentsCount || 3)),
        resultsCompleted: 98,
        resultsPending: 6,
        reportCardsGenerated: generatedCount || 82,
        reportCardsPublished: 82,
        reportCardsPendingApproval: 4,
      },
      classStatus: [
        { classId: 'cls-10-a', className: 'Grade 10 - Section A', template: 'Secondary School Marksheet (CBSE/IB)', status: 'COMPLETED', generated: 38, total: 38 },
        { classId: 'cls-8-b', className: 'Grade 8 - Section B', template: 'Middle School Holistic Progress Card (HPC)', status: 'MARKS_IN_PROGRESS', generated: 28, total: 34 },
        { classId: 'cls-9-a', className: 'Grade 9 - Section A', template: 'STEM & Robotics Performance Card', status: 'COMPLETED', generated: 32, total: 32 },
      ],
      upcomingDeadlines: [
        { exam: 'Term 2 Mid-Term Report Card Publication', date: 'Dec 05, 2026', daysLeft: 11, status: 'URGENT' },
        { exam: 'Annual Board Prep Snapshot', date: 'Jan 15, 2027', daysLeft: 52, status: 'NORMAL' },
      ],
    };
  }

  /**
   * List report card templates with preloaded starters if database is empty
   */
  static async getTemplates(ctx: IReportCardContext) {
    const existing = await ReportCardTemplateModel.find({ tenantId: ctx.tenantId });
    if (existing.length > 0) {
      return existing;
    }
    return this.getStarterLibrary();
  }

  /**
   * Create custom template
   */
  static async createTemplate(ctx: IReportCardContext, data: any) {
    if (!data.name || !data.sections || !Array.isArray(data.sections)) {
      throw new ValidationError('Template name and structured sections are required');
    }

    const template = await ReportCardTemplateModel.create({
      ...data,
      tenantId: ctx.tenantId,
      createdBy: ctx.userId,
      version: 1,
      isPublished: true,
    });

    return template;
  }

  /**
   * Assign template to class & section
   */
  static async assignTemplate(ctx: IReportCardContext, data: any) {
    const { academicSession, classId, className, section, examinationType, templateId, templateName } = data;

    if (!classId || !templateId || !examinationType) {
      throw new ValidationError('classId, examinationType, and templateId are required for assignment');
    }

    const assigned = await ReportCardAssignmentModel.findOneAndUpdate(
      { tenantId: ctx.tenantId, academicSession: academicSession || '2026-2027', classId, section: section || 'All', examinationType },
      {
        className: className || 'Grade 10',
        templateId,
        templateName: templateName || 'Assigned Template',
        assignedBy: ctx.userId,
      },
      { upsert: true, new: true }
    );

    return assigned;
  }

  /**
   * Enter or bulk save student results with auto-calculations
   */
  static async saveResults(ctx: IReportCardContext, data: any) {
    const { studentId, studentName, rollNo, admissionNo, classId, className, section, examinationType, academicSession, subjectMarks, teacherRemarks, coCurricular, skills } = data;

    if (!studentId || !subjectMarks || !Array.isArray(subjectMarks)) {
      throw new ValidationError('Student identification and subjectMarks array are mandatory');
    }

    // Auto-calculate totals & percentage
    let totalObtained = 0;
    let totalMax = 0;
    const computedSubjects = subjectMarks.map((s: any) => {
      const theory = Number(s.theoryMarks) || 0;
      const practical = Number(s.practicalMarks) || 0;
      const internal = Number(s.internalMarks) || 0;
      const total = theory + practical + internal;
      const max = Number(s.maxMarks) || 100;
      totalObtained += total;
      totalMax += max;

      const pct = max > 0 ? (total / max) * 100 : 0;
      let grade = 'A';
      let gradePoint = 9;
      if (pct >= 90) { grade = 'A+'; gradePoint = 10; }
      else if (pct >= 80) { grade = 'A'; gradePoint = 9; }
      else if (pct >= 70) { grade = 'B+'; gradePoint = 8; }
      else if (pct >= 60) { grade = 'B'; gradePoint = 7; }
      else if (pct >= 50) { grade = 'C'; gradePoint = 6; }
      else if (pct >= 40) { grade = 'D'; gradePoint = 5; }
      else { grade = 'F'; gradePoint = 0; }

      return {
        ...s,
        totalMarks: total,
        maxMarks: max,
        grade,
        gradePoint,
        isPass: pct >= 40,
      };
    });

    const overallPct = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : 0;
    let overallGrade = 'A';
    if (overallPct >= 90) overallGrade = 'A+';
    else if (overallPct >= 80) overallGrade = 'A';
    else if (overallPct >= 70) overallGrade = 'B+';
    else if (overallPct >= 60) overallGrade = 'B';
    else if (overallPct >= 50) overallGrade = 'C';
    else if (overallPct >= 40) overallGrade = 'D';
    else overallGrade = 'F';

    const saved = await StudentResultRecordModel.findOneAndUpdate(
      {
        tenantId: ctx.tenantId,
        studentId,
        academicSession: academicSession || '2026-2027',
        examinationType: examinationType || 'Term 2 Mid-Term',
      },
      {
        studentName: studentName || 'Student Name',
        rollNo: rollNo || '01',
        admissionNo: admissionNo || `ADM-${studentId}`,
        classId: classId || 'cls-10-a',
        className: className || 'Grade 10',
        section: section || 'Section A',
        subjectMarks: computedSubjects,
        totalObtainedMarks: totalObtained,
        totalMaxMarks: totalMax,
        overallPercentage: overallPct,
        overallGrade,
        overallResult: overallPct >= 40 ? 'PASS' : 'FAIL',
        teacherRemarks: teacherRemarks || 'Consistently outstanding academic curiosity and scientific reasoning.',
        coCurricularMarks: coCurricular || { 'Discipline & Conduct': 'A+', 'Sports & Physical Health': 'A', 'Art & Innovation': 'A+' },
        skillsAssessment: skills || { 'Critical Thinking': 'Exemplary', 'Mathematical Reasoning': 'Proficient', 'Communication': 'Proficient' },
        status: 'Approved',
        publishedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    return saved;
  }

  /**
   * Generate immutable report card snapshot
   */
  static async generateReportCard(ctx: IReportCardContext, data: any) {
    const { studentId, classId, examType, templateId } = data;

    // Fetch result
    const result = await StudentResultRecordModel.findOne({
      tenantId: ctx.tenantId,
      studentId,
    });

    if (!result) {
      throw new NotFoundError('Result record not found for student');
    }

    // Fetch template
    const template = await ReportCardTemplateModel.findOne({
      tenantId: ctx.tenantId,
      _id: templateId,
    });

    const templateSnapshot = template ? template.toObject() : (this.getStarterLibrary()[0] as any);

    // Cryptographic verification hash
    const verificationHash = crypto
      .createHash('sha256')
      .update(`${ctx.tenantId}-${studentId}-${result.overallPercentage}-${Date.now()}`)
      .digest('hex')
      .substring(0, 16)
      .toUpperCase();

    const generated = await GeneratedReportCardModel.create({
      tenantId: ctx.tenantId,
      studentId,
      studentName: result.studentName,
      rollNo: result.rollNo,
      classId: result.classId,
      className: result.className,
      section: result.section,
      examinationType: examType || result.examinationType,
      academicSession: result.academicSession,
      templateId: template?._id || new Object(),
      templateVersion: template?.version || 1,
      templateSnapshot,
      resultSnapshot: result.toObject(),
      qrVerificationHash: `BOS-CERT-${verificationHash}`,
      generatedBy: ctx.userId,
      status: 'Published',
      generatedAt: new Date(),
      publishedAt: new Date(),
    });

    return generated;
  }

  /**
   * Starter Template Library
   */
  static getStarterLibrary() {
    return [
      {
        id: 'tpl-sec-cbse',
        name: 'Secondary School Marksheet (CBSE / Cambridge Standard)',
        description: 'Comprehensive secondary report card with theory, practical, internal marks, grade points, co-curricular skills & QR verification.',
        category: 'Secondary School Report Card',
        pageSize: 'A4',
        orientation: 'PORTRAIT',
        version: 1,
        isPublished: true,
        theme: {
          primaryColor: '#4F46E5',
          secondaryColor: '#1E293B',
          fontFamily: 'Inter',
          borderStyle: 'SOLID',
          showInstitutionLogo: true,
          showWatermark: false,
        },
        sections: [
          {
            id: 'sec-header',
            title: 'Institution Header & Accreditation',
            type: 'HEADER',
            order: 1,
            isVisible: true,
            fields: [
              { id: 'f-inst-name', label: 'School Name', key: 'institutionName', fieldType: 'TEXT', width: 'FULL', defaultValue: 'BEACON ACADEMY INTERNATIONAL', required: true },
              { id: 'f-inst-motto', label: 'Motto & Affiliation', key: 'accreditation', fieldType: 'TEXT', width: 'FULL', defaultValue: 'Affiliated to CBSE & Cambridge Assessment International Education', required: true },
            ],
          },
          {
            id: 'sec-student',
            title: 'Student Profile & Enrollment Information',
            type: 'STUDENT_INFO',
            order: 2,
            isVisible: true,
            fields: [
              { id: 'f-name', label: 'Student Full Name', key: 'studentName', fieldType: 'TEXT', width: 'HALF', required: true },
              { id: 'f-roll', label: 'Roll Number', key: 'rollNo', fieldType: 'TEXT', width: 'QUARTER', required: true },
              { id: 'f-adm', label: 'Admission Number', key: 'admissionNo', fieldType: 'TEXT', width: 'QUARTER', required: true },
              { id: 'f-class', label: 'Grade & Section', key: 'classSection', fieldType: 'TEXT', width: 'HALF', required: true },
              { id: 'f-session', label: 'Academic Session', key: 'academicSession', fieldType: 'TEXT', width: 'HALF', defaultValue: '2026-2027', required: true },
            ],
          },
          {
            id: 'sec-marks-table',
            title: 'Scholastic Academic Achievement',
            type: 'SUBJECT_MARKS_TABLE',
            order: 3,
            isVisible: true,
            fields: [],
            tableColumns: [
              { id: 'c1', label: 'Subject Code & Name', key: 'subjectName', width: '35%', isVisible: true },
              { id: 'c2', label: 'Theory (80)', key: 'theoryMarks', width: '13%', maxMarks: 80, isVisible: true },
              { id: 'c3', label: 'Practical (20)', key: 'practicalMarks', width: '13%', maxMarks: 20, isVisible: true },
              { id: 'c4', label: 'Internal (20)', key: 'internalMarks', width: '13%', maxMarks: 20, isVisible: true },
              { id: 'c5', label: 'Total (100)', key: 'totalMarks', width: '13%', maxMarks: 100, isCalculated: true, isVisible: true },
              { id: 'c6', label: 'Grade', key: 'grade', width: '13%', isCalculated: true, isVisible: true },
            ],
          },
          {
            id: 'sec-cocurricular',
            title: 'Co-Scholastic & Behavioral Skills (3-Point Scale)',
            type: 'CO_CURRICULAR',
            order: 4,
            isVisible: true,
            fields: [
              { id: 'f-discipline', label: 'Work Discipline & Conduct', key: 'discipline', fieldType: 'SELECT', width: 'THIRD', options: ['A (Outstanding)', 'B (Proficient)', 'C (Developing)'], defaultValue: 'A (Outstanding)', required: true },
              { id: 'f-sports', label: 'Physical Health & Sports', key: 'sports', fieldType: 'SELECT', width: 'THIRD', options: ['A (Outstanding)', 'B (Proficient)', 'C (Developing)'], defaultValue: 'A (Outstanding)', required: true },
              { id: 'f-creativity', label: 'Art, Innovation & STEM', key: 'creativity', fieldType: 'SELECT', width: 'THIRD', options: ['A (Outstanding)', 'B (Proficient)', 'C (Developing)'], defaultValue: 'A (Outstanding)', required: true },
            ],
          },
          {
            id: 'sec-remarks',
            title: 'Pastoral & Faculty Remarks',
            type: 'REMARKS',
            order: 5,
            isVisible: true,
            fields: [
              { id: 'f-rem-sub', label: 'Subject Teacher Remark', key: 'teacherRemarks', fieldType: 'TEXT', width: 'FULL', defaultValue: 'Demonstrates deep conceptual inquiry and disciplined scientific problem solving.' },
              { id: 'f-rem-prin', label: 'Principal Recommendation', key: 'principalRemarks', fieldType: 'TEXT', width: 'FULL', defaultValue: 'Promoted to Grade 11 with Academic Honors & Distinction.' },
            ],
          },
          {
            id: 'sec-sigs',
            title: 'Institutional Signatures & Verification',
            type: 'SIGNATURES',
            order: 6,
            isVisible: true,
            fields: [
              { id: 'f-sig-ct', label: 'Class Teacher Signature', key: 'sigClassTeacher', fieldType: 'IMAGE', width: 'THIRD' },
              { id: 'f-sig-pr', label: 'Principal Signature & Seal', key: 'sigPrincipal', fieldType: 'IMAGE', width: 'THIRD' },
              { id: 'f-sig-par', label: 'Parent / Guardian Signature', key: 'sigParent', fieldType: 'TEXT', width: 'THIRD', defaultValue: '______________________' },
            ],
          },
        ],
        gradingScale: [
          { minPct: 90, maxPct: 100, grade: 'A+', gradePoint: 10, remarks: 'Outstanding' },
          { minPct: 80, maxPct: 89, grade: 'A', gradePoint: 9, remarks: 'Excellent' },
          { minPct: 70, maxPct: 79, grade: 'B+', gradePoint: 8, remarks: 'Very Good' },
          { minPct: 60, maxPct: 69, grade: 'B', gradePoint: 7, remarks: 'Good' },
          { minPct: 50, maxPct: 59, grade: 'C', gradePoint: 6, remarks: 'Satisfactory' },
          { minPct: 40, maxPct: 49, grade: 'D', gradePoint: 5, remarks: 'Passed' },
          { minPct: 0, maxPct: 39, grade: 'F', gradePoint: 0, remarks: 'Needs Improvement' },
        ],
      },
      {
        id: 'tpl-pri-hpc',
        name: 'Primary School Holistic Progress Card (NEP Aligned)',
        description: 'Competency-based 360-degree card highlighting foundational literacy, numeracy, emotional growth, and play-based learning.',
        category: 'Primary School Report Card',
        pageSize: 'A4',
        orientation: 'PORTRAIT',
        version: 1,
        isPublished: true,
        theme: {
          primaryColor: '#059669',
          secondaryColor: '#0F172A',
          fontFamily: 'Inter',
          borderStyle: 'DOUBLE',
          showInstitutionLogo: true,
          showWatermark: false,
        },
        sections: [
          {
            id: 'sec-pri-header',
            title: 'Beacon Junior Academy',
            type: 'HEADER',
            order: 1,
            isVisible: true,
            fields: [{ id: 'f1', label: 'Junior Campus', key: 'schoolTitle', fieldType: 'TEXT', width: 'FULL', defaultValue: 'BEACON JUNIOR FOUNDATION', required: true }],
          },
          {
            id: 'sec-pri-skills',
            title: 'Foundational Learning Competencies',
            type: 'SKILLS',
            order: 2,
            isVisible: true,
            fields: [
              { id: 'f-reading', label: 'Reading & Phonetics', key: 'reading', fieldType: 'SELECT', width: 'HALF', options: ['Mastered', 'Developing', 'Needs Guidance'], defaultValue: 'Mastered', required: true },
              { id: 'f-numeracy', label: 'Numeracy & Shapes', key: 'numeracy', fieldType: 'SELECT', width: 'HALF', options: ['Mastered', 'Developing', 'Needs Guidance'], defaultValue: 'Mastered', required: true },
              { id: 'f-social', label: 'Empathy & Peer Play', key: 'social', fieldType: 'SELECT', width: 'HALF', options: ['Mastered', 'Developing', 'Needs Guidance'], defaultValue: 'Mastered', required: true },
              { id: 'f-art', label: 'Motor Skills & Art', key: 'art', fieldType: 'SELECT', width: 'HALF', options: ['Mastered', 'Developing', 'Needs Guidance'], defaultValue: 'Mastered', required: true },
            ],
          },
        ],
        gradingScale: [
          { minPct: 80, maxPct: 100, grade: 'Mastered', gradePoint: 3, remarks: 'Independent Learner' },
          { minPct: 50, maxPct: 79, grade: 'Developing', gradePoint: 2, remarks: 'Steady Progress' },
          { minPct: 0, maxPct: 49, grade: 'Emerging', gradePoint: 1, remarks: 'Additional Support' },
        ],
      },
      {
        id: 'tpl-col-obe',
        name: 'College & University Semester Grade Card (OBE / Credits)',
        description: 'Higher education marksheet with course codes, lecture/practical credits, internal assessments, semester GPA (SGPA), and CGPA.',
        category: 'College Semester Marksheet',
        pageSize: 'A4',
        orientation: 'LANDSCAPE',
        version: 1,
        isPublished: true,
        theme: {
          primaryColor: '#2563EB',
          secondaryColor: '#0F172A',
          fontFamily: 'Inter',
          borderStyle: 'MINIMAL',
          showInstitutionLogo: true,
          showWatermark: true,
        },
        sections: [
          {
            id: 'sec-univ-header',
            title: 'Faculty of Applied Sciences & Engineering',
            type: 'HEADER',
            order: 1,
            isVisible: true,
            fields: [{ id: 'u1', label: 'Faculty Heading', key: 'univHeader', fieldType: 'TEXT', width: 'FULL', defaultValue: 'BEACON UNIVERSITY OF TECHNOLOGY & APPLIED SCIENCES', required: true }],
          },
          {
            id: 'sec-univ-table',
            title: 'Semester Course & Credit Ledger',
            type: 'SUBJECT_MARKS_TABLE',
            order: 2,
            isVisible: true,
            fields: [],
            tableColumns: [
              { id: 'uc1', label: 'Course Code', key: 'subjectCode', width: '15%', isVisible: true },
              { id: 'uc2', label: 'Course Title', key: 'subjectName', width: '35%', isVisible: true },
              { id: 'uc3', label: 'Credits', key: 'credits', width: '10%', isVisible: true },
              { id: 'uc4', label: 'Internal (40)', key: 'internalMarks', width: '12%', maxMarks: 40, isVisible: true },
              { id: 'uc5', label: 'Semester End (60)', key: 'theoryMarks', width: '13%', maxMarks: 60, isVisible: true },
              { id: 'uc6', label: 'Grade Point', key: 'gradePoint', width: '15%', isCalculated: true, isVisible: true },
            ],
          },
        ],
        gradingScale: [
          { minPct: 90, maxPct: 100, grade: 'O', gradePoint: 10, remarks: 'Outstanding' },
          { minPct: 80, maxPct: 89, grade: 'A+', gradePoint: 9, remarks: 'Excellent' },
          { minPct: 70, maxPct: 79, grade: 'A', gradePoint: 8, remarks: 'Very Good' },
          { minPct: 60, maxPct: 69, grade: 'B+', gradePoint: 7, remarks: 'Good' },
          { minPct: 50, maxPct: 59, grade: 'B', gradePoint: 6, remarks: 'Above Average' },
          { minPct: 40, maxPct: 49, grade: 'P', gradePoint: 5, remarks: 'Pass' },
          { minPct: 0, maxPct: 39, grade: 'F', gradePoint: 0, remarks: 'Fail' },
        ],
      },
    ];
  }
}
