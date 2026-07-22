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
    // Supabase's invite link lands here with the session already picked up from the URL
    // hash (detectSessionInUrl is on by default) — just confirm a session actually exists.
    const supabase = supabaseBrowser();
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
