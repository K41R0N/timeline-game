'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';

/** Set once a browser has closed How to play; a convenience, so a failed read just shows the rules again. */
export const RULES_SEEN_KEY = 'history-links-rules-seen-v1';

type Store = Pick<Storage, 'getItem' | 'setItem'> | null;

function browserStorage(): Store {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function rulesSeen(storage: Store = browserStorage()): boolean {
  try {
    return storage?.getItem(RULES_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markRulesSeen(storage: Store = browserStorage()): void {
  try {
    storage?.setItem(RULES_SEEN_KEY, '1');
  } catch {
    // Private browsing or blocked storage: the rules will open again next visit.
  }
}

const noSubscription = () => () => {};

/**
 * How to play's open state: open by itself on a browser's first visit, and on request after that.
 * The server render treats the rules as seen, so nothing opens before the page is interactive.
 */
export function useRulesDialog() {
  const seen = useSyncExternalStore(noSubscription, () => rulesSeen(), () => true);
  const [closed, setClosed] = useState(false);
  const [asked, setAsked] = useState(false);
  const show = useCallback(() => setAsked(true), []);
  const close = useCallback(() => {
    markRulesSeen();
    setClosed(true);
    setAsked(false);
  }, []);
  return { open: asked || (!seen && !closed), show, close };
}
