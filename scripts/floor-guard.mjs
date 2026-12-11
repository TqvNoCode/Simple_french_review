import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TARGET_DIRS = ['src', 'tests', 'e2e'];
const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs']);

const RULES = [
  { name: '@ts-ignore', regex: /@ts-ignore/g, scope: 'all' },
  { name: '@ts-expect-error', regex: /@ts-expect-error/g, scope: 'all' },
  { name: 'eslint-disable', regex: /eslint-disable/g, scope: 'all' },
  { name: 'istanbul ignore', regex: /istanbul\s+ignore/g, scope: 'all' },
  { name: 'Not implemented stub', regex: /throw\s+new\s+Error\(\s*['"]Not implemented['"]\s*\)/g, scope: 'all' },
  { name: 'Empty catch block', regex: /catch\s*(\([^)]*\))?\s*\{\s*\}/g, scope: 'all' },
  { name: 'Skipped or focused test', regex: /\b(it|test|describe)\.(skip|only)\s*\(/g, scope: 'all' },
  { name: 'TODO in src', regex: /\bTODO\b/g, scope: 'src' },
];

function collectFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      results.push(full);
    }
  }
  return results;
}

const violations = [];

for (const relDir of TARGET_DIRS) {
  const dirPath = path.join(ROOT, relDir);
  for (const file of collectFiles(dirPath)) {
    const relPath = path.relative(ROOT, file);
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);

    for (const rule of RULES) {
      if (rule.scope === 'src' && !relPath.startsWith('src' + path.sep)) {
        continue;
      }
      lines.forEach((line, idx) => {
        if (rule.regex.test(line)) {
          violations.push(`${relPath}:${idx + 1} [${rule.name}] ${line.trim()}`);
        }
        rule.regex.lastIndex = 0;
      });
    }
  }
}

if (violations.length > 0) {
  console.error('Floor Guard failed with violations:\n' + violations.join('\n'));
  process.exit(1);
}

console.log('Floor Guard passed: 0 violations.');
