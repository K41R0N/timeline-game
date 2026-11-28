#!/usr/bin/env node
/**
 * npm run eval: the gameplay eval, then a production build served locally for the UX eval. Writes
 * docs/evals/<date>-scorecard.md and compares every metric with evals/baseline.json. Exits non-zero
 * when a gate is missed or a metric regresses past its tolerance.
 *
 *   --gameplay          gameplay eval only (no build, no browser)
 *   --ux                UX eval only
 *   --no-build          reuse the existing .next build
 *   --update-baseline   record metrics that improved or are new (never a regression)
 *   EVAL_ONLY=<text>    UX scenarios whose name contains <text>
 */
import { spawn, spawnSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = new Set(process.argv.slice(2));
const wantGameplay = !args.has('--ux');
const wantUx = !args.has('--gameplay');
const work = mkdtempSync(join(tmpdir(), 'history-links-eval-'));
const artifacts = join(work, 'screenshots');
mkdirSync(artifacts, { recursive: true });

function step(label, command, argv, env = {}) {
  console.log(`\n🚀 ${label}`);
  return spawnSync(command, argv, { stdio: 'inherit', env: { ...process.env, ...env } }).status === 0;
}

function freePort() {
  return new Promise(resolve => {
    const server = createServer();
    server.listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitFor(url, ms = 60000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(`Server did not answer at ${url}`);
}

const readJson = path => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null);

let metrics = [];
let runs = [];
/** Vitest runs that exited non-zero: a failed assertion fails the command even when its results were written. */
const failedSteps = [];

if (wantGameplay) {
  const out = join(work, 'gameplay.json');
  if (!step('Gameplay eval', 'npx', ['vitest', 'run', 'src/lib/evals/gameplay.test.ts'], { EVAL_GAMEPLAY_OUT: out })) failedSteps.push('gameplay eval');
  metrics.push(...(readJson(out) ?? [{ id: 'gameplay.ran', label: 'Gameplay eval produced results', value: 0, gate: { op: '==', target: 1 } }]));
}

if (wantUx) {
  if (!args.has('--no-build') && !step('Production build', 'npm', ['run', 'build'])) {
    console.error('❌ Build failed');
    process.exit(1);
  }
  const port = await freePort();
  const base = `http://localhost:${port}`;
  console.log(`\n🚀 Serving the build at ${base}`);
  const server = spawn('npx', ['next', 'start', '-p', String(port)], { stdio: 'ignore', detached: true });
  try {
    await waitFor(base);
    const out = join(work, 'ux.json');
    const uxPassed = step('UX eval (Playwright, Wikimedia answered from the roster)', 'npx', ['vitest', 'run', '--config', 'vitest.evals.config.ts'], {
      EVAL_BASE_URL: base,
      EVAL_UX_OUT: out,
      EVAL_ARTIFACTS: artifacts,
    });
    if (!uxPassed) failedSteps.push('UX eval');
    const ux = readJson(out);
    metrics.push(...(ux?.metrics ?? [{ id: 'ux.ran', label: 'UX eval produced results', value: 0, gate: { op: '==', target: 1 } }]));
    runs = ux?.runs ?? [];
  } finally {
    process.kill(-server.pid);
  }
}

// --- Compare with the baseline ---------------------------------------------------------------

const baselinePath = 'evals/baseline.json';
const baseline = readJson(baselinePath) ?? { metrics: {} };

function tolerance(metric) {
  if (/seconds|_ms/.test(metric.id)) return Math.max(0.5, Math.abs(metric.value) * 0.3);
  if (metric.value >= 0 && metric.value <= 1 && /share|valid|fit/.test(metric.id)) return 0.02;
  return Math.abs(metric.value) * 0.05;
}

function meetsGate({ value, gate }) {
  if (!gate) return true;
  return gate.op === '<=' ? value <= gate.target : gate.op === '>=' ? value >= gate.target : value === gate.target;
}

const rows = metrics.map(metric => {
  const before = baseline.metrics[metric.id];
  let status = 'pass';
  let note = '';
  if (!meetsGate(metric)) status = 'FAIL';
  if (before && metric.better) {
    const worse = metric.better === 'higher' ? metric.value < before.value - before.tolerance : metric.value > before.value + before.tolerance;
    const better = metric.better === 'higher' ? metric.value > before.value : metric.value < before.value;
    if (worse) {
      status = 'FAIL';
      note = `regressed from ${before.value}`;
    } else if (better) note = `improved from ${before.value}`;
  } else if (!before && metric.better) note = 'new';
  return { metric, status, note, before };
});

// --- Scorecard -------------------------------------------------------------------------------

const date = new Date().toISOString().slice(0, 10);
const commit = execSync('git rev-parse --short HEAD').toString().trim();
const failures = rows.filter(r => r.status === 'FAIL');
const gateText = m => (m.gate ? `${m.gate.op} ${m.gate.target}` : m.better ? `${m.better} is better` : 'reported');

const unique = list => [...new Set(list)];
const audits = runs.flatMap(r => r.audits.map(a => ({ ...a, viewport: r.viewport })));
const detail = (title, items) => (items.length ? [`### ${title}`, '', ...items.slice(0, 25).map(i => `- ${i}`), items.length > 25 ? `- and ${items.length - 25} more` : '', ''] : []);

const lines = [
  `# Eval scorecard, ${date}`,
  '',
  `Commit \`${commit}\`. ${rows.length} metrics, ${failures.length} failing. Produced by \`npm run eval\`; gates and directions are defined in \`src/lib/evals/gameplay.ts\` and \`evals/ux.eval.ts\`, tolerances in \`evals/baseline.json\`.`,
  '',
  '| Metric | Value | Gate or direction | Status |',
  '|---|---|---|---|',
  ...rows.map(({ metric, status, note }) => `| ${metric.label} (\`${metric.id}\`) | ${metric.value} | ${gateText(metric)} | ${status}${note ? `, ${note}` : ''} |`),
  '',
  ...(runs.length ? ['## Findings', ''] : []),
  ...detail(
    'Runs that did not finish',
    runs.filter(r => r.failure).map(r => `${r.viewport}, ${r.name}: ${r.failure.replace(/\n/g, ' ')}`)
  ),
  ...detail('Controls under 24×24 px', unique(audits.flatMap(a => a.small.map(s => `${a.viewport}, ${a.screen}: ${s}`)))),
  ...detail('Text under the size floor', unique(audits.filter(a => a.minText < (a.viewport === 'phone' ? 12 : 14)).map(a => `${a.viewport}, ${a.screen}: ${a.minText}px at ${a.minTextAt}`))),
  ...detail('Text below WCAG AA contrast', unique(audits.flatMap(a => a.contrast.map(c => `${a.viewport}, ${a.screen}: ${c}`)))),
  ...detail('Text cut off', unique(audits.flatMap(a => (a.truncated ?? []).map(t => `${a.viewport}, ${a.screen}: ${t}`)))),
  ...detail('Console errors', unique(runs.flatMap(r => r.errors.map(e => `${r.viewport}, ${r.name}: ${e.slice(0, 160)}`)))),
];
mkdirSync('docs/evals', { recursive: true });
const scorecard = `docs/evals/${date}-scorecard.md`;
writeFileSync(scorecard, lines.filter((line, i, all) => !(line === '' && all[i - 1] === '')).join('\n') + '\n');

if (args.has('--update-baseline')) {
  const next = { ...baseline.metrics };
  for (const { metric, status, before } of rows) {
    if (!metric.better || (before && status === 'FAIL')) continue;
    const improved = !before || (metric.better === 'higher' ? metric.value > before.value : metric.value < before.value);
    if (improved) next[metric.id] = { value: metric.value, better: metric.better, tolerance: Math.round(tolerance(metric) * 1000) / 1000 };
  }
  writeFileSync(baselinePath, JSON.stringify({ updated: date, commit, metrics: next }, null, 2) + '\n');
  console.log(`📊 Baseline updated: ${baselinePath}`);
}

console.log(`\n📊 Scorecard: ${scorecard}`);
if (runs.some(r => r.failure)) console.log(`🔍 Screenshots of failed runs: ${artifacts}`);
for (const { metric, note } of failures) console.log(`❌ ${metric.id} = ${metric.value} (${gateText(metric)}${note ? `, ${note}` : ''})`);
for (const name of failedSteps) console.log(`❌ The ${name} run failed; see its output above`);
console.log(failures.length || failedSteps.length ? `\n❌ ${failures.length} failing metrics, ${failedSteps.length} failed runs` : '\n✅ Every metric passes');
process.exit(failures.length || failedSteps.length ? 1 : 0);
