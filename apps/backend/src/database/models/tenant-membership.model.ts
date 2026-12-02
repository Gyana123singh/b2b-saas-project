import { Schema, model, Document } from 'mongoose';
import { UserRole } from '@businessos/shared';

export interface ITenantMembershipDocument extends Document {
  tenantId: Schema.Types.ObjectId;
  userId: Schema.Types.ObjectId;
  role: UserRole;
  branchIds: Schema.Types.ObjectId[];
  departmentId?: Schema.Types.ObjectId;
  title?: string;
  isActive: boolean;
  joinedAt: Date;
}

const TenantMembershipSchema = new Schema<ITenantMembershipDocument>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.EMPLOYEE,
      required: true,
    },
    branchIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Branch',
      },
    ],
    departmentId: {
      type: Schema.Types.ObjectId,
    },
    title: {
      type: String,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique constraint: a user can have at most one membership per tenant
TenantMembershipSchema.index({ tenantId: 1, userId: 1 }, { unique: true });
TenantMembershipSchema.index({ tenantId: 1, role: 1 });

export const TenantMembershipModel = model<ITenantMembershipDocument>(
  'TenantMembership',
  TenantMembershipSchema
);
