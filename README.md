# API Mega Hub

A unified live API workbench, schema playground, multi-API pipeline studio, and Cloudflare Workers gateway integrating **all 9,766 verified working APIs** from [`cporter202/API-mega-list`](https://github.com/cporter202/API-mega-list) plus **14 zero-key native Cloudflare Edge utility APIs**.

## Live Verification Audit

Every single unique listing in `cporter202/API-mega-list` (11,895 total) was audited live against its upstream server before inclusion so only working APIs are exposed:

| Provider                     | Upstream Gateway           | Listed in Repo | Verified Working | Dead / Private Filtered |
| ---------------------------- | -------------------------- | -------------: | ---------------: | ----------------------: |
| **Apify Actors**             | `api.apify.com/v2/acts/*`  |         11,524 |        **9,428** |                   2,096 |
| **ApyHub Utility APIs**      | `api.apyhub.com/utility/*` |            200 |          **167** |                      33 |
| **APIMesa Marketplace**      | `apimesa.com/api/v1/*`     |            170 |          **170** |                       0 |
| **Blotato Social API & MCP** | `backend.blotato.com/v2/*` |              1 |            **1** |                       0 |
| **Total**                    | `cporter202/API-mega-list` |     **11,895** |        **9,766** |               **2,129** |

## What You Can Do on One Website

- **Unified Workbench (9,766 Working APIs)**: Instant full-text search, 81 categories, provider & verified-creator filtering, and sorting by 30-day active users, total runs, rating, or success rate.
- **Zero-Key Live Schema & Telemetry Inspector**: Clicking any Apify API fetches live 30-day run stats, build info, full Markdown README, and JSON `inputSchema` directly from `api.apify.com` and dynamically builds an interactive request form + live cURL / JavaScript / Python / Cloudflare Worker code snippets.
- **One-Vault Live Upstream Execution**: Enter your optional provider key once in the browser-local Key Vault (`localStorage`, forwarded per-request via headers, never persisted server-side) to run any Apify, ApyHub, APIMesa, or Blotato API live through the Cloudflare Worker proxy.
- **14 Zero-Key Native Edge APIs**: Run live DNS-over-HTTPS (`1.1.1.1`), live webpage metadata & OpenGraph extraction, `robots.txt`/sitemap auditing, JSON Schema inference & validation, API response shape analysis, OpenAPI validation, cURL-to-Fetch/Python conversion, Web Crypto HMAC-SHA256 webhook signing, text intelligence/PII anonymization, and data validation directly at the edge without any API key.
- **Multi-API Pipeline Studio**: Chain multiple APIs into sequential workflows using `{{prev}}` output forwarding, execute live end-to-end, or export the workflow as runnable JavaScript.
- **Live Parallel Edge Prober & Network Pulse**: Probe 12 real upstream APIs in parallel from Cloudflare's edge and browse the live Apify Store pulse.

## Architecture

- **Runtime**: Cloudflare Workers (`src/index.ts`, `src/edge-tools.ts`) with Workers Static Assets (`cloudflare.config.ts`) and observability (Logs, Traces, Issues).
- **Frontend**: Vanilla HTML/CSS/JS (`index.html`, `client/styles.css`, `client/app.js`) bundled by Vite with two-stage catalog hydration (`public/data/catalog-initial.json` + `public/data/catalog-rest.json`).

## Local Development & Deployment

```bash
npm install
npm run dev       # Start local Cloudflare Worker + Vite dev server
npm run check     # Format, lint, and typecheck
npm test          # Run Worker test suite in workerd
npm run deploy    # Build and deploy to Cloudflare Workers via cf CLI
```
