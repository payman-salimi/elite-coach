// Bundles the coach-elite plugin's skills, references and agent briefs into guides.json,
// which the built server reads. Run from server/: npm run guides
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGuidesFromPlugin, guidesToJson } from "../src/guides.ts";

const here = dirname(fileURLToPath(import.meta.url));
const plugin = join(here, "..", "..", "plugins", "coach-elite");
const guides = loadGuidesFromPlugin(plugin);
const out = join(here, "..", "guides.json");
writeFileSync(out, guidesToJson(guides));
console.log(`${guides.size} guide topics -> ${out}`);
