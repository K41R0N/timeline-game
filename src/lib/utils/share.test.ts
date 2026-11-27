import { describe, expect, it } from 'vitest';
import { challengeUrl, dailyUrl, hardLinks, scoreLine, scoreValue, shareText } from './share';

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
    const text = shareText({ score: { style: 'hard', strokes: 3, par: 4, links: ['plain', 'clutch', 'plain', 'plain'], wildCards: 1 }, daily: 9, targets, url: 'u' });
    expect(text.split('\n')).toEqual(['History Links #9 · Hard', 'Cleopatra → Napoleon', '🟩⚡🟩🟩🃏 3 strokes · par 4 · Birdie', 'u']);
  });

  it('never names anyone but the targets', () => {
    const text = shareText({ score: { style: 'easy', score: 1, squares: ['first', 'first'] }, daily: null, targets, url: 'https://example.test/c/e-1-2' });
    expect(text).not.toMatch(/Caesar|Augustus/);
    expect(text.split('\n')[1]).toBe('Cleopatra → Napoleon');
  });

  it('builds a challenge link with the score to beat', () => {
    expect(challengeUrl('https://example.test', 'h-ed-q1', 4)).toBe('https://example.test/c/h-ed-q1?vs=4');
  });
});

describe('scoreLine and scoreValue', () => {
  it.each([
    [{ style: 'easy' as const, score: 1, squares: [] }, '1 Check', 1],
    [{ style: 'medium' as const, score: 0, squares: [] }, '0 Misses', 0],
    [{ style: 'hard' as const, strokes: 4, par: 4, links: [], wildCards: 0 }, '4 strokes · par 4 · Par', 4],
    [{ style: 'hard' as const, strokes: 7, par: 4, links: [], wildCards: 0 }, '7 strokes · par 4 · +3', 7],
    [{ style: 'hard' as const, strokes: 1, par: null, links: [], wildCards: 0 }, '1 stroke', 1],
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
