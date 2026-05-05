import { DevStore } from "./dev-store.js";
import { PostgresStore } from "./postgres-store.js";

export async function createStore(config) {
  if (config.storeDriver === "file") {
    return new DevStore(config.devStoreFile);
  }

  if (config.storeDriver === "postgres") {
    const { Pool } = await import("pg");
    const pool = new Pool({
      connectionString: config.databaseUrl
    });
    return new PostgresStore(pool);
  }

  throw new Error(`Unsupported store driver: ${config.storeDriver}`);
}
