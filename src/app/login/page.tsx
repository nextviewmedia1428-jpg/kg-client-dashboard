"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = supabaseBrowser();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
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
        <div style={{ width: 30, height: 30, background: "var(--color-accent)", color: "var(--color-bg)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 16, marginBottom: 16 }}>V</div>
        <h1 style={{ fontSize: 25, marginBottom: 4 }}>Sign in</h1>
        <p className="text-muted" style={{ fontSize: 13, marginBottom: 24 }}>Sign in to see your calls, appointments, and team.</p>
        <div className="field" style={{ marginBottom: 12 }}>
          <label>Email</label>
          <input
            type="email"
            autoFocus
            className="input"
            placeholder="you@yourbusiness.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field" style={{ marginBottom: 16 }}>
          <label>Password</label>
          <input
            type="password"
            className="input"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <p style={{ color: "var(--color-accent-700)", fontSize: 13, marginBottom: 16 }}>{error}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={loading || !email || !password}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
        <p className="text-muted" style={{ fontSize: 12, marginTop: 16 }}>
          New here? Use the link from your invite email to set a password first.
        </p>
      </form>
    </main>
  );
}
