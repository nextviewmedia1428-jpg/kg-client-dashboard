import { NextResponse } from "next/server";
import { getBusinessId } from "@/lib/supabase-server";
import { callN8n, requireBusinessId } from "@/lib/n8n";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const result = await callN8n("N8N_GET_CALL_URL", {}, { id });
  if (!result.ok) return result.response;

  const row = result.data as { business_id?: string; call_cost?: unknown };
  // voxa-get-call has no business scoping of its own (it's a shared, id-only lookup used
  // by both this app and the admin dashboard) — enforce tenant isolation here instead,
  // never trust that a caller only ever requests their own call ids.
  if (row.business_id !== auth.businessId) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  // Cost metrics are an admin-only concept (that endpoint is shared with the admin
  // dashboard, which still needs call_cost) — strip it before it ever reaches this app.
  const { call_cost, ...rest } = row;
  void call_cost;
  return NextResponse.json(rest);
}
