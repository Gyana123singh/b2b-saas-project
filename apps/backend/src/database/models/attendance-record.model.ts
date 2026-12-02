import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

export interface IAttendanceRecord extends Document {
  tenantId: Schema.Types.ObjectId;
  classId: string;
  className: string;
  section: string;
  subjectId: string;
  teacherId: string;
  teacherName: string;
  date: string; // YYYY-MM-DD
  period: string;
  isLocked: boolean;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalExcused: number;
  students: Array<{
    studentId: string;
    rollNo: string;
    studentName: string;
    status: 'P' | 'A' | 'L' | 'E' | 'H';
    remarks?: string;
  }>;
  submittedAt: Date;
  updatedAt: Date;
}

const AttendanceRecordSchema = new Schema<IAttendanceRecord>(
  {
    classId: { type: String, required: true, index: true },
    className: { type: String, required: true },
    section: { type: String, required: true },
    subjectId: { type: String, required: true },
    teacherId: { type: String, required: true, index: true },
    teacherName: { type: String, required: true },
    date: { type: String, required: true, index: true },
    period: { type: String, required: true },
    isLocked: { type: Boolean, default: false },
    totalPresent: { type: Number, default: 0 },
    totalAbsent: { type: Number, default: 0 },
    totalLate: { type: Number, default: 0 },
    totalExcused: { type: Number, default: 0 },
    students: [
      {
        studentId: { type: String, required: true },
        rollNo: { type: String, required: true },
        studentName: { type: String, required: true },
        status: { type: String, enum: ['P', 'A', 'L', 'E', 'H'], default: 'P' },
        remarks: { type: String },
      },
    ],
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

AttendanceRecordSchema.index({ tenantId: 1, classId: 1, date: 1, period: 1 }, { unique: true });
AttendanceRecordSchema.plugin(tenantIsolationPlugin);

export const AttendanceRecordModel = model<IAttendanceRecord>(
  'AttendanceRecord',
  AttendanceRecordSchema
);
