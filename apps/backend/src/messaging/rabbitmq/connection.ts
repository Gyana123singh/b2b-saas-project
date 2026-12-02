import amqp from 'amqplib';
import { env } from '../../config/env';

export class RabbitMQConnection {
  private static instance: RabbitMQConnection;
  private connection: any = null;
  private channel: any = null;
  private isConnecting = false;

  public static readonly EXCHANGE_NAME = 'businessos.events';
  public static readonly EXCHANGE_TYPE = 'topic';

  private constructor() {}

  public static getInstance(): RabbitMQConnection {
    if (!RabbitMQConnection.instance) {
      RabbitMQConnection.instance = new RabbitMQConnection();
    }
    return RabbitMQConnection.instance;
  }

  public async connect(): Promise<any | null> {
    if (this.channel) return this.channel;
    if (this.isConnecting) return null;

    this.isConnecting = true;
    try {
      this.connection = await amqp.connect(env.RABBITMQ_URL);
      if (this.connection) {
        this.channel = await this.connection.createChannel();

        // Assert main durable topic exchange
        if (this.channel) {
          await this.channel.assertExchange(
            RabbitMQConnection.EXCHANGE_NAME,
            RabbitMQConnection.EXCHANGE_TYPE,
            { durable: true }
          );
        }

        console.log('[RabbitMQ] Connected and main exchange asserted.');

        this.connection.on('error', (err: any) => {
          console.error('[RabbitMQ] Connection error:', err.message);
          this.reconnect();
        });

        this.connection.on('close', () => {
          console.warn('[RabbitMQ] Connection closed. Reconnecting...');
          this.reconnect();
        });
      }

      return this.channel;
    } catch (err: any) {
      console.warn(
        '[RabbitMQ] Connection notice: RabbitMQ not reachable yet. Events will be queued in outbox for polling when available.'
      );
      return null;
    } finally {
      this.isConnecting = false;
    }
  }

  private reconnect(): void {
    this.channel = null;
    this.connection = null;
    setTimeout(() => {
      this.connect();
    }, 5000);
  }

  public getChannel(): any | null {
    return this.channel;
  }

  public async close(): Promise<void> {
    try {
      if (this.channel) await this.channel.close();
      if (this.connection) await this.connection.close();
      console.log('[RabbitMQ] Connection cleanly closed.');
    } catch (err) {
      // Ignored on teardown
    }
  }
}

export const rabbitMQConnection = RabbitMQConnection.getInstance();
