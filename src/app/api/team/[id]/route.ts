import { NextResponse } from "next/server";
import { getBusinessId } from "@/lib/supabase-server";
import { callN8n, requireBusinessId } from "@/lib/n8n";
import { teamMemberBelongsToBusiness } from "@/lib/team-auth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  if (!(await teamMemberBelongsToBusiness(id, auth.businessId))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const body = await req.json();
  const result = await callN8n("N8N_UPDATE_TEAM_MEMBER_URL", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, id }),
  });
  if (!result.ok) return result.response;
  return NextResponse.json(result.data);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  if (!(await teamMemberBelongsToBusiness(id, auth.businessId))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const result = await callN8n("N8N_DELETE_TEAM_MEMBER_URL", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id }),
  });
  if (!result.ok) return result.response;
  return NextResponse.json(result.data);
}
