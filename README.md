# AI SEO Rank Tools

Full-stack React + Express SEO, writing, PDF, and image toolkit featuring client-side WebAssembly/Web Worker processing, Server-Sent Events (SSE) AI streaming, and server-side rendering (SSR) with full JSON-LD structured data.

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

The development server runs on **port 3000** (`http://localhost:3000`).

## Scripts

- `npm run dev` — Start Express + Vite middleware dev server (`tsx server.ts`)
- `npm test` — Run Vitest unit & accuracy test suites (including OCR CER, PDF roundtrip, image & deterministic tool suites)
- `npm run build` — Run tests, build production Vite bundle (`dist/`), validate JSON-LD, and bundle `dist/server.cjs`
- `npm start` — Run production Node server (`node dist/server.cjs`)
- `npm run lint` — TypeScript typecheck (`tsc --noEmit`)
- `npm run lighthouse` — Verify gzipped initial JS budgets (< 150 KB) and run Lighthouse Mobile audits across `/`, `/image-to-text`, `/pdf-to-word`, `/word-counter`, `/keyword-research`, and `/serp-snippet-preview`
- `npm run security-check` — Verify security headers and route hardening
- `npm run contrast-check` — Run automated accessibility contrast verification
- `npm run check-links` — Validate internal links and canonical paths
- `npm run indexnow` — Submit site URLs to IndexNow (requires `INDEXNOW_KEY`)

## Environment Variables

Configure these variables in `.env` or your hosting environment (see `.env.example` for defaults):

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Required for AI writing, SEO metadata, keyword research, and enhanced OCR |
| `APP_URL` | Hosted service URL used for server-side callbacks and links |
| `SITE_URL` | Canonical production URL override (e.g. `https://aiseoranktools.com`) |
| `ENABLE_HOST_REDIRECT` | Set `"true"` to enable 301 canonical host/HTTPS redirects |
| `CONTACT_EMAIL` | Public contact email displayed on company pages and Organization JSON-LD |
| `DATAFORSEO_LOGIN` / `DATAFORSEO_PASSWORD` | Optional DataForSEO credentials for keyword & traffic metrics |
| `SIMILARWEB_API_KEY` | Optional Similarweb key for `/website-traffic-checker` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional Google OAuth credentials (`webmasters.readonly`) for Search Console mode |
| `GA_MEASUREMENT_ID` | Optional GA4 ID (omitted completely when unset) |
| `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` | Optional verification meta tags |
| `ADS_TXT_PUBLISHER_ID` | Optional AdSense publisher ID served at `/ads.txt` |
| `INDEXNOW_KEY` | Optional 8–128 char IndexNow verification key |

## Performance Architecture

- **Route-level Code Splitting & Prefetching**: All tool pages and guides load via `React.lazy` + `Suspense`, and heavy libraries (`tesseract.js`, `pdfjs-dist`, `pdf-lib`, `mammoth`, `docx`, `jszip`, `browser-image-compression`, `qrcode`) load dynamically only when triggered (prefetched on main button hover/focus).
- **Web Workers & Self-Hosted Runtime Assets**: OCR preprocessing, PDF manipulation, and image compression execute in Web Workers with progress bars. Tesseract language packs (`/tessdata/*.traineddata.gz`), worker scripts (`/tesseract/*`), PDF.js worker (`/workers/pdf.worker.min.mjs`), and WOFF2 fonts (`/fonts/*`) are self-hosted with `Cache-Control: public, max-age=31536000, immutable`.
- **Server Compression, Caching & Keep-Alive**: Express serves Brotli/Gzip compression (explicitly bypassing compression on `text/event-stream` SSE responses so AI tokens stream immediately), caches SSR HTML responses for 5 minutes (`s-maxage=300`), and configures HTTP keep-alive timeouts (`keepAliveTimeout = 65000ms`) for upstream load balancers.

## Production Deployment (Google Cloud Run)

To eliminate cold-start latency in production, deploy with **minimum 1 warm instance** (`--min-instances=1`), port `3000`, and HTTP/2/keep-alive defaults:

```bash
npm run build

gcloud run deploy ai-seo-rank-tools \
  --source . \
  --region us-central1 \
  --port 3000 \
  --min-instances=1 \
  --max-instances=10 \
  --memory=1Gi \
  --cpu=1 \
  --timeout=300 \
  --set-env-vars="NODE_ENV=production,SITE_URL=https://aiseoranktools.com,ENABLE_HOST_REDIRECT=true"
```

Keep `--min-instances=1` set on the Cloud Run service so first-byte HTML and SSE AI responses avoid cold container startup delays.
