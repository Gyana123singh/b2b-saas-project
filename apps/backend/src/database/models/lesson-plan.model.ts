import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

export interface ILessonPlan extends Document {
  tenantId: Schema.Types.ObjectId;
  teacherId: string;
  teacherName: string;
  classId: string;
  className: string;
  section: string;
  subjectId: string;
  subjectName: string;
  chapter: string;
  topic: string;
  subtopics: string[];
  learningObjectives: string[];
  teachingMethodology: string;
  requiredMaterials: string[];
  durationMinutes: number;
  homeworkAssigned?: string;
  assessmentMethod: string;
  status: 'Draft' | 'SubmittedForReview' | 'Approved' | 'Completed';
  scheduledDate: Date;
  teachingNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LessonPlanSchema = new Schema<ILessonPlan>(
  {
    teacherId: { type: String, required: true, index: true },
    teacherName: { type: String, required: true },
    classId: { type: String, required: true, index: true },
    className: { type: String, required: true },
    section: { type: String, required: true },
    subjectId: { type: String, required: true },
    subjectName: { type: String, required: true },
    chapter: { type: String, required: true },
    topic: { type: String, required: true },
    subtopics: [{ type: String }],
    learningObjectives: [{ type: String }],
    teachingMethodology: { type: String, default: 'Interactive STEM Discussion & Experiment' },
    requiredMaterials: [{ type: String }],
    durationMinutes: { type: Number, default: 45 },
    homeworkAssigned: { type: String },
    assessmentMethod: { type: String, default: 'Formative Q&A & Exit Slip' },
    status: {
      type: String,
      enum: ['Draft', 'SubmittedForReview', 'Approved', 'Completed'],
      default: 'Approved',
    },
    scheduledDate: { type: Date, required: true },
    teachingNotes: { type: String },
  },
  { timestamps: true }
);

LessonPlanSchema.plugin(tenantIsolationPlugin);

export const LessonPlanModel = model<ILessonPlan>('LessonPlan', LessonPlanSchema);
