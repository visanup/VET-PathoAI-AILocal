import fs from "node:fs/promises";
import path from "node:path";

async function ensureMigrationsTable(client) {
  await client.query(`
    create table if not exists schema_migrations (
      filename text primary key,
      applied_at timestamptz not null default now()
    )
  `);
}

async function listSqlFiles(dir, suffix = ".sql") {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith(suffix))
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

async function resolveMigrationFiles(migrationsDir) {
  const nested = await listSqlFiles(migrationsDir, ".up.sql");
  if (nested.length > 0) {
    return nested.map((name) => ({
      id: name,
      upPath: path.join(migrationsDir, name),
      downPath: path.join(migrationsDir, name.replace(/\.up\.sql$/, ".down.sql"))
    }));
  }

  // Backward compatibility: allow legacy layout at Backend/db/*.up.sql
  const parentDir = path.dirname(migrationsDir);
  const legacy = await listSqlFiles(parentDir, ".up.sql");
  return legacy.map((name) => ({
    id: name,
    upPath: path.join(parentDir, name),
    downPath: path.join(parentDir, name.replace(/\.up\.sql$/, ".down.sql"))
  }));
}

export async function getAppliedMigrations(client) {
  await ensureMigrationsTable(client);
  const result = await client.query(
    "select filename from schema_migrations order by applied_at asc, filename asc"
  );
  return result.rows.map((row) => row.filename);
}

export async function runMigrations(client, migrationsDir) {
  await ensureMigrationsTable(client);
  const applied = new Set(await getAppliedMigrations(client));
  const files = await resolveMigrationFiles(migrationsDir);

  for (const file of files) {
    if (applied.has(file.id)) continue;
    const sql = await fs.readFile(file.upPath, "utf8");
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("insert into schema_migrations(filename) values($1)", [file.id]);
      await client.query("commit");
    } catch (err) {
      await client.query("rollback");
      throw err;
    }
  }
}

export async function rollbackMigrations(client, migrationsDir) {
  await ensureMigrationsTable(client);
  const result = await client.query(
    "select filename from schema_migrations order by applied_at desc, filename desc limit 1"
  );
  if (result.rowCount === 0) return;

  const latest = result.rows[0].filename;
  const parentDir = path.dirname(migrationsDir);
  const downFromNested = path.join(migrationsDir, latest.replace(/\.up\.sql$/, ".down.sql"));
  const downFromLegacy = path.join(parentDir, latest.replace(/\.up\.sql$/, ".down.sql"));

  let downPath = downFromNested;
  try {
    await fs.access(downPath);
  } catch {
    downPath = downFromLegacy;
  }

  const downSql = await fs.readFile(downPath, "utf8");
  await client.query("begin");
  try {
    await client.query(downSql);
    await client.query("delete from schema_migrations where filename = $1", [latest]);
    await client.query("commit");
  } catch (err) {
    await client.query("rollback");
    throw err;
  }
}

export async function runSeeds(client, seedsDir) {
  const files = await listSqlFiles(seedsDir, ".sql");
  for (const name of files) {
    const sql = await fs.readFile(path.join(seedsDir, name), "utf8");
    await client.query(sql);
  }
}

