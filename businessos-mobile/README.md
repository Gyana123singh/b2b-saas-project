# BusinessOS Mobile (`businessos-mobile`)

**Tagline:** *One Platform. Every Business. Configured Your Way.*  
**Version:** `1.0.0` | **Framework:** React Native + Expo SDK 58 + Expo Router + TypeScript

BusinessOS Mobile is a standalone, pure React Native enterprise SaaS mobile application supporting **6 complete industry verticals**, **33 industry roles + `SUPER_ADMIN`**, the **19-module Super Admin Control Plane**, and a live **White-Label Branding & Custom Domain Studio** using local persisted state (`Zustand` + `AsyncStorage` + `Expo SecureStore` demo session marker) and local simulated operations.

> **Important Scope Notice:** All mobile actions, white-label domain DNS checks, analytics, POS checkouts, escrow settlements, GPS telemetry, e-prescriptions, AI co-pilot outputs, and billing flows inside `businessos-mobile` run **standalone locally on-device** with mock repositories (zero external network/backend dependency required to run the mobile app). Companion White-Label Branding & Custom Domain schema, backend endpoints, and Web Studio UI are also available in `packages/shared`, `apps/backend`, and `apps/frontend`.

---

## Technology Stack

- **Framework:** React Native `0.88.1` + Expo `~58.1.0`
- **Routing:** `expo-router ~58.0.33` (Typed file-based route groups: `(auth)`, `(super-admin)`, `(tenant)`, `(portals)`)
- **Language:** Strict TypeScript (`~6.0.3`)
- **State Management:** Zustand (`auth`, `platform`, `education`, `verticals`, `theme`, `ui`) + `AsyncStorage` persistence + `expo-secure-store` demo marker
- **Forms & Validation:** `react-hook-form` + `@hookform/resolvers/zod` + `zod` v4
- **Lists & Visualizations:** `@shopify/flash-list` v2 + custom responsive `react-native-svg` charts (`AreaSparkChart`, `BarVelocityChart`, `DonutBreakdownChart`)
- **UI & Native Modules:** `lucide-react-native`, `react-native-reanimated`, `react-native-gesture-handler`, `react-native-safe-area-context`, `expo-image`, `expo-image-picker`, `expo-document-picker`, `@react-native-community/datetimepicker`, `expo-haptics`

---

## Quick Start (Expo Go & Local Dev)

```bash
cd businessos-mobile
npm install
npx expo start
```

- Scan the QR code using **Expo Go** on Android or iOS, or press `a` (Android Emulator) / `i` (iOS Simulator on macOS).
- Zero backend servers, databases, or `.env` secrets are required.
- On the Login screen, enter any demo email or tap **Choose Demo Account (34 Roles)** to sign into any industry persona immediately, or use the top header **Industry / Role / Tenant / Branch** pills anytime without logging out.

---

## Expo Go vs Development Build Notes

- **Expo SDK Alignment:** This project targets **Expo SDK 58 (`~58.1.0`) / React Native `0.88.1`**. Ensure **Expo Go** on Android/iOS matches SDK 58; if the Play Store / App Store version of Expo Go targets an older SDK, use a native Development Build (`npx expo run:android` / `npx expo run:ios`) or press `w` for Web preview.
- **Works cleanly in Expo Go:** Navigation, White-Label Branding & Custom Domain live theming (`/(tenant)/branding`), Zustand persistence, React Hook Form + Zod validation, Reanimated spring interactions, FlashList virtualization, SVG charts, Image Picker, Document Picker, DateTimePicker, Haptics, and SecureStore.
- **Standalone / Development Build:** Needed if building custom native binaries or distribution archives (`.apk` / `.aab` / `.ipa`) via EAS Build (`eas build --platform android` or `--platform ios`).

---

## Building for Android & iOS

### Type-Check & Lint

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

### Android & iOS Production Builds (EAS)

```bash
# Development build for physical Android/iOS testing
npx expo run:android
npx expo run:ios

# Cloud production binaries via EAS CLI
npm install -g eas-cli
eas build --platform android
eas build --platform ios
```

---

## Industry Color Tokens & Architecture

| Workspace | Primary Accent | Route Group |
|---|---|---|
| Education & Coaching | `#4F46E5` | `/(tenant)/education/*` |
| Healthcare & Clinics | `#0284C7` | `/(tenant)/healthcare/*` |
| Real Estate | `#059669` | `/(tenant)/real-estate/*` |
| Retail & Wholesale | `#2563EB` | `/(tenant)/retail/*` |
| Restaurant & Hotel | `#D97706` | `/(tenant)/restaurant/*` |
| Digital & Service Agency | `#7C3AED` | `/(tenant)/agency/*` |
| Platform Super Admin | `#0F172A` | `/(super-admin)/*` |

Complete module and 34-role coverage is documented in [FEATURE_COVERAGE.md](./FEATURE_COVERAGE.md).
