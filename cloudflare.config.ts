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
			// At most 5 waiting-list sign-ups a minute from one IP address.
			// The namespace is any number unique within the Cloudflare account.
			// Sign-up emails: Cloudflare sends the owner's notice (verified address);
		// the RESEND_API_KEY secret, set in the dashboard, sends each confirmation.
		EMAIL: bindings.sendEmail({ allowedSenderAddresses: ["run@shvil.run"] }),
		NOTIFY_TO: bindings.text("jmjpro@gmail.com"),
		SIGNUP_LIMIT: bindings.rateLimit({ namespace: "1001", simple: { limit: 5, period: 60 } }),
			// Cloudflare Access for /admin (Access app "Shvil admin", policy
			// "Shvil admin (owner only)"). If either is emptied, /admin answers 404.
			ACCESS_TEAM_DOMAIN: bindings.text("holy-grass-8db2.cloudflareaccess.com"),
			ACCESS_AUD: bindings.text("9fcf9e208707700d6598cef5e3a71dcfeb3941bbd39b8adad9fba797bd9b4705"), // Access app "Shvil admin"
		},
	},
});
