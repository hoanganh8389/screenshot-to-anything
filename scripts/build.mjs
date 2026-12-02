// Build dist/ for npm / npx: Node refuses to strip types inside node_modules, so the published
// package ships plain JavaScript. Uses Node's own stripTypeScriptTypes: no compiler dependency.
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, rmSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
rmSync(out, { recursive: true, force: true });
const files = ['cli.ts', 'mod.ts'];
const walk = (d) => { for (const n of readdirSync(join(root, d))) { const p = join(d, n); statSync(join(root, p)).isDirectory() ? walk(p) : p.endsWith('.ts') && files.push(p); } };
walk('src');
for (const f of files) {
  const js = stripTypeScriptTypes(readFileSync(join(root, f), 'utf8'), { mode: 'strip' })
    .replace(/(from\s+['"]\.{1,2}\/[^'"]+)\.ts(['"])/g, '$1.js$2')
    .replace(/(import\(\s*['"]\.{1,2}\/[^'"]+)\.ts(['"])/g, '$1.js$2');
  const dest = join(out, f.replace(/\.ts$/, '.js'));
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, js);
}
console.log(`built ${files.length} files into ${relative(root, out)}/`);
// src/schema.ts loads contracts/ relative to src/: ship them next to dist/src/ as well.
import { cpSync } from 'node:fs';
cpSync(join(root, 'contracts'), join(out, 'contracts'), { recursive: true });
console.log('copied contracts/ into dist/');
