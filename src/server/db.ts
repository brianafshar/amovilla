import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

type DB = Database.Database;
const g = globalThis as unknown as { __db?: DB };

function open(): DB {
  const file = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/amovilla.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  const schema = fs.readFileSync(path.join(process.cwd(), "src/server/schema.sql"), "utf8");
  db.exec(schema);
  return db;
}

/** Lazily opened singleton (survives Next.js hot reloads). Demo data is seeded on first use. */
export function getDb(): DB {
  if (!g.__db) {
    const db = open();
    g.__db = db;
    if (process.env.AUTO_SEED !== "0") {
      const row = db.prepare("SELECT COUNT(*) AS c FROM cities").get() as { c: number };
      if (row.c === 0) {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        require("./seed").seed(db);
      }
    }
  }
  return g.__db;
}
