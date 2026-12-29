/* ==========================================================================
   API Mega Hub — Integrated Live Apps Suite (All 23+ Categories + 9,766 APIs)
   Every category from cporter202/API-mega-list powers a real working feature
   ========================================================================== */

const CRM_STORAGE_KEY = "api_mega_hub_crm_leads_v1";
const SAVED_JOBS_KEY = "api_mega_hub_saved_jobs_v1";

function esc(str) {
	return String(str ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

function fmtCount(n) {
	if (n === null || n === undefined || Number.isNaN(Number(n))) {
		return "—";
	}
	const v = Number(n);
	if (v >= 1_000_000) {
		return `${(v / 1_000_000).toFixed(1)}M`;
	}
	if (v >= 1000) {
		return `${(v / 1000).toFixed(1)}K`;
	}
	return v.toLocaleString();
}

export const APP_MODULES = [
	{
		id: "orchestrate",
		label: "Run Everything",
		tag: "All Categories",
		categories: ["Agents", "Automation", "Integrations"],
		desc: "Enter any domain, topic, or city to fire SEO, Lead Enricher, News, arXiv, GitHub, Jobs, and Weather APIs in parallel—plus match relevant Mega List APIs.",
	},
	{
		id: "seo",
		label: "SEO & Domain Grader",
		tag: "SEO · DNS",
		categories: ["SEO Tools", "Domain Health"],
		desc: "Live 0–100 site grader: on-page SEO, security headers, 1.1.1.1 DNS, SPF/DMARC auth, robots.txt, and XML sitemaps.",
	},
	{
		id: "leads",
		label: "Lead Enricher & CRM",
		tag: "Leads · Marketing",
		categories: ["Lead Generation", "Business", "Marketing"],
		desc: "Enrich any company domain with live tech stack, email provider, social links & public emails, save to your browser CRM, export CSV, and build UTM links.",
	},
	{
		id: "jobs",
		label: "Live Job Board",
		tag: "Jobs",
		categories: ["Jobs"],
		desc: "Search live remote & tech openings from Remotive and Arbeitnow, bookmark roles, or launch any of the 1,130 Job Scraper APIs.",
	},
	{
		id: "intel",
		label: "News, AI & Open Source",
		tag: "News · AI · OSS",
		categories: ["News", "AI", "Education", "Open Source"],
		desc: "Real-time Hacker News & Spaceflight news desk, live arXiv AI research papers with PDF links, and GitHub high-star repository radar.",
	},
	{
		id: "creator",
		label: "Creator & Video Studio",
		tag: "Social · Video",
		categories: ["Social Media", "Videos", "For Creators"],
		desc: "Analyze any YouTube video or article live and generate ready-to-post drafts for X, LinkedIn, Instagram, and short-form video scripts.",
	},
	{
		id: "ecommerce",
		label: "Product & FX Scanner",
		tag: "E-commerce",
		categories: ["E-commerce"],
		desc: "Extract live JSON-LD product pricing, SKU, brand, and availability from any store URL and convert across 9 live currencies.",
	},
	{
		id: "city",
		label: "City, Travel & Real Estate",
		tag: "Travel · Property",
		categories: ["Travel", "Real Estate"],
		desc: "Live city geocoding, current weather & 5-day forecast, Wikipedia brief, travel FX rates, and interactive mortgage & rental yield calculator.",
	},
	{
		id: "sports",
		label: "Live Sports Scoreboard",
		tag: "Sports",
		categories: ["Sports"],
		desc: "Real-time ESPN scoreboards and game status across NBA, NFL, Premier League, UEFA Champions League, MLB, and NHL.",
	},
	{
		id: "games",
		label: "Games & Steam Deals",
		tag: "Games",
		categories: ["Games"],
		desc: "Live Steam Store pricing, discounts & Metacritic scores plus popular free-to-play titles from FreeToGame.",
	},
	{
		id: "mcp",
		label: "MCP & Developer Studio",
		tag: "MCP · DevTools",
		categories: ["MCP Servers", "Developer Tools"],
		desc: "1-click MCP client config generator for Claude Desktop / Cursor / Codex wired to all 289 MCP Servers & 9,428 Apify APIs, plus 14 zero-key edge dev utilities.",
	},
];

function loadJson(key, fallback) {
	try {
		const raw = localStorage.getItem(key);
		return raw ? JSON.parse(raw) : fallback;
	} catch {
		return fallback;
	}
}

function saveJson(key, val) {
	try {
		localStorage.setItem(key, JSON.stringify(val));
	} catch {
		// ignore storage quota errors
	}
}

function updateUtm() {
	try {
		const u = new URL(document.getElementById("utm-url").value.trim() || "https://example.com");
		const src = document.getElementById("utm-source").value.trim();
		const med = document.getElementById("utm-medium").value.trim();
		const cmp = document.getElementById("utm-campaign").value.trim();
		if (src) {
			u.searchParams.set("utm_source", src);
		}
		if (med) {
			u.searchParams.set("utm_medium", med);
		}
		if (cmp) {
			u.searchParams.set("utm_campaign", cmp);
		}
		document.getElementById("utm-preview").textContent = u.toString();
	} catch {
		document.getElementById("utm-preview").textContent = "Enter a valid base URL";
	}
}

function updateMortgage() {
	const price = Number(document.getElementById("re-price").value) || 0;
	const downPct = Number(document.getElementById("re-down").value) || 0;
	const rate = (Number(document.getElementById("re-rate").value) || 0) / 100 / 12;
	const rent = Number(document.getElementById("re-rent").value) || 0;
	const principal = price * (1 - downPct / 100);
	const n = 360;
	const monthly =
		rate > 0 ? (principal * (rate * (1 + rate) ** n)) / ((1 + rate) ** n - 1) : principal / n;
	const grossYield = price > 0 ? ((rent * 12) / price) * 100 : 0;
	const cashflow = rent - monthly;
	document.getElementById("re-calc-output").innerHTML = `
		<div class="metric-box"><span class="tele-label">Loan Principal</span><strong class="tabular">$${Math.round(principal).toLocaleString()}</strong></div>
		<div class="metric-box"><span class="tele-label">Est. Monthly (30yr)</span><strong class="tabular">$${Math.round(monthly).toLocaleString()}/mo</strong></div>
		<div class="metric-box"><span class="tele-label">Gross Rental Yield</span><strong class="tabular">${grossYield.toFixed(2)}%</strong></div>
		<div class="metric-box"><span class="tele-label">Est. Monthly Net</span><strong class="tabular">${cashflow >= 0 ? "+" : ""}$${Math.round(cashflow).toLocaleString()}/mo</strong></div>
	`;
}

export function initAppsSuite(ctx) {
	let activeAppId = "orchestrate";
	let crmLeads = loadJson(CRM_STORAGE_KEY, []);
	let savedJobs = loadJson(SAVED_JOBS_KEY, []);
	let lastEnrichedLead = null;
	const loadedApps = new Set();

	const navEl = document.getElementById("apps-rail-nav");
	const stageEl = document.getElementById("apps-stage");
	if (!navEl || !stageEl) {
		return { refreshMegaStrip: () => {} };
	}

	function renderRail() {
		navEl.innerHTML = APP_MODULES.map((m) => {
			const count = ctx.countForCategories(m.categories);
			return `
				<button type="button" class="app-rail-item ${m.id === activeAppId ? "is-active" : ""}" data-app-id="${m.id}">
					<span class="app-rail-row">
						<span class="app-rail-title">${esc(m.label)}</span>
						<span class="app-rail-count tabular">${count > 0 ? fmtCount(count) : m.tag}</span>
					</span>
					<span class="app-rail-tag">${esc(m.tag)}</span>
				</button>
			`;
		}).join("");
	}

	function renderMegaStrip(categories, customQuery = "") {
		const apis = ctx.getMatchingApis(categories, customQuery, 8);
		const total = ctx.countForCategories(categories);
		const primaryCat = categories[0] || "all";
		if (apis.length === 0) {
			return `<div class="mega-strip"><span class="mono-meta">Loading matching Mega List APIs...</span></div>`;
		}
		return `
			<div class="mega-strip">
				<div class="mega-strip-head">
					<div>
						<span class="kicker">Powered by API-mega-list · ${total.toLocaleString()} Working APIs in ${esc(categories.join(" / "))}</span>
						<p class="muted-copy">Click any working API below to open its live auto-generated Mini-App form, telemetry, and upstream runner.</p>
					</div>
					<button type="button" class="btn-outline btn-sm" data-browse-category="${esc(primaryCat)}">
						Browse All ${total.toLocaleString()} &rarr;
					</button>
				</div>
				<div class="mega-strip-grid">
					${apis
						.map(
							(a) => `
						<button type="button" class="mega-mini-card" data-launch-api="${esc(a.id)}">
							<span class="mega-mini-top">
								<span class="mega-mini-title">${esc(a.title)}</span>
								<span class="provider-pill prov-${esc(a.provider)}">${esc(a.provider)}</span>
							</span>
							<span class="mega-mini-meta">${a.users30 ? `${fmtCount(a.users30)} users/30d · ` : ""}${esc(a.id)}</span>
						</button>
					`,
						)
						.join("")}
				</div>
			</div>
		`;
	}

	function bindMegaStripEvents(container) {
		container.querySelectorAll("[data-launch-api]").forEach((btn) => {
			btn.addEventListener("click", () => {
				ctx.openApiInWorkbench(btn.dataset.launchApi);
			});
		});
		container.querySelectorAll("[data-browse-category]").forEach((btn) => {
			btn.addEventListener("click", () => {
				ctx.browseCategoryInWorkbench(btn.dataset.browseCategory);
			});
		});
	}

	function selectApp(appId) {
		activeAppId = appId;
		renderRail();
		const mod = APP_MODULES.find((m) => m.id === appId) || APP_MODULES[0];
		renderAppCanvas(mod);
	}

	function renderAppCanvas(mod) {
		let bodyHtml = "";

		if (mod.id === "orchestrate") {
			bodyHtml = `
				<form class="app-form-bar" id="orch-form">
					<input type="text" id="orch-query" value="cloudflare.com" placeholder="Enter any domain (stripe.com), topic (AI agents), or city (Manila)..." />
					<button type="submit" class="btn-primary" id="orch-submit">Run Across All APIs</button>
				</form>
				<div class="quick-chips">
					<span class="mono-meta">Try live:</span>
					<button type="button" class="chip-btn" data-orch-preset="cloudflare.com">cloudflare.com</button>
					<button type="button" class="chip-btn" data-orch-preset="stripe.com">stripe.com</button>
					<button type="button" class="chip-btn" data-orch-preset="Tokyo">Tokyo</button>
					<button type="button" class="chip-btn" data-orch-preset="rust">rust</button>
				</div>
				<div id="orch-results" class="app-results">
					<p class="empty-note">Loading live multi-API intelligence report...</p>
				</div>
			`;
		} else if (mod.id === "seo") {
			bodyHtml = `
				<form class="app-form-bar" id="seo-form">
					<input type="text" id="seo-url" value="stripe.com" placeholder="Enter any website URL or domain (e.g. stripe.com, linear.app)..." />
					<button type="submit" class="btn-primary" id="seo-submit">Run Live SEO &amp; DNS Grade</button>
				</form>
				<div class="quick-chips">
					<span class="mono-meta">Examples:</span>
					<button type="button" class="chip-btn" data-seo-preset="stripe.com">stripe.com</button>
					<button type="button" class="chip-btn" data-seo-preset="github.com">github.com</button>
					<button type="button" class="chip-btn" data-seo-preset="apify.com">apify.com</button>
				</div>
				<div id="seo-results" class="app-results">
					<p class="empty-note">Running live SEO, Security &amp; DNS audit...</p>
				</div>
			`;
		} else if (mod.id === "leads") {
			bodyHtml = `
				<form class="app-form-bar" id="lead-form">
					<input type="text" id="lead-domain" value="linear.app" placeholder="Enter company domain to enrich (e.g. linear.app, shopify.com)..." />
					<button type="submit" class="btn-primary" id="lead-submit">Enrich Company Live</button>
				</form>
				<div id="lead-results" class="app-results"></div>

				<div class="subpanel">
					<div class="subpanel-head">
						<div>
							<h4>Saved Leads CRM (<span id="crm-count">${crmLeads.length}</span>)</h4>
							<p class="muted-copy">Stored locally in your browser. Export your enriched pipeline to CSV anytime.</p>
						</div>
						<div class="header-action-row">
							<button type="button" class="btn-outline btn-sm" id="crm-export-csv">Export CSV</button>
							<button type="button" class="btn-ghost btn-sm" id="crm-clear-btn">Clear CRM</button>
						</div>
					</div>
					<div class="table-scroll" id="crm-table-wrap"></div>
				</div>

				<div class="subpanel">
					<div class="subpanel-head">
						<div>
							<h4>Marketing Campaign UTM Builder</h4>
							<p class="muted-copy">Generate clean, tracked marketing URLs for outreach and social campaigns.</p>
						</div>
					</div>
					<div class="utm-grid">
						<input type="text" id="utm-url" value="https://api-mega-hub.danielgriva.workers.dev" placeholder="Landing Page URL" />
						<input type="text" id="utm-source" value="linkedin" placeholder="utm_source (e.g. linkedin)" />
						<input type="text" id="utm-medium" value="social" placeholder="utm_medium (e.g. social)" />
						<input type="text" id="utm-campaign" value="launch_q4" placeholder="utm_campaign" />
					</div>
					<div class="utm-output-row">
						<code id="utm-preview" class="inspector-endpoint"></code>
						<button type="button" class="btn-outline btn-xs" id="utm-copy-btn">Copy URL</button>
					</div>
				</div>
			`;
		} else if (mod.id === "jobs") {
			bodyHtml = `
				<form class="app-form-bar" id="jobs-form">
					<input type="text" id="jobs-q" placeholder="Filter live jobs by role, stack, or company (e.g. react, python, ai, design)..." />
					<select id="jobs-cat" aria-label="Job filter">
						<option value="all">All Live Roles</option>
						<option value="remote">Remote Only</option>
						<option value="engineer">Engineering</option>
						<option value="product">Product &amp; Design</option>
						<option value="marketing">Marketing &amp; Sales</option>
						<option value="data">Data &amp; AI</option>
					</select>
					<button type="submit" class="btn-primary" id="jobs-submit">Search Live Jobs</button>
				</form>
				<div id="jobs-results" class="app-results">
					<p class="empty-note">Fetching live job openings from Remotive &amp; Arbeitnow...</p>
				</div>
			`;
		} else if (mod.id === "intel") {
			bodyHtml = `
				<div class="intel-controls">
					<div class="subtab-group" role="tablist">
						<button type="button" class="subtab is-active" data-intel-tab="news">Tech &amp; Science News</button>
						<button type="button" class="subtab" data-intel-tab="arxiv">arXiv AI Papers</button>
						<button type="button" class="subtab" data-intel-tab="github">GitHub Open Source</button>
					</div>
					<form class="app-form-bar compact-form" id="intel-form">
						<input type="text" id="intel-q" placeholder="Search live stories, papers, or repos..." />
						<button type="submit" class="btn-primary btn-sm" id="intel-submit">Search Live</button>
					</form>
				</div>
				<div id="intel-results" class="app-results">
					<p class="empty-note">Loading live intelligence feed...</p>
				</div>
			`;
		} else if (mod.id === "creator") {
			bodyHtml = `
				<form class="app-form-bar" id="creator-form">
					<input type="text" id="creator-url" value="https://www.youtube.com/watch?v=aqz-KE-bpKQ" placeholder="Paste any YouTube video URL or article link..." />
					<select id="creator-angle" aria-label="Post angle">
						<option value="editorial">Editorial Take</option>
						<option value="builder">Builder Breakdown</option>
						<option value="contrarian">Contrarian Hook</option>
					</select>
					<button type="submit" class="btn-primary" id="creator-submit">Analyze &amp; Draft Posts</button>
				</form>
				<div id="creator-results" class="app-results">
					<p class="empty-note">Analyzing video &amp; generating social drafts...</p>
				</div>
			`;
		} else if (mod.id === "ecommerce") {
			bodyHtml = `
				<form class="app-form-bar" id="ecom-form">
					<input type="text" id="ecom-url" value="https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html" placeholder="Paste any product page URL (or leave blank for FX conversion)..." />
					<input type="number" id="ecom-amount" value="99" min="1" step="any" class="short-input" aria-label="Amount" />
					<select id="ecom-curr" aria-label="Currency">
						<option value="USD">USD</option>
						<option value="EUR">EUR</option>
						<option value="GBP">GBP</option>
						<option value="PHP">PHP</option>
						<option value="JPY">JPY</option>
						<option value="SGD">SGD</option>
					</select>
					<button type="submit" class="btn-primary" id="ecom-submit">Scan &amp; Convert</button>
				</form>
				<div id="ecom-results" class="app-results">
					<p class="empty-note">Scanning product page &amp; live exchange rates...</p>
				</div>
			`;
		} else if (mod.id === "city") {
			bodyHtml = `
				<form class="app-form-bar" id="city-form">
					<input type="text" id="city-input" value="Manila" placeholder="Enter any city worldwide (e.g. Manila, Tokyo, London, New York)..." />
					<button type="submit" class="btn-primary" id="city-submit">Get Live City Brief</button>
				</form>
				<div class="quick-chips">
					<span class="mono-meta">Cities:</span>
					<button type="button" class="chip-btn" data-city-preset="Manila">Manila</button>
					<button type="button" class="chip-btn" data-city-preset="Tokyo">Tokyo</button>
					<button type="button" class="chip-btn" data-city-preset="San Francisco">San Francisco</button>
					<button type="button" class="chip-btn" data-city-preset="Singapore">Singapore</button>
				</div>
				<div id="city-results" class="app-results">
					<p class="empty-note">Fetching live weather, 5-day forecast, Wikipedia overview &amp; FX...</p>
				</div>

				<div class="subpanel">
					<div class="subpanel-head">
						<div>
							<h4>Real Estate Mortgage &amp; Rental Yield Calculator</h4>
							<p class="muted-copy">Instant monthly amortization &amp; gross rental yield estimator alongside 1,057 Real Estate APIs.</p>
						</div>
					</div>
					<div class="utm-grid">
						<label class="mini-field"><span>Property Price ($)</span><input type="number" id="re-price" value="350000" /></label>
						<label class="mini-field"><span>Down Payment (%)</span><input type="number" id="re-down" value="20" /></label>
						<label class="mini-field"><span>Interest Rate (%)</span><input type="number" id="re-rate" value="6.25" step="0.05" /></label>
						<label class="mini-field"><span>Monthly Rent ($)</span><input type="number" id="re-rent" value="2400" /></label>
					</div>
					<div class="metric-row" id="re-calc-output"></div>
				</div>
			`;
		} else if (mod.id === "sports") {
			bodyHtml = `
				<div class="quick-chips" id="sports-league-bar">
					<button type="button" class="chip-btn is-active" data-league="nba">NBA</button>
					<button type="button" class="chip-btn" data-league="nfl">NFL</button>
					<button type="button" class="chip-btn" data-league="epl">Premier League</button>
					<button type="button" class="chip-btn" data-league="ucl">Champions League</button>
					<button type="button" class="chip-btn" data-league="mlb">MLB</button>
					<button type="button" class="chip-btn" data-league="nhl">NHL</button>
				</div>
				<div id="sports-results" class="app-results">
					<p class="empty-note">Loading live ESPN scoreboard...</p>
				</div>
			`;
		} else if (mod.id === "games") {
			bodyHtml = `
				<form class="app-form-bar" id="games-form">
					<input type="text" id="games-q" placeholder="Search live Steam deals &amp; free-to-play games (e.g. witcher, strategy, rpg)..." />
					<button type="submit" class="btn-primary" id="games-submit">Search Live Games</button>
				</form>
				<div id="games-results" class="app-results">
					<p class="empty-note">Loading live Steam deals &amp; popular free-to-play games...</p>
				</div>
			`;
		} else if (mod.id === "mcp") {
			bodyHtml = `
				<div class="subpanel">
					<div class="subpanel-head">
						<div>
							<h4>1-Click MCP Server Config Generator (Claude Desktop / Cursor / Codex)</h4>
							<p class="muted-copy">Select any of the 9,428 working Apify Actors or 289 MCP Servers to generate a ready-to-paste <code>mcpServers</code> config.</p>
						</div>
						<button type="button" class="btn-outline btn-sm" id="mcp-copy-btn">Copy MCP JSON</button>
					</div>
					<div class="app-form-bar">
						<input type="text" id="mcp-actors-input" value="apify/instagram-scraper,apify/rag-web-browser,apify/google-maps-scraper" placeholder="Comma-separated actor slugs (owner/name)" />
						<select id="mcp-client-select" aria-label="Client format">
							<option value="claude">Claude Desktop / Cursor</option>
							<option value="codex">Codex CLI</option>
						</select>
					</div>
					<pre class="code-well" id="mcp-config-pre"><code></code></pre>
				</div>
				<div class="subpanel">
					<div class="subpanel-head">
						<div>
							<h4>14 Zero-Key Native Edge Developer APIs</h4>
							<p class="muted-copy">Run DNS lookup, JSON Schema infer/validate, OpenAPI validator, cURL converter, and HMAC webhook signer natively at the edge.</p>
						</div>
						<button type="button" class="btn-primary btn-sm" id="open-edge-suite-btn">Open Full Edge Utility Suite &rarr;</button>
					</div>
				</div>
			`;
		}

		stageEl.innerHTML = `
			<div class="app-stage-head">
				<div>
					<p class="kicker">${esc(mod.tag)} · Integrated Feature Workspace</p>
					<h3>${esc(mod.label)}</h3>
					<p class="muted-copy">${esc(mod.desc)}</p>
				</div>
			</div>
			<div class="app-stage-body">${bodyHtml}</div>
			<div id="app-mega-strip-slot">${renderMegaStrip(mod.categories)}</div>
		`;

		bindMegaStripEvents(stageEl);
		wireAppHandlers(mod.id);
	}

	// ------------------------------------------------------------------------
	// Live App Handlers
	// ------------------------------------------------------------------------

	function wireAppHandlers(appId) {
		if (appId === "orchestrate") {
			const run = async (q) => {
				const out = document.getElementById("orch-results");
				const btn = document.getElementById("orch-submit");
				out.innerHTML = `<p class="empty-note">Firing live APIs in parallel across SEO, Lead Enricher, News, arXiv, GitHub, Jobs &amp; Weather for "${esc(q)}"...</p>`;
				btn.disabled = true;
				try {
					const res = await fetch("/api/app/orchestrate", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ query: q }),
					});
					const json = await res.json();
					if (!json.ok) {
						throw new Error(json.error || "Orchestration failed");
					}
					const d = json.data;
					const matchingCatalog = ctx.getMatchingApis([], d.keyword || q, 6);
					out.innerHTML = `
						<div class="metric-row">
							<div class="metric-box"><span class="tele-label">Sources Fired Live</span><strong class="tabular">${d.sourcesCalled.length} APIs</strong></div>
							<div class="metric-box"><span class="tele-label">Total Edge Time</span><strong class="tabular">${d.latencyMs} ms</strong></div>
							<div class="metric-box"><span class="tele-label">Edge Colo</span><strong class="tabular">${esc(json.edgeColo)}</strong></div>
							<div class="metric-box"><span class="tele-label">Matching Mega APIs</span><strong class="tabular">${ctx.countMatchingQuery(d.keyword || q).toLocaleString()}</strong></div>
						</div>
						<div class="orch-cards">
							${
								d.seo
									? `<div class="info-card">
										<span class="provider-pill prov-edge">SEO &amp; DNS SCORE</span>
										<h4>${esc(d.seo.domain)} — Grade ${esc(d.seo.grade)} (${d.seo.score}/100)</h4>
										<p class="muted-copy">${esc(d.seo.summary.title || "Site live")} · HTTP ${d.seo.httpStatus} · ${d.seo.latencyMs}ms · SPF: ${d.seo.dns.spf ? "Yes" : "No"} · DMARC: ${d.seo.dns.dmarc ? "Yes" : "No"}</p>
									</div>`
									: ""
							}
							${
								d.lead
									? `<div class="info-card">
										<span class="provider-pill prov-apimesa">COMPANY TECH &amp; LEADS</span>
										<h4>${esc(d.lead.companyName)}</h4>
										<p class="muted-copy">Mail: <strong>${esc(d.lead.emailProvider)}</strong> · Stack: ${d.lead.techStack.map((t) => esc(t.name)).join(", ") || "Custom"} · Socials: ${d.lead.socials.length}</p>
									</div>`
									: ""
							}
							${
								d.city
									? `<div class="info-card">
										<span class="provider-pill prov-apify">CITY &amp; LIVE WEATHER</span>
										<h4>${esc(d.city.location.name)}, ${esc(d.city.location.country)}</h4>
										<p class="muted-copy">${d.city.currentWeather.tempC}°C · ${esc(d.city.currentWeather.condition)} · Humidity ${d.city.currentWeather.humidityPct}% · ${esc(d.city.location.timezone)}</p>
									</div>`
									: ""
							}
							${
								d.news
									? `<div class="info-card">
										<span class="provider-pill prov-apify">LIVE NEWS (${d.news.items.length})</span>
										<ul class="compact-list">${d.news.items
											.slice(0, 4)
											.map(
												(n) =>
													`<li><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)}</a> <span class="mono-meta">${esc(n.source)}</span></li>`,
											)
											.join("")}</ul>
									</div>`
									: ""
							}
							${
								d.github
									? `<div class="info-card">
										<span class="provider-pill prov-apyhub">GITHUB REPOS (${d.github.items.length})</span>
										<ul class="compact-list">${d.github.items
											.slice(0, 4)
											.map(
												(g) =>
													`<li><a href="${esc(g.url)}" target="_blank" rel="noopener noreferrer"><strong>${esc(g.name)}</strong></a> <span class="mono-meta">★ ${fmtCount(g.stars)} · ${esc(g.language)}</span></li>`,
											)
											.join("")}</ul>
									</div>`
									: ""
							}
							${
								d.arxiv
									? `<div class="info-card">
										<span class="provider-pill prov-edge">ARXIV AI PAPERS (${d.arxiv.items.length})</span>
										<ul class="compact-list">${d.arxiv.items
											.slice(0, 3)
											.map(
												(p) =>
													`<li><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a></li>`,
											)
											.join("")}</ul>
									</div>`
									: ""
							}
							${
								d.jobs
									? `<div class="info-card">
										<span class="provider-pill prov-blotato">OPEN LIVE JOBS (${d.jobs.count})</span>
										<ul class="compact-list">${
											d.jobs.jobs.length > 0
												? d.jobs.jobs
														.slice(0, 4)
														.map(
															(j) =>
																`<li><a href="${esc(j.url)}" target="_blank" rel="noopener noreferrer">${esc(j.title)}</a> <span class="mono-meta">${esc(j.company)}</span></li>`,
														)
														.join("")
												: `<li>No open jobs matched "${esc(d.keyword)}" — try "engineer" or "ai".</li>`
										}</ul>
									</div>`
									: ""
							}
						</div>
						${
							matchingCatalog.length > 0
								? `<div class="subpanel">
									<div class="subpanel-head"><h4>Direct Mega-List APIs Matching "${esc(d.keyword)}"</h4></div>
									<div class="mega-strip-grid">${matchingCatalog
										.map(
											(a) =>
												`<button type="button" class="mega-mini-card" data-launch-api="${esc(a.id)}"><span class="mega-mini-top"><span class="mega-mini-title">${esc(a.title)}</span><span class="provider-pill prov-${esc(a.provider)}">${esc(a.provider)}</span></span><span class="mega-mini-meta">${esc(a.id)}</span></button>`,
										)
										.join("")}</div>
								</div>`
								: ""
						}
					`;
					bindMegaStripEvents(out);
				} catch (error) {
					out.innerHTML = `<p class="empty-note">Error: ${esc(error.message)}</p>`;
				} finally {
					btn.disabled = false;
				}
			};
			document.getElementById("orch-form").addEventListener("submit", (e) => {
				e.preventDefault();
				run(document.getElementById("orch-query").value);
			});
			stageEl.querySelectorAll("[data-orch-preset]").forEach((b) => {
				b.addEventListener("click", () => {
					document.getElementById("orch-query").value = b.dataset.orchPreset;
					run(b.dataset.orchPreset);
				});
			});
			run(document.getElementById("orch-query").value);
			return;
		}

		if (appId === "seo") {
			const run = async (urlVal) => {
				const out = document.getElementById("seo-results");
				const btn = document.getElementById("seo-submit");
				out.innerHTML = `<p class="empty-note">Auditing ${esc(urlVal)} live (HTML, headers, robots.txt, DNS, SPF/DMARC)...</p>`;
				btn.disabled = true;
				try {
					const res = await fetch("/api/app/seo-audit", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ url: urlVal }),
					});
					const json = await res.json();
					if (!json.ok) {
						throw new Error(json.error);
					}
					const d = json.data;
					out.innerHTML = `
						<div class="grade-banner">
							<div class="grade-badge">
								<span class="grade-letter">${esc(d.grade)}</span>
								<span class="grade-score tabular">${d.score} / 100</span>
							</div>
							<div class="grade-meta">
								<h4>${esc(d.summary.title || d.domain)}</h4>
								<code class="inspector-endpoint">${esc(d.finalUrl)}</code>
								<p class="muted-copy">${esc(d.summary.description || "No meta description detected.")}</p>
								<div class="inline-stats">
									<span>HTTP ${d.httpStatus}</span>
									<span>${d.latencyMs}ms</span>
									<span>${fmtCount(d.summary.wordCount)} words</span>
									<span>${d.summary.imagesWithAlt}/${d.summary.imageCount} imgs w/ alt</span>
									<span>Server: ${esc(d.summary.server)}</span>
								</div>
							</div>
						</div>
						<div class="table-scroll">
							<table class="ledger-table">
								<thead><tr><th>Pillar</th><th>Audit Check</th><th>Status</th><th>Details</th><th class="num">Points</th></tr></thead>
								<tbody>
									${d.checks
										.map(
											(c) => `<tr>
												<td><span class="mono-meta">${esc(c.pillar)}</span></td>
												<td><strong>${esc(c.label)}</strong></td>
												<td><span class="provider-pill ${c.status === "pass" ? "prov-edge" : c.status === "warn" ? "prov-apimesa" : "prov-blotato"}">${esc(c.status.toUpperCase())}</span></td>
												<td>${esc(c.detail)}</td>
												<td class="num">${c.earned}/${c.weight}</td>
											</tr>`,
										)
										.join("")}
								</tbody>
							</table>
						</div>
					`;
				} catch (error) {
					out.innerHTML = `<p class="empty-note">Audit error: ${esc(error.message)}</p>`;
				} finally {
					btn.disabled = false;
				}
			};
			document.getElementById("seo-form").addEventListener("submit", (e) => {
				e.preventDefault();
				run(document.getElementById("seo-url").value);
			});
			stageEl.querySelectorAll("[data-seo-preset]").forEach((b) => {
				b.addEventListener("click", () => {
					document.getElementById("seo-url").value = b.dataset.seoPreset;
					run(b.dataset.seoPreset);
				});
			});
			run(document.getElementById("seo-url").value);
			return;
		}

		if (appId === "leads") {
			const renderCrmTable = () => {
				document.getElementById("crm-count").textContent = String(crmLeads.length);
				const wrap = document.getElementById("crm-table-wrap");
				if (crmLeads.length === 0) {
					wrap.innerHTML = `<p class="empty-note">No saved leads yet. Enrich a company above and click "Save to CRM".</p>`;
					return;
				}
				wrap.innerHTML = `
					<table class="ledger-table">
						<thead><tr><th>Company</th><th>Domain</th><th>Mail Provider</th><th>Tech Stack</th><th>Emails / Socials</th><th></th></tr></thead>
						<tbody>
							${crmLeads
								.map(
									(l, idx) => `<tr>
										<td><strong>${esc(l.companyName)}</strong></td>
										<td><code>${esc(l.domain)}</code></td>
										<td>${esc(l.emailProvider)}</td>
										<td>${
											l.techStack
												.slice(0, 4)
												.map((t) => esc(t.name))
												.join(", ") || "—"
										}</td>
										<td>${l.emails.length} email · ${l.socials.length} social</td>
										<td><button type="button" class="btn-ghost btn-xs" data-del-lead="${idx}">Remove</button></td>
									</tr>`,
								)
								.join("")}
						</tbody>
					</table>
				`;
				wrap.querySelectorAll("[data-del-lead]").forEach((btn) => {
					btn.addEventListener("click", () => {
						crmLeads.splice(Number(btn.dataset.delLead), 1);
						saveJson(CRM_STORAGE_KEY, crmLeads);
						renderCrmTable();
					});
				});
			};

			const runEnrich = async (domainVal) => {
				const out = document.getElementById("lead-results");
				const btn = document.getElementById("lead-submit");
				out.innerHTML = `<p class="empty-note">Enriching ${esc(domainVal)} live (MX records, DNS TXT SaaS, tech stack, socials, emails)...</p>`;
				btn.disabled = true;
				try {
					const res = await fetch("/api/app/lead-enrich", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ domain: domainVal }),
					});
					const json = await res.json();
					if (!json.ok) {
						throw new Error(json.error);
					}
					const d = json.data;
					lastEnrichedLead = d;
					out.innerHTML = `
						<div class="info-card">
							<div class="subpanel-head">
								<div>
									<span class="provider-pill prov-edge">ENRICHED IN ${d.latencyMs}ms</span>
									<h4>${esc(d.companyName)} <span class="mono-meta">(${esc(d.domain)})</span></h4>
									<p class="muted-copy">${esc(d.tagline)}</p>
								</div>
								<button type="button" class="btn-secondary btn-sm" id="save-lead-crm-btn">+ Save to CRM</button>
							</div>
							<div class="metric-row">
								<div class="metric-box"><span class="tele-label">Email Infrastructure</span><strong>${esc(d.emailProvider)}</strong></div>
								<div class="metric-box"><span class="tele-label">Detected Tech</span><strong>${d.techStack.length} signals</strong></div>
								<div class="metric-box"><span class="tele-label">Social Profiles</span><strong>${d.socials.length} found</strong></div>
								<div class="metric-box"><span class="tele-label">Public Emails</span><strong>${d.emails.length} found</strong></div>
							</div>
							<div class="tag-cloud">
								${d.techStack.map((t) => `<span class="provider-pill prov-apify">${esc(t.name)}</span>`).join("")}
								${d.verifiedWorkspaceTools.map((w) => `<span class="provider-pill prov-apimesa">DNS: ${esc(w)}</span>`).join("")}
							</div>
							${
								d.socials.length > 0
									? `<div class="inline-links">${d.socials.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.network)} &#8599;</a>`).join(" · ")}</div>`
									: ""
							}
							${
								d.emails.length > 0
									? `<div class="mono-meta">Emails: ${d.emails.map(esc).join(", ")}</div>`
									: ""
							}
						</div>
					`;
					document.getElementById("save-lead-crm-btn").addEventListener("click", () => {
						if (!lastEnrichedLead) {
							return;
						}
						if (!crmLeads.some((x) => x.domain === lastEnrichedLead.domain)) {
							crmLeads.unshift(lastEnrichedLead);
							saveJson(CRM_STORAGE_KEY, crmLeads);
							renderCrmTable();
						}
					});
				} catch (error) {
					out.innerHTML = `<p class="empty-note">Enrichment error: ${esc(error.message)}</p>`;
				} finally {
					btn.disabled = false;
				}
			};

			document.getElementById("lead-form").addEventListener("submit", (e) => {
				e.preventDefault();
				runEnrich(document.getElementById("lead-domain").value);
			});
			document.getElementById("crm-export-csv").addEventListener("click", () => {
				if (crmLeads.length === 0) {
					return;
				}
				const header = ["Company", "Domain", "Email Provider", "Tech Stack", "Socials", "Emails"];
				const rows = crmLeads.map((l) => [
					l.companyName,
					l.domain,
					l.emailProvider,
					l.techStack.map((t) => t.name).join("; "),
					l.socials.map((s) => s.url).join("; "),
					l.emails.join("; "),
				]);
				const csv = [header, ...rows]
					.map((r) => r.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(","))
					.join("\n");
				const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
				const a = document.createElement("a");
				a.href = URL.createObjectURL(blob);
				a.download = "api-mega-hub-leads.csv";
				a.click();
				URL.revokeObjectURL(a.href);
			});
			document.getElementById("crm-clear-btn").addEventListener("click", () => {
				crmLeads = [];
				saveJson(CRM_STORAGE_KEY, crmLeads);
				renderCrmTable();
			});
			["utm-url", "utm-source", "utm-medium", "utm-campaign"].forEach((id) => {
				document.getElementById(id).addEventListener("input", updateUtm);
			});
			document.getElementById("utm-copy-btn").addEventListener("click", () => {
				navigator.clipboard
					?.writeText(document.getElementById("utm-preview").textContent || "")
					.catch(() => {});
			});

			renderCrmTable();
			updateUtm();
			runEnrich(document.getElementById("lead-domain").value);
			return;
		}

		if (appId === "jobs") {
			const runJobs = async () => {
				const q = document.getElementById("jobs-q").value;
				const cat = document.getElementById("jobs-cat").value;
				const out = document.getElementById("jobs-results");
				const btn = document.getElementById("jobs-submit");
				out.innerHTML = `<p class="empty-note">Fetching live job openings...</p>`;
				btn.disabled = true;
				try {
					const res = await fetch(
						`/api/app/jobs?q=${encodeURIComponent(q)}&category=${encodeURIComponent(cat)}`,
					);
					const json = await res.json();
					if (!json.ok) {
						throw new Error(json.error);
					}
					const d = json.data;
					const savedSet = new Set(savedJobs);
					out.innerHTML = `
						<div class="pane-caption" style="margin-bottom:10px">${d.count} live openings fetched in ${d.latencyMs}ms · ${savedJobs.length} bookmarked</div>
						<div class="jobs-grid">
							${d.jobs
								.slice(0, 24)
								.map(
									(j) => `
								<div class="info-card">
									<div class="api-row-top">
										<span class="provider-pill ${j.remote ? "prov-edge" : "prov-apyhub"}">${j.remote ? "REMOTE" : "HYBRID/ONSITE"}</span>
										<span class="mono-meta">${esc(j.source)}</span>
									</div>
									<h4>${esc(j.title)}</h4>
									<p class="muted-copy"><strong>${esc(j.company)}</strong> · ${esc(j.location)}${j.salary ? ` · ${esc(j.salary)}` : ""}</p>
									<div class="card-foot-actions">
										<button type="button" class="btn-ghost btn-xs" data-save-job="${esc(j.id)}">${savedSet.has(j.id) ? "★ Saved" : "☆ Save"}</button>
										<a href="${esc(j.url)}" target="_blank" rel="noopener noreferrer" class="btn-outline btn-xs">Apply &#8599;</a>
									</div>
								</div>
							`,
								)
								.join("")}
						</div>
					`;
					out.querySelectorAll("[data-save-job]").forEach((b) => {
						b.addEventListener("click", () => {
							const id = b.dataset.saveJob;
							if (savedJobs.includes(id)) {
								savedJobs = savedJobs.filter((x) => x !== id);
							} else {
								savedJobs.push(id);
							}
							saveJson(SAVED_JOBS_KEY, savedJobs);
							b.textContent = savedJobs.includes(id) ? "★ Saved" : "☆ Save";
						});
					});
				} catch (error) {
					out.innerHTML = `<p class="empty-note">Jobs error: ${esc(error.message)}</p>`;
				} finally {
					btn.disabled = false;
				}
			};
			document.getElementById("jobs-form").addEventListener("submit", (e) => {
				e.preventDefault();
				runJobs();
			});
			document.getElementById("jobs-cat").addEventListener("change", runJobs);
			runJobs();
			return;
		}

		if (appId === "intel") {
			let currentTab = "news";
			const runIntel = async () => {
				const q = document.getElementById("intel-q").value;
				const out = document.getElementById("intel-results");
				out.innerHTML = `<p class="empty-note">Fetching live ${esc(currentTab)} feed...</p>`;
				try {
					const res = await fetch(
						`/api/app/intel?tab=${encodeURIComponent(currentTab)}&q=${encodeURIComponent(q)}`,
					);
					const json = await res.json();
					if (!json.ok) {
						throw new Error(json.error);
					}
					const d = json.data;
					if (currentTab === "arxiv") {
						out.innerHTML = `
							<div class="pane-caption" style="margin-bottom:10px">${d.items.length} live arXiv papers (${d.latencyMs}ms)</div>
							<div class="intel-list">
								${d.items
									.map(
										(p) => `<div class="info-card">
											<h4><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a></h4>
											<p class="mono-meta">${p.authors.map(esc).join(", ")} · ${esc(p.published.slice(0, 10))}</p>
											<p class="muted-copy">${esc(p.summary)}…</p>
											<div class="card-foot-actions">
												<a href="${esc(p.pdfUrl)}" target="_blank" rel="noopener noreferrer" class="btn-outline btn-xs">Open PDF &#8599;</a>
											</div>
										</div>`,
									)
									.join("")}
							</div>
						`;
					} else if (currentTab === "github") {
						out.innerHTML = `
							<div class="pane-caption" style="margin-bottom:10px">${d.items.length} live GitHub repositories (${d.latencyMs}ms)</div>
							<div class="jobs-grid">
								${d.items
									.map(
										(r) => `<div class="info-card">
											<div class="api-row-top">
												<span class="provider-pill prov-apify">${esc(r.language)}</span>
												<span class="mono-meta">★ ${fmtCount(r.stars)} · Forks ${fmtCount(r.forks)}</span>
											</div>
											<h4><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.name)}</a></h4>
											<p class="muted-copy">${esc(r.description || "Open-source repository")}</p>
										</div>`,
									)
									.join("")}
							</div>
						`;
					} else {
						out.innerHTML = `
							<div class="pane-caption" style="margin-bottom:10px">${d.items.length} live headlines (${d.latencyMs}ms)</div>
							<div class="intel-list">
								${d.items
									.map(
										(n) => `<div class="info-card">
											<div class="api-row-top">
												<span class="provider-pill prov-apimesa">${esc(n.source)}</span>
												${n.score !== null ? `<span class="mono-meta">${n.score} pts · ${n.comments} comments</span>` : ""}
											</div>
											<h4><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)}</a></h4>
											${n.summary ? `<p class="muted-copy">${esc(n.summary)}</p>` : ""}
										</div>`,
									)
									.join("")}
							</div>
						`;
					}
				} catch (error) {
					out.innerHTML = `<p class="empty-note">Intel error: ${esc(error.message)}</p>`;
				}
			};
			stageEl.querySelectorAll("[data-intel-tab]").forEach((b) => {
				b.addEventListener("click", () => {
					stageEl
						.querySelectorAll("[data-intel-tab]")
						.forEach((x) => x.classList.remove("is-active"));
					b.classList.add("is-active");
					currentTab = b.dataset.intelTab;
					runIntel();
				});
			});
			document.getElementById("intel-form").addEventListener("submit", (e) => {
				e.preventDefault();
				runIntel();
			});
			runIntel();
			return;
		}

		if (appId === "creator") {
			const runCreator = async () => {
				const urlVal = document.getElementById("creator-url").value;
				const angle = document.getElementById("creator-angle").value;
				const out = document.getElementById("creator-results");
				const btn = document.getElementById("creator-submit");
				out.innerHTML = `<p class="empty-note">Fetching live video/page metadata and drafting multi-platform posts...</p>`;
				btn.disabled = true;
				try {
					const res = await fetch("/api/app/creator-video", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ url: urlVal, angle }),
					});
					const json = await res.json();
					if (!json.ok) {
						throw new Error(json.error);
					}
					const d = json.data;
					const platforms = [
						{ key: "x", name: "X / Twitter Post", limit: 280 },
						{ key: "linkedin", name: "LinkedIn Post", limit: 3000 },
						{ key: "instagram", name: "Instagram Caption", limit: 2200 },
						{ key: "shortScript", name: "TikTok / Reels Hook Script", limit: 1000 },
					];
					out.innerHTML = `
						<div class="creator-preview">
							${d.thumbnail ? `<img src="${esc(d.thumbnail)}" alt="${esc(d.title)}" class="creator-thumb" />` : ""}
							<div>
								<span class="provider-pill prov-blotato">${esc(d.sourceType.toUpperCase())} · ${d.latencyMs}ms</span>
								<h4>${esc(d.title)}</h4>
								<p class="muted-copy">Creator: <strong>${esc(d.author)}</strong></p>
								<div class="tag-cloud">${d.hashtags.map((h) => `<span class="provider-pill prov-apyhub">#${esc(h)}</span>`).join("")}</div>
							</div>
						</div>
						<div class="jobs-grid">
							${platforms
								.map((p) => {
									const txt = d.drafts[p.key] || "";
									return `<div class="info-card">
										<div class="subpanel-head">
											<strong>${esc(p.name)}</strong>
											<span class="mono-meta">${txt.length} / ${p.limit} chars</span>
										</div>
										<textarea class="mono-textarea" rows="6">${esc(txt)}</textarea>
										<div class="card-foot-actions">
											<button type="button" class="btn-outline btn-xs" data-copy-draft="${esc(p.key)}">Copy Draft</button>
										</div>
									</div>`;
								})
								.join("")}
						</div>
					`;
					out.querySelectorAll("[data-copy-draft]").forEach((b) => {
						b.addEventListener("click", () => {
							const ta = b.closest(".info-card").querySelector("textarea");
							navigator.clipboard?.writeText(ta.value).catch(() => {});
							b.textContent = "Copied";
							setTimeout(() => (b.textContent = "Copy Draft"), 1200);
						});
					});
				} catch (error) {
					out.innerHTML = `<p class="empty-note">Creator Studio error: ${esc(error.message)}</p>`;
				} finally {
					btn.disabled = false;
				}
			};
			document.getElementById("creator-form").addEventListener("submit", (e) => {
				e.preventDefault();
				runCreator();
			});
			runCreator();
			return;
		}

		if (appId === "ecommerce") {
			const runEcom = async () => {
				const out = document.getElementById("ecom-results");
				const btn = document.getElementById("ecom-submit");
				out.innerHTML = `<p class="empty-note">Scanning product page &amp; fetching live exchange rates...</p>`;
				btn.disabled = true;
				try {
					const res = await fetch("/api/app/product-scan", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							url: document.getElementById("ecom-url").value,
							amount: Number(document.getElementById("ecom-amount").value) || 99,
							currency: document.getElementById("ecom-curr").value,
						}),
					});
					const json = await res.json();
					if (!json.ok) {
						throw new Error(json.error);
					}
					const d = json.data;
					out.innerHTML = `
						${
							d.product
								? `<div class="info-card">
									<span class="provider-pill prov-edge">${d.product.hasJsonLdProduct ? "JSON-LD PRODUCT DETECTED" : "LIVE PAGE EXTRACTED"} · ${d.latencyMs}ms</span>
									<h4>${esc(d.product.name)}</h4>
									<p class="muted-copy">${esc(d.product.description.slice(0, 220))}</p>
									<div class="inline-stats">
										<span>Brand: ${esc(d.product.brand)}</span>
										<span>Status: ${esc(d.product.availability)}</span>
										${d.product.detectedPrice !== null ? `<span>Detected Price: <strong>${d.product.detectedPrice} ${esc(d.product.detectedCurrency)}</strong></span>` : ""}
									</div>
								</div>`
								: ""
						}
						<div class="subpanel">
							<div class="subpanel-head">
								<h4>Live Multi-Currency Price Matrix (${d.pricing.amount} ${esc(d.pricing.baseCurrency)})</h4>
								<span class="mono-meta">${esc(d.pricing.updatedAt)}</span>
							</div>
							<div class="fx-grid">
								${d.pricing.conversions
									.map(
										(c) => `<div class="metric-box">
											<span class="tele-label">${esc(c.currency)} (×${c.rate})</span>
											<strong class="tabular">${c.converted.toLocaleString()} ${esc(c.currency)}</strong>
										</div>`,
									)
									.join("")}
							</div>
						</div>
					`;
				} catch (error) {
					out.innerHTML = `<p class="empty-note">Product scanner error: ${esc(error.message)}</p>`;
				} finally {
					btn.disabled = false;
				}
			};
			document.getElementById("ecom-form").addEventListener("submit", (e) => {
				e.preventDefault();
				runEcom();
			});
			runEcom();
			return;
		}

		if (appId === "city") {
			const runCity = async (cityVal) => {
				const out = document.getElementById("city-results");
				const btn = document.getElementById("city-submit");
				out.innerHTML = `<p class="empty-note">Fetching live geocoding, weather, 5-day forecast &amp; Wikipedia brief for ${esc(cityVal)}...</p>`;
				btn.disabled = true;
				try {
					const res = await fetch(`/api/app/city-brief?city=${encodeURIComponent(cityVal)}`);
					const json = await res.json();
					if (!json.ok) {
						throw new Error(json.error);
					}
					const d = json.data;
					out.innerHTML = `
						<div class="info-card">
							<div class="subpanel-head">
								<div>
									<span class="provider-pill prov-apify">${esc(d.location.country)} · ${esc(d.location.timezone)} · ${d.latencyMs}ms</span>
									<h4>${esc(d.location.name)}${d.location.region ? `, ${esc(d.location.region)}` : ""}</h4>
									${d.wiki ? `<p class="muted-copy">${esc(d.wiki.extract)}</p>` : ""}
								</div>
								<div class="weather-hero">
									<strong class="tabular">${d.currentWeather.tempC}°C</strong>
									<span>${esc(d.currentWeather.condition)}</span>
								</div>
							</div>
							<div class="metric-row">
								<div class="metric-box"><span class="tele-label">Coordinates</span><strong class="tabular">${d.location.latitude.toFixed(2)}, ${d.location.longitude.toFixed(2)}</strong></div>
								<div class="metric-box"><span class="tele-label">Humidity / Wind</span><strong class="tabular">${d.currentWeather.humidityPct}% · ${d.currentWeather.windKmh} km/h</strong></div>
								<div class="metric-box"><span class="tele-label">Population</span><strong class="tabular">${fmtCount(d.location.population)}</strong></div>
								<div class="metric-box"><span class="tele-label">USD → PHP / EUR</span><strong class="tabular">${d.fxSnapshotUsd.PHP?.toFixed(2) ?? "—"} / ${d.fxSnapshotUsd.EUR?.toFixed(2) ?? "—"}</strong></div>
							</div>
							<div class="forecast-row">
								${d.forecast
									.map(
										(day) => `<div class="forecast-day">
											<span class="mono-meta">${esc(day.date)}</span>
											<strong>${day.maxC}° / ${day.minC}°</strong>
											<span class="muted-inline">${esc(day.condition)} · ${day.rainChance ?? 0}% rain</span>
										</div>`,
									)
									.join("")}
							</div>
						</div>
					`;
				} catch (error) {
					out.innerHTML = `<p class="empty-note">City brief error: ${esc(error.message)}</p>`;
				} finally {
					btn.disabled = false;
				}
			};

			document.getElementById("city-form").addEventListener("submit", (e) => {
				e.preventDefault();
				runCity(document.getElementById("city-input").value);
			});
			stageEl.querySelectorAll("[data-city-preset]").forEach((b) => {
				b.addEventListener("click", () => {
					document.getElementById("city-input").value = b.dataset.cityPreset;
					runCity(b.dataset.cityPreset);
				});
			});
			["re-price", "re-down", "re-rate", "re-rent"].forEach((id) => {
				document.getElementById(id).addEventListener("input", updateMortgage);
			});
			updateMortgage();
			runCity(document.getElementById("city-input").value);
			return;
		}

		if (appId === "sports") {
			const runSports = async (league) => {
				const out = document.getElementById("sports-results");
				out.innerHTML = `<p class="empty-note">Fetching live ${esc(league.toUpperCase())} scoreboard from ESPN...</p>`;
				try {
					const res = await fetch(`/api/app/sports?league=${encodeURIComponent(league)}`);
					const json = await res.json();
					if (!json.ok) {
						throw new Error(json.error);
					}
					const d = json.data;
					if (d.events.length === 0) {
						out.innerHTML = `<p class="empty-note">No scheduled ${esc(d.league)} games right now. Switch leagues above to see live scores.</p>`;
						return;
					}
					out.innerHTML = `
						<div class="pane-caption" style="margin-bottom:10px">${esc(d.league)} · ${d.count} games fetched live (${d.latencyMs}ms)</div>
						<div class="jobs-grid">
							${d.events
								.map(
									(ev) => `<div class="info-card">
										<div class="subpanel-head">
											<span class="provider-pill ${ev.state === "in" ? "prov-blotato" : "prov-apyhub"}">${esc(ev.status || "Scheduled")}</span>
											<span class="mono-meta">${esc(ev.venue.slice(0, 26))}</span>
										</div>
										<div class="score-line"><span>${esc(ev.awayTeam)}</span><strong class="tabular">${esc(ev.awayScore)}</strong></div>
										<div class="score-line"><span>${esc(ev.homeTeam)}</span><strong class="tabular">${esc(ev.homeScore)}</strong></div>
									</div>`,
								)
								.join("")}
						</div>
					`;
				} catch (error) {
					out.innerHTML = `<p class="empty-note">Sports error: ${esc(error.message)}</p>`;
				}
			};
			stageEl.querySelectorAll("[data-league]").forEach((b) => {
				b.addEventListener("click", () => {
					stageEl.querySelectorAll("[data-league]").forEach((x) => x.classList.remove("is-active"));
					b.classList.add("is-active");
					runSports(b.dataset.league);
				});
			});
			runSports("nba");
			return;
		}

		if (appId === "games") {
			const runGames = async () => {
				const q = document.getElementById("games-q").value;
				const out = document.getElementById("games-results");
				const btn = document.getElementById("games-submit");
				out.innerHTML = `<p class="empty-note">Fetching live Steam deals &amp; free-to-play titles...</p>`;
				btn.disabled = true;
				try {
					const res = await fetch(`/api/app/games?q=${encodeURIComponent(q)}`);
					const json = await res.json();
					if (!json.ok) {
						throw new Error(json.error);
					}
					const d = json.data;
					out.innerHTML = `
						<div class="pane-caption" style="margin-bottom:10px">${d.deals.length} live Steam Store titles · ${d.freeGames.length} free-to-play games (${d.latencyMs}ms)</div>
						<div class="jobs-grid">
							${d.deals
								.slice(0, 9)
								.map(
									(g) => `<div class="info-card">
										<div class="api-row-top">
											<span class="provider-pill ${g.savingsPct > 0 ? "prov-edge" : "prov-apimesa"}">${g.savingsPct > 0 ? `-${g.savingsPct}% OFF` : "STEAM"}</span>
											<span class="mono-meta">${g.salePrice === "Free / TBA" ? "Free / TBA" : `$${esc(g.salePrice)}`}${g.savingsPct > 0 && g.normalPrice ? ` (was $${esc(g.normalPrice)})` : ""}</span>
										</div>
										<h4><a href="${esc(g.url)}" target="_blank" rel="noopener noreferrer">${esc(g.title)}</a></h4>
										<p class="mono-meta">Steam Store · Metacritic: ${esc(g.metacritic || "N/A")}</p>
									</div>`,
								)
								.join("")}
							${d.freeGames
								.slice(0, 9)
								.map(
									(g) => `<div class="info-card">
										<div class="api-row-top">
											<span class="provider-pill prov-apify">FREE TO PLAY</span>
											<span class="mono-meta">${esc(g.genre)}</span>
										</div>
										<h4><a href="${esc(g.url)}" target="_blank" rel="noopener noreferrer">${esc(g.title)}</a></h4>
										<p class="muted-copy">${esc(g.description.slice(0, 120))}</p>
									</div>`,
								)
								.join("")}
						</div>
					`;
				} catch (error) {
					out.innerHTML = `<p class="empty-note">Games error: ${esc(error.message)}</p>`;
				} finally {
					btn.disabled = false;
				}
			};
			document.getElementById("games-form").addEventListener("submit", (e) => {
				e.preventDefault();
				runGames();
			});
			runGames();
			return;
		}

		if (appId === "mcp") {
			const renderMcp = () => {
				const actors =
					document.getElementById("mcp-actors-input").value.trim() || "apify/rag-web-browser";
				const client = document.getElementById("mcp-client-select").value;
				const cfg =
					client === "codex"
						? `[mcp_servers.apify_mega_hub]\ncommand = "npx"\nargs = ["-y", "@apify/actors-mcp-server", "--actors", "${actors}"]\nenv = { APIFY_TOKEN = "YOUR_APIFY_TOKEN" }`
						: JSON.stringify(
								{
									mcpServers: {
										"apify-mega-hub": {
											command: "npx",
											args: ["-y", "@apify/actors-mcp-server", "--actors", actors],
											env: { APIFY_TOKEN: "YOUR_APIFY_TOKEN" },
										},
									},
								},
								null,
								2,
							);
				document.getElementById("mcp-config-pre").innerHTML = `<code>${esc(cfg)}</code>`;
			};
			document.getElementById("mcp-actors-input").addEventListener("input", renderMcp);
			document.getElementById("mcp-client-select").addEventListener("change", renderMcp);
			document.getElementById("mcp-copy-btn").addEventListener("click", () => {
				navigator.clipboard
					?.writeText(document.getElementById("mcp-config-pre").textContent || "")
					.catch(() => {});
			});
			document.getElementById("open-edge-suite-btn").addEventListener("click", () => {
				ctx.switchWorkspace("edge");
			});
			renderMcp();
		}
	}

	navEl.addEventListener("click", (e) => {
		const btn = e.target.closest("[data-app-id]");
		if (!btn) {
			return;
		}
		selectApp(btn.dataset.appId);
	});

	renderRail();
	if (!loadedApps.has("orchestrate")) {
		loadedApps.add("orchestrate");
		selectApp("orchestrate");
	}

	return {
		refreshMegaStrip: () => {
			renderRail();
			const slot = document.getElementById("app-mega-strip-slot");
			const mod = APP_MODULES.find((m) => m.id === activeAppId);
			if (slot && mod) {
				slot.innerHTML = renderMegaStrip(mod.categories);
				bindMegaStripEvents(slot);
			}
		},
	};
}
