import { Schema, model, Document } from 'mongoose';
import { CustomFieldType } from '@businessos/shared';

export interface ICustomFieldDocument extends Document {
  tenantId: Schema.Types.ObjectId;
  module: string;
  entityName: string;
  name: string;
  fieldKey: string;
  fieldType: CustomFieldType;
  validation?: {
    required?: boolean;
    min?: number;
    max?: number;
    regex?: string;
    options?: { label: string; value: string }[];
  };
  defaultValue?: any;
  order: number;
  isVisible: boolean;
  isFilterable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CustomFieldSchema = new Schema<ICustomFieldDocument>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    module: {
      type: String,
      required: true,
      index: true,
    },
    entityName: {
      type: String,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    fieldKey: {
      type: String,
      required: true,
      trim: true,
    },
    fieldType: {
      type: String,
      enum: Object.values(CustomFieldType),
      required: true,
    },
    validation: {
      required: Boolean,
      min: Number,
      max: Number,
      regex: String,
      options: [
        {
          label: String,
          value: String,
        },
      ],
    },
    defaultValue: Schema.Types.Mixed,
    order: {
      type: Number,
      default: 0,
    },
    isVisible: {
      type: Boolean,
      default: true,
    },
    isFilterable: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound uniqueness: fieldKey must be unique per tenant + module + entity
CustomFieldSchema.index({ tenantId: 1, module: 1, entityName: 1, fieldKey: 1 }, { unique: true });

export const CustomFieldModel = model<ICustomFieldDocument>(
  'CustomField',
  CustomFieldSchema
);
