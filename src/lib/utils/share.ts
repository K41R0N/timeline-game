/**
 * The text a finished round shares: the puzzle, its two targets, one symbol per step and the score,
 * then a link that plays the same puzzle. Nobody but the two targets is named, so the text never
 * gives the answer away.
 */
import { MAX_LINK_SCORE, encodeChallenge, type ChallengeIds } from './challenge';
import type { ChainStyle } from './chainPuzzle';
import type { SlotOutcome } from './dailyProgress';
import { golfName, signedDifference, type Difficulty } from './GameLogic';

export type HardLink = 'plain' | 'clutch';

export type ShareScore =
  | { style: ChainStyle; score: number; squares: SlotOutcome[] }
  | { style: 'hard'; strokes: number; par: number | null; links: HardLink[]; longBridges: number; wildCards: number };

export interface ShareInput {
  score: ShareScore;
  /** The daily puzzle's number, or null for free play and challenges. */
  daily: number | null;
  targets: [string, string];
  url: string;
}

const SQUARE: Record<SlotOutcome, string> = { first: '🟩', later: '🟨', revealed: '⬜' };
const LINK: Record<HardLink, string> = { plain: '🟩', clutch: '⚡' };
const LONG_BRIDGE = '🌉';
const WILD_CARD = '🃏';

function capitalized(word: string): string {
  return word[0].toUpperCase() + word.slice(1);
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** The number a link carries as the score to beat: Checks, misses, or strokes. */
export function scoreValue(score: ShareScore): number {
  return score.style === 'hard' ? score.strokes : score.score;
}

/** The score in its style's words, such as "2 Checks" or "3 strokes · par 4 · Birdie". */
export function scoreLine(score: ShareScore): string {
  if (score.style !== 'hard') return score.style === 'easy' ? plural(score.score, 'Check', 'Checks') : plural(score.score, 'Miss', 'Misses');
  const strokes = plural(score.strokes, 'stroke', 'strokes');
  if (score.par === null) return strokes;
  const difference = score.strokes - score.par;
  const named = golfName(difference);
  const name = difference === 0 ? 'Par' : named ? capitalized(named) : signedDifference(difference);
  return `${strokes} · par ${score.par} · ${name}`;
}

function grid(score: ShareScore): string {
  if (score.style !== 'hard') return score.squares.map(square => SQUARE[square]).join('');
  return score.links.map(link => LINK[link]).join('') + LONG_BRIDGE.repeat(score.longBridges) + WILD_CARD.repeat(score.wildCards);
}

export function styleLabel(style: Difficulty): string {
  return capitalized(style);
}

export function puzzleLabel(style: Difficulty, daily: number | null): string {
  return daily === null ? `History Links · ${styleLabel(style)}` : `History Links #${daily} · ${styleLabel(style)}`;
}

export function shareText({ score, daily, targets, url }: ShareInput): string {
  const symbols = grid(score);
  return [puzzleLabel(score.style, daily), `${targets[0]} → ${targets[1]}`, `${symbols ? `${symbols} ` : ''}${scoreLine(score)}`, url].join('\n');
}

/** The `?vs=` part of a link, or nothing when the score is past what a link can carry. */
function vsQuery(score: number): string {
  return score <= MAX_LINK_SCORE ? `?vs=${score}` : '';
}

export function dailyUrl(origin: string, number: number, style: Difficulty, score: number): string {
  return `${origin}/daily/${number}${style === 'hard' ? '' : `/${style}`}${vsQuery(score)}`;
}

export function challengeUrl(origin: string, code: string, score: number): string {
  return `${origin}/c/${code}${vsQuery(score)}`;
}

type Ided = { id: string };
type BadgeLike = { kind: 'clutch'; from: Ided; to: Ided } | { kind: 'longBridge'; person: Ided };

/** One entry per link of a finished Hard chain: whether it earned a Clutch. */
export function hardLinks(chain: Ided[], badges: BadgeLike[]): HardLink[] {
  const clutch = new Set(badges.flatMap(badge => (badge.kind === 'clutch' ? [`${badge.from.id}|${badge.to.id}`] : [])));
  return chain.slice(1).map((person, i) => (clutch.has(`${chain[i].id}|${person.id}`) ? 'clutch' : 'plain'));
}

/** Where a shared link leads: the daily puzzle itself, or a challenge link to the same puzzle. */
export type ShareWhere = { kind: 'daily'; number: number } | { kind: 'challenge' };

/** What the Share button sends, and the score it records. */
export interface SharePayload {
  text: string;
  url: string;
  score: number;
}

/**
 * The payload for a finished round. Null when the puzzle's people cannot go in a challenge link
 * (a round saved before targets came from Wikidata), so the end screen simply has no Share button.
 */
export function sharePayload(score: ShareScore, where: ShareWhere, ids: ChallengeIds, targets: [string, string], origin: string): SharePayload | null {
  const value = scoreValue(score);
  let url: string;
  try {
    url = where.kind === 'daily' ? dailyUrl(origin, where.number, score.style, value) : challengeUrl(origin, encodeChallenge(ids), value);
  } catch {
    return null;
  }
  const daily = where.kind === 'daily' ? where.number : null;
  return { text: shareText({ score, daily, targets, url }), url, score: value };
}

type Named = { id: string; name: string };

/** A finished Hard round's payload. `targets` run earlier-born first, as par chains and challenge codes do. */
export function hardSharePayload(input: {
  strokes: number;
  par: number | null;
  chain: Ided[];
  badges: BadgeLike[];
  wildCards: number;
  targets: [Named, Named];
  where: ShareWhere;
  origin: string;
}): SharePayload | null {
  const { strokes, par, chain, badges, wildCards, targets, where, origin } = input;
  const longBridges = badges.filter(badge => badge.kind === 'longBridge').length;
  const score: ShareScore = { style: 'hard', strokes, par, links: hardLinks(chain, badges), longBridges, wildCards };
  const ids: ChallengeIds = { style: 'hard', targets: [targets[0].id, targets[1].id], chain: [], decoys: [] };
  return sharePayload(score, where, ids, [targets[0].name, targets[1].name], origin);
}

/** A finished Easy or Medium round's payload. */
export function styleSharePayload(input: {
  style: ChainStyle;
  result: { score: number; squares: SlotOutcome[] };
  puzzle: { targetA: Named; targetB: Named; chain: Named[]; decoys: Named[] };
  where: ShareWhere;
  origin: string;
}): SharePayload | null {
  const { style, result, puzzle, where, origin } = input;
  const ids: ChallengeIds = {
    style,
    targets: [puzzle.targetA.id, puzzle.targetB.id],
    chain: puzzle.chain.map(p => p.id),
    decoys: style === 'easy' ? puzzle.decoys.map(p => p.id) : [],
  };
  return sharePayload({ style, score: result.score, squares: result.squares }, where, ids, [puzzle.targetA.name, puzzle.targetB.name], origin);
}
