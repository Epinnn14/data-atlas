// The sample tables and their columns, read from data/schema.sql, for the playground's table list.
import SCHEMA from "../../data/schema.sql?raw";

export interface SchemaTable { name: string; columns: { name: string; type: string; note?: string }[] }

export const SCHEMA_TABLES: SchemaTable[] = [...SCHEMA.matchAll(/CREATE TABLE (\w+) \(([\s\S]*?)\n\);/g)].map((m) => ({
  name: m[1],
  columns: m[2].split("\n").map((l) => /^\s+(\w+)\s+(\w+)[^-]*(?:--\s*(.*))?$/.exec(l)).filter((x): x is RegExpExecArray => !!x && x[1] !== "PRIMARY")
    .map((x) => ({ name: x[1], type: x[2], note: x[3]?.trim() })),
}));
