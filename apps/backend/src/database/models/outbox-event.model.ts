import { Schema, model, Document } from 'mongoose';
import { OutboxEventStatus } from '@businessos/shared';

export interface IOutboxEventDocument extends Document {
  tenantId?: Schema.Types.ObjectId;
  eventType: string;
  exchange: string;
  routingKey: string;
  payload: Record<string, any>;
  status: OutboxEventStatus;
  retryCount: number;
  lastError?: string;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OutboxEventSchema = new Schema<IOutboxEventDocument>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      index: true,
    },
    exchange: {
      type: String,
      required: true,
    },
    routingKey: {
      type: String,
      required: true,
    },
    payload: {
      type: Schema.Types.Mixed,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(OutboxEventStatus),
      default: OutboxEventStatus.PENDING,
      index: true,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    lastError: {
      type: String,
    },
    publishedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// High-speed index for the polling worker
OutboxEventSchema.index({ status: 1, createdAt: 1 });

export const OutboxEventModel = model<IOutboxEventDocument>(
  'OutboxEvent',
  OutboxEventSchema
);
