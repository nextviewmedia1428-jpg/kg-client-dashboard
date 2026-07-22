import { NextResponse } from "next/server";
import { getBusinessId } from "@/lib/supabase-server";
import { callN8n, requireBusinessId } from "@/lib/n8n";
import { teamMemberBelongsToBusiness } from "@/lib/team-auth";

interface N8nOverrideRow {
  id: string;
  team_member_id: string;
  kind: string;
  starts_at: string;
  ends_at: string | null;
  note: string | null;
}

function toClient(o: N8nOverrideRow) {
  return { id: o.id, teamMemberId: o.team_member_id, kind: o.kind, startsAt: o.starts_at, endsAt: o.ends_at, note: o.note };
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;
  const { id } = await params;
  if (!(await teamMemberBelongsToBusiness(id, auth.businessId))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const result = await callN8n("N8N_LIST_OVERRIDES_URL", {}, { team_member_id: id });
  if (!result.ok) return result.response;
  const data = result.data as { overrides: N8nOverrideRow[] };
  return NextResponse.json({ overrides: data.overrides.map(toClient) });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;
  const { id } = await params;
  if (!(await teamMemberBelongsToBusiness(id, auth.businessId))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const body = await req.json();
  const result = await callN8n("N8N_ADD_OVERRIDE_URL", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, team_member_id: id }),
  });
  if (!result.ok) return result.response;
  return NextResponse.json(toClient(result.data as N8nOverrideRow));
}
