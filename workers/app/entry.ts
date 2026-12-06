/**
 * Cloudflare Worker entry (Switch B): APIs + static via ASSETS.
 * No vinext — CSP / cache / redirects live here.
 */

import { handleTmdbGet } from "./routes/tmdb";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob: https://image.tmdb.org",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  // wasm-unsafe-eval: modern browsers; unsafe-eval: WASM fallback for libarchive.
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' 'unsafe-eval'",
  "worker-src 'self' blob:",
  "connect-src 'self'",
].join("; ");

const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": CONTENT_SECURITY_POLICY,
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
};

/**
 * Bindings come from `wrangler types` (workers/worker-configuration.d.ts, regenerate after
 * editing wrangler.jsonc). Secrets are not in the config, so TMDB_API_KEY is added here.
 */
export type Env = Cloudflare.Env & {
  TMDB_API_KEY?: string;
  CANONICAL_HOST?: string;
};

/**
 * Optional www → apex redirect. Set CANONICAL_HOST in your own Worker vars
 * (for example "example.com"). Unset in this snapshot, so nothing redirects.
 */
export function canonicalRedirect(request: Request, canonicalHost: string | undefined): Response | null {
  const canonical = canonicalHost?.trim().toLowerCase();
  if (!canonical) return null;
  const url = new URL(request.url);
  if (url.hostname.toLowerCase() !== `www.${canonical}`) return null;
  url.protocol = "https:";
  url.hostname = canonical;
  url.port = "";
  return new Response(null, {
    status: 301,
    headers: { Location: url.toString(), "Cache-Control": "public, max-age=3600" },
  });
}

function withSecurityHeaders(response: Response, { html }: { html: boolean }): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  if (html) headers.set("Cache-Control", "no-cache");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function isHtmlPath(pathname: string): boolean {
  return (
    pathname === "/"
    || pathname === "/guide"
    || pathname === "/guide/"
    || pathname === "/about"
    || pathname === "/about/"
    || pathname === "/feedback"
    || pathname === "/feedback/"
    || pathname.endsWith(".html")
  );
}

/** Map /guide, /about and /feedback (no trailing slash) to MPA directory index HTML. */
function assetRequestFor(request: Request): Request {
  const url = new URL(request.url);
  let path = url.pathname;
  if (path === "/guide") path = "/guide/";
  else if (path === "/about") path = "/about/";
  else if (path === "/feedback") path = "/feedback/";
  if (path !== url.pathname) {
    url.pathname = path;
    return new Request(url.toString(), request);
  }
  return request;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const redirect = canonicalRedirect(request, env.CANONICAL_HOST);
    if (redirect) return redirect;

    const url = new URL(request.url);

    if (url.pathname === "/api/feedback") {
      return new Response(
        JSON.stringify({ error: "Feedback delivery is not included in this open-source snapshot." }),
        {
          status: 410,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        },
      );
    }

    if (url.pathname.startsWith("/api/tmdb/")) {
      const path = url.pathname.slice("/api/tmdb/".length);
      return handleTmdbGet(request, env, path);
    }

    const assetResponse = await env.ASSETS.fetch(assetRequestFor(request));
    const type = assetResponse.headers.get("content-type") || "";
    if (type.startsWith("text/html") || isHtmlPath(url.pathname)) {
      return withSecurityHeaders(assetResponse, { html: true });
    }
    return assetResponse;
  },
};
