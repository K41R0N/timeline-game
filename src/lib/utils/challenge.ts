/**
 * Challenge links: a finished free-play puzzle, sent from the end screen, that a viewer plays as is.
 * The code carries the puzzle itself (Wikidata ids in base 36) rather than a seed, so a link keeps
 * meaning the same puzzle when the puzzle builder or the roster changes. A person who leaves the
 * roster makes the link unreadable instead of silently different.
 */
import type { RosterPerson } from '../data/roster';
import { DECOY_COUNT, MAX_MIDDLE, MIN_MIDDLE, type ChainStyle, type StylePuzzle } from './chainPuzzle';
import type { Difficulty } from './GameLogic';

/** The people a challenge names, by Wikidata QID, in puzzle order. */
export interface ChallengeIds {
  style: Difficulty;
  targets: [string, string];
  chain: string[];
  decoys: string[];
}

export type Challenge = { style: 'hard'; a: RosterPerson; b: RosterPerson } | { style: ChainStyle; puzzle: StylePuzzle };

export type ChallengeResult = { ok: true; challenge: Challenge } | { ok: false; reason: 'malformed' | 'unknown_person' };

const STYLE_LETTER: Record<Difficulty, string> = { easy: 'e', medium: 'm', hard: 'h' };
const LETTER_STYLE: Record<string, Difficulty> = { e: 'easy', m: 'medium', h: 'hard' };
const QID = /^Q[1-9][0-9]*$/;
const ID_PART = /^[0-9a-z]+$/;

function chainCountFits(style: Difficulty, chain: number, decoys: number): boolean {
  if (style === 'hard') return chain === 0 && decoys === 0;
  const chainFits = chain >= MIN_MIDDLE && chain <= MAX_MIDDLE;
  return chainFits && decoys === (style === 'easy' ? DECOY_COUNT : 0);
}

function idToPart(qid: string): string {
  if (!QID.test(qid)) throw new Error(`Not a Wikidata id: ${qid}`);
  return Number(qid.slice(1)).toString(36);
}

function partToId(part: string): string | null {
  if (!ID_PART.test(part) || part.startsWith('0')) return null;
  const n = parseInt(part, 36);
  return Number.isSafeInteger(n) && n > 0 ? `Q${n}` : null;
}

/** The code for a puzzle: style letter, the people separated by `-`, Easy's decoys after a `.`. */
export function encodeChallenge({ style, targets, chain, decoys }: ChallengeIds): string {
  const people = [...targets, ...chain].map(idToPart).join('-');
  const tail = decoys.length > 0 ? `.${decoys.map(idToPart).join('-')}` : '';
  return `${STYLE_LETTER[style]}-${people}${tail}`;
}

/** The ids a code names, or null when it is not a code this game could have written. */
export function decodeChallenge(code: string): ChallengeIds | null {
  const [main, decoyPart, ...extra] = code.split('.');
  if (extra.length > 0 || decoyPart === '') return null;
  const [letter, ...parts] = main.split('-');
  if (!Object.prototype.hasOwnProperty.call(LETTER_STYLE, letter)) return null;
  const style = LETTER_STYLE[letter];
  const decoyParts = decoyPart === undefined ? [] : decoyPart.split('-');
  const ids = [...parts, ...decoyParts].map(partToId);
  if (ids.some(id => id === null)) return null;
  const all = ids as string[];
  if (new Set(all).size !== all.length) return null;
  const chainCount = parts.length - 2;
  if (chainCount < 0 || !chainCountFits(style, chainCount, decoyParts.length)) return null;
  return { style, targets: [all[0], all[1]], chain: all.slice(2, parts.length), decoys: all.slice(parts.length) };
}

/** Rebuilds a challenge from the committed roster. */
export function challengeFromCode(roster: RosterPerson[], code: string): ChallengeResult {
  const ids = decodeChallenge(code);
  if (!ids) return { ok: false, reason: 'malformed' };
  const byId = new Map(roster.map(person => [person.id, person]));
  const find = (list: string[]) => list.map(id => byId.get(id));
  const [a, b] = find(ids.targets);
  const chain = find(ids.chain);
  const decoys = find(ids.decoys);
  if (!a || !b || chain.some(p => !p) || decoys.some(p => !p)) return { ok: false, reason: 'unknown_person' };
  if (ids.style === 'hard') return { ok: true, challenge: { style: 'hard', a, b } };
  return { ok: true, challenge: { style: ids.style, puzzle: { a, b, chain: chain as RosterPerson[], decoys: decoys as RosterPerson[] } } };
}

/** The highest score a link carries; a higher one is left out of the link rather than sent and dropped. */
export const MAX_LINK_SCORE = 999;

/** The sharer's score from a `vs` parameter: a whole number from 0 to MAX_LINK_SCORE, otherwise none. */
export function parseScore(raw: string | string[] | null | undefined): number | null {
  return typeof raw === 'string' && /^(0|[1-9][0-9]{0,2})$/.test(raw) ? Number(raw) : null;
}

/** How a viewer's score compares with the sharer's; lower is better in every style. */
export function compareScores(mine: number, theirs: number): 'won' | 'tied' | 'lost' {
  return mine < theirs ? 'won' : mine === theirs ? 'tied' : 'lost';
}
