import { dailyMetadata } from '../metadata';
import type { SearchParams } from '../../../searchParams';
import { StylePage } from '../StylePage';

export function generateMetadata({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: SearchParams }) {
  return dailyMetadata('easy', params, searchParams);
}

/** Daily puzzle n, played Easy: arrange the cards. */
export default function EasyDailyPage({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: SearchParams }) {
  return <StylePage style="easy" params={params} searchParams={searchParams} />;
}
