import { env } from "cloudflare:workers";
import {
	runCityBriefApp,
	runCreatorVideoApp,
	runGamesApp,
	runIntelApp,
	runJobsApp,
	runLeadEnrichApp,
	runMegaOrchestrator,
	runProductScanApp,
	runSeoAuditApp,
	runSportsApp,
} from "./apps-api.ts";
import { EDGE_TOOLS, runEdgeTool } from "./edge-tools.ts";
import { isJsonObject } from "./types.ts";
import type { JsonObject, JsonValue } from "./types.ts";

const JSON_HEADERS: Record<string, string> = {
	"Content-Type": "application/json; charset=utf-8",
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
	"Access-Control-Allow-Headers":
		"Content-Type, X-Apify-Token, X-ApyHub-Token, X-ApiMesa-Key, X-Blotato-Key",
};

const MAX_BODY_CHARS = 500_000;
const ALLOWED_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
const REACHABLE_APIMESA_CODES = new Set([200, 400, 401, 403, 405]);
const REACHABLE_BLOTATO_CODES = new Set([200, 400, 401, 403, 404, 405]);

function jsonResponse(
	body: JsonObject,
	status = 200,
	extraHeaders?: Record<string, string>,
): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { ...JSON_HEADERS, ...extraHeaders },
	});
}

async function readBoundedText(
	resp: Response,
	limit = MAX_BODY_CHARS,
): Promise<{ text: string; truncated: boolean }> {
	const reader = resp.body?.getReader();
	if (!reader) {
		return { text: "", truncated: false };
	}
	const decoder = new TextDecoder();
	let text = "";
	let truncated = false;
	while (true) {
		const chunk = await reader.read();
		if (chunk.done) {
			break;
		}
		if (ArrayBuffer.isView(chunk.value)) {
			text += decoder.decode(chunk.value, { stream: true });
		}
		if (text.length >= limit) {
			text = text.slice(0, limit);
			truncated = true;
			await reader.cancel();
			break;
		}
	}
	text += decoder.decode();
	return { text, truncated };
}

function normalizeJsonValue(raw: unknown): JsonValue {
	if (
		raw === null ||
		typeof raw === "string" ||
		typeof raw === "number" ||
		typeof raw === "boolean"
	) {
		return raw;
	}
	if (Array.isArray(raw)) {
		return raw.map((item) => normalizeJsonValue(item));
	}
	if (typeof raw === "object") {
		const out: JsonObject = {};
		for (const [k, v] of Object.entries(raw)) {
			if (v !== undefined) {
				out[k] = normalizeJsonValue(v);
			}
		}
		return out;
	}
	return String(raw);
}

function tryParseJson(text: string): JsonValue {
	try {
		const parsed: unknown = JSON.parse(text);
		return normalizeJsonValue(parsed);
	} catch {
		return text;
	}
}

function sanitizeActorId(raw: string): string | null {
	const decoded = decodeURIComponent(raw).trim().replace("/", "~");
	if (!/^[a-zA-Z0-9._-]+~[a-zA-Z0-9._-]+$/.test(decoded)) {
		return null;
	}
	return decoded;
}

function sanitizeRelativePath(raw: string, fallback: string): string {
	const cleaned = (raw || fallback).trim();
	if (
		!cleaned.startsWith("/") ||
		cleaned.startsWith("//") ||
		cleaned.includes("://") ||
		cleaned.includes("..")
	) {
		return fallback;
	}
	return cleaned;
}

interface ApifyRunStats30Days {
	SUCCEEDED?: number;
	FAILED?: number;
	ABORTED?: number;
	"TIMED-OUT"?: number;
	TOTAL?: number;
}

interface ApifyActorData {
	id?: string;
	name?: string;
	username?: string;
	title?: string;
	description?: string;
	isPublic?: boolean;
	isDeprecated?: boolean;
	createdAt?: string;
	modifiedAt?: string;
	stats?: {
		totalBuilds?: number;
		totalRuns?: number;
		lastRunStartedAt?: string;
		totalUsers?: number;
		totalUsers30Days?: number;
		totalUsers7Days?: number;
		totalUsers90Days?: number;
		actorReviewCount?: number;
		actorReviewRating?: number;
		bookmarkCount?: number;
		publicActorRunStats30Days?: ApifyRunStats30Days;
	};
	taggedBuilds?: Record<string, { buildId?: string; buildNumber?: string; finishedAt?: string }>;
	pricingInfos?: Array<JsonObject>;
	defaultRunOptions?: JsonObject;
}

interface ApifyBuildData {
	id?: string;
	buildNumber?: string;
	status?: string;
	finishedAt?: string;
	inputSchema?: string | JsonObject;
	readme?: string;
}

interface ApifyStoreItem {
	username?: string;
	name?: string;
	title?: string;
	description?: string;
	pictureUrl?: string;
	isVerified?: boolean;
	currentPricingInfo?: { pricingModel?: string };
	stats?: {
		totalRuns?: number;
		totalUsers?: number;
		totalUsers30Days?: number;
		actorReviewRating?: number;
	};
}

async function handleApifyActorInspect(actorIdRaw: string): Promise<Response> {
	const actorId = sanitizeActorId(actorIdRaw);
	if (!actorId) {
		return jsonResponse(
			{ ok: false, error: "Invalid Apify actor identifier (expected username~actor-name)" },
			400,
		);
	}
	const started = Date.now();
	try {
		const [actorRes, buildRes] = await Promise.all([
			fetch(`https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}`, {
				headers: { "User-Agent": "API-Mega-Hub-Worker/1.0" },
				signal: AbortSignal.timeout(12_000),
			}),
			fetch(`https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/builds/default`, {
				headers: { "User-Agent": "API-Mega-Hub-Worker/1.0" },
				signal: AbortSignal.timeout(12_000),
			}),
		]);
		const latencyMs = Date.now() - started;

		if (!actorRes.ok) {
			return jsonResponse(
				{
					ok: false,
					status: actorRes.status,
					latencyMs,
					actorId,
					error: `Apify upstream returned HTTP ${actorRes.status}`,
				},
				actorRes.status === 404 ? 404 : 502,
			);
		}

		const actorJson = await actorRes.json<{ data?: ApifyActorData }>();
		const actor = actorJson.data ?? {};
		let build: ApifyBuildData | null = null;
		let parsedInputSchema: JsonObject | null = null;
		let readme = "";

		if (buildRes.ok) {
			const buildJson = await buildRes.json<{ data?: ApifyBuildData }>();
			build = buildJson.data ?? null;
			if (build?.inputSchema) {
				if (typeof build.inputSchema === "string") {
					const parsed = tryParseJson(build.inputSchema);
					if (isJsonObject(parsed)) {
						parsedInputSchema = parsed;
					}
				} else if (isJsonObject(build.inputSchema)) {
					parsedInputSchema = build.inputSchema;
				}
			}
			if (typeof build?.readme === "string") {
				readme = build.readme.slice(0, 40_000);
			}
		}

		const run30 = actor.stats?.publicActorRunStats30Days ?? {};
		const total30 = run30.TOTAL ?? 0;
		const succeeded30 = run30.SUCCEEDED ?? 0;
		const successRate = total30 > 0 ? Math.round((succeeded30 / total30) * 1000) / 10 : null;

		const latestBuild = actor.taggedBuilds?.latest;
		return jsonResponse(
			{
				ok: true,
				status: 200,
				latencyMs,
				actorId,
				liveEndpoint: `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items`,
				actor: {
					id: actor.id ?? null,
					username: actor.username ?? null,
					name: actor.name ?? null,
					title: actor.title ?? actor.name ?? actorId,
					description: actor.description ?? "",
					isPublic: actor.isPublic ?? true,
					isDeprecated: actor.isDeprecated ?? false,
					createdAt: actor.createdAt ?? null,
					modifiedAt: actor.modifiedAt ?? null,
					lastRunStartedAt: actor.stats?.lastRunStartedAt ?? null,
					totalRuns: actor.stats?.totalRuns ?? 0,
					totalUsers: actor.stats?.totalUsers ?? 0,
					totalUsers30Days: actor.stats?.totalUsers30Days ?? 0,
					totalUsers7Days: actor.stats?.totalUsers7Days ?? 0,
					rating: actor.stats?.actorReviewRating ?? null,
					reviewCount: actor.stats?.actorReviewCount ?? 0,
					bookmarkCount: actor.stats?.bookmarkCount ?? 0,
					runStats30Days: {
						SUCCEEDED: run30.SUCCEEDED ?? 0,
						FAILED: run30.FAILED ?? 0,
						ABORTED: run30.ABORTED ?? 0,
						"TIMED-OUT": run30["TIMED-OUT"] ?? 0,
						TOTAL: total30,
					},
					successRate,
					latestBuild: latestBuild
						? {
								buildId: latestBuild.buildId ?? null,
								buildNumber: latestBuild.buildNumber ?? null,
								finishedAt: latestBuild.finishedAt ?? null,
							}
						: null,
					pricingInfos: actor.pricingInfos ?? [],
					defaultRunOptions: actor.defaultRunOptions ?? null,
				},
				build: build
					? {
							id: build.id ?? null,
							buildNumber: build.buildNumber ?? null,
							status: build.status ?? null,
							finishedAt: build.finishedAt ?? null,
						}
					: null,
				inputSchema: parsedInputSchema,
				readme,
			},
			200,
			{ "Cache-Control": "public, max-age=60" },
		);
	} catch (error) {
		return jsonResponse(
			{
				ok: false,
				latencyMs: Date.now() - started,
				actorId,
				error: error instanceof Error ? error.message : "Failed to inspect Apify actor",
			},
			502,
		);
	}
}

async function handleApifyRun(request: Request): Promise<Response> {
	const token = request.headers.get("X-Apify-Token")?.trim();
	if (!token) {
		return jsonResponse(
			{
				ok: false,
				error:
					"Missing Apify API token. Open the API Key Vault and enter your Apify token to execute actors live.",
			},
			401,
		);
	}
	let body: { actorId?: string; input?: JsonValue; mode?: "sync" | "async"; timeoutSecs?: number };
	try {
		body = await request.json();
	} catch {
		return jsonResponse({ ok: false, error: "Invalid JSON request body" }, 400);
	}
	const actorId = sanitizeActorId(body.actorId ?? "");
	if (!actorId) {
		return jsonResponse({ ok: false, error: "Invalid actorId" }, 400);
	}
	const mode = body.mode === "async" ? "async" : "sync";
	const timeoutSecs = Math.min(Math.max(Number(body.timeoutSecs) || 45, 5), 120);
	const targetUrl =
		mode === "sync"
			? `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?timeout=${timeoutSecs}`
			: `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/runs`;

	const started = Date.now();
	try {
		const upstream = await fetch(targetUrl, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
				"User-Agent": "API-Mega-Hub-Worker/1.0",
			},
			body: JSON.stringify(body.input ?? {}),
			signal: AbortSignal.timeout((timeoutSecs + 10) * 1000),
		});
		const latencyMs = Date.now() - started;
		const { text, truncated } = await readBoundedText(upstream);
		const data = tryParseJson(text);
		return jsonResponse({
			ok: upstream.ok,
			status: upstream.status,
			latencyMs,
			mode,
			actorId,
			truncated,
			itemCount: Array.isArray(data) ? data.length : null,
			headers: {
				"content-type": upstream.headers.get("content-type"),
				"x-apify-pagination-total": upstream.headers.get("x-apify-pagination-total"),
			},
			data,
		});
	} catch (error) {
		return jsonResponse(
			{
				ok: false,
				latencyMs: Date.now() - started,
				actorId,
				error: error instanceof Error ? error.message : "Upstream Apify execution failed",
			},
			502,
		);
	}
}

async function handleApifyPulse(request: Request, ctx: ExecutionContext): Promise<Response> {
	const reqUrl = new URL(request.url);
	const limit = Math.min(Math.max(Number(reqUrl.searchParams.get("limit")) || 24, 1), 50);
	const offset = Math.min(Math.max(Number(reqUrl.searchParams.get("offset")) || 0, 0), 5000);
	const search = (reqUrl.searchParams.get("search") ?? "").trim().slice(0, 80);

	const upstreamUrl = new URL("https://api.apify.com/v2/store");
	upstreamUrl.searchParams.set("limit", String(limit));
	upstreamUrl.searchParams.set("offset", String(offset));
	if (search) {
		upstreamUrl.searchParams.set("search", search);
	}

	const cacheKey = new Request(upstreamUrl.toString());
	const cache = caches.default;
	const cached = await cache.match(cacheKey);
	if (cached) {
		const cloned = new Response(cached.body, cached);
		cloned.headers.set("X-Edge-Cache", "HIT");
		return cloned;
	}

	const started = Date.now();
	try {
		const upstream = await fetch(upstreamUrl.toString(), {
			headers: { "User-Agent": "API-Mega-Hub-Worker/1.0" },
			signal: AbortSignal.timeout(10_000),
		});
		const latencyMs = Date.now() - started;
		if (!upstream.ok) {
			return jsonResponse({ ok: false, status: upstream.status, latencyMs }, 502);
		}
		const payload = await upstream.json<{
			data?: { total?: number; count?: number; items?: Array<ApifyStoreItem> };
		}>();
		const response = jsonResponse(
			{
				ok: true,
				latencyMs,
				totalStoreActors: payload.data?.total ?? 0,
				count: payload.data?.count ?? 0,
				items: (payload.data?.items ?? []).map((it) => ({
					id: `${it.username ?? ""}~${it.name ?? ""}`,
					title: it.title ?? it.name ?? "",
					username: it.username ?? "",
					name: it.name ?? "",
					description: (it.description ?? "").slice(0, 220),
					icon: it.pictureUrl ?? "",
					verified: Boolean(it.isVerified),
					pricing: it.currentPricingInfo?.pricingModel ?? "FREE",
					runs: it.stats?.totalRuns ?? 0,
					users: it.stats?.totalUsers ?? 0,
					users30: it.stats?.totalUsers30Days ?? 0,
					rating: it.stats?.actorReviewRating ?? null,
				})),
			},
			200,
			{ "Cache-Control": "public, max-age=120", "X-Edge-Cache": "MISS" },
		);
		ctx.waitUntil(cache.put(cacheKey, response.clone()));
		return response;
	} catch (error) {
		return jsonResponse(
			{
				ok: false,
				latencyMs: Date.now() - started,
				error: error instanceof Error ? error.message : "Pulse fetch failed",
			},
			502,
		);
	}
}

async function handlePartnerProxy(
	request: Request,
	provider: "apyhub" | "apimesa" | "blotato",
): Promise<Response> {
	const headerName =
		provider === "apyhub"
			? "X-ApyHub-Token"
			: provider === "apimesa"
				? "X-ApiMesa-Key"
				: "X-Blotato-Key";
	const apiKey = request.headers.get(headerName)?.trim();
	if (!apiKey) {
		return jsonResponse(
			{
				ok: false,
				error: `Missing ${provider} API key. Open the API Key Vault to configure your ${provider} key.`,
			},
			401,
		);
	}

	let body: {
		path?: string;
		method?: string;
		payload?: JsonValue;
		query?: Record<string, string>;
	};
	try {
		body = await request.json();
	} catch {
		return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
	}

	const rawMethod = String(body.method ?? "POST").toUpperCase();
	const method = ALLOWED_METHODS.has(rawMethod) ? rawMethod : "POST";

	const origin =
		provider === "apyhub"
			? "https://api.apyhub.com"
			: provider === "apimesa"
				? "https://apimesa.com"
				: "https://backend.blotato.com";

	const defaultPath =
		provider === "apyhub"
			? "/utility/info"
			: provider === "apimesa"
				? "/api/v1/account/credits"
				: "/v2/users/me/accounts";

	const safePath = sanitizeRelativePath(body.path ?? defaultPath, defaultPath);
	const target = new URL(`${origin}${safePath}`);
	if (body.query && typeof body.query === "object") {
		for (const [k, v] of Object.entries(body.query)) {
			target.searchParams.set(k, String(v));
		}
	}

	const headers: Record<string, string> = {
		"User-Agent": "API-Mega-Hub-Worker/1.0",
		Accept: "application/json",
	};
	if (provider === "apyhub") {
		headers["apy-token"] = apiKey;
	} else if (provider === "apimesa") {
		headers["x-api-key"] = apiKey;
	} else {
		headers["blotato-api-key"] = apiKey;
	}

	const init: RequestInit = {
		method,
		headers,
		signal: AbortSignal.timeout(25_000),
	};
	if (method !== "GET" && method !== "DELETE" && body.payload !== undefined) {
		headers["Content-Type"] = "application/json";
		init.body = JSON.stringify(body.payload);
	}

	const started = Date.now();
	try {
		const upstream = await fetch(target.toString(), init);
		const latencyMs = Date.now() - started;
		const { text, truncated } = await readBoundedText(upstream);
		return jsonResponse({
			ok: upstream.ok,
			status: upstream.status,
			latencyMs,
			provider,
			url: target.toString(),
			method,
			truncated,
			data: tryParseJson(text),
		});
	} catch (error) {
		return jsonResponse(
			{
				ok: false,
				latencyMs: Date.now() - started,
				provider,
				error: error instanceof Error ? error.message : "Partner proxy call failed",
			},
			502,
		);
	}
}

async function handleBatchProbe(request: Request): Promise<Response> {
	let body: { targets?: Array<{ id: string; provider: string }> };
	try {
		body = await request.json();
	} catch {
		return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
	}
	const targets = Array.isArray(body.targets) ? body.targets.slice(0, 12) : [];
	if (targets.length === 0) {
		return jsonResponse({ ok: false, error: "Provide 1 to 12 targets to probe" }, 400);
	}

	const results: Array<JsonObject> = await Promise.all(
		targets.map(async (t): Promise<JsonObject> => {
			const started = Date.now();
			try {
				if (t.provider === "apify") {
					const actorId = sanitizeActorId(t.id);
					if (!actorId) {
						return { id: t.id, provider: t.provider, reachable: false, status: 400, latencyMs: 0 };
					}
					const res = await fetch(`https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}`, {
						headers: { "User-Agent": "API-Mega-Hub-Probe/1.0" },
						signal: AbortSignal.timeout(8000),
					});
					const latencyMs = Date.now() - started;
					if (!res.ok) {
						return {
							id: t.id,
							provider: t.provider,
							reachable: false,
							status: res.status,
							latencyMs,
						};
					}
					const json = await res.json<{ data?: ApifyActorData }>();
					const stats = json.data?.stats;
					const run30 = stats?.publicActorRunStats30Days;
					const total30 = run30?.TOTAL ?? 0;
					const succ30 = run30?.SUCCEEDED ?? 0;
					return {
						id: t.id,
						provider: t.provider,
						reachable: true,
						status: res.status,
						latencyMs,
						totalRuns: stats?.totalRuns ?? 0,
						users30Days: stats?.totalUsers30Days ?? 0,
						successRate: total30 > 0 ? Math.round((succ30 / total30) * 1000) / 10 : null,
						lastRunStartedAt: stats?.lastRunStartedAt ?? null,
					};
				}

				if (t.provider === "apyhub") {
					const slug = t.id.replace(/^apyhub:/, "");
					if (!/^[a-zA-Z0-9_-]+$/.test(slug)) {
						return { id: t.id, provider: t.provider, reachable: false, status: 400, latencyMs: 0 };
					}
					const res = await fetch(`https://apyhub.com/utility/${slug}`, {
						method: "HEAD",
						headers: { "User-Agent": "API-Mega-Hub-Probe/1.0" },
						signal: AbortSignal.timeout(8000),
					});
					return {
						id: t.id,
						provider: t.provider,
						reachable: res.status >= 200 && res.status < 400,
						status: res.status,
						latencyMs: Date.now() - started,
					};
				}

				if (t.provider === "apimesa") {
					const res = await fetch("https://apimesa.com/api/v1/account/credits", {
						headers: { "User-Agent": "API-Mega-Hub-Probe/1.0" },
						signal: AbortSignal.timeout(8000),
					});
					return {
						id: t.id,
						provider: t.provider,
						reachable: REACHABLE_APIMESA_CODES.has(res.status),
						status: res.status,
						latencyMs: Date.now() - started,
						note: res.status === 401 ? "Live API Gateway (Auth Required)" : null,
					};
				}

				if (t.provider === "blotato") {
					const res = await fetch("https://backend.blotato.com/v2/users/me/accounts", {
						headers: { "User-Agent": "API-Mega-Hub-Probe/1.0" },
						signal: AbortSignal.timeout(8000),
					});
					return {
						id: t.id,
						provider: t.provider,
						reachable: REACHABLE_BLOTATO_CODES.has(res.status),
						status: res.status,
						latencyMs: Date.now() - started,
						note: "Live Blotato API Host",
					};
				}

				return { id: t.id, provider: t.provider, reachable: false, status: 400, latencyMs: 0 };
			} catch (error) {
				return {
					id: t.id,
					provider: t.provider,
					reachable: false,
					status: 0,
					latencyMs: Date.now() - started,
					error: error instanceof Error ? error.message : "Probe error",
				};
			}
		}),
	);

	return jsonResponse({
		ok: true,
		probedAt: new Date().toISOString(),
		count: results.length,
		reachableCount: results.filter((r) => r.reachable === true).length,
		results,
	});
}

export default {
	async fetch(request: Request, _env: unknown, ctx: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);
		const path = url.pathname;

		if (request.method === "OPTIONS" && path.startsWith("/api/")) {
			return new Response(null, { status: 204, headers: JSON_HEADERS });
		}

		if (path.startsWith("/api/")) {
			const colo = (request as Request & { cf?: { colo?: string } }).cf?.colo ?? "LOCAL";
			console.log(JSON.stringify({ event: "api_request", method: request.method, path, colo }));

			if (path === "/api/health" && request.method === "GET") {
				return jsonResponse({
					ok: true,
					service: "api-mega-hub",
					edgeColo: colo,
					timestamp: new Date().toISOString(),
					edgeToolsCount: EDGE_TOOLS.length,
					providers: ["apify", "apyhub", "apimesa", "blotato", "edge"],
				});
			}

			if (path === "/api/edge/tools" && request.method === "GET") {
				return jsonResponse({
					ok: true,
					tools: EDGE_TOOLS.map((t) => ({
						id: t.id,
						title: t.title,
						category: t.category,
						description: t.description,
						examplePayload: t.examplePayload,
					})),
				});
			}

			if (path === "/api/edge/run" && request.method === "POST") {
				const started = Date.now();
				try {
					const body = await request.json<{ toolId?: string; input?: JsonObject }>();
					if (!body.toolId) {
						return jsonResponse({ ok: false, error: "Missing toolId" }, 400);
					}
					const result = await runEdgeTool(body.toolId, body.input ?? {});
					return jsonResponse({
						ok: true,
						toolId: body.toolId,
						edgeColo: colo,
						latencyMs: Date.now() - started,
						data: result,
					});
				} catch (error) {
					return jsonResponse(
						{
							ok: false,
							latencyMs: Date.now() - started,
							error: error instanceof Error ? error.message : "Edge tool execution failed",
						},
						400,
					);
				}
			}

			if (path.startsWith("/api/apify/actor/") && request.method === "GET") {
				const actorId = path.slice("/api/apify/actor/".length);
				return handleApifyActorInspect(actorId);
			}

			if (path === "/api/apify/run" && request.method === "POST") {
				return handleApifyRun(request);
			}

			if (path.startsWith("/api/apify/run/") && request.method === "GET") {
				const runId = path.slice("/api/apify/run/".length);
				const token = request.headers.get("X-Apify-Token")?.trim();
				if (!token) {
					return jsonResponse({ ok: false, error: "Missing X-Apify-Token" }, 401);
				}
				if (!/^[a-zA-Z0-9_-]+$/.test(runId)) {
					return jsonResponse({ ok: false, error: "Invalid runId" }, 400);
				}
				const res = await fetch(`https://api.apify.com/v2/actor-runs/${runId}`, {
					headers: { Authorization: `Bearer ${token}` },
					signal: AbortSignal.timeout(10_000),
				});
				const { text } = await readBoundedText(res);
				return jsonResponse({ ok: res.ok, status: res.status, data: tryParseJson(text) });
			}

			if (path.startsWith("/api/apify/dataset/") && request.method === "GET") {
				const dsId = path.slice("/api/apify/dataset/".length);
				const token = request.headers.get("X-Apify-Token")?.trim();
				if (!token) {
					return jsonResponse({ ok: false, error: "Missing X-Apify-Token" }, 401);
				}
				if (!/^[a-zA-Z0-9_-]+$/.test(dsId)) {
					return jsonResponse({ ok: false, error: "Invalid datasetId" }, 400);
				}
				const res = await fetch(`https://api.apify.com/v2/datasets/${dsId}/items?limit=100`, {
					headers: { Authorization: `Bearer ${token}` },
					signal: AbortSignal.timeout(12_000),
				});
				const { text, truncated } = await readBoundedText(res);
				return jsonResponse({
					ok: res.ok,
					status: res.status,
					truncated,
					data: tryParseJson(text),
				});
			}

			if (path === "/api/apify/pulse" && request.method === "GET") {
				return handleApifyPulse(request, ctx);
			}

			if (path === "/api/run/apyhub" && request.method === "POST") {
				return handlePartnerProxy(request, "apyhub");
			}

			if (path === "/api/run/apimesa" && request.method === "POST") {
				return handlePartnerProxy(request, "apimesa");
			}

			if (path === "/api/run/blotato" && request.method === "POST") {
				return handlePartnerProxy(request, "blotato");
			}

			if (path === "/api/probe/batch" && request.method === "POST") {
				return handleBatchProbe(request);
			}

			if (path.startsWith("/api/app/")) {
				try {
					if (path === "/api/app/seo-audit" && request.method === "POST") {
						const body = await request.json<{ url?: string }>();
						const data = await runSeoAuditApp(body.url ?? "");
						return jsonResponse({ ok: true, edgeColo: colo, data });
					}
					if (path === "/api/app/lead-enrich" && request.method === "POST") {
						const body = await request.json<{ domain?: string }>();
						const data = await runLeadEnrichApp(body.domain ?? "");
						return jsonResponse({ ok: true, edgeColo: colo, data });
					}
					if (path === "/api/app/jobs" && request.method === "GET") {
						const data = await runJobsApp(
							url.searchParams.get("q") ?? "",
							url.searchParams.get("category") ?? "all",
						);
						return jsonResponse({ ok: true, edgeColo: colo, data }, 200, {
							"Cache-Control": "public, max-age=180",
						});
					}
					if (path === "/api/app/intel" && request.method === "GET") {
						const data = await runIntelApp(
							url.searchParams.get("tab") ?? "news",
							url.searchParams.get("q") ?? "",
						);
						return jsonResponse({ ok: true, edgeColo: colo, data }, 200, {
							"Cache-Control": "public, max-age=120",
						});
					}
					if (path === "/api/app/creator-video" && request.method === "POST") {
						const body = await request.json<{ url?: string; angle?: string }>();
						const data = await runCreatorVideoApp(body.url ?? "", body.angle ?? "editorial");
						return jsonResponse({ ok: true, edgeColo: colo, data });
					}
					if (path === "/api/app/product-scan" && request.method === "POST") {
						const body = await request.json<{
							url?: string;
							amount?: number;
							currency?: string;
						}>();
						const data = await runProductScanApp(
							body.url ?? "",
							Number(body.amount) || 0,
							body.currency ?? "USD",
						);
						return jsonResponse({ ok: true, edgeColo: colo, data });
					}
					if (path === "/api/app/city-brief" && request.method === "GET") {
						const data = await runCityBriefApp(url.searchParams.get("city") ?? "Manila");
						return jsonResponse({ ok: true, edgeColo: colo, data }, 200, {
							"Cache-Control": "public, max-age=300",
						});
					}
					if (path === "/api/app/sports" && request.method === "GET") {
						const data = await runSportsApp(url.searchParams.get("league") ?? "nba");
						return jsonResponse({ ok: true, edgeColo: colo, data }, 200, {
							"Cache-Control": "public, max-age=60",
						});
					}
					if (path === "/api/app/games" && request.method === "GET") {
						const data = await runGamesApp(url.searchParams.get("q") ?? "");
						return jsonResponse({ ok: true, edgeColo: colo, data }, 200, {
							"Cache-Control": "public, max-age=180",
						});
					}
					if (path === "/api/app/orchestrate" && request.method === "POST") {
						const body = await request.json<{ query?: string }>();
						const data = await runMegaOrchestrator(body.query ?? "");
						return jsonResponse({ ok: true, edgeColo: colo, data });
					}
				} catch (error) {
					return jsonResponse(
						{
							ok: false,
							error: error instanceof Error ? error.message : "Application request failed",
						},
						400,
					);
				}
			}

			return jsonResponse({ ok: false, error: `Unknown API route: ${path}` }, 404);
		}

		return env.ASSETS.fetch(request);
	},
} satisfies ExportedHandler;
