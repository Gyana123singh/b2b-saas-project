import { Document, Schema, model } from 'mongoose';

export type PlatformLeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'DEMO_SCHEDULED'
  | 'PROPOSAL_SENT'
  | 'WON'
  | 'LOST'
  | 'ARCHIVED';

export type PlatformLeadPriority = 'HOT' | 'WARM' | 'COLD';

export interface IPlatformLeadNote {
  id: string;
  author: string;
  text: string;
  createdAtIst: string;
}

export interface IPlatformLeadDocument extends Document {
  leadCode: string;
  fullName: string;
  organizationName?: string;
  phone: string;
  email?: string;
  buildTarget: string;
  industryVertical: string;
  projectScope?: string;
  sourceDomain: string;
  sourcePageUrl?: string;
  referrerUrl?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  integrationMode: 'BARINA_LANDING' | 'EXTERNAL_WIDGET' | 'REST_API' | 'MANUAL';
  status: PlatformLeadStatus;
  priority: PlatformLeadPriority;
  assignedTo?: string;
  estimatedValueInr?: number;
  followUpDate?: string;
  nextAction?: string;
  notes: IPlatformLeadNote[];
  createdAtIst: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PlatformLeadSchema = new Schema<IPlatformLeadDocument>(
  {
    leadCode: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    organizationName: { type: String, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    email: { type: String, trim: true, lowercase: true },
    buildTarget: {
      type: String,
      required: true,
      default: 'One Unified SaaS Platform (BusinessOS)',
      index: true,
    },
    industryVertical: { type: String, required: true, default: 'General Business', index: true },
    projectScope: { type: String, trim: true },
    sourceDomain: { type: String, default: 'barinatech.online', index: true },
    sourcePageUrl: { type: String },
    referrerUrl: { type: String },
    utmSource: { type: String },
    utmMedium: { type: String },
    utmCampaign: { type: String },
    integrationMode: {
      type: String,
      enum: ['BARINA_LANDING', 'EXTERNAL_WIDGET', 'REST_API', 'MANUAL'],
      default: 'EXTERNAL_WIDGET',
    },
    status: {
      type: String,
      enum: [
        'NEW',
        'CONTACTED',
        'QUALIFIED',
        'DEMO_SCHEDULED',
        'PROPOSAL_SENT',
        'WON',
        'LOST',
        'ARCHIVED',
      ],
      default: 'NEW',
      index: true,
    },
    priority: {
      type: String,
      enum: ['HOT', 'WARM', 'COLD'],
      default: 'WARM',
      index: true,
    },
    assignedTo: { type: String, trim: true },
    estimatedValueInr: { type: Number, min: 0 },
    followUpDate: { type: String },
    nextAction: { type: String },
    notes: [
      {
        id: { type: String, required: true },
        author: { type: String, required: true },
        text: { type: String, required: true },
        createdAtIst: { type: String, required: true },
      },
    ],
    createdAtIst: { type: String, required: true },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

PlatformLeadSchema.index({ isDeleted: 1, status: 1, createdAt: -1 });
PlatformLeadSchema.index({ isDeleted: 1, sourceDomain: 1, createdAt: -1 });

export const PlatformLeadModel = model<IPlatformLeadDocument>('PlatformLead', PlatformLeadSchema);
