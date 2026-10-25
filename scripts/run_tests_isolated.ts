/**
 * Runs the full test suite against a temporary copy of ./data so tests that
 * write to the database never modify data/cbe_database.json in the repo.
 */
import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jifuno-test-data-'));
fs.cpSync(path.join(process.cwd(), 'data'), tmp, { recursive: true });

const result = spawnSync('npm', ['run', 'test:all'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, JIFUNO_DATA_DIR: tmp },
});

fs.rmSync(tmp, { recursive: true, force: true });
process.exit(result.status ?? 1);
