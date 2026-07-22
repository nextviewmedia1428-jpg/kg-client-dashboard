import { NextResponse } from "next/server";
import { getBusinessId } from "@/lib/supabase-server";
import { callN8n, requireBusinessId } from "@/lib/n8n";

export async function GET() {
  const auth = await requireBusinessId(getBusinessId);
  if (!auth.ok) return auth.response;

  const result = await callN8n("N8N_GET_BUSINESS_URL", {}, { id: auth.businessId });
  if (!result.ok) return result.response;
  const data = result.data as { name?: string; timezone?: string };
  return NextResponse.json({ name: data.name ?? null, timezone: data.timezone || "UTC" });
}
