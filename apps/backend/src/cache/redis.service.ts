import Redis from 'ioredis';
import { env } from '../config/env';

export class RedisService {
  private static instance: RedisService;
  private client: Redis | null = null;
  private isConnected = false;

  private constructor() {
    this.init();
  }

  public static getInstance(): RedisService {
    if (!RedisService.instance) {
      RedisService.instance = new RedisService();
    }
    return RedisService.instance;
  }

  private init(): void {
    try {
      this.client = new Redis({
        host: env.REDIS_HOST,
        port: env.REDIS_PORT,
        password: env.REDIS_PASSWORD || undefined,
        db: env.REDIS_DB,
        keyPrefix: env.REDIS_KEY_PREFIX,
        retryStrategy: (times) => {
          if (times > 5 && env.NODE_ENV !== 'production') {
            console.warn('[Redis] Max retries reached in development mode. Redis features will be bypassed.');
            return null;
          }
          return Math.min(times * 200, 3000);
        },
        lazyConnect: true,
      });

      this.client.connect().then(() => {
        this.isConnected = true;
        console.log('[Redis] Connected successfully.');
      }).catch((err) => {
        console.warn('[Redis] Connection warning (running in degraded mode if Redis is offline):', err.message);
      });

      this.client.on('error', (err) => {
        this.isConnected = false;
        // Suppress flooding console during local dev without running Redis
        if (env.NODE_ENV === 'production') {
          console.error('[Redis] Runtime error:', err);
        }
      });
    } catch (err: any) {
      console.warn('[Redis] Initialization skipped:', err.message);
    }
  }

  public getClient(): Redis | null {
    return this.client;
  }

  public buildTenantKey(tenantId: string, subKey: string): string {
    return `tenant:${tenantId}:${subKey}`;
  }

  public async get<T>(key: string): Promise<T | null> {
    if (!this.client || !this.isConnected) return null;
    try {
      const data = await this.client.get(key);
      return data ? JSON.parse(data) : null;
    } catch (err) {
      return null;
    }
  }

  public async set(key: string, value: any, ttlSeconds?: number): Promise<boolean> {
    if (!this.client || !this.isConnected) return false;
    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds) {
        await this.client.set(key, serialized, 'EX', ttlSeconds);
      } else {
        await this.client.set(key, serialized);
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  public async del(key: string): Promise<boolean> {
    if (!this.client || !this.isConnected) return false;
    try {
      await this.client.del(key);
      return true;
    } catch (err) {
      return false;
    }
  }

  public async acquireLock(lockKey: string, ttlSeconds = 10): Promise<string | null> {
    if (!this.client || !this.isConnected) return 'fallback-lock-token';
    const token = Math.random().toString(36).substring(2);
    const result = await this.client.set(`lock:${lockKey}`, token, 'EX', ttlSeconds, 'NX');
    return result === 'OK' ? token : null;
  }

  public async releaseLock(lockKey: string, token: string): Promise<boolean> {
    if (!this.client || !this.isConnected) return true;
    const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;
    const res = await this.client.eval(luaScript, 1, `lock:${lockKey}`, token);
    return res === 1;
  }
}

export const redisService = RedisService.getInstance();
