// Finds, reads and validates a design system's foundry.config.json. Every Foundry command calls loadConfig first,
// so a config error stops the command before it writes anything. No dependencies: the validator below covers the
// part of JSON Schema that schema.json uses.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const CONFIG_FILE = "foundry.config.json";
/** The config formats this Foundry reads. */
export const FORMATS = [1];
export const SCHEMA_FILE = join(dirname(fileURLToPath(import.meta.url)), "schema.json");

/** A config that can't be used: where it is, and every problem found. */
export class ConfigError extends Error {
  constructor(file, problems) {
    super(`${file ?? CONFIG_FILE}: ${problems.join("; ")}`);
    this.file = file;
    this.problems = problems;
  }
}

/** The nearest foundry.config.json at or above a folder, or null. */
export function findConfig(from = process.cwd()) {
  let dir = resolve(from);
  for (;;) {
    const file = join(dir, CONFIG_FILE);
    if (existsSync(file)) return file;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

const typeOf = (value) => (value === null ? "null" : Array.isArray(value) ? "array" : Number.isInteger(value) ? "integer" : typeof value);
const fits = (value, type) => typeOf(value) === type || (type === "number" && typeof value === "number");
const at = (path) => path || "(root)";

/** Every way a value breaks a schema, as "path: problem" lines; empty when it doesn't. */
export function validate(value, schema, root = schema, path = "") {
  if (schema === true || schema === undefined) return [];
  if (schema === false) return [`${at(path)}: not allowed`];
  if (schema.$ref) {
    const target = schema.$ref.replace(/^#\//, "").split("/").reduce((node, key) => node?.[key], root);
    if (!target) return [`${at(path)}: the schema has no ${schema.$ref}`];
    return validate(value, target, root, path);
  }
  const problems = [];
  if (schema.type) {
    const types = [].concat(schema.type);
    if (!types.some((type) => fits(value, type))) return [`${at(path)}: must be ${types.join(" or ")}, not ${typeOf(value)}`];
  }
  if ("const" in schema && value !== schema.const) problems.push(`${at(path)}: must be ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) problems.push(`${at(path)}: must be one of ${schema.enum.map((v) => JSON.stringify(v)).join(", ")}`);
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) problems.push(`${at(path)}: must not be empty`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) problems.push(`${at(path)}: must match ${schema.pattern}`);
  }
  if (typeof value === "number" && schema.minimum !== undefined && value < schema.minimum) problems.push(`${at(path)}: must be at least ${schema.minimum}`);
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) problems.push(`${at(path)}: needs at least ${schema.minItems} item(s)`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) problems.push(`${at(path)}: takes at most ${schema.maxItems} item(s)`);
    if (schema.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length) problems.push(`${at(path)}: has a repeated item`);
    if (schema.items) value.forEach((item, i) => problems.push(...validate(item, schema.items, root, `${path}[${i}]`)));
  }
  if (typeOf(value) === "object") {
    for (const key of schema.required ?? []) if (!(key in value)) problems.push(`${at(path)}: needs "${key}"`);
    for (const [key, child] of Object.entries(value)) {
      const sub = path ? `${path}.${key}` : key;
      if (schema.properties && key in schema.properties) problems.push(...validate(child, schema.properties[key], root, sub));
      else if (schema.additionalProperties === false) problems.push(`${at(path)}: "${key}" isn't a known field`);
      else if (typeof schema.additionalProperties === "object") problems.push(...validate(child, schema.additionalProperties, root, sub));
    }
  }
  if (schema.anyOf && !schema.anyOf.some((option) => validate(value, option, root, path).length === 0)) {
    problems.push(`${at(path)}: matches none of the allowed forms`);
  }
  return problems;
}

/**
 * The design system's config: { file, root, config }. The file is `options.config`, else the FOUNDRY_CONFIG
 * environment variable (set by bin/foundry.mjs for the command it runs), else the nearest foundry.config.json at
 * or above the working folder. `root` is the folder that holds it: every path in the config is relative to it.
 * Throws a ConfigError if there is none, or it isn't valid.
 */
export function loadConfig(options = {}) {
  const file = options.config ? resolve(options.config) : process.env.FOUNDRY_CONFIG || findConfig(options.cwd);
  if (!file) throw new ConfigError(null, [`no ${CONFIG_FILE} here or in any folder above ${resolve(options.cwd ?? process.cwd())}`]);
  if (!existsSync(file)) throw new ConfigError(file, ["the file doesn't exist"]);
  let config;
  try {
    config = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new ConfigError(file, [`isn't valid JSON (${error.message})`]);
  }
  const problems = validate(config, JSON.parse(readFileSync(SCHEMA_FILE, "utf8")));
  if (typeOf(config) === "object" && Number.isInteger(config.format) && !FORMATS.includes(config.format)) {
    problems.unshift(`format ${config.format} isn't one this Foundry reads (${FORMATS.join(", ")})`);
  }
  if (problems.length) throw new ConfigError(file, problems);
  return { file, root: dirname(file), config };
}

/** A path from the config, as an absolute path. */
export const fromRoot = (root, path) => resolve(root, path);
