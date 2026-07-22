import { cookies } from "next/headers";
import { createServerClient, type SetAllCookies } from "@supabase/ssr";

export async function supabaseServer() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (((cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // called from a Server Component that can't set cookies — proxy.ts refreshes the
            // session on every request instead, so this is safe to ignore here.
          }
        }) as SetAllCookies),
      },
    }
  );
}

/**
 * The business this logged-in user belongs to. Set once, server-side, at invite time
 * (voxa-invite-portal-user's Send Invite call) as user_metadata.business_id — never trust
 * a client-supplied business_id anywhere in this app.
 */
export async function getBusinessId(): Promise<string | null> {
  // ponytail: dev-only bypass while auth is deferred — matches proxy.ts's bypass.
  if (process.env.DEV_BYPASS_BUSINESS_ID) return process.env.DEV_BYPASS_BUSINESS_ID;

  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  return (data.user?.user_metadata?.business_id as string | undefined) ?? null;
}
