# Jifuno Android TWA Packaging & Google Play Release Guide

This document provides complete, step-by-step instructions for building, testing, verifying, and publishing the **Jifuno** Android application (`ke.jifuno.app`) as a Trusted Web Activity (TWA) to the Google Play Store using `@bubblewrap/cli`.

---

## 1. Architecture Overview

Jifuno uses Google's official **Trusted Web Activity (TWA)** architecture:
- **Core Technology**: Chromium Custom Tabs running the verified Jifuno Progressive Web App (`https://jifuno.ke`).
- **Package Identifier**: `ke.jifuno.app`
- **Target SDK**: Android 16 (API Level 36)
- **Minimum SDK**: Android 7.0 Nougat (API Level 24) — covers 96%+ of active Android devices in Kenya.
- **Verification**: Digital Asset Links (`https://jifuno.ke/.well-known/assetlinks.json`) removes the browser address bar for full-screen native immersion.
- **Child Safety Compliance**: 100% ad-free, zero third-party behavioral trackers, location delegation disabled, and protected by an adult Parent Gate.

---

## 2. Prerequisites & Development Environment

Ensure the following tools are installed on your build machine:

1. **Node.js**: v18+ or v20+ LTS
2. **Java Development Kit (JDK)**: OpenJDK 17 or 21 (verify with `java -version`)
3. **Android SDK Command-Line Tools**:
   - `ANDROID_HOME` or `ANDROID_SDK_ROOT` environment variable configured.
   - Platform: `platforms;android-36`
   - Build tools: `build-tools;34.0.0` or higher
4. **Bubblewrap CLI** (Google's official tool for TWAs):
   ```bash
   npm install -g @bubblewrap/cli
   ```
   Or run via npx:
   ```bash
   npx @bubblewrap/cli --version
   ```

---

## 3. Keystore Generation & Security

> [!CAUTION]
> Never commit `android.keystore` or private passwords into Git. Store the keystore and credentials securely in a password vault or encrypted CI/CD secrets.

### Step 3.1: Generate the Release Keystore
Run the following `keytool` command to generate an RSA 2048-bit signing key valid for 25+ years (10,000 days):

```bash
keytool -genkey -v \
  -keystore android.keystore \
  -alias android \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -dname "CN=Jifuno, OU=Engineering, O=Jifuno Kenya, L=Nairobi, ST=Nairobi, C=KE"
```

### Step 3.2: Extract SHA-256 Certificate Fingerprint
Extract the SHA-256 certificate fingerprint required for Digital Asset Links:

```bash
keytool -list -v -keystore android.keystore -alias android
```

Look for the line:
```
Certificate fingerprints:
  SHA256: 14:6D:E9:...:XX
```

---

## 4. Digital Asset Links Configuration

Digital Asset Links establish bi-directional trust between the domain (`jifuno.ke`) and the Android application package (`ke.jifuno.app`).

### Step 4.1: Update `public/.well-known/assetlinks.json`
Add the extracted SHA-256 fingerprint(s) to `public/.well-known/assetlinks.json`:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "ke.jifuno.app",
      "sha256_cert_fingerprints": [
        "14:6D:E9:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX:XX"
      ]
    }
  }
]
```

> [!NOTE]
> Once you upload the first `.aab` to Google Play Console, Google Play App Signing will generate an additional **App Signing Certificate** SHA-256 fingerprint. You must append that fingerprint to `sha256_cert_fingerprints` so both your local build and Play Store installs verify correctly.

### Step 4.2: Verify Remote Asset Links
Test that the asset links file is publicly accessible with the required `application/json` Content-Type:

```bash
curl -I https://jifuno.ke/.well-known/assetlinks.json
```

Verify using Google's Digital Asset Links API:
```bash
curl "https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://jifuno.ke&relation=delegate_permission/common.handle_all_urls"
```

---

## 5. Building the Android App Bundle (AAB)

### Step 5.1: Validate Manifest and Asset Links
Run the automated readiness test suite:
```bash
npm run test:prompt7
```

### Step 5.2: Build with Bubblewrap
The repository already contains the pre-configured [`twa-manifest.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/twa-manifest.json).

To generate the Android project and build the release `.aab` bundle:
```bash
npx @bubblewrap/cli build
```

When prompted:
1. Provide the path to `android.keystore`.
2. Enter the keystore password and key password.
3. Bubblewrap will generate `app-release-bundle.aab`.

---

## 6. Testing on Device or Emulator

### Step 6.1: Install via Bubblewrap
Connect an Android device with USB debugging enabled, then run:
```bash
npx @bubblewrap/cli install
```

### Step 6.2: Verifying TWA Full-Screen Immersion
1. Launch **Jifuno** from the Android app drawer.
2. Observe the initial launch:
   - **Successful Verification**: The app launches directly into full-screen without a top URL address bar.
   - **Verification Failure**: A Chrome URL address bar appears at the top. If this happens, verify:
     - The device has an active internet connection to download `assetlinks.json`.
     - The SHA-256 fingerprint in `assetlinks.json` matches the signature of the installed APK.
     - `https://jifuno.ke/.well-known/assetlinks.json` returns HTTP 200 with `Content-Type: application/json`.

---

## 7. Google Play Store Submission Workflow

### Step 7.1: Google Play Console Store Listing
- **Application Name**: `Jifuno — CBC Gamified Learning` (30 characters)
- **Short Description**: `Fun CBC curriculum quests, games, and Socratic math & science learning for kids.` (80 characters)
- **Graphic Assets**:
  - App Icon: `public/icon-512.png` (512x512 PNG, 32-bit with alpha, max 1MB)
  - Feature Graphic: `public/store-assets/feature-graphic.png` (1024x500 PNG)
  - Phone Screenshots: `public/store-assets/screenshot-1.png` through `screenshot-4.png` (1080x1920 PNG)

### Step 7.2: Target Audience & Families Policy
- **Target Age Groups**: `Ages 6–8` and `Ages 9–12`
- **Category**: Education
- **Content Rating**: Everyone (IARC Questionnaire: 0 violence, 0 profanity, 0 user chat)
- **Ads**: Declare **"No, my app does not contain ads"**.
- **Location & Permissions**: No background location, camera, or microphone permissions.

### Step 7.3: Data Safety Declarations
- **Personal Info**: Nickname only (optional, for learner display), Parent email (for authentication).
- **Financial Info**: Handled strictly via Google Play Billing in TWA (M-Pesa hidden in TWA shell).
- **Location**: Optional approximate county for curriculum contextualization.
- **Data Deletion URL**: `https://jifuno.ke/delete-account`

### Step 7.4: 14-Day Closed Testing Requirement
Google requires all personal developer accounts to run a closed test with at least **12 testers** who remain opted-in for **14 continuous days**:
1. In Play Console: *Release > Testing > Closed testing*.
2. Create track and upload `app-release-bundle.aab`.
3. Add 20–25 email addresses (parents, teachers, testing devices).
4. Send opt-in web link (`https://play.google.com/apps/testing/ke.jifuno.app`).
5. Maintain active test engagement across the 14-day window.
6. Apply for production track rollout upon completion.

---

## 8. Summary Checklist

- [x] Canonical domain configured: `https://jifuno.ke`
- [x] Package ID canonical: `ke.jifuno.app`
- [x] Target SDK: API 36 (Android 16), Min SDK: API 24
- [x] Web manifest linked and valid with portrait orientation
- [x] All 8 icons, feature graphics, and screenshots present and verified
- [x] Service worker offline caching active for app shell & icons
- [x] In-app and web `/delete-account` child data deletion paths accessible
- [x] M-Pesa hidden inside Android TWA shell to comply with Play Billing policy
- [x] Automated test suite passing (`npm run test:prompt7`)
