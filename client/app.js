/* ==========================================================================
   API Mega Hub — Unified Client Workbench
   Integrates all 9,766 verified working APIs + 14 Zero-Key Cloudflare Edge APIs
   ========================================================================== */

import { initAppsSuite } from "./apps-ui.js";

const VAULT_STORAGE_KEY = "api_mega_hub_vault_v1";
const THEME_STORAGE_KEY = "api_mega_hub_theme_v1";
const PAGE_SIZE = 40;

const state = {
	meta: null,
	allApis: [],
	filteredApis: [],
	page: 1,
	providerFilter: "all",
	categoryFilter: "all",
	sortBy: "active",
	verifiedOnly: false,
	searchQuery: "",
	selectedApi: null,
	selectedInspectData: null,
	currentPayload: {},
	currentOutput: null,
	activeCodeLang: "curl",
	edgeTools: [],
	activeEdgeTool: null,
	pipeline: [],
	vault: { apify: "", apimesa: "", apyhub: "", blotato: "" },
	pulseLoaded: false,
};

// ============================================================================
// Utilities
// ============================================================================

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
	return String(str ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

function fmtNum(n) {
	if (n === null || n === undefined || Number.isNaN(n)) {
		return "—";
	}
	if (n >= 1_000_000) {
		return `${(n / 1_000_000).toFixed(1)}M`;
	}
	if (n >= 1000) {
		return `${(n / 1000).toFixed(1)}K`;
	}
	return Number(n).toLocaleString();
}

function highlightJson(obj) {
	const raw = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
	const escaped = escapeHtml(raw);
	return escaped.replaceAll(
		/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
		(match) => {
			if (match.startsWith('"')) {
				if (match.endsWith(":")) {
					return `<span class="json-key">${match}</span>`;
				}
				return `<span class="json-str">${match}</span>`;
			}
			if (/true|false|null/.test(match)) {
				return `<span class="json-bool">${match}</span>`;
			}
			return `<span class="json-num">${match}</span>`;
		},
	);
}

function renderSimpleMarkdown(md) {
	if (!md) {
		return '<p class="empty-note">No upstream README provided for this API.</p>';
	}
	let html = escapeHtml(md);
	html = html.replaceAll(
		/```[\w-]*\n([\s\S]*?)```/g,
		(_, code) => `<pre><code>${code}</code></pre>`,
	);
	html = html.replaceAll(/`([^`]+)`/g, "<code>$1</code>");
	html = html.replaceAll(/^###\s+(.+)$/gm, "<h3>$1</h3>");
	html = html.replaceAll(/^##\s+(.+)$/gm, "<h2>$1</h2>");
	html = html.replaceAll(/^#\s+(.+)$/gm, "<h1>$1</h1>");
	html = html.replaceAll(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
	html = html.replaceAll(
		/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
		'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
	);
	html = html.replaceAll(/\n{2,}/g, "</p><p>");
	return `<p>${html}</p>`;
}

function unpackRow(row, meta) {
	const id = row[0];
	const provider = meta.providers[row[1]];
	const title = row[2];
	const desc = row[3];
	const categories = row[4].map((i) => meta.categories[i]);
	const pricing = meta.pricing[row[5]] || "FREE";
	const verified = Boolean(row[6]);
	const runs = row[7] || 0;
	const users30 = row[8] || 0;
	const rating = row[9];
	const successRate = row[10];
	const icon = row[11] || "";
	const endpoint = row[12] || "";
	const edgeToolId = row[13] || "";

	let docsUrl = "https://apimesa.com";
	let displayEndpoint = endpoint;
	if (provider === "apify") {
		const [u, n] = id.split("~");
		docsUrl = `https://apify.com/${u}/${n}`;
		displayEndpoint = `POST https://api.apify.com/v2/acts/${id}/run-sync-get-dataset-items`;
	} else if (provider === "apyhub") {
		const slug = id.replace(/^apyhub:/, "");
		docsUrl = `https://apyhub.com/utility/${slug}`;
		displayEndpoint = `POST https://api.apyhub.com/utility/${slug}`;
	} else if (provider === "apimesa") {
		docsUrl = "https://apimesa.com";
		displayEndpoint = `POST https://apimesa.com${endpoint || `/api/v1/${id.replace(/^apimesa:/, "")}`}`;
	} else if (provider === "blotato") {
		docsUrl = "https://www.blotato.com/social-media-scheduler";
		displayEndpoint = "GET https://backend.blotato.com/v2/users/me/accounts";
	}

	return {
		id,
		provider,
		title,
		desc,
		categories,
		pricing,
		verified,
		runs,
		users30,
		rating,
		successRate,
		icon,
		endpoint,
		displayEndpoint,
		docsUrl,
		edgeToolId,
		searchHaystack: `${title} ${id} ${desc} ${categories.join(" ")} ${provider}`.toLowerCase(),
	};
}

// ============================================================================
// Vault & Theme Persistence
// ============================================================================

function loadVault() {
	try {
		const raw = localStorage.getItem(VAULT_STORAGE_KEY);
		if (raw) {
			const parsed = JSON.parse(raw);
			state.vault = {
				apify: parsed.apify || "",
				apimesa: parsed.apimesa || "",
				apyhub: parsed.apyhub || "",
				blotato: parsed.blotato || "",
			};
		}
	} catch {
		// ignore storage errors
	}
	updateVaultUI();
}

function saveVault() {
	try {
		localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(state.vault));
	} catch {
		// ignore storage errors
	}
	updateVaultUI();
}

function updateVaultUI() {
	const count = Object.values(state.vault).filter((v) => v && v.trim().length > 0).length;
	$("vault-count").textContent = `${count}/4`;
	$("vault-dot").classList.toggle("is-connected", count > 0);
	$("key-apify").value = state.vault.apify;
	$("key-apimesa").value = state.vault.apimesa;
	$("key-apyhub").value = state.vault.apyhub;
	$("key-blotato").value = state.vault.blotato;
}

function initTheme() {
	const saved = localStorage.getItem(THEME_STORAGE_KEY) || "paper";
	document.documentElement.dataset.theme = saved;
	$("theme-toggle-label").textContent = saved === "paper" ? "Ink" : "Paper";
}

function toggleTheme() {
	const next = document.documentElement.dataset.theme === "paper" ? "ink" : "paper";
	document.documentElement.dataset.theme = next;
	localStorage.setItem(THEME_STORAGE_KEY, next);
	$("theme-toggle-label").textContent = next === "paper" ? "Ink" : "Paper";
}

// ============================================================================
// Workspace Navigation
// ============================================================================

function switchWorkspace(viewName) {
	document.querySelectorAll(".nav-tab").forEach((btn) => {
		btn.classList.toggle("is-active", btn.dataset.view === viewName);
	});
	document.querySelectorAll(".workspace").forEach((sec) => {
		sec.classList.toggle("is-active", sec.id === `view-${viewName}`);
	});
	if (viewName === "pulse" && !state.pulseLoaded) {
		state.pulseLoaded = true;
		loadLivePulse();
	}
}

// ============================================================================
// Catalog Filtering, Sorting & Rendering
// ============================================================================

function applyFilters() {
	const q = state.searchQuery.trim().toLowerCase();
	const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
	const prov = state.providerFilter;
	const cat = state.categoryFilter;
	const verOnly = state.verifiedOnly;

	const out = [];
	for (let i = 0; i < state.allApis.length; i++) {
		const a = state.allApis[i];
		if (prov === "edge-linked") {
			if (!a.edgeToolId) {
				continue;
			}
		} else if (prov !== "all" && a.provider !== prov) {
			continue;
		}
		if (cat !== "all" && !a.categories.includes(cat)) {
			continue;
		}
		if (verOnly && !a.verified) {
			continue;
		}
		if (tokens.length > 0) {
			let match = true;
			for (let t = 0; t < tokens.length; t++) {
				if (!a.searchHaystack.includes(tokens[t])) {
					match = false;
					break;
				}
			}
			if (!match) {
				continue;
			}
		}
		out.push(a);
	}

	const sort = state.sortBy;
	if (sort === "active") {
		out.sort((a, b) => b.users30 - a.users30 || b.runs - a.runs);
	} else if (sort === "runs") {
		out.sort((a, b) => b.runs - a.runs);
	} else if (sort === "success") {
		out.sort((a, b) => (b.successRate ?? -1) - (a.successRate ?? -1) || b.users30 - a.users30);
	} else if (sort === "rating") {
		out.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || b.users30 - a.users30);
	} else if (sort === "alpha") {
		out.sort((a, b) => a.title.localeCompare(b.title));
	}

	state.filteredApis = out;
	state.page = 1;
	renderCatalogPage();
}

function renderCatalogPage() {
	const total = state.filteredApis.length;
	const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	state.page = Math.min(Math.max(1, state.page), totalPages);

	const start = (state.page - 1) * PAGE_SIZE;
	const end = Math.min(start + PAGE_SIZE, total);
	const slice = state.filteredApis.slice(start, end);

	const summary =
		total === 0
			? "No matching APIs found"
			: `Showing ${start + 1}–${end} of ${total.toLocaleString()} working APIs`;
	$("results-summary").textContent = summary;
	$("results-summary-bottom").textContent = summary;
	$("page-indicator").textContent = `${state.page} / ${totalPages}`;

	const disablePrev = state.page <= 1;
	const disableNext = state.page >= totalPages;
	$("prev-page-btn").disabled = disablePrev;
	$("prev-page-btn-bottom").disabled = disablePrev;
	$("next-page-btn").disabled = disableNext;
	$("next-page-btn-bottom").disabled = disableNext;

	const listEl = $("catalog-list");
	if (slice.length === 0) {
		listEl.innerHTML = `<p class="empty-note">No APIs match your current search and filters. Try clearing a filter.</p>`;
		return;
	}

	const selectedId = state.selectedApi?.id;
	const html = slice
		.map((a) => {
			const isSelected = a.id === selectedId;
			const initials = escapeHtml(
				(a.title || a.id)
					.replaceAll(/[^a-zA-Z0-9]/g, "")
					.slice(0, 2)
					.toUpperCase() || "AP",
			);
			const avatar = a.icon
				? `<img src="${escapeHtml(a.icon)}" alt="" loading="lazy" decoding="async" />`
				: initials;
			const edgeBadge = a.edgeToolId
				? `<span class="provider-pill prov-edge">EDGE FREE</span>`
				: "";
			const verBadge = a.verified ? `<span title="Verified creator">✓</span>` : "";
			const cats = a.categories.slice(0, 2).map(escapeHtml).join(" · ");
			const rightStats =
				a.provider === "apify"
					? `
						<span class="stat-metric"><strong>${fmtNum(a.users30)}</strong> 30d users</span>
						<span class="stat-metric">${fmtNum(a.runs)} runs</span>
						${a.successRate !== null && a.successRate !== undefined ? `<span class="stat-metric ${a.successRate >= 85 ? "stat-rate-good" : ""}">${a.successRate}% ok</span>` : ""}
					`
					: `<span class="stat-metric"><strong>LIVE</strong></span><span class="stat-metric">${escapeHtml(a.pricing.replaceAll("_", " "))}</span>`;

			return `
				<button type="button" class="api-row ${isSelected ? "is-selected" : ""}" data-api-id="${escapeHtml(a.id)}" role="option" aria-selected="${isSelected}">
					<span class="api-avatar">${avatar}</span>
					<span class="api-row-main">
						<span class="api-row-top">
							<span class="api-row-title">${escapeHtml(a.title)}</span>
							<span class="provider-pill prov-${a.provider}">${escapeHtml(a.provider)}</span>
							${edgeBadge}
							${verBadge}
						</span>
						<span class="api-row-desc">${escapeHtml(a.desc.length >= 168 ? a.desc.replace(/[,;:\s]+$/, "") + "…" : a.desc)}</span>
						<span class="api-row-meta">
							<span>${escapeHtml(a.id)}</span>
							${cats ? `<span>· ${cats}</span>` : ""}
							${a.rating ? `<span>· ★ ${a.rating}</span>` : ""}
						</span>
					</span>
					<span class="api-row-stats">${rightStats}</span>
				</button>
			`;
		})
		.join("");

	listEl.innerHTML = html;
}

// ============================================================================
// Live API Inspector, Dynamic Schema Form & Execution
// ============================================================================

async function selectApi(api) {
	if (!api) {
		return;
	}
	state.selectedApi = api;
	state.selectedInspectData = null;

	// Highlight row in list
	document.querySelectorAll(".api-row").forEach((el) => {
		const match = el.dataset.apiId === api.id;
		el.classList.toggle("is-selected", match);
		el.setAttribute("aria-selected", String(match));
	});

	// Populate header
	const badges = [
		`<span class="provider-pill prov-${api.provider}">${escapeHtml(api.provider)}</span>`,
		...api.categories
			.slice(0, 3)
			.map((c) => `<span class="provider-pill prov-apyhub">${escapeHtml(c)}</span>`),
	];
	if (api.edgeToolId) {
		badges.push(`<span class="provider-pill prov-edge">ZERO-KEY EDGE READY</span>`);
	}

	$("insp-badges").innerHTML = badges.join("");
	$("insp-title").textContent = api.title;
	$("insp-endpoint").textContent = api.displayEndpoint;
	$("insp-desc").textContent = api.desc;
	$("insp-ext-link").href = api.docsUrl;

	// Edge instant button visibility
	const edgeBtn = $("insp-run-edge-btn");
	edgeBtn.classList.toggle("is-hidden", !api.edgeToolId);

	// Partner endpoint bar visibility
	const partnerBar = $("partner-endpoint-bar");
	if (api.provider === "apify") {
		partnerBar.classList.add("is-hidden");
	} else {
		partnerBar.classList.remove("is-hidden");
		$("partner-method-select").value = api.provider === "blotato" ? "GET" : "POST";
		if (api.provider === "apimesa") {
			$("partner-path-input").value = api.endpoint || `/api/v1/${api.id.replace(/^apimesa:/, "")}`;
		} else if (api.provider === "apyhub") {
			$("partner-path-input").value = `/utility/${api.id.replace(/^apyhub:/, "")}`;
		} else if (api.provider === "blotato") {
			$("partner-path-input").value = "/v2/users/me/accounts";
		}
	}

	// Reset telemetry while loading live
	$("tele-status").textContent = "Probing live...";
	$("tele-reliability").textContent =
		api.successRate !== null && api.successRate !== undefined ? `${api.successRate}%` : "—";
	$("tele-runs").textContent = api.runs ? fmtNum(api.runs) : "Live";
	$("tele-users").textContent = api.users30 ? fmtNum(api.users30) : "Active";
	$("reliability-fill").style.width = `${api.successRate ?? 100}%`;

	if (api.provider === "apify") {
		await inspectApifyLive(api);
	} else {
		await inspectPartnerLive(api);
	}
}

async function inspectApifyLive(api) {
	$("schema-form-fields").innerHTML =
		`<p class="empty-note">Fetching live input schema &amp; telemetry from api.apify.com...</p>`;
	$("readme-content").innerHTML = `<p class="empty-note">Loading live upstream README...</p>`;
	$("output-status-pill").textContent = "Inspecting...";

	try {
		const res = await fetch(`/api/apify/actor/${encodeURIComponent(api.id)}`);
		const json = await res.json();
		if (state.selectedApi?.id !== api.id) {
			return;
		}

		state.selectedInspectData = json;
		if (json.ok && json.actor) {
			const a = json.actor;
			if (a.description) {
				$("insp-desc").textContent = a.description;
			}
			$("tele-status").textContent = `200 OK · ${json.latencyMs}ms`;
			$("tele-reliability").textContent =
				a.successRate !== null && a.successRate !== undefined ? `${a.successRate}%` : "No 30d data";
			$("tele-runs").textContent = fmtNum(a.totalRuns);
			$("tele-users").textContent = fmtNum(a.totalUsers30Days);
			$("reliability-fill").style.width = `${a.successRate ?? 100}%`;

			buildSchemaForm(json.inputSchema);
			$("readme-content").innerHTML = renderSimpleMarkdown(json.readme);
			setOutputData(
				{
					liveInspection: "Succeeded (Zero-Key Upstream Metadata & Schema)",
					actorId: json.actorId,
					liveEndpoint: json.liveEndpoint,
					latencyMs: json.latencyMs,
					build: json.build,
					stats: {
						totalRuns: a.totalRuns,
						totalUsers: a.totalUsers,
						totalUsers30Days: a.totalUsers30Days,
						successRate30d: a.successRate,
						runStats30Days: a.runStats30Days,
						lastRunStartedAt: a.lastRunStartedAt,
					},
					inputSchemaFields: json.inputSchema?.properties
						? Object.keys(json.inputSchema.properties)
						: [],
				},
				`LIVE 200 · ${json.latencyMs}ms`,
			);
		} else {
			$("tele-status").textContent = `HTTP ${json.status || "ERR"}`;
			buildSchemaForm(null);
			setOutputData(json, `HTTP ${json.status || "ERR"}`);
		}
	} catch (error) {
		$("tele-status").textContent = "Network Error";
		buildSchemaForm(null);
		setOutputData({ error: String(error) }, "Error");
	}
	updateCodeSnippet();
}

async function inspectPartnerLive(api) {
	// Pre-fill smart example payload if linked to an edge tool
	const linkedEdge = api.edgeToolId ? state.edgeTools.find((t) => t.id === api.edgeToolId) : null;
	const initialPayload = linkedEdge
		? structuredClone(linkedEdge.examplePayload)
		: { input: "Hello from API Mega Hub" };
	state.currentPayload = initialPayload;
	$("raw-json-editor").value = JSON.stringify(initialPayload, null, 2);

	const fieldsEl = $("schema-form-fields");
	const entries = Object.entries(initialPayload);
	fieldsEl.innerHTML = entries
		.map(([k, v]) => {
			const isObj = typeof v === "object" && v !== null;
			return `
				<div class="schema-field ${isObj ? "is-wide" : ""}">
					<label for="sf-${escapeHtml(k)}">${escapeHtml(k)} <span class="schema-type">${isObj ? "json" : typeof v}</span></label>
					${
						isObj
							? `<textarea id="sf-${escapeHtml(k)}" data-key="${escapeHtml(k)}" data-type="json" rows="4">${escapeHtml(JSON.stringify(v, null, 2))}</textarea>`
							: `<input type="text" id="sf-${escapeHtml(k)}" data-key="${escapeHtml(k)}" data-type="${typeof v}" value="${escapeHtml(String(v))}" />`
					}
				</div>
			`;
		})
		.join("");
	bindSchemaFieldListeners();

	$("readme-content").innerHTML = `
		<h3>${escapeHtml(api.title)}</h3>
		<p>${escapeHtml(api.desc)}</p>
		<p><strong>Provider:</strong> ${escapeHtml(api.provider.toUpperCase())}</p>
		<p><strong>Endpoint:</strong> <code>${escapeHtml(api.displayEndpoint)}</code></p>
		${
			linkedEdge
				? `<p><strong>Zero-Key Edge Runtime Available:</strong> Click <em>Run Free on Edge</em> to execute this utility immediately on Cloudflare Workers without an API key, or configure your ${escapeHtml(api.provider)} key in the Vault to call the upstream partner gateway.</p>`
				: `<p>Configure your ${escapeHtml(api.provider)} API key in the <strong>Key Vault</strong> to execute this endpoint live through the Cloudflare Worker proxy.</p>`
		}
	`;

	// Live probe upstream reachability
	try {
		const probeRes = await fetch("/api/probe/batch", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ targets: [{ id: api.id, provider: api.provider }] }),
		});
		const probeJson = await probeRes.json();
		const r = probeJson.results?.[0];
		if (state.selectedApi?.id !== api.id) {
			return;
		}
		if (r) {
			$("tele-status").textContent = r.reachable
				? `LIVE ${r.status} · ${r.latencyMs}ms`
				: `HTTP ${r.status}`;
			$("tele-reliability").textContent = r.reachable ? "Reachable" : "Check Auth";
			$("reliability-fill").style.width = r.reachable ? "100%" : "25%";
			setOutputData(
				{
					liveProbe: r,
					endpoint: api.displayEndpoint,
					edgeInstantAvailable: Boolean(api.edgeToolId),
					tip: api.edgeToolId
						? 'Click "Run Free on Edge" for instant zero-key execution, or "Run Upstream API" with your Key Vault credential.'
						: 'Add your provider key in Key Vault and click "Run Upstream API" to execute live.',
				},
				`PROBED · ${r.latencyMs}ms`,
			);
		}
	} catch (error) {
		$("tele-status").textContent = "Probe Error";
		setOutputData({ error: String(error) }, "Error");
	}
	updateCodeSnippet();
}

function buildSchemaForm(schema) {
	const wrap = $("schema-form-fields");
	const props = schema?.properties;
	const payload = {};

	if (!props || Object.keys(props).length === 0) {
		state.currentPayload = {};
		$("raw-json-editor").value = "{}";
		wrap.innerHTML = `<p class="empty-note">This API accepts an optional freeform JSON object. Switch to <strong>Raw JSON</strong> to customize input fields.</p>`;
		return;
	}

	const entries = Object.entries(props).slice(0, 18);
	const html = entries
		.map(([key, def]) => {
			if (!def || typeof def !== "object") {
				return "";
			}
			const title = def.title || key;
			const desc = (def.description || "")
				.replaceAll(/<[^>]+>/g, "")
				.replaceAll(/\[([^\]]+)\]\([^)]+\)/g, "$1")
				.replaceAll(/\*\*([^*]+)\*\*/g, "$1")
				.replaceAll(/`([^`]+)`/g, "$1")
				.replaceAll(/\s+/g, " ")
				.trim()
				.slice(0, 140);
			const type = def.type || "string";
			let val = def.prefill ?? def.default ?? def.example;

			if (val === undefined) {
				if (type === "boolean") {
					val = false;
				} else if (type === "integer" || type === "number") {
					val = 10;
				} else if (type === "array") {
					val = [];
				} else if (type === "object") {
					val = {};
				} else {
					val = "";
				}
			}
			if (val !== "" && !(Array.isArray(val) && val.length === 0)) {
				payload[key] = val;
			}

			if (type === "boolean") {
				return `
					<div class="schema-field">
						<label for="sf-${escapeHtml(key)}">${escapeHtml(title)} <span class="schema-type">boolean</span></label>
						<div class="schema-check-row">
							<input type="checkbox" id="sf-${escapeHtml(key)}" data-key="${escapeHtml(key)}" data-type="boolean" ${val ? "checked" : ""} />
							<span class="schema-help">${escapeHtml(desc || "Enable option")}</span>
						</div>
					</div>
				`;
			}

			if (Array.isArray(def.enum) && def.enum.length > 0) {
				const opts = def.enum
					.map(
						(opt) =>
							`<option value="${escapeHtml(opt)}" ${opt === val ? "selected" : ""}>${escapeHtml(opt)}</option>`,
					)
					.join("");
				return `
					<div class="schema-field">
						<label for="sf-${escapeHtml(key)}">${escapeHtml(title)} <span class="schema-type">enum</span></label>
						<select id="sf-${escapeHtml(key)}" data-key="${escapeHtml(key)}" data-type="string">${opts}</select>
						${desc ? `<span class="schema-help">${escapeHtml(desc)}</span>` : ""}
					</div>
				`;
			}

			if (type === "integer" || type === "number") {
				return `
					<div class="schema-field">
						<label for="sf-${escapeHtml(key)}">${escapeHtml(title)} <span class="schema-type">${escapeHtml(type)}</span></label>
						<input type="number" id="sf-${escapeHtml(key)}" data-key="${escapeHtml(key)}" data-type="number" value="${escapeHtml(val)}" />
						${desc ? `<span class="schema-help">${escapeHtml(desc)}</span>` : ""}
					</div>
				`;
			}

			if (type === "array" || type === "object") {
				return `
					<div class="schema-field is-wide">
						<label for="sf-${escapeHtml(key)}">${escapeHtml(title)} <span class="schema-type">${escapeHtml(type)} (JSON)</span></label>
						<textarea id="sf-${escapeHtml(key)}" data-key="${escapeHtml(key)}" data-type="json" rows="3">${escapeHtml(JSON.stringify(val, null, 2))}</textarea>
						${desc ? `<span class="schema-help">${escapeHtml(desc)}</span>` : ""}
					</div>
				`;
			}

			return `
				<div class="schema-field">
					<label for="sf-${escapeHtml(key)}">${escapeHtml(title)} <span class="schema-type">string</span></label>
					<input type="text" id="sf-${escapeHtml(key)}" data-key="${escapeHtml(key)}" data-type="string" value="${escapeHtml(val)}" placeholder="${escapeHtml(def.example ?? "")}" />
					${desc ? `<span class="schema-help">${escapeHtml(desc)}</span>` : ""}
				</div>
			`;
		})
		.join("");

	state.currentPayload = payload;
	$("raw-json-editor").value = JSON.stringify(payload, null, 2);
	wrap.innerHTML = html;
	bindSchemaFieldListeners();
}

function bindSchemaFieldListeners() {
	$("schema-form-fields")
		.querySelectorAll("input, select, textarea")
		.forEach((el) => {
			el.addEventListener("input", syncPayloadFromForm);
			el.addEventListener("change", syncPayloadFromForm);
		});
}

function syncPayloadFromForm() {
	const next = {};
	$("schema-form-fields")
		.querySelectorAll("[data-key]")
		.forEach((el) => {
			const key = el.dataset.key;
			const type = el.dataset.type;
			if (type === "boolean") {
				next[key] = el.checked;
			} else if (type === "number") {
				if (el.value !== "") {
					next[key] = Number(el.value);
				}
			} else if (type === "json") {
				try {
					const parsed = JSON.parse(el.value);
					if (!(Array.isArray(parsed) && parsed.length === 0)) {
						next[key] = parsed;
					}
				} catch {
					// keep editing
				}
			} else if (el.value.trim() !== "") {
				next[key] = el.value;
			}
		});
	state.currentPayload = next;
	$("raw-json-editor").value = JSON.stringify(next, null, 2);
	updateCodeSnippet();
}

function readCurrentPayload() {
	try {
		return JSON.parse($("raw-json-editor").value || "{}");
	} catch {
		return state.currentPayload || {};
	}
}

async function runSelectedEdgeFree() {
	const api = state.selectedApi;
	if (!api?.edgeToolId) {
		return;
	}
	const payload = readCurrentPayload();
	$("output-status-pill").textContent = "Running on Edge...";
	switchOutputTab("response");

	try {
		const res = await fetch("/api/edge/run", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ toolId: api.edgeToolId, input: payload }),
		});
		const json = await res.json();
		setOutputData(
			json,
			`${json.ok ? "EDGE 200" : "ERR"} · ${json.latencyMs ?? 0}ms · ${json.edgeColo || "EDGE"}`,
		);
	} catch (error) {
		setOutputData({ error: String(error) }, "Error");
	}
}

async function runSelectedUpstream() {
	const api = state.selectedApi;
	if (!api) {
		return;
	}
	const payload = readCurrentPayload();
	switchOutputTab("response");

	if (api.provider === "apify") {
		if (!state.vault.apify) {
			setOutputData(
				{
					notice: "Apify API token required to execute actors live.",
					action:
						"Enter your free or paid Apify token in the Key Vault (top right) — one token unlocks all 9,428 Apify APIs.",
					getTokenAt: "https://console.apify.com/settings/integrations",
					liveSchemaAlreadyFetched: true,
					preparedPayload: payload,
				},
				"Key Needed",
			);
			openVaultModal();
			return;
		}
		$("output-status-pill").textContent = "Executing on Apify...";
		$("insp-run-btn").disabled = true;
		try {
			const res = await fetch("/api/apify/run", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"X-Apify-Token": state.vault.apify,
				},
				body: JSON.stringify({ actorId: api.id, input: payload, mode: "sync", timeoutSecs: 45 }),
			});
			const json = await res.json();
			setOutputData(
				json.data ?? json,
				`HTTP ${json.status || res.status} · ${json.latencyMs ?? 0}ms`,
			);
		} catch (error) {
			setOutputData({ error: String(error) }, "Error");
		} finally {
			$("insp-run-btn").disabled = false;
		}
		return;
	}

	const keyMap = {
		apimesa: state.vault.apimesa,
		apyhub: state.vault.apyhub,
		blotato: state.vault.blotato,
	};
	const headerMap = {
		apimesa: "X-ApiMesa-Key",
		apyhub: "X-ApyHub-Token",
		blotato: "X-Blotato-Key",
	};
	const key = keyMap[api.provider];
	if (!key) {
		setOutputData(
			{
				notice: `Add your ${api.provider.toUpperCase()} API key in Key Vault to call the upstream partner API.`,
				edgeFallbackAvailable: Boolean(api.edgeToolId),
				preparedPath: $("partner-path-input").value,
				preparedPayload: payload,
			},
			"Key Needed",
		);
		openVaultModal();
		return;
	}

	$("output-status-pill").textContent = `Calling ${api.provider}...`;
	$("insp-run-btn").disabled = true;
	try {
		const res = await fetch(`/api/run/${api.provider}`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				[headerMap[api.provider]]: key,
			},
			body: JSON.stringify({
				method: $("partner-method-select").value,
				path: $("partner-path-input").value,
				payload,
			}),
		});
		const json = await res.json();
		setOutputData(
			json.data ?? json,
			`HTTP ${json.status || res.status} · ${json.latencyMs ?? 0}ms`,
		);
	} catch (error) {
		setOutputData({ error: String(error) }, "Error");
	} finally {
		$("insp-run-btn").disabled = false;
	}
}

function setOutputData(data, statusLabel) {
	state.currentOutput = data;
	$("output-status-pill").textContent = statusLabel;
	$("response-pre").innerHTML = `<code>${highlightJson(data)}</code>`;
	renderResponseTable(data);
}

function renderResponseTable(data) {
	const wrap = $("response-table-wrap");
	let rows = null;
	if (Array.isArray(data) && data.length > 0 && typeof data[0] === "object" && data[0] !== null) {
		rows = data;
	} else if (data && typeof data === "object") {
		for (const v of Object.values(data)) {
			if (Array.isArray(v) && v.length > 0 && typeof v[0] === "object" && v[0] !== null) {
				rows = v;
				break;
			}
		}
	}
	if (!rows) {
		wrap.innerHTML = `<p class="empty-note">Tabular view populates automatically when an API returns an array of records.</p>`;
		return;
	}
	const cols = Array.from(new Set(rows.slice(0, 20).flatMap((r) => Object.keys(r)))).slice(0, 8);
	wrap.innerHTML = `
		<table class="ledger-table">
			<thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr></thead>
			<tbody>
				${rows
					.slice(0, 50)
					.map(
						(r) =>
							`<tr>${cols
								.map((c) => {
									const v = r[c];
									const text =
										typeof v === "object" && v !== null
											? JSON.stringify(v).slice(0, 80)
											: String(v ?? "");
									return `<td>${escapeHtml(text)}</td>`;
								})
								.join("")}</tr>`,
					)
					.join("")}
			</tbody>
		</table>
	`;
}

function switchOutputTab(tabName) {
	document
		.querySelectorAll("[data-out-tab]")
		.forEach((b) => b.classList.toggle("is-active", b.dataset.outTab === tabName));
	document
		.querySelectorAll(".output-panel")
		.forEach((p) => p.classList.toggle("is-active", p.id === `panel-out-${tabName}`));
}

function updateCodeSnippet() {
	const api = state.selectedApi;
	if (!api) {
		return;
	}
	const payload = readCurrentPayload();
	const payloadStr = JSON.stringify(payload, null, 2);
	const lang = state.activeCodeLang;

	let url;
	let method = "POST";
	let authHeader = "Authorization: Bearer YOUR_APIFY_TOKEN";
	let authObj = `{ "Content-Type": "application/json", "Authorization": "Bearer YOUR_APIFY_TOKEN" }`;

	if (api.provider === "apify") {
		url = `https://api.apify.com/v2/acts/${api.id}/run-sync-get-dataset-items`;
	} else if (api.provider === "apimesa") {
		method = $("partner-method-select").value || "POST";
		url = `https://apimesa.com${$("partner-path-input").value || "/api/v1/account/credits"}`;
		authHeader = "x-api-key: YOUR_APIMESA_KEY";
		authObj = `{ "Content-Type": "application/json", "x-api-key": "YOUR_APIMESA_KEY" }`;
	} else if (api.provider === "apyhub") {
		method = $("partner-method-select").value || "POST";
		url = `https://api.apyhub.com${$("partner-path-input").value || "/utility/info"}`;
		authHeader = "apy-token: YOUR_APYHUB_TOKEN";
		authObj = `{ "Content-Type": "application/json", "apy-token": "YOUR_APYHUB_TOKEN" }`;
	} else {
		method = $("partner-method-select").value || "GET";
		url = `https://backend.blotato.com${$("partner-path-input").value || "/v2/users/me/accounts"}`;
		authHeader = "blotato-api-key: YOUR_BLOTATO_KEY";
		authObj = `{ "Content-Type": "application/json", "blotato-api-key": "YOUR_BLOTATO_KEY" }`;
	}

	let code;
	if (lang === "curl") {
		code = `curl -X ${method} "${url}" \\\n  -H "Content-Type: application/json" \\\n  -H "${authHeader}"${
			method !== "GET"
				? ` \\\n  -d '${JSON.stringify(payload).replaceAll("'", String.raw`'\''`)}'`
				: ""
		}`;
	} else if (lang === "js") {
		code = `const res = await fetch("${url}", {\n  method: "${method}",\n  headers: ${authObj},${
			method !== "GET" ? `\n  body: JSON.stringify(${payloadStr}),` : ""
		}\n});\nconst data = await res.json();\nconsole.log(data);`;
	} else if (lang === "python") {
		code = `import requests\n\nres = requests.${method.toLowerCase()}(\n    "${url}",\n    headers=${authObj},${
			method !== "GET" ? `\n    json=${payloadStr},` : ""
		}\n)\nprint(res.status_code, res.json())`;
	} else {
		code = `// Cloudflare Worker integration for ${api.title}\nexport default {\n  async fetch(request, env) {\n    const upstream = await fetch("${url}", {\n      method: "${method}",\n      headers: {\n        "Content-Type": "application/json",\n        "${authHeader.split(":")[0]}": env.API_SECRET,\n      },${method !== "GET" ? `\n      body: JSON.stringify(${payloadStr}),` : ""}\n    });\n    return new Response(upstream.body, {\n      status: upstream.status,\n      headers: { "Content-Type": "application/json" },\n    });\n  },\n};`;
	}
	$("code-snippet-pre").innerHTML = `<code>${escapeHtml(code)}</code>`;
}

// ============================================================================
// Workspace 2: Zero-Key Edge Utility Suite
// ============================================================================

async function loadEdgeTools() {
	try {
		const res = await fetch("/api/edge/tools");
		const json = await res.json();
		state.edgeTools = json.tools || [];
		renderEdgeToolList();
		if (state.edgeTools.length > 0) {
			selectEdgeTool(state.edgeTools[0]);
		}
	} catch {
		$("edge-tool-list").innerHTML = `<p class="empty-note">Failed to load edge utilities.</p>`;
	}
}

function renderEdgeToolList() {
	$("edge-tool-list").innerHTML = state.edgeTools
		.map(
			(t, i) => `
			<button type="button" class="edge-item ${i === 0 ? "is-active" : ""}" data-edge-id="${escapeHtml(t.id)}">
				<span class="edge-item-title">${escapeHtml(t.title)}</span>
				<span class="edge-item-cat">${escapeHtml(t.category)} · ${escapeHtml(t.id)}</span>
			</button>
		`,
		)
		.join("");
}

function selectEdgeTool(tool) {
	state.activeEdgeTool = tool;
	document.querySelectorAll(".edge-item").forEach((el) => {
		const active = el.dataset.edgeId === tool.id;
		el.classList.toggle("is-active", active);
		if (active) {
			el.scrollIntoView({ block: "nearest" });
		}
	});
	$("edge-active-title").textContent = tool.title;
	$("edge-active-desc").textContent = tool.description;
	$("edge-input-json").value = JSON.stringify(tool.examplePayload, null, 2);
	$("edge-latency-meta").textContent = "Ready";
	$("edge-output-pre").innerHTML =
		`<code>Click "Execute on Edge" to run ${escapeHtml(tool.title)} live.</code>`;
}

async function executeActiveEdgeTool() {
	if (!state.activeEdgeTool) {
		return;
	}
	let parsed;
	try {
		parsed = JSON.parse($("edge-input-json").value || "{}");
	} catch (error) {
		$("edge-output-pre").innerHTML =
			`<code>Invalid JSON input: ${escapeHtml(error.message)}</code>`;
		return;
	}
	$("edge-latency-meta").textContent = "Executing...";
	$("edge-execute-btn").disabled = true;
	try {
		const res = await fetch("/api/edge/run", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ toolId: state.activeEdgeTool.id, input: parsed }),
		});
		const json = await res.json();
		$("edge-latency-meta").textContent =
			`${json.ok ? "200 OK" : "ERR"} · ${json.latencyMs ?? 0}ms · ${json.edgeColo || "EDGE"}`;
		$("edge-output-pre").innerHTML = `<code>${highlightJson(json.data ?? json)}</code>`;
	} catch (error) {
		$("edge-latency-meta").textContent = "Error";
		$("edge-output-pre").innerHTML = `<code>${escapeHtml(String(error))}</code>`;
	} finally {
		$("edge-execute-btn").disabled = false;
	}
}

// ============================================================================
// Workspace 3: Multi-API Pipeline Studio
// ============================================================================

const STARTER_RECIPES = {
	"domain-intel": [
		{
			id: "edge:dns-lookup",
			provider: "edge",
			toolId: "dns-lookup",
			title: "Live DNS-over-HTTPS Lookup",
			input: { domain: "cloudflare.com", types: ["A", "MX", "NS"] },
		},
		{
			id: "edge:sitemap-robots-audit",
			provider: "edge",
			toolId: "sitemap-robots-audit",
			title: "Live Robots.txt & Sitemap Audit",
			input: { domain: "cloudflare.com" },
		},
		{
			id: "edge:webpage-metadata",
			provider: "edge",
			toolId: "webpage-metadata",
			title: "Live Webpage Metadata Extractor",
			input: { url: "https://developers.cloudflare.com/workers/" },
		},
		{
			id: "edge:api-response-shape",
			provider: "edge",
			toolId: "api-response-shape",
			title: "API Response Shape Analyzer (from Step 3)",
			input: { payload: "{{prev}}" },
		},
	],
	"contract-audit": [
		{
			id: "edge:openapi-validate",
			provider: "edge",
			toolId: "openapi-validate",
			title: "OpenAPI Structure Validator",
			input: {
				spec: {
					openapi: "3.1.0",
					info: { title: "Mega Hub API", version: "1.0.0" },
					paths: { "/api/health": { get: { summary: "Health check" } } },
				},
			},
		},
		{
			id: "edge:json-schema-infer",
			provider: "edge",
			toolId: "json-schema-infer",
			title: "JSON Schema Infer (from Step 1)",
			input: { sample: "{{prev}}" },
		},
		{
			id: "edge:webhook-replay-payload",
			provider: "edge",
			toolId: "webhook-replay-payload",
			title: "HMAC-SHA256 Signed Webhook Generator",
			input: {
				url: "https://example.com/webhooks/audit",
				secret: "whsec_live_demo",
				event: "contract.audited",
				body: "{{prev}}",
			},
		},
	],
	"creator-stack": [
		{
			id: "apify~hello-world",
			provider: "apify",
			title: "Apify Actor: Hello World Example",
			input: { message: "Pipeline run from API Mega Hub" },
		},
		{
			id: "edge:text-intelligence",
			provider: "edge",
			toolId: "text-intelligence",
			title: "Text Intelligence & PII Anonymizer",
			input: {
				text: "Creator campaign report: reach out to press@example.com for reliable, fast analytics.",
				anonymize: true,
			},
		},
		{
			id: "blotato:social-media-api",
			provider: "blotato",
			title: "Blotato Social Media Accounts Check",
			input: {},
		},
	],
};

function loadRecipe(name) {
	document
		.querySelectorAll(".recipe-btn")
		.forEach((b) => b.classList.toggle("is-active", b.dataset.recipe === name));
	state.pipeline = structuredClone(STARTER_RECIPES[name] || []);
	renderPipeline();
}

function addApiToPipeline(api) {
	if (!api) {
		return;
	}
	state.pipeline.push({
		id: api.id,
		provider: api.edgeToolId ? "edge" : api.provider,
		toolId: api.edgeToolId || undefined,
		title: api.title,
		input: structuredClone(readCurrentPayload()),
	});
	renderPipeline();
	switchWorkspace("pipeline");
}

function renderPipeline() {
	$("pipeline-count-badge").textContent = String(state.pipeline.length);
	const list = $("pipeline-steps-list");
	if (state.pipeline.length === 0) {
		list.innerHTML = `<p class="empty-note">Pipeline is empty. Pick a starter recipe above or click <strong>+ Pipeline</strong> on any API in the Workbench.</p>`;
		return;
	}
	list.innerHTML = state.pipeline
		.map(
			(step, idx) => `
			<div class="pipe-step" data-step-idx="${idx}">
				<div class="pipe-step-head">
					<div class="pipe-step-title">
						<span class="step-index">${idx + 1}</span>
						<span class="provider-pill prov-${escapeHtml(step.provider)}">${escapeHtml(step.provider)}</span>
						<span>${escapeHtml(step.title)}</span>
					</div>
					<button type="button" class="btn-ghost btn-xs" data-remove-step="${idx}">Remove</button>
				</div>
				<label class="field-label" for="pipe-input-${idx}">Input JSON (use "{{prev}}" to pipe previous output)</label>
				<textarea id="pipe-input-${idx}" class="mono-textarea" rows="${Math.min(Math.max(JSON.stringify(step.input, null, 2).split("\n").length, 3), 8)}" data-step-json="${idx}">${escapeHtml(JSON.stringify(step.input, null, 2))}</textarea>
			</div>
		`,
		)
		.join("");

	list.querySelectorAll("[data-remove-step]").forEach((btn) => {
		btn.addEventListener("click", () => {
			state.pipeline.splice(Number(btn.dataset.removeStep), 1);
			renderPipeline();
		});
	});
	list.querySelectorAll("[data-step-json]").forEach((ta) => {
		ta.addEventListener("input", () => {
			try {
				state.pipeline[Number(ta.dataset.stepJson)].input = JSON.parse(ta.value);
			} catch {
				// wait for valid json
			}
		});
	});
}

function substitutePrev(obj, prevOutput) {
	if (obj === "{{prev}}") {
		return prevOutput;
	}
	if (Array.isArray(obj)) {
		return obj.map((v) => substitutePrev(v, prevOutput));
	}
	if (obj && typeof obj === "object") {
		const out = {};
		for (const [k, v] of Object.entries(obj)) {
			out[k] = substitutePrev(v, prevOutput);
		}
		return out;
	}
	return obj;
}

async function runPipelineAll() {
	if (state.pipeline.length === 0) {
		return;
	}
	const trace = [];
	let prev = null;
	$("pipeline-status-meta").textContent = "Running...";
	$("pipeline-run-all-btn").disabled = true;

	for (let i = 0; i < state.pipeline.length; i++) {
		const step = state.pipeline[i];
		const input = substitutePrev(step.input, prev);
		const t0 = performance.now();
		try {
			let result;
			if (step.provider === "edge") {
				const r = await fetch("/api/edge/run", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ toolId: step.toolId, input }),
				});
				result = await r.json();
			} else if (step.provider === "apify") {
				if (!state.vault.apify) {
					result = {
						ok: false,
						skipped: true,
						reason: "Add Apify token in Key Vault to run this Apify actor step live.",
					};
				} else {
					const r = await fetch("/api/apify/run", {
						method: "POST",
						headers: { "Content-Type": "application/json", "X-Apify-Token": state.vault.apify },
						body: JSON.stringify({ actorId: step.id, input, mode: "sync" }),
					});
					result = await r.json();
				}
			} else {
				const key = state.vault[step.provider];
				const hdr =
					step.provider === "apimesa"
						? "X-ApiMesa-Key"
						: step.provider === "apyhub"
							? "X-ApyHub-Token"
							: "X-Blotato-Key";
				if (!key) {
					result = {
						ok: false,
						skipped: true,
						reason: `Add ${step.provider} key in Key Vault to execute this step live.`,
					};
				} else {
					const r = await fetch(`/api/run/${step.provider}`, {
						method: "POST",
						headers: { "Content-Type": "application/json", [hdr]: key },
						body: JSON.stringify({
							method: step.provider === "blotato" ? "GET" : "POST",
							payload: input,
						}),
					});
					result = await r.json();
				}
			}
			prev = result.data ?? result;
			trace.push({
				step: i + 1,
				title: step.title,
				provider: step.provider,
				elapsedMs: Math.round(performance.now() - t0),
				ok: Boolean(result.ok),
				output: prev,
			});
		} catch (error) {
			trace.push({ step: i + 1, title: step.title, ok: false, error: String(error) });
		}
		$("pipeline-output-pre").innerHTML = `<code>${highlightJson(trace)}</code>`;
	}

	const okCount = trace.filter((t) => t.ok).length;
	$("pipeline-status-meta").textContent = `Completed ${okCount}/${trace.length} steps`;
	$("pipeline-run-all-btn").disabled = false;
}

function exportPipelineScript() {
	const script = `// Exported multi-API pipeline from API Mega Hub\nconst BASE = "${location.origin}";\nconst steps = ${JSON.stringify(state.pipeline, null, 2)};\n\nasync function run() {\n  let prev = null;\n  for (const step of steps) {\n    const endpoint = step.provider === "edge" ? "/api/edge/run" : step.provider === "apify" ? "/api/apify/run" : "/api/run/" + step.provider;\n    const res = await fetch(BASE + endpoint, {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify(step.provider === "edge" ? { toolId: step.toolId, input: step.input } : { actorId: step.id, input: step.input }),\n    });\n    prev = await res.json();\n    console.log(step.title, prev);\n  }\n}\nrun();\n`;
	navigator.clipboard?.writeText(script).catch(() => {});
	$("pipeline-output-pre").innerHTML = `<code>${escapeHtml(script)}</code>`;
	$("pipeline-status-meta").textContent = "Exported JS (copied)";
}

// ============================================================================
// Workspace 4: Live Pulse, Batch Prober & Verification Audit
// ============================================================================

function renderAuditTable(totals) {
	const rows = [
		{
			name: "Apify Actors",
			host: "api.apify.com/v2/acts/*",
			raw: totals.apify_raw,
			working: totals.apify_working,
			dead: totals.apify_filtered_dead + totals.apify_filtered_deprecated,
		},
		{
			name: "ApyHub Utility APIs",
			host: "api.apyhub.com/utility/*",
			raw: totals.apyhub_raw,
			working: totals.apyhub_working,
			dead: totals.apyhub_filtered_dead,
		},
		{
			name: "APIMesa Marketplace",
			host: "apimesa.com/api/v1/*",
			raw: totals.apimesa_raw,
			working: totals.apimesa_working,
			dead: totals.apimesa_raw - totals.apimesa_working,
		},
		{
			name: "Blotato Social API & MCP",
			host: "backend.blotato.com/v2/*",
			raw: 1,
			working: totals.blotato_working,
			dead: 0,
		},
	];

	const html = rows
		.map((r) => {
			const pct = r.raw > 0 ? ((r.working / r.raw) * 100).toFixed(1) : "100.0";
			return `
				<tr>
					<td><strong>${escapeHtml(r.name)}</strong></td>
					<td><code>${escapeHtml(r.host)}</code></td>
					<td class="num">${r.raw.toLocaleString()}</td>
					<td class="num"><strong>${r.working.toLocaleString()}</strong></td>
					<td class="num">${r.dead.toLocaleString()}</td>
					<td class="num">${pct}%</td>
				</tr>
			`;
		})
		.join("");

	const totalPct = ((totals.working_total / totals.raw_total) * 100).toFixed(1);
	$("audit-table-body").innerHTML =
		html +
		`
		<tr>
			<td><strong>Total Audited</strong></td>
			<td><code>cporter202/API-mega-list</code></td>
			<td class="num"><strong>${totals.raw_total.toLocaleString()}</strong></td>
			<td class="num"><strong>${totals.working_total.toLocaleString()}</strong></td>
			<td class="num"><strong>${(totals.raw_total - totals.working_total).toLocaleString()}</strong></td>
			<td class="num"><strong>${totalPct}%</strong></td>
		</tr>
	`;
}

async function runBatchProbe() {
	const scope = $("probe-scope-select").value;
	let candidates;
	if (scope === "top") {
		candidates = state.allApis.filter((a) => a.provider === "apify").slice(0, 12);
	} else if (scope === "apyhub") {
		candidates = state.allApis.filter((a) => a.provider === "apyhub").slice(0, 12);
	} else if (scope === "apimesa") {
		candidates = [
			...state.allApis.filter((a) => a.provider === "blotato"),
			...state.allApis.filter((a) => a.provider === "apimesa").slice(0, 11),
		];
	} else {
		candidates = state.allApis
			.filter((a) => a.provider === "apify" && a.categories.includes(scope))
			.slice(0, 12);
	}

	const tbody = $("probe-results-body");
	tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">Probing ${candidates.length} live endpoints in parallel from Cloudflare Edge...</td></tr>`;
	$("run-batch-probe-btn").disabled = true;

	try {
		const res = await fetch("/api/probe/batch", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				targets: candidates.map((c) => ({ id: c.id, provider: c.provider })),
			}),
		});
		const json = await res.json();
		const byId = new Map(candidates.map((c) => [c.id, c]));

		tbody.innerHTML = (json.results || [])
			.map((r) => {
				const api = byId.get(r.id);
				return `
					<tr>
						<td><strong>${escapeHtml(api?.title || r.id)}</strong><br /><span class="mono-meta">${escapeHtml(r.id)}</span></td>
						<td><span class="provider-pill prov-${escapeHtml(r.provider)}">${escapeHtml(r.provider)}</span></td>
						<td><span class="provider-pill ${r.reachable ? "prov-edge" : "prov-blotato"}">${r.reachable ? `LIVE ${r.status}` : `HTTP ${r.status}`}</span></td>
						<td class="num">${r.latencyMs} ms</td>
						<td class="num">${r.successRate !== null && r.successRate !== undefined ? `${r.successRate}%` : "—"}</td>
						<td class="num">${r.users30Days !== null && r.users30Days !== undefined ? fmtNum(r.users30Days) : "—"}</td>
						<td><button type="button" class="btn-outline btn-xs" data-inspect-id="${escapeHtml(r.id)}">Inspect</button></td>
					</tr>
				`;
			})
			.join("");

		tbody.querySelectorAll("[data-inspect-id]").forEach((btn) => {
			btn.addEventListener("click", () => {
				const found = state.allApis.find((a) => a.id === btn.dataset.inspectId);
				if (found) {
					switchWorkspace("workbench");
					selectApi(found);
				}
			});
		});
	} catch (error) {
		tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">Probe error: ${escapeHtml(String(error))}</td></tr>`;
	} finally {
		$("run-batch-probe-btn").disabled = false;
	}
}

async function loadLivePulse() {
	const grid = $("live-pulse-grid");
	grid.innerHTML = `<p class="empty-note">Fetching live trending APIs from api.apify.com/v2/store...</p>`;
	try {
		const res = await fetch("/api/apify/pulse?limit=16");
		const json = await res.json();
		grid.innerHTML = (json.items || [])
			.map(
				(it) => `
				<div class="pulse-card" data-pulse-id="${escapeHtml(it.id)}" tabindex="0" role="button">
					<div class="api-row-top">
						<span class="pulse-card-title">${escapeHtml(it.title)}</span>
						<span class="provider-pill prov-apify">LIVE</span>
					</div>
					<p class="pulse-card-desc">${escapeHtml(it.description)}</p>
					<div class="pulse-card-foot">
						<span>${fmtNum(it.users30)} users / 30d</span>
						<span>${fmtNum(it.runs)} total runs</span>
					</div>
				</div>
			`,
			)
			.join("");

		grid.querySelectorAll("[data-pulse-id]").forEach((card) => {
			card.addEventListener("click", () => {
				const id = card.dataset.pulseId;
				let found = state.allApis.find((a) => a.id === id);
				if (!found) {
					const item = (json.items || []).find((x) => x.id === id);
					if (item) {
						found = {
							id: item.id,
							provider: "apify",
							title: item.title,
							desc: item.description,
							categories: ["Live Store"],
							pricing: item.pricing,
							verified: item.verified,
							runs: item.runs,
							users30: item.users30,
							rating: item.rating,
							successRate: null,
							icon: item.icon,
							displayEndpoint: `POST https://api.apify.com/v2/acts/${item.id}/run-sync-get-dataset-items`,
							docsUrl: `https://apify.com/${item.username}/${item.name}`,
							edgeToolId: "",
						};
					}
				}
				if (found) {
					switchWorkspace("workbench");
					selectApi(found);
				}
			});
		});
	} catch (error) {
		grid.innerHTML = `<p class="empty-note">Could not load live pulse: ${escapeHtml(String(error))}</p>`;
	}
}

// ============================================================================
// Modal Helpers
// ============================================================================

function openVaultModal() {
	$("vault-modal").classList.remove("is-hidden");
	$("key-apify").focus();
}

function closeVaultModal() {
	$("vault-modal").classList.add("is-hidden");
}

// ============================================================================
// Bootstrap & Event Wiring
// ============================================================================

async function bootstrap() {
	initTheme();
	loadVault();
	loadRecipe("domain-intel");

	// Wire navigation
	document.querySelectorAll(".nav-tab").forEach((btn) => {
		btn.addEventListener("click", () => switchWorkspace(btn.dataset.view));
	});
	$("brand-home").addEventListener("click", (e) => {
		e.preventDefault();
		switchWorkspace("apps");
	});
	$("theme-toggle-btn").addEventListener("click", toggleTheme);

	// Vault modal
	$("open-vault-btn").addEventListener("click", openVaultModal);
	$("close-vault-btn").addEventListener("click", closeVaultModal);
	$("vault-modal").addEventListener("click", (e) => {
		if (e.target === $("vault-modal")) {
			closeVaultModal();
		}
	});
	$("clear-vault-btn").addEventListener("click", () => {
		state.vault = { apify: "", apimesa: "", apyhub: "", blotato: "" };
		saveVault();
	});
	$("vault-form").addEventListener("submit", (e) => {
		e.preventDefault();
		state.vault = {
			apify: $("key-apify").value.trim(),
			apimesa: $("key-apimesa").value.trim(),
			apyhub: $("key-apyhub").value.trim(),
			blotato: $("key-blotato").value.trim(),
		};
		saveVault();
		closeVaultModal();
	});

	// Search & filters
	let searchTimer = null;
	$("catalog-search").addEventListener("input", (e) => {
		clearTimeout(searchTimer);
		searchTimer = setTimeout(() => {
			state.searchQuery = e.target.value;
			applyFilters();
		}, 120);
	});
	document.addEventListener("keydown", (e) => {
		if (
			e.key === "/" &&
			document.activeElement?.tagName !== "INPUT" &&
			document.activeElement?.tagName !== "TEXTAREA"
		) {
			e.preventDefault();
			switchWorkspace("workbench");
			$("catalog-search").focus();
		} else if (e.key === "Escape") {
			closeVaultModal();
		}
	});
	$("category-select").addEventListener("change", (e) => {
		state.categoryFilter = e.target.value;
		applyFilters();
	});
	$("sort-select").addEventListener("change", (e) => {
		state.sortBy = e.target.value;
		applyFilters();
	});
	$("verified-only-chk").addEventListener("change", (e) => {
		state.verifiedOnly = e.target.checked;
		applyFilters();
	});
	document.querySelectorAll(".provider-chip").forEach((btn) => {
		btn.addEventListener("click", () => {
			document.querySelectorAll(".provider-chip").forEach((b) => b.classList.remove("is-active"));
			btn.classList.add("is-active");
			state.providerFilter = btn.dataset.provider;
			applyFilters();
		});
	});

	// Pagination
	const goPrev = () => {
		if (state.page > 1) {
			state.page -= 1;
			renderCatalogPage();
		}
	};
	const goNext = () => {
		const totalPages = Math.ceil(state.filteredApis.length / PAGE_SIZE);
		if (state.page < totalPages) {
			state.page += 1;
			renderCatalogPage();
		}
	};
	$("prev-page-btn").addEventListener("click", goPrev);
	$("prev-page-btn-bottom").addEventListener("click", goPrev);
	$("next-page-btn").addEventListener("click", goNext);
	$("next-page-btn-bottom").addEventListener("click", goNext);

	// Catalog click delegation
	$("catalog-list").addEventListener("click", (e) => {
		const row = e.target.closest(".api-row");
		if (!row) {
			return;
		}
		const found = state.allApis.find((a) => a.id === row.dataset.apiId);
		if (found) {
			selectApi(found);
		}
	});

	// Inspector subtabs & actions
	document.querySelectorAll("[data-input-tab]").forEach((btn) => {
		btn.addEventListener("click", () => {
			document.querySelectorAll("[data-input-tab]").forEach((b) => b.classList.remove("is-active"));
			btn.classList.add("is-active");
			const isJson = btn.dataset.inputTab === "json";
			$("schema-form-wrap").classList.toggle("is-hidden", isJson);
			$("raw-json-wrap").classList.toggle("is-hidden", !isJson);
		});
	});
	$("raw-json-editor").addEventListener("input", updateCodeSnippet);
	$("partner-method-select").addEventListener("change", updateCodeSnippet);
	$("partner-path-input").addEventListener("input", updateCodeSnippet);

	document.querySelectorAll("[data-out-tab]").forEach((btn) => {
		btn.addEventListener("click", () => switchOutputTab(btn.dataset.outTab));
	});
	document.querySelectorAll(".lang-btn").forEach((btn) => {
		btn.addEventListener("click", () => {
			document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("is-active"));
			btn.classList.add("is-active");
			state.activeCodeLang = btn.dataset.lang;
			updateCodeSnippet();
		});
	});

	$("insp-refresh-btn").addEventListener(
		"click",
		() => state.selectedApi && selectApi(state.selectedApi),
	);
	$("insp-run-edge-btn").addEventListener("click", runSelectedEdgeFree);
	$("insp-run-btn").addEventListener("click", runSelectedUpstream);
	$("insp-add-pipeline-btn").addEventListener("click", () => addApiToPipeline(state.selectedApi));

	$("copy-output-btn").addEventListener("click", () => {
		if (!state.currentOutput) {
			return;
		}
		navigator.clipboard?.writeText(JSON.stringify(state.currentOutput, null, 2)).catch(() => {});
		$("copy-output-btn").textContent = "Copied";
		setTimeout(() => ($("copy-output-btn").textContent = "Copy"), 1200);
	});
	$("copy-code-btn").addEventListener("click", () => {
		navigator.clipboard?.writeText($("code-snippet-pre").textContent || "").catch(() => {});
		$("copy-code-btn").textContent = "Copied";
		setTimeout(() => ($("copy-code-btn").textContent = "Copy Snippet"), 1200);
	});
	$("download-output-btn").addEventListener("click", () => {
		if (!state.currentOutput) {
			return;
		}
		const blob = new Blob([JSON.stringify(state.currentOutput, null, 2)], {
			type: "application/json",
		});
		const a = document.createElement("a");
		a.href = URL.createObjectURL(blob);
		a.download = `${(state.selectedApi?.id || "response").replaceAll(/[^a-zA-Z0-9_-]/g, "_")}.json`;
		a.click();
		URL.revokeObjectURL(a.href);
	});

	// Edge tools workspace
	$("edge-tool-list").addEventListener("click", (e) => {
		const btn = e.target.closest(".edge-item");
		if (!btn) {
			return;
		}
		const found = state.edgeTools.find((t) => t.id === btn.dataset.edgeId);
		if (found) {
			selectEdgeTool(found);
		}
	});
	$("edge-execute-btn").addEventListener("click", executeActiveEdgeTool);

	// Pipeline Studio actions
	document.querySelectorAll(".recipe-btn").forEach((btn) => {
		btn.addEventListener("click", () => loadRecipe(btn.dataset.recipe));
	});
	$("pipeline-run-all-btn").addEventListener("click", runPipelineAll);
	$("pipeline-export-btn").addEventListener("click", exportPipelineScript);
	$("pipeline-clear-btn").addEventListener("click", () => {
		state.pipeline = [];
		renderPipeline();
	});

	// Pulse & Prober actions
	$("run-batch-probe-btn").addEventListener("click", runBatchProbe);
	$("refresh-pulse-btn").addEventListener("click", loadLivePulse);

	// Fetch live health + edge tools + initial catalog in parallel
	const [healthRes, initialRes] = await Promise.all([
		fetch("/api/health")
			.then((r) => r.json())
			.catch(() => null),
		fetch("/data/catalog-initial.json").then((r) => r.json()),
		loadEdgeTools(),
	]);

	if (healthRes?.edgeColo) {
		$("edge-colo-label").textContent = `Cloudflare Edge · ${healthRes.edgeColo} · Live Gateway`;
	}

	state.meta = initialRes;
	const t = initialRes.totals;
	$("stat-working").textContent = t.working_total.toLocaleString();
	$("stat-dead").textContent = (t.raw_total - t.working_total).toLocaleString();
	$("apps-stat-working").textContent = t.working_total.toLocaleString();
	$("apps-stat-dead").textContent = (t.raw_total - t.working_total).toLocaleString();
	$("stat-categories").textContent = String(initialRes.categories.length);
	$("count-all").textContent = t.working_total.toLocaleString();
	$("count-apify").textContent = t.apify_working.toLocaleString();
	$("count-apimesa").textContent = t.apimesa_working.toLocaleString();
	$("count-apyhub").textContent = t.apyhub_working.toLocaleString();
	$("count-blotato").textContent = t.blotato_working.toLocaleString();

	// Populate category select
	const catSel = $("category-select");
	catSel.innerHTML =
		`<option value="all">All Categories (${initialRes.categories.length})</option>` +
		initialRes.categories
			.map(
				(c, idx) =>
					`<option value="${escapeHtml(c)}">${escapeHtml(c)} (${initialRes.categoryCounts[idx].toLocaleString()})</option>`,
			)
			.join("");

	renderAuditTable(t);

	// Unpack initial 738 APIs immediately
	state.allApis = initialRes.items.map((r) => unpackRow(r, initialRes));
	$("count-edge-linked").textContent = String(state.allApis.filter((a) => a.edgeToolId).length);
	applyFilters();

	const appsSuite = initAppsSuite({
		countForCategories: (cats) => {
			if (!state.meta) {
				return 0;
			}
			const catSet = new Set(cats);
			let sum = 0;
			state.meta.categories.forEach((c, idx) => {
				if (catSet.has(c)) {
					sum += state.meta.categoryCounts[idx] || 0;
				}
			});
			return sum;
		},
		countMatchingQuery: (q) => {
			const ql = String(q || "")
				.trim()
				.toLowerCase();
			if (!ql) {
				return state.allApis.length;
			}
			return state.allApis.filter((a) => a.searchHaystack.includes(ql)).length;
		},
		getMatchingApis: (cats, q, limit = 8) => {
			const ql = String(q || "")
				.trim()
				.toLowerCase();
			const catSet = new Set(cats || []);
			const matched = state.allApis.filter((a) => {
				if (catSet.size > 0 && !a.categories.some((c) => catSet.has(c))) {
					return false;
				}
				if (ql && !a.searchHaystack.includes(ql)) {
					return false;
				}
				return true;
			});
			matched.sort((a, b) => b.users30 - a.users30 || b.runs - a.runs);
			return matched.slice(0, limit);
		},
		openApiInWorkbench: (apiId) => {
			const found = state.allApis.find((a) => a.id === apiId);
			switchWorkspace("workbench");
			if (found) {
				selectApi(found);
			}
		},
		browseCategoryInWorkbench: (cat) => {
			switchWorkspace("workbench");
			state.providerFilter = "all";
			document.querySelectorAll(".provider-chip").forEach((b) => {
				b.classList.toggle("is-active", b.dataset.provider === "all");
			});
			state.categoryFilter = cat;
			$("category-select").value = cat;
			applyFilters();
		},
		switchWorkspace,
	});

	// Auto-select top live Apify API in Workbench background
	const firstApify =
		state.filteredApis.find((a) => a.provider === "apify") || state.filteredApis[0];
	if (firstApify) {
		selectApi(firstApify);
	}

	// Stream remaining 9,028 verified APIs seamlessly in background
	try {
		const restRes = await fetch("/data/catalog-rest.json").then((r) => r.json());
		const restUnpacked = restRes.items.map((r) => unpackRow(r, initialRes));
		state.allApis = state.allApis.concat(restUnpacked);
		$("hydration-status").textContent =
			`${state.allApis.length.toLocaleString()} / ${t.working_total.toLocaleString()} verified live`;
		applyFilters();
		appsSuite.refreshMegaStrip();
	} catch {
		$("hydration-status").textContent = `${state.allApis.length.toLocaleString()} loaded`;
	}
}

bootstrap();
