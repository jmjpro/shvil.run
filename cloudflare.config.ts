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
			// Every request runs the worker first: it redirects www to shvil.run and
			// picks a language on "/"; everything else is passed to the static files.
			runWorkerFirst: true,
		},
		domains: ["shvil.run", "www.shvil.run"],
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
