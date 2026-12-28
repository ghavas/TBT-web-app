import "server-only";
import { createClient, type Client, type InValue } from "@libsql/client";
import { databaseAuthToken, databaseUrl } from "./settings";
import { MIGRATIONS, SCHEMA } from "./schema";

// One database for both local testing and production.
// Locally it is a file (local.db). In production, point DATABASE_URL at a
// hosted libSQL database (for example Turso: libsql://your-db.turso.io).


let client: Client | undefined;
let ready: Promise<void> | undefined;

function getClient(): Client {
  if (!client) {
    client = createClient({
      url: databaseUrl() || "file:local.db",
      authToken: databaseAuthToken(),
    });
  }
  return client;
}

async function ensureReady(): Promise<Client> {
  const c = getClient();
  if (!ready) {
    ready = (async () => {
      await c.execute("PRAGMA foreign_keys = ON").catch(() => {});
      await c.executeMultiple(SCHEMA);
      for (const m of MIGRATIONS) {
        if (typeof m === "string") { await c.execute(m).catch(() => {}); continue; }
        // One transaction, so a group is done completely or not at all.
        await c.batch(m, "write").catch((e: unknown) => { if (!/duplicate column/i.test(String(e))) console.error("Database update failed", e); });
      }
    })();
  }
  try {
    await ready;
  } catch (e) {
    ready = undefined; // try again on the next request instead of failing forever
    throw e;
  }
  return c;
}

export type Args = InValue[];

export async function all<T>(sql: string, args: Args = []): Promise<T[]> {
  const c = await ensureReady();
  const r = await c.execute({ sql, args });
  return r.rows.map((row) => ({ ...row }) as unknown as T);
}

export async function get<T>(sql: string, args: Args = []): Promise<T | undefined> {
  const rows = await all<T>(sql, args);
  return rows[0];
}

export async function run(sql: string, args: Args = []) {
  const c = await ensureReady();
  const r = await c.execute({ sql, args });
  return {
    changes: r.rowsAffected,
    lastId: r.lastInsertRowid === undefined ? undefined : Number(r.lastInsertRowid),
  };
}
