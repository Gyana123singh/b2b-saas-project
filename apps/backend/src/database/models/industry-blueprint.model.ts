import { Schema, model, Document } from 'mongoose';
import {
  ICustomBrandField,
  IIndustryBlueprintEntityField,
  IIndustryBlueprintModuleItem,
  IIndustryBlueprintRoleTemplate,
  IndustryType,
  IWhiteLabelTerminology,
} from '@businessos/shared';

export interface IIndustryBlueprintDocument extends Document {
  code: string;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  accentColor: string;
  iconName: string;
  baseIndustry: IndustryType;
  defaultCurrency: string;
  defaultTimezone: string;
  complianceStandards: string[];
  terminology: IWhiteLabelTerminology & { unitLabel?: string; recordLabel?: string };
  modules: IIndustryBlueprintModuleItem[];
  defaultCustomBrandFields: ICustomBrandField[];
  entitySchemaFields: IIndustryBlueprintEntityField[];
  defaultRoles: IIndustryBlueprintRoleTemplate[];
  defaultKpis: { label: string; metricHint: string }[];
  defaultPlanCode: string;
  version: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const IndustryBlueprintSchema = new Schema<IIndustryBlueprintDocument>(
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
    badge: {
      type: String,
      required: true,
      trim: true,
    },
    tagline: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
    accentColor: {
      type: String,
      default: '#4F46E5',
    },
    iconName: {
      type: String,
      default: 'Building2',
    },
    baseIndustry: {
      type: String,
      enum: Object.values(IndustryType),
      default: IndustryType.CUSTOM,
    },
    defaultCurrency: {
      type: String,
      default: 'USD',
    },
    defaultTimezone: {
      type: String,
      default: 'UTC',
    },
    complianceStandards: {
      type: [String],
      default: [],
    },
    terminology: {
      type: Schema.Types.Mixed,
      required: true,
    },
    modules: {
      type: [Schema.Types.Mixed] as any,
      default: [],
    },
    defaultCustomBrandFields: {
      type: [Schema.Types.Mixed] as any,
      default: [],
    },
    entitySchemaFields: {
      type: [Schema.Types.Mixed] as any,
      default: [],
    },
    defaultRoles: {
      type: [Schema.Types.Mixed] as any,
      default: [],
    },
    defaultKpis: {
      type: [Schema.Types.Mixed] as any,
      default: [],
    },
    defaultPlanCode: {
      type: String,
      default: 'GROWTH',
    },
    version: {
      type: String,
      default: 'v1.0.0',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const IndustryBlueprintModel = model<IIndustryBlueprintDocument>(
  'IndustryBlueprint',
  IndustryBlueprintSchema
);
