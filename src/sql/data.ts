// Where the sample CSV files are served from, by file name ("orders.csv"). Both DuckDB and Python
// load them from here on first use.
const urls = import.meta.glob("../../data/*.csv", { query: "?url", import: "default", eager: true }) as Record<string, string>;
export const DATA_URLS: Record<string, string> = Object.fromEntries(Object.entries(urls).map(([k, v]) => [k.split("/").pop()!, v]));
