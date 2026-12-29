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

- **Live Multi-Category Apps Suite (All 23+ Mega List Categories)**:
  1. **Run Everything Orchestrator** (_Agents · Automation · Integrations_): Enter any domain, city, or topic to fire live SEO, Lead Enricher, News, arXiv, GitHub, Jobs, and Weather APIs simultaneously and surface matching Mega List APIs.
  2. **SEO & Domain Grader** (_SEO Tools · Domain Health_): Instant 0–100 live score across on-page SEO, HTTP security headers, `1.1.1.1` DNS, SPF/DMARC, `robots.txt`, and XML sitemaps.
  3. **Lead Enricher & Browser CRM** (_Lead Generation · Business · Marketing_): Live tech stack, MX email provider, social links & public emails with persistent CRM storage, CSV export, and a Marketing UTM builder.
  4. **Live Job Board** (_Jobs_): Real-time searchable remote & tech jobs from Remotive and Arbeitnow with bookmarking.
  5. **News, AI & Open Source Desk** (_News · AI · Education · Open Source_): Live Hacker News & Spaceflight News, arXiv AI papers with PDF links, and GitHub high-star repository radar.
  6. **Creator & Video Studio** (_Social Media · Videos · For Creators · Blotato_): Live YouTube oEmbed/article analysis with multi-platform drafts for X, LinkedIn, Instagram, and short-form video hooks.
  7. **E-commerce Product & FX Scanner** (_E-commerce_): Live JSON-LD Product schema/price extractor + 9-currency FX converter.
  8. **City, Travel & Real Estate Brief** (_Travel · Real Estate_): Live geocoding, current weather & 5-day forecast, Wikipedia brief, travel FX, and mortgage/rental yield calculator.
  9. **Live Sports Scoreboard** (_Sports_): Real-time ESPN scoreboards for NBA, NFL, Premier League, UEFA Champions League, MLB, and NHL.
  10. **Games & Steam Deals Radar** (_Games_): Live CheapShark Steam discounts + FreeToGame popular catalog.
  11. **MCP & Developer Studio** (_MCP Servers · Developer Tools_): 1-click Claude Desktop / Cursor / Codex MCP config generator + 14 zero-key native edge developer APIs.
- **All 9,766 Working APIs Workbench**: Instant full-text search, 81 categories, provider & verified-creator filtering, live zero-key upstream Apify schema/telemetry/README inspection, live code snippets, and one-vault execution across Apify, ApyHub, APIMesa, and Blotato.
- **Multi-API Pipeline Studio**: Chain any Edge and catalog APIs with `{{prev}}` output forwarding, execute live end-to-end, or export runnable JavaScript.
- **Live Parallel Edge Prober & Network Pulse**: Probe 12 live upstream endpoints in parallel from Cloudflare's edge and browse the cached live Apify Store pulse.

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
