"use client";

import { useEffect } from "react";

const SET_PASSWORD_PATH = "/set-password";

// Supabase's invite/recovery emails redirect with the session as a URL fragment
// (#access_token=...&type=invite). Supabase's own server currently truncates our
// requested redirect_to down to the bare origin before issuing that redirect, so the
// fragment can land on any page (typically /login, since proxy.ts bounces unauthenticated
// requests there) instead of /set-password, where the only code that knows how to consume
// it lives. Fragments are never sent to a server, so proxy.ts can't see or fix this itself
// — this runs client-side, once, on mount, and forwards the fragment to the right page.
export default function AuthCallbackRedirect() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || window.location.pathname === SET_PASSWORD_PATH) return;

    const params = new URLSearchParams(hash.slice(1));
    const isInviteOrRecovery =
      params.has("access_token") && (params.get("type") === "invite" || params.get("type") === "recovery");
    const isAuthError = params.has("error") || params.has("error_code");

    if (isInviteOrRecovery || isAuthError) {
      window.location.replace(SET_PASSWORD_PATH + hash);
    }
  }, []);

  return null;
}
