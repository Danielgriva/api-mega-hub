import { isJsonObject } from "./types.ts";
import type { JsonObject, JsonValue } from "./types.ts";

/**
 * Zero-key native Cloudflare Edge implementations for developer, validation,
 * extraction, and network utility APIs featured in API-mega-list (APIMesa & ApyHub).
 */

export interface EdgeToolSpec {
	id: string;
	title: string;
	category: string;
	description: string;
	examplePayload: JsonObject;
}

export const EDGE_TOOLS: Array<EdgeToolSpec> = [
	{
		id: "api-response-shape",
		title: "API Response Shape Analyzer",
		category: "AI Agent Tools",
		description:
			"Summarize any JSON payload into field paths, inferred types, nullability, and a compact schema.",
		examplePayload: {
			payload: {
				id: "usr_9182",
				name: "Ada Lovelace",
				active: true,
				roles: ["admin", "architect"],
				metrics: { requests: 1420, latencyMs: 38.4 },
			},
		},
	},
	{
		id: "json-schema-infer",
		title: "JSON Schema Infer",
		category: "AI Agent Tools",
		description:
			"Infer a Draft 2020-12 JSON Schema directly from any sample JSON response or object.",
		examplePayload: {
			sample: {
				product: "API Mega Hub",
				version: 2,
				live: true,
				tags: ["cloudflare", "workers", "apis"],
			},
		},
	},
	{
		id: "json-schema-validate",
		title: "JSON Schema Validate",
		category: "AI Agent Tools",
		description:
			"Validate JSON data against a schema (types, required keys, enums, numeric bounds, array items).",
		examplePayload: {
			schema: {
				type: "object",
				required: ["email", "plan"],
				properties: {
					email: { type: "string" },
					plan: { type: "string", enum: ["free", "pro", "enterprise"] },
					seats: { type: "number", minimum: 1, maximum: 500 },
				},
			},
			data: { email: "dev@example.com", plan: "pro", seats: 12 },
		},
	},
	{
		id: "curl-to-fetch",
		title: "cURL to JavaScript Fetch",
		category: "Developer Tools",
		description: "Parse a cURL command and generate clean modern JavaScript fetch() code.",
		examplePayload: {
			curl: "curl -X POST https://api.apify.com/v2/acts/apify~hello-world/run-sync-get-dataset-items -H 'Content-Type: application/json' -H 'Authorization: Bearer YOUR_TOKEN' -d '{\"message\":\"Hello Edge\"}'",
		},
	},
	{
		id: "curl-to-python",
		title: "cURL to Python Requests",
		category: "Developer Tools",
		description: "Parse a cURL command and convert it into production-ready Python requests code.",
		examplePayload: {
			curl: "curl -X POST https://api.apify.com/v2/acts/apify~hello-world/run-sync-get-dataset-items -H 'Content-Type: application/json' -d '{\"message\":\"Hello Python\"}'",
		},
	},
	{
		id: "env-var-template",
		title: "Env Var Template Generator",
		category: "Developer Tools",
		description:
			"Generate a sanitized .env.example file and Markdown documentation table from env definitions.",
		examplePayload: {
			input:
				"APIFY_API_TOKEN=apify_api_secret123\nAPYHUB_TOKEN=apy_live_987\nDATABASE_URL=postgres://user:pass@host:5432/app\nPORT=8787",
		},
	},
	{
		id: "openapi-validate",
		title: "OpenAPI Structure Validator",
		category: "AI Agent Tools",
		description:
			"Validate OpenAPI 3.x document structure, list operations, count endpoints, and flag missing fields.",
		examplePayload: {
			spec: {
				openapi: "3.1.0",
				info: { title: "Sample API", version: "1.0.0" },
				paths: {
					"/v1/items": {
						get: { summary: "List items", responses: { "200": { description: "OK" } } },
						post: { summary: "Create item", responses: { "201": { description: "Created" } } },
					},
				},
			},
		},
	},
	{
		id: "webhook-replay-payload",
		title: "Webhook Replay & HMAC Signer",
		category: "Developer Tools",
		description:
			"Generate an HMAC-SHA256 signed webhook delivery payload and replayable cURL command via Web Crypto.",
		examplePayload: {
			url: "https://example.com/webhooks/events",
			secret: "whsec_demo_signing_key",
			event: "actor.run.succeeded",
			body: { runId: "run_8912", items: 42 },
		},
	},
	{
		id: "webpage-metadata",
		title: "Live Webpage Metadata & Link Extractor",
		category: "Data Extraction",
		description:
			"Fetch any public webpage live from Cloudflare Edge and extract title, meta tags, OpenGraph, headings, and links.",
		examplePayload: {
			url: "https://developers.cloudflare.com/workers/",
		},
	},
	{
		id: "dns-lookup",
		title: "Live DNS-over-HTTPS Lookup",
		category: "Domain Health",
		description:
			"Query live DNS records (A, AAAA, MX, TXT, NS, CNAME) via Cloudflare 1.1.1.1 DNS-over-HTTPS.",
		examplePayload: {
			domain: "cloudflare.com",
			types: ["A", "AAAA", "MX", "TXT", "NS"],
		},
	},
	{
		id: "sitemap-robots-audit",
		title: "Live Robots.txt & Sitemap Audit",
		category: "SEO Tools",
		description:
			"Fetch and parse live robots.txt directives and sitemap references for any public domain.",
		examplePayload: {
			domain: "apify.com",
		},
	},
	{
		id: "text-intelligence",
		title: "Text Intelligence & PII Anonymizer",
		category: "Artificial Intelligence",
		description:
			"Compute word/sentence statistics, top keywords, reading time, tone indicators, and redact emails/phones/IPs.",
		examplePayload: {
			text: "Contact Ada Lovelace at ada@analytical-engine.org or +1-415-555-0192 regarding the Cloudflare Workers deployment at 203.0.113.42. The new API gateway is fast, reliable, and clean.",
			anonymize: true,
		},
	},
	{
		id: "data-validator",
		title: "Multi-Format Data Validator",
		category: "Data Validation",
		description:
			"Validate emails, URLs, IPv4/IPv6 addresses, UUIDs, JSON strings, and check digits in one call.",
		examplePayload: {
			email: "engineer@cloudflare.com",
			url: "https://github.com/cporter202/API-mega-list",
			ipv4: "1.1.1.1",
			uuid: "550e8400-e29b-41d4-a716-446655440000",
		},
	},
	{
		id: "crypto-hash-encode",
		title: "Web Crypto Hash, UUID & Base64 Utility",
		category: "Developer Tools",
		description:
			"Compute SHA-256 / SHA-512 digests, Base64 encoding, and cryptographically secure UUID v4 tokens at the edge.",
		examplePayload: {
			text: "API Mega Hub on Cloudflare Workers",
		},
	},
];

function isPublicHttpUrl(raw: string): URL | null {
	try {
		const u = new URL(raw);
		if (u.protocol !== "https:" && u.protocol !== "http:") {
			return null;
		}
		const host = u.hostname.toLowerCase();
		if (
			host === "localhost" ||
			host.endsWith(".local") ||
			host.endsWith(".internal") ||
			host === "0.0.0.0" ||
			host === "::1" ||
			host.startsWith("127.") ||
			host.startsWith("10.") ||
			host.startsWith("192.168.") ||
			host.startsWith("169.254.") ||
			/^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
			host.startsWith("[")
		) {
			return null;
		}
		return u;
	} catch {
		return null;
	}
}

function inferSchema(value: JsonValue | undefined): JsonObject {
	if (value === null || value === undefined) {
		return { type: "null" };
	}
	if (Array.isArray(value)) {
		return {
			type: "array",
			items: value.length > 0 ? inferSchema(value[0]) : {},
		};
	}
	if (typeof value === "string") {
		if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) {
			return { type: "string", format: "date-time" };
		}
		if (/^https?:\/\//.test(value)) {
			return { type: "string", format: "uri" };
		}
		if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
			return { type: "string", format: "email" };
		}
		return { type: "string" };
	}
	if (typeof value === "number") {
		return { type: Number.isInteger(value) ? "integer" : "number" };
	}
	if (typeof value === "boolean") {
		return { type: "boolean" };
	}
	const properties: JsonObject = {};
	const required: Array<string> = [];
	for (const [k, v] of Object.entries(value)) {
		properties[k] = inferSchema(v);
		if (v !== null && v !== undefined) {
			required.push(k);
		}
	}
	return { type: "object", properties, required };
}

function collectShape(
	value: JsonValue | undefined,
	prefix: string,
	fields: Array<{ path: string; type: string; sample: string }>,
): void {
	if (fields.length > 150) {
		return;
	}
	if (value === null || value === undefined) {
		fields.push({ path: prefix || "$", type: "null", sample: "null" });
		return;
	}
	if (Array.isArray(value)) {
		fields.push({
			path: prefix || "$",
			type: `array[${value.length}]`,
			sample: JSON.stringify(value.slice(0, 2)).slice(0, 80),
		});
		if (value.length > 0 && isJsonObject(value[0])) {
			collectShape(value[0], `${prefix}[]`, fields);
		}
		return;
	}
	if (isJsonObject(value)) {
		for (const [k, v] of Object.entries(value)) {
			const next = prefix ? `${prefix}.${k}` : k;
			if (isJsonObject(v)) {
				fields.push({ path: next, type: "object", sample: `{${Object.keys(v).join(", ")}}` });
				collectShape(v, next, fields);
			} else {
				collectShape(v, next, fields);
			}
		}
		return;
	}
	fields.push({
		path: prefix || "$",
		type: typeof value === "number" && Number.isInteger(value) ? "integer" : typeof value,
		sample: String(value).slice(0, 80),
	});
}

function validateAgainstSchema(
	data: JsonValue | undefined,
	schema: JsonObject,
	path = "$",
	errors: Array<string> = [],
): Array<string> {
	const expectedType = schema.type;
	if (typeof expectedType === "string") {
		const actualType =
			data === null || data === undefined ? "null" : Array.isArray(data) ? "array" : typeof data;
		const typeOk =
			expectedType === actualType ||
			(expectedType === "integer" && typeof data === "number" && Number.isInteger(data));
		if (!typeOk) {
			errors.push(`${path}: expected ${expectedType}, got ${actualType}`);
			return errors;
		}
	}
	if (Array.isArray(schema.enum) && data !== undefined && !schema.enum.includes(data)) {
		errors.push(`${path}: value ${JSON.stringify(data)} not in enum [${schema.enum.join(", ")}]`);
	}
	if (typeof data === "number") {
		if (typeof schema.minimum === "number" && data < schema.minimum) {
			errors.push(`${path}: ${data} < minimum ${schema.minimum}`);
		}
		if (typeof schema.maximum === "number" && data > schema.maximum) {
			errors.push(`${path}: ${data} > maximum ${schema.maximum}`);
		}
	}
	if (isJsonObject(data)) {
		if (Array.isArray(schema.required)) {
			for (const reqKey of schema.required) {
				if (typeof reqKey === "string" && !(reqKey in data)) {
					errors.push(`${path}: missing required property "${reqKey}"`);
				}
			}
		}
		if (isJsonObject(schema.properties)) {
			for (const [k, propSchema] of Object.entries(schema.properties)) {
				if (k in data && isJsonObject(propSchema)) {
					validateAgainstSchema(data[k], propSchema, `${path}.${k}`, errors);
				}
			}
		}
	}
	if (Array.isArray(data) && isJsonObject(schema.items)) {
		const itemSchema = schema.items;
		data.slice(0, 50).forEach((item, idx) => {
			validateAgainstSchema(item, itemSchema, `${path}[${idx}]`, errors);
		});
	}
	return errors;
}

function parseCurl(cmd: string): {
	method: string;
	url: string;
	headers: Record<string, string>;
	body: string | null;
} {
	const cleaned = cmd.replaceAll(/\\\r?\n/g, " ").trim();
	const urlMatch = cleaned.match(/https?:\/\/[^\s'"]+/);
	const url = urlMatch ? urlMatch[0] : "https://example.com";
	const methodMatch = cleaned.match(/(?:-X|--request)\s+['"]?([A-Z]+)['"]?/i);
	const headers: Record<string, string> = {};
	const headerRegex = /(?:-H|--header)\s+(?:'([^']+)'|"([^"]+)")/g;
	let hm: RegExpExecArray | null;
	while ((hm = headerRegex.exec(cleaned)) !== null) {
		const raw = hm[1] || hm[2] || "";
		const idx = raw.indexOf(":");
		if (idx > 0) {
			headers[raw.slice(0, idx).trim()] = raw.slice(idx + 1).trim();
		}
	}
	const bodyMatch = cleaned.match(
		/(?:-d|--data|--data-raw|--data-binary)\s+(?:'([^']*)'|"([^"]*)")/,
	);
	const body = bodyMatch ? (bodyMatch[1] ?? bodyMatch[2] ?? null) : null;
	const method = methodMatch ? methodMatch[1].toUpperCase() : body ? "POST" : "GET";
	return { method, url, headers, body };
}

function toHex(buf: ArrayBuffer): string {
	return Array.from(new Uint8Array(buf))
		.map((b) => b.toString(16).padStart(2, "0"))
		.join("");
}

function decodeEntities(str: string): string {
	return str
		.replaceAll("&quot;", '"')
		.replaceAll("&#39;", "'")
		.replaceAll("&#x27;", "'")
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">")
		.replaceAll("&amp;", "&");
}

const STOP_WORDS = new Set([
	"the",
	"and",
	"for",
	"with",
	"that",
	"this",
	"from",
	"are",
	"was",
	"were",
	"have",
	"has",
	"not",
	"but",
	"you",
	"your",
	"can",
	"all",
	"its",
	"our",
	"into",
	"about",
]);
const POS_WORDS = new Set([
	"fast",
	"clean",
	"reliable",
	"great",
	"good",
	"strong",
	"live",
	"working",
	"accurate",
	"efficient",
	"love",
	"awesome",
]);
const NEG_WORDS = new Set([
	"slow",
	"broken",
	"failed",
	"error",
	"bad",
	"bug",
	"crash",
	"dead",
	"timeout",
	"deprecated",
]);
const HTTP_METHODS = new Set(["get", "post", "put", "patch", "delete", "head", "options"]);
const ALLOWED_DNS_TYPES = new Set(["A", "AAAA", "MX", "TXT", "NS", "CNAME", "CAA"]);

export async function runEdgeTool(toolId: string, input: JsonObject): Promise<JsonObject> {
	switch (toolId) {
		case "api-response-shape": {
			const payload = input.payload ?? input;
			const fields: Array<{ path: string; type: string; sample: string }> = [];
			collectShape(payload, "", fields);
			return {
				fieldCount: fields.length,
				fields: fields.map((f) => ({ path: f.path, type: f.type, sample: f.sample })),
				inferredSchema: inferSchema(payload),
			};
		}

		case "json-schema-infer": {
			const sample = input.sample ?? input;
			return {
				$schema: "https://json-schema.org/draft/2020-12/schema",
				...inferSchema(sample),
			};
		}

		case "json-schema-validate": {
			const schema = isJsonObject(input.schema) ? input.schema : {};
			const errors = validateAgainstSchema(input.data, schema);
			return {
				valid: errors.length === 0,
				errorCount: errors.length,
				errors,
			};
		}

		case "curl-to-fetch": {
			const parsed = parseCurl(String(input.curl ?? ""));
			const opts: Array<string> = [`  method: ${JSON.stringify(parsed.method)}`];
			if (Object.keys(parsed.headers).length > 0) {
				opts.push(`  headers: ${JSON.stringify(parsed.headers, null, 4).replaceAll("\n", "\n  ")}`);
			}
			if (parsed.body !== null) {
				opts.push(`  body: ${JSON.stringify(parsed.body)}`);
			}
			const code = `const response = await fetch(${JSON.stringify(parsed.url)}, {\n${opts.join(",\n")}\n});\nconst data = await response.json();\nconsole.log(data);`;
			return { parsed, code };
		}

		case "curl-to-python": {
			const parsed = parseCurl(String(input.curl ?? ""));
			const lines = ["import requests", "", `url = ${JSON.stringify(parsed.url)}`];
			if (Object.keys(parsed.headers).length > 0) {
				lines.push(`headers = ${JSON.stringify(parsed.headers, null, 2)}`);
			}
			if (parsed.body !== null) {
				lines.push(`payload = ${JSON.stringify(parsed.body)}`);
			}
			const args = ["url"];
			if (Object.keys(parsed.headers).length > 0) {
				args.push("headers=headers");
			}
			if (parsed.body !== null) {
				args.push("data=payload");
			}
			lines.push(
				`response = requests.${parsed.method.toLowerCase()}(${args.join(", ")})`,
				"print(response.status_code, response.text)",
			);
			return { parsed, code: lines.join("\n") };
		}

		case "env-var-template": {
			const lines = String(input.input ?? "")
				.split(/\r?\n/)
				.map((l) => l.trim())
				.filter((l) => l && !l.startsWith("#"));
			const vars = lines.map((line) => {
				const eq = line.indexOf("=");
				const name = (eq > 0 ? line.slice(0, eq) : line).trim();
				const rawVal = eq > 0 ? line.slice(eq + 1).trim() : "";
				const isSecret = /(TOKEN|SECRET|KEY|PASS|AUTH|PRIVATE)/i.test(name);
				const example = isSecret ? `your_${name.toLowerCase()}_here` : rawVal || "value";
				return { name, required: true, sensitive: isSecret, example };
			});
			const envExample = vars.map((v) => `${v.name}=${v.example}`).join("\n");
			const markdownTable = [
				"| Variable | Sensitive | Example |",
				"| --- | --- | --- |",
				...vars.map((v) => `| \`${v.name}\` | ${v.sensitive ? "Yes" : "No"} | \`${v.example}\` |`),
			].join("\n");
			return { count: vars.length, variables: vars, envExample, markdownTable };
		}

		case "openapi-validate": {
			const spec = isJsonObject(input.spec) ? input.spec : {};
			const issues: Array<string> = [];
			const version = typeof spec.openapi === "string" ? spec.openapi : null;
			if (!version) {
				issues.push('Missing top-level "openapi" version string (e.g. "3.1.0")');
			}
			const info = isJsonObject(spec.info) ? spec.info : undefined;
			if (!info?.title) {
				issues.push('Missing "info.title"');
			}
			if (!info?.version) {
				issues.push('Missing "info.version"');
			}
			const paths = isJsonObject(spec.paths) ? spec.paths : {};
			const operations: Array<JsonObject> = [];
			for (const [p, ops] of Object.entries(paths)) {
				if (!isJsonObject(ops)) {
					continue;
				}
				for (const [m, def] of Object.entries(ops)) {
					if (HTTP_METHODS.has(m.toLowerCase())) {
						const d = isJsonObject(def) ? def : {};
						operations.push({
							method: m.toUpperCase(),
							path: p,
							summary: String(d.summary ?? d.operationId ?? ""),
						});
					}
				}
			}
			if (operations.length === 0) {
				issues.push("No HTTP operations found under paths");
			}
			return {
				valid: issues.length === 0,
				openapiVersion: version,
				title: typeof info?.title === "string" ? info.title : null,
				pathCount: Object.keys(paths).length,
				operationCount: operations.length,
				operations,
				issues,
			};
		}

		case "webhook-replay-payload": {
			const url = String(input.url ?? "https://example.com/webhook");
			const secret = String(input.secret ?? "whsec_demo");
			const event = String(input.event ?? "event.triggered");
			const timestamp = Math.floor(Date.now() / 1000);
			const deliveryId = crypto.randomUUID();
			const payloadObj: JsonObject = { id: deliveryId, event, timestamp, data: input.body ?? {} };
			const rawBody = JSON.stringify(payloadObj);
			const enc = new TextEncoder();
			const key = await crypto.subtle.importKey(
				"raw",
				enc.encode(secret),
				{ name: "HMAC", hash: "SHA-256" },
				false,
				["sign"],
			);
			const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(`${timestamp}.${rawBody}`));
			const signature = `t=${timestamp},v1=${toHex(sigBuf)}`;
			const curl = `curl -X POST '${url}' \\\n  -H 'Content-Type: application/json' \\\n  -H 'X-Webhook-Id: ${deliveryId}' \\\n  -H 'X-Webhook-Signature: ${signature}' \\\n  -d '${rawBody.replaceAll("'", String.raw`'\''`)}'`;
			return {
				deliveryId,
				timestamp,
				signature,
				headers: {
					"Content-Type": "application/json",
					"X-Webhook-Id": deliveryId,
					"X-Webhook-Signature": signature,
				},
				payload: payloadObj,
				curl,
			};
		}

		case "webpage-metadata": {
			const target = isPublicHttpUrl(String(input.url ?? ""));
			if (!target) {
				throw new Error("Please provide a valid public http(s) URL.");
			}
			const resp = await fetch(target.toString(), {
				headers: {
					"User-Agent": "API-Mega-Hub-Edge/1.0 (+https://github.com/Danielgriva/api-mega-hub)",
				},
				redirect: "follow",
				signal: AbortSignal.timeout(10_000),
			});
			const contentType = resp.headers.get("content-type") ?? "";
			const rawText = (await resp.text()).slice(0, 200_000);
			const titleMatch = rawText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
			const title = titleMatch ? decodeEntities(titleMatch[1].replaceAll(/\s+/g, " ").trim()) : "";
			const meta: Record<string, string> = {};
			const metaRegex =
				/<meta\s+[^>]*?(?:name|property)=["']([^"']+)["'][^>]*?content=["']([^"']*)["'][^>]*>/gi;
			let mm: RegExpExecArray | null;
			while ((mm = metaRegex.exec(rawText)) !== null) {
				meta[mm[1].toLowerCase()] = decodeEntities(mm[2]);
			}
			const headings: Array<string> = [];
			const hRegex = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
			let hm: RegExpExecArray | null;
			while ((hm = hRegex.exec(rawText)) !== null && headings.length < 15) {
				const clean = decodeEntities(
					hm[1]
						.replaceAll(/<[^>]+>/g, "")
						.replaceAll(/\s+/g, " ")
						.trim(),
				);
				if (clean) {
					headings.push(clean);
				}
			}
			const linkSet = new Set<string>();
			const aRegex = /href=["'](https?:\/\/[^"'#\s]+)["']/gi;
			let am: RegExpExecArray | null;
			while ((am = aRegex.exec(rawText)) !== null && linkSet.size < 25) {
				linkSet.add(am[1]);
			}
			return {
				finalUrl: resp.url,
				status: resp.status,
				contentType,
				title,
				description: meta.description ?? meta["og:description"] ?? "",
				ogImage: meta["og:image"] ?? "",
				meta,
				headings,
				externalLinksSample: Array.from(linkSet),
			};
		}

		case "dns-lookup": {
			const domain = String(input.domain ?? "")
				.trim()
				.replace(/^https?:\/\//, "")
				.split("/")[0]
				.toLowerCase();
			if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
				throw new Error("Invalid domain name.");
			}
			const requested = Array.isArray(input.types)
				? input.types.map(String)
				: ["A", "AAAA", "MX", "TXT", "NS"];
			const allowed = requested.filter((t) => ALLOWED_DNS_TYPES.has(t.toUpperCase())).slice(0, 7);
			const results: JsonObject = {};
			await Promise.all(
				allowed.map(async (recType) => {
					const r = await fetch(
						`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(recType)}`,
						{
							headers: { Accept: "application/dns-json" },
							signal: AbortSignal.timeout(6000),
						},
					);
					const json = await r.json<{
						Status?: number;
						Answer?: Array<{ name: string; TTL: number; data: string }>;
					}>();
					results[recType] = (json.Answer ?? []).map((a) => ({
						name: a.name,
						ttl: a.TTL,
						data: a.data,
					}));
				}),
			);
			return { domain, resolver: "cloudflare-dns.com (1.1.1.1 DoH)", records: results };
		}

		case "sitemap-robots-audit": {
			const domain = String(input.domain ?? "")
				.trim()
				.replace(/^https?:\/\//, "")
				.split("/")[0]
				.toLowerCase();
			if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
				throw new Error("Invalid domain name.");
			}
			const robotsUrl = `https://${domain}/robots.txt`;
			const resp = await fetch(robotsUrl, {
				headers: { "User-Agent": "API-Mega-Hub-Edge/1.0" },
				signal: AbortSignal.timeout(8000),
			});
			const text = resp.ok ? (await resp.text()).slice(0, 60_000) : "";
			const sitemaps: Array<string> = [];
			const disallow: Array<string> = [];
			const userAgents: Array<string> = [];
			for (const line of text.split(/\r?\n/)) {
				const trimmed = line.trim();
				if (/^sitemap:/i.test(trimmed)) {
					sitemaps.push(trimmed.slice(8).trim());
				} else if (/^disallow:/i.test(trimmed)) {
					disallow.push(trimmed.slice(9).trim());
				} else if (/^user-agent:/i.test(trimmed)) {
					userAgents.push(trimmed.slice(11).trim());
				}
			}
			return {
				domain,
				robotsUrl,
				status: resp.status,
				userAgents: Array.from(new Set(userAgents)).slice(0, 20),
				sitemaps: Array.from(new Set(sitemaps)).slice(0, 20),
				disallowCount: disallow.length,
				disallowSample: disallow.slice(0, 20),
			};
		}

		case "text-intelligence": {
			const text = String(input.text ?? "");
			const words = text.match(/\b[a-zA-Z0-9'-]+\b/g) ?? [];
			const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
			const freq = new Map<string, number>();
			for (const w of words) {
				const lw = w.toLowerCase();
				if (lw.length >= 4 && !STOP_WORDS.has(lw)) {
					freq.set(lw, (freq.get(lw) ?? 0) + 1);
				}
			}
			const topKeywords = Array.from(freq.entries())
				.sort((a, b) => b[1] - a[1])
				.slice(0, 10)
				.map(([word, count]) => ({ word, count }));
			let score = 0;
			for (const w of words) {
				const lw = w.toLowerCase();
				if (POS_WORDS.has(lw)) {
					score += 1;
				}
				if (NEG_WORDS.has(lw)) {
					score -= 1;
				}
			}
			const redacted = text
				.replaceAll(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[EMAIL_REDACTED]")
				.replaceAll(/\+?\d[\d\s\-()]{8,}\d/g, "[PHONE_REDACTED]")
				.replaceAll(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[IP_REDACTED]");
			return {
				characters: text.length,
				words: words.length,
				sentences: sentences.length,
				estimatedReadSeconds: Math.max(1, Math.round((words.length / 220) * 60)),
				sentiment: score > 0 ? "positive" : score < 0 ? "negative" : "neutral",
				sentimentScore: score,
				topKeywords,
				anonymizedText: input.anonymize === false ? null : redacted,
			};
		}

		case "data-validator": {
			const checks: JsonObject = {};
			let allValid = true;
			if ("email" in input) {
				const v = String(input.email ?? "");
				const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
				checks.email = { value: v, valid };
				if (!valid) {
					allValid = false;
				}
			}
			if ("url" in input) {
				const v = String(input.url ?? "");
				const valid = isPublicHttpUrl(v) !== null;
				checks.url = { value: v, valid };
				if (!valid) {
					allValid = false;
				}
			}
			if ("ipv4" in input) {
				const v = String(input.ipv4 ?? "");
				const parts = v.split(".");
				const valid =
					parts.length === 4 &&
					parts.every((p) => /^\d+$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
				checks.ipv4 = { value: v, valid };
				if (!valid) {
					allValid = false;
				}
			}
			if ("uuid" in input) {
				const v = String(input.uuid ?? "");
				const valid =
					/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
				checks.uuid = { value: v, valid };
				if (!valid) {
					allValid = false;
				}
			}
			if ("json" in input) {
				const v = String(input.json ?? "");
				let valid: boolean;
				try {
					JSON.parse(v);
					valid = true;
				} catch {
					valid = false;
				}
				checks.json = { value: v.slice(0, 80), valid };
				if (!valid) {
					allValid = false;
				}
			}
			return { allValid, checks };
		}

		case "crypto-hash-encode": {
			const text = String(input.text ?? "");
			const bytes = new TextEncoder().encode(text);
			const [sha256, sha512] = await Promise.all([
				crypto.subtle.digest("SHA-256", bytes),
				crypto.subtle.digest("SHA-512", bytes),
			]);
			let bin = "";
			for (const b of bytes) {
				bin += String.fromCharCode(b);
			}
			return {
				inputLength: text.length,
				sha256: toHex(sha256),
				sha512: toHex(sha512),
				base64: btoa(bin),
				urlEncoded: encodeURIComponent(text),
				generatedUuidV4: crypto.randomUUID(),
			};
		}

		default:
			throw new Error(`Unknown edge utility tool: ${toolId}`);
	}
}
