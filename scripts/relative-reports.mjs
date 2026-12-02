// Make the file paths inside JUnit reports relative to the app folder before sharing or committing them:
// a report should not carry the absolute path (user name, drive) of the machine that ran the tests.
//   node scripts/relative-reports.mjs examples/quotation/app/.reports/node.xml [more.xml …]
import { readFileSync, writeFileSync } from 'node:fs';

for (const file of process.argv.slice(2)) {
  const xml = readFileSync(file, 'utf8');
  const out = xml.replace(/file="([^"]*)"/g, (_m, p) => {
    const unix = p.replace(/\\/g, '/');
    const at = unix.search(/\/(test|tests|src)\//);
    return `file="${at >= 0 ? unix.slice(at + 1) : unix.split('/').pop()}"`;
  });
  writeFileSync(file, out);
  console.log(`${file}: ${xml === out ? 'unchanged' : 'paths made relative'}`);
}
