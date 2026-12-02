import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

export interface IAssignment extends Document {
  tenantId: Schema.Types.ObjectId;
  teacherId: string;
  teacherName: string;
  classId: string;
  className: string;
  section: string;
  subjectId: string;
  subjectName: string;
  title: string;
  description: string;
  instructions?: string;
  chapter?: string;
  dueDate: Date;
  maxMarks: number;
  status: 'Draft' | 'Published' | 'Closed' | 'Evaluated';
  rubric: Array<{
    criterion: string;
    maxPoints: number;
  }>;
  submissionsCount: number;
  gradedCount: number;
  submissions: Array<{
    studentId: string;
    studentName: string;
    rollNo: string;
    submittedAt: Date;
    content: string;
    score?: number;
    feedback?: string;
    status: 'Submitted' | 'Graded' | 'PendingResubmission';
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const AssignmentSchema = new Schema<IAssignment>(
  {
    teacherId: { type: String, required: true, index: true },
    teacherName: { type: String, required: true },
    classId: { type: String, required: true, index: true },
    className: { type: String, required: true },
    section: { type: String, required: true },
    subjectId: { type: String, required: true },
    subjectName: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    instructions: { type: String },
    chapter: { type: String },
    dueDate: { type: Date, required: true },
    maxMarks: { type: Number, default: 20 },
    status: {
      type: String,
      enum: ['Draft', 'Published', 'Closed', 'Evaluated'],
      default: 'Published',
    },
    rubric: [
      {
        criterion: { type: String, required: true },
        maxPoints: { type: Number, required: true },
      },
    ],
    submissionsCount: { type: Number, default: 0 },
    gradedCount: { type: Number, default: 0 },
    submissions: [
      {
        studentId: { type: String, required: true },
        studentName: { type: String, required: true },
        rollNo: { type: String, required: true },
        submittedAt: { type: Date, default: Date.now },
        content: { type: String, required: true },
        score: { type: Number },
        feedback: { type: String },
        status: {
          type: String,
          enum: ['Submitted', 'Graded', 'PendingResubmission'],
          default: 'Submitted',
        },
      },
    ],
  },
  { timestamps: true }
);

AssignmentSchema.plugin(tenantIsolationPlugin);

export const AssignmentModel = model<IAssignment>('Assignment', AssignmentSchema);
