/**
 * The UX eval: scripted players finish every style on a production build, as today's daily and as a
 * challenge link, at a phone size and at a 1280×720 stream capture. Each screen is audited for
 * overflow, tap targets, text size, contrast, the rule on the first screen and the primary action in
 * view; the share text, challenge fidelity and preview images are checked too. Wikimedia is answered
 * from the roster, so nothing leaves the machine. Run through `npm run eval` (evals/run.mjs).
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import hardJson from '../src/lib/data/daily-schedule.json';
import easyJson from '../src/lib/data/daily-easy.json';
import mediumJson from '../src/lib/data/daily-medium.json';
import rosterFile from '../src/lib/data/roster.json';
import { parseSchedule, publishedPuzzle, todaysNumber, type PuzzlePerson, type ScheduleFile } from '../src/lib/data/dailySchedule';
import { fromRosterRow, type RosterFile, type RosterPerson } from '../src/lib/data/roster';
import { parseStyleSchedule, publishedStylePuzzle, type StyleScheduleFile } from '../src/lib/data/styleSchedule';
import { median, share, type Metric } from '../src/lib/evals/metrics';
import type { HistoricalFigure } from '../src/lib/types/HistoricalFigure';
import { encodeChallenge } from '../src/lib/utils/challenge';
import { buildStylePuzzle, type ChainStyle } from '../src/lib/utils/chainPuzzle';
import { utcDateKey } from '../src/lib/utils/daily';
import { pickTargets } from '../src/lib/utils/difficulty';
import type { SlotOutcome } from '../src/lib/utils/dailyProgress';
import type { Difficulty } from '../src/lib/utils/GameLogic';
import { computePar } from '../src/lib/utils/par';
import { seededRandom } from '../src/lib/utils/random';
import { challengeUrl, dailyUrl, hardLinks, shareText, type ShareScore } from '../src/lib/utils/share';
import { finalChain } from '../src/lib/utils/style';
import { createWikimediaStub } from './wikimediaStub';

/* eslint-disable @typescript-eslint/no-explicit-any -- Playwright is loaded untyped from the preinstalled copy */
// The preinstalled Playwright is resolved the way Node resolves it, not through Vite.
function loadPlaywright() {
  try {
    return createRequire(import.meta.url)('playwright');
  } catch {
    throw new Error('The UX eval needs Playwright and Chromium: npm install --no-save playwright && npx playwright install chromium');
  }
}
const { chromium, devices } = loadPlaywright();

const BASE = process.env.EVAL_BASE_URL ?? 'http://localhost:3000';
const roster: RosterPerson[] = (rosterFile as unknown as RosterFile).people.map(fromRosterRow);
const respond = createWikimediaStub(roster);

type ViewportName = 'phone' | 'stream';
const VIEWPORTS: Record<ViewportName, Record<string, unknown>> = {
  phone: { ...devices['iPhone 13'] },
  stream: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
};
/** Smallest readable text per viewport: a phone held close, and a 720p capture scaled into a stream layout. */
const MIN_TEXT: Record<ViewportName, number> = { phone: 12, stream: 14 };

const RULE: Record<Difficulty, string> = {
  easy: 'Tap a card, then a slot. Each life must overlap the next.',
  medium: 'Name the hidden people. Each box is a letter.',
  hard: 'Play people alive at the same time to link the gold cards.',
};
/** Each round's main control at the start, found by element and, for buttons, exact label. */
interface Control {
  css: string;
  text?: string;
}
const PRIMARY: Record<Difficulty, Control> = {
  easy: { css: 'button', text: 'Check' },
  medium: { css: 'input[aria-label="Person to place"]' },
  hard: { css: 'input[aria-label="Person to place"]' },
};

function control(page: any, { css, text }: Control) {
  const all = page.locator(css);
  return (text ? all.filter({ hasText: new RegExp(`^${text}$`) }) : all).first();
}

interface Audit {
  screen: string;
  overflow: number;
  interactive: number;
  large: number;
  small: string[];
  minText: number;
  minTextAt: string;
  contrast: string[];
  ruleVisible: boolean | null;
  primaryVisible: boolean | null;
  /** Text cut off with an ellipsis, such as a header label squeezed by the plates beside it. */
  truncated: string[];
}

/** Runs in the page: everything the eval measures about the screen as it stands. */
function auditScreen({ rule, primary }: { rule: string | null; primary: { css: string; text?: string } | null }) {
  const parse = (value: string): number[][] => {
    const found = value.match(/rgba?\([^)]*\)/g) ?? [];
    return found.map(c => c.replace(/rgba?\(|\)/g, '').split(/[\s,/]+/).filter(Boolean).map(Number)).map(([r, g, b, a = 1]) => [r, g, b, a]);
  };
  const luminance = ([r, g, b]: number[]) => {
    const f = (v: number) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const blend = (fg: number[], bg: number[]) => [0, 1, 2].map(i => fg[i] * fg[3] + bg[i] * (1 - fg[3])).concat(1);
  const ratio = (a: number[], b: number[]) => {
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const shown = (el: Element) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const describe = (el: Element) => `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 40)}"`;
  const backgrounds = (el: Element): number[][] => {
    for (let node: Element | null = el; node; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (s.backgroundImage !== 'none' && s.backgroundImage.includes('gradient')) {
        const stops = parse(s.backgroundImage).filter(c => c[3] > 0.5);
        if (stops.length) return stops;
      }
      const color = parse(s.backgroundColor)[0];
      if (color && color[3] >= 0.5) return [color];
    }
    return [[255, 255, 255, 1]];
  };

  const overflow = Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth);

  const controls = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button]')].filter(shown);
  const small: string[] = [];
  let large = 0;
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    const inline = el.tagName === 'A' && (el.parentElement?.textContent ?? '').trim().length > (el.textContent ?? '').trim().length;
    if (Math.min(r.width, r.height) >= 44) large++;
    if (!inline && (r.width < 24 || r.height < 24)) small.push(`${describe(el)} ${Math.round(r.width)}×${Math.round(r.height)}`);
  }

  let minText = Infinity;
  let minTextAt = '';
  const contrast: string[] = [];
  const texts = [...document.querySelectorAll('body *')].filter(
    el => [...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim().length > 0) && shown(el) && !el.closest('[disabled],[aria-disabled="true"]')
  );
  for (const el of texts) {
    const s = getComputedStyle(el);
    const size = parseFloat(s.fontSize);
    if (size < minText) {
      minText = size;
      minTextAt = describe(el);
    }
    const fg = parse(s.color)[0];
    if (!fg) continue;
    const bold = Number(s.fontWeight) >= 700;
    const needed = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    const worst = Math.min(...backgrounds(el).map(bg => ratio(blend(fg, bg), bg)));
    if (worst < needed) contrast.push(`${describe(el)} ${worst.toFixed(2)}:1`);
  }

  const inView = (el: Element | null) => {
    if (!el || !shown(el)) return false;
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
  };
  const truncated = texts
    .filter(el => getComputedStyle(el).textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1)
    .map(el => `${describe(el)} shows ${Math.round((el.clientWidth / el.scrollWidth) * 100)}%`);
  const ruleEl = rule ? [...document.querySelectorAll('p')].find(p => (p.textContent ?? '').trim() === rule) ?? null : null;
  return {
    overflow,
    interactive: controls.length,
    large,
    small,
    minText: Number.isFinite(minText) ? minText : 0,
    minTextAt,
    contrast,
    ruleVisible: rule ? inView(ruleEl) : null,
    truncated,
    primaryVisible: primary ? inView([...document.querySelectorAll(primary.css)].find(el => !primary.text || (el.textContent ?? '').trim() === primary.text) ?? null) : null,
  };
}

interface Run {
  /** A scripted round (as opposed to a screen that is only audited), known before play starts. */
  scripted: boolean;
  name: string;
  viewport: ViewportName;
  style: Difficulty;
  completed: boolean;
  ms: number;
  taps: number;
  minTaps: number;
  shareOk: boolean | null;
  fidelityOk: boolean | null;
  errors: string[];
  audits: Audit[];
  failure?: string;
}

async function openPage(browser: any, viewport: ViewportName) {
  const context = await browser.newContext({ ...VIEWPORTS[viewport] });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  // Headless Chromium has no share sheet; make sure Share takes the clipboard path everywhere.
  await context.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }));
  await context.route(/^https:\/\/(en\.wikipedia\.org|www\.wikidata\.org|upload\.wikimedia\.org)\//, async (route: any) => {
    const answer = respond(route.request().url());
    if (answer) await route.fulfill({ status: answer.status, contentType: 'application/json', body: answer.body });
    else await route.abort();
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('console', (m: any) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e: Error) => errors.push(String(e)));
  return { context, page, errors };
}

/** Closes How to play if it opened by itself on a first visit. */
async function closeRules(page: any) {
  const dialog = page.locator('[aria-labelledby="how-to-play-title"]');
  if (await dialog.isVisible().catch(() => false)) {
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden', timeout: 3000 });
  }
}

async function audit(page: any, screen: string, rule: string | null, primary: Control | null): Promise<Audit> {
  await page.waitForTimeout(700);
  return { screen, ...(await page.evaluate(auditScreen, { rule, primary })) };
}

async function submitName(page: any, name: string) {
  const input = page.locator('input[aria-label="Person to place"]');
  await page.waitForFunction(() => !(document.querySelector('input[aria-label="Person to place"]') as HTMLInputElement | null)?.disabled);
  await input.fill(name);
  await input.press('Enter');
}

function escape(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function playEasy(page: any, chain: PuzzlePerson[]): Promise<number> {
  let taps = 0;
  for (const [i, person] of chain.entries()) {
    await page.locator('ul[aria-label="Your hand"] button').filter({ has: page.locator('span', { hasText: new RegExp(`^${escape(person.name)}$`) }) }).click();
    await page.getByRole('button', { name: `Slot ${i + 1}, empty, place the selected card here` }).click();
    taps += 2;
  }
  await control(page, PRIMARY.easy).click();
  return taps + 1;
}

async function playMedium(page: any, chain: PuzzlePerson[], wrong: string): Promise<number> {
  await submitName(page, wrong);
  await page.locator('[role=status]').first().waitFor({ timeout: 10000 });
  for (const [i, person] of chain.entries()) {
    await submitName(page, person.name);
    await page.locator(`[aria-label^="Person ${i + 1}: ${person.name},"]`).waitFor({ timeout: 10000 });
  }
  return chain.length + 1;
}

async function playHard(page: any, chain: PuzzlePerson[]): Promise<number> {
  for (const person of chain) {
    await submitName(page, person.name);
    await page.getByText(person.name, { exact: true }).first().waitFor({ timeout: 15000 });
  }
  // The winning placement's reveal holds the end screen until it is dismissed or times out.
  const seeResult = page.getByRole('button', { name: 'See your result' });
  if (await seeResult.isVisible().catch(() => false)) await seeResult.click();
  return chain.length;
}

function figure(p: PuzzlePerson): HistoricalFigure {
  return { ...p, shortDescription: '', imageUrl: '', contemporaries: [] };
}

interface Scenario {
  name: string;
  style: Difficulty;
  path: string;
  /** People in the order the player places them. */
  chain: PuzzlePerson[];
  targets: [PuzzlePerson, PuzzlePerson];
  /** What the shared text should be, given the page's origin. */
  expectedShare: string;
  /** Easy: every card dealt, to check the challenge dealt the same hand. */
  hand?: string[];
  wrong?: string;
}

function hardShare(targets: [PuzzlePerson, PuzzlePerson], chain: PuzzlePerson[], url: (score: number) => string, daily: number | null): string {
  const final = finalChain(figure(targets[0]), figure(targets[1]), [targets[0], ...chain, targets[1]].map(figure))!;
  const longBridges = final.badges.filter(badge => badge.kind === 'longBridge').length;
  const score: ShareScore = { style: 'hard', strokes: chain.length, par: chain.length, links: hardLinks(final.chain, final.badges), longBridges, wildCards: 0 };
  return shareText({ score, daily, targets: [targets[0].name, targets[1].name], url: url(chain.length) });
}

function chainShare(style: ChainStyle, targets: [PuzzlePerson, PuzzlePerson], count: number, url: (score: number) => string, daily: number | null): string {
  // Easy: every card placed right before one Check. Medium: one wrong name on the first blank, then all right.
  const squares = Array.from({ length: count }, (_, i): SlotOutcome => (style === 'medium' && i === 0 ? 'later' : 'first'));
  const score = 1;
  return shareText({ score: { style, score, squares }, daily, targets: [targets[0].name, targets[1].name], url: url(score) });
}

function scenarios(): Scenario[] {
  const today = utcDateKey(Date.now());
  const hardSchedule = parseSchedule(hardJson as unknown as ScheduleFile);
  const n = todaysNumber(hardSchedule, today)!;
  const hardDaily = publishedPuzzle(hardSchedule, n, today)!;
  const style = (s: ChainStyle) => publishedStylePuzzle(parseStyleSchedule((s === 'easy' ? easyJson : mediumJson) as unknown as StyleScheduleFile), n, today)!;
  const easyDaily = style('easy');
  const mediumDaily = style('medium');
  const easyFree = buildStylePuzzle('easy', roster, seededRandom(11))!;
  const mediumFree = buildStylePuzzle('medium', roster, seededRandom(12))!;
  const [ha, hb] = pickTargets(roster, 'medium', seededRandom(5))!;
  const hardFree = computePar(roster, ha, hb);
  if (!hardFree.playable) throw new Error('The seeded Hard challenge has no par chain');
  const outsider = (ids: string[]) => roster.find(p => !ids.includes(p.id) && p.sitelinks > 150)!.name;
  const code = (s: Difficulty, a: PuzzlePerson, b: PuzzlePerson, chain: PuzzlePerson[], decoys: PuzzlePerson[]) =>
    encodeChallenge({ style: s, targets: [a.id, b.id], chain: s === 'hard' ? [] : chain.map(p => p.id), decoys: decoys.map(p => p.id) });
  const codes = {
    easy: code('easy', easyFree.a, easyFree.b, easyFree.chain, easyFree.decoys),
    medium: code('medium', mediumFree.a, mediumFree.b, mediumFree.chain, []),
    hard: code('hard', ha, hb, [], []),
  };
  return [
    {
      name: 'Easy daily',
      style: 'easy',
      path: `/daily/${n}/easy`,
      chain: easyDaily.chain,
      targets: [easyDaily.targetA, easyDaily.targetB],
      expectedShare: chainShare('easy', [easyDaily.targetA, easyDaily.targetB], easyDaily.chain.length, s => dailyUrl(BASE, n, 'easy', s), n),
    },
    {
      name: 'Easy challenge',
      style: 'easy',
      path: `/c/${codes.easy}?vs=2`,
      chain: easyFree.chain,
      targets: [easyFree.a, easyFree.b],
      hand: [...easyFree.chain, ...easyFree.decoys].map(p => p.name).sort(),
      expectedShare: chainShare('easy', [easyFree.a, easyFree.b], easyFree.chain.length, s => challengeUrl(BASE, codes.easy, s), null),
    },
    {
      name: 'Medium daily',
      style: 'medium',
      path: `/daily/${n}/medium`,
      chain: mediumDaily.chain,
      targets: [mediumDaily.targetA, mediumDaily.targetB],
      wrong: outsider([mediumDaily.targetA, mediumDaily.targetB, ...mediumDaily.chain].map(p => p.id)),
      expectedShare: chainShare('medium', [mediumDaily.targetA, mediumDaily.targetB], mediumDaily.chain.length, s => dailyUrl(BASE, n, 'medium', s), n),
    },
    {
      name: 'Medium challenge',
      style: 'medium',
      path: `/c/${codes.medium}?vs=2`,
      chain: mediumFree.chain,
      targets: [mediumFree.a, mediumFree.b],
      wrong: outsider([mediumFree.a, mediumFree.b, ...mediumFree.chain].map(p => p.id)),
      expectedShare: chainShare('medium', [mediumFree.a, mediumFree.b], mediumFree.chain.length, s => challengeUrl(BASE, codes.medium, s), null),
    },
    {
      name: 'Hard daily',
      style: 'hard',
      path: `/daily/${n}`,
      chain: hardDaily.parChain,
      targets: [hardDaily.targetA, hardDaily.targetB],
      expectedShare: hardShare([hardDaily.targetA, hardDaily.targetB], hardDaily.parChain, s => dailyUrl(BASE, n, 'hard', s), n),
    },
    {
      name: 'Hard challenge',
      style: 'hard',
      path: `/c/${codes.hard}?vs=9`,
      chain: hardFree.chain,
      targets: [ha, hb],
      expectedShare: hardShare([ha, hb], hardFree.chain, s => challengeUrl(BASE, codes.hard, s), null),
    },
  ];
}

async function runScenario(browser: any, viewport: ViewportName, scenario: Scenario): Promise<Run> {
  const { context, page, errors } = await openPage(browser, viewport);
  const run: Run = { scripted: true, name: scenario.name, viewport, style: scenario.style, completed: false, ms: 0, taps: 0, minTaps: 0, shareOk: null, fidelityOk: null, errors, audits: [] };
  const started = Date.now();
  try {
    await page.goto(BASE + scenario.path);
    await page.locator('h1').first().waitFor({ timeout: 20000 });
    await control(page, PRIMARY[scenario.style]).waitFor({ timeout: 20000 });
    await closeRules(page);
    run.audits.push(await audit(page, `${scenario.name}: start`, RULE[scenario.style], PRIMARY[scenario.style]));

    const heading = (await page.locator('h1').first().innerText()).toLowerCase();
    let faithful = heading.includes(scenario.targets[0].name.toLowerCase()) && heading.includes(scenario.targets[1].name.toLowerCase());
    if (scenario.hand) {
      // Each hand card is a portrait then the name; the name is the button's last child.
      const dealt = await page.locator('ul[aria-label="Your hand"] button > span:last-child').allInnerTexts();
      faithful &&= JSON.stringify(dealt.map((t: string) => t.trim().toLowerCase()).sort()) === JSON.stringify(scenario.hand.map(h => h.toLowerCase()).sort());
    }
    run.fidelityOk = faithful;

    if (scenario.style === 'easy') {
      run.taps = await playEasy(page, scenario.chain);
      run.minTaps = scenario.chain.length * 2 + 1;
    } else if (scenario.style === 'medium') {
      run.taps = await playMedium(page, scenario.chain, scenario.wrong!);
      run.minTaps = scenario.chain.length;
    } else {
      run.taps = await playHard(page, scenario.chain);
      run.minTaps = scenario.chain.length;
    }
    const result = page.locator('[role=dialog][aria-labelledby="result-title"]');
    await result.waitFor({ timeout: 20000 });
    run.ms = Date.now() - started;
    run.completed = true;
    run.audits.push(await audit(page, `${scenario.name}: result`, null, null));

    await result.getByRole('button', { name: 'Share' }).click();
    await page.waitForTimeout(300);
    const copied: string = await page.evaluate(() => navigator.clipboard.readText());
    run.shareOk = copied === scenario.expectedShare;
    if (!run.shareOk) run.failure = `share text was:\n${copied}\nexpected:\n${scenario.expectedShare}`;
  } catch (error) {
    run.failure = String(error).split('\n')[0];
    if (process.env.EVAL_ARTIFACTS) await page.screenshot({ path: `${process.env.EVAL_ARTIFACTS}/${viewport}-${scenario.name.replace(/\W+/g, '-')}.png` }).catch(() => {});
  } finally {
    await context.close();
  }
  return run;
}

async function auditOnly(browser: any, viewport: ViewportName, name: string, path: string, rule: string | null, primary: Control | null): Promise<Run> {
  const { context, page, errors } = await openPage(browser, viewport);
  const run: Run = { scripted: false, name, viewport, style: 'hard', completed: true, ms: 0, taps: 0, minTaps: 0, shareOk: null, fidelityOk: null, errors, audits: [] };
  try {
    await page.goto(BASE + path);
    await page.locator('h1').first().waitFor({ timeout: 20000 });
    if (primary) await control(page, primary).waitFor({ timeout: 20000 });
    await closeRules(page);
    run.audits.push(await audit(page, name, rule, primary));
  } catch (error) {
    run.completed = false;
    run.failure = String(error).split('\n')[0];
  } finally {
    await context.close();
  }
  return run;
}

/** Links the game never writes, such as a cut-off code or a broken escape, must still answer with the not-found page. */
async function unreadableLinkChecks(paths: string[]): Promise<boolean[]> {
  return Promise.all(
    paths.map(async path => {
      const response = await fetch(BASE + path);
      return response.status === 200 && (await response.text()).includes('Challenge not found');
    })
  );
}

async function previewChecks(paths: string[]): Promise<boolean[]> {
  return Promise.all(
    paths.map(async path => {
      const response = await fetch(BASE + path);
      const bytes = new Uint8Array(await response.arrayBuffer());
      const view = new DataView(bytes.buffer);
      return response.ok && response.headers.get('content-type') === 'image/png' && view.getUint32(16) === 1200 && view.getUint32(20) === 630;
    })
  );
}

function metricsFrom(runs: Run[], previews: boolean[], unreadable: boolean[]): Metric[] {
  const played = runs.filter(r => r.scripted);
  const audited = runs.filter(r => !r.scripted);
  const metrics: Metric[] = [
    { id: 'ux.rounds_completed', label: 'Scripted rounds played to the end screen', value: share(played.filter(r => r.completed).length, played.length), gate: { op: '==', target: 1 } },
    { id: 'ux.screens_loaded', label: 'Audited screens (menu, archive, free play) that loaded', value: share(audited.filter(r => r.completed).length, audited.length), gate: { op: '==', target: 1 } },
    { id: 'ux.console_errors', label: 'Console errors across every run', value: runs.reduce((sum, r) => sum + r.errors.length, 0), gate: { op: '==', target: 0 } },
    { id: 'ux.share_text_correct', label: 'Shared text equal to the expected result and link', value: share(played.filter(r => r.shareOk).length, played.length), gate: { op: '==', target: 1 } },
    { id: 'ux.challenge_fidelity', label: 'Rounds that dealt exactly the puzzle their link names', value: share(played.filter(r => r.fidelityOk).length, played.length), gate: { op: '==', target: 1 } },
    { id: 'ux.preview_cards', label: 'Preview images served as 1200×630 PNG', value: share(previews.filter(Boolean).length, previews.length), gate: { op: '==', target: 1 } },
    { id: 'ux.unreadable_links', label: 'Broken challenge links that show the not-found page', value: share(unreadable.filter(Boolean).length, unreadable.length), gate: { op: '==', target: 1 } },
  ];
  for (const viewport of ['phone', 'stream'] as ViewportName[]) {
    const audits = runs.filter(r => r.viewport === viewport).flatMap(r => r.audits);
    const interactive = audits.reduce((sum, a) => sum + a.interactive, 0);
    const starts = audits.filter(a => a.ruleVisible !== null);
    const label = viewport === 'phone' ? 'Phone' : '1280×720';
    metrics.push(
      { id: `ux.${viewport}.overflow_px`, label: `${label}: widest horizontal overflow (px)`, value: Math.max(0, ...audits.map(a => a.overflow)), gate: { op: '==', target: 0 } },
      { id: `ux.${viewport}.small_targets`, label: `${label}: controls smaller than 24×24 px`, value: audits.reduce((sum, a) => sum + a.small.length, 0), gate: { op: '==', target: 0 } },
      { id: `ux.${viewport}.targets_44_share`, label: `${label}: controls at least 44 px both ways`, value: share(audits.reduce((sum, a) => sum + a.large, 0), interactive), better: 'higher' },
      { id: `ux.${viewport}.min_text_px`, label: `${label}: smallest visible text (px)`, value: Math.min(...audits.map(a => a.minText)), gate: { op: '>=', target: MIN_TEXT[viewport] } },
      { id: `ux.${viewport}.contrast_failures`, label: `${label}: text below WCAG AA contrast`, value: audits.reduce((sum, a) => sum + a.contrast.length, 0), gate: { op: '==', target: 0 } },
      { id: `ux.${viewport}.rule_visible`, label: `${label}: rounds showing their rule on the first screen`, value: share(starts.filter(a => a.ruleVisible).length, starts.length), gate: { op: '==', target: 1 } },
      { id: `ux.${viewport}.truncated_text`, label: `${label}: text cut off with an ellipsis`, value: audits.reduce((sum, a) => sum + a.truncated.length, 0), better: 'lower' },
      { id: `ux.${viewport}.primary_visible`, label: `${label}: rounds with the primary action in view at the start`, value: share(starts.filter(a => a.primaryVisible).length, starts.length), gate: { op: '==', target: 1 } }
    );
  }
  for (const style of ['easy', 'medium', 'hard'] as Difficulty[]) {
    const mine = played.filter(r => r.style === style && r.completed);
    metrics.push(
      { id: `ux.${style}.taps_to_finish`, label: `${style[0].toUpperCase() + style.slice(1)}: taps or names a perfect player needs`, value: median(mine.map(r => r.taps)) },
      { id: `ux.${style}.seconds_to_finish`, label: `${style[0].toUpperCase() + style.slice(1)}: scripted player's time to the end screen (s)`, value: Math.round(median(mine.map(r => r.ms)) / 100) / 10 }
    );
  }
  return metrics;
}

describe('UX eval', () => {
  it('plays and audits every style at phone and stream sizes', { timeout: 15 * 60 * 1000 }, async () => {
    const browser = await chromium.launch();
    const runs: Run[] = [];
    try {
      // EVAL_ONLY narrows a run to the scenarios whose name contains it, for working on one failure.
      const only = process.env.EVAL_ONLY?.toLowerCase();
      const all = scenarios().filter(s => !only || s.name.toLowerCase().includes(only));
      for (const viewport of ['phone', 'stream'] as ViewportName[]) {
        if (!only) {
          runs.push(await auditOnly(browser, viewport, 'Menu', '/', null, null));
          runs.push(await auditOnly(browser, viewport, 'Past puzzles', '/archive', null, null));
          for (const style of ['easy', 'medium', 'hard'] as Difficulty[]) {
            runs.push(await auditOnly(browser, viewport, `${style} free play: start`, `/play?d=${style}`, RULE[style], PRIMARY[style]));
          }
        }
        for (const scenario of all) runs.push(await runScenario(browser, viewport, scenario));
      }
    } finally {
      await browser.close();
    }
    const n = todaysNumber(parseSchedule(hardJson as unknown as ScheduleFile), utcDateKey(Date.now()));
    const previews = await previewChecks([`/og?n=${n}&s=easy&vs=2`, `/og?n=${n}&s=hard`, `/og?c=h-ed-q1&vs=4`]);
    // Cut short, mistyped, or arriving with an escape. (A broken escape such as %E0 never reaches the page: Next.js rejects it on every route.)
    const unreadable = await unreadableLinkChecks(['/c/garbage', '/c/h-ed', '/c/h-ed-q1.zz', '/c/h-ed-q1%25E0']);
    const metrics = metricsFrom(runs, previews, unreadable);
    if (process.env.EVAL_UX_OUT) writeFileSync(process.env.EVAL_UX_OUT, JSON.stringify({ metrics, runs }, null, 2));
    expect(runs.length).toBeGreaterThan(0);
  });
});
