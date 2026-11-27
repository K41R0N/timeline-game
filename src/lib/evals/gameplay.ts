/**
 * The gameplay eval: how good the puzzles are, measured over the committed roster, the three daily
 * schedules and seeded free-play deals in each style. Pure, so Vitest gates it in CI and the eval
 * command prints the same numbers in its scorecard.
 */
import { fromPuzzleRow, scheduleProblems, type PuzzleRow, type ScheduleFile } from '../data/dailySchedule';
import { fromRosterRow, type RosterPerson } from '../data/roster';
import { styleScheduleProblems, type StyleEntryRow, type StyleScheduleFile } from '../data/styleSchedule';
import { areContemporaries } from '../utils/ChainAnalyzer';
import { buildStylePuzzle, countArrangements, linksWithMargin, patternIsUnique, type ChainStyle, type StylePuzzle } from '../utils/chainPuzzle';
import type { DateKey } from '../utils/daily';
import { chainShape, DIFFICULTY_BANDS, fitsBand, pickTargets } from '../utils/difficulty';
import type { Difficulty } from '../utils/GameLogic';
import { seededRandom } from '../utils/random';
import { median, percentile, share, type Metric } from './metrics';

export interface GameplayInput {
  roster: RosterPerson[];
  rosterRevision: string;
  hard: ScheduleFile;
  easy: StyleScheduleFile;
  medium: StyleScheduleFile;
  today: DateKey;
  /** Seeded free-play deals per style. */
  draws: number;
  /** Clock for deal times; injectable so tests stay deterministic where they need to. */
  now?: () => number;
}

/** No style may put one person in its chains more than this many times in any window of this many days. */
export const REPEAT_WINDOW_DAYS = 30;
export const MAX_REPEATS_IN_WINDOW = 2;
export const MAX_DEAL_MS = 500;
const EARLY_YEAR = 1500;

function easyIsValid(puzzle: StylePuzzle): boolean {
  const line = [puzzle.a, ...puzzle.chain, puzzle.b];
  const linked = line.every((person, i) => i === 0 || linksWithMargin(line[i - 1], person));
  return linked && countArrangements([...puzzle.chain, ...puzzle.decoys], puzzle.a, puzzle.b, puzzle.chain.length) === 1;
}

function mediumIsValid(puzzle: StylePuzzle, roster: RosterPerson[]): boolean {
  const line = [puzzle.a, ...puzzle.chain, puzzle.b];
  const chainIds = new Set(puzzle.chain.map(p => p.id));
  return line.every((person, i) => {
    if (i === 0) return true;
    if (!linksWithMargin(line[i - 1], person)) return false;
    return i === line.length - 1 || patternIsUnique(roster, line[i - 1], person, line[i + 1], chainIds);
  });
}

/** Share of decoys whose life overlaps someone in the chain: a decoy who overlaps nobody gives itself away. */
function decoysThatBlendIn(puzzles: StylePuzzle[]): number {
  const decoys = puzzles.flatMap(p => p.decoys.map(decoy => p.chain.some(person => areContemporaries(person, decoy))));
  return share(decoys.filter(Boolean).length, decoys.length);
}

/** The most times one person appears in any run of consecutive days, given each day's people. */
function maxRepeatsInWindow(days: string[][]): number {
  let worst = 0;
  days.forEach((_day, i) => {
    const window = days.slice(i, i + REPEAT_WINDOW_DAYS).flat();
    const counts = new Map<string, number>();
    window.forEach(id => counts.set(id, (counts.get(id) ?? 0) + 1));
    worst = Math.max(worst, ...counts.values());
  });
  return worst;
}

function stylePuzzleFrom(entry: StyleEntryRow): StylePuzzle {
  return { a: fromRosterRow(entry.a), b: fromRosterRow(entry.b), chain: entry.chain.map(fromRosterRow), decoys: entry.decoys.map(fromRosterRow) };
}

function fame(roster: Map<string, RosterPerson>, people: { id: string }[]): number {
  return median(people.map(p => roster.get(p.id)?.sitelinks ?? 0));
}

function styleMetrics(style: ChainStyle, input: GameplayInput, byId: Map<string, RosterPerson>, now: () => number): Metric[] {
  const file = style === 'easy' ? input.easy : input.medium;
  const daily = file.entries.map(stylePuzzleFrom);
  const deals: StylePuzzle[] = [];
  const times: number[] = [];
  let failed = 0;
  for (let seed = 1; seed <= input.draws; seed++) {
    const started = now();
    const puzzle = buildStylePuzzle(style, input.roster, seededRandom(seed * 7919 + (style === 'easy' ? 1 : 2)));
    times.push(now() - started);
    if (!puzzle) failed++;
    else deals.push(puzzle);
  }
  const valid = (p: StylePuzzle) => (style === 'easy' ? easyIsValid(p) : mediumIsValid(p, input.roster));
  const all = [...daily, ...deals];
  const name = style === 'easy' ? 'Easy' : 'Medium';
  const metrics: Metric[] = [
    { id: `${style}.deals_valid`, label: `${name} free-play deals that are valid puzzles`, value: share(deals.filter(valid).length, input.draws), gate: { op: '==', target: 1 } },
    { id: `${style}.deals_failed`, label: `${name} free-play deals that found no puzzle`, value: failed, gate: { op: '==', target: 0 } },
    { id: `${style}.deal_ms_p95`, label: `${name} free-play deal time, 95th percentile (ms)`, value: Math.round(percentile(times, 95)), gate: { op: '<=', target: MAX_DEAL_MS } },
    {
      id: `${style}.max_chain_repeats_30_days`,
      label: `${name} dailies: most chain appearances of one person in ${REPEAT_WINDOW_DAYS} days`,
      value: maxRepeatsInWindow(file.entries.map(e => e.chain.map(c => c[0]))),
      gate: { op: '<=', target: MAX_REPEATS_IN_WINDOW },
    },
    {
      id: `${style}.max_any_repeats_30_days`,
      label: `${name} dailies: most appearances of one person in ${REPEAT_WINDOW_DAYS} days, as target, chain or decoy`,
      value: maxRepeatsInWindow(file.entries.map(e => [e.a[0], e.b[0], ...e.chain.map(c => c[0]), ...e.decoys.map(d => d[0])])),
      better: 'lower',
    },
    { id: `${style}.target_fame_median`, label: `${name} targets: median language editions`, value: fame(byId, all.flatMap(p => [p.a, p.b])), better: 'higher' },
    { id: `${style}.chain_fame_median`, label: `${name} chain people: median language editions`, value: fame(byId, all.flatMap(p => p.chain)), better: 'higher' },
    { id: `${style}.early_share`, label: `${name} puzzles whose first target was born before ${EARLY_YEAR}`, value: share(all.filter(p => p.a.birthYear < EARLY_YEAR).length, all.length), better: 'higher' },
  ];
  if (style === 'easy') {
    metrics.push({ id: 'easy.decoys_blend_in', label: 'Easy decoys that overlap someone in the chain', value: decoysThatBlendIn(all), better: 'higher' });
  }
  return metrics;
}

function hardMetrics(input: GameplayInput, byId: Map<string, RosterPerson>, now: () => number): Metric[] {
  const entries = input.hard.entries;
  const fits = entries.filter(entry => {
    const band = DIFFICULTY_BANDS[entry.band];
    return entry.chain.length >= band.minPar && entry.chain.length <= band.maxPar && entry.narrowest >= band.minNarrowest && entry.narrowest <= band.maxNarrowest;
  }).length;
  const bands: Difficulty[] = ['easy', 'medium', 'hard'];
  const times: number[] = [];
  let dealtFits = 0;
  const draws = Math.max(1, Math.floor(input.draws / 4));
  for (let seed = 1; seed <= draws; seed++) {
    const band = bands[seed % bands.length];
    const started = now();
    const targets = pickTargets(input.roster, band, seededRandom(seed * 104729));
    times.push(now() - started);
    const shape = targets && chainShape(input.roster, targets[0], targets[1]);
    if (shape && fitsBand(shape, DIFFICULTY_BANDS[band])) dealtFits++;
  }
  const targetRows: PuzzleRow[] = entries.flatMap(e => [e.a, e.b]);
  return [
    { id: 'hard.daily_band_fit', label: 'Hard dailies whose par and narrowest step fit their band', value: share(fits, entries.length), gate: { op: '==', target: 1 } },
    { id: 'hard.deals_fit_band', label: 'Hard free-play pairs that fit their band', value: share(dealtFits, draws), gate: { op: '==', target: 1 } },
    { id: 'hard.deal_ms_p95', label: 'Hard free-play pair choice, 95th percentile (ms)', value: Math.round(percentile(times, 95)), gate: { op: '<=', target: MAX_DEAL_MS } },
    { id: 'hard.target_fame_median', label: 'Hard targets: median language editions', value: fame(byId, targetRows.map(fromPuzzleRow)), better: 'higher' },
    {
      id: 'hard.early_share',
      label: `Hard dailies whose first target was born before ${EARLY_YEAR}`,
      value: share(entries.filter(e => Math.min(e.a[2], e.b[2]) < EARLY_YEAR).length, entries.length),
      better: 'higher',
    },
  ];
}

export function gameplayMetrics(input: GameplayInput): Metric[] {
  const now = input.now ?? (() => performance.now());
  const byId = new Map(input.roster.map(p => [p.id, p]));
  const problems = [
    ...scheduleProblems(input.hard, input.today),
    ...styleScheduleProblems({ hard: input.hard, easy: input.easy, medium: input.medium }, input.today, { people: input.roster, revision: input.rosterRevision }),
  ];
  return [
    { id: 'daily.problems', label: 'Problems the daily health checks find', value: problems.length, gate: { op: '==', target: 0 } },
    ...hardMetrics(input, byId, now),
    ...styleMetrics('easy', input, byId, now),
    ...styleMetrics('medium', input, byId, now),
  ];
}
