import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const envPath = ".env.local";
const envFile = readFileSync(envPath, "utf8");
for (const line of envFile.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
  if (match && !process.env[match[1]]) {
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are required in .env.local");
}

const supabase = createClient(url, key);
const results = {};

for (const table of ["categories", "products"]) {
  const { error, count } = await supabase.from(table).select("id", { count: "exact", head: true });
  if (error) {
    throw new Error(`${table}: ${error.message}`);
  }
  results[table] = count ?? 0;
}

console.log(JSON.stringify({ connected: true, tables: results }));
