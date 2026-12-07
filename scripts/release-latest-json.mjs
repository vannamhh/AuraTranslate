#!/usr/bin/env node
/**
 * Writes latest.json, the manifest tauri-plugin-updater reads, from the renamed updater
 * packages and the `.sig` files `tauri build` wrote beside them. Every failure exits 1 before
 * any output is written.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const USAGE =
  "usage: release-latest-json.mjs --version <x.y.z> --tag <tag> --repo <owner/name> --out <file> --darwin <app.tar.gz> --windows <msi>";

const SEMVER = /^\d+\.\d+\.\d+$/;

/** @param {string[]} args @returns {{ version: string, tag: string, repo: string, out: string, darwin: string, windows: string }} */
export function parseArgs(args) {
  /** @type {Record<string, string | undefined>} */
  const got = {};
  const flags = [
    "--version",
    "--tag",
    "--repo",
    "--out",
    "--darwin",
    "--windows",
  ];
  for (let i = 0; i < args.length; i++) {
    const flag = args[i] ?? "";
    if (!flags.includes(flag))
      throw new Error(`unknown argument '${flag}'. ${USAGE}`);
    got[flag] = args[++i];
  }
  for (const f of flags) if (!got[f]) throw new Error(`missing ${f}. ${USAGE}`);
  return {
    version: /** @type {string} */ (got["--version"]),
    tag: /** @type {string} */ (got["--tag"]),
    repo: /** @type {string} */ (got["--repo"]),
    out: /** @type {string} */ (got["--out"]),
    darwin: /** @type {string} */ (got["--darwin"]),
    windows: /** @type {string} */ (got["--windows"]),
  };
}

/** @param {string} file */
function readSignature(file) {
  const sigPath = `${file}.sig`;
  if (!existsSync(file) || !statSync(file).isFile())
    throw new Error(`updater package not found: ${file}`);
  if (!existsSync(sigPath) || !statSync(sigPath).isFile())
    throw new Error(`signature not found: ${sigPath}`);
  const signature = readFileSync(sigPath, "utf8").trim();
  if (signature === "") throw new Error(`empty signature: ${sigPath}`);
  return signature;
}

/**
 * @param {{ version: string, tag: string, repo: string, darwin: string, windows: string, pubDate?: string }} opts
 * @returns {object}
 */
export function buildLatestJson({
  version,
  tag,
  repo,
  darwin,
  windows,
  pubDate = new Date().toISOString(),
}) {
  if (!SEMVER.test(version))
    throw new Error(`version must be x.y.z, got '${version}'`);
  if (tag !== `v${version}`)
    throw new Error(`tag '${tag}' does not match version ${version}`);
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo))
    throw new Error(`repo must be owner/name, got '${repo}'`);
  const entry = (/** @type {string} */ file) => ({
    signature: readSignature(file),
    url: `https://github.com/${repo}/releases/download/${tag}/${encodeURIComponent(basename(file))}`,
  });
  const mac = entry(darwin);
  return {
    version,
    pub_date: pubDate,
    platforms: {
      "darwin-x86_64": mac,
      "darwin-aarch64": { ...mac },
      "windows-x86_64": entry(windows),
    },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const manifest = buildLatestJson(opts);
    const out = resolve(opts.out);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`release-latest-json: wrote ${out} for ${opts.tag}`);
  } catch (err) {
    console.error(
      `release-latest-json: ${err instanceof Error ? err.message : err}`,
    );
    process.exit(1);
  }
}
