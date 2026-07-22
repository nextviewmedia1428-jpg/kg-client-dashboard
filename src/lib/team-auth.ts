import { callN8n } from "@/lib/n8n";

/**
 * voxa-update-team-member / voxa-delete-team-member / the overrides webhooks all operate
 * purely by id, with no business_id check on the n8n side (team members have no natural
 * unique-per-business key to scope by the way `phone` scopes businesses). Enforce tenant
 * isolation here instead: confirm the target team member actually belongs to the caller's
 * business before forwarding any write. Never trust a client-supplied id to be theirs.
 */
export async function teamMemberBelongsToBusiness(teamMemberId: string, businessId: string): Promise<boolean> {
  const result = await callN8n("N8N_LIST_TEAM_MEMBERS_URL", {}, { business_id: businessId });
  if (!result.ok) return false;
  const data = result.data as { team_members: { id: string }[] };
  return data.team_members.some((m) => m.id === teamMemberId);
}
