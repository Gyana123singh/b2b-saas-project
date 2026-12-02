import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './database/connection';
import { rabbitMQConnection } from './messaging/rabbitmq/connection';
import { OutboxService } from './messaging/rabbitmq/outbox.service';
import { TimetableReminderService } from './modules/timetable/timetable-reminder.service';
import { socketServer } from './realtime/socket.server';
import { redisService } from './cache/redis.service';

async function bootstrap() {
  console.log('====================================================');
  console.log('🚀 BUSINESSOS MODULAR MONOLITH BACKEND INITIALIZING');
  console.log('====================================================');

  // 1. Connect MongoDB & Seed Super Admin from .env
  await connectDatabase();
  const { AuthService } = await import('./modules/auth/auth.service');
  await AuthService.ensureSuperAdminSeeded();

  // 2. Connect RabbitMQ & start Outbox + Timetable Reminder Workers
  await rabbitMQConnection.connect();
  OutboxService.startWorker();
  TimetableReminderService.startWorker();

  // 3. Create Express App & HTTP Server
  const app = createApp();
  const server = http.createServer(app);

  // 4. Initialize Socket.IO Real-time Engine
  socketServer.init(server);

  // 5. Start Listening
  server.listen(env.PORT, () => {
    console.log(`[Server] BusinessOS API Server running on port ${env.PORT}`);
    console.log(`[Server] Environment: ${env.NODE_ENV}`);
    console.log(`[Server] Health Endpoint: http://localhost:${env.PORT}${env.API_PREFIX}/health`);
  });

  // 6. Graceful Shutdown
  const gracefulShutdown = async (signal: string) => {
    console.log(`\n[Server] Received ${signal}. Starting graceful shutdown...`);

    OutboxService.stopWorker();
    TimetableReminderService.stopWorker();

    server.close(async () => {
      console.log('[Server] HTTP server closed.');
      await rabbitMQConnection.close();
      await disconnectDatabase();
      const redisClient = redisService.getClient();
      if (redisClient) {
        await redisClient.quit().catch(() => {});
      }
      console.log('[Server] Graceful shutdown completed. Exiting process.');
      process.exit(0);
    });

    // Force close after 10s if hung
    setTimeout(() => {
      console.error('[Server] Forcefully shutting down due to timeout.');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Error] Failed to start BusinessOS server:', err);
  process.exit(1);
});
