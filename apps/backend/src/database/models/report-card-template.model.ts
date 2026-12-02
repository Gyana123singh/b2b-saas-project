import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

export interface IReportCardSectionField {
  id: string;
  label: string;
  key: string;
  fieldType: 'TEXT' | 'NUMERIC' | 'DATE' | 'SELECT' | 'CALCULATED' | 'IMAGE' | 'QR';
  width: 'FULL' | 'HALF' | 'THIRD' | 'QUARTER';
  defaultValue?: string;
  formula?: string;
  required: boolean;
  options?: string[];
  placeholder?: string;
}

export interface IReportCardSection {
  id: string;
  title: string;
  type:
    | 'HEADER'
    | 'STUDENT_INFO'
    | 'SUBJECT_MARKS_TABLE'
    | 'CO_CURRICULAR'
    | 'SKILLS'
    | 'ATTENDANCE'
    | 'REMARKS'
    | 'SIGNATURES'
    | 'QR_VERIFICATION'
    | 'CUSTOM';
  order: number;
  isVisible: boolean;
  fields: IReportCardSectionField[];
  tableColumns?: Array<{
    id: string;
    label: string;
    key: string;
    width?: string;
    maxMarks?: number;
    isCalculated?: boolean;
    isVisible: boolean;
  }>;
}

export interface IReportCardTemplate extends Document {
  tenantId: Schema.Types.ObjectId;
  name: string;
  description: string;
  category:
    | 'School Report Card'
    | 'Primary School Report Card'
    | 'Secondary School Report Card'
    | 'Higher Secondary Report Card'
    | 'College Semester Marksheet'
    | 'University Grade Card'
    | 'Coaching Institute Performance Card'
    | 'Custom Academic Report';
  pageSize: 'A4' | 'LETTER' | 'LEGAL';
  orientation: 'PORTRAIT' | 'LANDSCAPE';
  version: number;
  isPublished: boolean;
  theme: {
    primaryColor: string;
    secondaryColor: string;
    accentColor?: string;
    tableHeaderBg?: string;
    tableHeaderTextColor?: string;
    borderColor?: string;
    cardBg?: string;
    fontFamily: string;
    borderStyle: 'SOLID' | 'DOUBLE' | 'MINIMAL' | 'ORNATE' | 'NONE';
    showInstitutionLogo: boolean;
    showWatermark: boolean;
    backgroundImageUrl?: string;
    backgroundSize?: 'cover' | 'contain' | 'custom' | 'stretch';
    backgroundOpacity?: number;
    logoUrl?: string;
    logoSize?: 'sm' | 'md' | 'lg' | 'xl';
    logoPosition?: 'left' | 'center' | 'right';
    teacherSignatureUrl?: string;
    principalSignatureUrl?: string;
    institutionSealUrl?: string;
  };
  sections: IReportCardSection[];
  gradingScale: Array<{
    minPct: number;
    maxPct: number;
    grade: string;
    gradePoint: number;
    remarks: string;
  }>;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReportCardTemplateSchema = new Schema<IReportCardTemplate>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: {
      type: String,
      enum: [
        'School Report Card',
        'Primary School Report Card',
        'Secondary School Report Card',
        'Higher Secondary Report Card',
        'College Semester Marksheet',
        'University Grade Card',
        'Coaching Institute Performance Card',
        'Custom Academic Report',
      ],
      default: 'School Report Card',
    },
    pageSize: { type: String, enum: ['A4', 'LETTER', 'LEGAL'], default: 'A4' },
    orientation: { type: String, enum: ['PORTRAIT', 'LANDSCAPE'], default: 'PORTRAIT' },
    version: { type: Number, default: 1 },
    isPublished: { type: Boolean, default: true },
    theme: {
      primaryColor: { type: String, default: '#4F46E5' },
      secondaryColor: { type: String, default: '#1E293B' },
      accentColor: { type: String, default: '#EEF2FF' },
      tableHeaderBg: { type: String, default: '#4F46E5' },
      tableHeaderTextColor: { type: String, default: '#FFFFFF' },
      borderColor: { type: String, default: '#4F46E5' },
      cardBg: { type: String, default: '#FFFFFF' },
      fontFamily: { type: String, default: 'Inter' },
      borderStyle: { type: String, enum: ['SOLID', 'DOUBLE', 'MINIMAL', 'ORNATE', 'NONE'], default: 'SOLID' },
      showInstitutionLogo: { type: Boolean, default: true },
      showWatermark: { type: Boolean, default: false },
      backgroundImageUrl: { type: String, default: '' },
      backgroundSize: { type: String, enum: ['cover', 'contain', 'custom', 'stretch'], default: 'cover' },
      backgroundOpacity: { type: Number, default: 0.08 },
      logoUrl: { type: String, default: '' },
      logoSize: { type: String, enum: ['sm', 'md', 'lg', 'xl'], default: 'md' },
      logoPosition: { type: String, enum: ['left', 'center', 'right'], default: 'center' },
      teacherSignatureUrl: { type: String, default: '' },
      principalSignatureUrl: { type: String, default: '' },
      institutionSealUrl: { type: String, default: '' },
    },
    sections: [
      {
        id: { type: String, required: true },
        title: { type: String, required: true },
        type: {
          type: String,
          enum: [
            'HEADER',
            'STUDENT_INFO',
            'SUBJECT_MARKS_TABLE',
            'CO_CURRICULAR',
            'SKILLS',
            'ATTENDANCE',
            'REMARKS',
            'SIGNATURES',
            'QR_VERIFICATION',
            'CUSTOM',
          ],
          required: true,
        },
        order: { type: Number, required: true },
        isVisible: { type: Boolean, default: true },
        fields: [
          {
            id: { type: String, required: true },
            label: { type: String, required: true },
            key: { type: String, required: true },
            fieldType: {
              type: String,
              enum: ['TEXT', 'NUMERIC', 'DATE', 'SELECT', 'CALCULATED', 'IMAGE', 'QR'],
              required: true,
            },
            width: { type: String, enum: ['FULL', 'HALF', 'THIRD', 'QUARTER'], default: 'HALF' },
            defaultValue: { type: String },
            formula: { type: String },
            required: { type: Boolean, default: false },
            options: [{ type: String }],
            placeholder: { type: String },
          },
        ],
        tableColumns: [
          {
            id: { type: String, required: true },
            label: { type: String, required: true },
            key: { type: String, required: true },
            width: { type: String },
            maxMarks: { type: Number },
            isCalculated: { type: Boolean, default: false },
            isVisible: { type: Boolean, default: true },
          },
        ],
      },
    ],
    gradingScale: [
      {
        minPct: { type: Number, required: true },
        maxPct: { type: Number, required: true },
        grade: { type: String, required: true },
        gradePoint: { type: Number, required: true },
        remarks: { type: String, required: true },
      },
    ],
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);

ReportCardTemplateSchema.plugin(tenantIsolationPlugin);

export const ReportCardTemplateModel = model<IReportCardTemplate>(
  'ReportCardTemplate',
  ReportCardTemplateSchema
);
