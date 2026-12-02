import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

export interface IGeneratedReportCard extends Document {
  tenantId: Schema.Types.ObjectId;
  studentId: string;
  studentName: string;
  rollNo: string;
  classId: string;
  className: string;
  section: string;
  examinationType: string;
  academicSession: string;
  templateId: Schema.Types.ObjectId;
  templateVersion: number;
  templateSnapshot: any; // Immutable JSON snapshot of the template configuration
  resultSnapshot: any; // Immutable JSON snapshot of calculated results, grades, teacher remarks
  qrVerificationHash: string;
  generatedBy: string;
  status: 'Generated' | 'Published' | 'Locked' | 'CorrectionRequested';
  generatedAt: Date;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const GeneratedReportCardSchema = new Schema<IGeneratedReportCard>(
  {
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    classId: { type: String, required: true },
    className: { type: String, required: true },
    section: { type: String, required: true },
    examinationType: { type: String, required: true },
    academicSession: { type: String, required: true },
    templateId: { type: Schema.Types.ObjectId, ref: 'ReportCardTemplate', required: true },
    templateVersion: { type: Number, default: 1 },
    templateSnapshot: { type: Schema.Types.Mixed, required: true },
    resultSnapshot: { type: Schema.Types.Mixed, required: true },
    qrVerificationHash: { type: String, required: true, index: true },
    generatedBy: { type: String, required: true },
    status: {
      type: String,
      enum: ['Generated', 'Published', 'Locked', 'CorrectionRequested'],
      default: 'Published',
    },
    generatedAt: { type: Date, default: Date.now },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

GeneratedReportCardSchema.plugin(tenantIsolationPlugin);

export const GeneratedReportCardModel = model<IGeneratedReportCard>(
  'GeneratedReportCard',
  GeneratedReportCardSchema
);
