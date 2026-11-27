import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tsScript = path.join(__dirname, 'build-publication-handout-pdfs.ts');
const tsxBin = path.join(process.cwd(), 'node_modules', '.bin', 'tsx');

execFileSync(tsxBin, [tsScript, ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: process.cwd(),
});
