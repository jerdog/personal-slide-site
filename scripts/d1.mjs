// Runs the project's D1 commands through the Cloudflare CLI:
//
//   node scripts/d1.mjs migrate --local|--remote
//   node scripts/d1.mjs seed <file.sql>          (local only, never production)
//
// `cf d1` wants the database id and the migrations folder on every call. This
// reads the id from cloudflare.config.ts, so it is written down only once.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import config from "../cloudflare.config.ts";

const PLACEHOLDER = "00000000-0000-4000-8000-000000000000";
const { id } = config({ mode: undefined }).worker.env.DB;
const [command, arg] = process.argv.slice(2);

let args;
if (command === "migrate" && (arg === "--local" || arg === "--remote")) {
  if (arg === "--remote" && id === PLACEHOLDER) {
    console.error("Put your D1 database id in cloudflare.config.ts first (see README.md).");
    process.exit(1);
  }
  args = ["migrations", "apply", id, "--dir", "db/migrations"];
  // `cf d1` targets production unless told otherwise.
  if (arg === "--local") args.push("--local");
} else if (command === "seed" && arg) {
  // One argument, because a file that opens with a `--` comment would
  // otherwise be parsed as an option.
  args = ["raw", id, "--local", `--sql=${readFileSync(arg, "utf8")}`];
} else {
  console.error("Usage: node scripts/d1.mjs migrate --local|--remote | seed <file.sql>");
  process.exit(1);
}

const { status, error } = spawnSync("cf", ["d1", ...args], {
  cwd: fileURLToPath(new URL("..", import.meta.url)),
  stdio: "inherit",
  shell: false,
});
if (error) console.error(error.message);
process.exit(status ?? 1);
