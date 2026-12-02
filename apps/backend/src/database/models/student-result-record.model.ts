import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

export interface IStudentResultRecord extends Document {
  tenantId: Schema.Types.ObjectId;
  studentId: string;
  studentName: string;
  rollNo: string;
  admissionNo: string;
  classId: string;
  className: string;
  section: string;
  examinationType: string;
  academicSession: string;
  subjectMarks: Array<{
    subjectId: string;
    subjectName: string;
    subjectCode?: string;
    theoryMarks: number;
    practicalMarks: number;
    internalMarks: number;
    totalMarks: number;
    maxMarks: number;
    grade: string;
    gradePoint?: number;
    credits?: number;
    isPass: boolean;
  }>;
  coCurricularMarks: Record<string, string>;
  skillsAssessment: Record<string, string>;
  attendanceSummary: {
    totalWorkingDays: number;
    daysPresent: number;
    attendancePercentage: number;
  };
  teacherRemarks: string;
  classTeacherRemarks: string;
  principalRemarks: string;
  promotionStatus: string;
  totalObtainedMarks: number;
  totalMaxMarks: number;
  overallPercentage: number;
  overallGrade: string;
  overallGPA?: number;
  overallResult: 'PASS' | 'FAIL' | 'COMPARTMENT' | 'WITHHELD';
  status: 'Draft' | 'SubmittedForReview' | 'Approved' | 'Published' | 'Locked';
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const StudentResultRecordSchema = new Schema<IStudentResultRecord>(
  {
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    admissionNo: { type: String, required: true },
    classId: { type: String, required: true, index: true },
    className: { type: String, required: true },
    section: { type: String, required: true },
    examinationType: { type: String, required: true },
    academicSession: { type: String, required: true },
    subjectMarks: [
      {
        subjectId: { type: String, required: true },
        subjectName: { type: String, required: true },
        subjectCode: { type: String },
        theoryMarks: { type: Number, default: 0 },
        practicalMarks: { type: Number, default: 0 },
        internalMarks: { type: Number, default: 0 },
        totalMarks: { type: Number, required: true },
        maxMarks: { type: Number, required: true },
        grade: { type: String, required: true },
        gradePoint: { type: Number },
        credits: { type: Number },
        isPass: { type: Boolean, default: true },
      },
    ],
    coCurricularMarks: { type: Map, of: String, default: {} },
    skillsAssessment: { type: Map, of: String, default: {} },
    attendanceSummary: {
      totalWorkingDays: { type: Number, default: 110 },
      daysPresent: { type: Number, default: 104 },
      attendancePercentage: { type: Number, default: 94.5 },
    },
    teacherRemarks: { type: String, default: '' },
    classTeacherRemarks: { type: String, default: '' },
    principalRemarks: { type: String, default: 'Promoted with Distinction' },
    promotionStatus: { type: String, default: 'Promoted to Next Grade' },
    totalObtainedMarks: { type: Number, required: true },
    totalMaxMarks: { type: Number, required: true },
    overallPercentage: { type: Number, required: true },
    overallGrade: { type: String, required: true },
    overallGPA: { type: Number },
    overallResult: {
      type: String,
      enum: ['PASS', 'FAIL', 'COMPARTMENT', 'WITHHELD'],
      default: 'PASS',
    },
    status: {
      type: String,
      enum: ['Draft', 'SubmittedForReview', 'Approved', 'Published', 'Locked'],
      default: 'Published',
    },
    publishedAt: { type: Date },
  },
  { timestamps: true }
);

StudentResultRecordSchema.index(
  { tenantId: 1, studentId: 1, academicSession: 1, examinationType: 1 },
  { unique: true }
);

StudentResultRecordSchema.plugin(tenantIsolationPlugin);

export const StudentResultRecordModel = model<IStudentResultRecord>(
  'StudentResultRecord',
  StudentResultRecordSchema
);
