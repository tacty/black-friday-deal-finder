// DealSleuth — hand-in program for black-friday-deal-finder-01.
// The site itself lives in app/ next to this file: static HTML, CSS and
// ES modules, no build step, no network loads. This program's only job is
// to lay the entry out the way the grader expects it: app/ and
// screenshots/ copied into the output directory, plus a dossier.json that
// the kit's vendored library writes from those two directories.
//
// Run it outside the grader with MAKEFUN_OUTPUT_DIR standing in for
// /output, e.g.:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the site while working on it with `node serve.ts` and open
// http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// The scorer's ceilings, taken from the kit's gate section: the dossier
// text is capped at 160 KiB, at most 4 screenshots of 256 KiB each, and
// app/ stays under 993 entries and 16 MiB. Refusing early here, with a
// plain message, beats failing inside the dossier build.
const LIMITS = {
  dossierTextBytes: 163840,
  maxShots: 4,
  maxShotBytes: 262144,
  maxAppEntries: 993,
  maxAppBytes: 16777216,
};

const here = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function measureTree(root) {
  // Walk a directory and count what it holds: files and their bytes.
  // Symlinks and other special files are refused outright, because the
  // scorer only accepts plain files and directories.
  let entries = 0;
  let bytes = 0;
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      const st = statSync(path);
      entries += 1;
      if (!st.isFile() && !st.isDirectory()) {
        throw new Error(`${path} is not a plain file or directory`);
      }
      if (st.isDirectory()) walk(path);
      else bytes += st.size;
    }
  };
  walk(root);
  return { entries, bytes };
}

function handIn() {
  const appDir = join(here, "app");
  const shotsDir = join(here, "screenshots");
  const appSize = measureTree(appDir);
  if (appSize.entries > LIMITS.maxAppEntries) {
    throw new Error(`app/ has ${appSize.entries} entries, over the ${LIMITS.maxAppEntries} cap`);
  }
  if (appSize.bytes > LIMITS.maxAppBytes) {
    throw new Error(`app/ is ${appSize.bytes} bytes, over the ${LIMITS.maxAppBytes} cap`);
  }
  if (!existsSync(join(appDir, "index.html"))) {
    throw new Error("app/index.html is missing — the site has no entry page");
  }
  if (!existsSync(shotsDir)) throw new Error("screenshots/ is missing");
  const shots = readdirSync(shotsDir).filter((n) => !n.startsWith("."));
  if (shots.length < 3 || shots.length > LIMITS.maxShots) {
    throw new Error(`screenshots/ holds ${shots.length} images, need 3 or 4`);
  }
  for (const shot of shots) {
    const size = statSync(join(shotsDir, shot)).size;
    if (size > LIMITS.maxShotBytes) {
      throw new Error(`screenshots/${shot} is ${size} bytes, over the ${LIMITS.maxShotBytes} cap`);
    }
  }

  mkdirSync(outDir, { recursive: true });
  cpSync(appDir, join(outDir, "app"), { recursive: true });
  mkdirSync(join(outDir, "screenshots"), { recursive: true });
  cpSync(shotsDir, join(outDir, "screenshots"), { recursive: true });

  const dossier = buildDossier(outDir, {
    text_max_bytes: LIMITS.dossierTextBytes,
    screenshots: { max: LIMITS.maxShots, max_bytes: LIMITS.maxShotBytes },
    app_max_files: LIMITS.maxAppEntries,
    app_max_bytes: LIMITS.maxAppBytes,
  });
  writeFileSync(join(outDir, "dossier.json"), dossier);
  const dossierBytes = Buffer.byteLength(dossier, "utf8");
  console.log(`DealSleuth handed in: ${appSize.entries} app entries (${appSize.bytes} bytes), ${shots.length} screenshots, dossier ${dossierBytes} bytes -> ${outDir}`);
}

handIn();
