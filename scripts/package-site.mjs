// Puts the built site and the start scripts into data-atlas-site.zip for the GitHub release.
import { cpSync, existsSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";

if (!existsSync("dist/pyodide/offline.json")) throw new Error("run `npm run offline` before building, so the zip works without internet");
cpSync("site-extras", "dist", { recursive: true });
rmSync("data-atlas-site", { recursive: true, force: true });
cpSync("dist", "data-atlas-site", { recursive: true });
rmSync("data-atlas-site.zip", { force: true });
execFileSync("zip", ["-qr", "data-atlas-site.zip", "data-atlas-site"]);
rmSync("data-atlas-site", { recursive: true, force: true });
console.log("data-atlas-site.zip ready");
