# BarinaTech — Smooth Scrolling, Motion Choreography & Reusable Component Spec

---

## 1. Smooth Scrolling & Page Transition Architecture

### 1.1 Smooth Scrolling (`Lenis`)
- **Provider**: `SmoothScrollProvider.tsx` initializes `lenis` (`duration: 1.15`, exponential ease-out curve `(t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))`, `smoothWheel: true`).
- **Anchor Navigation**: Clicking any navbar or footer `#section` link uses Lenis `scrollTo(target, { offset: -84 })` so sticky-header height is cleanly respected.
- **Scroll Progress HUD**: A `2px` top progress indicator uses `framer-motion` `useScroll()` + `useSpring()` to track reading depth smoothly at 60fps.
- **Accessibility Guard**: Automatically respects `prefers-reduced-motion: reduce` (disables smooth wheel interpolation and reduces motion transitions to instant opacity fades).

### 1.2 Multi-Page Route Transitions
- `src/app/template.tsx` wraps every Next.js App Router page (`/`, `/industries`, `/modules`, `/architecture`, `/contact`) in a lightweight `motion.div` entry transition (`opacity: 0 -> 1`, `y: 12 -> 0`, `duration: 0.35s`, `ease: [0.22, 1, 0.36, 1]`).

---

## 2. Motion Choreography Specification

| Primitive | File | Behavior & Physics |
|---|---|---|
| `Reveal` | `MotionPrimitives.tsx` | Viewport-triggered reveal (`once: true, amount: 0.18`), customizable `direction` (`up`, `down`, `left`, `right`), `delay`, and smooth cubic-bezier `[0.22, 1, 0.36, 1]`. |
| `StaggerGrid` / `StaggerItem` | `MotionPrimitives.tsx` | Orchestrates bento cards and metric grids with `staggerChildren: 0.07` for crisp sequential entrance. |
| `AnimatedCounter` | `MotionPrimitives.tsx` | Intersection-aware numeric count-up (`124` Web Pages, `178` Mobile Files, `34` Roles, `7+1` Industries) with suffix formatting. |
| `MagneticButton` | `MotionPrimitives.tsx` | Subtle pointer-tracking micro-attraction (`±6px`) on primary hero CTAs, resetting smoothly on pointer leave. |
| `ParallaxLayer` | `MotionPrimitives.tsx` | `useScroll` + `useTransform` subtle vertical depth offset on ambient orbs and hero product console. |
| `Shared Pill Indicator` | `IndustryShowcase.tsx`, `RolePortalsShowcase.tsx` | `motion.span` with `layoutId` animates active tab backgrounds fluidly between industry verticals and portal tabs. |

---

## 3. Reusable Component Inventory (`barinatech-landing/src/components/`)

### Core UI Primitives (`ui/`)
1. **`SectionHeader.tsx`**: Standardized eyebrow pill, gradient-accented H2 title, and lead paragraph with left/center alignment props.
2. **`GlassCard.tsx`**: Reusable surface card with hairline border, optional hover spotlight glow, and customizable accent color border.
3. **`Badge.tsx`**: Semantic pill badges (`indigo`, `emerald`, `cyan`, `amber`, `slate`) with optional pulsing live dot.

### Navigation & Layout (`layout/`)
4. **`SmoothScrollProvider.tsx`**: Lenis smooth scroll context + `scrollToSection` helper + top scroll progress bar.
5. **`Navbar.tsx`**: Sticky translucent glass navigation bar with BarinaTech monogram logo, route & section links, phone quick-action (`+91 63703 62109`), and primary "Book Demo" CTA + mobile drawer.
6. **`Footer.tsx`**: 4-column enterprise footer displaying BarinaTech Bhubaneswar office address, domain `barinatech.online`, phone, product links, industry links, and smooth back-to-top trigger.

### Feature & Product Sections (`sections/`)
7. **`HeroSection.tsx`**: Split/centered high-impact hero with interactive **Live BusinessOS Preview Console** allowing visitors to switch views right in the hero (Executive Cockpit, School/College ERP, PagarBook Payroll, POS Terminal).
8. **`MetricsStrip.tsx`**: Animated capability strip grounded in audited codebase facts (`124+` Web Routes, `178` Mobile Files, `34` RBAC Roles, `14` No-Code Field Types, `7` Industry Verticals).
9. **`IndustryShowcase.tsx`**: Interactive 7-vertical selector (`School OS`, `Residential College`, `Healthcare`, `Real Estate`, `Retail & POS`, `Restaurant & KDS`, `Service Agency`) rendering live capability checklists, role tags, demo tenant metadata, and an interactive preview card styled in each vertical's accent color.
10. **`FlagshipModulesBento.tsx`**: Asymmetric Bento Grid spotlighting the 6 deep operational engines:
    - PagarBook HRMS, Biometric Attendance & Payroll
    - Examination, Seating Planner & WYSIWYG Report Card Builder
    - Timetable & Automated Substitute Engine
    - Bursar Finance, Fee Ledgers & Reconciliation
    - Residential College Warden, Hostel, Mess & QR Gate Pass
    - White-Label Custom Domain Studio & Super Admin Control Plane
11. **`RolePortalsShowcase.tsx`**: Interactive tab switcher exploring the dedicated external & internal portals (Teacher, Parent, Student, Warden, Patient, Client, Guest/Customer).
12. **`ArchitectureSection.tsx`**: Technical deep-dive cards + live data-flow diagram showing Next.js 15 + Expo SDK 58 -> Express Modular Monolith -> Cryptographic Tenant Isolation -> MongoDB / Redis / RabbitMQ Outbox / Socket.IO.
13. **`PricingSection.tsx`**: Interactive Monthly / Annual billing toggle displaying **Starter (`$49/mo`)**, **Growth (`$149/mo`)**, and **Enterprise White-Label (`$399/mo`)** plus custom India/Odisha institutional deployment CTA.
14. **`ContactAndLocationSection.tsx`**: Complete BarinaTech HQ contact hub (`Niladri Vihar, Sector-5, Lane-3, Chandrashekharpur, Bhubaneswar, Odisha`), direct click-to-call `+91 63703 62109`, `barinatech.online`, and an interactive validated consultation/demo request form.
