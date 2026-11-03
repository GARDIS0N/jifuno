# ApexMotion AI: Higgsfield Edition Studio

A high-performance, responsive generative video studio inspired by **Higgsfield AI** and `wide-trace/open-higgsfield`, built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and server-side **Provider Adapters** supporting live diffusion video generation on Hugging Face ZeroGPU (`cerspense/zeroscope_v2_576w`), Alibaba Wan 2.1 Video, Hugging Face Router endpoints, and an offline Zero-Budget Demo Provider.

Designed for zero-budget development (KSh 0) with strict safeguards preventing unexpected paid subscriptions or billing triggers.

---

## 🚀 Higgsfield Edition Features

- **Unified Floating Composer**:
  - Mode switcher: `🎬 Text to Video` and `🖼️ Image to Video` (I2V start frame upload).
  - Quick model selector dropdown with dynamic badge indicators (`ZeroScope v2`, `Wan 2.1`, `AnimateDiff`, `Higgsfield Demo`).
  - Inline aspect ratio chips (`16:9`, `9:16`, `1:1`) and duration selector (`10s Storyboard`, `4s Single Shot`).
  - **✨ Magic Enhance**: Intelligently enriches prompts with cinematic lighting, camera movement, and detail tokens.
  - **⚙️ Advanced Tuning**: Custom seed, inference steps, and negative prompt guards (Quality, Realism, Motion).
- **Interactive Studio Gallery & Run Feed**:
  - Real-time active generation cards with animated glowing borders, scene progress indicators, and cancelable polling.
  - Video feed with auto-loop on hover, verified ZeroGPU AI badges vs. Demo tags, and one-click actions (Remix, MP4 Download, Delete).
  - Gallery filter tabs: `All Runs`, `Completed`, `Generating`, `ZeroGPU AI`, `Demo`.
- **Studio Lightbox Modal**:
  - Detailed video inspector with playback speed (`0.5x` to `2.0x`), full-screen player, multi-shot scene breakdown, generation telemetry (Model, Seed, Resolution, Duration, Steps), and share link copy.
- **Genuine AI Text-to-Video Engine**: Uses `cerspense/zeroscope_v2_576w` running on Hugging Face ZeroGPU (NVIDIA A10G) to synthesize real moving video frames from natural language prompts.
- **Multi-Shot Storyboard Assembly**: Generates >=10s coherent multi-shot scenes assembled with zero quality loss.
- **Provider Adapter Architecture**: Pluggable backend interface (`IVideoProvider`) enabling seamless switching between live ZeroGPU diffusion, local demo mode, or Hugging Face Router endpoints without changing client code.
- **Zero-Budget Safeguards (KSh 0 / $0.00)**:
  - **ZeroScope v2 (Real AI Diffusion)**: 100% free compute via ZeroGPU. Produces genuine MP4 video clips without requiring paid subscriptions or credit cards.
  - **Demo Mode**: Offline instant simulation with sample footage explicitly labeled as `[SIMULATED PREVIEW]`, requiring 0 credentials and 0 credits.
  - **Hugging Face Mode**: Router API endpoint with rate limiting, model warming detection (`503`), quota alerts (`429`), and SSRF-safe URL validation.
- **Creative Controls**:
  - Aspect ratio switcher: `16:9` (Cinematic Landscape), `9:16` (Vertical Story / Reels), `1:1` (Square Feed).
  - Duration limiter: Supported model durations (`2s`, `4s`).
  - Optional negative prompt support to remove blur, distortion, or unwanted artifacts.
  - Curated realistic prompt presets (Alpine Drone, Cyberpunk Tokyo, Macro Dewdrop, etc.).
- **Asynchronous Pipeline & State Engine**:
  - Live state tracking: `queued` ➔ `processing` (with frame progress bar) ➔ `completed` or `failed`.
  - Detailed error reporting with step-by-step actionable recovery instructions.
- **Video Playback & Export**:
  - HTML5 video player with loop, playback controls, and aspect ratio constraint.
  - One-click MP4 download for real generated outputs.
  - Local generation history stored privately in browser `localStorage`.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS, PostCSS, Lucide Icons
- **Inference Client**: `@gradio/client` connecting to Hugging Face ZeroGPU instances
- **Backend API**: Next.js Route Handlers (`/api/generate`, `/api/status/:id`, `/api/video/:id`, `/api/capabilities`)
- **Testing**: Node.js Native Test Runner (`node:test`) + `tsx`

---

## 📋 Feature & Engine Availability Matrix

| Feature | ZeroScope v2 (Real AI Diffusion) | Zero-Budget Demo Mode | Hugging Face Router API |
|---|---|---|---|
| **API Key Required** | ❌ None (Optional token for priority) | ❌ None (No key needed) |  Free HF Token (`hf_...`) |
| **Budget / Cost** | **Free ($0.00 / KSh 0) via ZeroGPU** | **Free ($0.00 / KSh 0)** | **Free Tier Rate Limits** |
| **Output Type** | **Genuine Moving Video (24 frames MP4)** | Simulated Sample Clip | Real Diffusion Generated Video |
| **Model Used** | `cerspense/zeroscope_v2_576w` on A10G | Simulated Async Pipeline | `ByteDance/AnimateDiff-Lightning` |
| **Generation Time** | ~35 to 50 seconds | ~4.5 seconds | ~30 to 60 seconds |
| **Local Video Streaming** | Served securely from `/api/video/:id` | External CDN | Served from `/api/video/:id` |
| **Aspect Ratios** | `16:9`, `9:16`, `1:1` | `16:9`, `9:16`, `1:1` | `16:9`, `9:16`, `1:1` |
| **Local History** | Saved in browser | Saved in browser | Saved in browser |

---

## ⚙️ Quickstart & Setup

### 1. Navigate to directory
```bash
cd ai-video-generator
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Copy the example environment configuration:
```bash
cp .env.example .env.local
```

Default configuration in `.env.local`:
```ini
# Primary engine: zeroscope (real diffusion AI on ZeroGPU with zero budget)
VIDEO_PROVIDER=zeroscope

# Optional: Add personal Hugging Face token for prioritized queue access
HUGGINGFACE_API_TOKEN=

# Model fallback
HUGGINGFACE_MODEL_ID=cerspense/zeroscope_v2_576w

# Safety limits
MAX_PROMPT_LENGTH=500
MAX_CONCURRENT_JOBS=3
JOB_TIMEOUT_SECONDS=180
RATE_LIMIT_PER_MINUTE=10
```

### 4. Run the development server
```bash
npm run dev
# or for production server:
npm run start
```

The studio is live at:
👉 **http://localhost:3005**

---

## 🧪 Running Unit Tests

Run the test suite verifying request validation, SSRF URL filters, rate limiting, and all provider adapters:

```bash
npm test
```

Expected output:
```
✔ DemoVideoProvider - capabilities and zero-budget guarantees
✔ DemoVideoProvider - creates job with demo metadata and tracks stages
✔ HuggingFaceVideoProvider - handles missing token gracefully with actionable guidance
✔ ZeroScopeVideoProvider - capabilities verify real AI and free ZeroGPU tier
✔ Provider Factory - correctly resolves demo, zeroscope, and huggingface adapters
✔ validateGenerationRequest - valid payload
✔ validateGenerationRequest - rejects empty or too short prompt
✔ validateGenerationRequest - rejects prompt exceeding 500 characters
✔ validateGenerationRequest - rejects unsupported aspect ratio
✔ validateGenerationRequest - rejects unsupported duration
✔ isSafeVideoUrl - SSRF protection checks
✔ checkRateLimit - enforces token consumption
ℹ tests 12, pass 12, fail 0
```

---

## 📱 Mobile & Cross-Device Access

To preview the studio on Android phones, iPhones, or tablets on the same local Wi-Fi network:
1. Find your laptop's local IP address (`ipconfig` on Windows, look for IPv4 e.g. `192.168.1.100`).
2. Run Next.js binding to all interfaces:
   ```bash
   npx next dev -p 3005 -H 0.0.0.0
   ```
3. Open `http://<your-laptop-ip>:3005` in your mobile browser.

---

## 🚢 Deployment to Vercel

ApexMotion AI is optimized for deployment to Vercel:

1. Push your code to GitHub.
2. Import project into Vercel.
3. Set the Root Directory to `ai-video-generator`.
4. Configure environment variables (`VIDEO_PROVIDER=zeroscope`).
5. Deploy!

---

## 🔒 Security & Safe Computing Rules

- **Zero API Key Leakage**: Keys are exclusively accessed in server-side API routes and never injected into client JS bundles.
- **SSRF Hardening**: External video streams undergo strict domain and IP validation (whitelisting `hf.space`, `huggingface.co`) to prevent server-side request forgery.
- **Strict Budget Guard**: The backend never executes automatic upgrades or credit purchases. When a free tier limit or quota is met, it gracefully enters an informative paused state with actionable recovery steps.
