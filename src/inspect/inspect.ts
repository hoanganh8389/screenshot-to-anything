/**
 * inspect: read a folder of screenshots read-only, check every file's real content, hash it, and write a
 * private run folder (manifest, capture profile, coverage). Never writes next to the screenshots, never
 * follows a symbolic link, never stores the absolute path of the user's folder.
 */
import { readFileSync, readdirSync, lstatSync, realpathSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, extname, basename, sep, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { probe, RefusedError, DEFAULT_LIMITS, EXTENSIONS } from '../image/probe.ts';
import type { ImageLimits, ImageType } from '../image/probe.ts';
import { parseNotes } from './notes.ts';
import type { CaptureNotes, CaptureState, DataKind } from './notes.ts';
import { VERSION } from '../version.ts';

export interface ManifestImage { id: string; file: string; sha256: string; bytes: number; type: ImageType; width: number; height: number; derived?: { file: string; sha256: string; redactionConfirmed: boolean } }
export interface Manifest {
  schema: 's2a_manifest@1';
  tool: { name: 'screenshot-to-anything'; version: string };
  run: string;
  source: { folder: string; images: number };
  data: DataKind;
  notes: { file: string; sha256: string } | null;
  images: ManifestImage[];
  refused: Array<{ file: string; code: string; message: string }>;
}
export interface CaptureProfile {
  schema: 's2a_capture_profile@1';
  app: string | null;
  data: DataKind;
  images: Array<{ id: string; file: string; screen: string | null; state: CaptureState | null; role: string | null; note: string | null }>;
  transitions: Array<{ from: string; action: string; to: string; basis: 'capture-note' }>;
  problems: Array<{ line: number; message: string }>;
}
export interface Coverage {
  schema: 's2a_coverage@1';
  basis: 'capture-notes' | 'observations';
  screens: Array<{ screen: string; images: string[]; states: string[]; missing: string[] }>;
  advice: string[];
}
export interface InspectResult { runDir: string; manifest: Manifest; profile: CaptureProfile; coverage: Coverage }
export interface InspectOptions { out?: string; notes?: string; limits?: Partial<ImageLimits> }

const sha256 = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const posix = (p: string) => p.split(sep).join('/');

/** States worth having per kind of screen, so the build has examples of each behaviour. */
const WANTED: Record<string, string[]> = { list: ['list', 'empty'], create: ['create', 'error'], edit: ['edit', 'error'], detail: ['detail', 'after-action'] };

export function coverageOf(images: Array<{ id: string; screen: string | null; state: string | null }>, basis: Coverage['basis']): Coverage {
  const by = new Map<string, { images: string[]; states: Set<string> }>();
  for (const im of images) {
    const k = im.screen ?? `(unnamed ${im.id})`;
    const e = by.get(k) ?? { images: [], states: new Set<string>() };
    e.images.push(im.id); if (im.state) e.states.add(im.state); by.set(k, e);
  }
  const all = new Set(images.map((i) => i.state).filter(Boolean) as string[]);
  const screens = [...by].map(([screen, e]) => {
    const missing = [...new Set([...e.states].flatMap((s) => WANTED[s] ?? []))].filter((s) => !all.has(s) && !e.states.has(s));
    return { screen, images: e.images, states: [...e.states], missing };
  });
  const advice: string[] = [];
  if (!all.has('list')) advice.push('No list screen: capture the main list so the app gets columns, search and filters.');
  if (!all.has('create') && !all.has('edit')) advice.push('No create or edit form: capture one so the app gets the fields people type.');
  if (!all.has('error')) advice.push('No error state: capture a refused save (for example a value out of range) so the rules have an example.');
  if (!all.has('after-action')) advice.push('No before/after pair: capture the screen right after an action (Send, Approve, Post) and write it in the notes.');
  if (!all.has('empty')) advice.push('No empty state: optional, shows what the list says when nothing matches.');
  if (images.length === 1) advice.push('One screenshot is enough for a first draft; more screens and states give the build more to check against.');
  return { schema: 's2a_coverage@1', basis, screens, advice };
}

function collect(root: string, limits: ImageLimits) {
  const files: string[] = [];
  const refused: Manifest['refused'] = [];
  const rootReal = realpathSync(root);
  const walk = (dir: string, depth: number) => {
    for (const name of readdirSync(dir).sort(natural.compare)) {
      if (name.startsWith('.')) continue;
      const p = join(dir, name);
      const rel = posix(relative(root, p));
      if (/[\u0000-\u001f]/.test(name)) { refused.push({ file: rel.replace(/[\u0000-\u001f]/g, '?'), code: 'S2A-PATH', message: 'control character in the file name' }); continue; }
      const st = lstatSync(p);
      if (st.isSymbolicLink()) { refused.push({ file: rel, code: 'S2A-SYMLINK', message: 'symbolic links are not followed' }); continue; }
      if (st.isDirectory()) { if (depth < 3) walk(p, depth + 1); continue; }
      if (!st.isFile()) continue;
      if (!EXTENSIONS[extname(name).toLowerCase()]) continue;
      const real = realpathSync(p);
      if (real !== rootReal && !real.startsWith(rootReal + sep)) { refused.push({ file: rel, code: 'S2A-PATH', message: 'resolves outside the screenshot folder' }); continue; }
      files.push(p);
    }
  };
  walk(root, 0);
  if (files.length > limits.maxFiles) throw new RefusedError('S2A-LIMIT-FILES', `${files.length} images, limit ${limits.maxFiles}`);
  return { files, refused };
}

export function inspect(source: string, opts: InspectOptions = {}): InspectResult {
  const limits = { ...DEFAULT_LIMITS, ...opts.limits };
  const src = resolve(source);
  const isDir = lstatSync(src).isDirectory();
  const root = isDir ? src : resolve(src, '..');
  const { files, refused } = isDir ? collect(root, limits) : { files: [src], refused: [] as Manifest['refused'] };
  if (!isDir && lstatSync(src).isSymbolicLink()) throw new RefusedError('S2A-SYMLINK', 'symbolic links are not followed');

  const images: ManifestImage[] = [];
  for (const f of files) {
    const rel = posix(relative(root, f));
    const bytes = readFileSync(f);
    try {
      const info = probe(bytes, limits);
      const ext = EXTENSIONS[extname(f).toLowerCase()];
      if (ext && ext !== info.type) refused.push({ file: rel, code: 'S2A-IMAGE-EXT', message: `content is ${info.type}, extension says ${ext}: accepted by content` });
      images.push({ id: `IMG-${String(images.length + 1).padStart(3, '0')}`, file: rel, sha256: sha256(bytes), bytes: bytes.length, ...info });
    } catch (e) {
      if (e instanceof RefusedError) refused.push({ file: rel, code: e.code, message: e.message }); else throw e;
    }
  }
  if (!images.length) throw new RefusedError('S2A-NO-IMAGES', 'no PNG, JPEG or WebP screenshot found');

  const notesPath = opts.notes ?? (isDir ? ['capture-notes.md', 'notes.md'].map((n) => join(root, n)).find(existsSync) : undefined);
  let notes: CaptureNotes = { data: 'unknown', rows: [], problems: [] };
  let notesRef: Manifest['notes'] = null;
  if (notesPath) {
    const raw = readFileSync(notesPath);
    notes = parseNotes(raw.toString('utf8'));
    notesRef = { file: basename(notesPath), sha256: sha256(raw) };
  }

  const run = `run-${createHash('sha256').update(images.map((i) => i.sha256).join('') + (notesRef?.sha256 ?? '')).digest('hex').slice(0, 12)}`;
  const outRoot = resolve(opts.out ?? '.screenshot-to-anything');
  const runDir = join(outRoot, run);
  mkdirSync(runDir, { recursive: true });
  if (!existsSync(join(outRoot, '.gitignore'))) writeFileSync(join(outRoot, '.gitignore'), '# private run folders: screenshots, text read from them, answers. Never commit.\n*\n');

  const manifest: Manifest = { schema: 's2a_manifest@1', tool: { name: 'screenshot-to-anything', version: VERSION }, run, source: { folder: basename(root), images: images.length }, data: notes.data, notes: notesRef, images, refused };

  const byFile = new Map(images.map((i) => [i.file, i] as const));
  const find = (f?: string) => (f ? byFile.get(f) ?? images.find((i) => basename(i.file) === f) : undefined);
  const rowOf = new Map(notes.rows.map((r) => [find(r.file)?.id, r] as const));
  for (const r of notes.rows) if (!find(r.file)) notes.problems.push({ line: r.line, message: `${r.file} is in the notes but not among the screenshots` });
  const profile: CaptureProfile = {
    schema: 's2a_capture_profile@1', app: notes.app ?? null, data: notes.data,
    images: images.map((i) => { const r = rowOf.get(i.id); return { id: i.id, file: i.file, screen: r?.screen ?? null, state: r?.state ?? null, role: r?.role ?? null, note: r?.note ?? null }; }),
    transitions: notes.rows.filter((r) => r.action && r.next && find(r.file) && find(r.next)).map((r) => ({ from: find(r.file)!.id, action: r.action!, to: find(r.next)!.id, basis: 'capture-note' as const })),
    problems: notes.problems,
  };
  for (const r of notes.rows) if (r.action && r.next && find(r.file) && !find(r.next)) profile.problems.push({ line: r.line, message: `Next "${r.next}" is not among the screenshots` });
  const coverage = coverageOf(profile.images, 'capture-notes');

  const w = (f: string, v: unknown) => writeFileSync(join(runDir, f), JSON.stringify(v, null, 2) + '\n');
  w('manifest.json', manifest); w('capture-profile.json', profile); w('coverage-report.json', coverage);
  return { runDir, manifest, profile, coverage };
}

/** Re-hash the originals under `source` and compare with the manifest (used by check / spec / verify). */
export function sourceChanges(manifest: Manifest, source: string): string[] {
  const root = resolve(source);
  const out: string[] = [];
  for (const im of manifest.images) {
    const p = resolve(root, im.file);
    if (p !== root && !p.startsWith(root + sep)) { out.push(`${im.file}: path escapes the source folder`); continue; }
    if (!existsSync(p)) { out.push(`${im.file}: missing`); continue; }
    if (lstatSync(p).isSymbolicLink()) { out.push(`${im.file}: is now a symbolic link`); continue; }
    if (sha256(readFileSync(p)) !== im.sha256) out.push(`${im.file}: changed since inspect`);
  }
  return out;
}
