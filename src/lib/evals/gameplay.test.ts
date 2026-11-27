import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import hardJson from '../data/daily-schedule.json';
import easyJson from '../data/daily-easy.json';
import mediumJson from '../data/daily-medium.json';
import rosterFile from '../data/roster.json';
import type { ScheduleFile } from '../data/dailySchedule';
import { fromRosterRow, type RosterFile } from '../data/roster';
import { rosterRevision, type StyleScheduleFile } from '../data/styleSchedule';
import { utcDateKey } from '../utils/daily';
import { gameplayMetrics } from './gameplay';
import { meetsGate } from './metrics';

const rows = (rosterFile as unknown as RosterFile).people;

const metrics = gameplayMetrics({
  roster: rows.map(fromRosterRow),
  rosterRevision: rosterRevision(rows),
  hard: hardJson as unknown as ScheduleFile,
  easy: easyJson as unknown as StyleScheduleFile,
  medium: mediumJson as unknown as StyleScheduleFile,
  today: utcDateKey(Date.now()),
  draws: 200,
});

// The eval command reads the numbers from here for its scorecard.
if (process.env.EVAL_GAMEPLAY_OUT) writeFileSync(process.env.EVAL_GAMEPLAY_OUT, JSON.stringify(metrics, null, 2));

describe('gameplay eval', () => {
  it.each(metrics.filter(m => m.gate).map(m => [m.label, m] as const))('%s meets its gate', (_label, metric) => {
    expect(meetsGate(metric), `${metric.id} = ${metric.value}, gate ${metric.gate!.op} ${metric.gate!.target}`).toBe(true);
  });

  it('reports every quality metric as a number in range', () => {
    for (const metric of metrics.filter(m => !m.gate)) {
      expect(Number.isFinite(metric.value), metric.id).toBe(true);
      if (metric.id.endsWith('_share') || metric.id.endsWith('blend_in')) expect(metric.value).toBeLessThanOrEqual(1);
      expect(metric.value).toBeGreaterThanOrEqual(0);
    }
  });

  it('measures every style', () => {
    const styles = new Set(metrics.map(m => m.id.split('.')[0]));
    expect([...styles].sort()).toEqual(['daily', 'easy', 'hard', 'medium']);
  });
});
