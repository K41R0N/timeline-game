import { describe, expect, it } from 'vitest';
import { challengeUrl, dailyUrl, hardLinks, hardSharePayload, scoreLine, scoreValue, sharePayload, shareText } from './share';

const targets: [string, string] = ['Cleopatra', 'Napoleon'];

describe('shareText', () => {
  it('writes an Easy daily result with its squares, Checks and link', () => {
    const url = dailyUrl('https://example.test', 21, 'easy', 2);
    expect(url).toBe('https://example.test/daily/21/easy?vs=2');
    expect(shareText({ score: { style: 'easy', score: 2, squares: ['first', 'later', 'first'] }, daily: 21, targets, url })).toBe(
      ['History Links #21 · Easy', 'Cleopatra → Napoleon', '🟩🟨🟩 2 Checks', 'https://example.test/daily/21/easy?vs=2'].join('\n')
    );
  });

  it('counts a Medium reveal as a miss and shows it as an open square', () => {
    const text = shareText({ score: { style: 'medium', score: 1, squares: ['first', 'revealed', 'first'] }, daily: null, targets, url: 'u' });
    expect(text.split('\n')).toEqual(['History Links · Medium', 'Cleopatra → Napoleon', '🟩⬜🟩 1 Miss', 'u']);
  });

  it('writes a Hard result with one symbol per link, wild cards, strokes against par and the golf name', () => {
    const text = shareText({ score: { style: 'hard', strokes: 3, par: 4, links: ['plain', 'clutch', 'plain', 'plain'], longBridges: 0, wildCards: 1 }, daily: 9, targets, url: 'u' });
    expect(text.split('\n')).toEqual(['History Links #9 · Hard', 'Cleopatra → Napoleon', '🟩⚡🟩🟩🃏 3 strokes · par 4 · Birdie', 'u']);
  });

  it('marks each Long bridge after the links, before the wild cards', () => {
    const text = shareText({ score: { style: 'hard', strokes: 3, par: 3, links: ['plain', 'plain', 'plain'], longBridges: 1, wildCards: 1 }, daily: null, targets, url: 'u' });
    expect(text.split('\n')[2]).toBe('🟩🟩🟩🌉🃏 3 strokes · par 3 · Par');
  });

  it('never names anyone but the targets', () => {
    const text = shareText({ score: { style: 'easy', score: 1, squares: ['first', 'first'] }, daily: null, targets, url: 'https://example.test/c/e-1-2' });
    expect(text).not.toMatch(/Caesar|Augustus/);
    expect(text.split('\n')[1]).toBe('Cleopatra → Napoleon');
  });

  it('builds a challenge link with the score to beat', () => {
    expect(challengeUrl('https://example.test', 'h-ed-q1', 4)).toBe('https://example.test/c/h-ed-q1?vs=4');
  });

  it('leaves out a score that a link cannot carry, so every sent score reads back', () => {
    expect(challengeUrl('https://example.test', 'h-ed-q1', 999)).toBe('https://example.test/c/h-ed-q1?vs=999');
    expect(challengeUrl('https://example.test', 'h-ed-q1', 1000)).toBe('https://example.test/c/h-ed-q1');
    expect(dailyUrl('https://example.test', 21, 'easy', 1000)).toBe('https://example.test/daily/21/easy');
  });
});

describe('scoreLine and scoreValue', () => {
  it.each([
    [{ style: 'easy' as const, score: 1, squares: [] }, '1 Check', 1],
    [{ style: 'medium' as const, score: 0, squares: [] }, '0 Misses', 0],
    [{ style: 'hard' as const, strokes: 4, par: 4, links: [], longBridges: 0, wildCards: 0 }, '4 strokes · par 4 · Par', 4],
    [{ style: 'hard' as const, strokes: 7, par: 4, links: [], longBridges: 0, wildCards: 0 }, '7 strokes · par 4 · +3', 7],
    [{ style: 'hard' as const, strokes: 1, par: null, links: [], longBridges: 0, wildCards: 0 }, '1 stroke', 1],
  ])('describes %j', (score, line, value) => {
    expect(scoreLine(score)).toBe(line);
    expect(scoreValue(score)).toBe(value);
  });
});

describe('hardLinks', () => {
  it('marks the links that earned a Clutch', () => {
    const chain = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
    const badges = [{ kind: 'clutch' as const, from: { id: 'b' }, to: { id: 'c' } }, { kind: 'longBridge' as const, person: { id: 'c' } }];
    expect(hardLinks(chain, badges)).toEqual(['plain', 'clutch', 'plain']);
  });
});

describe('hardSharePayload', () => {
  it('counts Long bridge badges from the finished chain', () => {
    const chain = [{ id: 'Q1', name: 'A' }, { id: 'Q2', name: 'B' }, { id: 'Q3', name: 'C' }];
    const payload = hardSharePayload({
      strokes: 1,
      par: 1,
      chain,
      badges: [{ kind: 'longBridge', person: { id: 'Q2' } }],
      wildCards: 0,
      targets: [chain[0], chain[2]],
      where: { kind: 'daily', number: 3 },
      origin: 'https://example.test',
    });
    expect(payload?.text.split('\n')[2]).toBe('🟩🟩🌉 1 stroke · par 1 · Par');
  });
});

describe('sharePayload', () => {
  const ids = { style: 'hard' as const, targets: ['Q517', 'Q937'] as [string, string], chain: [], decoys: [] };
  const score = { style: 'hard' as const, strokes: 3, par: 4, links: [], longBridges: 0, wildCards: 0 };

  it('links a free-play round to its challenge', () => {
    const payload = sharePayload(score, { kind: 'challenge' }, ids, targets, 'https://example.test');
    expect(payload?.url).toBe('https://example.test/c/h-ed-q1?vs=3');
    expect(payload?.text.endsWith(payload.url)).toBe(true);
    expect(payload?.score).toBe(3);
  });

  it('links a daily round to the daily puzzle', () => {
    expect(sharePayload(score, { kind: 'daily', number: 5 }, ids, targets, 'https://example.test')?.url).toBe('https://example.test/daily/5?vs=3');
  });

  it('gives no payload when a person has no Wikidata id', () => {
    expect(sharePayload(score, { kind: 'challenge' }, { ...ids, targets: ['custom-1', 'Q937'] }, targets, 'o')).toBeNull();
  });
});
