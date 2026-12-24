# LeafLens — AI Plant Disease Detection

LeafLens is a humanized, field-ready plant disease detection and agricultural decision-support web app built for instant deployment on **Vercel**. It combines **on-device HTML5 Canvas computer vision** (chlorophyll/lesion segmentation, necrosis & chlorosis indexing, Sobel edge contour overlays, and spatial severity heatmaps) with optional **Gemini Vision cloud diagnostics** via a Vercel Serverless Function.

## Key Features

- **Multi-Stage Computer Vision Pipeline** — Switch live between *Original*, *Lesion Mask*, *Severity Heatmap*, and *Edge Contours* with an adjustable sensitivity slider.
- **Quantitative Pixel Metrics** — Computes real Affected Area (%), Healthy Chlorophyll (%), Chlorosis (%), Necrosis (%), Greenness Index (ExG), and estimated lesion clusters straight from image pixels.
- **Differential Disease Diagnosis** — Interactive probability breakdown chart across a 12-class agronomy knowledge base (Tomato, Potato, Rice, Maize, Chili, Grape, Mango, and Healthy states).
- **Optional Gemini Vision API (`/api/analyze`)** — Works immediately with zero configuration using the on-device CV engine; add `GEMINI_API_KEY` in Vercel Environment Variables to upgrade automatically to cloud multimodal AI analysis.
- **Weather-Driven Blight Risk Advisor (`/api/weather-risk`)** — Estimates fungal disease pressure from temperature, humidity, and dew-point leaf wetness, with live Open-Meteo integration.
- **Treatment Planner & Printable Field Report** — Severity-tiered immediate, organic, chemical, and prevention steps, plus one-click Print Report and CSV/JSON export.
- **Login & Sign-Up Screen with Custom App Logo** — Branded entry page with Guest Grower demo access, password toggle, and session persistence.
- **In-App AI Agronomy Chatbot (`/api/chat`)** — Context-aware floating assistant that knows the active leaf scan, pixel metrics, and weather risk; upgrades automatically with `GEMINI_API_KEY` on Vercel.
- **Persistent Field Log** — Saves scans locally in the browser with crop health trend charts, search, and filtering.

## Project Structure

```text
leaflens-vercel/
├── index.html          # Complete frontend UI + client-side CV pipeline
├── api/
│   ├── analyze.js      # Serverless Gemini Vision + heuristic fallback API
│   ├── weather-risk.js # Serverless live Open-Meteo blight risk API
│   └── chat.js         # Serverless context-aware agronomy chatbot API
├── assets/             # Sample botanical leaf photos (healthy & diseased)
├── package.json        # Scripts & metadata
├── vercel.json         # Vercel headers & serverless config
└── README.md           # Deployment & architecture guide
```

## Deploy to Vercel

### Option 1 — Vercel CLI (Fastest)
```bash
npm i -g vercel
cd leaflens-vercel
vercel --prod
```

### Option 2 — GitHub One-Click Import
1. Push this folder to a new GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Leave the Framework Preset as **Other** (no build step required).
4. Click **Deploy**.

### Optional: Enable Cloud Gemini Vision Diagnostics
1. In your Vercel project dashboard, open **Settings → Environment Variables**.
2. Add:
   - **Key:** `GEMINI_API_KEY`
   - **Value:** Your Google AI Studio API key
3. Redeploy. The app will automatically route leaf scans through `/api/analyze` and fall back gracefully to the on-device CV engine if offline or unconfigured.

## Local Development

```bash
# Static preview
npm run dev

# Full local stack including /api/* serverless functions
npm run vercel-dev
```

## Disclaimer

LeafLens provides rapid screening and educational agricultural decision support. For high-value crops or severe outbreaks, confirm diagnoses with your local agricultural extension officer or Krishi Vigyan Kendra (KVK) before applying restricted chemicals.
