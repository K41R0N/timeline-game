import { describe, expect, it } from 'vitest';
import { RULES_SEEN_KEY, markRulesSeen, rulesSeen } from './useRulesSeen';

function memoryStorage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => void values.set(key, value) };
}

describe('rules seen', () => {
  it('is unseen in an empty browser and seen once marked', () => {
    const storage = memoryStorage();
    expect(rulesSeen(storage)).toBe(false);
    markRulesSeen(storage);
    expect(storage.getItem(RULES_SEEN_KEY)).toBe('1');
    expect(rulesSeen(storage)).toBe(true);
  });

  it('shows the rules again when storage cannot be read or written', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(rulesSeen(broken)).toBe(false);
    expect(() => markRulesSeen(broken)).not.toThrow();
    expect(rulesSeen(null)).toBe(false);
  });
});
