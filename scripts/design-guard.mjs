import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const EXTENSIONS = new Set(['.ts', '.tsx', '.css']);

const PATTERNS = [
  { name: 'backdrop-blur', regex: /backdrop-blur/g },
  { name: 'bg-gradient-', regex: /bg-gradient-/g },
  { name: 'linear-gradient', regex: /linear-gradient/g },
  { name: 'radial-gradient', regex: /radial-gradient/g },
  { name: 'conic-gradient', regex: /conic-gradient/g },
  { name: 'purple/violet/fuchsia bg', regex: /bg-(purple|violet|fuchsia)-/g },
  { name: 'dark slate/zinc-900 bg', regex: /bg-(slate|zinc)-9\d\d/g },
  { name: 'glow box-shadow', regex: /box-shadow\s*:[^;]*\d+px\s+\d+px\s+[2-9]\dpx/g },
];

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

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

for (const file of collectFiles(SRC_DIR)) {
  const relPath = path.relative(ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);

  lines.forEach((line, idx) => {
    for (const pattern of PATTERNS) {
      if (pattern.regex.test(line)) {
        violations.push(`${relPath}:${idx + 1} [Anti-AI-Slop: ${pattern.name}] ${line.trim()}`);
      }
      pattern.regex.lastIndex = 0;
    }

    if (relPath.startsWith(path.join('src', 'components')) && EMOJI_REGEX.test(line)) {
      violations.push(`${relPath}:${idx + 1} [Anti-AI-Slop: Emoji in component] ${line.trim()}`);
    }
  });
}

if (violations.length > 0) {
  console.error('Design Guard failed with violations:\n' + violations.join('\n'));
  process.exit(1);
}

console.log('Design Guard passed: 0 violations.');
