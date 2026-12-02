# BusinessOS: Multi-Business Modular SaaS Platform

> **Product Positioning:** One Platform. Every Business. Configured Your Way.  
> **Tech Stack:** Next.js 15 + TypeScript, Node.js + TypeScript, MongoDB, RabbitMQ, Redis, Socket.IO.

---

## 🏛 System Architecture & Principles

BusinessOS is an all-in-one, multi-business SaaS management platform designed to support different industries through a single unified codebase. Instead of building isolated applications for real estate, retail, healthcare, education, restaurants, and agencies, BusinessOS provides a centralized platform with configurable industry-specific functionality.

### Core Architectural Invariants:
1. **Tenant Data Isolation**: No client query is ever trusted to declare its own `tenantId`. Tenant context is cryptographically derived from the authenticated identity and verified against active memberships.
2. **Mongoose Query Plugin**: All tenant-scoped collections automatically apply `{ tenantId }` filters on every query.
3. **No-Code Customization Engine**: Tenants extend schemas with 14 supported custom field types, dynamic forms, and custom workflows without server-side code execution.
4. **Transactional Outbox Pattern**: Critical business events (invoices, invitations, lead captures) are atomically saved to MongoDB and drained to RabbitMQ queues by a background daemon.
5. **Separation of Concerns**: Platform Super Admin functionality is completely isolated from Tenant Admin workspaces.

---

## 🚀 Repository Structure

```
saas-project/
├── apps/
│   ├── backend/                      # Node.js + TypeScript Modular Monolith
│   │   ├── src/
│   │   │   ├── config/               # Zod-validated environment config
│   │   │   ├── database/             # Mongoose connection, models, tenant isolation plugin
│   │   │   ├── common/               # Guards (Auth, RBAC, SuperAdmin), Error handling, TenantContext
│   │   │   ├── cache/                # Redis client, tenant key namespacing, distributed locks
│   │   │   ├── messaging/            # RabbitMQ topic exchange & Transactional Outbox daemon
│   │   │   ├── realtime/             # Socket.IO authenticated tenant rooms
│   │   │   ├── modules/
│   │   │   │   ├── auth/             # Registration (atomic tenant creation), login, tokens
│   │   │   │   ├── tenants/          # Profile, branches, employee invitations, custom fields
│   │   │   │   └── super-admin/      # Platform cockpit, tenant suspension, cluster health
│   │   │   ├── app.ts                # Express application factory
│   │   │   └── server.ts             # Server bootstrap & graceful shutdown
│   │
│   └── frontend/                     # Next.js 15 App Router + Tailwind CSS
│       ├── src/
│       │   ├── app/
│       │   │   ├── (public)/         # Landing page, /login, /register, /pricing
│       │   │   ├── (tenant)/         # /dashboard, /crm, /customization, /settings
│       │   │   └── (super-admin)/    # /super-admin/dashboard, /super-admin/tenants
│       │   ├── lib/                  # Axios apiClient (auto-injects auth & tenant context)
│       │   ├── store/                # Zustand multi-tenant auth store
│       │   └── hooks/                # useSocket real-time connection hook
│
├── packages/
│   └── shared/                       # Shared TypeScript enums, types, and Zod schemas
│       ├── src/enums.ts              # Roles, Industries, Plans, FieldTypes, Triggers
│       ├── src/types.ts              # IUser, ITenant, ITenantMembership, IPermission
│       └── src/schemas.ts            # Zod validation schemas
│
└── pnpm-workspace.yaml
```

---

## 🛠 Quick Start Guide

### 1. Configure Environment Variables
Copy `.env.example` to `.env` (if not already present) and configure `MONGODB_URI` (for example, MongoDB Atlas or a local MongoDB instance). Redis and RabbitMQ are optional in `development` mode—if they are not running locally, the backend runs in degraded mode for caching and queues.

### 2. Install Dependencies & Build Shared Package
```bash
pnpm install
pnpm build:shared
```

### 3. Run Development Servers
In separate terminals:

**Backend API & Real-time Server:**
```bash
pnpm --filter @businessos/backend dev
```
Runs at `http://localhost:5000` (Health check at `http://localhost:5000/api/v1/health`).

**Frontend Web Application:**
```bash
pnpm --filter @businessos/frontend dev
```
Runs at `http://localhost:3000`.

---

## 🛡 API Endpoints Summary

### Authentication (`/api/v1/auth`)
- `POST /register`: Registers owner, generates business tenant workspace, default HQ branch, and owner membership atomically.
- `POST /login`: Validates credentials, issues JWT access + refresh tokens, returns all available tenant memberships.
- `POST /refresh`: Rotates refresh token.
- `GET /me`: Returns authenticated user session and active business context.

### Tenant Workspace (`/api/v1/tenants`) - *Requires Tenant Context*
- `GET /profile`: Tenant profile and configuration.
- `PATCH /profile`: Updates company information.
- `GET /branches` & `POST /branches`: Branch management.
- `GET /members` & `POST /members/invite`: Invites employee with branch and role permissions.
- `GET /custom-fields` & `POST /custom-fields`: Dynamic schema builder.

### Super Admin Control Plane (`/api/v1/super-admin`) - *Strict Super Admin Only*
- `GET /dashboard`: Platform metrics, revenue run-rate, industry breakdown, infrastructure health.
- `GET /tenants`: Tenant directory with search and pagination.
- `PATCH /tenants/:tenantId/status`: Suspends or reactivates business tenants.
