import { NextResponse } from "next/server";
import { getBusinessId } from "@/lib/supabase-server";
import { callN8n, requireBusinessId } from "@/lib/n8n";

interface N8nAppointmentRow {
  id: string;
  business_id: string;
  team_member_id: string;
  team_member_name: string;
  retell_call_id: string | null;
  customer_name: string | null;
  requested_capability: string | null;
  scheduled_at: string;
  duration_mins: number;
  status: string;
}

export async function GET() {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;

  const result = await callN8n("N8N_LIST_APPOINTMENTS_URL", {}, { business_id: auth.businessId });
  if (!result.ok) return result.response;
  const data = result.data as { appointments: N8nAppointmentRow[] };
  const appointments = data.appointments.map((a) => ({
    id: a.id,
    businessId: a.business_id,
    teamMemberId: a.team_member_id,
    teamMemberName: a.team_member_name,
    retellCallId: a.retell_call_id,
    customerName: a.customer_name,
    requestedCapability: a.requested_capability,
    scheduledAt: a.scheduled_at,
    durationMins: a.duration_mins,
    status: a.status,
  }));
  return NextResponse.json({ appointments });
}
