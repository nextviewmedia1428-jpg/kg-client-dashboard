import { NextResponse } from "next/server";

/**
 * Calls an n8n webhook with the shared secret header and returns its parsed JSON, or an
 * error NextResponse ready to be returned as-is. n8n responds HTTP 200 with an *empty*
 * body when the workflow's own execution errors (not just on a non-2xx status) — same
 * quirk documented throughout the admin dashboard's proxy routes, handled once here.
 *
 * envVarName names the env var holding the webhook's base URL; extraParams are appended
 * as query params (e.g. business_id, scoped server-side from the session — never from the
 * client).
 */
export async function callN8n(
  envVarName: string,
  init?: RequestInit,
  extraParams?: Record<string, string>
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  const base = process.env[envVarName];
  const secretHeader = process.env.N8N_WEBHOOK_SECRET_HEADER || "X-Webhook-Secret";
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!base || !secret) {
    return { ok: false, response: NextResponse.json({ error: `${envVarName} / N8N_WEBHOOK_SECRET not configured` }, { status: 500 }) };
  }

  const url = new URL(base);
  for (const [k, v] of Object.entries(extraParams ?? {})) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), {
    ...init,
    headers: { ...(init?.headers ?? {}), [secretHeader]: secret },
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok || !text) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `n8n workflow returned ${res.status}${text ? `: ${text}` : " with an empty body (the workflow execution likely failed)"}` },
        { status: res.ok ? 502 : res.status }
      ),
    };
  }

  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, response: NextResponse.json({ error: `n8n workflow returned invalid JSON: ${text.slice(0, 200)}` }, { status: 502 }) };
  }
}

export async function requireBusinessId(getBusinessId: () => Promise<string | null>) {
  const businessId = await getBusinessId();
  if (!businessId) {
    return { ok: false as const, response: NextResponse.json({ error: "Not signed in to a business" }, { status: 401 }) };
  }
  return { ok: true as const, businessId };
}
