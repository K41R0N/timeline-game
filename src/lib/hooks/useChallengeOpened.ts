'use client';

import { useEffect, useRef } from 'react';
import { analytics } from '../services/analytics';
import type { Difficulty } from '../utils/GameLogic';
import { challengeOpenedProps } from '../utils/roundEvents';

/** Records `challenge_link_opened` once per page load: any challenge link, or a daily link carrying a score. */
export function useChallengeOpened(kind: 'daily' | 'free', style: Difficulty, toBeat: number | null) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current || (kind === 'daily' && toBeat === null)) return;
    sent.current = true;
    analytics.track('challenge_link_opened', challengeOpenedProps(kind, style, toBeat));
  }, [kind, style, toBeat]);
}
