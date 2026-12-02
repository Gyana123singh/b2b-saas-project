import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),
  API_PREFIX: z.string().default('/api/v1'),
  CLIENT_URL: z.string().default('http://localhost:3000'),
  SUPER_ADMIN_URL: z.string().default('http://localhost:3000/super-admin'),

  // JWT
  JWT_SECRET: z.string().default('businessos-dev-super-secure-jwt-secret-key-change-in-production-min-32-chars'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_SECRET: z.string().default('businessos-dev-refresh-secret-key-change-in-production-min-32-chars'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),
  PASSWORD_SALT_ROUNDS: z.coerce.number().default(12),

  // MongoDB
  MONGODB_URI: z.string().default('mongodb://localhost:27017/businessos'),
  MONGODB_DEBUG: z.string().transform((v) => v === 'true').default('false'),

  // Redis
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional().default(''),
  REDIS_DB: z.coerce.number().default(0),
  REDIS_KEY_PREFIX: z.string().default('businessos:'),

  // RabbitMQ
  RABBITMQ_URL: z.string().default('amqp://guest:guest@localhost:5672'),
  RABBITMQ_RETRY_LIMIT: z.coerce.number().default(3),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(1000),

  // Super Admin Seeded Credentials
  SUPER_ADMIN_EMAIL: z.string().email().default('superadmin@businessos.io'),
  SUPER_ADMIN_PASSWORD: z.string().min(6).default('SuperAdmin@2026!'),
  SUPER_ADMIN_NAME: z.string().min(2).default('Super Administrator'),
});

export const env = EnvSchema.parse(process.env);
