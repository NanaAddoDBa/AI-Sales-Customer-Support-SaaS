import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const read = (file) => readFileSync(file, "utf8");

// Publish only known technology names and user-facing phrases. No arbitrary
// source strings, package scopes or private identifiers reach the public file.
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
export function compose({ ui, stack, imports, sentences, actions, audience }) {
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
	let summary = sentences.filter(Boolean).join(" ");
	const additions = [];
	for (const phrase of new Set(extras)) {
		if (summary.toLowerCase().includes(phrase.toLowerCase())) continue;
		const next = [...additions, phrase];
		if (
			(summary + " " + audience + " can also " + next.join(" and ") + ".")
				.length <= 280
		)
			additions.push(phrase);
		if (additions.length === 2) break;
	}
	if (additions.length)
		summary +=
			" " + audience + " can also " + additions.join(" and ") + ".";
	const techStack = [
		...new Set(
			[
				...stack,
				...[...packages]
					.filter(([name]) => imports.has(name))
					.map(([, label]) => label),
			].filter(Boolean),
		),
	].slice(0, 8);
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
		...ui.matchAll(/<script\b[^>]*\bsrc=["'](?:\.\/)?([\w/-]+\.m?js)["']/g),
	]
		.map(([, file]) => file)
		.filter((file) => !file.startsWith("/"));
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
	for (const [, name] of ui.matchAll(
		/<script\b[^>]*src=["']https:\/\/(?:cdn\.jsdelivr\.net\/npm\/|unpkg\.com\/)([a-z0-9.-]+)(?:@|\/)/gi,
	))
		imports.add(name);
	return compose({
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
