/**
 * The text a finished round shares: the puzzle, its two targets, one symbol per step and the score,
 * then a link that plays the same puzzle. Nobody but the two targets is named, so the text never
 * gives the answer away.
 */
import type { ChainStyle } from './chainPuzzle';
import type { SlotOutcome } from './dailyProgress';
import { golfName, signedDifference, type Difficulty } from './GameLogic';

export type HardLink = 'plain' | 'clutch';

export type ShareScore =
  | { style: ChainStyle; score: number; squares: SlotOutcome[] }
  | { style: 'hard'; strokes: number; par: number | null; links: HardLink[]; wildCards: number };

export interface ShareInput {
  score: ShareScore;
  /** The daily puzzle's number, or null for free play and challenges. */
  daily: number | null;
  targets: [string, string];
  url: string;
}

const SQUARE: Record<SlotOutcome, string> = { first: '🟩', later: '🟨', revealed: '⬜' };
const LINK: Record<HardLink, string> = { plain: '🟩', clutch: '⚡' };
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
  return score.links.map(link => LINK[link]).join('') + WILD_CARD.repeat(score.wildCards);
}

export function puzzleLabel(style: Difficulty, daily: number | null): string {
  const name = capitalized(style);
  return daily === null ? `History Links · ${name}` : `History Links #${daily} · ${name}`;
}

export function shareText({ score, daily, targets, url }: ShareInput): string {
  const symbols = grid(score);
  return [puzzleLabel(score.style, daily), `${targets[0]} → ${targets[1]}`, `${symbols ? `${symbols} ` : ''}${scoreLine(score)}`, url].join('\n');
}

export function dailyUrl(origin: string, number: number, style: Difficulty, score: number): string {
  return `${origin}/daily/${number}${style === 'hard' ? '' : `/${style}`}?vs=${score}`;
}

export function challengeUrl(origin: string, code: string, score: number): string {
  return `${origin}/c/${code}?vs=${score}`;
}

type Ided = { id: string };
type BadgeLike = { kind: 'clutch'; from: Ided; to: Ided } | { kind: 'longBridge'; person: Ided };

/** One entry per link of a finished Hard chain: whether it earned a Clutch. */
export function hardLinks(chain: Ided[], badges: BadgeLike[]): HardLink[] {
  const clutch = new Set(badges.flatMap(badge => (badge.kind === 'clutch' ? [`${badge.from.id}|${badge.to.id}`] : [])));
  return chain.slice(1).map((person, i) => (clutch.has(`${chain[i].id}|${person.id}`) ? 'clutch' : 'plain'));
}
