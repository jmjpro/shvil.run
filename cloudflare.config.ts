import { bindings, defineConfig } from "cf/config";

// Deployed with the Cloudflare CLI (cf). The static site is built by Astro into
// dist/ (see wrangler.config.ts), and src/worker.ts runs in front of it.
export default defineConfig({
	worker: {
		name: "shvil",
		compatibilityDate: "2026-12-01",
		entrypoint: "src/worker.ts",
		assets: {
			notFoundHandling: "404-page",
			// Every request runs the worker first: it redirects www to shvil.run,
			// picks a language on "/", handles /api/waitlist and /admin; everything else
			// is passed to the static files.
			runWorkerFirst: true,
		},
		domains: ["shvil.run", "www.shvil.run"],
		env: {
			ASSETS: bindings.assets(),
			// Waiting-list sign-ups, one key per email ("signup:<email>").
			WAITLIST: bindings.kv({ id: "e855657465054bc9815786e2c72cb9eb" }),
			// Cloudflare Access for /admin. Fill both in after creating the Access
			// application for shvil.run/admin; until then /admin answers 404.
			ACCESS_TEAM_DOMAIN: bindings.text(""), // e.g. "yourteam.cloudflareaccess.com"
			ACCESS_AUD: bindings.text(""), // the application's Audience (AUD) tag
		},
	},
});
