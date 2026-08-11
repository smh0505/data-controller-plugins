import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const MAPPINGS_DIR = "mappings";
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const DIRECTION_KEYS = [
  "dpadUp",
  "dpadDown",
  "dpadLeft",
  "dpadRight",
  "buttonConfirm",
  "buttonCancel",
];

let ok = true;
function fail(msg) {
  console.error(`x ${msg}`);
  ok = false;
}

function isValidBinding(value) {
  if (value === null) return true;
  if (typeof value !== "object" || Array.isArray(value)) return false;
  if (value.kind === "button") return typeof value.index === "number";
  if (value.kind === "axis") {
    return typeof value.axis === "number" && (value.sign === 1 || value.sign === -1);
  }
  return false;
}

for (const dir of readdirSync(MAPPINGS_DIR)) {
  const before = ok;
  const manifestPath = join(MAPPINGS_DIR, dir, "manifest.json");
  if (!existsSync(manifestPath)) {
    fail(`${dir}: missing manifest.json`);
    continue;
  }

  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
  } catch (e) {
    fail(`${dir}: invalid JSON (${e.message})`);
    continue;
  }

  if (!ID_RE.test(dir)) fail(`${dir}: folder name must be lowercase kebab-case`);
  if (manifest.id !== dir) fail(`${dir}: manifest id "${manifest.id}" must match folder name`);
  if (typeof manifest.name !== "string" || !manifest.name.trim()) fail(`${dir}: missing name`);
  if (typeof manifest.version !== "string" || !manifest.version.trim()) {
    fail(`${dir}: missing version`);
  }
  if (manifest.kind !== "controller") {
    fail(`${dir}: kind must be "controller" (matches source plugin manifests' own kind field, so Concourse's install-by-URL flow can tell plugin kinds apart)`);
  }

  const mapping = manifest.mapping;
  if (typeof mapping !== "object" || mapping === null || Array.isArray(mapping)) {
    fail(`${dir}: mapping must be an object`);
  } else {
    for (const key of DIRECTION_KEYS) {
      if (!(key in mapping)) {
        fail(`${dir}: mapping is missing "${key}"`);
      } else if (!isValidBinding(mapping[key])) {
        fail(`${dir}: mapping["${key}"] must be null or a {kind:"button",index} / {kind:"axis",axis,sign} binding`);
      }
    }
    for (const key of ["axisThreshold", "repeatDelayMs", "repeatIntervalMs"]) {
      if (key in mapping && typeof mapping[key] !== "number") {
        fail(`${dir}: mapping["${key}"] must be a number if present`);
      }
    }
  }

  if (manifest.hasSticks !== undefined && typeof manifest.hasSticks !== "boolean") {
    fail(`${dir}: hasSticks must be a boolean if present`);
  }

  if (ok === before) console.log(`ok ${dir}`);
}

if (!ok) {
  console.error("\nController mapping validation failed.");
  process.exit(1);
}
console.log("\nAll controller mappings valid.");
