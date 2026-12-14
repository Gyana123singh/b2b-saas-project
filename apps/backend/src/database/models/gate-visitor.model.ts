import mongoose, { Schema, Document } from 'mongoose';

export interface IGateStationConfig extends Document {
  tenantKey: string;
  campusName: string;
  gateCode: string;
  gateName: string;
  createdBy: string;
  createdAtIst: string;
  scanCount: number;
  isLocked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const GateStationConfigSchema = new Schema<IGateStationConfig>(
  {
    tenantKey: { type: String, required: true, unique: true, index: true },
    campusName: { type: String, required: true, default: 'Campus Main Gate' },
    gateCode: { type: String, required: true, unique: true, index: true },
    gateName: { type: String, required: true, default: 'Main Gate #1' },
    createdBy: { type: String, required: true, default: 'System Owner' },
    createdAtIst: { type: String, required: true },
    scanCount: { type: Number, default: 0 },
    isLocked: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const GateStationConfigModel =
  mongoose.models.GateStationConfig ||
  mongoose.model<IGateStationConfig>('GateStationConfig', GateStationConfigSchema);

export interface IGateVisitor extends Document {
  tenantKey: string;
  gateCode: string;
  visitorId: string;
  passQrToken: string;
  name: string;
  address: string;
  phone: string;
  reason: string;
  personToMeet: string;
  idType: 'AADHAAR' | 'PAN' | 'DRIVING_LICENSE' | 'SELF_QR';
  idNumber: string;
  entryTimeIst: string;
  entryTimestamp: number;
  exitTimeIst?: string;
  exitTimestamp?: number;
  durationMinutes?: number;
  status: 'INSIDE' | 'EXITED';
  verifiedExitBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const GateVisitorSchema = new Schema<IGateVisitor>(
  {
    tenantKey: { type: String, required: true, index: true },
    gateCode: { type: String, required: true, index: true },
    visitorId: { type: String, required: true, unique: true, index: true },
    passQrToken: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    address: { type: String, required: true },
    phone: { type: String, required: true, index: true },
    reason: { type: String, required: true },
    personToMeet: { type: String, default: 'Main Gate Reception' },
    idType: {
      type: String,
      enum: ['AADHAAR', 'PAN', 'DRIVING_LICENSE', 'SELF_QR'],
      default: 'SELF_QR',
    },
    idNumber: { type: String, default: 'QR-VERIFIED' },
    entryTimeIst: { type: String, required: true },
    entryTimestamp: { type: Number, required: true, index: true },
    exitTimeIst: { type: String },
    exitTimestamp: { type: Number },
    durationMinutes: { type: Number },
    status: { type: String, enum: ['INSIDE', 'EXITED'], default: 'INSIDE', index: true },
    verifiedExitBy: { type: String },
  },
  { timestamps: true }
);

GateVisitorSchema.index({ tenantKey: 1, status: 1, entryTimestamp: -1 });

export const GateVisitorModel =
  mongoose.models.GateVisitor ||
  mongoose.model<IGateVisitor>('GateVisitor', GateVisitorSchema);
