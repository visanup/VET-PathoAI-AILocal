import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { rollbackMigrations, runMigrations, runSeeds } from "../db/migration-runner.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const migrationsDir = path.join(repoRoot, "db", "migrations");
const seedsDir = path.join(repoRoot, "db", "seeds");

function requireDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }
  return databaseUrl;
}

async function main() {
  const mode = process.argv[2] || "up";
  const databaseUrl = requireDatabaseUrl();
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    if (mode === "up") {
      await runMigrations(client, migrationsDir);
      return;
    }

    if (mode === "down") {
      await rollbackMigrations(client, migrationsDir);
      return;
    }

    if (mode === "seed") {
      await runSeeds(client, seedsDir);
      return;
    }

    throw new Error(`Unsupported migration mode: ${mode}`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(JSON.stringify({ level: "error", message: error.message }));
  process.exitCode = 1;
});
