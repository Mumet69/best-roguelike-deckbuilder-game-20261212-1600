// main.ts — hands The Ninth Tide in: copies game/ and screenshots/ from
// this repository into the output directory and writes dossier.json with
// the kit's buildDossier. Node 22, standard library only, deterministic:
// previous outputs are cleared first and files copy in sorted order.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

function copyTreeIntoOutput(name: string): void {
  const source = join(repoDir, name);
  const destination = join(outputDir, name);
  rmSync(destination, { recursive: true, force: true });
  cpSync(source, destination, { recursive: true });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTreeIntoOutput("game");
  copyTreeIntoOutput("screenshots");
  const dossierPath = join(outputDir, "dossier.json");
  if (existsSync(dossierPath)) rmSync(dossierPath, { force: true });
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(dossierPath, dossier);
}

main();
