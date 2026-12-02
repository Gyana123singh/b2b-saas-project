import { Schema, model, Document } from 'mongoose';
import {
  IndustryType,
  IOrganizationProfile,
  ITenantSecurityPolicy,
  ITenantSubscription,
  IWhiteLabelBranding,
  TenantStatus,
} from '@businessos/shared';

export interface ITenantDocument extends Document {
  name: string;
  slug: string;
  industry: IndustryType;
  industryBlueprintCode?: string;
  ownerId: Schema.Types.ObjectId;
  status: TenantStatus;
  statusReason?: string;
  logoUrl?: string;
  customDomain?: string;
  website?: string;
  taxIdentifier?: string;
  currency: string;
  timezone: string;
  enabledModules: string[];
  branding?: IWhiteLabelBranding;
  organizationProfile?: IOrganizationProfile;
  subscription?: ITenantSubscription;
  securityPolicy?: ITenantSecurityPolicy;
  settings: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const TenantSchema = new Schema<ITenantDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    industry: {
      type: String,
      enum: Object.values(IndustryType),
      required: true,
      index: true,
    },
    industryBlueprintCode: {
      type: String,
      uppercase: true,
      trim: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(TenantStatus),
      default: TenantStatus.ACTIVE,
      index: true,
    },
    statusReason: {
      type: String,
    },
    logoUrl: {
      type: String,
    },
    customDomain: {
      type: String,
      lowercase: true,
      trim: true,
      unique: true,
      sparse: true,
      index: true,
    },
    website: {
      type: String,
    },
    taxIdentifier: {
      type: String,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    timezone: {
      type: String,
      default: 'UTC',
    },
    enabledModules: {
      type: [String],
      default: ['crm', 'employees', 'billing', 'inventory'],
    },
    branding: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    organizationProfile: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    subscription: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    securityPolicy: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    settings: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for tenant lookups
TenantSchema.index({ status: 1, industry: 1 });

export const TenantModel = model<ITenantDocument>('Tenant', TenantSchema);
