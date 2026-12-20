import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const read = (file) => readFileSync(file, "utf8");

// Prefer curated names and wording when available.
const packages = new Map(
	Object.entries({
		"@tanstack/react-query": "TanStack Query",
		"@tanstack/react-table": "TanStack Table",
		"@reduxjs/toolkit": "Redux Toolkit",
		"react-redux": "Redux",
		zustand: "Zustand",
		jotai: "Jotai",
		"@apollo/client": "Apollo Client",
		graphql: "GraphQL",
		"@trpc/client": "tRPC",
		recharts: "Recharts",
		"chart.js": "Chart.js",
		"react-chartjs-2": "Chart.js",
		d3: "D3.js",
		"socket.io": "Socket.IO",
		"socket.io-client": "Socket.IO",
		"react-i18next": "i18next",
		"react-hook-form": "React Hook Form",
		"styled-components": "Styled Components",
		three: "Three.js",
		"@react-three/fiber": "React Three Fiber",
		leaflet: "Leaflet",
		"mapbox-gl": "Mapbox GL",
		"@stripe/react-stripe-js": "Stripe",
		stripe: "Stripe",
		paypal: "PayPal",
		"@nestjs/graphql": "GraphQL",
		ioredis: "Redis",
		redis: "Redis",
		bullmq: "BullMQ",
		"drizzle-orm": "Drizzle ORM",
		mongoose: "Mongoose",
		mongodb: "MongoDB",
		"@prisma/client": "Prisma",
		pg: "PostgreSQL",
		postgres: "PostgreSQL",
		"better-sqlite3": "SQLite",
		firebase: "Firebase",
		"@nestjs/core": "NestJS",
		vue: "Vue.js",
		svelte: "Svelte",
		"@angular/core": "Angular",
		next: "Next.js",
		react: "React",
		"react-router-dom": "React Router",
		gsap: "GSAP",
		motion: "Motion",
		"framer-motion": "Framer Motion",
		axios: "Axios",
		"@mui/material": "Material UI",
		"@chakra-ui/react": "Chakra UI",
		"vue-router": "Vue Router",
		pinia: "Pinia",
		"@sveltejs/kit": "SvelteKit",
		nuxt: "Nuxt",
		"@nestjs/bullmq": "BullMQ",
		"@nestjs/websockets": "WebSockets",
		"drizzle-kit": "Drizzle",
		typeorm: "TypeORM",
		"@prisma/adapter-pg": "PostgreSQL",
		"@dnd-kit/core": "dnd kit",
		dexie: "Dexie.js",
		"pdf-lib": "pdf-lib",
		jspdf: "jsPDF",
		"pdfjs-dist": "PDF.js",
		echarts: "Apache ECharts",
		highcharts: "Highcharts",
		"@visx/visx": "Visx",
		"maplibre-gl": "MapLibre",
		"@tiptap/react": "Tiptap",
		quill: "Quill",
		"monaco-editor": "Monaco Editor",
		"@codemirror/view": "CodeMirror",
		express: "Express",
		fastify: "Fastify",
		hono: "Hono",
		"better-auth": "Better Auth",
		"next-auth": "Auth.js",
		vite: "Vite",
		tailwindcss: "Tailwind CSS",
		shiki: "Shiki",
		zod: "Zod",
	}),
);

// Discover short, literal labels only on controls with an action or destination.
// Keep their exact wording instead of inferring behavior from implementation names.
const restricted =
	/\b(?:terms|privacy|personal|deletion|profile|menu|private|internal|secret|confidential|admin\w*|staff|studio|test|mock|preview-only|beta|debug|token|key|password|credential\w*|auth|email|address|phone|account|sign|log|session|disabled|unavailable|pending|experimental|prototype|soon|staging|hidden|development|demo|sandbox|delete|reset|clear|remove|revoke|payment|pay|confirm|cancel)\b/i;
const navigation =
	/^(?:skip|copy|review order|close|back|next|previous|continue|try|retry|go|visit|return|see|learn|select|dismiss|hide|toggle|finish|more|choose|check|accept|save changes|load more|contact|my|all|our|your|the)\b/i;

function discoverControls(sources, bound) {
	const candidates = new Map();
	for (const source of sources) {
		const html = source.replace(
			/<!--[\s\S]*?-->|<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,
			"",
		);
		const hidden = [];
		// Read tags without evaluating attributes. The arrow in an inline handler is not a closing bracket.
		const tags = /<(\/?)([A-Za-z][\w.:-]*)\b((?:=>|[^<>])*)>/g;
		for (const match of html.matchAll(tags)) {
			const [tag, closing, name, attrs] = match;
			const before = html.slice(
				Math.max(0, match.index - 120),
				match.index,
			);
			if (/(?:["'\x60]|\/\/[^\n]*|\bfalse\s*&&\s*\(?)\s*$/.test(before))
				continue;
			if (closing) {
				if (hidden.at(-1) === name) hidden.pop();
				continue;
			}
			const leaf =
				/\/\s*$/.test(attrs) ||
				/^(?:img|br|input|hr|source|meta|link|path|use|area|embed|wbr|track)$/.test(
					name,
				);
			if (
				hidden.length ||
				/\b(?:hidden|disabled|aria-hidden|aria-disabled|inert|sr-only|invisible)\b|display\s*:\s*["']?none|visibility\s*:\s*["']?hidden/i.test(
					attrs,
				) ||
				restricted.test(
					(name + " " + attrs).replace(/([a-z])([A-Z])/g, "$1 $2"),
				)
			) {
				if (!leaf) hidden.push(name);
				continue;
			}
			const button = /^(?:button|Button|MenuItem|input)$/.test(name);
			const link = /^(?:a|Link|NavLink)$/.test(name);
			if (!button && !link) continue;
			const target = attrs.match(
				/\s(?:href|to)\s*=\s*["'](\/(?!\/)|\.\/|#)([\w/-]+)["']/,
			)?.[2];
			const handler =
				/\s(?:onClick|onSelect|onPress|onclick)\s*=\s*(?!\{(?:null|false|undefined)\})[{"']/.test(
					attrs,
				);
			if (
				!target &&
				!handler &&
				!/\stype=["']submit["']/.test(attrs) &&
				!bound.has(attrs.match(/\sid=["\x27]([a-zA-Z-]+)["\x27]/)?.[1])
			)
				continue;
			const after = html.slice(
				match.index + tag.length,
				match.index + tag.length + 400,
			);
			const text = leaf
				? null
				: after.match(
						/^\s*(?:<[\w.]+\b[^<>]*\/>\s*)?(?:<span>\s*)?([a-zA-Z][a-zA-Z \t\n\r-]{2,64}?)\s*<\//,
					)?.[1];
			const label = (
				text ??
				attrs.match(/\saria-label\s*=\s*["']([a-zA-Z -]+)["']/)?.[1]
			)
				?.trim()
				.replace(/\s+/g, " ");
			if (
				!label ||
				label.length > 42 ||
				!/^[a-zA-Z]{2,17}(?:[ -][a-zA-Z]{2,17}){1,4}$/.test(label) ||
				/[a-z][A-Z]|[A-Z]{6}/.test(label) ||
				restricted.test(label) ||
				navigation.test(label)
			)
				continue;
			const key = label.toLowerCase();
			const rank =
				(handler ? 3 : target ? 2 : 1) +
				(target?.replace(/[-/]/g, " ") === key ? 3 : 0);
			if (!candidates.has(key) || candidates.get(key).rank < rank)
				candidates.set(key, { label, rank });
		}
	}
	return [...candidates.values()]
		.sort((a, b) => b.rank - a.rank || a.label.localeCompare(b.label, "en"))
		.map(({ label }) => label);
}

function publicName(name) {
	return (
		/^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/.test(name) &&
		name.length >= 3 &&
		name.length <= 32 &&
		!restricted.test(name) &&
		!/(?:^|[-.])(?:eslint|prettier|types|test|mock|lint|plugin|polyfill|cli|fonts?|icons?|helpers?|utils?)(?:[-.]|$)/.test(
			name,
		)
	);
}

// Ignore UI plumbing and the initial navigation already covered by the summary.
const supporting = new Set([
	"react-dom",
	"class-variance-authority",
	"lucide-react",
	"clsx",
	"tailwind-merge",
	"tw-animate-css",
	"cookie-parser",
	"class-validator",
	"class-transformer",
	"csrf-csrf",
	"reflect-metadata",
	"radix-ui",
]);

function labels(source) {
	const visible = source.replace(/<!--[\s\S]*?-->/g, "");
	const pattern =
		/<(button|Button|a|Link|h[12]|NavLink|MenuItem)\b((?:[^>]|=>)*?)>\s*([^<>{}]{2,70})\s*<\/\1>/g;
	const result = new Set();
	for (const [, , attributes, text] of visible.matchAll(pattern)) {
		if (
			/\b(?:hidden|disabled|aria-hidden|aria-disabled)\b/.test(attributes)
		)
			continue;
		result.add(text.trim().toLowerCase().replace(/\s+/g, " "));
	}
	for (const [, attrs] of visible.matchAll(
		/<(?:Button|button|a|Link|input|NavLink)\b([^>]*?)>/g,
	)) {
		if (/\b(?:hidden|disabled|aria-hidden|aria-disabled)\b/.test(attrs))
			continue;
		const label = attrs.match(
			/\b(?:aria-label|title)=["']([a-z][a-z ]{3,44})["']/i,
		)?.[1];
		if (label) result.add(label.trim().toLowerCase());
	}
	return result;
}

// Recognize actions in page headings, links and controls, not comments or prose.
export function compose({
	ui,
	stack,
	imports,
	sentences,
	actions,
	audience,
	controls = [],
	bound = new Set(),
	discovered = [],
}) {
	const shown = labels(ui);
	const choices = [
		...actions,
		[
			"export (?:as |to )?csv|download csv|csv export",
			"export data as CSV",
		],
		["export (?:as |to )?pdf|download pdf|pdf export", "download a PDF"],
		["import (?:from )?csv|upload csv", "import data from CSV"],
		["notification settings|manage notifications", "manage notifications"],
		["switch language|change language|choose language", "switch languages"],
		["advanced search", "use advanced search"],
		["advanced filters", "refine results with advanced filters"],
		["save search|save this search", "save searches"],

		[
			"weekly reports|monthly reports|annual reports",
			"review periodic reports",
		],
		["notifications|notification center", "check notifications"],
		["analytics dashboard|view analytics", "review analytics"],
		["offline mode|work offline", "work offline"],
		["bookmarks|view bookmarks", "find bookmarked items"],
		["live chat|start chat", "start a live chat"],
	];
	const extras = [
		...new Set(
			choices
				.filter(([pattern]) =>
					[...shown].some((label) =>
						new RegExp("^(?:" + pattern + ")$", "i").test(label),
					),
				)
				.map(([, phrase]) => phrase),
		),
	];
	const verbs =
		"add bookmark build compare create customize download edit export filter import manage organize plan print save schedule search set share track upload view";
	const subjects =
		"alerts analytics annual articles attachments audio balances bookings bookmarks budgets calendar calendars cards cars categories charts chats checklists clips collections comments comparisons conversations custom daily dashboards data decks deliveries documents downloads episodes events expenses favorites files filters flashcards forms gifts goals group highlights history images income insights invoices lists maps messages monthly notes notifications orders personal playlists products progress purchases questions quizzes rankings ratings receipts recent recommendations recurring reminders rental rentals replies reports results reviews routes routines sample saved schedules scores searches sessions sets settings shared spending stories study subscriptions summaries tags templates themes tickets timelines transactions transcripts travel trends trips upcoming vehicles videos vouchers weekly wishlists yearly";
	for (const label of [...shown].sort()) {
		if (
			choices.some(([pattern]) =>
				new RegExp("^(?:" + pattern + ")$", "i").test(label),
			)
		)
			continue;
		const [verb, ...words] = label.split(" ");
		if (
			verbs.split(" ").includes(verb) &&
			words.length > 0 &&
			words.length <= 4 &&
			words.every((word) => subjects.split(" ").includes(word))
		)
			extras.push(label);
	}
	// Preserve curated text and reserve space for newly discovered controls, even on a full card.
	const base = sentences.filter(Boolean).join(" ");
	const options = discoverControls(controls, bound).filter(
		(label) =>
			!choices.some(([pattern]) =>
				new RegExp("^(?:" + pattern + ")$", "i").test(label),
			) &&
			!extras.includes(label.toLowerCase()) &&
			!base.toLowerCase().includes(label.toLowerCase()),
	);
	const unique = [...new Set(extras)].filter(
		(phrase) => !base.toLowerCase().includes(phrase.toLowerCase()),
	);
	const describe = (phrases, labels) =>
		base +
		(phrases.length
			? " " + audience + " can also " + phrases.join(" and ") + "."
			: "") +
		(labels.length
			? " Try " +
				labels.map((label) => "“" + label + "”").join(" or ") +
				"."
			: "");
	const added = [];
	const found = [];
	for (const label of options) {
		if (describe([], [label]).length <= 280) {
			found.push(label);
			break;
		}
	}
	for (const phrase of unique) {
		if (added.length + found.length >= 2) break;
		if (describe([...added, phrase], found).length <= 280)
			added.push(phrase);
	}
	for (const label of options) {
		if (added.length + found.length >= 2) break;
		if (
			!found.includes(label) &&
			describe(added, [...found, label]).length <= 280
		)
			found.push(label);
	}
	const summary = describe(added, found);
	const techStack = [];
	const known = [...packages]
		.filter(([name]) => imports.has(name))
		.map(([, label]) => label);
	const novel = [...new Set(discovered)]
		.filter(
			(name) =>
				publicName(name) &&
				!packages.has(name) &&
				!supporting.has(name),
		)
		.sort();
	for (const name of [...stack, ...novel.slice(0, 3), ...known, ...novel]) {
		if (
			name &&
			!techStack.some((item) => item.toLowerCase() === name.toLowerCase())
		)
			techStack.push(name);
		if (techStack.length === 10) break;
	}
	if (
		summary.length < 25 ||
		summary.length > 280 ||
		/[<>\p{Cc}\p{Cf}]|https?:|www\.|\S@\S/iu.test(summary) ||
		!techStack.length ||
		techStack.some((t) => !/^[A-Za-z0-9.][A-Za-z0-9 .#+/-]{0,31}$/.test(t))
	)
		throw new Error("Invalid portfolio metadata");
	return { summary, techStack };
}

export function portfolio(root) {
	const ui = read(join(root, "index.html")).replace(/<!--[\s\S]*?-->/g, "");
	const scripts = [
		...ui.matchAll(
			/<script\b[^>]*\bsrc=["'](?:\.\/)?([\w./-]+\.m?js)["']/g,
		),
	]
		.map(([, file]) => file)
		.filter(
			(file) => !file.startsWith("/") && !file.split("/").includes(".."),
		);
	const source = scripts
		.map((file) => read(join(root, file)))
		.join("\n")
		.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
	const imports = new Set(
		[
			...source.matchAll(
				/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g,
			),
		].map((match) => match[1]),
	);
	const bound = new Set(
		[
			...source.matchAll(
				/(?:getElementById|querySelector|byId)\(\s*["']#?([a-zA-Z-]+)["']\s*\)/g,
			),
		].map(([, id]) => id),
	);
	const discovered = new Set();
	// Only names in public script URLs count. Avoid inferring packages from arbitrary variables.
	for (const [, url] of ui.matchAll(
		/<script\b[^>]*?\ssrc\s*=\s*["']([^"']+)["']/gi,
	)) {
		const remote = url.match(
			/^https:\/\/(?:cdn\.jsdelivr\.net\/npm\/|unpkg\.com\/)([a-z][a-z0-9.-]+)(?:@|\/|$)/,
		)?.[1];
		const bundled = url.match(
			/^(?:\.\/)?(?:assets\/)?(?:vendor|lib)\/([a-z][a-z0-9.-]*?)(?:\.min)?\.m?js$/,
		)?.[1];
		if (remote || bundled) {
			discovered.add(remote || bundled);
			imports.add(remote || bundled);
		}
	}

	return compose({
		controls: [ui],
		bound,
		discovered,
		ui,
		imports,
		audience: "Visitors",
		stack: [
			scripts.length > 0 && "JavaScript",
			"HTML",
			/rel=["']stylesheet["']|<style\b/i.test(ui) && "CSS",
			/<svg\b|\.svg["']/i.test(ui) && "SVG",
		],
		sentences: [
			/take over/i.test(ui)
				? "Take over a sample support chat while an AI assistant drafts a reply to a shopper."
				: "Explore a sample conversation between a shopper and a support team.",
			source.includes("AI draft blocked") &&
				"See how a staff reply blocks the pending draft.",
			source.includes("Resume AI") &&
				source.includes("Old draft still blocked") &&
				"Hand the chat back without sending the old message.",
		],
		actions: [
			[
				"export chat|download transcript",
				"download the sample conversation",
			],
			["assign agent|assign to agent", "try assigning a conversation"],
			["conversation history|chat history", "review earlier messages"],
			["try another scenario|change scenario", "switch scenarios"],
		],
	});
}
export function formatPortfolio(data) {
	return JSON.stringify(data, null, "\t") + "\n";
}

if (
	process.argv[1] &&
	resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
	const card = formatPortfolio(portfolio(root));
	if (process.argv[2]) writeFileSync(join(root, process.argv[2]), card);
	else process.stdout.write(card);
}
