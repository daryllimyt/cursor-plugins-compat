#!/usr/bin/env node

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  rmdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function removeGeneratedManifest(path) {
  rmSync(path, { force: true });
  try {
    rmdirSync(dirname(path));
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "ENOTEMPTY") throw error;
  }
}

function pick(source, keys) {
  return Object.fromEntries(
    keys
      .filter((key) => source[key] !== undefined)
      .map((key) => [key, source[key]]),
  );
}

function normalizedAssetPath(pluginDir, assetPath) {
  if (!assetPath) return undefined;
  const normalized = assetPath.startsWith("./") ? assetPath : `./${assetPath}`;
  return existsSync(resolve(pluginDir, normalized)) ? normalized : undefined;
}

function filesUnder(directory, extension) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return filesUnder(path, extension);
    return entry.name.endsWith(extension) ? [path] : [];
  });
}

function claudeManifest(cursorManifest, pluginDir, repository) {
  const agents = cursorManifest.agents
    ? filesUnder(resolve(pluginDir, cursorManifest.agents), ".md")
        .map((path) => `./${relative(pluginDir, path).split(sep).join("/")}`)
        .sort()
    : undefined;

  return {
    ...pick(cursorManifest, [
      "name",
      "displayName",
      "version",
      "description",
      "author",
      "homepage",
      "license",
      "keywords",
      "skills",
    ]),
    repository,
    ...(agents?.length ? { agents } : {}),
  };
}

function codexManifest(cursorManifest, pluginDir, repository, defaultPrompts) {
  const displayName = cursorManifest.displayName ?? cursorManifest.name;
  const icon = normalizedAssetPath(pluginDir, cursorManifest.logo);
  const website = cursorManifest.homepage ?? repository;

  const manifest = {
    ...pick(cursorManifest, [
      "name",
      "version",
      "description",
      "author",
      "homepage",
      "license",
      "keywords",
      "skills",
    ]),
    repository,
    interface: {
      displayName,
      shortDescription: cursorManifest.description,
      longDescription: cursorManifest.description,
      developerName: cursorManifest.author?.name ?? "Cursor",
      category: "Developer Tools",
      capabilities: ["Instructions"],
      websiteURL: website,
      defaultPrompt: defaultPrompts,
      ...(icon ? { composerIcon: icon, logo: icon } : {}),
    },
  };

  if (manifest.author && !manifest.author.url) {
    manifest.author = { ...manifest.author, url: repository };
  }

  return manifest;
}

const cursorMarketplace = readJson(
  resolve(root, ".cursor-plugin/marketplace.json"),
);
const compat = readJson(resolve(root, "compat/targets.json"));
const cursorEntries = new Map(
  cursorMarketplace.plugins.map((entry) => [entry.name, entry]),
);

for (const target of ["codex", "claude"]) {
  for (const name of compat.targets[target]) {
    if (!cursorEntries.has(name)) {
      throw new Error(`${target} target references unknown plugin: ${name}`);
    }
  }
}

for (const entry of cursorMarketplace.plugins) {
  const pluginDir = resolve(root, entry.source);
  const cursorManifest = readJson(
    resolve(pluginDir, ".cursor-plugin/plugin.json"),
  );
  const codexPath = resolve(pluginDir, ".codex-plugin/plugin.json");
  const claudePath = resolve(pluginDir, ".claude-plugin/plugin.json");

  if (compat.targets.codex.includes(entry.name)) {
    writeJson(
      codexPath,
      codexManifest(
        cursorManifest,
        pluginDir,
        compat.marketplace.repository,
        compat.defaultPrompts[entry.name],
      ),
    );
  } else {
    removeGeneratedManifest(codexPath);
  }

  if (compat.targets.claude.includes(entry.name)) {
    writeJson(
      claudePath,
      claudeManifest(cursorManifest, pluginDir, compat.marketplace.repository),
    );
  } else {
    removeGeneratedManifest(claudePath);
  }
}

const codexMarketplace = {
  name: compat.marketplace.name,
  interface: { displayName: compat.marketplace.displayName },
  plugins: compat.targets.codex.map((name) => ({
    name,
    source: { source: "local", path: `./${cursorEntries.get(name).source}` },
    policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
    category: "Developer Tools",
  })),
};

const claudeMarketplace = {
  name: compat.marketplace.name,
  owner: cursorMarketplace.owner,
  metadata: {
    description:
      "Cursor plugins packaged for compatible Claude Code workflows.",
  },
  plugins: compat.targets.claude.map((name) => {
    const entry = cursorEntries.get(name);
    const cursorManifest = readJson(
      resolve(root, entry.source, ".cursor-plugin/plugin.json"),
    );
    return {
      name,
      source: `./${entry.source}`,
      description: entry.description,
      ...(cursorManifest.category ? { category: cursorManifest.category } : {}),
      ...(cursorManifest.tags ? { tags: cursorManifest.tags } : {}),
    };
  }),
};

writeJson(resolve(root, ".agents/plugins/marketplace.json"), codexMarketplace);
writeJson(resolve(root, ".claude-plugin/marketplace.json"), claudeMarketplace);

console.log(
  `Generated ${compat.targets.codex.length} Codex and ${compat.targets.claude.length} Claude Code plugin manifests.`,
);
