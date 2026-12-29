import { isJsonObject } from "./types.ts";
import type { JsonObject, JsonValue } from "./types.ts";

/**
 * Live Cloudflare Worker backend powering the 8 integrated end-user applications
 * built across every category of API-mega-list.
 */

const USER_AGENT = "API-Mega-Hub-Edge/1.0 (+https://github.com/Danielgriva/api-mega-hub)";

function decodeEntities(str: string): string {
	return str
		.replaceAll("&quot;", '"')
		.replaceAll("&#39;", "'")
		.replaceAll("&#x27;", "'")
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">")
		.replaceAll("&amp;", "&");
}

function normalizePublicUrl(raw: string): URL | null {
	const trimmed = raw.trim();
	if (!trimmed) {
		return null;
	}
	const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
	try {
		const u = new URL(withProto);
		if (u.protocol !== "https:" && u.protocol !== "http:") {
			return null;
		}
		const host = u.hostname.toLowerCase();
		if (
			!host.includes(".") ||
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

async function queryDoh(
	domain: string,
	type: string,
): Promise<Array<{ name: string; ttl: number; data: string }>> {
	try {
		const res = await fetch(
			`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(type)}`,
			{
				headers: { Accept: "application/dns-json" },
				signal: AbortSignal.timeout(5000),
			},
		);
		if (!res.ok) {
			return [];
		}
		const json = await res.json<{
			Answer?: Array<{ name: string; TTL: number; data: string }>;
		}>();
		return (json.Answer ?? []).map((a) => ({ name: a.name, ttl: a.TTL, data: a.data }));
	} catch {
		return [];
	}
}

function parseMetaTags(html: string): Record<string, string> {
	const meta: Record<string, string> = {};
	const regex =
		/<meta\s+[^>]*?(?:name|property)=["']([^"']+)["'][^>]*?content=["']([^"']*)["'][^>]*>/gi;
	let m: RegExpExecArray | null;
	while ((m = regex.exec(html)) !== null) {
		meta[m[1].toLowerCase()] = decodeEntities(m[2]);
	}
	const revRegex =
		/<meta\s+[^>]*?content=["']([^"']*)["'][^>]*?(?:name|property)=["']([^"']+)["'][^>]*>/gi;
	while ((m = revRegex.exec(html)) !== null) {
		const key = m[2].toLowerCase();
		if (!(key in meta)) {
			meta[key] = decodeEntities(m[1]);
		}
	}
	return meta;
}

function extractTitle(html: string): string {
	const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
	return match ? decodeEntities(match[1].replaceAll(/\s+/g, " ").trim()) : "";
}

// ============================================================================
// APP 1: Live Full-Site SEO, Security & DNS Grader
// ============================================================================

export async function runSeoAuditApp(rawUrl: string): Promise<JsonObject> {
	const target = normalizePublicUrl(rawUrl);
	if (!target) {
		throw new Error("Enter a valid public domain or URL (for example: stripe.com)");
	}
	const domain = target.hostname;
	const started = Date.now();

	const [pageRes, robotsRes, aRecs, aaaaRecs, mxRecs, txtRecs, dmarcRecs] = await Promise.all([
		fetch(target.toString(), {
			headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml" },
			redirect: "follow",
			signal: AbortSignal.timeout(10_000),
		}),
		fetch(`https://${domain}/robots.txt`, {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(5000),
		}).catch(() => null),
		queryDoh(domain, "A"),
		queryDoh(domain, "AAAA"),
		queryDoh(domain, "MX"),
		queryDoh(domain, "TXT"),
		queryDoh(`_dmarc.${domain}`, "TXT"),
	]);

	const pageLatencyMs = Date.now() - started;
	const html = (await pageRes.text()).slice(0, 260_000);
	const title = extractTitle(html);
	const meta = parseMetaTags(html);
	const description = meta.description ?? meta["og:description"] ?? "";
	const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
	const canonical = canonicalMatch ? canonicalMatch[1] : "";

	const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? [];
	const h2Matches = html.match(/<h2\b[^>]*>[\s\S]*?<\/h2>/gi) ?? [];
	const jsonLdMatches = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>/gi) ?? [];
	const imgTags = html.match(/<img\b[^>]*>/gi) ?? [];
	const imgsWithAlt = imgTags.filter((tag) => /\balt=["'][^"']+["']/i.test(tag)).length;
	const plainWords = html
		.replaceAll(/<script[\s\S]*?<\/script>/gi, " ")
		.replaceAll(/<style[\s\S]*?<\/style>/gi, " ")
		.replaceAll(/<[^>]+>/g, " ")
		.match(/\b[a-zA-Z0-9]{2,}\b/g);

	const robotsText = robotsRes && robotsRes.ok ? (await robotsRes.text()).slice(0, 20_000) : "";
	const sitemaps = robotsText
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter((l) => /^sitemap:/i.test(l))
		.map((l) => l.slice(8).trim());

	const secHeaders = {
		hsts: pageRes.headers.get("strict-transport-security"),
		csp: pageRes.headers.get("content-security-policy"),
		xContentType: pageRes.headers.get("x-content-type-options"),
		xFrame: pageRes.headers.get("x-frame-options"),
		referrerPolicy: pageRes.headers.get("referrer-policy"),
		server: pageRes.headers.get("server"),
	};

	const hasSpf = txtRecs.some((r) => /v=spf1/i.test(r.data));
	const hasDmarc = dmarcRecs.some((r) => /v=DMARC1/i.test(r.data));

	const checks: Array<{
		pillar: string;
		label: string;
		status: "pass" | "warn" | "fail";
		detail: string;
		weight: number;
		earned: number;
	}> = [
		{
			pillar: "On-Page SEO",
			label: "Title Tag Present & Optimal Length (20–65 chars)",
			status:
				title.length >= 20 && title.length <= 65 ? "pass" : title.length > 0 ? "warn" : "fail",
			detail: title ? `${title.length} chars — "${title.slice(0, 70)}"` : "Missing <title> tag",
			weight: 12,
			earned: title.length >= 20 && title.length <= 65 ? 12 : title.length > 0 ? 7 : 0,
		},
		{
			pillar: "On-Page SEO",
			label: "Meta Description Present (50–165 chars)",
			status:
				description.length >= 50 && description.length <= 165
					? "pass"
					: description.length > 0
						? "warn"
						: "fail",
			detail: description ? `${description.length} chars` : "Missing meta description",
			weight: 10,
			earned:
				description.length >= 50 && description.length <= 165 ? 10 : description.length > 0 ? 6 : 0,
		},
		{
			pillar: "On-Page SEO",
			label: "Single Primary H1 Heading",
			status: h1Matches.length === 1 ? "pass" : h1Matches.length > 1 ? "warn" : "fail",
			detail: `${h1Matches.length} H1 tags, ${h2Matches.length} H2 tags`,
			weight: 8,
			earned: h1Matches.length === 1 ? 8 : h1Matches.length > 1 ? 5 : 0,
		},
		{
			pillar: "On-Page SEO",
			label: "Canonical URL & Mobile Viewport",
			status: canonical && meta.viewport ? "pass" : canonical || meta.viewport ? "warn" : "fail",
			detail: `Canonical: ${canonical ? "set" : "missing"} · Viewport: ${meta.viewport ? "set" : "missing"}`,
			weight: 8,
			earned: (canonical ? 4 : 0) + (meta.viewport ? 4 : 0),
		},
		{
			pillar: "Social & Schema",
			label: "OpenGraph Social Preview & JSON-LD Schema",
			status:
				meta["og:image"] && jsonLdMatches.length > 0
					? "pass"
					: meta["og:image"] || jsonLdMatches.length > 0
						? "warn"
						: "fail",
			detail: `og:image: ${meta["og:image"] ? "present" : "missing"} · JSON-LD blocks: ${jsonLdMatches.length}`,
			weight: 10,
			earned: (meta["og:image"] ? 6 : 0) + (jsonLdMatches.length > 0 ? 4 : 0),
		},
		{
			pillar: "Crawlability",
			label: "Robots.txt & XML Sitemap Declared",
			status: robotsText && sitemaps.length > 0 ? "pass" : robotsText ? "warn" : "fail",
			detail: robotsText
				? `robots.txt live · ${sitemaps.length} sitemap(s) declared`
				: "No robots.txt found",
			weight: 10,
			earned: (robotsText ? 5 : 0) + (sitemaps.length > 0 ? 5 : 0),
		},
		{
			pillar: "Security",
			label: "HTTPS & Strict-Transport-Security (HSTS)",
			status: pageRes.url.startsWith("https://") && secHeaders.hsts ? "pass" : "warn",
			detail: secHeaders.hsts ? "HTTPS + HSTS enabled" : "HTTPS active, HSTS header not sent",
			weight: 12,
			earned: pageRes.url.startsWith("https://") ? (secHeaders.hsts ? 12 : 7) : 0,
		},
		{
			pillar: "Security",
			label: "Browser Hardening Headers (CSP / Nosniff / Frame)",
			status:
				secHeaders.csp && secHeaders.xContentType
					? "pass"
					: secHeaders.csp || secHeaders.xContentType || secHeaders.xFrame
						? "warn"
						: "fail",
			detail: `CSP: ${secHeaders.csp ? "yes" : "no"} · Nosniff: ${secHeaders.xContentType ? "yes" : "no"} · X-Frame: ${secHeaders.xFrame ? "yes" : "no"}`,
			weight: 12,
			earned:
				(secHeaders.csp ? 5 : 0) + (secHeaders.xContentType ? 4 : 0) + (secHeaders.xFrame ? 3 : 0),
		},
		{
			pillar: "DNS & Email Auth",
			label: "IPv4/IPv6 Dual-Stack DNS Resolution",
			status: aRecs.length > 0 && aaaaRecs.length > 0 ? "pass" : aRecs.length > 0 ? "warn" : "fail",
			detail: `${aRecs.length} A record(s), ${aaaaRecs.length} AAAA record(s)`,
			weight: 8,
			earned: aRecs.length > 0 ? (aaaaRecs.length > 0 ? 8 : 5) : 0,
		},
		{
			pillar: "DNS & Email Auth",
			label: "Email Spoofing Protection (SPF + DMARC)",
			status: hasSpf && hasDmarc ? "pass" : hasSpf || hasDmarc ? "warn" : "fail",
			detail: `SPF: ${hasSpf ? "present" : "missing"} · DMARC: ${hasDmarc ? "present" : "missing"} · MX: ${mxRecs.length}`,
			weight: 10,
			earned: (hasSpf ? 5 : 0) + (hasDmarc ? 5 : 0),
		},
	];

	const score = checks.reduce((sum, c) => sum + c.earned, 0);
	const grade =
		score >= 92 ? "A+" : score >= 84 ? "A" : score >= 74 ? "B" : score >= 62 ? "C" : "D";

	return {
		domain,
		finalUrl: pageRes.url,
		httpStatus: pageRes.status,
		latencyMs: pageLatencyMs,
		score,
		grade,
		summary: {
			title,
			description,
			canonical,
			ogImage: meta["og:image"] ?? "",
			wordCount: plainWords?.length ?? 0,
			h1Count: h1Matches.length,
			h2Count: h2Matches.length,
			jsonLdCount: jsonLdMatches.length,
			imageCount: imgTags.length,
			imagesWithAlt: imgsWithAlt,
			sitemaps: sitemaps.slice(0, 8),
			server: secHeaders.server ?? "Hidden",
		},
		dns: {
			a: aRecs.slice(0, 6),
			aaaa: aaaaRecs.slice(0, 4),
			mx: mxRecs.slice(0, 6),
			spf: hasSpf,
			dmarc: hasDmarc,
		},
		checks: checks.map((c) => ({
			pillar: c.pillar,
			label: c.label,
			status: c.status,
			detail: c.detail,
			earned: c.earned,
			weight: c.weight,
		})),
	};
}

// ============================================================================
// APP 2: Live Company & Lead Enricher
// ============================================================================

const TECH_SIGNATURES: Array<{ name: string; category: string; pattern: RegExp }> = [
	{ name: "Cloudflare", category: "CDN / Edge", pattern: /cloudflare|cf-ray|cdn-cgi/i },
	{ name: "Vercel", category: "Hosting", pattern: /x-vercel|vercel\.app|_next\/static/i },
	{ name: "Next.js", category: "Framework", pattern: /__NEXT_DATA__|_next\/static/i },
	{ name: "React", category: "Framework", pattern: /data-reactroot|react-dom|__REACT/i },
	{ name: "Astro", category: "Framework", pattern: /astro-island|generator["'][^>]+Astro/i },
	{ name: "Shopify", category: "E-commerce", pattern: /cdn\.shopify\.com|Shopify\.theme/i },
	{ name: "WordPress", category: "CMS", pattern: /wp-content\/|wp-includes\//i },
	{ name: "Webflow", category: "CMS", pattern: /website-files\.com|data-wf-site/i },
	{ name: "Stripe", category: "Payments", pattern: /js\.stripe\.com|stripe-js/i },
	{ name: "HubSpot", category: "CRM / Marketing", pattern: /js\.hs-scripts\.com|hubspot/i },
	{ name: "Intercom", category: "Support", pattern: /widget\.intercom\.io|intercomSettings/i },
	{ name: "Segment", category: "Analytics", pattern: /cdn\.segment\.com|analytics\.load/i },
	{ name: "PostHog", category: "Analytics", pattern: /posthog\.com|us\.i\.posthog/i },
	{
		name: "Google Analytics / GTM",
		category: "Analytics",
		pattern: /googletagmanager\.com|gtag\(/i,
	},
	{ name: "Sentry", category: "Monitoring", pattern: /sentry\.io|browser\.sentry-cdn/i },
	{ name: "Tailwind CSS", category: "Styling", pattern: /tailwindcss|--tw-ring-inset/i },
];

function detectEmailProvider(mxRecords: Array<{ data: string }>): string {
	const joined = mxRecords.map((m) => m.data.toLowerCase()).join(" ");
	if (!joined) {
		return "No MX Records";
	}
	if (joined.includes("google") || joined.includes("aspmx")) {
		return "Google Workspace";
	}
	if (joined.includes("outlook") || joined.includes("protection.outlook")) {
		return "Microsoft 365";
	}
	if (joined.includes("protonmail")) {
		return "Proton Mail";
	}
	if (joined.includes("zoho")) {
		return "Zoho Mail";
	}
	if (joined.includes("fastmail")) {
		return "Fastmail";
	}
	if (joined.includes("cloudflare")) {
		return "Cloudflare Email Routing";
	}
	if (joined.includes("mimecast")) {
		return "Mimecast";
	}
	if (joined.includes("pphosted") || joined.includes("proofpoint")) {
		return "Proofpoint";
	}
	return mxRecords[0]?.data ?? "Custom SMTP";
}

export async function runLeadEnrichApp(rawDomain: string): Promise<JsonObject> {
	const target = normalizePublicUrl(rawDomain);
	if (!target) {
		throw new Error("Enter a valid company domain (for example: linear.app or cloudflare.com)");
	}
	const domain = target.hostname.replace(/^www\./, "");
	const started = Date.now();

	const [pageRes, mxRecs, txtRecs] = await Promise.all([
		fetch(target.toString(), {
			headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
			redirect: "follow",
			signal: AbortSignal.timeout(10_000),
		}),
		queryDoh(domain, "MX"),
		queryDoh(domain, "TXT"),
	]);

	const html = (await pageRes.text()).slice(0, 260_000);
	const headersBlob = Array.from(pageRes.headers.entries())
		.map(([k, v]) => `${k}: ${v}`)
		.join("\n");
	const combined = `${headersBlob}\n${html}`;

	const title = extractTitle(html);
	const meta = parseMetaTags(html);
	const companyName = meta["og:site_name"] || title.split(/[|\-–—·]/)[0].trim() || domain;

	const techStack = TECH_SIGNATURES.flatMap((sig) =>
		sig.pattern.test(combined) ? [{ name: sig.name, category: sig.category }] : [],
	);

	const socialPatterns: Array<{ network: string; regex: RegExp }> = [
		{
			network: "LinkedIn",
			regex: /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[a-zA-Z0-9._-]+/i,
		},
		{
			network: "X / Twitter",
			regex: /https?:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/[a-zA-Z0-9_]+/i,
		},
		{ network: "GitHub", regex: /https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9_.-]+/i },
		{
			network: "YouTube",
			regex: /https?:\/\/(?:www\.)?youtube\.com\/(?:@|c\/|channel\/)[a-zA-Z0-9_.-]+/i,
		},
		{ network: "Instagram", regex: /https?:\/\/(?:www\.)?instagram\.com\/[a-zA-Z0-9_.]+/i },
		{
			network: "Discord",
			regex: /https?:\/\/(?:www\.)?(?:discord\.gg|discord\.com\/invite)\/[a-zA-Z0-9_-]+/i,
		},
	];

	const socials: Array<{ network: string; url: string }> = [];
	for (const sp of socialPatterns) {
		const m = html.match(sp.regex);
		if (m && !m[0].endsWith("/intent") && !m[0].endsWith("/share")) {
			socials.push({ network: sp.network, url: m[0] });
		}
	}

	const rawEmails = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,8}/g) ?? [];
	const emails = Array.from(
		new Set(
			rawEmails.filter(
				(e) =>
					!e.endsWith(".png") &&
					!e.endsWith(".svg") &&
					!e.endsWith(".jpg") &&
					!e.includes("example.com") &&
					!e.includes("sentry.io"),
			),
		),
	).slice(0, 8);

	const txtJoined = txtRecs.map((t) => t.data).join(" ");
	const verifiedSaaS: Array<string> = [];
	if (/google-site-verification/i.test(txtJoined)) {
		verifiedSaaS.push("Google Search Console");
	}
	if (/hubspot/i.test(txtJoined)) {
		verifiedSaaS.push("HubSpot");
	}
	if (/atlassian/i.test(txtJoined)) {
		verifiedSaaS.push("Atlassian");
	}
	if (/slack-domain-verification/i.test(txtJoined)) {
		verifiedSaaS.push("Slack Enterprise");
	}
	if (/stripe-verification/i.test(txtJoined)) {
		verifiedSaaS.push("Stripe");
	}
	if (/notion/i.test(txtJoined)) {
		verifiedSaaS.push("Notion");
	}
	if (/docusign/i.test(txtJoined)) {
		verifiedSaaS.push("DocuSign");
	}
	if (/openai-domain-verification/i.test(txtJoined)) {
		verifiedSaaS.push("OpenAI");
	}

	return {
		domain,
		url: pageRes.url,
		latencyMs: Date.now() - started,
		companyName,
		tagline: meta.description ?? meta["og:description"] ?? title,
		ogImage: meta["og:image"] ?? "",
		emailProvider: detectEmailProvider(mxRecs),
		mxCount: mxRecs.length,
		emails,
		socials,
		techStack,
		verifiedWorkspaceTools: verifiedSaaS,
	};
}

// ============================================================================
// APP 3: Live Global Remote & Tech Jobs Radar
// ============================================================================

interface RemotiveJob {
	id: number;
	url: string;
	title: string;
	company_name: string;
	category: string;
	tags?: Array<string>;
	job_type?: string;
	publication_date?: string;
	candidate_required_location?: string;
	salary?: string;
}

interface ArbeitnowJob {
	slug: string;
	company_name: string;
	title: string;
	remote?: boolean;
	url: string;
	tags?: Array<string>;
	location?: string;
	created_at?: number;
}

export async function runJobsApp(query: string, category: string): Promise<JsonObject> {
	const started = Date.now();
	const qLower = query.trim().toLowerCase();
	const catLower = category.trim().toLowerCase();

	const remotiveUrl = new URL("https://remotive.com/api/remote-jobs");
	remotiveUrl.searchParams.set("limit", "40");
	if (query.trim()) {
		remotiveUrl.searchParams.set("search", query.trim());
	}

	const [remRes, arbRes] = await Promise.all([
		fetch(remotiveUrl.toString(), {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(8000),
		}).catch(() => null),
		fetch("https://www.arbeitnow.com/api/job-board-api", {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(8000),
		}).catch(() => null),
	]);

	const jobs: Array<JsonObject> = [];

	if (remRes && remRes.ok) {
		const data = await remRes.json<{ jobs?: Array<RemotiveJob> }>();
		for (const j of (data.jobs ?? []).slice(0, 35)) {
			jobs.push({
				id: `remotive:${j.id}`,
				title: j.title,
				company: j.company_name,
				location: j.candidate_required_location || "Worldwide Remote",
				category: j.category || "Engineering",
				salary: j.salary || "",
				remote: true,
				tags: (j.tags ?? []).slice(0, 4),
				publishedAt: j.publication_date ?? "",
				url: j.url,
				source: "Remotive Live",
			});
		}
	}

	if (arbRes && arbRes.ok) {
		const data = await arbRes.json<{ data?: Array<ArbeitnowJob> }>();
		for (const j of (data.data ?? []).slice(0, 35)) {
			jobs.push({
				id: `arbeitnow:${j.slug}`,
				title: j.title,
				company: j.company_name,
				location: j.location || (j.remote ? "Remote" : "Europe"),
				category: j.tags?.[0] || "Tech & Product",
				salary: "",
				remote: Boolean(j.remote),
				tags: (j.tags ?? []).slice(0, 4),
				publishedAt: j.created_at ? new Date(j.created_at * 1000).toISOString() : "",
				url: j.url,
				source: "Arbeitnow Live",
			});
		}
	}

	const filtered = jobs.filter((j) => {
		const hay =
			`${String(j.title)} ${String(j.company)} ${String(j.location)} ${String(j.category)} ${Array.isArray(j.tags) ? j.tags.join(" ") : ""}`.toLowerCase();
		if (qLower && !hay.includes(qLower)) {
			return false;
		}
		if (catLower && catLower !== "all") {
			if (catLower === "remote") {
				return j.remote === true;
			}
			return hay.includes(catLower);
		}
		return true;
	});

	return {
		latencyMs: Date.now() - started,
		totalFetched: jobs.length,
		count: filtered.length,
		jobs: filtered.slice(0, 50),
	};
}

// ============================================================================
// APP 4: Live News, arXiv AI Papers & GitHub Open-Source Intelligence
// ============================================================================

interface HnHit {
	objectID: string;
	title?: string;
	url?: string;
	author?: string;
	points?: number;
	num_comments?: number;
	created_at?: string;
}

interface SpaceArticle {
	id: number;
	title: string;
	url: string;
	news_site: string;
	summary: string;
	published_at: string;
	image_url?: string;
}

interface GhRepo {
	id: number;
	full_name: string;
	html_url: string;
	description: string | null;
	stargazers_count: number;
	forks_count: number;
	language: string | null;
	topics?: Array<string>;
	updated_at: string;
}

export async function runIntelApp(tab: string, query: string): Promise<JsonObject> {
	const started = Date.now();
	const q = query.trim();

	if (tab === "arxiv") {
		const searchExpr = q ? `all:${q}` : "cat:cs.AI OR cat:cs.LG";
		const url = `https://export.arxiv.org/api/query?search_query=${encodeURIComponent(searchExpr)}&start=0&max_results=14&sortBy=submittedDate&sortOrder=descending`;
		const res = await fetch(url, {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(10_000),
		});
		const xml = await res.text();
		const entries = xml.split("<entry>").slice(1);
		const papers: Array<JsonObject> = entries.map((chunk) => {
			const getTag = (tag: string): string => {
				const m = chunk.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
				return m ? decodeEntities(m[1].replaceAll(/\s+/g, " ").trim()) : "";
			};
			const authors: Array<string> = [];
			const authorRegex = /<author>\s*<name>([^<]+)<\/name>/gi;
			let am: RegExpExecArray | null;
			while ((am = authorRegex.exec(chunk)) !== null && authors.length < 4) {
				authors.push(decodeEntities(am[1].trim()));
			}
			const idUrl = getTag("id");
			const pdfUrl = idUrl.replace("/abs/", "/pdf/");
			return {
				title: getTag("title"),
				summary: getTag("summary").slice(0, 320),
				published: getTag("published"),
				authors,
				url: idUrl,
				pdfUrl,
			};
		});
		return {
			tab: "arxiv",
			query: q || "cs.AI / cs.LG",
			latencyMs: Date.now() - started,
			items: papers,
		};
	}

	if (tab === "github") {
		const ghQuery = q ? `${q} in:name,description` : "stars:>8000";
		const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(ghQuery)}&sort=${q ? "stars" : "updated"}&order=desc&per_page=14`;
		const res = await fetch(url, {
			headers: {
				"User-Agent": USER_AGENT,
				Accept: "application/vnd.github+json",
			},
			signal: AbortSignal.timeout(10_000),
		});
		if (!res.ok) {
			throw new Error(`GitHub Search API returned HTTP ${res.status}`);
		}
		const data = await res.json<{ items?: Array<GhRepo> }>();
		return {
			tab: "github",
			query: q || "High-star active repositories",
			latencyMs: Date.now() - started,
			items: (data.items ?? []).map((r) => ({
				name: r.full_name,
				url: r.html_url,
				description: r.description ?? "",
				stars: r.stargazers_count,
				forks: r.forks_count,
				language: r.language ?? "Multi",
				topics: (r.topics ?? []).slice(0, 4),
				updatedAt: r.updated_at,
			})),
		};
	}

	// Default: Live Tech & Science News
	const hnUrl = q
		? `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=story&hitsPerPage=14`
		: "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=14";
	const spaceUrl = q
		? `https://api.spaceflightnewsapi.net/v4/articles/?search=${encodeURIComponent(q)}&limit=8`
		: "https://api.spaceflightnewsapi.net/v4/articles/?limit=8";

	const [hnRes, spRes] = await Promise.all([
		fetch(hnUrl, {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(8000),
		}).catch(() => null),
		fetch(spaceUrl, {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(8000),
		}).catch(() => null),
	]);

	const items: Array<JsonObject> = [];
	if (hnRes && hnRes.ok) {
		const hn = await hnRes.json<{ hits?: Array<HnHit> }>();
		for (const h of hn.hits ?? []) {
			if (!h.title) {
				continue;
			}
			items.push({
				title: h.title,
				url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
				source: "Hacker News",
				author: h.author ?? "",
				score: h.points ?? 0,
				comments: h.num_comments ?? 0,
				publishedAt: h.created_at ?? "",
				summary: "",
			});
		}
	}
	if (spRes && spRes.ok) {
		const sp = await spRes.json<{ results?: Array<SpaceArticle> }>();
		for (const a of sp.results ?? []) {
			items.push({
				title: a.title,
				url: a.url,
				source: a.news_site,
				author: a.news_site,
				score: null,
				comments: null,
				publishedAt: a.published_at,
				summary: a.summary.slice(0, 220),
			});
		}
	}

	return { tab: "news", query: q || "Front Page", latencyMs: Date.now() - started, items };
}

// ============================================================================
// APP 5: Creator, Video & Multi-Platform Social Draft Studio
// ============================================================================

function extractYoutubeId(rawUrl: string): string | null {
	try {
		const u = new URL(rawUrl);
		if (u.hostname.includes("youtu.be")) {
			return u.pathname.slice(1).split("/")[0] || null;
		}
		if (u.hostname.includes("youtube.com")) {
			const v = u.searchParams.get("v");
			if (v) {
				return v;
			}
			const parts = u.pathname.split("/").filter(Boolean);
			if (parts[0] === "shorts" || parts[0] === "embed") {
				return parts[1] || null;
			}
		}
	} catch {
		return null;
	}
	return null;
}

export async function runCreatorVideoApp(rawUrl: string, angle: string): Promise<JsonObject> {
	const target = normalizePublicUrl(rawUrl);
	if (!target) {
		throw new Error("Paste a valid public YouTube or article URL.");
	}
	const started = Date.now();
	const ytId = extractYoutubeId(target.toString());

	let title = "";
	let author = target.hostname;
	let thumbnail = "";
	let description = "";
	let sourceType = "webpage";

	if (ytId) {
		sourceType = "youtube";
		const res = await fetch(
			`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${ytId}`)}&format=json`,
			{ headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(8000) },
		);
		if (res.ok) {
			const data = await res.json<{
				title?: string;
				author_name?: string;
				thumbnail_url?: string;
			}>();
			title = data.title ?? "";
			author = data.author_name ?? "YouTube Creator";
			thumbnail = data.thumbnail_url ?? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
			description = `Video by ${author}: ${title}`;
		}
	}

	if (!title) {
		const res = await fetch(target.toString(), {
			headers: { "User-Agent": USER_AGENT },
			redirect: "follow",
			signal: AbortSignal.timeout(9000),
		});
		const html = (await res.text()).slice(0, 180_000);
		title = extractTitle(html) || target.hostname;
		const meta = parseMetaTags(html);
		description = meta.description ?? meta["og:description"] ?? "";
		thumbnail = meta["og:image"] ?? "";
		author = meta.author ?? meta["og:site_name"] ?? target.hostname;
	}

	const keywords = Array.from(
		new Set(
			`${title} ${description}`
				.match(/\b[A-Za-z][A-Za-z0-9]{3,}\b/g)
				?.map((w) => w.toLowerCase())
				.filter(
					(w) =>
						!new Set([
							"this",
							"that",
							"with",
							"from",
							"your",
							"about",
							"video",
							"youtube",
							"https",
							"official",
						]).has(w),
				) ?? [],
		),
	).slice(0, 5);
	const hashtags = keywords.map((k) => `#${k}`).join(" ");

	const hookPrefix =
		angle === "contrarian"
			? "Most teams miss the real lesson here:"
			: angle === "builder"
				? "Shipping notes from breaking this down:"
				: "Worth 3 minutes of your focus today:";

	const drafts = {
		x: `${hookPrefix} "${title}" by ${author}.\n\nKey takeaway: ${description.slice(0, 110) || "Watch the breakdown and apply the pattern directly."}\n\n${target.toString()}\n${hashtags}`.slice(
			0,
			280,
		),
		linkedin: `${hookPrefix}\n\nI just reviewed "${title}" (${author}).\n\n${description || "It lays out a practical framework you can put to work right away."}\n\nThree things worth noting:\n1. Clear execution beats abstract theory.\n2. Study how the structure keeps attention without fluff.\n3. Repurpose the core insight into your next release.\n\nLink: ${target.toString()}\n\n${hashtags}`,
		instagram: `${title}\n\nSaved this from ${author} — ${description.slice(0, 150) || "bookmark for your next project."}\n\nDrop a comment if you want the full workflow breakdown.\n.\n.\n${hashtags}`,
		shortScript: `[0:00 HOOK] Stop scrolling — ${title}.\n[0:04 CONTEXT] ${author} breaks down ${description.slice(0, 120) || "why this matters right now"}.\n[0:15 CTA] Full link in bio — comment "LINK" for the resource.`,
	};

	return {
		sourceType,
		youtubeId: ytId,
		url: target.toString(),
		latencyMs: Date.now() - started,
		title,
		author,
		description,
		thumbnail,
		hashtags: keywords,
		drafts,
	};
}

// ============================================================================
// APP 6: E-commerce Product & Price Scanner + Live FX Converter
// ============================================================================

function findProductNode(node: JsonValue | undefined): JsonObject | null {
	if (Array.isArray(node)) {
		for (const item of node) {
			const found = findProductNode(item);
			if (found) {
				return found;
			}
		}
		return null;
	}
	if (!isJsonObject(node)) {
		return null;
	}
	const nodeType = node["@type"];
	if (nodeType === "Product" || (Array.isArray(nodeType) && nodeType.includes("Product"))) {
		return node;
	}
	if (Array.isArray(node["@graph"])) {
		return findProductNode(node["@graph"]);
	}
	return null;
}

function toSafeJson(raw: unknown): JsonValue {
	if (
		raw === null ||
		typeof raw === "string" ||
		typeof raw === "number" ||
		typeof raw === "boolean"
	) {
		return raw;
	}
	if (Array.isArray(raw)) {
		return raw.map((item) => toSafeJson(item));
	}
	if (typeof raw === "object") {
		const out: JsonObject = {};
		for (const [k, v] of Object.entries(raw)) {
			if (v !== undefined) {
				out[k] = toSafeJson(v);
			}
		}
		return out;
	}
	return String(raw);
}

export async function runProductScanApp(
	rawUrl: string,
	fallbackAmount: number,
	fallbackCurrency: string,
): Promise<JsonObject> {
	const started = Date.now();
	let product: JsonObject | null = null;
	let detectedPrice = fallbackAmount > 0 ? fallbackAmount : 99;
	let detectedCurrency = /^[A-Z]{3}$/.test(fallbackCurrency.toUpperCase())
		? fallbackCurrency.toUpperCase()
		: "USD";

	if (rawUrl.trim()) {
		const target = normalizePublicUrl(rawUrl);
		if (!target) {
			throw new Error("Enter a valid public product or store URL.");
		}
		const res = await fetch(target.toString(), {
			headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
			redirect: "follow",
			signal: AbortSignal.timeout(10_000),
		});
		const html = (await res.text()).slice(0, 260_000);
		const title = extractTitle(html);
		const meta = parseMetaTags(html);

		let ldProduct: JsonObject | null = null;
		const ldRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
		let lm: RegExpExecArray | null;
		while ((lm = ldRegex.exec(html)) !== null) {
			try {
				const parsed: unknown = JSON.parse(lm[1].trim());
				const found = findProductNode(toSafeJson(parsed));
				if (found) {
					ldProduct = found;
					break;
				}
			} catch {
				// ignore malformed ld+json block
			}
		}

		let priceStr = meta["product:price:amount"] ?? meta["og:price:amount"] ?? "";
		let currStr = meta["product:price:currency"] ?? meta["og:price:currency"] ?? "";
		let availability = "";
		let brand = "";
		let sku = "";
		let image = meta["og:image"] ?? "";

		if (ldProduct) {
			if (typeof ldProduct.sku === "string") {
				sku = ldProduct.sku;
			}
			if (typeof ldProduct.brand === "string") {
				brand = ldProduct.brand;
			} else if (isJsonObject(ldProduct.brand) && typeof ldProduct.brand.name === "string") {
				brand = ldProduct.brand.name;
			}
			if (typeof ldProduct.image === "string") {
				image = ldProduct.image;
			} else if (Array.isArray(ldProduct.image) && typeof ldProduct.image[0] === "string") {
				image = ldProduct.image[0];
			}
			const offersRaw = ldProduct.offers;
			const offer = Array.isArray(offersRaw)
				? isJsonObject(offersRaw[0])
					? offersRaw[0]
					: null
				: isJsonObject(offersRaw)
					? offersRaw
					: null;
			if (offer) {
				if (offer.price !== undefined) {
					priceStr = String(offer.price);
				} else if (offer.lowPrice !== undefined) {
					priceStr = String(offer.lowPrice);
				}
				if (typeof offer.priceCurrency === "string") {
					currStr = offer.priceCurrency;
				}
				if (typeof offer.availability === "string") {
					availability = offer.availability.replace(/^https?:\/\/schema\.org\//i, "");
				}
			}
		}

		if (!priceStr) {
			const dollarMatch = html.match(/\$\s?(\d{1,5}(?:,\d{3})*(?:\.\d{2})?)/);
			if (dollarMatch) {
				priceStr = dollarMatch[1].replaceAll(",", "");
				currStr = "USD";
			}
		}

		const parsedNum = Number.parseFloat(priceStr);
		if (!Number.isNaN(parsedNum) && parsedNum > 0) {
			detectedPrice = parsedNum;
		}
		if (/^[A-Z]{3}$/.test(currStr.toUpperCase())) {
			detectedCurrency = currStr.toUpperCase();
		}

		product = {
			url: res.url,
			httpStatus: res.status,
			name:
				(typeof ldProduct?.name === "string" ? ldProduct.name : "") || meta["og:title"] || title,
			description:
				(typeof ldProduct?.description === "string" ? ldProduct.description : "") ||
				meta.description ||
				"",
			brand: brand || target.hostname,
			sku,
			availability: availability || "Live Page",
			image,
			detectedPrice: priceStr ? detectedPrice : null,
			detectedCurrency,
			hasJsonLdProduct: Boolean(ldProduct),
		};
	}

	// Fetch live currency conversion rates
	const fxRes = await fetch(
		`https://open.er-api.com/v6/latest/${encodeURIComponent(detectedCurrency)}`,
		{ headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(7000) },
	);
	const fxJson = fxRes.ok
		? await fxRes.json<{ time_last_update_utc?: string; rates?: Record<string, number> }>()
		: { rates: {} };
	const rates = fxJson.rates ?? {};
	const targetCurrencies = ["USD", "EUR", "GBP", "PHP", "JPY", "SGD", "CAD", "AUD", "INR"];
	const conversions = targetCurrencies.flatMap((code) =>
		typeof rates[code] === "number"
			? [
					{
						currency: code,
						rate: Math.round(rates[code] * 10_000) / 10_000,
						converted: Math.round(detectedPrice * rates[code] * 100) / 100,
					},
				]
			: [],
	);

	return {
		latencyMs: Date.now() - started,
		product,
		pricing: {
			amount: detectedPrice,
			baseCurrency: detectedCurrency,
			updatedAt: fxJson.time_last_update_utc ?? "",
			conversions,
		},
	};
}

// ============================================================================
// APP 7: Live City, Weather, Travel & Geo Intelligence Brief
// ============================================================================

function describeWmoCode(code: number): string {
	if (code === 0) {
		return "Clear sky";
	}
	if (code <= 3) {
		return "Partly cloudy";
	}
	if (code <= 48) {
		return "Foggy";
	}
	if (code <= 57) {
		return "Drizzle";
	}
	if (code <= 67) {
		return "Rain";
	}
	if (code <= 77) {
		return "Snow";
	}
	if (code <= 82) {
		return "Rain showers";
	}
	if (code <= 99) {
		return "Thunderstorm";
	}
	return "Variable";
}

interface GeoResult {
	name: string;
	latitude: number;
	longitude: number;
	country?: string;
	admin1?: string;
	timezone?: string;
	population?: number;
	elevation?: number;
}

export async function runCityBriefApp(cityQuery: string): Promise<JsonObject> {
	const city = cityQuery.trim() || "Manila";
	const started = Date.now();

	const geoRes = await fetch(
		`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
		{ headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(7000) },
	);
	if (!geoRes.ok) {
		throw new Error("Geocoding service unavailable");
	}
	const geoData = await geoRes.json<{ results?: Array<GeoResult> }>();
	const loc = geoData.results?.[0];
	if (!loc) {
		throw new Error(`Could not find city "${city}". Try another city name.`);
	}

	const [weatherRes, wikiRes, fxRes] = await Promise.all([
		fetch(
			`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&forecast_days=5&timezone=auto`,
			{ headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(8000) },
		),
		fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(loc.name)}`, {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(6000),
		}).catch(() => null),
		fetch("https://open.er-api.com/v6/latest/USD", {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(6000),
		}).catch(() => null),
	]);

	const weather = weatherRes.ok
		? await weatherRes.json<{
				current?: {
					temperature_2m?: number;
					relative_humidity_2m?: number;
					wind_speed_10m?: number;
					weather_code?: number;
					time?: string;
				};
				daily?: {
					time?: Array<string>;
					temperature_2m_max?: Array<number>;
					temperature_2m_min?: Array<number>;
					precipitation_probability_max?: Array<number>;
					weather_code?: Array<number>;
				};
			}>()
		: {};

	const wiki =
		wikiRes && wikiRes.ok
			? await wikiRes.json<{
					title?: string;
					extract?: string;
					thumbnail?: { source?: string };
					content_urls?: { desktop?: { page?: string } };
				}>()
			: null;

	const fx =
		fxRes && fxRes.ok ? await fxRes.json<{ rates?: Record<string, number> }>() : { rates: {} };

	const days = (weather.daily?.time ?? []).map((date, idx) => ({
		date,
		maxC: weather.daily?.temperature_2m_max?.[idx] ?? null,
		minC: weather.daily?.temperature_2m_min?.[idx] ?? null,
		rainChance: weather.daily?.precipitation_probability_max?.[idx] ?? null,
		condition: describeWmoCode(weather.daily?.weather_code?.[idx] ?? 0),
	}));

	const curCode = weather.current?.weather_code ?? 0;

	return {
		latencyMs: Date.now() - started,
		location: {
			name: loc.name,
			region: loc.admin1 ?? "",
			country: loc.country ?? "",
			latitude: loc.latitude,
			longitude: loc.longitude,
			timezone: loc.timezone ?? "",
			population: loc.population ?? null,
			elevationM: loc.elevation ?? null,
		},
		currentWeather: {
			tempC: weather.current?.temperature_2m ?? null,
			humidityPct: weather.current?.relative_humidity_2m ?? null,
			windKmh: weather.current?.wind_speed_10m ?? null,
			condition: describeWmoCode(curCode),
			observedAt: weather.current?.time ?? "",
		},
		forecast: days,
		wiki: wiki
			? {
					title: wiki.title ?? loc.name,
					extract:
						(wiki.extract ?? "").length > 360
							? `${(wiki.extract ?? "").slice(0, 360).replace(/\s+\S*$/, "")}…`
							: (wiki.extract ?? ""),
					thumbnail: wiki.thumbnail?.source ?? "",
					url: wiki.content_urls?.desktop?.page ?? "",
				}
			: null,
		fxSnapshotUsd: {
			EUR: fx.rates?.EUR ?? null,
			GBP: fx.rates?.GBP ?? null,
			PHP: fx.rates?.PHP ?? null,
			JPY: fx.rates?.JPY ?? null,
			SGD: fx.rates?.SGD ?? null,
		},
	};
}

// ============================================================================
// APP 8: Live Sports Scoreboard (ESPN Public APIs)
// ============================================================================

interface EspnCompetitor {
	homeAway?: string;
	score?: string;
	team?: { displayName?: string; abbreviation?: string; logo?: string };
}

interface EspnEvent {
	id?: string;
	name?: string;
	shortName?: string;
	date?: string;
	status?: { type?: { shortDetail?: string; completed?: boolean; state?: string } };
	competitions?: Array<{
		venue?: { fullName?: string };
		competitors?: Array<EspnCompetitor>;
	}>;
}

const SPORTS_LEAGUES: Record<string, { label: string; path: string }> = {
	nba: { label: "NBA Basketball", path: "basketball/nba" },
	nfl: { label: "NFL Football", path: "football/nfl" },
	epl: { label: "Premier League Soccer", path: "soccer/eng.1" },
	ucl: { label: "UEFA Champions League", path: "soccer/uefa.champions" },
	mlb: { label: "MLB Baseball", path: "baseball/mlb" },
	nhl: { label: "NHL Hockey", path: "hockey/nhl" },
};

export async function runSportsApp(leagueKey: string): Promise<JsonObject> {
	const started = Date.now();
	const cfg = SPORTS_LEAGUES[leagueKey.toLowerCase()] ?? SPORTS_LEAGUES.nba;
	const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${cfg.path}/scoreboard`, {
		headers: { "User-Agent": USER_AGENT },
		signal: AbortSignal.timeout(8000),
	});
	if (!res.ok) {
		throw new Error(`ESPN scoreboard returned HTTP ${res.status}`);
	}
	const data = await res.json<{ events?: Array<EspnEvent> }>();
	const events = (data.events ?? []).slice(0, 18).map((ev) => {
		const comp = ev.competitions?.[0];
		const home = comp?.competitors?.find((c) => c.homeAway === "home");
		const away = comp?.competitors?.find((c) => c.homeAway === "away");
		return {
			id: ev.id ?? "",
			name: ev.shortName ?? ev.name ?? "",
			date: ev.date ?? "",
			status: ev.status?.type?.shortDetail ?? "",
			state: ev.status?.type?.state ?? "",
			venue: comp?.venue?.fullName ?? "",
			homeTeam: home?.team?.displayName ?? "",
			homeAbbr: home?.team?.abbreviation ?? "",
			homeScore: home?.score ?? "0",
			awayTeam: away?.team?.displayName ?? "",
			awayAbbr: away?.team?.abbreviation ?? "",
			awayScore: away?.score ?? "0",
		};
	});

	return {
		league: cfg.label,
		leagueKey: leagueKey.toLowerCase(),
		latencyMs: Date.now() - started,
		count: events.length,
		events,
	};
}

// ============================================================================
// APP 9: Live Games & Steam Store Radar (Steam Store API + FreeToGame)
// ============================================================================

interface SteamStoreItem {
	id: number;
	name: string;
	tiny_image?: string;
	metascore?: string;
	price?: { currency?: string; initial?: number; final?: number };
}

interface FreeGame {
	id: number;
	title: string;
	thumbnail: string;
	short_description: string;
	game_url: string;
	genre: string;
	platform: string;
	publisher: string;
}

export async function runGamesApp(query: string): Promise<JsonObject> {
	const started = Date.now();
	const q = query.trim();
	const steamTerm = q || "rpg";
	const steamUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(steamTerm)}&l=english&cc=US`;

	const [steamRes, freeRes] = await Promise.all([
		fetch(steamUrl, {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(8000),
		}).catch(() => null),
		fetch("https://www.freetogame.com/api/games?sort-by=popularity", {
			headers: { "User-Agent": USER_AGENT },
			signal: AbortSignal.timeout(8000),
		}).catch(() => null),
	]);

	const steamJson =
		steamRes && steamRes.ok
			? await steamRes.json<{ items?: Array<SteamStoreItem> }>()
			: { items: [] };

	const deals: Array<JsonObject> = (steamJson.items ?? []).slice(0, 9).map((d) => {
		const initial = (d.price?.initial ?? 0) / 100;
		const finalPrice = (d.price?.final ?? 0) / 100;
		const savingsPct =
			initial > 0 && finalPrice < initial
				? Math.round(((initial - finalPrice) / initial) * 100)
				: 0;
		return {
			title: d.name,
			salePrice: finalPrice > 0 ? finalPrice.toFixed(2) : "Free / TBA",
			normalPrice: initial > 0 ? initial.toFixed(2) : "",
			savingsPct,
			metacritic: d.metascore || "N/A",
			url: `https://store.steampowered.com/app/${d.id}`,
			thumb: d.tiny_image ?? "",
		};
	});

	const freeRaw = freeRes && freeRes.ok ? ((await freeRes.json<Array<FreeGame>>()) ?? []) : [];
	const qLower = q.toLowerCase();
	const freeGames: Array<JsonObject> = [];
	for (const g of freeRaw) {
		if (!qLower || `${g.title} ${g.genre} ${g.short_description}`.toLowerCase().includes(qLower)) {
			freeGames.push({
				title: g.title,
				genre: g.genre,
				platform: g.platform,
				publisher: g.publisher,
				description: g.short_description,
				url: g.game_url,
				thumb: g.thumbnail,
			});
			if (freeGames.length >= 9) {
				break;
			}
		}
	}

	return {
		query: q || "Featured Steam & Free-to-Play",
		latencyMs: Date.now() - started,
		deals,
		freeGames,
	};
}

// ============================================================================
// APP 10: Multi-API "Run Everything" Cross-Category Orchestrator
// ============================================================================

export async function runMegaOrchestrator(rawQuery: string): Promise<JsonObject> {
	const input = rawQuery.trim() || "cloudflare.com";
	const started = Date.now();
	const looksLikeDomain = /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(
		input.replace(/^https?:\/\//i, ""),
	);
	const keyword = looksLikeDomain
		? input
				.replace(/^https?:\/\//i, "")
				.split("/")[0]
				.split(".")[0]
		: input;

	const [seo, lead, news, arxiv, github, jobs, city] = await Promise.all([
		looksLikeDomain ? runSeoAuditApp(input).catch(() => null) : Promise.resolve(null),
		looksLikeDomain ? runLeadEnrichApp(input).catch(() => null) : Promise.resolve(null),
		runIntelApp("news", keyword).catch(() => null),
		runIntelApp("arxiv", keyword).catch(() => null),
		runIntelApp("github", keyword).catch(() => null),
		runJobsApp(keyword, "all").catch(() => null),
		!looksLikeDomain ? runCityBriefApp(input).catch(() => null) : Promise.resolve(null),
	]);

	const sourcesCalled: Array<string> = [];
	if (seo) {
		sourcesCalled.push("SEO & DNS Grader");
	}
	if (lead) {
		sourcesCalled.push("Company Tech & Lead Enricher");
	}
	if (news) {
		sourcesCalled.push("Hacker News & Spaceflight News");
	}
	if (arxiv) {
		sourcesCalled.push("arXiv AI Research");
	}
	if (github) {
		sourcesCalled.push("GitHub Open-Source Search");
	}
	if (jobs) {
		sourcesCalled.push("Remotive & Arbeitnow Jobs");
	}
	if (city) {
		sourcesCalled.push("Open-Meteo Geo/Weather + Wikipedia + FX");
	}

	return {
		query: input,
		keyword,
		mode: looksLikeDomain ? "domain" : "topic",
		latencyMs: Date.now() - started,
		sourcesCalled,
		seo,
		lead,
		news,
		arxiv,
		github,
		jobs,
		city,
	};
}
