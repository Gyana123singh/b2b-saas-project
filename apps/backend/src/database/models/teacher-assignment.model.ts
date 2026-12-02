import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

export interface ITeacherAssignment extends Document {
  tenantId: Schema.Types.ObjectId;
  teacherId: string;
  teacherName: string;
  department: string;
  academicSession: string;
  classId: string;
  className: string;
  section: string;
  subjectId: string;
  subjectName: string;
  roomNumber: string;
  isClassTeacher: boolean;
  totalStudents: number;
  schedule: Array<{
    dayOfWeek: string;
    period: string;
    startTime: string;
    endTime: string;
    room: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const TeacherAssignmentSchema = new Schema<ITeacherAssignment>(
  {
    teacherId: { type: String, required: true, index: true },
    teacherName: { type: String, required: true },
    department: { type: String, default: 'Sciences' },
    academicSession: { type: String, default: '2026-2027' },
    classId: { type: String, required: true, index: true },
    className: { type: String, required: true },
    section: { type: String, required: true },
    subjectId: { type: String, required: true },
    subjectName: { type: String, required: true },
    roomNumber: { type: String, default: 'Room 302' },
    isClassTeacher: { type: Boolean, default: false },
    totalStudents: { type: Number, default: 36 },
    schedule: [
      {
        dayOfWeek: { type: String, required: true },
        period: { type: String, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        room: { type: String, required: true },
      },
    ],
  },
  { timestamps: true }
);

TeacherAssignmentSchema.plugin(tenantIsolationPlugin);

export const TeacherAssignmentModel = model<ITeacherAssignment>(
  'TeacherAssignment',
  TeacherAssignmentSchema
);
