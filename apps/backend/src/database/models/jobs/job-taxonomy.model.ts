import { Document, Schema, model } from 'mongoose';
import { DEFAULT_JOB_PLANS, IJobPlanConfig, ModeratorPermission } from '@businessos/shared';

export interface IJobCategoryDocument extends Document {
  name: string;
  slug: string;
  description: string;
  icon: string;
  imageUrl?: string;
  parentCategoryId?: Schema.Types.ObjectId | null;
  isActive: boolean;
  sortOrder: number;
  seoTitle?: string;
  seoDescription?: string;
  activeJobCount: number;
  createdBy?: Schema.Types.ObjectId;
  updatedBy?: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const JobCategorySchema = new Schema<IJobCategoryDocument>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, default: '' },
    icon: { type: String, default: 'Briefcase' },
    imageUrl: { type: String },
    parentCategoryId: { type: Schema.Types.ObjectId, ref: 'JobCategory', default: null, index: true },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0, index: true },
    seoTitle: { type: String },
    seoDescription: { type: String },
    activeJobCount: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const JobCategoryModel = model<IJobCategoryDocument>('JobCategory', JobCategorySchema);

export interface IJobLocationDocument extends Document {
  country: string;
  state: string;
  district: string;
  city: string;
  locality?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  isPrimaryLaunchCity: boolean;
  isActive: boolean;
  activeJobCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const JobLocationSchema = new Schema<IJobLocationDocument>(
  {
    country: { type: String, required: true, default: 'India', trim: true },
    state: { type: String, required: true, trim: true, index: true },
    district: { type: String, required: true, trim: true, index: true },
    city: { type: String, required: true, trim: true, index: true },
    locality: { type: String, trim: true },
    pincode: { type: String, trim: true, index: true },
    latitude: { type: Number },
    longitude: { type: Number },
    isPrimaryLaunchCity: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    activeJobCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

JobLocationSchema.index({ country: 1, state: 1, district: 1, city: 1, locality: 1 }, { unique: true });

export const JobLocationModel = model<IJobLocationDocument>('JobLocation', JobLocationSchema);

export interface IModeratorGrant {
  userId: Schema.Types.ObjectId;
  permissions: ModeratorPermission[];
  isActive: boolean;
  assignedAt: Date;
}

export interface IMarketplaceSettingsDocument extends Document {
  key: string;
  requireJobApprovalBeforePublish: boolean;
  requireEmployerVerificationForPosting: boolean;
  allowReapplyAfterWithdrawOrReject: boolean;
  defaultExpiryDays: number;
  featuredJobPriceInr: number;
  urgentBadgePriceInr: number;
  autoExpireEnabled: boolean;
  plans: IJobPlanConfig[];
  moderators: IModeratorGrant[];
  updatedBy?: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const MarketplaceSettingsSchema = new Schema<IMarketplaceSettingsDocument>(
  {
    key: { type: String, default: 'GLOBAL', unique: true },
    requireJobApprovalBeforePublish: { type: Boolean, default: true },
    requireEmployerVerificationForPosting: { type: Boolean, default: false },
    allowReapplyAfterWithdrawOrReject: { type: Boolean, default: false },
    defaultExpiryDays: { type: Number, default: 30 },
    featuredJobPriceInr: { type: Number, default: 299 },
    urgentBadgePriceInr: { type: Number, default: 199 },
    autoExpireEnabled: { type: Boolean, default: true },
    plans: { type: [Schema.Types.Mixed] as any, default: DEFAULT_JOB_PLANS },
    moderators: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        permissions: [{ type: String, enum: Object.values(ModeratorPermission) }],
        isActive: { type: Boolean, default: true },
        assignedAt: { type: Date, default: Date.now },
      },
    ],
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const MarketplaceSettingsModel = model<IMarketplaceSettingsDocument>(
  'MarketplaceSettings',
  MarketplaceSettingsSchema
);
