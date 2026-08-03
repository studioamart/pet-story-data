#!/usr/bin/env node
/**
 * Rebuilds data/manifest.json from data/pup-tasks.json.
 *
 * - Computes the sha256 of the data file.
 * - Validates the complete Pet Story task contract before publishing.
 * - Uses the dataset's explicit version and refuses changed data without a
 *   version bump. Re-running unchanged data is a no-op.
 * - The app reads manifest.json, compares `version` to what it has cached,
 *   and downloads the new data only when it's higher.
 *
 * Run locally:  node scripts/build-manifest.mjs
 * In CI:        invoked by .github/workflows/update-data.yml
 */

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_PATH = join(ROOT, 'data', 'pup-tasks.json');
const MANIFEST_PATH = join(ROOT, 'data', 'manifest.json');

// Public Pages URL where the app fetches the data from.
const DATA_URL = 'https://studioamart.github.io/pet-story-data/data/pup-tasks.json';
// Bump this only if the JSON shape changes incompatibly. Older app builds
// ignore remote data whose schema is newer than they understand.
const SCHEMA_VERSION = 1;
const BUNDLED_VERSION = 2;
const SPECIES_STAGES = {
  dog: new Set(['puppy', 'adult', 'senior']),
  cat: new Set(['kitten', 'adult', 'senior']),
};
const CARE_CATEGORIES = new Set(['vaccines', 'parasite', 'vet', 'dental', 'grooming']);

function fail(message) {
  console.error(`Refusing to publish: ${message}`);
  process.exit(1);
}

function validateDataset(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail('root must be an object.');
  if (data.schema !== SCHEMA_VERSION) fail(`schema must be ${SCHEMA_VERSION}.`);
  if (!Number.isInteger(data.version) || data.version <= BUNDLED_VERSION) {
    fail(`version must be an integer greater than bundled version ${BUNDLED_VERSION}.`);
  }
  if (!Array.isArray(data.tasks) || data.tasks.length === 0) fail('tasks array is empty.');

  const ids = new Set();
  const represented = new Set();
  for (const [index, task] of data.tasks.entries()) {
    const label = `tasks[${index}]`;
    if (!task || typeof task !== 'object' || Array.isArray(task)) fail(`${label} must be an object.`);
    if (typeof task.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(task.id)) fail(`${label} has an invalid id.`);
    if (ids.has(task.id)) fail(`duplicate task id: ${task.id}.`);
    ids.add(task.id);

    if (typeof task.task !== 'string' || task.task.trim().length === 0) fail(`${task.id} has no task name.`);
    if (!CARE_CATEGORIES.has(task.system)) fail(`${task.id} has invalid category ${task.system}.`);
    if (!Object.prototype.hasOwnProperty.call(SPECIES_STAGES, task.species)) fail(`${task.id} has invalid species ${task.species}.`);
    if (!Number.isInteger(task.monthInterval) || task.monthInterval < 1 || task.monthInterval > 120) {
      fail(`${task.id} has an invalid monthInterval.`);
    }
    if (!Array.isArray(task.appliesTo) || task.appliesTo.length === 0) fail(`${task.id} has no life stages.`);
    if (new Set(task.appliesTo).size !== task.appliesTo.length) fail(`${task.id} repeats a life stage.`);
    for (const stage of task.appliesTo) {
      if (!SPECIES_STAGES[task.species].has(stage)) fail(`${task.id} has invalid ${task.species} stage ${stage}.`);
      represented.add(`${task.species}:${stage}`);
    }

    if (!Array.isArray(task.estimatedCost) || task.estimatedCost.length !== 2) fail(`${task.id} has an invalid cost range.`);
    const [minimumCost, maximumCost] = task.estimatedCost;
    if (!Number.isFinite(minimumCost) || !Number.isFinite(maximumCost)
      || minimumCost < 0 || maximumCost < minimumCost) fail(`${task.id} has an invalid cost range.`);
    if (typeof task.diy !== 'boolean') fail(`${task.id} has an invalid diy value.`);
    if (task.season != null && typeof task.season !== 'string') fail(`${task.id} has an invalid season.`);
    if (typeof task.description !== 'string' || task.description.trim().length === 0) fail(`${task.id} has no description.`);
  }

  const required = ['dog:puppy', 'dog:adult', 'dog:senior', 'cat:kitten', 'cat:adult', 'cat:senior'];
  const missing = required.filter((key) => !represented.has(key));
  if (missing.length) fail(`missing species/life-stage coverage: ${missing.join(', ')}.`);
}

const raw = readFileSync(DATA_PATH);
const sha256 = createHash('sha256').update(raw).digest('hex');

let parsed;
try {
  parsed = JSON.parse(raw.toString('utf8'));
} catch (e) {
  console.error('pup-tasks.json is not valid JSON:', e.message);
  process.exit(1);
}
validateDataset(parsed);
const taskCount = parsed.tasks.length;

let prev = null;
if (existsSync(MANIFEST_PATH)) {
  try { prev = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')); } catch { /* ignore */ }
}

if (prev && prev.sha256 === sha256 && prev.schema === SCHEMA_VERSION
  && prev.version === parsed.version && prev.url === DATA_URL && prev.taskCount === taskCount) {
  console.log(`No change (sha256 matches, version ${prev.version}). Nothing to do.`);
  process.exit(0);
}

if (prev && parsed.version < (prev.version || 0)) {
  fail(`dataset version ${parsed.version} cannot lower manifest version ${prev.version || 0}.`);
}
if (prev && prev.sha256 !== sha256 && parsed.version <= (prev.version || 0)) {
  fail(`changed data must raise version above manifest version ${prev.version || 0}.`);
}

const manifest = {
  schema: SCHEMA_VERSION,
  version: parsed.version,
  url: DATA_URL,
  sha256,
  taskCount,
  generatedAt: new Date().toISOString(),
};

writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Wrote manifest version ${manifest.version} (${taskCount} tasks, sha256 ${sha256.slice(0, 12)}…).`);
