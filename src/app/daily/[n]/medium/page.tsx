import { dailyMetadata } from '../metadata';
import type { SearchParams } from '../../../searchParams';
import { StylePage } from '../StylePage';

export function generateMetadata({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: SearchParams }) {
  return dailyMetadata('medium', params, searchParams);
}

/** Daily puzzle n, played Medium: fill the blanks. */
export default function MediumDailyPage({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: SearchParams }) {
  return <StylePage style="medium" params={params} searchParams={searchParams} />;
}
