/**
 * Cross-platform runner executing Python compile-check (`py_compile`) and
 * curriculum unit tests (`tests/curriculum/test_*.py`) inside `npm test` / PR CI.
 */
import { spawnSync } from 'node:child_process';

function resolvePythonBin(): string {
  for (const candidate of ['python3', 'python']) {
    const res = spawnSync(candidate, ['--version'], { encoding: 'utf8' });
    if (res.status === 0) return candidate;
  }
  throw new Error('Neither python3 nor python was found on PATH');
}

const py = resolvePythonBin();

const compileRes = spawnSync(
  py,
  [
    '-m',
    'py_compile',
    'scripts/curriculum/__init__.py',
    'scripts/curriculum/validate_grades_3_6.py',
    'scripts/curriculum/ingest_kicd_pdfs.py',
    'tests/curriculum/__init__.py',
    'tests/curriculum/test_validate_grades_3_6.py',
    'tests/curriculum/test_ingest_kicd_pdfs.py'
  ],
  { stdio: 'inherit' }
);
if (compileRes.status !== 0) {
  process.exit(compileRes.status ?? 1);
}

const testRes = spawnSync(
  py,
  ['-m', 'unittest', 'discover', '-s', 'tests/curriculum', '-t', '.', '-p', 'test_*.py', '-v'],
  { stdio: 'inherit' }
);
if (testRes.status !== 0) {
  process.exit(testRes.status ?? 1);
}
