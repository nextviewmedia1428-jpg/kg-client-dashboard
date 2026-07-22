import { NextResponse } from "next/server";
import { getBusinessId } from "@/lib/supabase-server";
import { callN8n, requireBusinessId } from "@/lib/n8n";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  // Ownership check first — voxa-get-call-recording streams bytes for any id it's given,
  // so this app must confirm the call belongs to the caller's business before fetching it.
  const check = await callN8n("N8N_GET_CALL_URL", {}, { id });
  if (!check.ok) return check.response;
  const row = check.data as { business_id?: string };
  if (row.business_id !== auth.businessId) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const url = process.env.N8N_GET_CALL_RECORDING_URL;
  const secretHeader = process.env.N8N_WEBHOOK_SECRET_HEADER || "X-Webhook-Secret";
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!url || !secret) {
    return NextResponse.json({ error: "N8N_GET_CALL_RECORDING_URL / N8N_WEBHOOK_SECRET not configured" }, { status: 500 });
  }
  const res = await fetch(`${url}?id=${encodeURIComponent(id)}`, { headers: { [secretHeader]: secret }, cache: "no-store" });
  if (!res.ok) {
    return NextResponse.json({ error: "no recording" }, { status: 404 });
  }
  const buf = await res.arrayBuffer();
  return new NextResponse(buf, { status: 200, headers: { "content-type": "audio/wav" } });
}
