import { Schema, model, Document } from 'mongoose';
import {
  IndustryType,
  ISubscriptionFeatureFlags,
  ISubscriptionQuotas,
  SubscriptionPlanTier,
} from '@businessos/shared';

export interface ISubscriptionPlanDocument extends Document {
  code: string;
  name: string;
  tier: SubscriptionPlanTier;
  tagline: string;
  priceMonthly: number;
  priceAnnual: number;
  currency: string;
  isActive: boolean;
  isDefault: boolean;
  isPopular: boolean;
  sortOrder: number;
  industryScope: 'ALL' | IndustryType[];
  allowedModules: string[];
  featureFlags: ISubscriptionFeatureFlags;
  quotas: ISubscriptionQuotas;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionPlanSchema = new Schema<ISubscriptionPlanDocument>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    tier: {
      type: String,
      enum: Object.values(SubscriptionPlanTier),
      required: true,
    },
    tagline: {
      type: String,
      default: '',
    },
    priceMonthly: {
      type: Number,
      required: true,
      min: 0,
    },
    priceAnnual: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isPopular: {
      type: Boolean,
      default: false,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    industryScope: {
      type: Schema.Types.Mixed,
      default: 'ALL',
    },
    allowedModules: {
      type: [String],
      default: ['dashboard', 'portal', 'settings'],
    },
    featureFlags: {
      customDomainEnabled: { type: Boolean, default: false },
      hidePlatformBadgeAllowed: { type: Boolean, default: false },
      customBrandFieldsEnabled: { type: Boolean, default: true },
      advancedAnalytics: { type: Boolean, default: false },
      multiBranchEnabled: { type: Boolean, default: false },
      apiWebhookAccess: { type: Boolean, default: false },
    },
    quotas: {
      maxUsers: { type: Number, default: 15 },
      maxCustomersOrStudents: { type: Number, default: 250 },
      maxBranches: { type: Number, default: 1 },
      maxCustomBrandFields: { type: Number, default: 3 },
      maxStorageMb: { type: Number, default: 2048 },
    },
  },
  {
    timestamps: true,
  }
);

SubscriptionPlanSchema.index({ sortOrder: 1, tier: 1 });

export const SubscriptionPlanModel = model<ISubscriptionPlanDocument>(
  'SubscriptionPlan',
  SubscriptionPlanSchema
);
