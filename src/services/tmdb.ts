/**
 * TMDB requests go through this app's /api/tmdb proxy.
 * The proxy uses TMDB_API_KEY from the host environment (.dev.vars or a Worker secret).
 * With no key the proxy returns 503 and subtitle import, alignment, and export still run.
 */
export const tmdbFetch = (path: string): Promise<Response> => {
  const normalized = path.startsWith('/') ? path.slice(1) : path;
  return fetch(`/api/tmdb/${normalized}`);
};
