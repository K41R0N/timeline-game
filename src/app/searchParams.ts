/** A page's query string as Next.js hands it to a server page. */
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
