import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { TenantMembershipModel } from '../database/models/tenant-membership.model';
import { TenantModel } from '../database/models/tenant.model';
import { AuthenticatedUserPayload } from '../common/guards/auth.guard';

export class SocketServer {
  private static instance: SocketServer;
  private io: SocketIOServer | null = null;

  private constructor() {}

  public static getInstance(): SocketServer {
    if (!SocketServer.instance) {
      SocketServer.instance = new SocketServer();
    }
    return SocketServer.instance;
  }

  public init(httpServer: HttpServer): SocketIOServer {
    const allowedOrigins = [env.CLIENT_URL, env.SUPER_ADMIN_URL].map((u) => {
      try {
        return new URL(u).origin;
      } catch {
        return u;
      }
    });

    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: async (requestOrigin, callback) => {
          if (!requestOrigin) return callback(null, true);
          if (allowedOrigins.includes(requestOrigin)) return callback(null, true);
          try {
            const host = new URL(requestOrigin).hostname.toLowerCase();
            if (env.NODE_ENV !== 'production' && (host === 'localhost' || host === '127.0.0.1')) {
              return callback(null, true);
            }
            const verifiedTenant = await TenantModel.exists({
              customDomain: host,
              'branding.domainVerified': true,
            });
            if (verifiedTenant) return callback(null, true);
          } catch {
            // reject invalid origin
          }
          return callback(new Error(`Socket origin ${requestOrigin} not permitted`), false);
        },
        credentials: true,
      },
      path: '/socket.io',
    });

    // Authentication & Tenant Verification Middleware
    this.io.use(async (socket: Socket, next) => {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      try {
        const decoded = jwt.verify(token, env.JWT_SECRET) as AuthenticatedUserPayload;
        socket.data.user = decoded;

        const tenantId = (socket.handshake.query?.tenantId as string) || (socket.handshake.auth?.tenantId as string);
        if (tenantId) {
          // Verify user actually belongs to this tenant
          const membership = await TenantMembershipModel.findOne({
            tenantId,
            userId: decoded.userId,
            isActive: true,
          });

          if (!membership && !decoded.isPlatformAdmin) {
            return next(new Error('Unauthorized tenant room access'));
          }

          socket.data.tenantId = tenantId;
          socket.data.role = membership?.role;
        }

        next();
      } catch (err: any) {
        next(new Error('Invalid or expired socket token'));
      }
    });

    this.io.on('connection', (socket: Socket) => {
      const user = socket.data.user as AuthenticatedUserPayload;
      const tenantId = socket.data.tenantId as string | undefined;

      // Automatically join user personal channel
      socket.join(`user:${user.userId}`);

      // Join platform Super Admin broadcast channel for live lead/ops telemetry
      if (user.isPlatformAdmin) {
        socket.join('platform:super-admin');
      }

      // If tenant context exists, join isolated tenant room
      if (tenantId) {
        socket.join(`tenant:${tenantId}`);
        socket.join(`tenant:${tenantId}:user:${user.userId}`);
        if (socket.data.role) {
          socket.join(`tenant:${tenantId}:role:${socket.data.role}`);
        }
        console.log(`[Socket.IO] User ${user.email} joined tenant:${tenantId}`);
      }

      socket.on('disconnect', () => {
        // Handled gracefully
      });
    });

    console.log('[Socket.IO] Real-time engine initialized.');
    return this.io;
  }

  public emitToTenant(tenantId: string, event: string, data: any): void {
    if (!this.io) return;
    this.io.to(`tenant:${tenantId}`).emit(event, data);
  }

  public emitToUser(userId: string, event: string, data: any): void {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit(event, data);
  }

  public emitToTenantRole(tenantId: string, role: string, event: string, data: any): void {
    if (!this.io) return;
    this.io.to(`tenant:${tenantId}:role:${role}`).emit(event, data);
  }

  public emitToSuperAdmin(event: string, data: any): void {
    if (!this.io) return;
    this.io.to('platform:super-admin').emit(event, data);
  }

  public getConnectedCount(): number {
    return this.io ? this.io.engine.clientsCount : 0;
  }
}

export const socketServer = SocketServer.getInstance();
