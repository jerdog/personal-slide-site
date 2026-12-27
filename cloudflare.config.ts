import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { bindings, defineConfig } from "cf/config";

// Lets .dev.vars override the text values below while developing. The Vite
// plugin only reads it for declared secrets. Limited to development mode so a
// local file can never end up in a build or a deploy.
function devVars(mode: string | undefined) {
  return mode === "development" && existsSync(".dev.vars")
    ? parseEnv(readFileSync(".dev.vars", "utf8"))
    : {};
}

export default defineConfig(({ mode }) => {
  const local = devVars(mode);
  return {
    worker: {
      name: "my-speaking",
      compatibilityDate: "2026-08-07",
      compatibilityFlags: [
        "nodejs_compat",
        // Noti.st redirects a presentation's .json to the owner's custom domain,
        // which is often a DNS-only CNAME in a zone you also host this Worker
        // in. Without this flag a same-zone fetch() goes straight to the zone's
        // origin and Noti.st answers 400; with it the request goes out through
        // the public front door like any other client. It has no effect in local
        // development, so only a deployed Worker shows the difference.
        "global_fetch_strictly_public",
      ],
      entrypoint: "./workers/app.ts",
      observability: { enabled: true },
      env: {
        // Talk metadata (see db/migrations for schema).
        // NOTE: the key is the name the code uses (env.DB), not a Cloudflare
        // resource name: renaming it breaks every query. `npm run typecheck`
        // catches a mismatch. scripts/d1.mjs reads the id from here too.
        DB: bindings.d1({
          name: "speaking-db",
          id: "00000000-0000-4000-8000-000000000000",
        }),
        // Original slide PDFs + rasterized slide images.
        // Reads are served publicly via an R2 custom domain (see README); this
        // binding is only used by the admin upload routes to write objects.
        // As above, the key must stay SLIDES_BUCKET to match the code.
        SLIDES_BUCKET: bindings.r2({ name: "my-speaking-slides" }),

        // Public base URL slide images/PDFs are served from (R2 custom domain),
        // e.g. "cdn.example.com". Leave blank to have the Worker stream them from R2 instead.
        SLIDES_CDN_URL: bindings.text(local.SLIDES_CDN_URL ?? ""),
        // Cloudflare Access team domain, e.g. "your-team.cloudflareaccess.com".
        CF_ACCESS_TEAM_DOMAIN: bindings.text(local.CF_ACCESS_TEAM_DOMAIN ?? "your-team.cloudflareaccess.com"),
        // The "Application Audience" (AUD) tag for the /admin Access application.
        CF_ACCESS_AUD: bindings.text(local.CF_ACCESS_AUD ?? "REPLACE_WITH_YOUR_ACCESS_AUD_TAG"),
        // Only this email is allowed to use the admin/upload routes.
        ADMIN_EMAIL: bindings.text(local.ADMIN_EMAIL ?? "you@example.com"),
        // Sessionize speaker id (from your Sessionize speaker profile embed page).
        // Leave blank to disable the "needs slides" prompts in the admin dashboard.
        SESSIONIZE_SPEAKER_ID: bindings.text(local.SESSIONIZE_SPEAKER_ID ?? ""),
      },
    },
  };
});
