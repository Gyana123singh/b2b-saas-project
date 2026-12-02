import { rabbitMQConnection, RabbitMQConnection } from './connection';

export interface PublishEventOptions {
  routingKey: string;
  payload: Record<string, any>;
  tenantId?: string;
  correlationId?: string;
}

export class RabbitMQPublisher {
  public static async publish(options: PublishEventOptions): Promise<boolean> {
    const channel = rabbitMQConnection.getChannel() || (await rabbitMQConnection.connect());
    if (!channel) {
      return false;
    }

    const messageBuffer = Buffer.from(
      JSON.stringify({
        ...options.payload,
        _metadata: {
          tenantId: options.tenantId,
          timestamp: new Date().toISOString(),
          correlationId: options.correlationId || Math.random().toString(36).substring(2),
        },
      })
    );

    return channel.publish(
      RabbitMQConnection.EXCHANGE_NAME,
      options.routingKey,
      messageBuffer,
      {
        persistent: true,
        contentType: 'application/json',
        headers: {
          tenantId: options.tenantId,
        },
      }
    );
  }
}
