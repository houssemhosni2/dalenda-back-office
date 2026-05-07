import { authFetch } from "@/components/providers/auth-provider";

/**
 * Base URL for every Community Microservice call. Hits the same-origin proxy
 * `/api/community/*` in dev (defined in `app/api/community/[...path]/route.ts`),
 * which forwards to `COMMUNITY_API_BASE_URL_UPSTREAM`.
 *
 * Configured via `NEXT_PUBLIC_COMMUNITY_API_BASE` so we can point the same
 * build at dev / staging / prod without touching the code.
 */
export const COMMUNITY_API_BASE =
  process.env.NEXT_PUBLIC_COMMUNITY_API_BASE ?? "/api/community";

/**
 * Generic response handler for the Community service.
 *
 * The community microservice wraps **every** 2xx payload in a Jaido-style
 * envelope: `{code, message, data}` (same convention as the AAA backend).
 * We unwrap `data` here so callers always work with the real payload — they
 * never have to reach through `.data` themselves.
 *
 * Errors come in two flavors:
 *   - FastAPI default: `{detail: string | [...]}`
 *   - Jaido envelope on a non-2xx: `{code, message, data?}` where `code !== 200`
 * Both are normalised into a thrown `Error` with a human-readable message.
 *
 * 204 No Content is returned as `undefined` so DELETE handlers don't trip on
 * an empty body.
 */
export async function handleCommunity<T>(res: Response): Promise<T> {
  if (res.ok) {
    if (res.status === 204) return undefined as unknown as T;

    let json: unknown;
    try {
      json = await res.json();
    } catch {
      // Empty 200 body — treat like 204.
      return undefined as unknown as T;
    }

    // Unwrap the {code, message, data} envelope when present. We check that
    // `code` is numeric AND `data` exists to avoid stripping a legit
    // top-level `data` field (very rare, but cheap defensive guard).
    if (
      json &&
      typeof json === "object" &&
      "code" in json &&
      "data" in json &&
      typeof (json as { code: unknown }).code === "number"
    ) {
      const env = json as { code: number; message?: string; data: unknown };
      // Some endpoints might still wrap a logical error inside a 2xx HTTP
      // response (envelope code != 200). Surface that as an error too.
      if (env.code !== 200 && env.code !== 201) {
        throw new Error(env.message || `Community API error (code ${env.code})`);
      }
      return env.data as T;
    }

    // Bare payload (e.g. health endpoints or future un-enveloped responses).
    return json as T;
  }

  // Non-2xx: try to extract a useful message from either error envelope.
  let detail: string | undefined;
  try {
    const body = await res.json();
    if (typeof body?.detail === "string") detail = body.detail;
    else if (Array.isArray(body?.detail) && body.detail[0]?.msg) detail = body.detail[0].msg;
    else if (typeof body?.message === "string") detail = body.message;
  } catch {
    // Body wasn't JSON — fall through to statusText.
  }
  throw new Error(detail || `HTTP ${res.status}: ${res.statusText || "Community API error"}`);
}

/** Build a query string, skipping undefined / null / empty values. */
export function buildCommunityQuery(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/** Convenience wrapper — same `authFetch` as the AAA modules so JWT + 401
 *  refresh logic is reused for free. Just centralised so callers don't have
 *  to re-import authFetch in every file. */
export function communityFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return authFetch(input, init);
}

// ─── Shared base shapes ──────────────────────────────────────────────────────

/** All resources returned by the service share these audit fields. */
export interface CommunityResourceBase {
  id: number;
  uuid: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  can_delete: boolean;
  can_update: boolean;
}

/**
 * Cursor-based pagination wrapper. Normalised across the two shapes the
 * backend actually returns:
 *
 *   1. Documented OpenAPI shape :  { items: T[], next_cursor, has_more }
 *   2. Real backend shape       :  { data: T[], total, cursor, has_more }
 *
 * The cursor type is `string | number | null` because the OpenAPI says
 * `integer` but the live service returns string ids (e.g. `"146"`). We send
 * it back as-is via `buildCommunityQuery`, which stringifies anyway.
 */
export interface CommunityPaginated<T> {
  items: T[];
  next_cursor: string | number | null;
  has_more: boolean;
  total?: number;
}

/**
 * Normalises a list response into `CommunityPaginated<T>`. Accepts:
 *   - Bare array  (`[...]`)            — endpoints without pagination
 *   - Backend shape (`{data, ...}`)    — paginated endpoints (PaginatedResponse_X_)
 *   - OpenAPI shape (`{items, ...}`)   — kept for forward compat
 *   - Anything else                    — treated as empty
 */
export function normalizePaginated<T>(raw: unknown): CommunityPaginated<T> {
  if (Array.isArray(raw)) {
    return { items: raw as T[], next_cursor: null, has_more: false, total: raw.length };
  }
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) {
      return {
        items: obj.data as T[],
        next_cursor: (obj.cursor ?? obj.next_cursor ?? null) as string | number | null,
        has_more: Boolean(obj.has_more),
        total: typeof obj.total === "number" ? obj.total : undefined,
      };
    }
    if (Array.isArray(obj.items)) {
      return {
        items: obj.items as T[],
        next_cursor: (obj.next_cursor ?? obj.cursor ?? null) as string | number | null,
        has_more: Boolean(obj.has_more),
        total: typeof obj.total === "number" ? obj.total : undefined,
      };
    }
  }
  return { items: [], next_cursor: null, has_more: false };
}

/** A KPI card with current value + previous + percent change. */
export interface CommunityStatCard {
  value: number;
  previous_value: number;
  /** Percent change vs previous_value, e.g. 12.5 means +12.5%. */
  change_pct: number;
}
