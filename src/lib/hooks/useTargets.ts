'use client';

import { useEffect, useState } from 'react';
import type { PuzzlePerson } from '../data/dailySchedule';
import { WikipediaService } from '../services/WikipediaService';
import type { HistoricalFigure } from '../types/HistoricalFigure';

/** How long a Hard round waits for its targets' descriptions and portraits before starting without them. */
export const TARGET_LOOKUP_MS = 4000;

export function figureFrom(person: PuzzlePerson): HistoricalFigure {
  return {
    id: person.id,
    name: person.name,
    birthYear: person.birthYear,
    deathYear: person.deathYear,
    birthApproximate: person.birthApproximate,
    deathApproximate: person.deathApproximate,
    shortDescription: '',
    imageUrl: '',
    contemporaries: [],
  };
}

/**
 * The targets keep the puzzle's own identity and years; only their description and image come from
 * Wikimedia. A failed lookup leaves those blank and the round still starts.
 */
async function lookUpTargets(people: [PuzzlePerson, PuzzlePerson]): Promise<[HistoricalFigure, HistoricalFigure]> {
  const results = await Promise.all(people.map(p => WikipediaService.lookupPerson(p.name).catch(() => null)));
  return people.map((person, i) => {
    const result = results[i];
    const display = result?.ok && result.figure.id === person.id ? result.figure : null;
    return {
      ...figureFrom(person),
      shortDescription: display?.shortDescription ?? '',
      imageUrl: display?.imageUrl ?? '',
      summary: display?.summary,
      wikidataId: display?.wikidataId,
    };
  }) as [HistoricalFigure, HistoricalFigure];
}

/** A Hard round's two targets: looked up for portraits, or plain after TARGET_LOOKUP_MS. Null until then. */
export function useTargets(a: PuzzlePerson, b: PuzzlePerson): [HistoricalFigure, HistoricalFigure] | null {
  const [targets, setTargets] = useState<[HistoricalFigure, HistoricalFigure] | null>(null);
  useEffect(() => {
    let cancelled = false;
    const plain: [HistoricalFigure, HistoricalFigure] = [figureFrom(a), figureFrom(b)];
    const timer = setTimeout(() => {
      if (!cancelled) setTargets(current => current ?? plain);
    }, TARGET_LOOKUP_MS);
    lookUpTargets([a, b]).then(found => {
      if (!cancelled) setTargets(current => current ?? found);
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [a, b]);
  return targets;
}
