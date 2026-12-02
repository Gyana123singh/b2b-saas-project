import { ClientSession } from 'mongoose';
import { OutboxEventModel } from '../../database/models/outbox-event.model';
import { OutboxEventStatus } from '@businessos/shared';
import { RabbitMQPublisher } from './publisher';

/**
 * Transactional Outbox Service
 * 
 * Guarantees that business events are atomically recorded inside MongoDB
 * with the business entity (e.g. invoice created, member invited).
 * A background worker then reliably drains outbox events to RabbitMQ with retry tracking.
 */
export class OutboxService {
  private static workerInterval: NodeJS.Timeout | null = null;
  private static isProcessing = false;

  public static async recordEvent(
    data: {
      tenantId?: string;
      eventType: string;
      exchange?: string;
      routingKey: string;
      payload: Record<string, any>;
    },
    session?: ClientSession
  ): Promise<void> {
    const event = new OutboxEventModel({
      tenantId: data.tenantId,
      eventType: data.eventType,
      exchange: data.exchange || 'businessos.events',
      routingKey: data.routingKey,
      payload: data.payload,
      status: OutboxEventStatus.PENDING,
      retryCount: 0,
    });

    await event.save({ session });
  }

  public static startWorker(intervalMs = 3000): void {
    if (this.workerInterval) return;

    this.workerInterval = setInterval(async () => {
      if (this.isProcessing) return;
      this.isProcessing = true;

      try {
        const pendingEvents = await OutboxEventModel.find({
          status: OutboxEventStatus.PENDING,
          retryCount: { $lt: 5 },
        })
          .sort({ createdAt: 1 })
          .limit(50);

        for (const event of pendingEvents) {
          try {
            const published = await RabbitMQPublisher.publish({
              routingKey: event.routingKey,
              payload: event.payload,
              tenantId: event.tenantId?.toString(),
            });

            if (published) {
              event.status = OutboxEventStatus.PUBLISHED;
              event.publishedAt = new Date();
              await event.save();
            } else {
              event.retryCount += 1;
              event.lastError = 'RabbitMQ broker currently offline or channel unavailable';
              await event.save();
            }
          } catch (err: any) {
            event.retryCount += 1;
            event.lastError = err.message;
            if (event.retryCount >= 5) {
              event.status = OutboxEventStatus.FAILED;
            }
            await event.save();
          }
        }
      } catch (err) {
        // Suppress outbox worker loop errors
      } finally {
        this.isProcessing = false;
      }
    }, intervalMs);

    console.log('[Outbox Worker] Transactional Outbox publisher started.');
  }

  public static stopWorker(): void {
    if (this.workerInterval) {
      clearInterval(this.workerInterval);
      this.workerInterval = null;
    }
  }
}
