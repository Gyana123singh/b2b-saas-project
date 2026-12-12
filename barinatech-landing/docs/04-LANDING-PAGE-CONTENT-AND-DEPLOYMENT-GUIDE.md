# BarinaTech — Landing Page Content, Sitemap & Deployment Guide

---

## 1. Company & Brand Profile

| Field | Official Value |
|---|---|
| **Company Name** | **BarinaTech** |
| **Primary Domain** | `https://barinatech.online` |
| **Contact Email** | `contact@barinatech.online` / `hello@barinatech.online` |
| **Phone / WhatsApp** | `+91 63703 62109` |
| **Office Address** | Niladri Vihar, Sector-5, Lane-3, Chandrashekharpur, Bhubaneswar, Odisha, India |
| **Flagship Platform** | **BusinessOS by BarinaTech** — Multi-Tenant, Multi-Industry Modular SaaS & Mobile ERP |

---

## 2. Sitemap & Multi-Page Structure

The separate landing application (`barinatech-landing/`) provides both a cohesive single-page smooth-scrolling narrative on `/` and dedicated deep-dive routes with animated page transitions:

| Route | Purpose | Primary Sections |
|---|---|---|
| `/` | Main Flagship Landing Experience | Hero + Interactive Console -> Audited Scale Strip -> 7-Industry Vertical Switcher -> Flagship Engines Bento -> Role Portals Explorer -> Enterprise Architecture -> Pricing Tiers -> Bhubaneswar HQ & Demo Request -> Footer |
| `/industries` | Full Verticals Directory | Deep breakdown of all 7 pre-built industries + Custom Industry Blueprint Builder + role & module matrices |
| `/modules` | Core Engines & No-Code Suite | Detailed walkthrough of PagarBook HRMS, Report Card Builder, Seating Planner, Timetable, Bursar Finance, Warden Ops, White-Label Studio, and Mobile Expo App |
| `/architecture` | Engineering & Security Brief | Cryptographic tenant isolation, Outbox + RabbitMQ reliability, Redis caching, Socket.IO real-time, CORS custom-domain verification, and Super Admin Control Plane |
| `/contact` | Sales, Support & Bhubaneswar HQ | Interactive project/demo intake form, direct phone `+91 63703 62109`, office address card, and SLA commitments |

---

## 3. SEO & OpenGraph Strategy

- **Title Template**: `%s | BarinaTech — Enterprise Multi-Industry SaaS & ERP (barinatech.online)`
- **Meta Description**: *"BarinaTech engineers BusinessOS — a unified multi-tenant SaaS & ERP platform for Schools, Residential Colleges, Healthcare, Real Estate, Retail POS, Hospitality, and Agencies. Based in Bhubaneswar, Odisha."*
- **Structured Data (`JSON-LD`)**: `Organization` + `SoftwareApplication` schema embedding `barinatech.online`, `+91-63703-62109`, and Bhubaneswar address (`Niladri Vihar, Sector-5, Lane-3, Chandrashekharpur, Bhubaneswar, Odisha`).

---

## 4. Running & Deploying `barinatech-landing/`

### Local Development
```bash
cd barinatech-landing
pnpm install
pnpm dev
```
Runs cleanly on `http://localhost:3001` (so it never conflicts with `apps/frontend` on `3000` or `apps/backend` on `5000`).

### Production Build
```bash
cd barinatech-landing
pnpm build
pnpm start
```

### Static / Edge Deployment (`barinatech.online`)
The landing app has zero runtime dependency on MongoDB or backend secrets, so it can be deployed independently to Vercel, Cloudflare Pages, Nginx + Node, or Docker on `barinatech.online`, while linking workspace sign-ins directly to your main BusinessOS app domain (e.g., `app.barinatech.online`).
