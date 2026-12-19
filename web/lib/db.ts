import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import postgres from "postgres";

export const demo =
  !process.env.DATABASE_URL &&
  !process.env.SUPABASE_URL &&
  process.env.NODE_ENV !== "production";
let local: DatabaseSync;
let pool: ReturnType<typeof postgres>;
function open() {
  const db = new DatabaseSync("cycles.db");
  db.exec("pragma busy_timeout=5000; begin immediate");
  try {
    if (
      !db.prepare("select name from sqlite_master where name='profiles'").get()
    ) {
      db.exec(
        readFileSync("schema.sql", "utf8")
          .split("-- PostgreSQL only")[0]
          .replaceAll("generated always as identity", ""),
      );
      db.exec(`create trigger no_overlap before insert on trips when exists(
 select 1 from trips where bike=new.bike and canceled=0 and start<=new.finish and finish>=new.start)
 begin select raise(abort,'no_overlap'); end;`);
      db.exec(readFileSync("seed.sql", "utf8"));
      for (const role of ["Owner", "Renter", "Admin"])
        db.prepare("insert into profiles values(?,?,?,0)").run(
          role,
          "Demo " + role,
          role,
        );
    }
    db.exec("commit");
    return db;
  } catch (e) {
    db.exec("rollback");
    db.close();
    throw e;
  }
}
type Value = string | number;
export async function query<T = Record<string, unknown>>(
  sql: string,
  ...values: Value[]
): Promise<T[]> {
  if (demo) {
    local ??= open();
    return local.prepare(sql).all(...values) as T[];
  }
  if (!process.env.DATABASE_URL) throw Error("Database unavailable");
  pool ??= postgres(process.env.DATABASE_URL, {
    prepare: false,
    max: 3,
    ssl: "verify-full",
  });
  let i = 0;
  return (await pool.unsafe(
    sql.replaceAll("?", () => "$" + ++i),
    values,
  )) as unknown as T[];
}
