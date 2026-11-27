/**
 * One measured quality of the game, as the evals report it. A metric with a gate must meet it; a
 * metric with only a direction is held to the committed baseline (evals/baseline.json) instead.
 */
export interface Metric {
  id: string;
  label: string;
  value: number;
  gate?: { op: '<=' | '>=' | '=='; target: number };
  /** Which way is better, so a run can tell a regression from an improvement. */
  better?: 'higher' | 'lower';
}

export function meetsGate(metric: Metric): boolean {
  if (!metric.gate) return true;
  const { op, target } = metric.gate;
  return op === '<=' ? metric.value <= target : op === '>=' ? metric.value >= target : metric.value === target;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((x, y) => x - y);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((x, y) => x - y);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}

/** A share from 0 to 1, rounded to three places so reports stay readable. */
export function share(count: number, total: number): number {
  return total === 0 ? 1 : Math.round((count / total) * 1000) / 1000;
}
