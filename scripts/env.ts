import fs from "node:fs";

/** Loads .env.local (then .env) for scripts, the same way Next.js does for the app. Real environment variables win. */
for (const file of [".env.local", ".env"]) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}
