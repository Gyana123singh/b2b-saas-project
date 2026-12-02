import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

export interface IReportCardAssignment extends Document {
  tenantId: Schema.Types.ObjectId;
  academicSession: string;
  classId: string;
  className: string;
  section: string;
  examinationType: string;
  templateId: Schema.Types.ObjectId;
  templateName: string;
  assignedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReportCardAssignmentSchema = new Schema<IReportCardAssignment>(
  {
    academicSession: { type: String, required: true },
    classId: { type: String, required: true, index: true },
    className: { type: String, required: true },
    section: { type: String, required: true },
    examinationType: { type: String, required: true },
    templateId: { type: Schema.Types.ObjectId, ref: 'ReportCardTemplate', required: true },
    templateName: { type: String, required: true },
    assignedBy: { type: String, required: true },
  },
  { timestamps: true }
);

ReportCardAssignmentSchema.index(
  { tenantId: 1, academicSession: 1, classId: 1, section: 1, examinationType: 1 },
  { unique: true }
);

ReportCardAssignmentSchema.plugin(tenantIsolationPlugin);

export const ReportCardAssignmentModel = model<IReportCardAssignment>(
  'ReportCardAssignment',
  ReportCardAssignmentSchema
);
