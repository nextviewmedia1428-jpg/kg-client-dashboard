import { NextResponse } from "next/server";
import { getBusinessId } from "@/lib/supabase-server";
import { callN8n, requireBusinessId } from "@/lib/n8n";
import { teamMemberBelongsToBusiness } from "@/lib/team-auth";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; overrideId: string }> }) {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;
  const { id, overrideId } = await params;
  if (!(await teamMemberBelongsToBusiness(id, auth.businessId))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const result = await callN8n("N8N_DELETE_OVERRIDE_URL", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: overrideId, team_member_id: id }),
  });
  if (!result.ok) return result.response;
  return NextResponse.json(result.data);
}
