/**
 * Small JSON Schema validator for the keywords the contracts use (no dependency):
 * type, const, enum, pattern, required, properties, additionalProperties: false, items, minimum / maximum,
 * and local $ref ("#/…"). Used at runtime on untrusted observation files, and by the tests on every output.
 */
import { readFileSync } from 'node:fs';

export type Schema = Record<string, any>;
const cache = new Map<string, Schema>();

/** Load a schema from contracts/ by file name. */
export function loadSchema(name: string): Schema {
  if (!cache.has(name)) cache.set(name, JSON.parse(readFileSync(new URL(`../contracts/${name}`, import.meta.url), 'utf8')));
  return cache.get(name)!;
}

function walk(root: Schema, v: unknown, s: Schema, path: string, errs: string[]): void {
  if (errs.length > 50) return;
  if (s.$ref) {
    const target = String(s.$ref).replace(/^#\//, '').split('/').reduce((o: any, k: string) => o?.[k], root);
    if (!target) { errs.push(`${path}: unresolved $ref ${s.$ref}`); return; }
    return walk(root, v, target, path, errs);
  }
  if ('const' in s && v !== s.const) errs.push(`${path}: expected ${JSON.stringify(s.const)}`);
  if (s.enum && !s.enum.includes(v)) errs.push(`${path}: ${JSON.stringify(v)} is not one of ${s.enum.join(', ')}`);
  if (s.type) {
    const types = [s.type].flat();
    const t = v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;
    if (!types.some((x: string) => x === t || (x === 'number' && t === 'integer'))) { errs.push(`${path}: ${t} is not ${types.join('|')}`); return; }
  }
  if (typeof v === 'number') {
    if (typeof s.minimum === 'number' && v < s.minimum) errs.push(`${path}: ${v} < ${s.minimum}`);
    if (typeof s.maximum === 'number' && v > s.maximum) errs.push(`${path}: ${v} > ${s.maximum}`);
  }
  if (s.pattern && typeof v === 'string' && !new RegExp(s.pattern, 'u').test(v)) errs.push(`${path}: value does not match ${s.pattern}`);
  if (Array.isArray(v)) {
    if (typeof s.maxItems === 'number' && v.length > s.maxItems) errs.push(`${path}: more than ${s.maxItems} items`);
    if (s.items) v.forEach((x, i) => walk(root, x, s.items, `${path}[${i}]`, errs));
  }
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const o = v as Record<string, unknown>;
    for (const r of s.required ?? []) if (!(r in o)) errs.push(`${path}: missing ${r}`);
    for (const [k, x] of Object.entries(o)) {
      if (s.properties?.[k]) walk(root, x, s.properties[k], `${path}.${k}`, errs);
      else if (s.additionalProperties === false) errs.push(`${path}: unexpected property ${k}`);
      else if (s.additionalProperties && typeof s.additionalProperties === 'object') walk(root, x, s.additionalProperties, `${path}.${k}`, errs);
    }
  }
}

/** Validate a value against a contract; returns the list of problems (empty = valid). */
export function validate(schemaName: string, value: unknown): string[] {
  const root = loadSchema(schemaName);
  const errs: string[] = [];
  walk(root, value, root, '$', errs);
  return errs;
}
