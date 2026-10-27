# Jifuno — Google Play Store & Android TWA Release Runbook (`ke.jifuno.app`)

**Application Name:** Jifuno — CBC Gamified Learning  
**Launcher Name:** Jifuno  
**Package ID:** `ke.jifuno.app`  
**Primary Domain:** `jifuno.ke`  
**Target SDK / Min SDK:** `targetSdkVersion: 36` / `minSdkVersion: 24`  
**Initial Release Billing Posture:** **Option A (Companion / Free Android App — `playBilling.enabled: false`)**

---

## 1. Pre-Flight Verification Checklist

1. **Manifest & Package Consistency (`twa-manifest.json` & `public/manifest.webmanifest`)**:
   - `packageId`: `ke.jifuno.app`
   - `host`: `jifuno.ke`
   - `startUrl`: `/?source=twa`
   - `playBilling.enabled`: `false`
   - `locationDelegation.enabled`: `false`
2. **Android TWA Payment & External Link Suppression**:
   - When `isTwaEnvironment()` (`src/utils/twaDetect.ts`) is active (`?source=twa` or `android-app://` referrer):
     - M-Pesa STK push checkout and web pricing modals (`src/components/subscription/PricingUpgradeModal.tsx`, `src/components/parent/ParentDashboard.tsx`) are hidden.
     - Zero external payment steering links are rendered inside the Android app.
3. **Child Safety & Families Policy**:
   - Zero ad SDKs (`AD_ID` permission omitted).
   - Adult Parent Gate (`src/components/shared/ParentGateModal.tsx`) protects all adult settings, parent dashboard views, and data deletion controls.
   - Public web account deletion URL is live at `/delete-account` (`https://jifuno.ke/delete-account`).

---

## 2. Step-by-Step Build & Play App Signing Setup

### Step 1: Build the Signed Android App Bundle (`.aab`)
```bash
npm run twa:init
npm run twa:build
```
This produces `app-release-bundle.aab` signed with your local upload keystore (`./android.keystore`).

### Step 2: Upload `.aab` to Google Play Console (Closed Testing)
1. Sign in to [Google Play Console](https://play.google.com/console).
2. Select **Jifuno (`ke.jifuno.app`)**.
3. Navigate to **Testing -> Closed testing**, create or select your closed track, and upload `app-release-bundle.aab`.

### Step 3: Obtain the Production SHA-256 Certificate Fingerprint (`OWNER ACTION REQUIRED`)
1. In Google Play Console, navigate to **Test and release -> Setup -> App signing** (or **Setup -> App integrity -> App signing**).
2. Under **App signing key certificate**, copy the **SHA-256 certificate fingerprint** (32 uppercase hex byte pairs separated by colons, e.g. `14:6D:E9:83:...`).
   - *Important*: Copy the **App signing key certificate** (used by Google Play on user devices), not only the upload key certificate.
3. Open [`public/.well-known/assetlinks.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/public/.well-known/assetlinks.json) and replace `"TODO_SET_PLAY_STORE_SHA256_FINGERPRINT_FROM_PLAY_CONSOLE_APP_SIGNING"` with the real SHA-256 fingerprint.

### Step 4: Validate Local and Hosted Digital Asset Links
```bash
# 1. Verify local file has a real 32-byte SHA-256 fingerprint and no TODO placeholders:
npm run verify:assetlinks

# 2. Deploy to production, then verify the live HTTPS endpoint:
npm run verify:assetlinks:remote
```
Both commands exit with code `1` if the placeholder is still present or if `Content-Type: application/json` is missing.

---

## 3. Closed Testing Requirement (12 Testers for 14 Continuous Days)

For personal developer accounts, Google Play requires:
- **Minimum 12 opted-in testers** continuously for **14 consecutive days** on the Closed Testing track.
- **Recommended**: Recruit **20–25 testers** (parents, teachers, and colleagues with Android devices in Kenya) so that any individual uninstallation does not drop active opt-ins below 12.
- Provide the reviewer credentials documented in [`docs/PLAY_STORE_CHECKLIST.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/PLAY_STORE_CHECKLIST.md) under **App content -> App access**.
