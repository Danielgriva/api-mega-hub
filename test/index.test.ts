import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

it("returns gateway health metadata", async () => {
	const res = await exports.default.fetch("https://example.com/api/health");
	expect(res.status).toBe(200);
	const body = await res.json<{ ok: boolean; service: string; edgeToolsCount: number }>();
	expect(body.ok).toBe(true);
	expect(body.service).toBe("api-mega-hub");
	expect(body.edgeToolsCount).toBe(14);
});

it("lists all 14 zero-key edge utility APIs", async () => {
	const res = await exports.default.fetch("https://example.com/api/edge/tools");
	expect(res.status).toBe(200);
	const body = await res.json<{ ok: boolean; tools: Array<{ id: string }> }>();
	expect(body.ok).toBe(true);
	expect(body.tools.length).toBe(14);
});

it("executes zero-key edge JSON schema inference and validation", async () => {
	const inferRes = await exports.default.fetch("https://example.com/api/edge/run", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			toolId: "json-schema-infer",
			input: { sample: { name: "Ada", count: 42, live: true } },
		}),
	});
	expect(inferRes.status).toBe(200);
	const inferJson = await inferRes.json<{
		ok: boolean;
		data: { type: string; required: Array<string> };
	}>();
	expect(inferJson.ok).toBe(true);
	expect(inferJson.data.type).toBe("object");
	expect(inferJson.data.required).toContain("name");

	const valRes = await exports.default.fetch("https://example.com/api/edge/run", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			toolId: "json-schema-validate",
			input: {
				schema: { type: "object", required: ["email"], properties: { email: { type: "string" } } },
				data: { email: "dev@cloudflare.com" },
			},
		}),
	});
	expect(valRes.status).toBe(200);
	const valJson = await valRes.json<{ ok: boolean; data: { valid: boolean } }>();
	expect(valJson.ok).toBe(true);
	expect(valJson.data.valid).toBe(true);
});

it("signs webhook payloads using Web Crypto HMAC-SHA256", async () => {
	const res = await exports.default.fetch("https://example.com/api/edge/run", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			toolId: "webhook-replay-payload",
			input: {
				url: "https://example.com/hook",
				secret: "test_secret",
				event: "ping",
				body: { ok: true },
			},
		}),
	});
	expect(res.status).toBe(200);
	const json = await res.json<{
		ok: boolean;
		data: { signature: string; deliveryId: string };
	}>();
	expect(json.ok).toBe(true);
	expect(json.data.signature).toMatch(/^t=\d+,v1=[a-f0-9]{64}$/);
	expect(json.data.deliveryId.length).toBeGreaterThan(10);
});

it("enforces auth header on upstream Apify run execution", async () => {
	const res = await exports.default.fetch("https://example.com/api/apify/run", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ actorId: "apify~hello-world", input: {} }),
	});
	expect(res.status).toBe(401);
});

it("rejects invalid Apify actor identifiers cleanly", async () => {
	const res = await exports.default.fetch("https://example.com/api/apify/actor/invalid..id");
	expect(res.status).toBe(400);
});

it("blocks private/SSRF targets on SEO audit and lead enricher apps", async () => {
	const seoRes = await exports.default.fetch("https://example.com/api/app/seo-audit", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ url: "http://127.0.0.1:8080" }),
	});
	expect(seoRes.status).toBe(400);

	const leadRes = await exports.default.fetch("https://example.com/api/app/lead-enrich", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ domain: "localhost" }),
	});
	expect(leadRes.status).toBe(400);
});
