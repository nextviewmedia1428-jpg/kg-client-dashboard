import { NextResponse } from "next/server";
import { getBusinessId } from "@/lib/supabase-server";
import { callN8n, requireBusinessId } from "@/lib/n8n";

interface N8nCallRow {
  id: string;
  business_id: string;
  business_name?: string;
  caller_name: string | null;
  from_number: string | null;
  retell_call_id: string | null;
  started_at: string | null;
  duration_secs: number | null;
  outcome: string | null;
  transferred: boolean;
  sentiment: string | null;
  status: string | null;
  has_recording: boolean;
}

export async function GET() {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;

  const result = await callN8n("N8N_LIST_CALLS_URL", {}, { business_id: auth.businessId });
  if (!result.ok) return result.response;

  const data = result.data as { calls: N8nCallRow[] };
  const calls = data.calls.map((c) => ({
    id: c.id,
    businessId: c.business_id,
    businessName: c.business_name,
    callerName: c.caller_name,
    fromNumber: c.from_number,
    retellCallId: c.retell_call_id,
    startedAt: c.started_at,
    durationSecs: c.duration_secs,
    outcome: c.outcome,
    transferred: c.transferred,
    sentiment: c.sentiment,
    status: c.status,
    hasRecording: c.has_recording,
  }));
  return NextResponse.json({ calls });
}
