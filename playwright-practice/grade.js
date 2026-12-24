import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';

const cli = createRequire(import.meta.url).resolve('@playwright/test/cli');
const bugs = ['quantity', 'remove', 'discount', 'checkout'];
mkdirSync('.grades', { recursive: true });

function log(message) {
  console.log(message);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${message}\n\n`);
  }
}

function run(variant) {
  const file = `.grades/${variant}.json`;
  rmSync(file, { force: true });
  const result = spawnSync(process.execPath, [cli, 'test', '--reporter=list,./grade-reporter.js'], {
    env: { ...process.env, SHOP_VARIANT: variant, GRADE_FILE: file },
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  const report = JSON.parse(readFileSync(file, 'utf8'));
  const failed = report.tests.some(test => test.status === 'failed');
  if (report.errors.length || !report.tests.length ||
      report.status !== (failed ? 'failed' : 'passed') ||
      result.status !== (failed ? 1 : 0)) {
    throw new Error(`Incomplete or invalid ${variant} run; check the Playwright output.`);
  }
  return report.tests;
}

function grade() {
  const baseline = run('healthy');
  if (baseline.some(test => test.status !== 'passed')) {
    throw new Error('Every healthy-shop test must pass without skips or expected failures.');
  }
  const ids = new Set(baseline.map(test => test.id));
  const caught = [];
  for (const bug of bugs) {
    const tests = run(bug);
    if (tests.length !== ids.size || tests.some(test => !ids.has(test.id) ||
        !(test.status === 'passed' || (test.status === 'failed' && test.assertion)))) {
      throw new Error(`Test selection changed or a non-assertion failure occurred on ${bug}.`);
    }
    if (tests.some(test => test.status === 'failed')) caught.push(bug);
  }
  log(`### Bugs caught: ${caught.length}/${bugs.length}`);
  for (const bug of bugs) log(`- ${bug}: ${caught.includes(bug) ? 'caught' : 'missed'}`);
  if (caught.length !== bugs.length) process.exitCode = 1;
}

try {
  grade();
} catch (error) {
  log(`Not graded: ${error.message}`);
  process.exitCode = 1;
}
