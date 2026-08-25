/**
 * Relanza un proceso Node/Next si se cae (exit != 0 o señal inesperada).
 *
 * Uso:
 *   node scripts/keep-alive.mjs
 *   node scripts/keep-alive.mjs -- next start
 *   node scripts/keep-alive.mjs --cwd ai-development-radar -- next dev
 *
 * Ctrl+C / SIGTERM detienen el supervisor y el hijo. No relanza en parada limpia.
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..");
const MIN_DELAY_MS = Number(process.env.RADAR_KEEP_ALIVE_DELAY_MS) || 2_000;
const MAX_DELAY_MS = Number(process.env.RADAR_KEEP_ALIVE_MAX_DELAY_MS) || 30_000;
const STABLE_MS = Number(process.env.RADAR_KEEP_ALIVE_STABLE_MS) || 30_000;

function parseArgs(argv) {
  let cwd;
  const rest = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--") {
      rest.push(...argv.slice(i + 1));
      break;
    }
    if (arg === "--cwd") {
      cwd = argv[i + 1];
      i += 1;
      continue;
    }
    rest.push(arg);
  }
  return { cwd, command: rest };
}

function defaultCwd() {
  if (existsSync(path.join(process.cwd(), "next.config.ts"))) {
    return process.cwd();
  }
  return path.join(repoRoot, "ai-development-radar");
}

function resolveNextBin(cwd) {
  const bin = path.join(cwd, "node_modules", "next", "dist", "bin", "next");
  if (!existsSync(bin)) {
    throw new Error(
      `No encuentro Next.js en ${cwd}. Ejecuta npm install en ai-development-radar.`,
    );
  }
  return bin;
}

function resolveSpawn(cwd, command) {
  const tokens = command.length > 0 ? command : ["next", "start"];
  if (tokens[0] === "next") {
    return {
      file: process.execPath,
      args: [resolveNextBin(cwd), ...tokens.slice(1)],
      shell: false,
    };
  }
  return {
    file: tokens[0],
    args: tokens.slice(1),
    shell: process.platform === "win32",
  };
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function timestamp() {
  return new Date().toISOString().replace("T", " ").slice(0, 19);
}

function log(message) {
  console.log(`[keep-alive ${timestamp()}] ${message}`);
}

const parsed = parseArgs(process.argv.slice(2));
const cwd = path.resolve(parsed.cwd ? parsed.cwd : defaultCwd());
const { file, args, shell } = resolveSpawn(cwd, parsed.command);

let child = null;
let stopping = false;
let delayMs = MIN_DELAY_MS;
let run = 0;

function stop(signal = "SIGTERM") {
  if (stopping) return;
  stopping = true;
  log(`parada (${signal})`);
  if (child && !child.killed) {
    child.kill(signal);
  }
}

process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));

function waitForChild(proc) {
  return new Promise((resolve) => {
    proc.once("exit", (code, signal) => resolve({ code, signal }));
    proc.once("error", (error) => resolve({ code: 1, signal: null, error }));
  });
}

async function main() {
  log(`supervisor en ${cwd}`);
  log(`${file} ${args.join(" ")}`);

  while (!stopping) {
    run += 1;
    const startedAt = Date.now();
    child = spawn(file, args, {
      cwd,
      env: process.env,
      stdio: "inherit",
      shell,
      windowsHide: true,
    });

    const { code, signal, error } = await waitForChild(child);
    child = null;

    if (stopping) {
      process.exit(code ?? 0);
    }

    const livedMs = Date.now() - startedAt;
    const reason = error
      ? error.message
      : signal
        ? `señal ${signal}`
        : `código ${code ?? "desconocido"}`;

    if (livedMs >= STABLE_MS) {
      delayMs = MIN_DELAY_MS;
    } else {
      delayMs = Math.min(MAX_DELAY_MS, delayMs * 2);
    }

    log(`caída #${run} tras ${Math.round(livedMs / 1000)}s (${reason}). Relanzo en ${delayMs}ms`);
    await sleep(delayMs);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
