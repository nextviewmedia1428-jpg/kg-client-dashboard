"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function SetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = supabaseBrowser();
    const hash = window.location.hash;

    if (hash) {
      const params = new URLSearchParams(hash.slice(1));

      if (params.has("error") || params.has("error_code")) {
        setError("This invite link is invalid or has expired.");
        return;
      }

      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token");
      if (accessToken && refreshToken) {
        // @supabase/ssr's browser client hardcodes flowType: "pkce", which makes
        // getSession()/detectSessionInUrl reject implicit-flow hash tokens outright — the
        // only kind an admin-triggered invite/recovery link can ever produce, since there's
        // no browser-side PKCE verifier for a server-initiated invite. Set the session
        // explicitly from the hash instead of relying on auto-detection.
        supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken }).then(({ data, error }) => {
          window.history.replaceState(null, "", window.location.pathname);
          setReady(!!data.session);
          if (error || !data.session) setError("This invite link is invalid or has expired.");
        });
        return;
      }
    }

    // No relevant hash (e.g. an already-authenticated user navigating here directly) —
    // fall back to checking for an existing session.
    supabase.auth.getSession().then(({ data }) => {
      setReady(!!data.session);
      if (!data.session) setError("This invite link is invalid or has expired.");
    });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setLoading(true);
    setError(null);
    const supabase = supabaseBrowser();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <form onSubmit={onSubmit} className="card elev-md" style={{ width: "100%", maxWidth: 380, padding: 32 }}>
        <h1 style={{ fontSize: 25, marginBottom: 4 }}>Set your password</h1>
        <p className="text-muted" style={{ fontSize: 13, marginBottom: 24 }}>
          One-time setup — this becomes your sign-in password from now on.
        </p>
        <div className="field" style={{ marginBottom: 12 }}>
          <label>New password</label>
          <input type="password" autoFocus className="input" value={password} onChange={(e) => setPassword(e.target.value)} disabled={!ready} />
        </div>
        <div className="field" style={{ marginBottom: 16 }}>
          <label>Confirm password</label>
          <input type="password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} disabled={!ready} />
        </div>
        {error && <p style={{ color: "var(--color-accent-700)", fontSize: 13, marginBottom: 16 }}>{error}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={loading || !ready}>
          {loading ? "Saving…" : "Save and continue"}
        </button>
      </form>
    </main>
  );
}
