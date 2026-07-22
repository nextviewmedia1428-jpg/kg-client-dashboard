import { NextResponse } from "next/server";
import { getBusinessId } from "@/lib/supabase-server";
import { callN8n, requireBusinessId } from "@/lib/n8n";

interface N8nTeamMemberRow {
  id: string;
  business_id: string;
  name: string;
  role: string | null;
  capabilities: string[];
  remarks: string | null;
  status: string;
  weekly_hours: Record<string, [string, string][]>;
  appointment_duration_mins: number;
}

function toClient(m: N8nTeamMemberRow) {
  return {
    id: m.id,
    businessId: m.business_id,
    name: m.name,
    role: m.role,
    capabilities: m.capabilities ?? [],
    remarks: m.remarks,
    status: m.status,
    weeklyHours: m.weekly_hours ?? {},
    appointmentDurationMins: m.appointment_duration_mins,
  };
}

export async function GET() {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;

  const result = await callN8n("N8N_LIST_TEAM_MEMBERS_URL", {}, { business_id: auth.businessId });
  if (!result.ok) return result.response;
  const data = result.data as { team_members: N8nTeamMemberRow[] };
  return NextResponse.json({ teamMembers: data.team_members.map(toClient) });
}

export async function POST(req: Request) {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;
  const body = await req.json();

  const result = await callN8n("N8N_ADD_TEAM_MEMBER_URL", {
    method: "POST",
    headers: { "content-type": "application/json" },
    // business_id always comes from the verified session, never the request body.
    body: JSON.stringify({ ...body, business_id: auth.businessId }),
  });
  if (!result.ok) return result.response;
  return NextResponse.json(toClient(result.data as N8nTeamMemberRow));
}
