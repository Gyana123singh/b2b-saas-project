import { Schema, model, Document } from 'mongoose';
import { UserRole, PermissionAction } from '@businessos/shared';

export interface IRoleDocument extends Document {
  tenantId?: Schema.Types.ObjectId; // null for platform system defaults
  name: string;
  description?: string;
  role: UserRole;
  permissions: {
    module: string;
    resource: string;
    actions: PermissionAction[];
  }[];
  isCustom: boolean;
}

const RoleSchema = new Schema<IRoleDocument>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      required: true,
    },
    permissions: [
      {
        module: { type: String, required: true },
        resource: { type: String, required: true },
        actions: [{ type: String, enum: Object.values(PermissionAction) }],
      },
    ],
    isCustom: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

RoleSchema.index({ tenantId: 1, name: 1 }, { unique: true, sparse: true });

export const RoleModel = model<IRoleDocument>('Role', RoleSchema);
