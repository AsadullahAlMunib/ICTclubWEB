// GitHub Pages currently deploys from the branch root, so the built
// HTML is copied from _site/ back to the repo root after each build.
// Once Pages is switched to GitHub Actions, this step is unnecessary.
import { cpSync, readdirSync } from "node:fs";
for (const entry of readdirSync("_site")) {
  if (entry === "assets" || entry === "data") continue;
  cpSync(`_site/${entry}`, entry, { recursive: true });
}
console.log("built HTML synced to repo root");
