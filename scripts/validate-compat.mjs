#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exitCode = 1;
}

const compat = readJson(resolve(root, "compat/targets.json"));
const cursorMarketplace = readJson(
  resolve(root, ".cursor-plugin/marketplace.json"),
);
const codexMarketplace = readJson(
  resolve(root, ".agents/plugins/marketplace.json"),
);
const claudeMarketplace = readJson(
  resolve(root, ".claude-plugin/marketplace.json"),
);
const cursorEntries = new Map(
  cursorMarketplace.plugins.map((entry) => [entry.name, entry]),
);

function validateTarget(target, marketplace, manifestDirectory) {
  const expected = compat.targets[target];
  const actual = marketplace.plugins.map((entry) => entry.name);

  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    fail(`${target} marketplace order does not match compat/targets.json`);
  }

  for (const name of expected) {
    const cursorEntry = cursorEntries.get(name);
    if (!cursorEntry) {
      fail(`${target} target references unknown plugin: ${name}`);
      continue;
    }

    const manifestPath = resolve(
      root,
      cursorEntry.source,
      manifestDirectory,
      "plugin.json",
    );
    if (!existsSync(manifestPath)) {
      fail(`${name}: missing ${manifestDirectory}/plugin.json`);
      continue;
    }

    const manifest = readJson(manifestPath);
    if (manifest.name !== name) {
      fail(`${name}: ${manifestDirectory} manifest name is ${manifest.name}`);
    }
    if (
      manifest.skills &&
      !existsSync(resolve(root, cursorEntry.source, manifest.skills))
    ) {
      fail(`${name}: missing skills path ${manifest.skills}`);
    }
    if (target === "codex" && !manifest.interface?.defaultPrompt?.length) {
      fail(`${name}: missing Codex interface.defaultPrompt`);
    }
  }
}

validateTarget("codex", codexMarketplace, ".codex-plugin");
validateTarget("claude", claudeMarketplace, ".claude-plugin");

for (const name of Object.keys(compat.excluded)) {
  if (
    compat.targets.codex.includes(name) ||
    compat.targets.claude.includes(name)
  ) {
    fail(
      `${name}: excluded plugin is also published to a compatibility target`,
    );
  }
}

if (!process.exitCode) {
  console.log(
    "Compatibility marketplaces and manifests are internally consistent.",
  );
}
