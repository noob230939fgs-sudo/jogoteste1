import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const wwwDir = resolve(rootDir, 'www');

rmSync(wwwDir, { recursive: true, force: true });
mkdirSync(resolve(wwwDir, 'src', 'database'), { recursive: true });

cpSync(resolve(rootDir, 'index.html'), resolve(wwwDir, 'index.html'));
cpSync(resolve(rootDir, 'app.js'), resolve(wwwDir, 'app.js'));
cpSync(
  resolve(rootDir, 'src', 'database', 'DefaultQuestions.js'),
  resolve(wwwDir, 'src', 'database', 'DefaultQuestions.js')
);

console.log('Prepared web assets in www/');
